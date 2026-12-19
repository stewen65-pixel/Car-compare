# 零維護・0 元免綁卡・24/7 自動收錄互動比較網站 — 通用專案藍圖模板

> **使用方式**：下次想做任何領域的候選比較網站（例如：咖啡機、露營裝備、相機鏡頭、嬰兒推車、筆電、家電、自行車、租屋清單等），只要**填寫下方「【我的新專案需求】」區塊，把整份 `.md` 直接貼給 AI（或附上這份模板連結）**，AI 就能完整復刻一套「**互動比較網頁 ＋ Google Sheet 原始資料 ＋ 每 5 分鐘雲端巡檢 ＋ 免人工自動查證上架 ＋ 0 元免綁卡 ＋ 免開電腦 ＋ 零維護**」的完整專案。
>
> **完整已上線實戰參考 Repo**：`https://github.com/stewen65-pixel/Car-compare`（車輛候選清單，已 24/7 無人值守自動收錄運行中）

---

## 🎯 【我的新專案需求】（每次開新專案只需填這一段）

```yaml
專案名稱: "<例如：義式咖啡機候選清單>"
GitHub_Repo_名稱: "<例如：Espresso-compare>"
Cloudflare_Worker_名稱: "<例如：espresso-compare-api>"
語系與地區標準: "繁體中文（台灣）"

資料來源規則:
  權威來源要求: "<例如：一律以台灣總代理／原廠官網規格表為主；同系列多版本預設收錄最高階／旗艦款>"
  封鎖來源: "論壇、社群貼文、影片平台、二手平台、非官方部落格、縮網址"

首批預設候選清單:
  - "<候選項目 1>"
  - "<候選項目 2>"
  - "<候選項目 3>"
  - "<候選項目 4>"

核心比較維度與亮點篩選:
  必查關鍵規格:
    - "<例如：鍋爐類型（雙鍋爐／熱交換／單鍋爐）與 PID 溫控>"
    - "<例如：外觀尺寸（寬×深×高 mm）與水箱容量（L）>"
    - "<例如：建議售價（台幣）與保固條件>"
  卡片亮點徽章與快速篩選:
    - "<例如：雙鍋爐標配>"
    - "<例如：支援 PID 控溫>"
    - "<例如：可接外接水源>"
  預設排序方式: "最新加入置頂（可切換價格／核心數值高低排序）"

衍生與同步需求:
  是否建立_Google_Sheet_原始資料: true
  Sheet_分頁名稱: "規格總表"
  是否自動生成比例尺寸圖_SVG: true
  自動巡檢頻率: "每 5 分鐘（*/5 * * * *）"
  通知偏好: "全程靜默（不寄 Email、不發手機推播、不自動開 Issue）"
```

---

## 一、核心架構與「永遠 0 元免維護」設計原理

整套系統完全建構在**三大永久免費、免綁信用卡的雲端服務**上，**不需要個人電腦開機、不需要定期續約伺服器、也不依賴 Antigravity `/automation` 或任何常駐環境變數**。

```mermaid
flowchart LR
    U["任何訪客 / 親友瀏覽器"] -->|"瀏覽、篩選、並列比較"| GHP["GitHub Pages 靜態網站"]
    U -->|"免登入提交新項目 / 寫優缺點筆記"| CFW["Cloudflare Worker API"]
    CFW <-->|"讀寫待收錄佇列與筆記"| KV["Cloudflare KV 資料庫"]
    CRON["Cloudflare Cron Trigger\n每 5 分鐘巡檢 (0 元)"] -->|"無新單：只讀不觸發\n有新單：事件驅動喚醒"| CFW

    CFW -->|"POST workflow_dispatch\n(單一 Repo Actions PAT)"| GHA["GitHub Actions\nauto-ingest.yml (公開 Repo 免費)"]
    GHA -->|"1. 免費 Gemini 4 Helium\n+ url_context + Bing RSS 查證"| GEM["Google AI Studio\nFree Tier (免綁卡)"]
    GHA -->|"2. 下載驗證圖片 / 產 SVG / 寫 JSON"| REPO["GitHub Repository (main)"]
    GHA -->|"3. 內建 deploy_pages 直接發布"| GHP
    GHA -->|"4. (選配) Apps Script 覆寫試算表"| SHEET["Google Sheet 原始資料"]
    GHA -->|"5. git push 成功後 mark-done 結案"| CFW
```

