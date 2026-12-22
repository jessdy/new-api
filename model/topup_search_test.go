package model

import (
	"os"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/driver/mysql"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/schema"
)

func TestSearchAllTopUpsMatchesUsernameAndUserID(t *testing.T) {
	truncateTables(t)
	seedTopUpSearchFixtures(t)

	page := &common.PageInfo{Page: 1, PageSize: 10}

	listed, total, err := GetAllTopUps(page)
	require.NoError(t, err)
	assert.Equal(t, int64(3), total)
	require.Len(t, listed, 3)
	assert.Equal(t, "other", listed[0].Username)
	assert.Equal(t, "brcloud", listed[1].Username)
	assert.Equal(t, "brcloud", listed[2].Username)

	byName, nameTotal, err := SearchAllTopUps("brcloud", page)
	require.NoError(t, err)
	assert.Equal(t, int64(2), nameTotal)
	require.Len(t, byName, 2)
	assert.Equal(t, "order-b2", byName[0].TradeNo)
	assert.Equal(t, "brcloud", byName[0].Username)
	assert.Equal(t, "order-b1", byName[1].TradeNo)

	byID, idTotal, err := SearchAllTopUps("60", page)
	require.NoError(t, err)
	assert.Equal(t, int64(2), idTotal)
	require.Len(t, byID, 2)
	assert.Equal(t, 60, byID[0].UserId)
	assert.Equal(t, 60, byID[1].UserId)

	byTrade, tradeTotal, err := SearchAllTopUps("order-other", page)
	require.NoError(t, err)
	assert.Equal(t, int64(1), tradeTotal)
	require.Len(t, byTrade, 1)
	assert.Equal(t, "other", byTrade[0].Username)
}

func TestSearchAllTopUpsDatabaseMatrix(t *testing.T) {
	for _, dialect := range []string{"sqlite", "mysql", "postgres"} {
		t.Run(dialect, func(t *testing.T) {
			var dialector gorm.Dialector
			switch dialect {
			case "sqlite":
				dialector = sqlite.Open(":memory:")
			case "mysql":
				dsn := os.Getenv("TEST_MYSQL_DSN")
				if dsn == "" {
					t.Skip("TEST_MYSQL_DSN is not configured")
				}
				dialector = mysql.Open(dsn)
			case "postgres":
				dsn := os.Getenv("TEST_POSTGRES_DSN")
				if dsn == "" {
					t.Skip("TEST_POSTGRES_DSN is not configured")
				}
				dialector = postgres.Open(dsn)
			}

			db, err := gorm.Open(dialector, &gorm.Config{NamingStrategy: schema.NamingStrategy{TablePrefix: "topup_search_"}})
			require.NoError(t, err)
			sqlDB, err := db.DB()
			require.NoError(t, err)
			sqlDB.SetMaxOpenConns(1)

			previousDB := DB
			DB = db
			t.Cleanup(func() {
				DB = previousDB
				require.NoError(t, db.Migrator().DropTable(&TopUp{}, &User{}))
				require.NoError(t, sqlDB.Close())
			})

			require.NoError(t, db.AutoMigrate(&User{}, &TopUp{}))
			seedTopUpSearchFixtures(t)

			page := &common.PageInfo{Page: 1, PageSize: 10}
			byName, total, err := SearchAllTopUps("brcloud", page)
			require.NoError(t, err)
			assert.Equal(t, int64(2), total)
			require.Len(t, byName, 2)
			assert.Equal(t, "brcloud", byName[0].Username)

			byID, idTotal, err := SearchAllTopUps("60", page)
			require.NoError(t, err)
			assert.Equal(t, int64(2), idTotal)
			require.Len(t, byID, 2)
			assert.Equal(t, 60, byID[0].UserId)
		})
	}
}

func seedTopUpSearchFixtures(t *testing.T) {
	t.Helper()
	users := []User{
		{Id: 60, Username: "brcloud", Password: "password123", DisplayName: "brcloud", Role: common.RoleCommonUser, Status: common.UserStatusEnabled, Group: "default", AffCode: "aff60"},
		{Id: 61, Username: "other", Password: "password123", DisplayName: "other", Role: common.RoleCommonUser, Status: common.UserStatusEnabled, Group: "default", AffCode: "aff61"},
	}
	require.NoError(t, DB.Create(&users).Error)

	topups := []TopUp{
		{Id: 1, UserId: 60, Amount: 10, Money: 10, TradeNo: "order-b1", PaymentMethod: "stripe", CreateTime: 1, Status: common.TopUpStatusSuccess},
		{Id: 2, UserId: 60, Amount: 20, Money: 20, TradeNo: "order-b2", PaymentMethod: "stripe", CreateTime: 2, Status: common.TopUpStatusSuccess},
		{Id: 3, UserId: 61, Amount: 30, Money: 30, TradeNo: "order-other", PaymentMethod: "stripe", CreateTime: 3, Status: common.TopUpStatusSuccess},
	}
	require.NoError(t, DB.Create(&topups).Error)
}
