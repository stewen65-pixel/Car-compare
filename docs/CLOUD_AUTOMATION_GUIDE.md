# 24/7 完全放著不管・0 元免電腦雲端自動化架構手冊

> **用途說明**：本文件完整記錄 `Car-compare`（車輛候選清單）的 **長期 0 元免綁卡、完全不需要個人電腦、也不依賴 Antigravity `/automation`** 的每 5 分鐘事件驅動全自動收錄架構（同時保留 `/automation` 方案作為對照），並提供 **「帳篷候選清單（`Tent-compare`）」AI Model** 直接借鏡遷移的完整藍圖。

---

## 一、整體架構總覽（推薦：完全免 `/automation` 的 0 元事件驅動管線）

整套系統完全建立在三大永久免費、免綁信用卡的雲端服務上，**每 5 分鐘巡檢一次，沒有新資料時幾乎零消耗；一有人送出新車款／新帳篷，5 分鐘內自動喚醒 AI 查證並上架**：

```mermaid
flowchart LR
    U["親友 / 訪客瀏覽器"] -->|"瀏覽與比較"| GHP["GitHub Pages 靜態前端"]
    U -->|"免登入提交申請 / 寫優缺點筆記"| CFW["Cloudflare Worker API"]
    CFW <-->|"讀寫申請與筆記"| KV["Cloudflare KV 資料庫"]
    CRON["Cloudflare Cron Trigger\n每 5 分鐘巡檢 (0 元)"] -->|"無新單：只讀不觸發\n有新單：觸發 workflow_dispatch"| CFW

    CFW -->|"POST auto-ingest.yml\n(僅限 Actions 權限 PAT)"| GHA["GitHub Actions\nauto-ingest.yml (公開 Repo 免費)"]
    GHA -->|"1. 呼叫免費 Gemini 2.5 Flash\n+ Google Search Grounding"| GEM["Google AI Studio\nFree Tier (免綁卡)"]
    GHA -->|"2. 下載圖資 / 產尺碼 SVG / 寫 JSON"| REPO["GitHub Repository (main)"]
    GHA -->|"3. 直接執行 deploy_pages"| GHP
    GHA -->|"4. (選配) Webhook 同步試算表"| GAS["Google Apps Script\n免費寫入 Google Sheet"]
    GHA -->|"5. mark-done-batch 結案"| CFW
```

### 為什麼這套架構最利於「完全放著不管 ＋ 長期 0 元免費」？

| 元件 | 角色 | 免費額度（免綁信用卡） | 避開哪些常見地雷 |
| --- | --- | --- | --- |
| **GitHub Pages** | 託管靜態網站（`site/`） | 公開 Repo 免費、無冷啟動 | `auto-ingest.yml` 內建 `deploy_pages` Job，避開 `GITHUB_TOKEN` push 不會自動觸發 `pages.yml` 的坑 |
| **Cloudflare Workers Free** | 免登入收件 API、官方網址驗證、雲端筆記、事件驅動喚醒器 | **每天 100,000 次請求**、免綁卡（超額當日暫停，**永遠 0 元**） | 無冷啟動、台灣延遲低，且不需綁定任何信用卡 |
| **Cloudflare Workers KV** | 儲存待收錄清單、雲端筆記與巡檢狀態 | **每天 100,000 次讀 / 1,000 次寫 / 1 GB** | 智慧省寫入節流：每 5 分鐘巡檢但每日僅寫入約 **24 次（2.4% 額度）** |
| **Cloudflare Cron Trigger** | 每 5 分鐘背景巡檢（`*/5 * * * *`） | 免費 **5 個 Cron Triggers** | **不會像 GitHub Actions 公開 Repo 60 天沒 commit 就自動停用排程** |
| **GitHub Actions + Gemini Free Tier** | 僅在有新申請時由 Worker 喚醒執行 `scripts/auto_ingest.py` | 公開 Repo Actions **免費無上限**；Gemini 2.5 Flash Free Tier **免綁卡免費**（含 Google Search 查證） | 不會每天空轉 288 次浪費額度；不耗 Antigravity 配額，完全放著不管 |
| **Google Apps Script Web App（選配）** | 接收 `auto_ingest.py` 推送的 51 欄資料覆寫 Google Sheet | Google 帳號內建 **完全免費** | 不需要建立 GCP Service Account 或綁定計費專案 |