### 為什麼這套架構能做到「0 元、免綁卡、免維護、永不停擺」？

| 雲端元件 | 擔任角色 | 免費額度（免綁信用卡） | 設計巧思與避坑重點 |
| --- | --- | --- | --- |
| **GitHub Pages** | 託管純靜態互動前端（`site/`） | 公開 Repo 免費、全球 CDN、無冷啟動 | `auto-ingest.yml` 內建 `deploy_pages` Job，解決 `GITHUB_TOKEN` push 不觸發 `pages.yml` 的限制 |
| **Cloudflare Workers Free** | 免登入收件 API、官方網址驗證、雲端優缺點筆記、事件喚醒器 | **每天 100,000 次請求**（超額僅當日暫停，永遠 0 元） | 無冷啟動、台灣延遲極低；不需綁信用卡，絕無意外帳單 |
| **Cloudflare Workers KV** | 存放待收錄申請、訪客筆記、巡檢心跳與派發冷卻狀態 | **每天 100,000 次讀 / 1,000 次寫 / 1 GB** | 搭配「智慧省寫入節流」，每 5 分鐘巡檢但每日僅約 **24 次寫入（2.4%）**，單一帳號可同時養 20+ 個專案 |
| **Cloudflare Cron Trigger** | 每 5 分鐘背景自動巡檢（`*/5 * * * *`） | 每個帳號免費 **5 個 Cron Triggers** | **不會像 GitHub Actions 排程因 60 天沒 commit 自動停用** |
| **GitHub Actions + Gemini Free Tier** | 僅在有新申請時被 Worker 喚醒執行 `scripts/auto_ingest.py` | 公開 Repo Actions **免費無上限**；Gemini 免費層免綁卡 | 事件驅動，無新資料時完全零執行；不消耗任何付費 AI 或個人帳號對話額度 |
| **Google Apps Script（選配）** | 50 行腳本接收 JSON 自動更新 Google Sheet | Google 帳號內建 **完全免費** | 免建 GCP Service Account、免綁計費專案、無憑證過期問題 |

---

## 二、標準專案目錄結構

AI 建立新專案時請一律採用此清晰分層結構（純靜態 HTML/CSS/JS + 純 Python 3 標準庫，**零打包工具、零第三方套件依賴**，GitHub Actions 啟動只需 ~10 秒）：

```text
<Repo-Root>/
├── AGENTS.md                           # 專案資料查證與維運規範（供任何 AI 對話自動遵守）
├── README.md                           # 專案簡介與線上網址
├── .gitignore                          # 嚴格排除 .worker-config.json、.sheet-config.json、.env
├── .github/
│   └── workflows/
│       ├── pages.yml                   # 一般 push main 時自動部署 ./site 到 GitHub Pages
│       ├── auto-ingest.yml             # 事件驅動全自動收錄 + 內建 deploy_pages Job
│       └── check-inbox.yml             # 每日靜默健檢報表（只寫 Job Summary，不開 Issue 不寄信）
├── worker/
│   ├── index.js                        # Cloudflare Worker（API + 官方網域驗證 + 5 分鐘 Cron + 事件喚醒）
│   └── wrangler.jsonc                  # Worker 設定與 */5 * * * * Cron Trigger 宣告
├── scripts/
│   ├── generate_assets_and_data.py     # 批次初始化資料與比例尺碼 SVG 生成器（make_dim_svg）
│   ├── sync.py                         # 雙向同步工具（push/pull Sheet、inbox/digest/cron-run/mark-done/add-item）
│   ├── auto_ingest.py                  # 純標準庫全自動收錄引擎（Gemini + url_context + 圖片驗證 + Sheet Webhook）
│   └── apps_script_sheet_sync.gs       # 50 行免費 Google Sheet Apps Script 同步接收端
├── research/
│   └── <item-id>.json                  # 每個收錄項目的完整查證 JSON 原始檔（可追溯來源）
├── docs/
│   └── CLOUD_AUTOMATION_GUIDE.md       # 本專案專屬維運與密鑰設定紀錄
└── site/
    ├── index.html                      # 主比較站（三重視圖：卡片總覽 / 並列比較 / 完整規格總表）
    ├── add.html                        # 免登入「新增候選項目」與共享待收錄佇列頁
    ├── styles.css                      # 響應式設計系統（桌機／手機自適應、不裁切徽章）
    ├── app.js                          # 主頁互動邏輯（搜尋、篩選、排序、2-4項並列比較、雲端筆記、CSV/MD匯出）
    ├── add.js                          # 新增頁邏輯（官方網址驗證、PDF檔名解析、多版本快選、共享佇列）
    ├── data/
    │   ├── items.json                  # 結構化完整資料（依領域命名，例如 cars.json / tents.json）
    │   └── items.js                    # window.ITEM_DATA 同步包裝（支援免伺服器直接開啟）
    └── images/
        ├── <id>_ext.jpg                # 驗證通過之無浮水印主圖
        ├── <id>_detail.jpg             # （選配）第二視角／內裝／結構圖
        └── <id>_dim.svg                # 程式生成之等比例尺寸與關鍵數值藍圖
```

