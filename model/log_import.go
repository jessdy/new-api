package model

import (
	"encoding/csv"
	"errors"
	"io"
	"math"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/operation_setting"

	"gorm.io/gorm"
)

const (
	LogImportMaxRows          = 5000
	LogImportMaxMetadataBytes = 8 * 1024
	LogImportMaxRequestIDLen  = 64
	LogImportMaxExternalIDLen = 128
)

var logImportRequiredHeaders = []string{
	"external_id",
	"created_at",
	"log_type",
	"model_name",
	"prompt_tokens",
	"completion_tokens",
}

// LogImportRow is one CSV row after field-name mapping.
type LogImportRow struct {
	ExternalID        string
	CreatedAt         string
	LogType           string
	UserID            string
	Username          string
	ModelName         string
	PromptTokens      string
	CompletionTokens  string
	CacheReadTokens   string
	CacheWriteTokens  string
	DurationMs        string
	IsStream          string
	CostAmount        string
	CostCurrency      string
	Quota             string
	ChannelID         string
	ChannelName       string
	TokenName         string
	Group             string
	RequestID         string
	UpstreamRequestID string
	IP                string
	ErrorCode         string
	ErrorMessage      string
	MetadataJSON      string
	RowNumber         int
}

// LogImportRowError describes a validation failure for one CSV row.
type LogImportRowError struct {
	Row           int            `json:"row"`
	ExternalID    string         `json:"external_id,omitempty"`
	Message       string         `json:"message"`
	MessageKey    string         `json:"message_key"`
	MessageParams map[string]any `json:"message_params,omitempty"`
}

func newLogImportRowError(row int, externalID string, err error) LogImportRowError {
	item := LogImportRowError{
		Row:        row,
		ExternalID: externalID,
		Message:    err.Error(),
	}
	if message, ok := err.(*common.Message); ok {
		item.MessageKey = message.Key
		item.MessageParams = message.Params
		item.Message = message.Error()
	} else {
		item.MessageKey = err.Error()
	}
	return item
}

// LogImportPreparedRow is a validated row ready for insert or preview.
type LogImportPreparedRow struct {
	RowNumber  int  `json:"row"`
	Log        *Log `json:"log"`
	Duplicate  bool `json:"duplicate,omitempty"`
	CacheRead  int  `json:"-"`
	CacheWrite int  `json:"-"`
}

// LogImportPreviewResult is returned by dry-run validation.
type LogImportPreviewResult struct {
	Total     int                     `json:"total"`
	Valid     int                     `json:"valid"`
	Invalid   int                     `json:"invalid"`
	Duplicate int                     `json:"duplicate"`
	Errors    []LogImportRowError     `json:"errors"`
	Sample    []*LogImportPreparedRow `json:"sample"`
}

// LogImportResult is returned after writing accepted rows.
type LogImportResult struct {
	Imported         int                 `json:"imported"`
	SkippedDuplicate int                 `json:"skipped_duplicate"`
	Failed           int                 `json:"failed"`
	Errors           []LogImportRowError `json:"errors"`
}