---

## 二、本專案核心實作清單（供 `Tent-compare` AI 對照）

### 1. Cloudflare Worker（`worker/index.js` 與 `worker/wrangler.jsonc`）

| 端點 / Handler | 權限 | 功能說明 |
| --- | --- | --- |
| `GET /api/health` | 公開 | 回傳服務健康狀態與目前 `cron_schedule` 說明 |
| `POST /api/verify` | 公開 | 伺服器端驗證是否為合格官方網域（封鎖非官方論壇／電商／二手平台）並擷取標題與縮圖 |
| `GET /api/requests?status=pending` | 公開 | 讀取共享待收錄清單（前端頂部 `待加入 X 台` 與 `add.html` 共用） |
| `POST /api/requests` | 公開（免登入） | 寫入新的待收錄申請至 KV，自動去重（重複回傳 HTTP `409`） |
| `PATCH /api/requests/:id` | 需 `X-Admin-Token` | 將已收錄完成的申請標記為 `done`（記錄 `car_id` / `tent_id`） |
| `DELETE /api/requests/:id` | 需 `X-Admin-Token` | 管理者刪除無效申請 |
| `GET /api/notes` | 公開 | 讀取各項目雲端共享優缺點筆記（自動剝除 `delete_token_hash`） |
| `POST /api/notes/:itemId` | 公開（免登入） | 新增優缺點筆記並回傳一次性 `deleteToken` 存於訪客瀏覽器 |
| `DELETE /api/notes/:itemId/:noteId` | `X-Note-Token` 或 `X-Admin-Token` | 允許原作者刪除自己筆記或管理者清理 |
| `GET /api/digest` | 公開 | 回傳 24/7 巡檢摘要（`pending_count`、`total_notes_count`、`recent_pending`、`last_checked_at`） |
| `POST /api/cron/run` | 需 `X-Admin-Token` | 管理者手動立即觸發一次巡檢測試 |
| `scheduled(event, env, ctx)` | Cloudflare Cron | 每 5 分鐘自動執行 `runScheduledCheck()` |

#### 關鍵設計 A：每 5 分鐘巡檢但「零浪費 KV 寫入額度」的智慧節流
Cloudflare Free 方案的 KV **讀取**高達 100,000 次／天，但**寫入**限制為 1,000 次／天（全帳號共用，`TENT_KV` 與 `CAR_KV` 合併計算）。若每 5 分鐘（288 次／天）都寫一次狀態，兩個專案合計就會吃掉 576 次／天。

解決做法（實作於 `worker/index.js` 的 `runScheduledCheck()`）：
1. 每次 Cron 執行只做 3 次 KV 讀取（288 × 3 = 864 次／天，僅佔 0.86% 免費讀取額度）。
2. 計算待收錄清單簽章 `pendingSig = pending.map(r => r.id).join(",")` 與筆記簽章 `notesSig`。
3. **只有符合以下任一條件時才執行 `KV.put("digest:state", ...)`**：
   - `pending` 筆數／簽章改變，或 `notes` 筆數／簽章改變；
   - 實際觸發了通知通道；
   - 距離上次寫入已滿 **55 分鐘**（每小時寫 1 次心跳）；
   - 手動強制執行（`POST /api/cron/run`）。
4. **結果**：每 5 分鐘即時巡檢，但每日實際 KV 寫入只約 **24 次／天（僅佔 2.4% 額度）**！

#### 關鍵設計 B：Node.js 單元測試相容的常數時間比對
Cloudflare Runtime 內建 `crypto.subtle.timingSafeEqual`，但純 Node.js 本機測試環境無此方法。在 `timingSafeStringEqual()` 加入 `typeof crypto.subtle.timingSafeEqual === "function"` 判斷與 Uint8Array XOR fallback，即可用 `node --input-type=module` 直接本機單測整個 Worker。