---

## 三、互動式前端網頁設計規格（`site/`）

### 1. 主比較站（`index.html` + `app.js` + `styles.css`）
- **三重視圖切換**：
  1. **卡片總覽（Catalog）**：
     - 即時關鍵字搜尋（涵蓋品牌、型號、關鍵規格、優缺點、心得筆記）。
     - 分類膠囊 ＋ **核心亮點開關膠囊**（依使用者在需求區指定的重點指標設計，例如「標配某核心功能」「隱藏停產款」「全部切換顯示尺碼圖」）。
     - 多維度排序選單（預設順序、反向順序、價格低→高／高→低、關鍵數值高低）。
     - 每張卡片右上角提供 **即時圖資切換**（「外觀 / 細節 / 尺碼圖」），點擊圖片可開啟全螢幕 **燈箱（Lightbox）** 左右瀏覽。
     - 顯示「推薦人」標籤、關鍵規格摘要格與「加入比較」勾選鈕。
  2. **並列比較（Side-by-Side Compare，2–4 項）**：
     - 提供 3～5 組「一鍵快速比較組合（Presets）」。
     - **視覺化比例長條圖（Scale Bars）**：關鍵數值自動標記「最佳王」徽章（`.best-pill` 務必設 `flex-shrink: 0` 並搭配外層 `min-width: 0` 容器，避免長名稱裁切徽章！）。
     - **僅顯示差異項目（Diff Only）** 切換開關。
     - 並列顯示圖片／尺碼圖對比與完整分組規格表。
  3. **完整規格總表（Matrix）**：
     - 固定左側項目名稱欄、可橫向捲動與點表頭排序。
     - 一鍵匯出 **CSV（含 UTF-8 BOM，Excel 開啟不亂碼）** 與 **Markdown 比較表**。
- **免登入訪客雲端優缺點筆記**：
  - 任何訪客可填暱稱（記憶於 `localStorage`）直接新增「優點」或「缺點」筆記，透過 `POST /api/notes/:itemId` 即時寫入 Cloudflare KV，所有人同步可見。
  - 寫入時 Worker 回傳一次性 `deleteToken` 存於該訪客瀏覽器 `localStorage`，讓原作者可刪除自己留的筆記；公開 `GET /api/notes` 必須自動剝除 `delete_token_hash`。
- **共享待加入徽章**：頁首顯示 `待加入 X 筆`，即時從 Worker `GET /api/requests?status=pending` 讀取並導向 `add.html#pending-section`。
- **快取防呆**：所有靜態資源（`styles.css?v=...`、`items.js?v=...`、`app.js?v=...`、`add.js?v=...`）皆加上 `?v=YYYYMMDD-HHMM` 版本參數，每次自動收錄都會自動遞增，防止手機瀏覽器吃到舊快取。

### 2. 免登入「新增候選項目」頁（`add.html` + `add.js`）
- **嚴格原則：絕不實作「僅存本機 localStorage 的自訂項目模式」**（否則只有提交者自己看得到，親友看不到）。所有新項目統一送進 Cloudflare Worker 共享佇列，並於 5 分鐘內自動收錄為正式共享項目。
- **三步驟防呆流程**：
  1. **貼上官方網址並驗證**：呼叫 `POST /api/verify`，同時做前後端雙重網域檢查——白名單放行官方／總代理網域，明確拒絕社群、論壇、影音、二手、電商與縮網址並給出友善中文提示。若網址是 `.pdf` 規配表，前端直接解析檔名推斷品牌與車型／型號。
  2. **指定版本與筆記（選填）**：支援「若未指定版本，自動收錄該系列官方最高階／頂規」說明，若偵測到常見多版本系列可顯示一鍵點選版本膠囊；可選填推薦人暱稱、優點、疑問／缺點。
  3. **送出並即時顯示於共享待收錄清單**：呼叫 `POST /api/requests`（重複網址自動回傳 HTTP `409` 防重複），送出後立刻出現在下方共享待收錄區，清楚告知「系統每 5 分鐘自動查證並上架，完成後狀態會自動轉為『已收錄上線』」。