// ParseLogImportCSV reads a UTF-8 CSV and maps columns by header name.
func ParseLogImportCSV(r io.Reader) ([]LogImportRow, error) {
	reader := csv.NewReader(r)
	reader.FieldsPerRecord = -1
	reader.LazyQuotes = true
	reader.TrimLeadingSpace = true

	headers, err := reader.Read()
	if err != nil {
		if errors.Is(err, io.EOF) {
			return nil, common.NewMessage("CSV file is empty")
		}
		return nil, common.NewMessage("Failed to parse CSV: {{error}}", map[string]any{"error": err.Error()})
	}
	if len(headers) > 0 {
		headers[0] = strings.TrimPrefix(headers[0], "\ufeff")
	}
	index := map[string]int{}
	for i, header := range headers {
		name := strings.TrimSpace(strings.ToLower(header))
		if name == "" {
			continue
		}
		if _, exists := index[name]; exists {
			return nil, common.NewMessage("Duplicate CSV column: {{column}}", map[string]any{"column": name})
		}
		index[name] = i
	}
	for _, required := range logImportRequiredHeaders {
		if _, ok := index[required]; !ok {
			return nil, common.NewMessage("Missing required CSV column: {{column}}", map[string]any{"column": required})
		}
	}

	rows := make([]LogImportRow, 0)
	for {
		record, readErr := reader.Read()
		if errors.Is(readErr, io.EOF) {
			break
		}
		if readErr != nil {
			return nil, common.NewMessage("Failed to parse CSV: {{error}}", map[string]any{"error": readErr.Error()})
		}
		if isEmptyCSVRecord(record) {
			continue
		}
		if len(rows) >= LogImportMaxRows {
			return nil, common.NewMessage("CSV exceeds the maximum of {{max}} data rows", map[string]any{"max": LogImportMaxRows})
		}
		rowNumber := len(rows) + 2 // header is row 1
		get := func(name string) string {
			i, ok := index[name]
			if !ok || i >= len(record) {
				return ""
			}
			return strings.TrimSpace(record[i])
		}
		rows = append(rows, LogImportRow{
			ExternalID:        get("external_id"),
			CreatedAt:         get("created_at"),
			LogType:           get("log_type"),
			UserID:            get("user_id"),
			Username:          get("username"),
			ModelName:         get("model_name"),
			PromptTokens:      get("prompt_tokens"),
			CompletionTokens:  get("completion_tokens"),
			CacheReadTokens:   get("cache_read_tokens"),
			CacheWriteTokens:  get("cache_write_tokens"),
			DurationMs:        get("duration_ms"),
			IsStream:          get("is_stream"),
			CostAmount:        get("cost_amount"),
			CostCurrency:      get("cost_currency"),
			Quota:             get("quota"),
			ChannelID:         get("channel_id"),
			ChannelName:       get("channel_name"),
			TokenName:         get("token_name"),
			Group:             get("group"),
			RequestID:         get("request_id"),
			UpstreamRequestID: get("upstream_request_id"),
			IP:                get("ip"),
			ErrorCode:         get("error_code"),
			ErrorMessage:      get("error_message"),
			MetadataJSON:      get("metadata_json"),
			RowNumber:         rowNumber,
		})
	}
	return rows, nil
}

func isEmptyCSVRecord(record []string) bool {
	for _, field := range record {
		if strings.TrimSpace(field) != "" {
			return false
		}
	}
	return true
}

// PrepareLogImportRows validates rows without writing. Duplicate external_ids
// already present in the log database are marked but still counted as valid.
func PrepareLogImportRows(rows []LogImportRow) (prepared []*LogImportPreparedRow, rowErrors []LogImportRowError) {
	seenExternal := make(map[string]int, len(rows))
	for i := range rows {
		row := rows[i]
		preparedRow, validateErr := validateLogImportRow(row)
		if validateErr != nil {
			rowErrors = append(rowErrors, newLogImportRowError(row.RowNumber, row.ExternalID, validateErr))
			continue
		}
		if firstRow, exists := seenExternal[row.ExternalID]; exists {
			rowErrors = append(rowErrors, newLogImportRowError(
				row.RowNumber,
				row.ExternalID,
				common.NewMessage("Duplicate external_id in CSV (first seen on row {{row}})", map[string]any{"row": firstRow}),
			))
			continue
		}
		seenExternal[row.ExternalID] = row.RowNumber
		if exists, err := ExistsLogByExternalId(row.ExternalID); err != nil {
			rowErrors = append(rowErrors, newLogImportRowError(
				row.RowNumber,
				row.ExternalID,
				common.NewMessage("Failed to check external_id: {{error}}", map[string]any{"error": err.Error()}),
			))
			continue
		} else if exists {
			preparedRow.Duplicate = true
		}
		prepared = append(prepared, preparedRow)
	}
	return prepared, rowErrors
}