#### 關鍵設計 C：從雲端環境免本機瀏覽器直接部署 Worker
在 Antigravity 雲端 VM 中無法開啟本機瀏覽器跑 `wrangler login`，但可以直接使用 **Cloudflare REST API**（搭配 Antigravity Network Secret `CLOUDFLARE_API_TOKEN`，Allowed Host 設為 `api.cloudflare.com`）完成全自動部署：
1. `POST /client/v4/accounts/{account_id}/storage/kv/namespaces` → 建立 KV 命名空間
2. `PUT /client/v4/accounts/{account_id}/workers/scripts/{script_name}` → 以 `multipart/form-data` 上傳 ES Module `index.js` 與 KV Binding metadata
3. `PUT /client/v4/accounts/{account_id}/workers/scripts/{script_name}/secrets` → 設定 `ADMIN_TOKEN` Secret
4. `POST /client/v4/accounts/{account_id}/workers/scripts/{script_name}/subdomain` → 啟用 `*.workers.dev` 公開網址
5. `PUT /client/v4/accounts/{account_id}/workers/scripts/{script_name}/schedules` → 註冊 `[{"cron": "*/5 * * * *"}]`

> **建立 Cloudflare API Token 的重點（2026 新版介面）**：
> 前往 `https://dash.cloudflare.com/profile/api-tokens` → Create Token → 套用 **Edit Cloudflare Workers** 範本 → 填入 Token Name → **刪除多餘的 `Edit Zone policy`（按垃圾桶圖示）**（因為用 `workers.dev` 不需要自訂網域 Zone 權限）→ 確認底部 `Account policy` 包含你的帳號 → Create Token。

---

### 2. 雲端同步工具（`scripts/sync.py`）與 `AGENTS.md`

為了讓**每一次全新的雲端對話或 `/automation` 排程（沒有本機 `.worker-config.json` / `.sheet-config.json` 檔案）都能直接執行**：
- `scripts/sync.py` 的 `load_worker_config()` 依序讀取：
  1. 本機 `.worker-config.json`（已列入 `.gitignore`，絕不提交到 Git）
  2. 環境變數 `CAR_WORKER_URL` / `CAR_WORKER_ADMIN_TOKEN`
  3. 公開預設值 `DEFAULT_WORKER_URL = "https://car-compare-api.stewen65.workers.dev"`（讓 `inbox`、`digest`、`notes` 等公開查詢零設定即跑）
- `scripts/sync.py` 支援指令一覽：
  - `python3 scripts/sync.py inbox` — 列出所有待收錄申請（`status=pending`）
  - `python3 scripts/sync.py digest` — 檢視 24/7 巡檢狀態與待收錄筆數
  - `python3 scripts/sync.py cron-run` — 手動觸發 Worker 巡檢（需 Admin Token）
  - `python3 scripts/sync.py add-car <research.json>` — 將新車款插入首頁第 1 位並重建 `cars.json` / `cars.js`
  - `python3 scripts/sync.py push` / `pull` — 與 Google Sheet 51 欄雙向同步
  - `python3 scripts/sync.py mark-done <req_id> --car-id <id>` — 結案標記為「已收錄上線」（需 Admin Token）
- Repo 根目錄新增 **`AGENTS.md`**：Antigravity Remote Agents 會在每個新雲端對話自動讀取 `AGENTS.md`，確保每次 `/automation` 都嚴格遵守「台灣總代理資料、指定編成／最高階頂規、必查電子懸吊與後座傾倒空間、生成尺碼藍圖、同步 Sheet、Push 上線、靜默不寄信」規範。

### 3. 靜默備援 GitHub Actions（`.github/workflows/check-inbox.yml`）
- 每日台灣時間 `09:17`（避開整點擁擠）＋支援手動 `workflow_dispatch`，單純抓取 `/api/digest` 寫入 Actions Job Summary 報表，**不自動開 Issue、不寄信、不推播**。

### 4. 免 `/automation` 的 0 元事件驅動全自動收錄管線（推薦主力方案）

為了做到「**完全放著不管、不用個人電腦、也不靠 `/automation` 消耗 Antigravity 對話配額，而且每 5 分鐘就能自動抓新車款上架**」，本專案實作了以下 4 個元件：

