# xtfac 使用日志导入模板 v1

在模型服务（new-api）管理后台 **使用日志 → 通用日志** 中，管理员可点击「导入」，上传本模板 CSV。也可通过接口：

- `GET /api/log/import/template` 下载空白模板
- `POST /api/log/import/preview` 预检（不写库）
- `POST /api/log/import` 执行导入（`multipart/form-data`，字段名 `file`）

导入按 `external_id` 幂等去重；写入历史日志与用量统计，并按 `quota` 扣除用户余额（`log_type=consume`）。

## 文件

- `xtfac-log-import-template-v1.csv`：只有表头的空白模板。
- `xtfac-log-import-template-v1-example.csv`：包含一行示例，便于确认格式。

编码使用 UTF-8，字段顺序不要调整。导入时以字段名匹配，不以列顺序匹配。

## 必填与二选一

- `external_id`、`created_at`、`log_type`、`model_name`、`prompt_tokens`、`completion_tokens` 必填。
- `user_id` 和 `username` 至少填一个；两个都填时必须指向同一用户。
- `cost_amount` 和 `quota` 至少填一个；有 `quota` 时优先使用 `quota`。
- 填 `cost_amount` 时必须填 `cost_currency`，值为 `CNY` 或 `USD`。

## 字段说明

| 字段 | 说明 |
|---|---|
| `external_id` | 来源平台日志唯一 ID，用于幂等去重。 |
| `created_at` | ISO 8601 带时区，或 Unix 秒。 |
| `log_type` | `consume` 或 `error`。 |
| `user_id` | xtfac 用户 ID。 |
| `username` | xtfac 用户名。 |
| `model_name` | 模型名称。 |
| `prompt_tokens` | 输入 tokens，非负整数。 |
| `completion_tokens` | 输出 tokens，非负整数。 |
| `cache_read_tokens` | 缓存读取 tokens，可选。 |
| `cache_write_tokens` | 缓存写入 tokens，可选。 |
| `duration_ms` | 请求耗时毫秒，可选。 |
| `is_stream` | `true`/`false` 或 `1`/`0`。 |
| `cost_amount` | 整条请求总费用，不是单价。 |
| `cost_currency` | `CNY` 或 `USD`。 |
| `quota` | xtfac 内部额度整数。 |
| `channel_id` | xtfac 渠道 ID，可选。 |
| `channel_name` | 渠道名称，仅用于匹配，可选。 |
| `token_name` | xtfac 令牌名称，可选。 |
| `group` | 分组，默认 `default`。 |
| `request_id` | 来源请求 ID，可选，最长 64 字符。 |
| `upstream_request_id` | 上游请求 ID，可选。 |
| `ip` | 来源 IP，可选。 |
| `error_code` | 失败日志错误码，可选。 |
| `error_message` | 失败日志错误信息，可选。 |
| `metadata_json` | 公开扩展 JSON，最大 8KB，不得包含密钥或认证信息。 |

## 费用换算

```text
USD: quota = round(cost_amount * QuotaPerUnit)
CNY: quota = round(cost_amount / USDExchangeRate * QuotaPerUnit)
```

当前系统 `QuotaPerUnit=500000`、`USDExchangeRate=7`。示例中的 `0.021 CNY` 对应 `1500 quota`。

## 注意

- 导入的消费日志按 `quota` 扣除用户余额并累计已用额度，不调用模型，不扣令牌额度。错误日志不扣费。
- 不要填写 API Key、Cookie、Authorization 等敏感信息。
- 失败请求使用 `log_type=error`，并把错误码和错误信息填入对应字段。
- `metadata_json` 必须是 JSON 对象；保留字段会被拒绝或清理。
