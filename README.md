# 車輛候選清單｜台灣總代理頂規規格查證與 24/7 雲端比較網頁

- **線上網頁**：https://stewen65-pixel.github.io/Car-compare/
- **線上新增車款（免登入共享排隊）**：https://stewen65-pixel.github.io/Car-compare/add.html
- **雲端 API 健康／巡檢摘要**：https://car-compare-api.stewen65.workers.dev/api/digest
- **完整雲端自動化與 `/automation` 設定手冊**：[docs/CLOUD_AUTOMATION_GUIDE.md](docs/CLOUD_AUTOMATION_GUIDE.md)（可直接提供給「帳篷候選清單」AI Model 借鏡遷移）

本專案對齊「帳篷候選清單（`Tent-compare`）」最新 Cloudflare Worker ＋ KV 雲端架構，所有候選車款皆以**台灣總代理商官網／原廠型錄規配表 PDF**為唯一資料來源（同款預設採台灣最高階頂規，若申請單指定特定編成則依指定編成收錄），並特別強調 **電子懸吊（主動阻尼）** 與 **行李廂標準／後座傾倒最大雙容積** 比較，同時雙向同步至 Google Sheet「車輛候選清單（51 欄規格總表）」。

## 收錄車款（共 9 款，最新加入優先）

| # | 車款 | 台灣總代理 | 建議售價 | 電子懸吊 | 行李廂（標準 ／ 傾倒） |
| ---: | --- | --- | ---: | --- | --- |
| 1 | **BMW 320i Touring M Racing Edition** | 汎德 | NT$264.0萬 | ✅ 標配 M 跑車化電子懸吊（降 10mm） | 500 L ／ 1,510 L |
| 2 | **Škoda Octavia Combi RS** | Škoda Taiwan | NT$161.8萬 | ⚠️ 選配 DCC（非標配） | 640 L ／ 1,700 L |
| 3 | **Škoda Superb Combi 2.0 TSI 4x4 SportPlus** | Škoda Taiwan | NT$186.8萬 | ✅ 標配 DCC Plus（15 段雙閥門） | 690 L ／ 1,920 L |
| 4 | **Volkswagen Passat 430 TSI R-Line Performance** | 台灣福斯 | NT$197.8萬 | ✅ 標配 DCC Pro（15 段雙閥門） | 690 L ／ 1,920 L |
| 5 | **Volkswagen The Golf R Variant（Mk8.5）** | 台灣福斯 | NT$220.8萬 | ✅ 標配 DCC 主動式底盤控制 | 611 L ／ 1,642 L |
| 6 | **MAZDA CX-60 33T AWD Premium Sport** | 台灣馬自達 | NT$168.9萬 | ❌ 無（機械雙 A 臂／多連桿） | 570 L ／ 1,726 L |
| 7 | **TOYOTA GR YARIS AT（暴力鴨）** | 和泰汽車 | NT$199.0萬 | ❌ 無（GR 競技機械懸吊） | 174 L ／ 737 L |
| 8 | **Ford Focus ST X Wagon**（已停產） | 福特六和 | NT$158.9萬 | ❌ 無（台灣僅掀背 6MT 有 CCD） | 635 L ／ 1,653 L |
| 9 | **Ford Focus Wagon ST-Line Vignale**（已停產） | 福特六和 | NT$99.9萬 | ❌ 無（ST-Line 運動懸吊） | 635 L ／ 1,653 L |

## 專案結構

- `AGENTS.md` — Antigravity 雲端對話與 `/automation` 自動載入的收錄規範與 SOP
- `docs/CLOUD_AUTOMATION_GUIDE.md` — 24/7 免電腦免費架構、Cloudflare Cron 節流、`/automation` 設定與帳篷清單遷移藍圖
- `worker/index.js` & `worker/wrangler.jsonc` — Cloudflare Worker API（`car-compare-api.stewen65.workers.dev`）與每 5 分鐘智慧省寫入 Cron Trigger（`*/5 * * * *`）
- `site/index.html`, `site/add.html`, `site/styles.css`, `site/app.js`, `site/add.js` — GitHub Pages 前端（電子懸吊篩選／徽章、雙行李廂比例長條、2–4 台並列比較、直式規格總表、免登入雲端新增與即時筆記同步）
- `site/data/cars.json` & `site/data/cars.js` — 標準化車輛規格資料
- `site/images/` — 官方外觀、座艙內裝與比例尺碼藍圖 SVG
- `research/*.json` — 各車款台灣總代理官網查證紀錄與來源網址
- `scripts/sync.py` — Google Sheet（`規格總表` 51 欄）與 Cloudflare Worker 雙向同步／巡檢工具
- `.github/workflows/pages.yml` & `.github/workflows/check-inbox.yml` — 自動部署與每日靜默巡檢報表

## 常用指令

```bash
python3 scripts/sync.py digest                 # 查看 24/7 雲端巡檢狀態與待收錄筆數
python3 scripts/sync.py inbox                  # 列出所有待收錄申請
python3 scripts/sync.py add-car research/x.json # 將新車款插入第 1 位並更新 JSON/JS
python3 scripts/sync.py push                   # 同步推回 Google Sheet（51 欄）
python3 scripts/sync.py pull                   # 從 Google Sheet 拉回更新網頁資料
python3 scripts/sync.py mark-done <id> --car-id <car_id>  # 標記雲端申請已上線
python3 scripts/sync.py notes                  # 檢視訪客雲端優缺點筆記
```