// PreviewLogImport validates CSV rows without writing.
func PreviewLogImport(rows []LogImportRow) *LogImportPreviewResult {
	prepared, rowErrors := PrepareLogImportRows(rows)
	result := &LogImportPreviewResult{
		Total:  len(rows),
		Errors: rowErrors,
		Sample: prepared,
	}
	if len(result.Sample) > 20 {
		result.Sample = result.Sample[:20]
	}
	for _, item := range prepared {
		if item.Duplicate {
			result.Duplicate++
		} else {
			result.Valid++
		}
	}
	result.Invalid = len(rowErrors)
	return result
}

// ImportLogRows writes non-duplicate validated rows. It never deducts user
// balance; consume rows only update quota_data usage statistics when enabled.
func ImportLogRows(rows []LogImportRow) *LogImportResult {
	prepared, rowErrors := PrepareLogImportRows(rows)
	result := &LogImportResult{Errors: append([]LogImportRowError{}, rowErrors...)}
	for _, item := range prepared {
		if item.Duplicate {
			result.SkippedDuplicate++
			continue
		}
		if err := createImportedLog(item); err != nil {
			result.Failed++
			result.Errors = append(result.Errors, newLogImportRowError(
				item.RowNumber,
				derefExternalID(item.Log.ExternalId),
				err,
			))
			continue
		}
		result.Imported++
	}
	return result
}

func createImportedLog(item *LogImportPreparedRow) error {
	if item == nil || item.Log == nil {
		return common.NewMessage("Invalid import row")
	}
	exists, err := ExistsLogByExternalId(derefExternalID(item.Log.ExternalId))
	if err != nil {
		return common.NewMessage("Failed to check external_id: {{error}}", map[string]any{"error": err.Error()})
	}
	if exists {
		return common.NewMessage("external_id already exists")
	}
	if err := createLog(item.Log); err != nil {
		if isUniqueConstraintError(err) {
			return common.NewMessage("external_id already exists")
		}
		return common.NewMessage("Failed to create log: {{error}}", map[string]any{"error": err.Error()})
	}
	if item.Log.Type == LogTypeConsume && common.DataExportEnabled {
		LogQuotaData(QuotaDataLogParams{
			UserID:              item.Log.UserId,
			Username:            item.Log.Username,
			ModelName:           item.Log.ModelName,
			Quota:               item.Log.Quota,
			CreatedAt:           item.Log.CreatedAt,
			TokenUsed:           item.Log.PromptTokens + item.Log.CompletionTokens,
			PromptTokens:        item.Log.PromptTokens,
			CompletionTokens:    item.Log.CompletionTokens,
			CacheTokens:         item.CacheRead + item.CacheWrite,
			CacheReadTokens:     int64(item.CacheRead),
			CacheCreationTokens: int64(item.CacheWrite),
			UseGroup:            item.Log.Group,
			TokenID:             item.Log.TokenId,
			ChannelID:           item.Log.ChannelId,
			NodeName:            common.NodeName,
		})
	}
	return nil
}

func ExistsLogByExternalId(externalID string) (bool, error) {
	externalID = strings.TrimSpace(externalID)
	if externalID == "" {
		return false, nil
	}
	var count int64
	err := LOG_DB.Model(&Log{}).Where("external_id = ?", externalID).Count(&count).Error
	return count > 0, err
}

