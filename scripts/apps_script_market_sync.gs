/**
 * 選配：Google Apps Script Web App（0 費用同時同步 Google Sheet「二手行情追蹤」＋寄送 Gmail 通知）
 *
 * 部署方式（一次性 2 分鐘）：
 * 1. 開啟 Google Sheet「車輛候選清單」→ 上方選單「擴充功能 → Apps Script」
 * 2. 貼上此程式碼並設定 Script Properties：WEBHOOK_SECRET = 任意密鑰
 * 3. 點選「部署 → 新增部署 → 網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 * 4. 將產生的 Web App URL 與密鑰填到 GitHub Repo Settings → Secrets → Actions：
 *    - MARKET_WEBHOOK_URL
 *    - MARKET_WEBHOOK_SECRET
 */

const SHEET_NAME = "二手行情追蹤";
const NOTIFY_EMAIL = "stewen65@gmail.com";
const SITE_MARKET_URL = "https://stewen65-pixel.github.io/Car-compare/market.html";

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const expected = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SECRET") || "";
    if (expected && body.secret !== expected) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "unauthorized" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const listings = body.listings || [];
    const events = body.events || {};
    syncMarketSheet_(listings);

    const newCars = events.new_listings || [];
    const drops = events.price_drops || [];
    if (newCars.length > 0 || drops.length > 0) {
      const subject = `[二手車巡檢] 新上架 ${newCars.length} 輛 / 降價 ${drops.length} 輛`;
      const lines = [
        `巡檢時間：${body.updated_at || ""}`,
        `網站總覽：${SITE_MARKET_URL}`,
        "",
      ];
      if (newCars.length > 0) {
        lines.push("【新上架】", ...newCars.map((x) => "・" + x), "");
      }
      if (drops.length > 0) {
        lines.push("【確認降價】", ...drops.map((x) => "・" + x), "");
      }
      MailApp.sendEmail(NOTIFY_EMAIL, subject, lines.join("\n"));
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true, count: listings.length }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function syncMarketSheet_(listings) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) return;

  const header = [
    "記錄日期", "車行", "候選車款", "實際車型編成", "出廠年份",
    "車齡(年)", "車齡分組", "二手開價(萬)", "參考新車價(萬)", "殘值率",
    "年均折舊(萬/年)", "里程(km)", "年均里程(km)", "顏色",
    "車況與來源", "改裝／選配細節", "狀態", "網頁連結"
  ];
  const rows = [header];
  listings.forEach((it, i) => {
    const r = i + 2;
    rows.push([
      it.recorded_at || "",
      it.dealer || "",
      it.candidate_model || "",
      it.trim || "",
      it.year || "",
      `=IF(E${r}="","",MAX(0,YEAR(A${r})-E${r}))`,
      `=IF(F${r}="","",IF(F${r}<=1,"0-1年",IF(F${r}=2,"2年",IF(F${r}=3,"3年",IF(F${r}=4,"4年",IF(F${r}=5,"5年","6年以上"))))))`,
      it.price_wan || "",
      it.msrp_wan || "",
      `=IF(OR(H${r}="",I${r}=""),"",H${r}/I${r})`,
      `=IF(OR(H${r}="",I${r}=""),"",ROUND((I${r}-H${r})/MAX(1,F${r}),1))`,
      it.mileage_km || "",
      `=IF(L${r}="","",ROUND(L${r}/MAX(1,F${r}),0))`,
      it.color || "",
      it.condition || "",
      it.mods || "",
      it.status || "在庫",
      it.url || "",
    ]);
  });

  sh.getRange(1, 1, Math.max(sh.getLastRow(), rows.length + 5), header.length).clearContent();
  sh.getRange(1, 1, rows.length, header.length).setValues(rows);
}