---

## 四、24/7 免費雲端 API 與每 5 分鐘事件喚醒器（`worker/`）

### 1. Worker 必須實作的端點清單

| 端點 / Handler | 驗證方式 | 功能說明 |
| --- | --- | --- |
| `GET /api/health` | 公開 | 健康檢查與 `cron_schedule` 說明 |
| `POST /api/verify` | 公開 | 伺服器端檢查官方網域白名單／黑名單、抓取頁面 `<title>` 與 `og:image`（遇防爬蟲 403 時仍依官方網域放行並回傳友善提示） |
| `GET /api/requests?status=pending\|all` | 公開 | 讀取待收錄或全部申請紀錄 |
| `POST /api/requests` | 公開（免登入） | 寫入新申請至 KV，網址正規化去重（重複回 `409`） |
| `PATCH /api/requests/:id` | `X-Admin-Token` | 標記 `done` 並記錄 `item_id` 與完成時間 |
| `DELETE /api/requests/:id` | `X-Admin-Token` | 管理者刪除無效申請 |
| `GET /api/notes` | 公開 | 讀取雲端優缺點筆記（剝除 `delete_token_hash`） |
| `POST /api/notes/:itemId` | 公開（免登入） | 新增優缺點筆記，回傳一次性 `deleteToken` |
| `DELETE /api/notes/:itemId/:noteId` | `X-Note-Token` 或 `X-Admin-Token` | 作者自刪或管理者清理 |
| `GET /api/digest` | 公開 | 回傳巡檢狀態、`pending_count`、`last_checked_at`、`channels_configured.auto_ingest_dispatch` |
| `POST /api/cron/run` | `X-Admin-Token` | 管理者手動立即觸發一次巡檢測試 |
| `scheduled(event, env, ctx)` | Cloudflare Cron (`*/5 * * * *`) | 每 5 分鐘自動執行 `runScheduledCheck()` |

### 2. 三大核心工程機制（必照抄實作）
1. **智慧省 KV 寫入節流（每日僅耗 2.4% 免費額度）**：
   - 每次 Cron 只做 3 次 KV 讀取（每日 864 次讀，僅佔 100,000 額度的 0.86%）。
   - 計算 `pendingSig = pending.map(r => r.id).join(",")` 與 `notesSig`。
   - **僅在「簽章異動」「有實際派發事件」「距離上次寫入已滿 55 分鐘（每小時心跳）」或「手動觸發」時才執行 `KV.put("digest:state", ...)`**，把每日寫入壓在 ~24 次以內。
2. **事件驅動喚醒＋防洗版冷卻（`triggerGithubAutoIngest()`）**：
   - 當 `pending.length === 0`：**絕不呼叫 GitHub API**，零資源浪費。
   - 當發現尚未出現在 `dispatched_request_ids` 的新 `req_id`（或已有 pending 超過 **30 分鐘冷卻** 仍未結案），才呼叫：
     `POST https://api.github.com/repos/<owner>/<repo>/actions/workflows/auto-ingest.yml/dispatches`
     帶上 `Authorization: Bearer ${env.GH_WORKFLOW_TOKEN}`、`User-Agent: <worker-name>` 與 `{"ref": "main", "inputs": {"reason": "new-pending-item"}}`。
   - **全程靜默**：預設不發送 Email、不推播手機、不自動開 GitHub Issue。
3. **Node.js 單測相容的常數時間比對**：
   - `timingSafeStringEqual(a, b)` 優先使用 Cloudflare `crypto.subtle.timingSafeEqual`，若在純 Node.js 測試環境則自動切換為 `Uint8Array` XOR 常數時間迴圈，確保部署前可直接用 `node --input-type=module` 完成端對端單元測試。