1. **Worker 事件驅動喚醒（`worker/index.js`）**：
   - `runScheduledCheck()` 每 5 分鐘巡檢 KV。若 `pending === 0`，**不觸發任何外部動作**。
   - 若偵測到尚未派發過的新 `req_id`（或已有 pending 超過 30 分鐘冷卻時間仍未結案），則呼叫 `triggerGithubAutoIngest()`，透過 Worker Secret `GH_WORKFLOW_TOKEN` 呼叫 `POST https://api.github.com/repos/<owner>/<repo>/actions/workflows/auto-ingest.yml/dispatches`。
   - 記錄 `dispatched_request_ids` 與 `last_dispatch_at` 防止重複洗版；`GET /api/digest` 會公開回報 `channels_configured.auto_ingest_dispatch`。
2. **純標準庫 Gemini Free Tier 自動收錄引擎（`scripts/auto_ingest.py`）**：
   - 零第三方套件依賴（GitHub Actions 單次執行約 10～45 秒）。
   - **實測可用免費模型鏈（2026-12 驗證）**：使用 `x-goog-api-key` 標頭呼叫 **`gemini-4-helium`**（自動降級 **`gemini-3.5-flash-lite`** → **`gemini-flash-lite-latest`**；切勿使用已對新金鑰回傳 404 的 `gemini-2.5-flash`）。
   - **免費聯網查證策略**：免費金鑰呼叫 `google_search` tool 會回傳 `HTTP 429`，改用 **免費 `tools: [{"url_context": {}}]`**（實測 HTTP 200 免費）搭配 **Bing 繁中 RSS 檢索摘要**（失敗時自動降級 `plain_json` 強制 JSON 模式），即可免綁卡讀懂原廠官網並輸出嚴格 JSON。
   - **圖資防呆與備援**：過濾 `favicon`/`.ico`/`.svg`/`logo`，多候選網址下載（附 `Referer` + Magic Bytes 驗證 JPEG/PNG/WebP + Microlink 備援 + Wikimedia Commons 合規 Bot UA 備援），生成尺碼 SVG、呼叫 `sync.add_car_from_json()` 置頂、更新 `index.html`/`add.html` 版本號與台數。
   - 支援 `--dry-run` 安全煙霧測試，以及 `mark-done-batch`（確保只在 `git push` 成功後才標記 `done`）。
3. **GitHub Actions 自動上架與直接部署 Pages（`.github/workflows/auto-ingest.yml`）**：
   - 公開 Repo 免費無上限；`ingest` Job 完成 commit & push 後，`deploy_pages` Job 直接部署 `./site` 到 GitHub Pages（避開 `GITHUB_TOKEN` push 不會觸發 `pages.yml` 的 GitHub 安全限制）。
4. **0 元免綁卡 Google Sheet 同步接收端（`scripts/apps_script_sheet_sync.gs`，選配）**：
   - 貼進 Google Sheet →「擴充功能」→「Apps Script」，將 `SYNC_SECRET` 改為自訂密碼，點「部署 → 新增部署作業 → 網頁應用程式（執行身分：我、誰可以存取：所有人）」，將 Web App URL 與密碼存入 GitHub Secrets（`SHEET_WEBHOOK_URL`、`SHEET_WEBHOOK_SECRET`）即可在每次自動上架時同步更新試算表與圖片預覽公式。

#### 一次性 0 元密鑰配置清單（完全不需存進 Antigravity Environment！）

| 存放位置 | Secret 名稱 | 取得方式（全部免綁信用卡） |
| --- | --- | --- |
| **GitHub Repo Secrets** | `CAR_WORKER_ADMIN_TOKEN`（帳篷為 `TENT_WORKER_ADMIN_TOKEN`） | 與 Worker `ADMIN_TOKEN` 相同 |
| **GitHub Repo Secrets** | `GEMINI_API_KEY` | `https://aistudio.google.com/apikey` → Create API key（免綁卡；多個專案可共用同一把免費 Key） |
| **Cloudflare Worker Secret** | `GH_WORKFLOW_TOKEN` | `https://github.com/settings/personal-access-tokens/new` → **Repository access** 選 **Only select repositories** 勾該 Repo → **Repository permissions**（注意不是 Account permissions）只把 **`Actions`** 改為 **`Read and write`** |
| **GitHub Repo Secrets（選配）** | `SHEET_WEBHOOK_URL`、`SHEET_WEBHOOK_SECRET` | 部署 `scripts/apps_script_sheet_sync.gs` 後取得 |

