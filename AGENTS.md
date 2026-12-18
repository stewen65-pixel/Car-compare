# Car-compare 雲端自動收錄與維護規範（AGENTS.md）

本檔案會在每一個 **Antigravity Remote Agents 雲端對話** 與 **`/automation` 背景排程** 啟動時自動載入。

## 1. 專案資源與環境變數
- **GitHub Repository**：`stewen65-pixel/Car-compare`（GitHub Pages 網址：`https://stewen65-pixel.github.io/Car-compare/`）
- **Cloudflare Worker API**：`https://car-compare-api.stewen65.workers.dev`（KV 命名空間：`CAR_COMPARE_KV`，定時巡檢：`*/5 * * * *`）
- **Google Sheet**：`車輛候選清單`（分頁 `規格總表`，共 51 欄；Spreadsheet ID 透過專案環境變數 `CAR_SPREADSHEET_ID` 或 `.sheet-config.json` 提供）
- **必要環境變數／密鑰**（於 Antigravity Project Settings → Environment 設定，**禁止寫進 Git**）：
  - `CAR_WORKER_URL`（可省略，預設 `https://car-compare-api.stewen65.workers.dev`）
  - `CAR_SPREADSHEET_ID`（環境變數：Google Sheet ID）
  - `CAR_WORKER_ADMIN_TOKEN`（Network Secret，Allowed Host：`car-compare-api.stewen65.workers.dev`，供 `sync.py mark-done` / `cron-run` / `delete-note` 使用）
  - `CLOUDFLARE_API_TOKEN`（選填 Network Secret，Allowed Host：`api.cloudflare.com`，僅重新部署 `worker/` 時需要）

## 2. 收錄資料最高準則（所有新增車款必守）
1. **資料來源唯一基準**：一律以**台灣總代理官網**或**官方型錄／規配表 PDF**為準（如 BMW 汎德、台灣福斯、Škoda Taiwan、和泰汽車、台灣馬自達、福特六和等），不得以二手車網或國外規格覆蓋台規配備。
2. **編成挑選原則**：
   - 若申請單的 `tw_trim_note` 有**明確指定車型編成**（例如 `320i Touring M Racing Edition / NT$264萬`），依推薦人指定編成收錄。
   - 若申請單未指定編成，一律收錄該車系台灣**最高階頂規**。
3. **必查關鍵規格（不可留空或省略）**：
   - **電子懸吊（主動阻尼）**：必查並明確填入 `has_adaptive_suspension`（`true`/`false`）、`adaptive_suspension_code`（`standard` / `optional` / `none`）、`adaptive_suspension_short` 與 `adaptive_suspension_detail`。
   - **行李廂雙容積**：必查並分欄填入 `cargo_std_l`（標準容積 L）與 `cargo_max_l`（後座傾倒最大容積 L），以及 `cargo_detail`。
   - **年度稅金**：依台灣排氣量級距試算牌照稅＋燃料費。
4. **圖片與尺碼藍圖**：
   - 下載清晰無浮水印的該年式／該編成外觀實車照（`site/images/<id>_ext.jpg`）與座艙內裝照（`site/images/<id>_int.jpg`），下載後務必以圖片檢視確認正確性。
   - 使用 `scripts/generate_assets_and_data.py` 內的 `make_dim_svg(car)` 生成比例尺碼藍圖 `site/images/<id>_dim.svg`（並確保行李廂欄位標示 `標準–傾倒`）。

## 3. 標準自動收錄 SOP（零本機電腦、純雲端執行）
1. **檢查待收錄清單（快速跳出省額度）**：
   ```bash
   python3 scripts/sync.py inbox
   ```
   - 若回傳「目前沒有 status=pending 的新增車款申請」，直接結束回報「目前 0 筆待收錄」，不做任何修改或 commit。
2. **查證與建檔**（僅在有 `pending` 項目時執行）：
   - 針對每一筆申請查證台灣總代理完整 51 欄規格，輸出 `research/<id>.json`。
   - 下載外觀／內裝圖至 `site/images/` 並生成 `site/images/<id>_dim.svg`。
   - 執行插入第 1 位（最新加入優先）：
     ```bash
     python3 scripts/sync.py add-car research/<id>.json
     ```
   - 同步更新 `site/index.html` 與 `site/add.html` 的靜態快取版本號（`?v=...`）與預設筆數顯示。
3. **同步 Google Sheet（51 欄）**：
   ```bash
   python3 scripts/sync.py push
   ```
4. **語法檢查、提交並部署 GitHub Pages**：
   ```bash
   node --check site/app.js && node --check site/add.js && python3 -m py_compile scripts/sync.py
   git add research/ site/
   git commit -m "Auto-ingest <brand> <display_name> from cloud inbox"
   git push origin main
   ```
   等待 GitHub Actions `pages.yml` 完成部署（`gh run watch`）。
5. **結案標記**：
   ```bash
   python3 scripts/sync.py mark-done <req_id> --car-id <id>
   ```
6. **靜默原則**：使用者明確要求**不發送手機推播與 Email 通知**，嚴禁自行寄信或加回自動開 Issue 通知。