func validateLogImportRow(row LogImportRow) (*LogImportPreparedRow, error) {
	externalID := strings.TrimSpace(row.ExternalID)
	if externalID == "" {
		return nil, common.NewMessage("external_id is required")
	}
	if utf8.RuneCountInString(externalID) > LogImportMaxExternalIDLen {
		return nil, common.NewMessage("external_id exceeds {{max}} characters", map[string]any{"max": LogImportMaxExternalIDLen})
	}

	createdAt, err := parseLogImportCreatedAt(row.CreatedAt)
	if err != nil {
		return nil, err
	}

	logType, err := parseLogImportType(row.LogType)
	if err != nil {
		return nil, err
	}

	userID, username, err := resolveLogImportUser(row.UserID, row.Username)
	if err != nil {
		return nil, err
	}

	modelName := strings.TrimSpace(row.ModelName)
	if modelName == "" {
		return nil, common.NewMessage("model_name is required")
	}

	promptTokens, err := parseNonNegativeIntField(row.PromptTokens, "prompt_tokens", true)
	if err != nil {
		return nil, err
	}
	completionTokens, err := parseNonNegativeIntField(row.CompletionTokens, "completion_tokens", true)
	if err != nil {
		return nil, err
	}
	cacheReadTokens, err := parseNonNegativeIntField(row.CacheReadTokens, "cache_read_tokens", false)
	if err != nil {
		return nil, err
	}
	cacheWriteTokens, err := parseNonNegativeIntField(row.CacheWriteTokens, "cache_write_tokens", false)
	if err != nil {
		return nil, err
	}

	useTimeSeconds := 0
	if strings.TrimSpace(row.DurationMs) != "" {
		durationMs, durationErr := parseNonNegativeIntField(row.DurationMs, "duration_ms", false)
		if durationErr != nil {
			return nil, durationErr
		}
		useTimeSeconds = durationMs / 1000
	}

	isStream, err := parseOptionalBool(row.IsStream, "is_stream")
	if err != nil {
		return nil, err
	}

	quota, err := resolveLogImportQuota(row.Quota, row.CostAmount, row.CostCurrency)
	if err != nil {
		return nil, err
	}

	channelID, channelName, err := resolveLogImportChannel(row.ChannelID, row.ChannelName)
	if err != nil {
		return nil, err
	}

	requestID := strings.TrimSpace(row.RequestID)
	if utf8.RuneCountInString(requestID) > LogImportMaxRequestIDLen {
		return nil, common.NewMessage("request_id exceeds {{max}} characters", map[string]any{"max": LogImportMaxRequestIDLen})
	}
	upstreamRequestID := strings.TrimSpace(row.UpstreamRequestID)
	groupName := strings.TrimSpace(row.Group)
	if groupName == "" {
		groupName = "default"
	}
	tokenName := strings.TrimSpace(row.TokenName)
	ip := strings.TrimSpace(row.IP)

	other := NewLogOther()
	other.SetAdmin("imported", true)
	other.SetAdmin("external_id", externalID)
	if strings.TrimSpace(row.ErrorCode) != "" {
		other.SetPublic("error_code", strings.TrimSpace(row.ErrorCode))
	}
	if cacheReadTokens > 0 {
		other.SetPublic("cache_tokens", cacheReadTokens)
	}
	if cacheWriteTokens > 0 {
		other.SetPublic("cache_write_tokens", cacheWriteTokens)
	}
	if metaErr := mergeLogImportMetadata(other, row.MetadataJSON); metaErr != nil {
		return nil, metaErr
	}

	var content string
	if logType == LogTypeError {
		message := strings.TrimSpace(row.ErrorMessage)
		if message == "" {
			content = other.setContent([]*common.Message{common.NewMessage("Imported error log")})
		} else {
			other.SetPublic("error_message", message)
			content = message
		}
	} else {
		content = other.setContent([]*common.Message{common.NewMessage("Imported usage log")})
	}

	externalIDCopy := externalID
	log := &Log{
		UserId:            userID,
		Username:          username,
		CreatedAt:         createdAt,
		Type:              logType,
		Content:           content,
		TokenName:         tokenName,
		ModelName:         modelName,
		Quota:             quota,
		PromptTokens:      promptTokens,
		CompletionTokens:  completionTokens,
		UseTime:           useTimeSeconds,
		IsStream:          isStream,
		ChannelId:         channelID,
		ChannelName:       channelName,
		Group:             groupName,
		Ip:                ip,
		RequestId:         requestID,
		UpstreamRequestId: upstreamRequestID,
		ExternalId:        &externalIDCopy,
		Other:             other.JSONString(),
	}
	return &LogImportPreparedRow{
		RowNumber:  row.RowNumber,
		Log:        log,
		CacheRead:  cacheReadTokens,
		CacheWrite: cacheWriteTokens,
	}, nil
}