### 3. 雲端免本機部署 Worker SOP（Cloudflare REST API）
在無本機瀏覽器的雲端環境（不跑 `wrangler login`），直接透過 Cloudflare REST API 5 步完成全自動部署：
1. `POST /client/v4/accounts/{account_id}/storage/kv/namespaces` → 建立專屬 KV 命名空間
2. `PUT /client/v4/accounts/{account_id}/workers/scripts/{script_name}` → 以 `multipart/form-data` 上傳 ES Module `index.js` 與 KV Binding metadata
3. `PUT /client/v4/accounts/{account_id}/workers/scripts/{script_name}/secrets` → 寫入隨機高強度 `ADMIN_TOKEN` 與 `GH_WORKFLOW_TOKEN`
4. `POST /client/v4/accounts/{account_id}/workers/scripts/{script_name}/subdomain` → 啟用 `*.workers.dev`
5. `PUT /client/v4/accounts/{account_id}/workers/scripts/{script_name}/schedules` → 註冊 `[{"cron": "*/5 * * * *"}]`

> **建立 Cloudflare API Token 注意事項（新版介面）**：套用 **Edit Cloudflare Workers** 範本後，**刪除多餘的 `Edit Zone policy`（按垃圾桶圖示）**（使用 `workers.dev` 不需要自訂網域 Zone 權限），只留 `Account policy` 選自己的帳號即可。

---

## 五、0 元自動查證與上架引擎（`scripts/auto_ingest.py` ＋ `auto-ingest.yml`）

### ⚠️ 實戰血淚避坑清單（AI 撰寫程式碼時必須嚴格遵守！）

1. **免費 Gemini 模型與呼叫方式（2026-12 實測驗證）**：
   - **嚴禁使用 `gemini-2.5-flash`／`gemini-2.5-flash-lite`**（新 API Key 已回傳 HTTP `404 NOT_FOUND`）。
   - **嚴禁在免費版金鑰上附加 `tools: [{"google_search": {}}]`**（無綁卡免費金鑰會回傳 HTTP `429 RESOURCE_EXHAUSTED`）。
   - **標準成功寫法**：
     - 模型優先降級鏈：`["gemini-4-helium", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"]`
     - API Key 務必放進 HTTP 標頭 **`x-goog-api-key`**（勿放進 URL Query String）。
     - 聯網查證策略：先以 Python 免費抓取 **Bing 繁中 RSS**（`https://www.bing.com/search?format=rss&mkt=zh-TW&setlang=zh-Hant&q=...`）取得即時規格摘要與參考連結，連同使用者提交的官方網址一起送入 Gemini，並啟用 **免費的 `tools: [{"url_context": {}}]`**（實測 HTTP 200 免費）；若遇 400/429 再自動降級為 `generationConfig: {"temperature": 0.1, "responseMimeType": "application/json"}`。
2. **確定性邏輯用程式算，不讓 LLM 瞎算**：
   - 任何公式型欄位（如稅金級距、單位換算 Nm→kg-m、比例尺碼 SVG、slug ID、快取版本號）一律在 `normalize_record()` 中由 Python 程式精確計算與標準化。
3. **高成功率圖片抓取與防呆鏈**：
   - **嚴格過濾垃圾圖 URL**：凡包含 `favicon`、`.ico`、`.svg`、`logo`、`apple-touch-icon`、`sprite` 一律剔除，絕不寫入 `official_photo_url`。
   - **多層下載順序**：① Gemini 回傳的候選圖片網址（附 `Referer` 標頭）→ ② Microlink OpenGraph 圖片 → ③ **Wikimedia Commons API**（依「品牌 + 型號前兩字 + 世代代碼」漸進放寬查詢，依近年份與世代代碼評分過濾舊款／內裝／廠徽；**下載 `wikimedia.org` 圖片時必須送出合規 Bot User-Agent 如 `<project>-bot/1.0 (https://github.com/...)` 以避開 HTTP 429**）→ ④ 終極保底為程式產生的 `_dim.svg`。
   - **Magic Bytes 驗證**：檢查檔頭確認為真實 JPEG（`\xff\xd8\xff`）、PNG（`\x89PNG\r\n\x1a\n`）或 WebP（`RIFF....WEBP`）且檔案大於 4 KB 才存檔。