---

## 三、備選方案：使用 Antigravity 雲端專案與 `/automation`（高精細 AI 審圖用）

### 核心觀念：為什麼要「Worker 每 5 分鐘巡檢 ＋ `/automation` 定時批次收錄」？

| 機制 | 執行頻率建議 | 耗用成本 | 負責的工作 |
| --- | --- | --- | --- |
| **Cloudflare Worker Cron** | **每 5 分鐘**（`*/5 * * * *`） | **0 元、0 AI 配額** | 24/7 接收訪客提交、驗證官網網址、追蹤待收錄狀態與心跳 |
| **Antigravity 雲端 `/automation`** | **每 1–3 小時**或**每日早午晚**（例：`09:00, 13:00, 18:00, 22:00`） | 耗用 AI 對話配額（無新申請時 **5 秒內直接跳出**，最省配額） | 真正啟動 AI 查證官網／PDF 規格、下載實車圖、繪製尺碼圖、寫入 Google Sheet、`git push` 發布、呼叫 `mark-done` |

> ⚠️ **重要提醒**：不建議把 Antigravity `/automation` 本身設為每 5 分鐘跑一次（一天會開 288 次雲端 AI 對話，極快耗盡 AI 配額）；最理想的節奏是 **Cloudflare Worker 每 5 分鐘免費巡檢**，搭配 **Antigravity `/automation` 每 1～2 小時（或固定時段）自動醒來把累積的待收錄車款／帳篷一次收錄上線**！

---

### 步驟一：在 Antigravity Web 建立 Remote Cloud Project 並掛載資源