func parseLogImportCreatedAt(raw string) (int64, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return 0, common.NewMessage("created_at is required")
	}
	if unix, err := strconv.ParseInt(raw, 10, 64); err == nil {
		if unix <= 0 {
			return 0, common.NewMessage("created_at must be a positive Unix timestamp or ISO 8601 datetime")
		}
		// Accept millisecond timestamps by normalizing to seconds.
		if unix > 1_000_000_000_000 {
			unix = unix / 1000
		}
		return unix, nil
	}
	parsed, err := time.Parse(time.RFC3339, raw)
	if err != nil {
		parsed, err = time.Parse(time.RFC3339Nano, raw)
	}
	if err != nil {
		return 0, common.NewMessage("created_at must be a positive Unix timestamp or ISO 8601 datetime")
	}
	return parsed.Unix(), nil
}

func parseLogImportType(raw string) (int, error) {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "consume":
		return LogTypeConsume, nil
	case "error":
		return LogTypeError, nil
	default:
		return 0, common.NewMessage("log_type must be consume or error")
	}
}

func resolveLogImportUser(userIDRaw, usernameRaw string) (int, string, error) {
	userIDRaw = strings.TrimSpace(userIDRaw)
	usernameRaw = strings.TrimSpace(usernameRaw)
	if userIDRaw == "" && usernameRaw == "" {
		return 0, "", common.NewMessage("user_id or username is required")
	}

	var byID *User
	if userIDRaw != "" {
		userID, err := strconv.Atoi(userIDRaw)
		if err != nil || userID <= 0 {
			return 0, "", common.NewMessage("user_id must be a positive integer")
		}
		user, err := GetUserById(userID, false)
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return 0, "", common.NewMessage("User not found: {{id}}", map[string]any{"id": userID})
			}
			return 0, "", common.NewMessage("Failed to load user: {{error}}", map[string]any{"error": err.Error()})
		}
		byID = user
	}

	var byName *User
	if usernameRaw != "" {
		user, err := GetUserByUsername(usernameRaw)
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return 0, "", common.NewMessage("User not found: {{username}}", map[string]any{"username": usernameRaw})
			}
			return 0, "", common.NewMessage("Failed to load user: {{error}}", map[string]any{"error": err.Error()})
		}
		byName = user
	}

	if byID != nil && byName != nil && byID.Id != byName.Id {
		return 0, "", common.NewMessage("user_id and username refer to different users")
	}
	if byID != nil {
		return byID.Id, byID.Username, nil
	}
	return byName.Id, byName.Username, nil
}

func GetUserByUsername(username string) (*User, error) {
	if username == "" {
		return nil, gorm.ErrRecordNotFound
	}
	user := &User{}
	err := DB.Where("username = ?", username).First(user).Error
	return user, err
}

func resolveLogImportQuota(quotaRaw, costAmountRaw, costCurrencyRaw string) (int, error) {
	quotaRaw = strings.TrimSpace(quotaRaw)
	costAmountRaw = strings.TrimSpace(costAmountRaw)
	costCurrencyRaw = strings.ToUpper(strings.TrimSpace(costCurrencyRaw))

	if quotaRaw == "" && costAmountRaw == "" {
		return 0, common.NewMessage("cost_amount or quota is required")
	}
	if quotaRaw != "" {
		quota, err := strconv.Atoi(quotaRaw)
		if err != nil || quota < 0 {
			return 0, common.NewMessage("quota must be a non-negative integer")
		}
		return quota, nil
	}

	if costCurrencyRaw == "" {
		return 0, common.NewMessage("cost_currency is required when cost_amount is set")
	}
	if costCurrencyRaw != "CNY" && costCurrencyRaw != "USD" {
		return 0, common.NewMessage("cost_currency must be CNY or USD")
	}
	amount, err := strconv.ParseFloat(costAmountRaw, 64)
	if err != nil || math.IsNaN(amount) || math.IsInf(amount, 0) || amount < 0 {
		return 0, common.NewMessage("cost_amount must be a non-negative number")
	}
	if common.QuotaPerUnit <= 0 {
		return 0, common.NewMessage("QuotaPerUnit is not configured")
	}
	usdAmount := amount
	if costCurrencyRaw == "CNY" {
		rate := operation_setting.USDExchangeRate
		if rate <= 0 {
			return 0, common.NewMessage("USDExchangeRate is not configured")
		}
		usdAmount = amount / rate
	}
	return common.QuotaRound(usdAmount * common.QuotaPerUnit), nil
}

