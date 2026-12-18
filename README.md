# 車輛候選清單｜台灣總代理頂規規格查證與比較網頁

本專案依照「帳篷候選清單（Tent-compare）」的版面與架構設計，將候選車款全部以**台灣總代理商官網／原廠型錄規配表**（福特六和、和泰汽車 TOYOTA、台灣馬自達 MAZDA、台灣福斯汽車 Volkswagen）為資料來源整理，**同款車不同編成一律以最高階（頂規）為主**，並同步建立 Google Sheet「車輛候選清單」作為原始資料與雙向同步來源。

## 收錄車款（6 款頂規車型）

1. **Ford Focus Wagon ST-Line Vignale**（福特六和／國產頂規，2026/05 官網已下架）
2. **Ford Focus ST X Wagon**（福特六和／德製進口性能頂規，2025/10 德廠停產、2026/05 官網已下架）
3. **TOYOTA GR YARIS AT**（和泰汽車／8速 DAT 自排頂規，2026/05 更新規配）
4. **MAZDA CX-60 33T AWD Premium Sport**（台灣馬自達／2027年式直六輕油電頂規）
5. **Volkswagen The Golf R Variant**（台灣福斯汽車／Mk8.5 333ps 性能旅行車頂規）
6. **Volkswagen The all-new Passat 430 TSI R-Line Performance**（台灣福斯汽車／B9 旗艦四驅旅行車頂規，標配 R-Line Signature 黑化套件）

## 專案結構

- `site/index.html` — 網頁版主程式（卡片總覽、2–4 台並列比較、完整規格總表）
- `site/styles.css`, `site/app.js` — 樣式與互動邏輯（篩選排序、外觀／內裝／車身尺碼圖切換、馬力／扭力／售價／車長／行李廂比例長條對照、優缺點線上筆記、CSV/JSON/Markdown 匯出）
- `site/data/cars.json` / `site/data/cars.js` — 標準化車輛規格資料
- `site/images/` — 已下載至本機的台灣總代理官方外觀圖、內裝圖與車身尺碼示意圖
- `research/*.json` — 各車款台灣總代理官網查證紀錄與來源網址
- `scripts/sync.py` — Google Sheet（`規格總表` 分頁）與網頁版的雙向同步工具

## 如何同步 Google Sheet 與網頁版

1. **從 Google Sheet 拉回更新網頁**：
   ```bash
   python3 scripts/sync.py pull
   ```
2. **將本機 `site/data/cars.json` 推回 Google Sheet**：
   ```bash
   python3 scripts/sync.py push
   ```