1. 開啟 [antigravity.google.com](https://antigravity.google.com)（或在 Antigravity App 將執行環境切換為 **Remote**）。
2. 在左側欄點 **Projects** 旁的 **New Project**（選擇 **Remote**）：
   - 車輛清單專案：`車輛候選清單`（已建立並綁定完成）
   - 帳篷清單專案：`帳篷候選清單`
3. 進入 **Project Settings → Resources**，確認掛載以下資源：
   - **GitHub Repository**：`stewen65-pixel/Car-compare`（帳篷為 `stewen65-pixel/Tent-compare`）
   - **Google Drive / Sheets**：綁定對應的 Google Sheet（車輛：`車輛候選清單`；帳篷：`帳篷候選清單`）
4. 確認 **Plugins** 已連接：`github`、`gsheets`、`gdrive`（OAuth 憑證會自動加密同步至所有新雲端對話）。

---

### 步驟二：設定 Project Settings → Environment（關鍵！免本機設定檔）

因為 **Antigravity Web 的雲端 `/automation` 每次執行都是全新的乾淨雲端容器**，不會保留前一次對話的本機 `.worker-config.json` 或 `.sheet-config.json`，因此務必將設定存入專案環境：

打開 **Project Settings → Environment**：

1. **Environment variables（`+ Add variable`）**：
   - 車輛專案（`車輛候選清單`）：
     ```env
     CAR_WORKER_URL=https://car-compare-api.stewen65.workers.dev
     CAR_SPREADSHEET_ID=1LWw7CCIp7U3L7szH9B_1hR6nxiJtMkG21ENfKABwi0o
     CAR_SHEET_TAB=規格總表
     ```
   - 帳篷專案（`帳篷候選清單`，填入實際 Sheet ID 與 Tab 名稱）：
     ```env
     TENT_WORKER_URL=https://tent-compare-api.stewen65.workers.dev
     TENT_SPREADSHEET_ID=<帳篷試算表ID>
     TENT_SHEET_TAB=<帳篷分頁名稱>
     ```
2. **Network secrets（`+ Add secret`）**（最安全：代理層只在送往指定網域時注入密鑰，絕不寫入 Git）：
   - **車輛專案**：
     - 變數名：`CAR_WORKER_ADMIN_TOKEN`
     - Allowed Host：`car-compare-api.stewen65.workers.dev`
     - 值：你的 Worker `ADMIN_TOKEN`（與部署時設定的同一組）
   - **帳篷專案**：
     - 變數名：`TENT_WORKER_ADMIN_TOKEN`
     - Allowed Host：`tent-compare-api.stewen65.workers.dev`
     - 值：`tent-compare-api` 的 `ADMIN_TOKEN`
   - *(選填，若希望雲端 AI 也能直接重部署 Worker)*：
     - 變數名：`CLOUDFLARE_API_TOKEN`
     - Allowed Host：`api.cloudflare.com`

---

### 步驟三：確認 Remote 權限模式（避免無人值守卡住）

根據 Antigravity 官方文件，**背景自動執行（Unattended runs）遇到需要人工核准的操作時會直接拒絕**，因此必須事先設定好權限：
- 在 [antigravity.google.com](https://antigravity.google.com) 打開 **Settings → Permissions**（或 App 的 **Settings → General → Permissions → Remote**）：
  - Remote Agents 預設即為 **Always proceed (Turbo)**（在隔離雲端沙盒內自動執行指令，不中斷等待人工確認）。
  - 若你是用 `Request Review` 模式，則在執行 `/automation` 建立精靈的最後一步，務必選擇 **Run a test now（立即試跑記錄權限）**，讓系統自動把需要的指令寫入 `agent_permissions`。

---

### 步驟四：使用 `/automation` 建立雲端自動收錄排程

> **注意指令名稱**：在 Antigravity 聊天室中輸入的是 **`/automation`**（單數），建立完成後會在左側 **Automations** 分頁統一管理。
> - **`/automation` vs `/schedule`**：`/schedule` 僅限當前對話存活；要做「關掉網頁與電腦也能 24 小時定時跑」必須使用 **`/automation`**（且要在 **Antigravity Web** 或已授權 Cloud Automations 的專案裡建立）。

#### A. 車輛候選清單可直接貼上的 `/automation` 指令範本

在 **「車輛候選清單」專案** 開新對話，直接貼上送出：

```text
/automation 每 2 小時（台灣時間 Asia/Taipei，例如 CRON_TZ=Asia/Taipei 0 */2 * * *），請自動執行以下車輛候選清單雲端收錄巡檢：
1. 先執行 `python3 scripts/sync.py inbox` 檢查 `car-compare-api.stewen65.workers.dev` 是否有 `status=pending` 的新車款申請。
2. 若沒有任何 pending 申請，請立刻結束並簡短回報「0 筆待收錄」，不要修改任何檔案或執行 git commit。
3. 若有 pending 申請，請嚴格依照 Repo 根目錄的 `AGENTS.md` 規範逐一處理：
   - 若申請單 `tw_trim_note` 有指定編成則收錄該編成，否則收錄該車系台灣總代理最高階頂規。
   - 依台灣總代理官網與規配表查證完整 51 欄規格，務必填齊「電子懸吊（標配／選配／無）」與「行李廂標準容積＋後座傾倒最大容積」。
   - 下載無浮水印外觀與內裝照片至 `site/images/` 並用視覺檢查確認圖片無誤；呼叫 `make_dim_svg` 產生尺碼藍圖 SVG。
   - 執行 `python3 scripts/sync.py add-car research/<id>.json` 更新清單、`python3 scripts/sync.py push` 同步 Google Sheet、更新 `site/index.html` 與 `site/add.html` 版本號並做語法檢查。
   - Commit 並 Push 到 `main`，等待 GitHub Pages 部署成功。
   - 最後執行 `python3 scripts/sync.py mark-done <req_id> --car-id <id>` 標記已收錄。
4. 全程靜默執行，禁止寄送任何 Email 或推播通知。
```

#### B. 帳篷候選清單可直接貼上的 `/automation` 指令範本

在 **「帳篷候選清單」專案**（完成下方遷移強化後）開新對話，直接貼上送出：

```text
/automation 每 2 小時（台灣時間 Asia/Taipei，例如 CRON_TZ=Asia/Taipei 0 */2 * * *），請自動執行帳篷候選清單雲端收錄巡檢：
1. 先執行 `python3 scripts/sync.py inbox` 檢查 `tent-compare-api.stewen65.workers.dev` 是否有 `status=pending` 的新帳篷申請。
2. 若沒有任何 pending 申請，請立刻結束並回報「0 筆待收錄」，不要修改任何檔案。
3. 若有 pending 申請，請依 Repo 內的 `AGENTS.md` 規範：
   - 嚴格以申請單附上的原廠官方產品頁為唯一基準查證完整規格與尺寸圖。
   - 下載官方實拍圖與官方尺寸圖至 `site/images/` 並視覺檢查確認無誤。
   - 更新 `site/data/tents.json`、`site/data/tents.js` 與 `research/<id>.json`（新項目放首頁第 1 位），執行 `python3 scripts/sync.py push` 同步回 Google Sheet。
   - Commit 並 Push 到 `main`，確認 GitHub Pages 部署成功。
   - 執行 `python3 scripts/sync.py mark-done <req_id> --tent-id <id>` 標記完成。
4. 全程靜默執行，禁止寄送任何 Email 或推播通知。
```

---

### 步驟五：啟用並實測（必做！）

1. 送出 `/automation` 後，AI 會引導確認排程（`CRON_TZ=Asia/Taipei`）、Prompt 與權限測試（建議選 **立即測試**）。
2. 新建好的 Automation 預設會停在 **Automations 分頁的 `Paused`（暫停）狀態**。
3. 點進 **Automations** 分頁 → 檢視模型（預設 **Flash**，若想處理複雜 PDF／官網查證可改選 **Pro**）與權限 → **打開開關啟用** → 按 **Run Now** 立即實測一次，確認無需人工互動即可順利跑完！

---

## 四、給「帳篷候選清單 AI Model」的一鍵借鏡與遷移清單

你可直接將以下整段指令貼給 **帳篷候選清單（`Tent-compare`）** 的 AI Model，它就能對照 `stewen65-pixel/Car-compare` 把帳篷清單也升級成同一套「**完全免 `/automation`、每 5 分鐘事件驅動、0 元放著不管全自動收錄**」架構：

```text
請直接參考我已實測上線的公開 Repo `stewen65-pixel/Car-compare`（請直接讀取它的 `worker/index.js`、`scripts/auto_ingest.py`、`scripts/apps_script_sheet_sync.gs`、`.github/workflows/auto-ingest.yml`、`scripts/sync.py`、`docs/CLOUD_AUTOMATION_GUIDE.md`），幫我把目前這個 `Tent-compare`（帳篷候選清單）的整套自動更新流程也搬到雲端，做到「完全不依賴 Antigravity `/automation`、完全不需要保留任何 Antigravity Environment 變數、每 5 分鐘免費自動檢查並全自動上架」：

1. 升級並部署 Cloudflare Worker（`worker/index.js` & `worker/wrangler.jsonc`）：
   - 啟用 Cloudflare Cron Trigger `*/5 * * * *` 與 `scheduled()` 每 5 分鐘巡檢，搭配智慧省寫入節流（無異動只讀不寫、每 55 分鐘更新一次心跳，每日 KV 寫入 ~24 次，與 `Car-compare` 共用 Cloudflare Free 1,000 次／天寫入額度毫無壓力）。
   - 在 `runScheduledCheck()` 加入 `triggerGithubAutoIngest()`：無 pending 時靜默休眠不呼叫 GitHub；偵測到新 pending 申請（或超過 30 分鐘冷卻仍未結案），才用 Worker Secret `GH_WORKFLOW_TOKEN` 呼叫 `POST /repos/<owner>/<repo>/actions/workflows/auto-ingest.yml/dispatches`。
   - 保留 `GET /api/digest` 與 `POST /api/cron/run`，**全程靜默（不寄信、不推播、不自動開 Issue）**。
   - 請直接使用目前環境已有的 `$CF_DEPLOY_TOKEN` 透過 Cloudflare REST API 直接部署更新 `tent-compare-api` 與註冊 `*/5 * * * *` 排程（不需要本機 `wrangler login`）。

2. 建立純 Python 標準庫自動收錄引擎 `scripts/auto_ingest.py`（務必避開我們在 `Car-compare` 已踩過並修好的坑）：
   - 呼叫免費 Google AI Studio API 時，**不要用已對新金鑰回傳 404 的 `gemini-2.5-flash`，也不要附加免費版會回傳 429 的 `google_search` tool**。
   - 請照抄 `Car-compare/scripts/auto_ingest.py` 的實測成功做法：以 `x-goog-api-key` 標頭呼叫 **`gemini-4-helium`**（自動降級 **`gemini-3.5-flash-lite`** → **`gemini-flash-lite-latest`**），搭配 **免費 `tools: [{"url_context": {}}]`**（失敗自動降級 `responseMimeType: "application/json"`）＋ **Bing 繁中 RSS 檢索摘要**，直接讀取原廠官網整理帳篷完整規格與尺寸。
   - 圖資下載務必過濾 `favicon`/`.ico`/`.svg`/`logo`，並附 `Referer` + Magic Bytes 驗證（下載 Wikimedia 圖時需使用合規 Bot User-Agent 避免 429）；下載原廠外觀圖與尺寸圖後更新 `site/data/tents.json` / `tents.js`（置頂第 1 位）與 HTML cache-buster。
   - 支援 `--dry-run` 煙霧測試、選配 `SHEET_WEBHOOK_URL` / `SHEET_WEBHOOK_SECRET` 透過免費 Google Apps Script 同步 Google Sheet，以及 `mark-done-batch`（僅在 `git push` 成功後才標記 `done`）。

3. 建立 `.github/workflows/auto-ingest.yml`（`workflow_dispatch` 觸發，含 `dry_run` 測試開關）：
   - Job 1 `ingest`：執行 `auto_ingest.py` → JS/JSON 語法檢查 → `git commit & push` → `mark-done-batch`。
   - Job 2 `deploy_pages`：`if: needs.ingest.outputs.pushed == 'true'` 直接部署 `./site` 到 GitHub Pages（避開 `GITHUB_TOKEN` push 不會觸發 `pages.yml` 的限制）。

4. 新增免費 Google Sheet 同步腳本 `scripts/apps_script_sheet_sync.gs`，把目前的 `TENT_WORKER_ADMIN_TOKEN` 自動寫入 `Tent-compare` 的 GitHub Actions Secrets，並先跑一次 `dry_run=true` 確認綠燈。

5. 最後只須引導我填入 2 個免費免綁卡金鑰即可全部啟用（完成後我就能清空 Antigravity Environment 裡的舊變數，也不用再開 `/automation`）：
   - `GEMINI_API_KEY`（可直接共用我已經建好的免費 Google AI Studio Key）→ 寫入 `Tent-compare` GitHub Actions Secret。
   - `GH_WORKFLOW_TOKEN`（GitHub Fine-grained PAT：Repository access 選 `Tent-compare`，Repository permissions 只開 `Actions: Read and write`）→ 用 `$CF_DEPLOY_TOKEN` 幫我寫入 `tent-compare-api` Cloudflare Worker Secret，並順便教我若要連 Google Sheet 也全自動同步該怎麼貼上 Apps Script。
```

---

## 五、常用維運檢查速查

- **線上查看即時巡檢摘要（免開電腦、瀏覽器直接開）**：
  - 車輛清單：https://car-compare-api.stewen65.workers.dev/api/digest
  - 帳篷清單（升級後）：https://tent-compare-api.stewen65.workers.dev/api/digest
- **在 Antigravity 雲端專案內手動檢查**：
  - `python3 scripts/sync.py digest` — 看最後巡檢時間、待收錄筆數、筆記總數
  - `python3 scripts/sync.py inbox` — 列出所有待收錄申請明細
  - `python3 scripts/sync.py notes` — 列出所有訪客雲端優缺點筆記
- **安全性檢查**：
  - 切勿將 `.worker-config.json`、`.sheet-config.json`、`.env` 或任何 API Token 提交到公開 GitHub Repo；所有密鑰一律存放於 **Antigravity Project Settings → Environment → Network secrets** 與 **Cloudflare Worker Secrets**。
