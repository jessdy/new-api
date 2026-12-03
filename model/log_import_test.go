package model

import (
	"fmt"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/operation_setting"

	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

func setupLogImportTestDB(t *testing.T) {
	t.Helper()
	previousDB, previousLogDB := DB, LOG_DB
	previousMainDatabaseType, previousLogDatabaseType := common.MainDatabaseType(), common.LogDatabaseType()
	common.SetDatabaseTypes(common.DatabaseTypeSQLite, common.DatabaseTypeSQLite)
	dsn := fmt.Sprintf("file:%s?mode=memory&cache=shared", strings.ReplaceAll(t.Name(), "/", "_"))
	db, err := gorm.Open(sqlite.Open(dsn), &gorm.Config{})
	require.NoError(t, err)
	DB, LOG_DB = db, db
	require.NoError(t, db.AutoMigrate(&User{}, &Channel{}, &Log{}))
	sqlDB, err := db.DB()
	require.NoError(t, err)
	sqlDB.SetMaxOpenConns(4)
	t.Cleanup(func() {
		DB, LOG_DB = previousDB, previousLogDB
		common.SetDatabaseTypes(previousMainDatabaseType, previousLogDatabaseType)
		_ = sqlDB.Close()
	})
}

func TestParseLogImportCSVMapsByHeaderName(t *testing.T) {
	csvBody := strings.Join([]string{
		"model_name,external_id,created_at,log_type,prompt_tokens,completion_tokens,user_id,quota",
		"gpt-5.4,req_1,1700000000,consume,10,5,1,100",
	}, "\n")
	rows, err := ParseLogImportCSV(strings.NewReader(csvBody))
	require.NoError(t, err)
	require.Len(t, rows, 1)
	assert.Equal(t, "req_1", rows[0].ExternalID)
	assert.Equal(t, "gpt-5.4", rows[0].ModelName)
	assert.Equal(t, "1", rows[0].UserID)
}

func TestResolveLogImportQuotaPrefersQuotaAndConvertsCNY(t *testing.T) {
	oldQuotaPerUnit := common.QuotaPerUnit
	oldRate := operation_setting.USDExchangeRate
	common.QuotaPerUnit = 500000
	operation_setting.USDExchangeRate = 7
	t.Cleanup(func() {
		common.QuotaPerUnit = oldQuotaPerUnit
		operation_setting.USDExchangeRate = oldRate
	})

	quota, err := resolveLogImportQuota("1500", "0.021", "CNY")
	require.NoError(t, err)
	assert.Equal(t, 1500, quota)

	quota, err = resolveLogImportQuota("", "0.021", "CNY")
	require.NoError(t, err)
	assert.Equal(t, 1500, quota)

	quota, err = resolveLogImportQuota("", "0.003", "USD")
	require.NoError(t, err)
	assert.Equal(t, 1500, quota)
}

func TestImportLogRowsChargesConsumeOnceAndIsIdempotent(t *testing.T) {
	setupLogImportTestDB(t)
	oldQuotaPerUnit := common.QuotaPerUnit
	oldRate := operation_setting.USDExchangeRate
	oldExport := common.DataExportEnabled
	common.QuotaPerUnit = 500000
	operation_setting.USDExchangeRate = 7
	common.DataExportEnabled = false
	t.Cleanup(func() {
		common.QuotaPerUnit = oldQuotaPerUnit
		operation_setting.USDExchangeRate = oldRate
		common.DataExportEnabled = oldExport
	})

	user := User{
		Username:    "alice-import",
		Password:    "unused-password-hash",
		Role:        common.RoleCommonUser,
		Status:      common.UserStatusEnabled,
		Group:       "default",
		Quota:       10000,
		UsedQuota:   100,
		AuthVersion: 1,
	}
	require.NoError(t, DB.Create(&user).Error)

	csvBody := strings.Join([]string{
		"external_id,created_at,log_type,user_id,username,model_name,prompt_tokens,completion_tokens,cache_read_tokens,cache_write_tokens,duration_ms,is_stream,cost_amount,cost_currency,quota,channel_id,channel_name,token_name,group,request_id,upstream_request_id,ip,error_code,error_message,metadata_json",
		`req_20261120_0001,2026-11-20T14:30:00+08:00,consume,` + fmt.Sprintf("%d", user.Id) + `,alice-import,gpt-5.4,1200,350,800,0,2450,true,0.021,CNY,,,,default-key,default,req_abc123,,,,,"{""source"":""platform-x""}"`,
	}, "\n")
	rows, err := ParseLogImportCSV(strings.NewReader(csvBody))
	require.NoError(t, err)

	preview := PreviewLogImport(rows)
	assert.Equal(t, 1, preview.Total)
	assert.Equal(t, 1, preview.Valid)
	assert.Equal(t, 0, preview.Duplicate)
	assert.Equal(t, 0, preview.Invalid)

	first := ImportLogRows(rows)
	assert.Equal(t, 1, first.Imported)
	assert.Equal(t, 0, first.SkippedDuplicate)
	assert.Equal(t, 0, first.Failed)

	var count int64
	require.NoError(t, LOG_DB.Model(&Log{}).Count(&count).Error)
	assert.EqualValues(t, 1, count)

	var stored Log
	require.NoError(t, LOG_DB.First(&stored).Error)
	assert.Equal(t, 1500, stored.Quota)
	assert.Equal(t, 1200, stored.PromptTokens)
	assert.Equal(t, 350, stored.CompletionTokens)
	assert.Equal(t, 2, stored.UseTime)
	assert.True(t, stored.IsStream)
	require.NotNil(t, stored.ExternalId)
	assert.Equal(t, "req_20261120_0001", *stored.ExternalId)

	second := ImportLogRows(rows)
	assert.Equal(t, 0, second.Imported)
	assert.Equal(t, 1, second.SkippedDuplicate)

	require.NoError(t, LOG_DB.Model(&Log{}).Count(&count).Error)
	assert.EqualValues(t, 1, count)

	reloaded, err := GetUserById(user.Id, true)
	require.NoError(t, err)
	assert.Equal(t, 8500, reloaded.Quota)
	assert.Equal(t, 1600, reloaded.UsedQuota)
	assert.True(t, isImportedLogCharged(stored.Other))
}

func TestChargeImportedLogsBillsHistoricalConsumeLogsOnce(t *testing.T) {
	setupLogImportTestDB(t)
	user := User{
		Username:    "carol-import",
		Password:    "unused-password-hash",
		Role:        common.RoleCommonUser,
		Status:      common.UserStatusEnabled,
		Group:       "default",
		Quota:       10000,
		AuthVersion: 1,
	}
	require.NoError(t, DB.Create(&user).Error)

	externalID := "brcloud-history-1"
	consume := Log{
		UserId:     user.Id,
		Username:   user.Username,
		CreatedAt:  1700000000,
		Type:       LogTypeConsume,
		ModelName:  "gpt-5.4",
		Quota:      1500,
		ExternalId: &externalID,
		Other:      `{"admin_info":{"imported":true,"external_id":"brcloud-history-1"}}`,
	}
	errorExternalID := "brcloud-history-error"
	errorLog := Log{
		UserId:     user.Id,
		CreatedAt:  1700000001,
		Type:       LogTypeError,
		ModelName:  "gpt-5.4",
		Quota:      0,
		ExternalId: &errorExternalID,
	}
	require.NoError(t, LOG_DB.Create(&consume).Error)
	require.NoError(t, LOG_DB.Create(&errorLog).Error)

	dryRun, err := ChargeImportedLogs(true)
	require.NoError(t, err)
	assert.Equal(t, 1, dryRun.Pending)
	assert.EqualValues(t, 1500, dryRun.PendingQuota)
	assert.Equal(t, 0, dryRun.Charged)

	result, err := ChargeImportedLogs(false)
	require.NoError(t, err)
	assert.Equal(t, 1, result.Charged)
	assert.EqualValues(t, 1500, result.ChargedQuota)
	assert.Equal(t, 0, result.Failed)

	again, err := ChargeImportedLogs(false)
	require.NoError(t, err)
	assert.Equal(t, 0, again.Charged)
	assert.Equal(t, 1, again.AlreadyCharged)

	reloaded, err := GetUserById(user.Id, true)
	require.NoError(t, err)
	assert.Equal(t, 8500, reloaded.Quota)
	assert.Equal(t, 1500, reloaded.UsedQuota)

	var stored Log
	require.NoError(t, LOG_DB.First(&stored, consume.Id).Error)
	assert.True(t, isImportedLogCharged(stored.Other))
}

func TestPrepareLogImportRowsRejectsReservedMetadata(t *testing.T) {
	setupLogImportTestDB(t)
	user := User{
		Username:    "bob-import",
		Password:    "unused-password-hash",
		Role:        common.RoleCommonUser,
		Status:      common.UserStatusEnabled,
		Group:       "default",
		AuthVersion: 1,
	}
	require.NoError(t, DB.Create(&user).Error)

	rows := []LogImportRow{{
		RowNumber:        2,
		ExternalID:       "req_bad_meta",
		CreatedAt:        "1700000000",
		LogType:          "consume",
		UserID:           fmt.Sprintf("%d", user.Id),
		ModelName:        "gpt-5.4",
		PromptTokens:     "1",
		CompletionTokens: "1",
		Quota:            "10",
		MetadataJSON:     `{"admin_info":{"secret":"no"}}`,
	}}
	prepared, rowErrors := PrepareLogImportRows(rows)
	assert.Empty(t, prepared)
	require.Len(t, rowErrors, 1)
	assert.Equal(t, "metadata_json contains reserved key: {{key}}", rowErrors[0].MessageKey)
	assert.Equal(t, "admin_info", rowErrors[0].MessageParams["key"])
}
