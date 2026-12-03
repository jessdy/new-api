package controller

import (
	"fmt"
	"net/http"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"

	"github.com/gin-gonic/gin"
)

const (
	logImportTemplateFilename = "xtfac-log-import-template-v1.csv"
	logImportMaxUploadBytes   = 5 << 20 // 5 MiB
)

var logImportTemplateCSV = []byte(
	"external_id,created_at,log_type,user_id,username,model_name,prompt_tokens,completion_tokens,cache_read_tokens,cache_write_tokens,duration_ms,is_stream,cost_amount,cost_currency,quota,channel_id,channel_name,token_name,group,request_id,upstream_request_id,ip,error_code,error_message,metadata_json\n",
)

// DownloadLogImportTemplate returns the blank UTF-8 CSV template.
func DownloadLogImportTemplate(c *gin.Context) {
	c.Header("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, logImportTemplateFilename))
	c.Data(http.StatusOK, "text/csv; charset=utf-8", logImportTemplateCSV)
}

// PreviewLogImport dry-runs a CSV upload without writing logs.
func PreviewLogImport(c *gin.Context) {
	rows, err := readLogImportUpload(c)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	common.ApiSuccess(c, model.PreviewLogImport(rows))
}

// ImportLogs writes validated CSV rows as historical usage logs and debits
// the user balance for consume rows.
func ImportLogs(c *gin.Context) {
	rows, err := readLogImportUpload(c)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	result := model.ImportLogRows(rows)
	common.ApiSuccessT(c, "Log import completed", result)
}

func readLogImportUpload(c *gin.Context) ([]model.LogImportRow, error) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, logImportMaxUploadBytes)
	fileHeader, err := c.FormFile("file")
	if err != nil {
		return nil, common.NewMessage("Please upload a CSV file in the file field")
	}
	if fileHeader.Size > logImportMaxUploadBytes {
		return nil, common.NewMessage("CSV file exceeds the maximum size of {{max}} bytes", map[string]any{"max": logImportMaxUploadBytes})
	}
	file, err := fileHeader.Open()
	if err != nil {
		return nil, common.NewMessage("Failed to read uploaded file")
	}
	defer file.Close()
	return model.ParseLogImportCSV(file)
}