func resolveLogImportChannel(channelIDRaw, channelNameRaw string) (int, string, error) {
	channelIDRaw = strings.TrimSpace(channelIDRaw)
	channelNameRaw = strings.TrimSpace(channelNameRaw)
	if channelIDRaw == "" && channelNameRaw == "" {
		return 0, "", nil
	}
	if channelIDRaw != "" {
		channelID, err := strconv.Atoi(channelIDRaw)
		if err != nil || channelID <= 0 {
			return 0, "", common.NewMessage("channel_id must be a positive integer")
		}
		channel, err := GetChannelById(channelID, false)
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return 0, "", common.NewMessage("Channel not found: {{id}}", map[string]any{"id": channelID})
			}
			return 0, "", common.NewMessage("Failed to load channel: {{error}}", map[string]any{"error": err.Error()})
		}
		if channelNameRaw != "" && channel.Name != channelNameRaw {
			return 0, "", common.NewMessage("channel_id and channel_name refer to different channels")
		}
		return channel.Id, channel.Name, nil
	}
	channel, err := GetChannelByName(channelNameRaw)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return 0, "", common.NewMessage("Channel not found: {{name}}", map[string]any{"name": channelNameRaw})
		}
		return 0, "", common.NewMessage("Failed to load channel: {{error}}", map[string]any{"error": err.Error()})
	}
	return channel.Id, channel.Name, nil
}

func GetChannelByName(name string) (*Channel, error) {
	if name == "" {
		return nil, gorm.ErrRecordNotFound
	}
	channel := &Channel{}
	err := DB.Where("name = ?", name).First(channel).Error
	return channel, err
}

func parseNonNegativeIntField(raw, field string, required bool) (int, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		if required {
			return 0, common.NewMessage("{{field}} is required", map[string]any{"field": field})
		}
		return 0, nil
	}
	value, err := strconv.Atoi(raw)
	if err != nil || value < 0 {
		return 0, common.NewMessage("{{field}} must be a non-negative integer", map[string]any{"field": field})
	}
	return value, nil
}

func parseOptionalBool(raw, field string) (bool, error) {
	raw = strings.TrimSpace(strings.ToLower(raw))
	if raw == "" {
		return false, nil
	}
	switch raw {
	case "1", "true", "yes", "y":
		return true, nil
	case "0", "false", "no", "n":
		return false, nil
	default:
		return false, common.NewMessage("{{field}} must be true/false or 1/0", map[string]any{"field": field})
	}
}

func mergeLogImportMetadata(other *LogOther, raw string) error {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	if len(raw) > LogImportMaxMetadataBytes {
		return common.NewMessage("metadata_json exceeds {{max}} bytes", map[string]any{"max": LogImportMaxMetadataBytes})
	}
	var payload map[string]any
	if err := common.UnmarshalJsonStr(raw, &payload); err != nil {
		return common.NewMessage("metadata_json must be a JSON object")
	}
	if payload == nil {
		return common.NewMessage("metadata_json must be a JSON object")
	}
	for key, value := range payload {
		if isReservedLogOtherKey(key) {
			return common.NewMessage("metadata_json contains reserved key: {{key}}", map[string]any{"key": key})
		}
		if !other.SetPublic(key, value) {
			return common.NewMessage("metadata_json contains reserved key: {{key}}", map[string]any{"key": key})
		}
	}
	return nil
}

func derefExternalID(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}

func isUniqueConstraintError(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "unique") ||
		strings.Contains(msg, "duplicate") ||
		strings.Contains(msg, "uk_logs_external_id")
}