4. **GitHub Actions 自動部署 Pages 的關鍵設計（`auto-ingest.yml`）**：
   - GitHub 安全機制規定：**使用預設 `GITHUB_TOKEN` 在 Workflow 裡 `git push` 不會自動觸發 `on: push` 的 `pages.yml`**！
   - **必備解法**：在 `auto-ingest.yml` 中建立兩個 Job：
     - `ingest` Job：執行 `auto_ingest.py run` → `node --check` 與 JSON 驗證 → `git commit & push` → 僅於 `pushed == 'true'` 時執行 `auto_ingest.py mark-done-batch`（確保 push 失敗絕不誤標 `done`！）。
     - `deploy_pages` Job：`needs: ingest`、`if: needs.ingest.outputs.pushed == 'true'`、`concurrency: { group: "pages", cancel-in-progress: false }`，直接執行 `configure-pages` + `upload-pages-artifact (./site)` + `deploy-pages`。
   - 加上 `dry_run` 布林 `workflow_dispatch` 輸入參數，方便零消耗做雲端煙霧測試；若 `pending > 0` 且全部項目失敗則 `sys.exit(1)` 讓 CI 明確回報並由 Worker 30 分鐘後自動重試。
5. **`sync.py` 跨環境無設定檔安全匯入**：
   - 切勿在模組 import 時因找不到本機 `.sheet-config.json` 或 `.worker-config.json` 就拋錯！改為讀取環境變數，找不到時留空並內建公開 `DEFAULT_WORKER_URL`，僅於實際執行 `push`/`pull` Sheet 時才檢查 `SPREADSHEET_ID`。

---

## 六、0 元免綁卡 Google Sheet 原始資料同步（雙模式）

1. **開發期／手動全量美化同步（`scripts/sync.py push` / `pull`）**：
   - 使用 `gsheets` CLI 寫入所有欄位，含自動圖片預覽公式 `=IF(URL_COL2<>"",IMAGE(URL_COL2),"")`、深色標題列、凍結前 1 列與前 3 欄、適當欄寬列高與斑馬紋底色。
2. **運行期 0 元全自動同步（選配，`scripts/apps_script_sheet_sync.gs`）**：
   - 在目標 Google Sheet 開啟「擴充功能 → Apps Script」，貼上約 50 行 `doPost(e)` 程式碼（驗證 `body.secret === SYNC_SECRET`、`sheet.clearContents()` 後 `setValues(rows)`、重設凍結列與列高）。
   - 點「部署 → 新增部署作業 → 網頁應用程式（執行身分：我；誰可以存取：所有人）」，把 Web App URL 與自訂密碼存入 GitHub Repo Secrets：`SHEET_WEBHOOK_URL`、`SHEET_WEBHOOK_SECRET`。
   - `auto_ingest.py` 在每次自動收錄成功後即會自動 POST 同步試算表；若尚未設定這兩個 Secret，會優雅跳過，完全不影響網站自動上架。

---

## 七、一次性 0 元密鑰配置與「多專案共用策略」（完成後 AI 環境可全數清空！）

系統上線後，所有密鑰都獨立存放於 **Cloudflare** 與 **GitHub**，**Antigravity 或任何 AI 工具的 Environment 中不需保留任何變數**。未來你會開多個同類專案（例如車輛、帳篷、咖啡機、相機…），請遵守以下 **共用 vs 分開原則**，既最省事又安全：

| 資源 / Secret | 存放位置 | 多專案共用還是分開？ | 取得方式與實務建議（全部 0 元免綁卡） |
| --- | --- | --- | --- |
| **`GEMINI_API_KEY`** | GitHub Repo Secrets | ✅ **強烈建議共用** | `https://aistudio.google.com/apikey` → 免費額度綁 Google 帳號且事件驅動用量極低，直接把同一把免費 Key 寫進新專案的 GitHub Secret 即可，免重申請。 |
| **`CLOUDFLARE_API_TOKEN`** | 部署時暫用（用完可刪） | ✅ **強烈建議共用** | 帳號層級 `Edit Cloudflare Workers` 權限，開新專案直接沿用同一把部署新 Worker；部署完即可從 AI 環境清除，不影響已上線服務。 |
| **`GH_WORKFLOW_TOKEN`** | Cloudflare Worker Secret | ✅ **可共用（最省事）** 或分開 | GitHub Fine-grained PAT（**Repository permissions** 僅開 **`Actions: Read and write`**，注意不是 Account permissions，完全無法改程式或刪 Repo）。開新專案**免重產 Token**，只要回 GitHub 編輯原本那把 PAT，在 `Only select repositories` 多勾選新 Repo 按 Save，同一組 Token 字串就能直接寫進新專案的 Worker！ |
| **`<PREFIX>_WORKER_ADMIN_TOKEN`** | Cloudflare Worker Secret ＋ GitHub Repo Secret | 🔒 **分開（AI 自動產）** | 由 AI 部署每個新 Worker 時自動亂數產生並寫入兩邊，你完全不用手動申請；各自獨立最安全。 |
| **Worker 程式 ＋ KV 資料庫** | Cloudflare 帳號內 | 🔒 **分開（AI 自動建）** | 每個專案各 1 個 Worker + 1 個 KV，資料乾淨互不污染，以後停用某專案可直接整組刪除。 |
| **`SHEET_WEBHOOK_URL` / `SECRET`**（選配） | GitHub Repo Secrets | 🔒 **分開（依試算表）** | 每份 Google Sheet 各自貼上 `apps_script_sheet_sync.gs` 部署一次即可。 |

