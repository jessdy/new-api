import fs from 'node:fs/promises'
import path from 'node:path'

const LOCALES_DIR = path.resolve('src/i18n/locales')

function stableStringify(obj) {
  return JSON.stringify(obj, null, 2) + '\n'
}

const newKeys = {
  en: {
    'ICP Filing No.:': 'ICP Filing No.:',
    'Whole month': 'Whole month',
    'And {{count}} more errors': 'And {{count}} more errors',
    'CSV exceeds the maximum of {{max}} data rows':
      'CSV exceeds the maximum of {{max}} data rows',
    'CSV file exceeds the maximum size of {{max}} bytes':
      'CSV file exceeds the maximum size of {{max}} bytes',
    'CSV file is empty': 'CSV file is empty',
    'Channel not found: {{id}}': 'Channel not found: {{id}}',
    'Channel not found: {{name}}': 'Channel not found: {{name}}',
    'Download template': 'Download template',
    'Duplicate CSV column: {{column}}': 'Duplicate CSV column: {{column}}',
    'Duplicate external_id in CSV (first seen on row {{row}})':
      'Duplicate external_id in CSV (first seen on row {{row}})',
    'Failed to check external_id: {{error}}':
      'Failed to check external_id: {{error}}',
    'Failed to create log: {{error}}': 'Failed to create log: {{error}}',
    'Failed to download import template': 'Failed to download import template',
    'Failed to import logs': 'Failed to import logs',
    'Failed to load channel: {{error}}': 'Failed to load channel: {{error}}',
    'Failed to load user: {{error}}': 'Failed to load user: {{error}}',
    'Failed to parse CSV: {{error}}': 'Failed to parse CSV: {{error}}',
    'Failed to preview import': 'Failed to preview import',
    'Failed to read uploaded file': 'Failed to read uploaded file',
    Import: 'Import',
    'Import logs': 'Import logs',
    'Imported {{count}} logs': 'Imported {{count}} logs',
    'Imported error log': 'Imported error log',
    'Imported usage log': 'Imported usage log',
    'Invalid import row': 'Invalid import row',
    'Log import completed': 'Log import completed',
    'Missing required CSV column: {{column}}':
      'Missing required CSV column: {{column}}',
    'Please upload a CSV file in the file field':
      'Please upload a CSV file in the file field',
    Preview: 'Preview',
    'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid':
      'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid',
    'QuotaPerUnit is not configured': 'QuotaPerUnit is not configured',
    'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed':
      'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed',
    'Row {{row}}: {{message}}': 'Row {{row}}: {{message}}',
    'Selected file: {{name}}': 'Selected file: {{name}}',
    'USDExchangeRate is not configured': 'USDExchangeRate is not configured',
    'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.':
      'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.',
    'User not found: {{id}}': 'User not found: {{id}}',
    'User not found: {{username}}': 'User not found: {{username}}',
    'channel_id and channel_name refer to different channels':
      'channel_id and channel_name refer to different channels',
    'channel_id must be a positive integer':
      'channel_id must be a positive integer',
    'cost_amount must be a non-negative number':
      'cost_amount must be a non-negative number',
    'cost_amount or quota is required': 'cost_amount or quota is required',
    'cost_currency is required when cost_amount is set':
      'cost_currency is required when cost_amount is set',
    'cost_currency must be CNY or USD': 'cost_currency must be CNY or USD',
    'created_at is required': 'created_at is required',
    'created_at must be a positive Unix timestamp or ISO 8601 datetime':
      'created_at must be a positive Unix timestamp or ISO 8601 datetime',
    'external_id already exists': 'external_id already exists',
    'external_id exceeds {{max}} characters':
      'external_id exceeds {{max}} characters',
    'external_id is required': 'external_id is required',
    'log_type must be consume or error': 'log_type must be consume or error',
    'metadata_json contains reserved key: {{key}}':
      'metadata_json contains reserved key: {{key}}',
    'metadata_json exceeds {{max}} bytes':
      'metadata_json exceeds {{max}} bytes',
    'metadata_json must be a JSON object':
      'metadata_json must be a JSON object',
    'model_name is required': 'model_name is required',
    'quota must be a non-negative integer':
      'quota must be a non-negative integer',
    'request_id exceeds {{max}} characters':
      'request_id exceeds {{max}} characters',
    'user_id and username refer to different users':
      'user_id and username refer to different users',
    'user_id must be a positive integer': 'user_id must be a positive integer',
    'user_id or username is required': 'user_id or username is required',
    '{{field}} is required': '{{field}} is required',
    '{{field}} must be a non-negative integer':
      '{{field}} must be a non-negative integer',
    '{{field}} must be true/false or 1/0':
      '{{field}} must be true/false or 1/0',
  },
  zh: {
    'ICP Filing No.:': '备案号：',
    'Whole month': '整月',
    'And {{count}} more errors': '另有 {{count}} 条错误',
    'CSV exceeds the maximum of {{max}} data rows':
      'CSV 超过最大 {{max}} 行数据限制',
    'CSV file exceeds the maximum size of {{max}} bytes':
      'CSV 文件超过最大 {{max}} 字节限制',
    'CSV file is empty': 'CSV 文件为空',
    'Channel not found: {{id}}': '未找到渠道：{{id}}',
    'Channel not found: {{name}}': '未找到渠道：{{name}}',
    'Download template': '下载模板',
    'Duplicate CSV column: {{column}}': 'CSV 列重复：{{column}}',
    'Duplicate external_id in CSV (first seen on row {{row}})':
      'CSV 中 external_id 重复（首次出现在第 {{row}} 行）',
    'Failed to check external_id: {{error}}':
      '检查 external_id 失败：{{error}}',
    'Failed to create log: {{error}}': '创建日志失败：{{error}}',
    'Failed to download import template': '下载导入模板失败',
    'Failed to import logs': '导入日志失败',
    'Failed to load channel: {{error}}': '加载渠道失败：{{error}}',
    'Failed to load user: {{error}}': '加载用户失败：{{error}}',
    'Failed to parse CSV: {{error}}': '解析 CSV 失败：{{error}}',
    'Failed to preview import': '预检导入失败',
    'Failed to read uploaded file': '读取上传文件失败',
    Import: '导入',
    'Import logs': '导入日志',
    'Imported {{count}} logs': '已导入 {{count}} 条日志',
    'Imported error log': '导入的失败日志',
    'Imported usage log': '导入的用量日志',
    'Invalid import row': '无效的导入行',
    'Log import completed': '日志导入完成',
    'Missing required CSV column: {{column}}': '缺少必填 CSV 列：{{column}}',
    'Please upload a CSV file in the file field':
      '请在 file 字段上传 CSV 文件',
    Preview: '预检',
    'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid':
      '预检：共 {{total}} 行，可导入 {{valid}}，重复 {{duplicate}}，无效 {{invalid}}',
    'QuotaPerUnit is not configured': '未配置 QuotaPerUnit',
    'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed':
      '结果：导入 {{imported}}，跳过重复 {{skipped}}，失败 {{failed}}',
    'Row {{row}}: {{message}}': '第 {{row}} 行：{{message}}',
    'Selected file: {{name}}': '已选择文件：{{name}}',
    'USDExchangeRate is not configured': '未配置 USDExchangeRate',
    'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.':
      '上传用量日志 CSV 模板。导入的消费日志将按 quota 扣除用户余额。',
    'User not found: {{id}}': '未找到用户：{{id}}',
    'User not found: {{username}}': '未找到用户：{{username}}',
    'channel_id and channel_name refer to different channels':
      'channel_id 与 channel_name 指向不同渠道',
    'channel_id must be a positive integer': 'channel_id 必须为正整数',
    'cost_amount must be a non-negative number': 'cost_amount 必须为非负数',
    'cost_amount or quota is required': '必须填写 cost_amount 或 quota',
    'cost_currency is required when cost_amount is set':
      '填写 cost_amount 时必须填写 cost_currency',
    'cost_currency must be CNY or USD': 'cost_currency 必须为 CNY 或 USD',
    'created_at is required': 'created_at 为必填项',
    'created_at must be a positive Unix timestamp or ISO 8601 datetime':
      'created_at 必须为正 Unix 时间戳或 ISO 8601 时间',
    'external_id already exists': 'external_id 已存在',
    'external_id exceeds {{max}} characters':
      'external_id 超过 {{max}} 个字符',
    'external_id is required': 'external_id 为必填项',
    'log_type must be consume or error': 'log_type 必须为 consume 或 error',
    'metadata_json contains reserved key: {{key}}':
      'metadata_json 包含保留字段：{{key}}',
    'metadata_json exceeds {{max}} bytes':
      'metadata_json 超过 {{max}} 字节',
    'metadata_json must be a JSON object': 'metadata_json 必须是 JSON 对象',
    'model_name is required': 'model_name 为必填项',
    'quota must be a non-negative integer': 'quota 必须为非负整数',
    'request_id exceeds {{max}} characters':
      'request_id 超过 {{max}} 个字符',
    'user_id and username refer to different users':
      'user_id 与 username 指向不同用户',
    'user_id must be a positive integer': 'user_id 必须为正整数',
    'user_id or username is required': '必须填写 user_id 或 username',
    '{{field}} is required': '{{field}} 为必填项',
    '{{field}} must be a non-negative integer': '{{field}} 必须为非负整数',
    '{{field}} must be true/false or 1/0': '{{field}} 必须为 true/false 或 1/0',
  },
  'zh-TW': {
    'ICP Filing No.:': '備案號：',
    'Whole month': '整月',
    'And {{count}} more errors': '另有 {{count}} 條錯誤',
    'CSV exceeds the maximum of {{max}} data rows':
      'CSV 超過最大 {{max}} 行資料限制',
    'CSV file exceeds the maximum size of {{max}} bytes':
      'CSV 檔案超過最大 {{max}} 位元組限制',
    'CSV file is empty': 'CSV 檔案為空',
    'Channel not found: {{id}}': '找不到渠道：{{id}}',
    'Channel not found: {{name}}': '找不到渠道：{{name}}',
    'Download template': '下載範本',
    'Duplicate CSV column: {{column}}': 'CSV 欄位重複：{{column}}',
    'Duplicate external_id in CSV (first seen on row {{row}})':
      'CSV 中 external_id 重複（首次出現在第 {{row}} 行）',
    'Failed to check external_id: {{error}}':
      '檢查 external_id 失敗：{{error}}',
    'Failed to create log: {{error}}': '建立日誌失敗：{{error}}',
    'Failed to download import template': '下載匯入範本失敗',
    'Failed to import logs': '匯入日誌失敗',
    'Failed to load channel: {{error}}': '載入渠道失敗：{{error}}',
    'Failed to load user: {{error}}': '載入使用者失敗：{{error}}',
    'Failed to parse CSV: {{error}}': '解析 CSV 失敗：{{error}}',
    'Failed to preview import': '預檢匯入失敗',
    'Failed to read uploaded file': '讀取上傳檔案失敗',
    Import: '匯入',
    'Import logs': '匯入日誌',
    'Imported {{count}} logs': '已匯入 {{count}} 筆日誌',
    'Imported error log': '匯入的失敗日誌',
    'Imported usage log': '匯入的用量日誌',
    'Invalid import row': '無效的匯入列',
    'Log import completed': '日誌匯入完成',
    'Missing required CSV column: {{column}}': '缺少必填 CSV 欄位：{{column}}',
    'Please upload a CSV file in the file field':
      '請在 file 欄位上傳 CSV 檔案',
    Preview: '預檢',
    'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid':
      '預檢：共 {{total}} 列，可匯入 {{valid}}，重複 {{duplicate}}，無效 {{invalid}}',
    'QuotaPerUnit is not configured': '未設定 QuotaPerUnit',
    'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed':
      '結果：匯入 {{imported}}，略過重複 {{skipped}}，失敗 {{failed}}',
    'Row {{row}}: {{message}}': '第 {{row}} 列：{{message}}',
    'Selected file: {{name}}': '已選擇檔案：{{name}}',
    'USDExchangeRate is not configured': '未設定 USDExchangeRate',
    'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.':
      '上傳用量日誌 CSV 範本。匯入的消費日誌將按 quota 扣除使用者餘額。',
    'User not found: {{id}}': '找不到使用者：{{id}}',
    'User not found: {{username}}': '找不到使用者：{{username}}',
    'channel_id and channel_name refer to different channels':
      'channel_id 與 channel_name 指向不同渠道',
    'channel_id must be a positive integer': 'channel_id 必須為正整數',
    'cost_amount must be a non-negative number': 'cost_amount 必須為非負數',
    'cost_amount or quota is required': '必須填寫 cost_amount 或 quota',
    'cost_currency is required when cost_amount is set':
      '填寫 cost_amount 時必須填寫 cost_currency',
    'cost_currency must be CNY or USD': 'cost_currency 必須為 CNY 或 USD',
    'created_at is required': 'created_at 為必填項',
    'created_at must be a positive Unix timestamp or ISO 8601 datetime':
      'created_at 必須為正 Unix 時間戳或 ISO 8601 時間',
    'external_id already exists': 'external_id 已存在',
    'external_id exceeds {{max}} characters':
      'external_id 超過 {{max}} 個字元',
    'external_id is required': 'external_id 為必填項',
    'log_type must be consume or error': 'log_type 必須為 consume 或 error',
    'metadata_json contains reserved key: {{key}}':
      'metadata_json 包含保留欄位：{{key}}',
    'metadata_json exceeds {{max}} bytes':
      'metadata_json 超過 {{max}} 位元組',
    'metadata_json must be a JSON object': 'metadata_json 必須是 JSON 物件',
    'model_name is required': 'model_name 為必填項',
    'quota must be a non-negative integer': 'quota 必須為非負整數',
    'request_id exceeds {{max}} characters':
      'request_id 超過 {{max}} 個字元',
    'user_id and username refer to different users':
      'user_id 與 username 指向不同使用者',
    'user_id must be a positive integer': 'user_id 必須為正整數',
    'user_id or username is required': '必須填寫 user_id 或 username',
    '{{field}} is required': '{{field}} 為必填項',
    '{{field}} must be a non-negative integer': '{{field}} 必須為非負整數',
    '{{field}} must be true/false or 1/0': '{{field}} 必須為 true/false 或 1/0',
  },
  fr: {
    'ICP Filing No.:': 'N° de dépôt ICP :',
    'Whole month': 'Mois entier',
    'And {{count}} more errors': 'Et {{count}} erreurs supplémentaires',
    'CSV exceeds the maximum of {{max}} data rows':
      'Le CSV dépasse la limite de {{max}} lignes',
    'CSV file exceeds the maximum size of {{max}} bytes':
      'Le fichier CSV dépasse {{max}} octets',
    'CSV file is empty': 'Le fichier CSV est vide',
    'Channel not found: {{id}}': 'Canal introuvable : {{id}}',
    'Channel not found: {{name}}': 'Canal introuvable : {{name}}',
    'Download template': 'Télécharger le modèle',
    'Duplicate CSV column: {{column}}': 'Colonne CSV en double : {{column}}',
    'Duplicate external_id in CSV (first seen on row {{row}})':
      'external_id en double dans le CSV (première occurrence ligne {{row}})',
    'Failed to check external_id: {{error}}':
      'Échec de la vérification de external_id : {{error}}',
    'Failed to create log: {{error}}':
      'Échec de la création du journal : {{error}}',
    'Failed to download import template':
      'Échec du téléchargement du modèle',
    'Failed to import logs': "Échec de l'import des journaux",
    'Failed to load channel: {{error}}':
      'Échec du chargement du canal : {{error}}',
    'Failed to load user: {{error}}':
      "Échec du chargement de l'utilisateur : {{error}}",
    'Failed to parse CSV: {{error}}': 'Échec de l’analyse CSV : {{error}}',
    'Failed to preview import': "Échec de l'aperçu d'import",
    'Failed to read uploaded file': 'Échec de lecture du fichier',
    Import: 'Importer',
    'Import logs': 'Importer des journaux',
    'Imported {{count}} logs': '{{count}} journaux importés',
    'Imported error log': "Journal d'erreur importé",
    'Imported usage log': "Journal d'usage importé",
    'Invalid import row': "Ligne d'import invalide",
    'Log import completed': 'Import des journaux terminé',
    'Missing required CSV column: {{column}}':
      'Colonne CSV obligatoire manquante : {{column}}',
    'Please upload a CSV file in the file field':
      'Veuillez envoyer un CSV dans le champ file',
    Preview: 'Aperçu',
    'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid':
      'Aperçu : {{total}} lignes, {{valid}} prêtes, {{duplicate}} doublons, {{invalid}} invalides',
    'QuotaPerUnit is not configured': 'QuotaPerUnit non configuré',
    'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed':
      'Résultat : {{imported}} importés, {{skipped}} doublons ignorés, {{failed}} échecs',
    'Row {{row}}: {{message}}': 'Ligne {{row}} : {{message}}',
    'Selected file: {{name}}': 'Fichier sélectionné : {{name}}',
    'USDExchangeRate is not configured': 'USDExchangeRate non configuré',
    'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.':
      'Téléversez le modèle CSV. Les journaux de consommation importés débitent le solde utilisateur selon leur quota.',
    'User not found: {{id}}': 'Utilisateur introuvable : {{id}}',
    'User not found: {{username}}': 'Utilisateur introuvable : {{username}}',
    'channel_id and channel_name refer to different channels':
      'channel_id et channel_name désignent des canaux différents',
    'channel_id must be a positive integer':
      'channel_id doit être un entier positif',
    'cost_amount must be a non-negative number':
      'cost_amount doit être un nombre positif ou nul',
    'cost_amount or quota is required': 'cost_amount ou quota est requis',
    'cost_currency is required when cost_amount is set':
      'cost_currency est requis si cost_amount est renseigné',
    'cost_currency must be CNY or USD': 'cost_currency doit être CNY ou USD',
    'created_at is required': 'created_at est requis',
    'created_at must be a positive Unix timestamp or ISO 8601 datetime':
      'created_at doit être un timestamp Unix positif ou une date ISO 8601',
    'external_id already exists': 'external_id existe déjà',
    'external_id exceeds {{max}} characters':
      'external_id dépasse {{max}} caractères',
    'external_id is required': 'external_id est requis',
    'log_type must be consume or error':
      'log_type doit être consume ou error',
    'metadata_json contains reserved key: {{key}}':
      'metadata_json contient une clé réservée : {{key}}',
    'metadata_json exceeds {{max}} bytes':
      'metadata_json dépasse {{max}} octets',
    'metadata_json must be a JSON object':
      'metadata_json doit être un objet JSON',
    'model_name is required': 'model_name est requis',
    'quota must be a non-negative integer':
      'quota doit être un entier positif ou nul',
    'request_id exceeds {{max}} characters':
      'request_id dépasse {{max}} caractères',
    'user_id and username refer to different users':
      'user_id et username désignent des utilisateurs différents',
    'user_id must be a positive integer':
      'user_id doit être un entier positif',
    'user_id or username is required': 'user_id ou username est requis',
    '{{field}} is required': '{{field}} est requis',
    '{{field}} must be a non-negative integer':
      '{{field}} doit être un entier positif ou nul',
    '{{field}} must be true/false or 1/0':
      '{{field}} doit être true/false ou 1/0',
  },
  ja: {
    'ICP Filing No.:': 'ICP登録番号：',
    'Whole month': '月全体',
    'And {{count}} more errors': '他に {{count}} 件のエラー',
    'CSV exceeds the maximum of {{max}} data rows':
      'CSV が最大 {{max}} 行を超えています',
    'CSV file exceeds the maximum size of {{max}} bytes':
      'CSV ファイルが最大 {{max}} バイトを超えています',
    'CSV file is empty': 'CSV ファイルが空です',
    'Channel not found: {{id}}': 'チャネルが見つかりません: {{id}}',
    'Channel not found: {{name}}': 'チャネルが見つかりません: {{name}}',
    'Download template': 'テンプレートをダウンロード',
    'Duplicate CSV column: {{column}}': 'CSV 列が重複しています: {{column}}',
    'Duplicate external_id in CSV (first seen on row {{row}})':
      'CSV 内の external_id が重複しています（初出は {{row}} 行目）',
    'Failed to check external_id: {{error}}':
      'external_id の確認に失敗しました: {{error}}',
    'Failed to create log: {{error}}': 'ログの作成に失敗しました: {{error}}',
    'Failed to download import template':
      'インポートテンプレートのダウンロードに失敗しました',
    'Failed to import logs': 'ログのインポートに失敗しました',
    'Failed to load channel: {{error}}':
      'チャネルの読み込みに失敗しました: {{error}}',
    'Failed to load user: {{error}}':
      'ユーザーの読み込みに失敗しました: {{error}}',
    'Failed to parse CSV: {{error}}': 'CSV の解析に失敗しました: {{error}}',
    'Failed to preview import': 'インポートのプレビューに失敗しました',
    'Failed to read uploaded file': 'アップロードファイルの読み取りに失敗しました',
    Import: 'インポート',
    'Import logs': 'ログをインポート',
    'Imported {{count}} logs': '{{count}} 件のログをインポートしました',
    'Imported error log': 'インポートされたエラーログ',
    'Imported usage log': 'インポートされた使用ログ',
    'Invalid import row': '無効なインポート行',
    'Log import completed': 'ログのインポートが完了しました',
    'Missing required CSV column: {{column}}':
      '必須の CSV 列がありません: {{column}}',
    'Please upload a CSV file in the file field':
      'file フィールドに CSV をアップロードしてください',
    Preview: 'プレビュー',
    'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid':
      'プレビュー: 全 {{total}} 行、準備完了 {{valid}}、重複 {{duplicate}}、無効 {{invalid}}',
    'QuotaPerUnit is not configured': 'QuotaPerUnit が設定されていません',
    'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed':
      '結果: インポート {{imported}}、重複スキップ {{skipped}}、失敗 {{failed}}',
    'Row {{row}}: {{message}}': '{{row}} 行目: {{message}}',
    'Selected file: {{name}}': '選択中のファイル: {{name}}',
    'USDExchangeRate is not configured':
      'USDExchangeRate が設定されていません',
    'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.':
      '使用ログ CSV テンプレートをアップロードします。インポートされた消費ログは quota に応じてユーザー残高から差し引かれます。',
    'User not found: {{id}}': 'ユーザーが見つかりません: {{id}}',
    'User not found: {{username}}': 'ユーザーが見つかりません: {{username}}',
    'channel_id and channel_name refer to different channels':
      'channel_id と channel_name が異なるチャネルを指しています',
    'channel_id must be a positive integer':
      'channel_id は正の整数である必要があります',
    'cost_amount must be a non-negative number':
      'cost_amount は 0 以上の数値である必要があります',
    'cost_amount or quota is required':
      'cost_amount または quota が必要です',
    'cost_currency is required when cost_amount is set':
      'cost_amount を指定する場合は cost_currency が必要です',
    'cost_currency must be CNY or USD':
      'cost_currency は CNY または USD である必要があります',
    'created_at is required': 'created_at は必須です',
    'created_at must be a positive Unix timestamp or ISO 8601 datetime':
      'created_at は正の Unix タイムスタンプまたは ISO 8601 日時である必要があります',
    'external_id already exists': 'external_id は既に存在します',
    'external_id exceeds {{max}} characters':
      'external_id が {{max}} 文字を超えています',
    'external_id is required': 'external_id は必須です',
    'log_type must be consume or error':
      'log_type は consume または error である必要があります',
    'metadata_json contains reserved key: {{key}}':
      'metadata_json に予約キーがあります: {{key}}',
    'metadata_json exceeds {{max}} bytes':
      'metadata_json が {{max}} バイトを超えています',
    'metadata_json must be a JSON object':
      'metadata_json は JSON オブジェクトである必要があります',
    'model_name is required': 'model_name は必須です',
    'quota must be a non-negative integer':
      'quota は 0 以上の整数である必要があります',
    'request_id exceeds {{max}} characters':
      'request_id が {{max}} 文字を超えています',
    'user_id and username refer to different users':
      'user_id と username が異なるユーザーを指しています',
    'user_id must be a positive integer':
      'user_id は正の整数である必要があります',
    'user_id or username is required':
      'user_id または username が必要です',
    '{{field}} is required': '{{field}} は必須です',
    '{{field}} must be a non-negative integer':
      '{{field}} は 0 以上の整数である必要があります',
    '{{field}} must be true/false or 1/0':
      '{{field}} は true/false または 1/0 である必要があります',
  },
  ru: {
    'ICP Filing No.:': 'Номер ICP:',
    'Whole month': 'Весь месяц',
    'And {{count}} more errors': 'И ещё {{count}} ошибок',
    'CSV exceeds the maximum of {{max}} data rows':
      'CSV превышает лимит в {{max}} строк',
    'CSV file exceeds the maximum size of {{max}} bytes':
      'CSV-файл превышает {{max}} байт',
    'CSV file is empty': 'CSV-файл пуст',
    'Channel not found: {{id}}': 'Канал не найден: {{id}}',
    'Channel not found: {{name}}': 'Канал не найден: {{name}}',
    'Download template': 'Скачать шаблон',
    'Duplicate CSV column: {{column}}': 'Дублирующий столбец CSV: {{column}}',
    'Duplicate external_id in CSV (first seen on row {{row}})':
      'Дублирующий external_id в CSV (впервые в строке {{row}})',
    'Failed to check external_id: {{error}}':
      'Не удалось проверить external_id: {{error}}',
    'Failed to create log: {{error}}':
      'Не удалось создать журнал: {{error}}',
    'Failed to download import template':
      'Не удалось скачать шаблон импорта',
    'Failed to import logs': 'Не удалось импортировать журналы',
    'Failed to load channel: {{error}}':
      'Не удалось загрузить канал: {{error}}',
    'Failed to load user: {{error}}':
      'Не удалось загрузить пользователя: {{error}}',
    'Failed to parse CSV: {{error}}': 'Не удалось разобрать CSV: {{error}}',
    'Failed to preview import': 'Не удалось выполнить предпросмотр импорта',
    'Failed to read uploaded file': 'Не удалось прочитать загруженный файл',
    Import: 'Импорт',
    'Import logs': 'Импорт журналов',
    'Imported {{count}} logs': 'Импортировано журналов: {{count}}',
    'Imported error log': 'Импортированный журнал ошибки',
    'Imported usage log': 'Импортированный журнал использования',
    'Invalid import row': 'Некорректная строка импорта',
    'Log import completed': 'Импорт журналов завершён',
    'Missing required CSV column: {{column}}':
      'Отсутствует обязательный столбец CSV: {{column}}',
    'Please upload a CSV file in the file field':
      'Загрузите CSV в поле file',
    Preview: 'Предпросмотр',
    'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid':
      'Предпросмотр: {{total}} строк, готово {{valid}}, дубликатов {{duplicate}}, недействительных {{invalid}}',
    'QuotaPerUnit is not configured': 'QuotaPerUnit не настроен',
    'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed':
      'Результат: импортировано {{imported}}, пропущено дубликатов {{skipped}}, ошибок {{failed}}',
    'Row {{row}}: {{message}}': 'Строка {{row}}: {{message}}',
    'Selected file: {{name}}': 'Выбранный файл: {{name}}',
    'USDExchangeRate is not configured': 'USDExchangeRate не настроен',
    'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.':
      'Загрузите CSV-шаблон. Импортированные журналы расхода списывают баланс пользователя по значению quota.',
    'User not found: {{id}}': 'Пользователь не найден: {{id}}',
    'User not found: {{username}}': 'Пользователь не найден: {{username}}',
    'channel_id and channel_name refer to different channels':
      'channel_id и channel_name указывают на разные каналы',
    'channel_id must be a positive integer':
      'channel_id должен быть положительным целым числом',
    'cost_amount must be a non-negative number':
      'cost_amount должен быть неотрицательным числом',
    'cost_amount or quota is required': 'Нужен cost_amount или quota',
    'cost_currency is required when cost_amount is set':
      'При указании cost_amount нужен cost_currency',
    'cost_currency must be CNY or USD':
      'cost_currency должен быть CNY или USD',
    'created_at is required': 'created_at обязателен',
    'created_at must be a positive Unix timestamp or ISO 8601 datetime':
      'created_at должен быть положительным Unix-временем или ISO 8601',
    'external_id already exists': 'external_id уже существует',
    'external_id exceeds {{max}} characters':
      'external_id превышает {{max}} символов',
    'external_id is required': 'external_id обязателен',
    'log_type must be consume or error':
      'log_type должен быть consume или error',
    'metadata_json contains reserved key: {{key}}':
      'metadata_json содержит зарезервированный ключ: {{key}}',
    'metadata_json exceeds {{max}} bytes':
      'metadata_json превышает {{max}} байт',
    'metadata_json must be a JSON object':
      'metadata_json должен быть JSON-объектом',
    'model_name is required': 'model_name обязателен',
    'quota must be a non-negative integer':
      'quota должен быть неотрицательным целым числом',
    'request_id exceeds {{max}} characters':
      'request_id превышает {{max}} символов',
    'user_id and username refer to different users':
      'user_id и username указывают на разных пользователей',
    'user_id must be a positive integer':
      'user_id должен быть положительным целым числом',
    'user_id or username is required': 'Нужен user_id или username',
    '{{field}} is required': '{{field}} обязателен',
    '{{field}} must be a non-negative integer':
      '{{field}} должен быть неотрицательным целым числом',
    '{{field}} must be true/false or 1/0':
      '{{field}} должен быть true/false или 1/0',
  },
  vi: {
    'ICP Filing No.:': 'Số hồ sơ ICP:',
    'Whole month': 'Cả tháng',
    'And {{count}} more errors': 'Và {{count}} lỗi khác',
    'CSV exceeds the maximum of {{max}} data rows':
      'CSV vượt quá tối đa {{max}} dòng',
    'CSV file exceeds the maximum size of {{max}} bytes':
      'Tệp CSV vượt quá {{max}} byte',
    'CSV file is empty': 'Tệp CSV trống',
    'Channel not found: {{id}}': 'Không tìm thấy kênh: {{id}}',
    'Channel not found: {{name}}': 'Không tìm thấy kênh: {{name}}',
    'Download template': 'Tải mẫu',
    'Duplicate CSV column: {{column}}': 'Cột CSV trùng lặp: {{column}}',
    'Duplicate external_id in CSV (first seen on row {{row}})':
      'external_id trùng trong CSV (xuất hiện đầu ở dòng {{row}})',
    'Failed to check external_id: {{error}}':
      'Không kiểm tra được external_id: {{error}}',
    'Failed to create log: {{error}}': 'Không tạo được nhật ký: {{error}}',
    'Failed to download import template': 'Không tải được mẫu nhập',
    'Failed to import logs': 'Không nhập được nhật ký',
    'Failed to load channel: {{error}}': 'Không tải được kênh: {{error}}',
    'Failed to load user: {{error}}':
      'Không tải được người dùng: {{error}}',
    'Failed to parse CSV: {{error}}': 'Không phân tích được CSV: {{error}}',
    'Failed to preview import': 'Không xem trước được bản nhập',
    'Failed to read uploaded file': 'Không đọc được tệp tải lên',
    Import: 'Nhập',
    'Import logs': 'Nhập nhật ký',
    'Imported {{count}} logs': 'Đã nhập {{count}} nhật ký',
    'Imported error log': 'Nhật ký lỗi đã nhập',
    'Imported usage log': 'Nhật ký sử dụng đã nhập',
    'Invalid import row': 'Dòng nhập không hợp lệ',
    'Log import completed': 'Nhập nhật ký hoàn tất',
    'Missing required CSV column: {{column}}':
      'Thiếu cột CSV bắt buộc: {{column}}',
    'Please upload a CSV file in the file field':
      'Hãy tải CSV lên trường file',
    Preview: 'Xem trước',
    'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid':
      'Xem trước: {{total}} dòng, sẵn sàng {{valid}}, trùng {{duplicate}}, không hợp lệ {{invalid}}',
    'QuotaPerUnit is not configured': 'Chưa cấu hình QuotaPerUnit',
    'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed':
      'Kết quả: nhập {{imported}}, bỏ trùng {{skipped}}, thất bại {{failed}}',
    'Row {{row}}: {{message}}': 'Dòng {{row}}: {{message}}',
    'Selected file: {{name}}': 'Tệp đã chọn: {{name}}',
    'USDExchangeRate is not configured': 'Chưa cấu hình USDExchangeRate',
    'Upload the usage-log CSV template. Imported consume logs are charged to the user balance by their quota.':
      'Tải lên mẫu CSV nhật ký sử dụng. Nhật ký tiêu thụ được nhập sẽ trừ số dư người dùng theo quota.',
    'User not found: {{id}}': 'Không tìm thấy người dùng: {{id}}',
    'User not found: {{username}}': 'Không tìm thấy người dùng: {{username}}',
    'channel_id and channel_name refer to different channels':
      'channel_id và channel_name trỏ tới các kênh khác nhau',
    'channel_id must be a positive integer':
      'channel_id phải là số nguyên dương',
    'cost_amount must be a non-negative number':
      'cost_amount phải là số không âm',
    'cost_amount or quota is required': 'Cần cost_amount hoặc quota',
    'cost_currency is required when cost_amount is set':
      'Khi có cost_amount thì cần cost_currency',
    'cost_currency must be CNY or USD':
      'cost_currency phải là CNY hoặc USD',
    'created_at is required': 'created_at là bắt buộc',
    'created_at must be a positive Unix timestamp or ISO 8601 datetime':
      'created_at phải là Unix timestamp dương hoặc thời gian ISO 8601',
    'external_id already exists': 'external_id đã tồn tại',
    'external_id exceeds {{max}} characters':
      'external_id vượt quá {{max}} ký tự',
    'external_id is required': 'external_id là bắt buộc',
    'log_type must be consume or error':
      'log_type phải là consume hoặc error',
    'metadata_json contains reserved key: {{key}}':
      'metadata_json chứa khóa dành riêng: {{key}}',
    'metadata_json exceeds {{max}} bytes':
      'metadata_json vượt quá {{max}} byte',
    'metadata_json must be a JSON object':
      'metadata_json phải là đối tượng JSON',
    'model_name is required': 'model_name là bắt buộc',
    'quota must be a non-negative integer':
      'quota phải là số nguyên không âm',
    'request_id exceeds {{max}} characters':
      'request_id vượt quá {{max}} ký tự',
    'user_id and username refer to different users':
      'user_id và username trỏ tới người dùng khác nhau',
    'user_id must be a positive integer':
      'user_id phải là số nguyên dương',
    'user_id or username is required': 'Cần user_id hoặc username',
    '{{field}} is required': '{{field}} là bắt buộc',
    '{{field}} must be a non-negative integer':
      '{{field}} phải là số nguyên không âm',
    '{{field}} must be true/false or 1/0':
      '{{field}} phải là true/false hoặc 1/0',
  },
}

async function main() {
  let totalAdded = 0

  for (const [locale, trans] of Object.entries(newKeys)) {
    const filePath = path.join(LOCALES_DIR, `${locale}.json`)
    const raw = await fs.readFile(filePath, 'utf8')
    const data = JSON.parse(raw)
    const translation = data.translation || data
    let added = 0

    for (const [key, value] of Object.entries(trans)) {
      if (!(key in translation)) {
        translation[key] = value
        added++
      } else if (translation[key] === key && value !== key) {
        translation[key] = value
        added++
      }
    }

    const sorted = Object.fromEntries(
      Object.keys(translation)
        .sort((a, b) => a.localeCompare(b))
        .map((k) => [k, translation[k]])
    )

    if (data.translation) {
      data.translation = sorted
      await fs.writeFile(filePath, stableStringify(data))
    } else {
      await fs.writeFile(filePath, stableStringify(sorted))
    }

    console.log(`${locale}: ${added} translations applied`)
    totalAdded += added
  }

  console.log(`Total: ${totalAdded}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