> **⚠️ 免費額度天花板提醒（超過 5 個專案的擴充解法）**：
> - **Cloudflare KV 寫入**：全帳號共用每天 1,000 次；因本架構有智慧節流（每專案約 24 次／天），單帳號可同時養 **20～30 個專案** 毫無壓力。
> - **Cloudflare Cron Triggers**：免費帳號全帳號上限為 **5 個 Cron**（1 個專案掛 1 個 `*/5 * * * *` 最多可同時獨立跑 5 個專案）。若未來做到 **第 6 個以上** 專案，請 AI 建立一支 **「共用總管 Cron Worker」**，綁定單一 `*/5 * * * *` 排程去輪詢所有專案的 `/api/cron/run`（或共用巡檢清單），即可永久突破 5 個限制、維持 0 元！

---

## 八、給 AI 的標準一條龍建置與驗收 SOP

當使用者貼出本模板並填好頂部需求時，請 AI 依以下 8 步執行，全程以**真機驗證、無虛假數據、零密鑰外洩**為最高準則：

1. **建立專案骨架與 GitHub Repo**：建立公開 Repo、設定 `.gitignore`、撰寫 `AGENTS.md` 鎖定本領域查證與靜默原則。
2. **查證首批預設項目**：嚴格以官方／總代理資料核對首批項目完整規格、下載並以視覺工具確認圖片無浮水印與型號正確、程式生成比例尺寸圖 `_dim.svg`、寫入 `research/*.json` 與 `site/data/*`。
3. **同步建立 Google Sheet 原始資料**：建立試算表並透過 `scripts/sync.py push` 寫入所有欄位與圖片預覽公式（與前端資料 100% 一致）。
4. **打造高質感互動前端（`site/`）**：實作卡片總覽、2–4 項並列比較（含比例條不裁切冠軍標籤）、完整規格總表（CSV/MD 匯出）、免登入雲端優缺點筆記、免登入共享新增頁（`add.html`）與官方網域驗證。
5. **開發、單測並雲端部署 Cloudflare Worker**：本機用 Node.js 跑完 API + 智慧節流 + 事件喚醒單元測試，再用 Cloudflare REST API 部署上線、綁定 `*/5 * * * *` Cron、寫入 `ADMIN_TOKEN`。
6. **建置並測試全自動收錄管線**：完成 `scripts/auto_ingest.py`（務必遵守第五節所有 2026-12 實測避坑要點）、`scripts/apps_script_sheet_sync.gs`、`.github/workflows/auto-ingest.yml`、`pages.yml` 與靜默版 `check-inbox.yml`；寫入 `<PREFIX>_WORKER_ADMIN_TOKEN` 到 GitHub Secrets 並跑過 `dry_run=true` 綠燈煙霧測試。
7. **收集最後 2 把免費密鑰並端對端實測**：請使用者提供免費 `GEMINI_API_KEY`（寫入 GitHub Secret）與單一 Repo Actions 權限 `GH_WORKFLOW_TOKEN`（寫入 Worker Secret），確認 `GET /api/digest` 顯示 `auto_ingest_dispatch: true`，並進行一次實際提交或模擬喚醒驗證完整自動上架與 `deploy_pages` 綠燈。
8. **瀏覽器最終視覺驗收**：透過瀏覽器檢查主頁、篩選、並列比較、燈箱、新增頁與行動版無破版、無 console 錯誤、無缺圖，回報線上網址、Google Sheet 連結與即時巡檢摘要頁 `/api/digest`。
