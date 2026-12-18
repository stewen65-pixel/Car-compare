(() => {
  "use strict";

  const REPO_OWNER = "stewen65-pixel";
  const REPO_NAME = "Car-compare";
  const ISSUE_LABEL = "car-request";
  const STORAGE_CUSTOM_CARS = "car_compare_custom_cars_v1";
  const STORAGE_COMPARE = "car_compare_selected_v1";
  const STORAGE_NICKNAME = "car_user_nickname_v1";
  const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFJS_WORKER_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const PDFJS_CMAP_CDN = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/";

  // Recognized Taiwan official automotive distributors & major official brand portals
  const OFFICIAL_BRANDS = [
    { name: "Volkswagen 台灣福斯", brand: "Volkswagen", dist: "台灣福斯汽車", domain: "volkswagen.com.tw", url: "https://www.volkswagen.com.tw/zh/models.html" },
    { name: "Škoda Taiwan", brand: "Škoda", dist: "Škoda Taiwan（台灣福斯集團）", domain: "skoda.com.tw", url: "https://www.skoda.com.tw/" },
    { name: "TOYOTA 和泰汽車", brand: "TOYOTA", dist: "和泰汽車", domain: "toyota.com.tw", url: "https://www.toyota.com.tw/" },
    { name: "LEXUS 和泰汽車", brand: "LEXUS", dist: "和泰汽車", domain: "lexus.com.tw", url: "https://www.lexus.com.tw/" },
    { name: "MAZDA 台灣馬自達", brand: "MAZDA", dist: "台灣馬自達汽車", domain: "mazda.com.tw", url: "https://www.mazda.com.tw/" },
    { name: "Ford 福特六和", brand: "Ford", dist: "福特六和汽車", domain: "ford.com.tw", url: "https://www.ford.com.tw/" },
    { name: "Ford 福特六和 (舊官網)", brand: "Ford", dist: "福特六和汽車", domain: "fordlioho.com.tw", url: "https://www.fordlioho.com.tw/" },
    { name: "Subaru 台灣意美", brand: "Subaru", dist: "台灣意美汽車", domain: "subaru.asia", url: "https://www.subaru.asia/tw/zh/home/" },
    { name: "Honda 台灣本田", brand: "Honda", dist: "台灣本田汽車", domain: "honda-taiwan.com.tw", url: "https://www.honda-taiwan.com.tw/Auto" },
    { name: "BMW 汎德", brand: "BMW", dist: "汎德股份有限公司", domain: "bmw.com.tw", url: "https://www.bmw.com.tw/" },
    { name: "Mercedes-Benz 台灣賓士", brand: "Mercedes-Benz", dist: "台灣賓士", domain: "mercedes-benz.com.tw", url: "https://www.mercedes-benz.com.tw/" },
    { name: "Audi 台灣奧迪", brand: "Audi", dist: "台灣奧迪汽車", domain: "audi.com.tw", url: "https://www.audi.com.tw/" },
    { name: "Volvo 國際富豪", brand: "Volvo", dist: "國際富豪汽車", domain: "volvocars.com", url: "https://www.volvocars.com/tw/" },
    { name: "Porsche 台灣保時捷", brand: "Porsche", dist: "台灣保時捷", domain: "porsche.com", url: "https://www.porsche.com/taiwan/zh-tw/" },
    { name: "MINI 汎德", brand: "MINI", dist: "汎德股份有限公司", domain: "mini.com.tw", url: "https://www.mini.com.tw/" },
    { name: "Peugeot 寶嘉聯合", brand: "Peugeot", dist: "寶嘉聯合", domain: "peugeot.com.tw", url: "https://www.peugeot.com.tw/" },
    { name: "Citroën 寶嘉聯合", brand: "Citroën", dist: "寶嘉聯合", domain: "citroen.com.tw", url: "https://www.citroen.com.tw/" },
    { name: "Hyundai 南陽實業", brand: "Hyundai", dist: "南陽實業", domain: "hyundai-motor.com.tw", url: "https://www.hyundai-motor.com.tw/" },
    { name: "Kia 台灣森那美起亞", brand: "Kia", dist: "台灣森那美起亞", domain: "kia.com.tw", url: "https://www.kia.com.tw/" },
    { name: "Suzuki 台灣金鈴", brand: "Suzuki", dist: "台灣金鈴汽車", domain: "taiwansuzuki.com.tw", url: "https://www.taiwansuzuki.com.tw/" },
    { name: "Nissan 裕隆日產", brand: "Nissan", dist: "裕隆日產汽車", domain: "nissan.com.tw", url: "https://new.nissan.com.tw/" },
    { name: "Infiniti 裕隆日產", brand: "Infiniti", dist: "裕隆日產汽車", domain: "infiniti.com.tw", url: "https://www.infiniti.com.tw/" },
    { name: "Mitsubishi 中華汽車", brand: "Mitsubishi", dist: "中華汽車", domain: "mitsubishi-motors.com.tw", url: "https://www.mitsubishi-motors.com.tw/" },
    { name: "MG 台灣英倫摩里斯", brand: "MG", dist: "台灣英倫摩里斯", domain: "mgmotor.com.tw", url: "https://www.mgmotor.com.tw/" },
    { name: "Tesla 台灣特斯拉", brand: "Tesla", dist: "台灣特斯拉", domain: "tesla.com", url: "https://www.tesla.com/zh_tw" },
    { name: "Land Rover 台灣捷豹路虎", brand: "Land Rover", dist: "台灣捷豹路虎", domain: "landrover.tw", url: "https://www.landrover.tw/" },
    { name: "Jaguar 台灣捷豹路虎", brand: "Jaguar", dist: "台灣捷豹路虎", domain: "jaguar.tw", url: "https://www.jaguar.tw/" },
    { name: "Luxgen 納智捷", brand: "Luxgen", dist: "納智捷汽車", domain: "luxgen-motor.com.tw", url: "https://www.luxgen-motor.com.tw/" },
    { name: "VWCV 福斯商旅", brand: "Volkswagen Commercial", dist: "台灣福斯商旅", domain: "volkswagen-commercial.com.tw", url: "https://www.volkswagen-commercial.com.tw/" },
  ];

  // Blocked non-official domains for official submission mode
  const BLOCKED_DOMAINS = [
    { match: "youtube.com", reason: "YouTube 影片不是台灣總代理官網車款頁，請改貼總代理官網。" },
    { match: "youtu.be", reason: "YouTube 短網址不是台灣總代理官網車款頁。" },
    { match: "facebook.com", reason: "Facebook 貼文不是官方車款規配頁，請改貼總代理官網。" },
    { match: "fb.com", reason: "Facebook 連結不是官方車款頁。" },
    { match: "instagram.com", reason: "Instagram 貼文不是官方車款頁。" },
    { match: "threads.net", reason: "Threads 貼文不是官方車款頁。" },
    { match: "tiktok.com", reason: "TikTok 影片不是官方車款頁。" },
    { match: "8891.com.tw", reason: "8891 為第三方汽車資訊／中古車平台，請改貼台灣總代理官方車款頁以確保頂規數據無誤。" },
    { match: "autos.yahoo.com.tw", reason: "Yahoo 汽車為媒體資料庫（常偶有舊年式資料），請改貼台灣總代理官方車款頁。" },
    { match: "u-car.com.tw", reason: "U-CAR 為汽車媒體網站，請改貼台灣總代理官方車款頁。" },
    { match: "mobile01.com", reason: "Mobile01 論壇不是官方車款頁，請改貼台灣總代理官網。" },
    { match: "ptt.cc", reason: "PTT 論壇不是官方車款頁。" },
    { match: "dcard.tw", reason: "Dcard 論壇不是官方車款頁。" },
    { match: "sum.com.tw", reason: "SUM 為中古車平台，請改貼台灣總代理官網。" },
    { match: "hotcar.com.tw", reason: "HOT 大聯盟為中古車平台，請改貼台灣總代理官網。" },
    { match: "abccar.com.tw", reason: "ABC 好車網為中古車平台，請改貼台灣總代理官網。" },
    { match: "shopee.tw", reason: "蝦皮不是車廠官方網站。" },
    { match: "momoshop.com.tw", reason: "Momo 不是車廠官方網站。" },
    { match: "ruten.com.tw", reason: "露天拍賣不是車廠官方網站。" },
    { match: "bit.ly", reason: "不接受縮網址，請展開後貼上完整的台灣總代理官網網址。" },
    { match: "reurl.cc", reason: "不接受縮網址，請展開後貼上完整的台灣總代理官網網址。" },
    { match: "tinyurl.com", reason: "不接受縮網址，請展開後貼上完整的台灣總代理官網網址。" },
  ];

  // Taiwan passenger car annual license tax + fuel fee brackets
  const TW_TAX_BRACKETS = [
    { maxCc: 0, license: 0, fuel: 0 },
    { maxCc: 500, license: 1620, fuel: 2160 },
    { maxCc: 600, license: 2160, fuel: 2880 },
    { maxCc: 1200, license: 4320, fuel: 4320 },
    { maxCc: 1800, license: 7120, fuel: 4800 },
    { maxCc: 2400, license: 11230, fuel: 6180 },
    { maxCc: 3000, license: 15210, fuel: 7200 },
    { maxCc: 3600, license: 28220, fuel: 8640 },
    { maxCc: 4200, license: 28220, fuel: 9810 },
    { maxCc: 4800, license: 46170, fuel: 11220 },
    { maxCc: 5400, license: 46170, fuel: 12180 },
    { maxCc: 6000, license: 69690, fuel: 13080 },
    { maxCc: Infinity, license: 117000, fuel: 13950 },
  ];

  // Verified Taiwan official multi-trim reference presets (used when official PDF is image-only or CORS-blocked)
  // Every figure below is directly transcribed from the official Taiwan distributor spec sheet.
  const OFFICIAL_TRIM_PRESETS = [
    {
      brand: "BMW",
      distributor: "汎德股份有限公司",
      origin: "德國進口",
      category: "旅行車",
      matchRe: /(?:3[-_\s]?series|3系列).*touring|\bg21\b|\b(?:318i|320i|330i|m340i)\b.*touring/i,
      metaLabel: "依 BMW 總代理汎德 2026 G21 LCI 官方規配表（點選切換編成，送出前可微調）",
      trims: [
        {
          trimName: "318i Touring Sport",
          display_name: "318i Touring Sport",
          model_code: "G21 LCI・2026年式",
          brand: "BMW",
          distributor: "汎德股份有限公司",
          origin: "德國進口",
          category: "旅行車",
          price_wan: 199,
          powertrain_type: "汽油渦輪",
          displacement_cc: 1998,
          engine_spec: "2.0L TwinPower Turbo 汽油直列4汽缸",
          horsepower_ps: 156,
          torque_kgm: 25.5,
          zero_to_hundred_s: 8.8,
          transmission: "Steptronic 八速手自排",
          drivetrain: "後輪驅動 RWD",
          fuel_economy_kml: 13.5,
          length_mm: 4713,
          width_mm: 1827,
          height_mm: 1440,
          wheelbase_mm: 2851,
          weight_kg: 1575,
          turning_radius_m: 5.7,
          cargo_std_l: 500,
          cargo_max_l: 1510,
          fuel_tank_l: 59,
          airbags_count: 6,
          tires_wheels: "225/45 R18（雙輻式 782・7.5J×18）",
          chassis_brakes: "鋁合金雙接頭彈簧柱／後多連桿・標準舒適型懸吊・四輪通風碟煞",
          cockpit_tech: "BMW OS 8.5・12.3吋數位儀錶＋14.9吋曲面螢幕・Sensatec跑車座椅・HiFi 10支揚聲器・三區恆溫",
          safety_adas: "BMW Personal CoPilot 智駕輔助・360度環景・自動停車／自動倒車輔助・獨立開啟後擋玻璃",
          has_360_cam: true,
          has_hud: false,
        },
        {
          trimName: "318i Touring M Sport",
          display_name: "318i Touring M Sport",
          model_code: "G21 LCI・2026年式",
          brand: "BMW",
          distributor: "汎德股份有限公司",
          origin: "德國進口",
          category: "旅行車",
          price_wan: 225,
          powertrain_type: "汽油渦輪",
          displacement_cc: 1998,
          engine_spec: "2.0L TwinPower Turbo 汽油直列4汽缸",
          horsepower_ps: 156,
          torque_kgm: 25.5,
          zero_to_hundred_s: 8.8,
          transmission: "Steptronic 八速手自排",
          drivetrain: "後輪驅動 RWD",
          fuel_economy_kml: 13.5,
          length_mm: 4713,
          width_mm: 1827,
          height_mm: 1440,
          wheelbase_mm: 2851,
          weight_kg: 1575,
          turning_radius_m: 5.7,
          cargo_std_l: 500,
          cargo_max_l: 1510,
          fuel_tank_l: 59,
          airbags_count: 6,
          tires_wheels: "225/45 R18（M 雙輻式 848M・7.5J×18）",
          chassis_brakes: "鋁合金雙接頭彈簧柱／後多連桿・M 空力套件・四輪通風碟煞",
          cockpit_tech: "BMW OS 8.5・12.3+14.9吋曲面螢幕・HUD・AR導航・M Nappa平底方向盤・頂級水晶中控・harman/kardon 16支揚聲器",
          safety_adas: "BMW Personal CoPilot 智駕輔助・光型變化智慧LED頭燈・360度環景・自動停車／自動倒車輔助",
          has_360_cam: true,
          has_hud: true,
        },
        {
          trimName: "320i Touring M Racing Edition",
          display_name: "320i Touring M Racing Edition",
          model_code: "G21 LCI・2026年式",
          brand: "BMW",
          distributor: "汎德股份有限公司",
          origin: "德國進口",
          category: "旅行車",
          price_wan: 264,
          powertrain_type: "汽油渦輪",
          displacement_cc: 1998,
          engine_spec: "2.0L TwinPower Turbo 汽油直列4汽缸",
          horsepower_ps: 184,
          torque_kgm: 30.6,
          zero_to_hundred_s: 7.6,
          transmission: "Steptronic 運動化八速手自排",
          drivetrain: "後輪驅動 RWD",
          fuel_economy_kml: null,
          length_mm: 4713,
          width_mm: 1827,
          height_mm: 1430,
          wheelbase_mm: 2851,
          weight_kg: 1585,
          turning_radius_m: 5.7,
          cargo_std_l: 500,
          cargo_max_l: 1510,
          fuel_tank_l: 59,
          airbags_count: 6,
          tires_wheels: "225/45 R18（M 雙輻式 848M・7.5J×18）",
          chassis_brakes: "M 跑車化電子懸吊（降10mm）・M 煞車套件（紅色）・可變式運動轉向・Sprint 衝刺",
          cockpit_tech: "BMW OS 8.5・12.3+14.9吋曲面螢幕・HUD・AR導航・M碳纖維飾板・頂級水晶中控・harman/kardon 16支揚聲器",
          safety_adas: "BMW Personal CoPilot 智駕輔助・燻黑智慧LED頭燈・360度環景・自動停車／自動倒車輔助",
          has_360_cam: true,
          has_hud: true,
        },
        {
          trimName: "330i Touring M Sport",
          display_name: "330i Touring M Sport",
          model_code: "G21 LCI・2026年式",
          brand: "BMW",
          distributor: "汎德股份有限公司",
          origin: "德國進口",
          category: "旅行車",
          price_wan: 306,
          powertrain_type: "汽油渦輪",
          displacement_cc: 1998,
          engine_spec: "2.0L TwinPower Turbo 汽油直列4汽缸",
          horsepower_ps: 245,
          torque_kgm: 40.8,
          zero_to_hundred_s: 6.1,
          transmission: "Steptronic 運動化八速手自排",
          drivetrain: "後輪驅動 RWD",
          fuel_economy_kml: null,
          length_mm: 4713,
          width_mm: 1827,
          height_mm: 1430,
          wheelbase_mm: 2851,
          weight_kg: 1600,
          turning_radius_m: 5.7,
          cargo_std_l: 500,
          cargo_max_l: 1510,
          fuel_tank_l: 59,
          airbags_count: 6,
          tires_wheels: "前 225/40 R19・後 255/35 R19（M 雙輻式 995M）",
          chassis_brakes: "M 跑車化電子懸吊（降10mm）・M 煞車套件（藍色）・可變式運動轉向",
          cockpit_tech: "Vernasca 真皮跑車座椅・全景式電動玻璃天窗・BMW OS 8.5・HUD・AR導航・harman/kardon 16支揚聲器",
          safety_adas: "BMW Personal CoPilot 智駕輔助・光型變化智慧LED頭燈・360度環景・自動停車／自動倒車輔助",
          has_360_cam: true,
          has_hud: true,
        },
        {
          trimName: "M340i xDrive Touring",
          display_name: "M340i xDrive Touring",
          model_code: "G21 LCI・2026年式・頂規",
          brand: "BMW",
          distributor: "汎德股份有限公司",
          origin: "德國進口",
          category: "旅行車",
          price_wan: 375,
          powertrain_type: "輕油電渦輪",
          displacement_cc: 2998,
          engine_spec: "3.0L M TwinPower Turbo 汽油直列6汽缸＋48V高效複合動力（+12 ps）",
          horsepower_ps: 381,
          torque_kgm: 55.1,
          zero_to_hundred_s: 4.5,
          transmission: "Steptronic 運動化八速手自排",
          drivetrain: "四輪驅動 AWD",
          fuel_economy_kml: null,
          length_mm: 4714,
          width_mm: 1827,
          height_mm: 1440,
          wheelbase_mm: 2851,
          weight_kg: 1830,
          turning_radius_m: null,
          cargo_std_l: 500,
          cargo_max_l: 1510,
          fuel_tank_l: 59,
          airbags_count: 6,
          tires_wheels: "前 225/40 R19・後 255/35 R19（M 雙輻式 995M 深色）",
          chassis_brakes: "xDrive 智慧四驅・M 跑車化電子懸吊（降10mm）・M 運動化差速器・M 煞車套件（紅色）",
          cockpit_tech: "Vernasca 真皮 M 雙前座跑車座椅・全景天窗・M碳纖維飾板・HUD・AR導航・harman/kardon 16支揚聲器",
          safety_adas: "BMW Personal CoPilot 智駕輔助・燻黑智慧LED頭燈・360度環景・自動停車／自動倒車輔助",
          has_360_cam: true,
          has_hud: true,
        },
      ],
      topIdx: 4,
    },
  ];

  function matchOfficialTrimPreset(text, brand) {
    const s = String(text || "");
    for (const p of OFFICIAL_TRIM_PRESETS) {
      if (brand && p.brand.toLowerCase() !== brand.toLowerCase()) continue;
      if (p.matchRe.test(s)) return p;
    }
    return null;
  }

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const state = {
    builtinCars: [],
    customCars: [],
    editingId: null,
    attachedThumbDataUrl: "", // compressed cover image from PDF/Microlink (not dumped into URL input)
    parsedPdfTrims: [],       // trims extracted from uploaded/fetched PDF or verified preset
    activeTrimIdx: 0,
    activePdfDoc: null,       // kept for image-only PDF page viewer
    verified: null,
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showAlert(el, type, html) {
    el.className = `alert-box show alert-${type}`;
    el.innerHTML = html;
  }

  function clearAlert(el) {
    el.className = "alert-box";
    el.innerHTML = "";
  }

  function numOrNull(val) {
    if (val === "" || val === null || val === undefined) return null;
    const n = Number(String(val).replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }

  function calcTaiwanTax(cc, powertrain) {
    if (powertrain === "純電動" || cc === 0) {
      return {
        total: 0,
        detail: "純電動免燃料費（牌照稅依馬力級距，目前暫免徵至政府公告期滿）",
      };
    }
    if (cc == null || cc < 0) return { total: null, detail: "待補排氣量" };
    const b = TW_TAX_BRACKETS.find((x) => cc <= x.maxCc) || TW_TAX_BRACKETS[TW_TAX_BRACKETS.length - 1];
    const total = b.license + b.fuel;
    return {
      total,
      detail: `NT$${total.toLocaleString()}／年（牌照稅 NT$${b.license.toLocaleString()}＋燃料費 NT$${b.fuel.toLocaleString()}）`,
    };
  }

  // ---------- Smart URL, PDF Filename, Title & Category/Drive Inference ----------
  function isPdfUrl(urlStr) {
    return /\.pdf(?:$|[?#]|\.asset\.)/i.test(String(urlStr || ""));
  }

  function detectBrandFromText(text, host) {
    if (host) {
      const h = host.toLowerCase().replace(/^www\./, "");
      const m = OFFICIAL_BRANDS.find((b) => h === b.domain || h.endsWith("." + b.domain));
      if (m) return m;
    }
    const low = String(text || "").toLowerCase();
    const aliases = [
      { kw: /\bbmw\b|汎德|\bm340i\b|\b330i\b|\b320i\b|\b318i\b|\bg21\b|\bg20\b/, brand: "BMW" },
      { kw: /\bmercedes\b|\bamg\b|台灣賓士|賓士|\bc-class\b|\be-class\b/, brand: "Mercedes-Benz" },
      { kw: /\bškoda\b|\bskoda\b|斯柯達|\boctavia\b|\bsuperb\b|\bkodiaq\b|\bkaroq\b|\bfabia\b|\bkamiq\b|\bscala\b/, brand: "Škoda" },
      { kw: /\bvolkswagen\b|\bvw\b|台灣福斯|\bpassat\b|\bgolf\b|\btiguan\b|\bt-roc\b|\barteon\b|\btouran\b/, brand: "Volkswagen" },
      { kw: /\btoyota\b|和泰|\byaris\b|\bcorolla\b|\brav4\b|\bcamry\b|\bprius\b|\bcrown\b|\bsienta\b/, brand: "TOYOTA" },
      { kw: /\blexus\b|\blbx\b/, brand: "LEXUS" },
      { kw: /\bmazda\b|馬自達|\bcx-\d0?\b|\bmx-5\b/, brand: "MAZDA" },
      { kw: /\bford\b|福特|\bfocus\b|\bkuga\b|\bmustang\b|\bterritory\b/, brand: "Ford" },
      { kw: /\bsubaru\b|意美|\bwrx\b|\blevorg\b|\bforester\b|\boutback\b|\bcrosstrek\b/, brand: "Subaru" },
      { kw: /\bhonda\b|本田|\bcivic\b|\bcr-v\b|\bhr-v\b|\bfit\b/, brand: "Honda" },
      { kw: /\baudi\b|奧迪|\bavant\b|\bsportback\b|\bquattro\b/, brand: "Audi" },
      { kw: /\bvolvo\b|富豪|\bv60\b|\bv90\b|\bxc40\b|\bxc60\b|\bxc90\b/, brand: "Volvo" },
      { kw: /\bporsche\b|保時捷|\btaycan\b|\bmacan\b|\bcayenne\b|\bpanamera\b/, brand: "Porsche" },
      { kw: /\bpeugeot\b|寶嘉/, brand: "Peugeot" },
      { kw: /\bmini\b|\bcountryman\b|\bclubman\b/, brand: "MINI" },
      { kw: /\bhyundai\b|南陽|\btucson\b|\bioniq\b|\bcustin\b/, brand: "Hyundai" },
      { kw: /\bkia\b|森那美|\bsportage\b|\bsorento\b|\bcarnival\b|\bev6\b|\bev9\b/, brand: "Kia" },
      { kw: /\bsuzuki\b|金鈴|\bswift\b|\bjimny\b|\bvitara\b/, brand: "Suzuki" },
      { kw: /\bnissan\b|裕隆|\bx-trail\b|\bkicks\b|\bsentra\b/, brand: "Nissan" },
      { kw: /\btesla\b|特斯拉|\bmodel\s*[3syx]\b/, brand: "Tesla" },
      { kw: /\bmg\b|\bhs\b.*phev/, brand: "MG" },
    ];
    for (const a of aliases) {
      if (a.kw.test(low)) {
        return OFFICIAL_BRANDS.find((b) => b.brand === a.brand) || null;
      }
    }
    return null;
  }

  function parseModelFromPdfFilename(rawInput, brandHint) {
    let fname = String(rawInput || "");
    let fallbackPath = "";
    try {
      if (/^https?:\/\//i.test(fname)) {
        const u = new URL(fname);
        const segs = decodeURIComponent(u.pathname).split("/").filter(Boolean);
        fname = segs[segs.length - 1] || "";
        fallbackPath = segs.slice(-4).join("-");
      }
    } catch (_) {}

    const stripExt = (s) =>
      s
        .replace(/\.pdf(?:\.asset\.\d+\.pdf)?$/i, "")
        .replace(/\.(pdf|html|htm|aspx|php)$/i, "");

    fname = stripExt(fname);
    if (/^(?:index|overview|highlights|models|all|specs|specifications|home|default)$/i.test(fname) && fallbackPath) {
      fname = stripExt(fallbackPath);
    }

    // Extract optional date code (YYMMDD or YYYYMMDD) for model_code hint
    let dateHint = "";
    const dm = fname.match(/^(?:20)?(\d{2})(\d{2})(\d{2})[-_\s]+/);
    if (dm) {
      const yr = 2000 + parseInt(dm[1], 10);
      const mo = parseInt(dm[2], 10);
      if (yr >= 2020 && yr <= 2035 && mo >= 1 && mo <= 12) {
        dateHint = `${yr}/${String(mo).padStart(2, "0")} 規配表`;
      }
      fname = fname.slice(dm[0].length);
    }

    const stopWords = new Set([
      "technical", "data", "spec", "specs", "specification", "specifications",
      "ebrochure", "brochure", "catalog", "catalogue", "pricelist", "price",
      "list", "sheet", "asset", "download", "file", "pdf", "tw", "zh", "en",
      "new", "all", "the", "taiwan", "official", "full", "overview", "highlights",
      "index", "models", "model", "cars", "car", "vehicles", "detail", "details", "auto",
    ]);
    const brandWords = new Set(
      [brandHint, "bmw", "skoda", "volkswagen", "vw", "mazda", "ford", "toyota", "lexus", "audi", "volvo", "subaru", "honda", "kia", "hyundai", "mercedes", "benz", "porsche", "peugeot", "mini", "nissan", "suzuki", "tesla"]
        .filter(Boolean)
        .map((s) => String(s).toLowerCase())
    );
    const upperTokens = new Set(["rs", "st", "gt", "gti", "gr", "awd", "4wd", "rwd", "fwd", "amg", "tsi", "tfsi", "suv", "ev", "phev", "hev", "mhe", "mhev", "lci", "lk", "l&k"]);
    const chassisRe = /^(g\d{2}|f\d{2}|e\d{2}|w\d{3}|s\d{3}|b\d|mk\d(?:\.\d)?|gxpa\d+|vb\d|vn\d)$/i;

    const rawTokens = fname.split(/[-_\s/]+/).filter(Boolean);
    const modelTokens = [];
    const seenLower = new Set();
    const chassisTokens = [];

    for (let i = 0; i < rawTokens.length; i++) {
      const tok = rawTokens[i];
      const low = tok.toLowerCase();
      if (/^\d{4,}$/.test(tok) && (tok.length >= 6 || (Number(tok) >= 2018 && Number(tok) <= 2035))) continue;
      if (/^my\d{2,4}$/i.test(low)) {
        if (!dateHint) dateHint = low.toUpperCase();
        continue;
      }
      if (stopWords.has(low)) continue;
      if (modelTokens.length === 0 && brandWords.has(low)) continue;
      if (chassisRe.test(tok)) {
        const up = tok.toUpperCase();
        if (!chassisTokens.includes(up)) chassisTokens.push(up);
        continue;
      }
      // Join hyphenated model patterns like cx + 60 -> CX-60, cr + v -> CR-V, t + roc -> T-Roc
      if (/^(cx|cr|hr|br|zr|mx|rx|nx|ux|gl|eq|id|t)$/i.test(tok) && i + 1 < rawTokens.length && /^(\d{1,3}|v|roc|cross)$/i.test(rawTokens[i + 1])) {
        const nextTok = rawTokens[++i];
        const formattedNext = /^[a-z]+$/i.test(nextTok) ? nextTok[0].toUpperCase() + nextTok.slice(1).toLowerCase() : nextTok.toUpperCase();
        const combined = `${tok.toUpperCase()}-${formattedNext}`;
        if (!seenLower.has(combined.toLowerCase())) {
          seenLower.add(combined.toLowerCase());
          modelTokens.push(combined);
        }
        continue;
      }
      let formatted;
      if (upperTokens.has(low)) {
        formatted = tok.toUpperCase();
      } else if (/^m\d{3}i?$/i.test(tok) || /^\d{3}[ide]$/i.test(tok)) {
        formatted = tok[0].toUpperCase() + tok.slice(1).toLowerCase();
      } else if (low === "xdrive") {
        formatted = "xDrive";
      } else if (low === "4motion") {
        formatted = "4MOTION";
      } else if (low === "4matic") {
        formatted = "4MATIC";
      } else if (low === "ts") {
        formatted = "tS";
      } else if (/^[a-z]/.test(tok)) {
        formatted = tok[0].toUpperCase() + tok.slice(1);
      } else {
        formatted = tok;
      }
      if (brandWords.has(low) && modelTokens.length > 0) continue;
      if (!seenLower.has(formatted.toLowerCase())) {
        seenLower.add(formatted.toLowerCase());
        modelTokens.push(formatted);
      }
    }

    let name = modelTokens.join(" ").trim();
    if (chassisTokens.length) {
      name = `${name} (${chassisTokens.join(" ")})`.trim();
    }
    return { name, dateHint };
  }

  function parseCleanModelFromTitle(rawTitle, brandHint, urlStr) {
    const t = String(rawTitle || "").trim();
    // If title is actually a PDF filename, parse it with the PDF filename parser
    if (!t || isPdfUrl(t) || /^\d{6}[-_]/i.test(t) || isPdfUrl(urlStr)) {
      const fromUrl = parseModelFromPdfFilename(t && /\.pdf/i.test(t) ? t : urlStr, brandHint);
      if (fromUrl.name) return fromUrl;
    }

    // Split ONLY on true page title separators (spaces around - / | / ｜ / — / –) so C-Class, CX-60, CR-V stay intact!
    const parts = t
      .split(/\s+[|｜—–]\s+|\s+-\s+|\s*[|｜]\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    const boilerplateRe = /^(?:bmw|škoda|skoda|volkswagen|vw|toyota|lexus|mazda|ford|subaru|honda|audi|volvo|porsche|mercedes-benz|peugeot|hyundai|kia|nissan|suzuki|mini|tesla)?\s*(?:taiwan|台灣|臺灣|官方網站|官網|首頁|台灣福斯汽車|台灣賓士|台灣馬自達|和泰汽車|汎德|福特六和|台灣意美|台灣本田|台灣奧迪|國際富豪|寶嘉聯合|預約賞車|探索所有車型|一覽全貌|規格配備|車款介紹|價格表)$/i;

    const scored = parts.map((p, idx) => {
      let score = 0;
      if (boilerplateRe.test(p)) score -= 50;
      if (/台灣官方網站|官方網站|預約賞車|探索所有|首頁/.test(p)) score -= 30;
      if (/[A-Za-z0-9]/.test(p)) score += 12;
      if (/Touring|Variant|Combi|Avant|Estate|Wagon|RS|ST|GT|SUV|CX-|GR|M\d{3}|\d{3}i|xDrive|4MOTION|TSI|Sport/i.test(p)) score += 20;
      if (p.length >= 4 && p.length <= 48) score += 8;
      if (idx === 0) score += 2;
      return { p, score };
    });
    scored.sort((a, b) => b.score - a.score);

    let best = (scored[0]?.p || t).replace(/[：:]\s*(?:一覽全貌|預約賞車|規格配備|官方網站).*$/, "").trim();
    // Strip leading brand prefix if duplicated
    if (brandHint) {
      const escBrand = brandHint.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      best = best.replace(new RegExp(`^(?:全新|The\\s+All[- ]New\\s+|All[- ]New\\s+|New\\s+)?${escBrand}\\s*`, "i"), "").trim();
    }
    best = best.replace(/^(?:全新|The\s+All[- ]New\s+|All[- ]New\s+|New\s+)/i, "").trim();
    return { name: best.slice(0, 75), dateHint: "" };
  }

  function inferCategoryAndDrive(text, brand) {
    const s = String(text || "");
    let category = null;
    if (/touring|variant|combi|avant|estate|wagon|shooting\s*brake|sport\s*turismo|旅行車/i.test(s)) {
      category = "旅行車";
    } else if (/\bev\d\b|\bbev\b|model\s*[3syx]|taycan|\bi[457x]\b|\bid\.\d|enyaq|\beq[abse]\b|bz4x|ioniq|純電/i.test(s)) {
      category = "電動車";
    } else if (/\bsuv\b|cx-\d|cx\d0|rav4|\bx[1-7]\b|\bgl[abcse]\b|\bq[2-8]\b|xc\d0|kodiaq|karoq|tiguan|t-roc|forester|outback|cr-v|hr-v|\bnx\b|\brx\b|\bux\b|lbx|tucson|santa\s*fe|sportage|sorento|休旅/i.test(s)) {
      category = "運動休旅";
    } else if (/yaris|golf\b|focus\b|\ba3\b|1\s*series|118i|120i|m135|\ba\s*(?:180|200|35|45)\b|civic|swift|fabia|polo|mini\s*cooper|rs\s*3|鋼砲|掀背/i.test(s)) {
      category = "性能鋼砲";
    } else if (/coupe|coupé|\b911\b|\b718\b|cayman|boxster|gr86|\bbrz\b|mx-5|\bz4\b|\bm2\b|\bm4\b|mustang|supra|跑車/i.test(s)) {
      category = "雙門跑車";
    } else if (/sedan|saloon|limousine|camry|altis|accord|房車|3\s*series|5\s*series|c-class|e-class/i.test(s)) {
      category = "房車";
    }

    let drive = null;
    if (/xdrive|4motion|4x4|awd|quattro|4matic|all4|e-four|gr-four|symmetrical|四輪驅動|全時四驅/i.test(s)) {
      drive = "四輪驅動 AWD";
    } else if (/rwd|後輪驅動/i.test(s)) {
      drive = "後輪驅動 RWD";
    } else if (/fwd|前輪驅動/i.test(s)) {
      drive = "前輪驅動 FWD";
    } else if (brand === "BMW" && !/\b(?:118|120|218|220|x1|x2)\b/i.test(s)) {
      drive = "後輪驅動 RWD";
    }

    let powertrain = null;
    if (/純電|電動馬達|\bbev\b/i.test(s) && !/油電|hybrid|phev|48v/i.test(s)) {
      powertrain = "純電動";
    } else if (/48v|e-tec|輕油電|mhev|高效複合動力/i.test(s)) {
      powertrain = "輕油電渦輪";
    } else if (/phev|hybrid|油電|e:hev/i.test(s)) {
      powertrain = "油電混合";
    } else if (/tsi|tfsi|turbo|渦輪|twinpower|ecoboost/i.test(s)) {
      powertrain = "汽油渦輪";
    }

    return { category, drive, powertrain };
  }

  function categoryToSilhouette(cat) {
    if (cat === "運動休旅") return "suv";
    if (cat === "性能鋼砲") return "hatch";
    if (cat === "雙門跑車") return "coupe";
    if (cat === "房車") return "sedan";
    return "wagon";
  }

  // ---------- Image Compression Helper (keeps localStorage tiny & crisp) ----------
  function compressImageSourceToJpeg(imgSrc, maxW = 720, quality = 0.78) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const ratio = Math.min(1, maxW / (img.naturalWidth || maxW));
          const w = Math.max(1, Math.round((img.naturalWidth || maxW) * ratio));
          const h = Math.max(1, Math.round((img.naturalHeight || 400) * ratio));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", quality));
        } catch (_) {
          resolve("");
        }
      };
      img.onerror = () => resolve("");
      img.src = imgSrc;
    });
  }

  function setAttachedThumb(dataUrl) {
    state.attachedThumbDataUrl = dataUrl || "";
    const bar = $("#attached-thumb-bar");
    const img = $("#attached-thumb-img");
    if (state.attachedThumbDataUrl) {
      img.src = state.attachedThumbDataUrl;
      bar.classList.add("show");
    } else {
      img.src = "";
      bar.classList.remove("show");
    }
  }

  // ---------- Client-Side PDF.js Loader & Coordinate-Based Multi-Trim Parser ----------
  let pdfjsPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsPromise) return pdfjsPromise;
    pdfjsPromise = new Promise((resolve, reject) => {
      const sc = document.createElement("script");
      sc.src = PDFJS_CDN;
      sc.async = true;
      sc.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error("PDF.js 載入失敗"));
        }
      };
      sc.onerror = () => reject(new Error("無法連線載入 PDF.js 解析元件"));
      document.head.appendChild(sc);
    });
    return pdfjsPromise;
  }

  function groupItemsIntoRows(items) {
    const clean = items
      .filter((it) => it.str && it.str.trim())
      .map((it) => ({
        text: it.str.trim(),
        x: it.transform[4],
        y: it.transform[5],
        w: it.width || 0,
        h: Math.abs(it.height || it.transform[0] || 10),
      }));
    clean.sort((a, b) => b.y - a.y || a.x - b.x);

    const rows = [];
    for (const it of clean) {
      const last = rows[rows.length - 1];
      if (last && Math.abs(last.y - it.y) <= 4.5) {
        last.items.push(it);
      } else {
        rows.push({ y: it.y, items: [it] });
      }
    }

    // Merge close horizontal runs into cells
    return rows.map((row) => {
      row.items.sort((a, b) => a.x - b.x);
      const cells = [];
      for (const it of row.items) {
        const prev = cells[cells.length - 1];
        if (prev && it.x - prev.xEnd <= 10) {
          const needsSpace = /[A-Za-z0-9]$/.test(prev.text) && /^[A-Za-z0-9]/.test(it.text);
          prev.text += (needsSpace ? " " : "") + it.text;
          prev.xEnd = Math.max(prev.xEnd, it.x + it.w);
          prev.xCenter = (prev.x + prev.xEnd) / 2;
        } else {
          cells.push({
            text: it.text,
            x: it.x,
            xEnd: it.x + it.w,
            xCenter: it.x + it.w / 2,
            y: row.y,
          });
        }
      }
      return { y: row.y, cells };
    });
  }

  const TRIM_NAME_HINT_RE = /\b(?:118i|120i|M135|218i|220i|318i|320i|330i|M340i|M3|520i|530i|X[1-7]|C\s?\d{3}|E\s?\d{3}|GL[ABCSE]\s?\d{3}|A\d|S\d|RS\s?\d|Q\d|1\.\d\s*TSI|2\.\d\s*TSI|25S|33T|280|330|430|R-Line|SportPlus|Sportline|L&K|Vignale|GTI|ST\b|RS\b|GR\b|tS\b|e-TEC|xDrive|4MOTION|quattro|4MATIC|AWD|4x4|Touring|Variant|Combi|Avant|Estate|Wagon|Sedan|Sport|Premium|Luxury|M\s*Sport|Racing|Edition|Pro|Plus|Ultra)\b/i;

  const SPEC_LABEL_RULES = [
    { field: "price", re: /^(?:建議售價|參考售價|車價|定價|售價)/ },
    { field: "cc", re: /^排氣量(?!等級)/ },
    { field: "hp", re: /^最大馬力/ },
    { field: "hybrid48v", re: /^48V/i },
    { field: "torque", re: /^最大扭力/ },
    { field: "zero100", re: /0\s*[-–~·・]\s*100|加速\s*0/ },
    { field: "trans", re: /^變速(?:箱|系統)/ },
    { field: "drive", re: /^(?:驅動|傳動)(?:方式|系統|型式)/ },
    { field: "mpg", re: /^(?:油耗測試值|平均油耗|綜合油耗)/ },
    { field: "dimsCombined", re: /^(?:車?長\s*[/×xX]\s*車?寬\s*[/×xX]\s*車?高|車身尺碼|車身尺寸|長寬高)/ },
    { field: "len", re: /^(?:全長|車長)/ },
    { field: "wid", re: /^(?:全寬|車寬)/ },
    { field: "hei", re: /^(?:全高|車高)/ },
    { field: "wb", re: /^軸距/ },
    { field: "weight", re: /^(?:空車重|車重|淨重|總重)/ },
    { field: "turn", re: /^(?:最小)?迴轉半徑/ },
    { field: "tank", re: /^油箱(?:容量|容積)/ },
    { field: "cargoMax", re: /(?:後排|後座|椅背|最大).*行李(?:廂|箱)/ },
    { field: "cargoStd", re: /^行李(?:廂|箱)(?:空間|容積|容量)/ },
    { field: "tires", re: /^輪胎(?:尺寸|規格)|^配胎/ },
    { field: "susp", re: /^(?:避震|懸吊)系統|^前懸吊|^後懸吊/ },
    { field: "engine", re: /^(?:引擎(?:型式|形式|特性|規格|設計)|汽缸設計)/ },
  ];

  function parseNumericValue(str) {
    const m = String(str || "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  }

  function parsePriceWan(str) {
    const s = String(str || "").replace(/,/g, "").trim();
    if (!s || /認證|待公佈|未定/.test(s)) return null;
    const mWan = s.match(/(\d{2,4}(?:\.\d+)?)\s*萬/);
    if (mWan) return Number(mWan[1]);
    const mFull = s.match(/(?:NT\$|NTD|\$)?\s*(\d{6,8})/);
    if (mFull) return Math.round((Number(mFull[1]) / 10000) * 10) / 10;
    const mNum = s.match(/^(\d{2,3}(?:\.\d+)?)$/);
    if (mNum) {
      const v = Number(mNum[1]);
      if (v >= 50 && v <= 1500) return v;
    }
    return null;
  }

  function parseTorqueKgm(valStr, labelStr) {
    const s = String(valStr || "").replace(/,/g, "");
    const m = s.match(/(\d+(?:\.\d+)?)/);
    if (!m) return null;
    const num = Number(m[1]);
    // Convert Nm -> kg-m if label or value mentions Nm (or value >= 120)
    if (/nm|牛頓/i.test(`${labelStr} ${valStr}`) || num >= 120) {
      return Math.round((num / 9.80665) * 10) / 10;
    }
    return num;
  }

  function detectSpecTableInRows(rows) {
    const sectionStopRe = /^(?:外觀配備|內裝配備|安全配備|科技與安全|標準配備|選用配備|音響及空調)/;

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx];
      if (row.cells.length < 2) continue;

      const first = row.cells[0];
      const isExplicitModelRow = /^(?:車型|車款|型號|等級|編成|技術資訊與規格)(?:\s|$)/.test(first.text);
      let candidateCols = [];
      let tableMinX = first.x - 10;
      let tableMaxX = Infinity;

      if (isExplicitModelRow) {
        for (let i = 1; i < row.cells.length; i++) {
          const cell = row.cells[i];
          if (sectionStopRe.test(cell.text)) {
            tableMaxX = cell.x - 8;
            break;
          }
          candidateCols.push({ ...cell });
        }
      } else {
        // Detect BMW/Audi/VW style header row where cells directly list 2+ trim names without "車型" label
        const matched = [];
        for (let i = 0; i < row.cells.length; i++) {
          const cell = row.cells[i];
          if (sectionStopRe.test(cell.text)) {
            tableMaxX = cell.x - 8;
            break;
          }
          if (TRIM_NAME_HINT_RE.test(cell.text) && cell.text.length <= 42 && !SPEC_LABEL_RULES.some((r) => r.re.test(cell.text))) {
            matched.push({ ...cell });
          }
        }
        if (matched.length >= 2) {
          candidateCols = matched;
          tableMinX = 0;
        }
      }

      if (!candidateCols.length || candidateCols.length > 6) continue;

      // Merge up to 2 continuation lines for stacked trim headers (e.g. "M Sport" / "xDrive Touring")
      let dataStartIdx = rIdx + 1;
      let prevHeaderY = row.y;
      for (let step = 0; step < 2 && dataStartIdx < rows.length; step++) {
        const nextRow = rows[dataStartIdx];
        const dy = prevHeaderY - nextRow.y;
        const firstNext = nextRow.cells[0];
        const looksLikeSpecLabel = firstNext && SPEC_LABEL_RULES.some((r) => r.re.test(firstNext.text));
        if (dy > 0 && dy <= 20 && !looksLikeSpecLabel) {
          const subCells = nextRow.cells.filter((c) => c.x >= candidateCols[0].x - 25 && c.x < tableMaxX);
          if (subCells.length >= 1 && subCells.every((c) => c.text.length <= 28 && !/^[\d.,\s]+$/.test(c.text))) {
            subCells.forEach((sc) => {
              if (/^powered\s*by$/i.test(sc.text.trim())) return;
              let bestCol = candidateCols[0];
              let bestDist = Infinity;
              for (const col of candidateCols) {
                const dist = Math.abs(col.xCenter - sc.xCenter);
                if (dist < bestDist) {
                  bestDist = dist;
                  bestCol = col;
                }
              }
              if (bestDist < 90) {
                bestCol.text = `${bestCol.text} ${sc.text}`.trim();
              }
            });
            prevHeaderY = nextRow.y;
            dataStartIdx++;
            continue;
          }
        }
        break;
      }

      // Verify following rows actually contain spec rows (>= 3 matched spec labels)
      const firstColX = candidateCols[0].x;
      if (tableMaxX === Infinity && candidateCols.length >= 2) {
        const avgGap = (candidateCols[candidateCols.length - 1].xCenter - candidateCols[0].xCenter) / (candidateCols.length - 1);
        tableMaxX = candidateCols[candidateCols.length - 1].xEnd + Math.max(avgGap * 0.7, 90);
      }

      const trims = candidateCols.map((col) => ({
        trimName: col.text,
        xCenter: col.xCenter,
        raw: {},
      }));

      let specHits = 0;
      for (let k = dataStartIdx; k < rows.length; k++) {
        const drow = rows[k];
        const scoped = drow.cells.filter((c) => c.x >= tableMinX && c.x < tableMaxX);
        if (!scoped.length) continue;

        const labelCell = scoped[0];
        if (labelCell.x > firstColX - 10) continue;

        const rule = SPEC_LABEL_RULES.find((r) => r.re.test(labelCell.text));
        if (!rule) continue;

        const valCells = scoped.slice(1).filter((c) => c.x >= firstColX - 45);
        if (!valCells.length) continue;

        const formatVal = (txt) => {
          if (rule.field === "susp" && /^前懸吊/.test(labelCell.text)) return `前：${txt}`;
          if (rule.field === "susp" && /^後懸吊/.test(labelCell.text)) return `後：${txt}`;
          return txt;
        };

        specHits++;
        if (valCells.length === 1 && trims.length > 1) {
          // Check if centered/shared across columns OR only applies to 1 specific column
          const vc = valCells[0];
          const fVal = formatVal(vc.text);
          const spanWidth = candidateCols[candidateCols.length - 1].xCenter - candidateCols[0].xCenter;
          const midTable = (candidateCols[0].xCenter + candidateCols[candidateCols.length - 1].xCenter) / 2;
          const isSharedField = ["trans", "drive", "susp", "tank", "len", "wid", "hei", "wb", "dimsCombined", "engine", "cargoStd", "cargoMax"].includes(rule.field);
          if (isSharedField || Math.abs(vc.xCenter - midTable) < spanWidth * 0.28) {
            trims.forEach((tr) => {
              const ex = tr.raw[rule.field];
              if (!ex) tr.raw[rule.field] = { val: fVal, label: labelCell.text };
              else if (rule.field === "susp" && !ex.val.includes(fVal)) ex.val = `${ex.val} ／ ${fVal}`;
              else if (rule.field === "engine" && !ex.val.includes(fVal)) ex.val = `${ex.val} ${fVal}`.trim();
            });
            continue;
          }
        }

        valCells.forEach((vc) => {
          const fVal = formatVal(vc.text);
          let bestIdx = 0;
          let bestDist = Infinity;
          trims.forEach((tr, ti) => {
            const dist = Math.abs(tr.xCenter - vc.xCenter);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = ti;
            }
          });
          const existing = trims[bestIdx].raw[rule.field];
          if (!existing) {
            trims[bestIdx].raw[rule.field] = { val: fVal, label: labelCell.text };
          } else if (rule.field === "engine" || rule.field === "susp" || rule.field === "tires") {
            const sep = rule.field === "susp" ? " ／ " : " ";
            if (!existing.val.includes(fVal)) existing.val = `${existing.val}${sep}${fVal}`.trim();
          }
        });
      }

      if (specHits >= 3) {
        return { trims, specHits };
      }
    }
    return null;
  }

  function convertExtractedTrim(tr, ctx) {
    const r = tr.raw;
    const h48v = r.hybrid48v && parseNumericValue(r.hybrid48v.val);
    let engineSpec = r.engine ? r.engine.val : "";
    if (h48v && !/48v/i.test(engineSpec)) {
      engineSpec = `${engineSpec}${engineSpec ? "＋" : ""}48V高效複合動力（+${h48v} ps）`;
    }

    const out = {
      trimName: tr.trimName,
      brand: ctx.brand || "",
      distributor: ctx.distributor || "",
      category: ctx.category || "旅行車",
      price_wan: r.price ? parsePriceWan(r.price.val) : null,
      displacement_cc: r.cc ? parseNumericValue(r.cc.val) : null,
      engine_spec: engineSpec,
      horsepower_ps: r.hp ? parseNumericValue(r.hp.val) : null,
      torque_kgm: r.torque ? parseTorqueKgm(r.torque.val, r.torque.label) : null,
      zero_to_hundred_s: r.zero100 ? parseNumericValue(r.zero100.val) : null,
      transmission: r.trans ? r.trans.val : "",
      drivetrain: r.drive ? r.drive.val : "",
      fuel_economy_kml: r.mpg ? parseNumericValue(r.mpg.val) : null,
      length_mm: r.len ? parseNumericValue(r.len.val) : null,
      width_mm: r.wid ? parseNumericValue(r.wid.val) : null,
      height_mm: r.hei ? parseNumericValue(r.hei.val) : null,
      wheelbase_mm: r.wb ? parseNumericValue(r.wb.val) : null,
      weight_kg: r.weight ? parseNumericValue(r.weight.val) : null,
      turning_radius_m: r.turn ? parseNumericValue(r.turn.val) : null,
      fuel_tank_l: r.tank ? parseNumericValue(r.tank.val) : null,
      cargo_std_l: null,
      cargo_max_l: r.cargoMax ? parseNumericValue(r.cargoMax.val) : null,
      tires_wheels: r.tires ? r.tires.val : "",
      chassis_brakes: r.susp ? r.susp.val : "",
      airbags_count: ctx.airbags_count,
      has_360_cam: ctx.has_360_cam,
      has_hud: ctx.has_hud,
      model_code: ctx.model_code || "",
    };

    // Parse combined dimensions like "4,713 / 1,827 / 1,440" or "4713x1827x1440"
    if (r.dimsCombined) {
      const nums = (r.dimsCombined.val.replace(/,/g, "").match(/\d{4}/g) || []).map(Number);
      if (nums.length >= 3) {
        if (!out.length_mm) out.length_mm = nums[0];
        if (!out.width_mm) out.width_mm = nums[1];
        if (!out.height_mm) out.height_mm = nums[2];
      }
    }

    // Parse cargo std / max (e.g. "500 / 1,510" or "690-1920")
    if (r.cargoStd) {
      const nums = (r.cargoStd.val.replace(/,/g, "").match(/\d{3,4}/g) || []).map(Number);
      if (nums.length >= 1) out.cargo_std_l = nums[0];
      if (nums.length >= 2 && !out.cargo_max_l) out.cargo_max_l = nums[1];
    }

    // Infer drive & powertrain specifically for THIS trim
    const trimContext = `${ctx.baseModel} ${tr.trimName} ${out.engine_spec} ${out.drivetrain}`;
    const inf = inferCategoryAndDrive(trimContext, out.brand);
    if (inf.category) out.category = inf.category;
    if (!out.drivetrain || !/四輪|前輪|後輪|AWD|FWD|RWD/i.test(out.drivetrain)) {
      out.drivetrain = inf.drive || "前輪驅動 FWD";
    } else if (/四輪|4x4|xdrive|4motion|awd/i.test(out.drivetrain)) {
      out.drivetrain = "四輪驅動 AWD";
    } else if (/後輪|rwd/i.test(out.drivetrain)) {
      out.drivetrain = "後輪驅動 RWD";
    } else {
      out.drivetrain = "前輪驅動 FWD";
    }
    out.powertrain_type = inf.powertrain || (out.displacement_cc === 0 ? "純電動" : "汽油渦輪");

    // Compose clean display name: if trimName doesn't already include the base model (e.g. "2.0 TSI 4x4" on Superb Combi), prepend baseModel
    const baseClean = (ctx.baseModel || "").replace(/\s*\([^)]+\)\s*$/, "").trim();
    const trimHasBase = baseClean && tr.trimName.toLowerCase().includes(baseClean.split(" ")[0].toLowerCase());
    out.display_name = trimHasBase ? tr.trimName : `${baseClean} ${tr.trimName}`.trim();

    return out;
  }

  function extractSingleCarFallback(fullText, filename, ctx) {
    const norm = String(fullText || "").replace(/[ \t]{2,}/g, "  ");
    const pick = (re) => {
      const m = norm.match(re);
      return m ? m[1] : null;
    };
    const raw = {};
    const pPrice = pick(/(?:^|\n)\s*(?:建議售價|定價)[^\d\n]{0,24}([\d,.]+\s*萬?)/);
    if (pPrice) raw.price = { val: pPrice, label: "建議售價" };
    const pCc = pick(/(?:^|\n)\s*排氣量(?!等級)[^\d\n]{0,24}([\d,]{3,5})/);
    if (pCc) raw.cc = { val: pCc, label: "排氣量" };
    const pEng = pick(/(?:^|\n)\s*引擎(?:型式|形式|特性)\s{1,4}([^\n]{3,56})/);
    if (pEng) raw.engine = { val: pEng.trim(), label: "引擎" };
    const pHp = pick(/(?:^|\n)\s*最大馬力[^\d\n]{0,28}(\d{2,4})/);
    if (pHp) raw.hp = { val: pHp, label: "最大馬力" };
    const pTq = pick(/(?:^|\n)\s*最大扭力[^\d\n]{0,28}(\d+(?:\.\d+)?)/);
    const tqLine = (norm.match(/(?:^|\n)\s*最大扭力[^\n]{0,60}/) || [""])[0];
    if (pTq) raw.torque = { val: pTq, label: tqLine };
    const p0100 = pick(/(?:^|\n)\s*(?:加速\s*)?0\s*[-–~·・]\s*100[^\d\n]{0,28}(\d+(?:\.\d+)?)/);
    if (p0100) raw.zero100 = { val: p0100, label: "0-100" };
    const pTrans = pick(/(?:^|\n)\s*變速(?:箱|系統)\s{1,4}([^\n]{3,40})/);
    if (pTrans) raw.trans = { val: pTrans.trim(), label: "變速箱" };
    const pMpg = pick(/(?:^|\n)\s*(?:油耗測試值|平均油耗|綜合油耗)[^\d\n]{0,28}(\d+(?:\.\d+)?)/);
    if (pMpg) raw.mpg = { val: pMpg, label: "平均油耗" };
    const pLen = pick(/(?:^|\n)\s*(?:全長|車長)[^\d\n]{0,20}([\d,]{4,5})/);
    if (pLen) raw.len = { val: pLen, label: "全長" };
    const pWid = pick(/(?:^|\n)\s*(?:全寬|車寬)[^\d\n]{0,20}([\d,]{4,5})/);
    if (pWid) raw.wid = { val: pWid, label: "全寬" };
    const pHei = pick(/(?:^|\n)\s*(?:全高|車高)[^\d\n]{0,20}([\d,]{4,5})/);
    if (pHei) raw.hei = { val: pHei, label: "全高" };
    const pWb = pick(/(?:^|\n)\s*軸距[^\d\n]{0,20}([\d,]{4,5})/);
    if (pWb) raw.wb = { val: pWb, label: "軸距" };
    const pWt = pick(/(?:^|\n)\s*(?:空車重|車重)[^\d\n]{0,20}([\d,]{4,5})/);
    if (pWt) raw.weight = { val: pWt, label: "車重" };
    const pCargo = pick(/(?:^|\n)\s*行李(?:廂|箱)(?:空間|容積|容量)[^\d\n]{0,24}(\d{3,4}(?:\s*[/\-–]\s*[\d,]{3,5})?)/);
    if (pCargo) raw.cargoStd = { val: pCargo, label: "行李廂容積" };
    const pTank = pick(/(?:^|\n)\s*油箱(?:容量|容積)[^\d\n]{0,24}(\d{2,3})/);
    if (pTank) raw.tank = { val: pTank, label: "油箱容量" };
    const pTires = pick(/(?:^|\n)\s*輪胎(?:尺寸|規格)[^\d\n]{0,24}(\d{3}\s*\/\s*\d{2}\s*R\s*\d{2})/);
    if (pTires) raw.tires = { val: pTires.replace(/\s+/g, ""), label: "輪胎尺寸" };

    if (Object.keys(raw).length < 2) return [];
    const tr = { trimName: ctx.baseModel || parseModelFromPdfFilename(filename, ctx.brand).name || "官方頂規", raw };
    return [convertExtractedTrim(tr, ctx)];
  }

  function mergeSpecTablesAcrossPages(tables) {
    if (!tables.length) return null;
    // Sort by richest specHits desc, then column count desc
    const sorted = [...tables].sort(
      (a, b) => b.specHits - a.specHits || b.trims.length - a.trims.length
    );
    const primary = {
      trims: sorted[0].trims.map((t) => ({ ...t, raw: { ...t.raw } })),
      specHits: sorted[0].specHits,
    };
    const normKey = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "");
    const primaryKeys = primary.trims.map((t) => normKey(t.trimName));

    for (let i = 1; i < sorted.length; i++) {
      const other = sorted[i];
      if (other.trims.length !== primary.trims.length) continue;
      const otherKeys = other.trims.map((t) => normKey(t.trimName));
      const matchedCount = otherKeys.filter((k, idx) => k && k === primaryKeys[idx]).length;
      if (matchedCount >= Math.ceil(primary.trims.length * 0.6)) {
        other.trims.forEach((ot, idx) => {
          Object.entries(ot.raw).forEach(([field, entry]) => {
            if (!primary.trims[idx].raw[field]) {
              primary.trims[idx].raw[field] = entry;
            }
          });
        });
        primary.specHits += other.specHits;
      }
    }
    return primary;
  }

  async function parsePdfArrayBuffer(arrayBuffer, filename, sourceUrl) {
    const pdfjsLib = await loadPdfJs();
    const doc = await pdfjsLib.getDocument({
      data: arrayBuffer,
      cMapUrl: PDFJS_CMAP_CDN,
      cMapPacked: true,
    }).promise;
    const maxPages = Math.min(doc.numPages, 30);

    // Render page 1 as optional compressed cover thumbnail
    let coverThumb = "";
    try {
      const p1 = await doc.getPage(1);
      const vp0 = p1.getViewport({ scale: 1 });
      const scale = Math.min(1.5, 720 / Math.max(vp0.width, 1));
      const vp = p1.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = vp.width;
      canvas.height = vp.height;
      await p1.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
      coverThumb = canvas.toDataURL("image/jpeg", 0.78);
    } catch (_) {}

    const pageRowsList = [];
    let fullText = "";
    for (let i = 1; i <= maxPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const rows = groupItemsIntoRows(tc.items);
      pageRowsList.push(rows);
      fullText += "\n" + rows.map((r) => r.cells.map((c) => c.text).join("  ")).join("\n");
    }

    const totalTextLen = fullText.replace(/\s+/g, "").length;
    let host = "";
    try {
      if (sourceUrl) host = new URL(sourceUrl).hostname;
    } catch (_) {}
    const bm = detectBrandFromText(`${filename} ${sourceUrl || ""} ${fullText.slice(0, 1500)}`, host);
    const fnParsed = parseModelFromPdfFilename(filename || sourceUrl, bm?.brand);

    // Try finding a cleaner/richer base model title from page 1–3 headings (e.g. "Škoda Superb Combi", "Octavia Combi RS")
    let baseModel = fnParsed.name;
    const headLines = pageRowsList.slice(0, 3).flat().map((r) => r.cells.map((c) => c.text).join(" "));
    const modelLine = headLines.find(
      (l) =>
        /BMW|Škoda|Skoda|Passat|Golf|Octavia|Superb|Touring|Variant|Combi|CX-\d|Focus|Yaris|WRX|V60|A4|C-Class/i.test(l) &&
        l.length <= 52 &&
        !/製作日期|製表日期/.test(l)
    );
    if (modelLine) {
      const cleanLine = modelLine
        .replace(/^MY\s*20\d{2}\s*/i, "")
        .replace(/\s*(?:規格配備表|規配表|規格表)$/i, "")
        .trim();
      const parsedHeading = parseCleanModelFromTitle(cleanLine, bm?.brand, "").name;
      if (
        parsedHeading &&
        (!baseModel ||
          (parsedHeading.length > baseModel.length &&
            parsedHeading.toLowerCase().includes(baseModel.split(" ")[0].toLowerCase())))
      ) {
        baseModel = parsedHeading;
      }
    }

    const infBase = inferCategoryAndDrive(`${baseModel} ${filename} ${fullText.slice(0, 1000)}`, bm?.brand);
    const airbagMatch = fullText.match(/(\d{1,2})\s*(?:具|顆)\s*(?:SRS)?(?:輔助|安全|防護)?氣囊/);
    const myMatch = fullText.match(/(?:MY\s*20\d{2}|202[4-9]\s*年式)/i);

    const ctx = {
      brand: bm?.brand || "",
      distributor: bm?.dist || "",
      baseModel,
      category: infBase.category || "旅行車",
      airbags_count: airbagMatch ? Number(airbagMatch[1]) : null,
      has_360_cam: /360\s*(?:度|°)|Area\s*View|環景/i.test(fullText),
      has_hud: /\bHUD\b|抬頭顯示|平視顯示/i.test(fullText),
      model_code: myMatch ? myMatch[0].replace(/\s+/g, "") : fnParsed.dateHint || "2026年式・頂規",
    };

    if (totalTextLen < 80) {
      return {
        isScannedImageOnly: true,
        trims: [],
        coverThumb,
        ctx,
        pageCount: doc.numPages,
        pdfDoc: doc,
      };
    }

    // Collect tables across all scanned pages and merge matching multi-page tables
    const detectedTables = [];
    for (const rows of pageRowsList) {
      const tbl = detectSpecTableInRows(rows);
      if (tbl) detectedTables.push(tbl);
    }
    const mergedTable = mergeSpecTablesAcrossPages(detectedTables);

    let trims = [];
    if (mergedTable) {
      trims = mergedTable.trims.map((tr) => convertExtractedTrim(tr, ctx));
    } else {
      trims = extractSingleCarFallback(fullText, filename, ctx);
    }

    // Determine highest trim index (price desc -> hp desc -> AWD -> rightmost column)
    let topIdx = Math.max(0, trims.length - 1);
    if (trims.length > 1) {
      let bestScore = -1;
      trims.forEach((t, idx) => {
        const score =
          (t.price_wan ? t.price_wan * 1000 : 0) +
          (t.horsepower_ps ? t.horsepower_ps * 10 : 0) +
          (/AWD|四輪/i.test(t.drivetrain) ? 50 : 0) +
          idx;
        if (score > bestScore) {
          bestScore = score;
          topIdx = idx;
        }
      });
    }

    return {
      isScannedImageOnly: false,
      trims,
      topIdx,
      coverThumb,
      ctx,
      pageCount: doc.numPages,
      pdfDoc: doc,
    };
  }

  async function renderPdfPageToDataUrl(doc, pageNum, targetWidth) {
    const page = await doc.getPage(pageNum);
    const vp0 = page.getViewport({ scale: 1 });
    const scale = Math.min(2.2, targetWidth / Math.max(vp0.width, 1));
    const vp = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = vp.width;
    canvas.height = vp.height;
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
    return canvas.toDataURL("image/jpeg", 0.82);
  }

  async function renderPdfPageViewer(doc, filename) {
    const viewer = $("#pdf-page-viewer");
    const strip = $("#pdf-page-strip");
    const zoomImg = $("#pdf-page-zoom-img");
    if (!doc || !viewer || !strip || !zoomImg) return;
    state.activePdfDoc = doc;
    const total = Math.min(doc.numPages, 20);
    $("#pdf-viewer-title").textContent = `📄 ${filename} 頁面檢視（共 ${doc.numPages} 頁，點選頁碼放大核對規格表）`;
    strip.innerHTML = `<span style="font-size:0.78rem;color:var(--ink-muted);padding:8px;">正在產生 PDF 頁面縮圖...</span>`;
    viewer.classList.add("show");

    const thumbs = [];
    for (let i = 1; i <= total; i++) {
      try {
        const url = await renderPdfPageToDataUrl(doc, i, 180);
        thumbs.push({ page: i, url });
      } catch (_) {}
    }

    // Default to page 5 if 12+ pages (common spec page for BMW), else page 2 or 1
    const defaultPage = total >= 12 ? 5 : total >= 2 ? 2 : 1;
    strip.innerHTML = thumbs
      .map(
        (t) => `
          <button type="button" class="pdf-page-thumb ${t.page === defaultPage ? "active" : ""}" data-pdf-page="${t.page}">
            <img src="${t.url}" alt="第 ${t.page} 頁" />
            <span>第 ${t.page} 頁</span>
          </button>`
      )
      .join("");

    try {
      zoomImg.src = await renderPdfPageToDataUrl(doc, defaultPage, 1080);
    } catch (_) {}
  }

  function applyParsedTrimToForm(trim, sourcePdfUrl) {
    if (!trim) return;
    const setNum = (sel, val) => {
      $(sel).value = val != null ? val : "";
    };
    const setStr = (sel, val) => {
      $(sel).value = val || "";
    };

    if (trim.brand) $("#q-brand").value = trim.brand;
    if (trim.display_name) $("#q-name").value = trim.display_name;
    if (trim.model_code) $("#q-code").value = trim.model_code;
    if (trim.category) $("#q-category").value = trim.category;
    if (trim.distributor) $("#q-distributor").value = trim.distributor;
    if (trim.origin) $("#q-origin").value = trim.origin;
    setNum("#q-price", trim.price_wan);
    if (trim.powertrain_type) $("#q-powertrain").value = trim.powertrain_type;
    setNum("#q-cc", trim.displacement_cc);
    setStr("#q-engine", trim.engine_spec);
    setNum("#q-hp", trim.horsepower_ps);
    setNum("#q-torque", trim.torque_kgm);
    setNum("#q-zero100", trim.zero_to_hundred_s);
    setStr("#q-trans", trim.transmission);
    if (trim.drivetrain) $("#q-drive").value = trim.drivetrain;
    setNum("#q-mpg", trim.fuel_economy_kml);
    setNum("#q-len", trim.length_mm);
    setNum("#q-wid", trim.width_mm);
    setNum("#q-hei", trim.height_mm);
    setNum("#q-wb", trim.wheelbase_mm);
    setNum("#q-weight", trim.weight_kg);
    setNum("#q-turn", trim.turning_radius_m);
    setNum("#q-cargo-std", trim.cargo_std_l);
    setNum("#q-cargo-max", trim.cargo_max_l);
    setNum("#q-tank", trim.fuel_tank_l);
    setNum("#q-airbags", trim.airbags_count);
    setStr("#q-tires", trim.tires_wheels);
    setStr("#q-chassis", trim.chassis_brakes);
    if (trim.cockpit_tech !== undefined) setStr("#q-cockpit", trim.cockpit_tech);
    if (trim.safety_adas !== undefined) setStr("#q-safety", trim.safety_adas);
    $("#q-cam360").checked = !!trim.has_360_cam;
    $("#q-hud").checked = !!trim.has_hud;
    if (sourcePdfUrl) $("#q-ref-url").value = sourcePdfUrl;
    updateQuickLivePreviews();
  }

  function renderTrimPicker(trims, topIdx, metaLabel, sourcePdfUrl) {
    state.parsedPdfTrims = trims;
    state.activeTrimIdx = topIdx;
    const box = $("#trim-picker-box");
    const row = $("#trim-pill-row");
    if (!trims.length) {
      box.classList.remove("show");
      return;
    }
    $("#trim-picker-title").textContent =
      trims.length > 1
        ? `偵測到 ${trims.length} 個車型編成（已預設最高階頂規，可點選切換）：`
        : "已從官方 PDF 擷取以下車型規格：";
    $("#trim-picker-meta").textContent = metaLabel || "";

    row.innerHTML = trims
      .map((t, idx) => {
        const sub = [t.price_wan ? `${t.price_wan}萬` : null, t.horsepower_ps ? `${t.horsepower_ps}hp` : null]
          .filter(Boolean)
          .join("・");
        return `
          <button type="button" class="trim-pill ${idx === topIdx ? "active" : ""}" data-select-trim="${idx}">
            <span>${esc(t.trimName)}</span>
            ${sub ? `<span class="mono" style="font-size:0.74rem;opacity:0.85;">(${esc(sub)})</span>` : ""}
            ${idx === topIdx && trims.length > 1 ? `<span class="trim-top-tag">頂規</span>` : ""}
          </button>`;
      })
      .join("");
    box.classList.add("show");
    applyParsedTrimToForm(trims[topIdx], sourcePdfUrl);
  }

  // ---------- Dynamic Proportional SVG Dimension Blueprint ----------
  function buildDimSvgDataUri(car) {
    const L = car.length_mm || 4700;
    const W = car.width_mm || 1840;
    const H = car.height_mm || 1480;
    const WB = car.wheelbase_mm || Math.round(L * 0.58);
    const sil = car.silhouette || categoryToSilhouette(car.category);

    const scale = 330.0 / 5000.0;
    const carW = L * scale;
    const carH = H * scale;
    const wbW = WB * scale;
    const x0 = 42 + (350 - carW) / 2;
    const yGround = 258;
    const yTop = yGround - carH;

    const frontX = x0 + carW * 0.19;
    const rearX = Math.min(x0 + carW * 0.83, frontX + wbW);
    const wheelR = sil === "suv" ? 25 : sil === "hatch" ? 22 : 21;

    let bodyPath;
    let winPath;
    if (sil === "hatch") {
      bodyPath = `M ${x0 + 8} ${yGround - 12} L ${x0 + 2} ${yGround - 34} Q ${x0 + 6} ${yGround - 52} ${x0 + carW * 0.24} ${yGround - 56} L ${x0 + carW * 0.42} ${yTop + 2} L ${x0 + carW * 0.84} ${yTop + 4} Q ${x0 + carW * 0.96} ${yTop + 14} ${x0 + carW - 2} ${yGround - 32} L ${x0 + carW - 6} ${yGround - 12} Z`;
      winPath = `M ${x0 + carW * 0.28} ${yGround - 56} L ${x0 + carW * 0.44} ${yTop + 9} L ${x0 + carW * 0.80} ${yTop + 10} L ${x0 + carW * 0.86} ${yGround - 54} Z`;
    } else if (sil === "suv") {
      bodyPath = `M ${x0 + 10} ${yGround - 16} L ${x0 + 3} ${yGround - 44} Q ${x0 + 6} ${yGround - 66} ${x0 + carW * 0.28} ${yGround - 68} L ${x0 + carW * 0.43} ${yTop + 2} L ${x0 + carW * 0.84} ${yTop + 4} Q ${x0 + carW * 0.96} ${yTop + 18} ${x0 + carW - 2} ${yGround - 42} L ${x0 + carW - 8} ${yGround - 16} Z`;
      winPath = `M ${x0 + carW * 0.31} ${yGround - 67} L ${x0 + carW * 0.45} ${yTop + 10} L ${x0 + carW * 0.82} ${yTop + 11} L ${x0 + carW * 0.89} ${yGround - 63} Z`;
    } else if (sil === "sedan" || sil === "coupe") {
      bodyPath = `M ${x0 + 10} ${yGround - 12} L ${x0 + 2} ${yGround - 32} Q ${x0 + 6} ${yGround - 50} ${x0 + carW * 0.27} ${yGround - 54} L ${x0 + carW * 0.43} ${yTop + 2} L ${x0 + carW * 0.72} ${yTop + 4} L ${x0 + carW * 0.87} ${yGround - 50} Q ${x0 + carW - 2} ${yGround - 46} ${x0 + carW - 2} ${yGround - 28} L ${x0 + carW - 8} ${yGround - 12} Z`;
      winPath = `M ${x0 + carW * 0.30} ${yGround - 53} L ${x0 + carW * 0.45} ${yTop + 9} L ${x0 + carW * 0.70} ${yTop + 10} L ${x0 + carW * 0.82} ${yGround - 51} Z`;
    } else {
      bodyPath = `M ${x0 + 10} ${yGround - 12} L ${x0 + 2} ${yGround - 32} Q ${x0 + 6} ${yGround - 50} ${x0 + carW * 0.25} ${yGround - 54} L ${x0 + carW * 0.41} ${yTop + 2} L ${x0 + carW * 0.87} ${yTop + 4} Q ${x0 + carW * 0.96} ${yTop + 14} ${x0 + carW - 2} ${yGround - 32} L ${x0 + carW - 8} ${yGround - 12} Z`;
      winPath = `M ${x0 + carW * 0.28} ${yGround - 53} L ${x0 + carW * 0.43} ${yTop + 9} L ${x0 + carW * 0.85} ${yTop + 10} L ${x0 + carW * 0.91} ${yGround - 51} Z`;
    }

    const fw = W * scale;
    const fx0 = 510 + (170 - fw) / 2;
    const fyTop = yGround - carH;
    const frontBody = `M ${fx0 + 6} ${yGround - 12} L ${fx0 + 2} ${yGround - 44} Q ${fx0 + 4} ${yGround - 60} ${fx0 + fw * 0.14} ${yGround - 62} L ${fx0 + fw * 0.24} ${fyTop + 2} L ${fx0 + fw * 0.76} ${fyTop + 2} L ${fx0 + fw * 0.86} ${yGround - 62} Q ${fx0 + fw - 4} ${yGround - 60} ${fx0 + fw - 2} ${yGround - 44} L ${fx0 + fw - 6} ${yGround - 12} Z`;
    const frontWin = `M ${fx0 + fw * 0.18} ${yGround - 60} L ${fx0 + fw * 0.27} ${fyTop + 10} L ${fx0 + fw * 0.73} ${fyTop + 10} L ${fx0 + fw * 0.82} ${yGround - 60} Z`;

    const title = esc(`${car.brand || "自訂品牌"} ${car.display_name || "候選車款"}`);
    const sub = esc(`${car.model_code || "本機自訂"} ｜ ${car.category || "車款"}`);
    const badgePower =
      car.horsepower_ps != null
        ? `${car.horsepower_ps} ps${car.torque_kgm != null ? ` / ${car.torque_kgm} kgm` : ""}`
        : "動力待補";
    const cargoTxt = car.cargo_std_l
      ? car.cargo_max_l
        ? `${car.cargo_std_l}–${car.cargo_max_l} L`
        : `${car.cargo_std_l} L`
      : "—";
    const weightTxt = car.weight_kg ? `${car.weight_kg.toLocaleString()} kg` : "—";
    const turnTxt = car.turning_radius_m ? `${car.turning_radius_m} m` : "—";
    const tireTxt = esc((car.tires_wheels || "—").split("・")[0]);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <defs>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#ece7dc" stroke-width="0.8"/>
    </pattern>
  </defs>
  <rect width="760" height="400" fill="#fbf9f4"/>
  <rect width="760" height="315" fill="url(#grid)"/>
  <text x="28" y="34" font-family="Noto Sans TC, sans-serif" font-size="16" font-weight="700" fill="#1c211e">${title}</text>
  <text x="28" y="54" font-family="Noto Sans TC, sans-serif" font-size="12" fill="#6e756f">${sub}</text>
  <rect x="605" y="18" width="127" height="26" rx="13" fill="#e7efe9"/>
  <text x="668.5" y="35" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#244236">${esc(badgePower)}</text>
  <line x1="28" y1="${yGround}" x2="732" y2="${yGround}" stroke="#cfc8ba" stroke-width="1.5"/>
  <path d="${bodyPath}" fill="#e7efe9" stroke="#244236" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${winPath}" fill="#ffffff" stroke="#244236" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="${frontX.toFixed(1)}" cy="${(yGround - wheelR).toFixed(1)}" r="${wheelR}" fill="#244236"/>
  <circle cx="${frontX.toFixed(1)}" cy="${(yGround - wheelR).toFixed(1)}" r="${(wheelR * 0.56).toFixed(1)}" fill="#f6f3ec"/>
  <circle cx="${rearX.toFixed(1)}" cy="${(yGround - wheelR).toFixed(1)}" r="${wheelR}" fill="#244236"/>
  <circle cx="${rearX.toFixed(1)}" cy="${(yGround - wheelR).toFixed(1)}" r="${(wheelR * 0.56).toFixed(1)}" fill="#f6f3ec"/>
  <line x1="${x0.toFixed(1)}" y1="${(yTop - 24).toFixed(1)}" x2="${(x0 + carW).toFixed(1)}" y2="${(yTop - 24).toFixed(1)}" stroke="#b85d32" stroke-width="1.5"/>
  <line x1="${x0.toFixed(1)}" y1="${(yTop - 30).toFixed(1)}" x2="${x0.toFixed(1)}" y2="${yGround - 48}" stroke="#b85d32" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="${(x0 + carW).toFixed(1)}" y1="${(yTop - 30).toFixed(1)}" x2="${(x0 + carW).toFixed(1)}" y2="${yGround - 48}" stroke="#b85d32" stroke-width="1" stroke-dasharray="3,3"/>
  <rect x="${(x0 + carW / 2 - 62).toFixed(1)}" y="${(yTop - 35).toFixed(1)}" width="124" height="21" rx="4" fill="#fbf9f4" stroke="#b85d32" stroke-width="1"/>
  <text x="${(x0 + carW / 2).toFixed(1)}" y="${(yTop - 20.5).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" fill="#b85d32">車長 ${car.length_mm ? L.toLocaleString() + " mm" : "待補"}</text>
  <line x1="${frontX.toFixed(1)}" y1="${yGround + 22}" x2="${rearX.toFixed(1)}" y2="${yGround + 22}" stroke="#244236" stroke-width="1.5"/>
  <line x1="${frontX.toFixed(1)}" y1="${yGround + 4}" x2="${frontX.toFixed(1)}" y2="${yGround + 28}" stroke="#244236" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="${rearX.toFixed(1)}" y1="${yGround + 4}" x2="${rearX.toFixed(1)}" y2="${yGround + 28}" stroke="#244236" stroke-width="1" stroke-dasharray="3,3"/>
  <rect x="${((frontX + rearX) / 2 - 58).toFixed(1)}" y="${yGround + 12}" width="116" height="20" rx="4" fill="#fbf9f4" stroke="#244236" stroke-width="1"/>
  <text x="${((frontX + rearX) / 2).toFixed(1)}" y="${yGround + 26}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#244236">軸距 ${car.wheelbase_mm ? WB.toLocaleString() + " mm" : "待補"}</text>
  <path d="${frontBody}" fill="#e7efe9" stroke="#244236" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="${frontWin}" fill="#ffffff" stroke="#244236" stroke-width="1.5" stroke-linejoin="round"/>
  <rect x="${(fx0 + 8).toFixed(1)}" y="${yGround - 20}" width="18" height="20" rx="3" fill="#244236"/>
  <rect x="${(fx0 + fw - 26).toFixed(1)}" y="${yGround - 20}" width="18" height="20" rx="3" fill="#244236"/>
  <rect x="${(fx0 + 10).toFixed(1)}" y="${yGround - 48}" width="22" height="8" rx="3" fill="#ffffff" stroke="#244236" stroke-width="1.2"/>
  <rect x="${(fx0 + fw - 32).toFixed(1)}" y="${yGround - 48}" width="22" height="8" rx="3" fill="#ffffff" stroke="#244236" stroke-width="1.2"/>
  <line x1="${fx0.toFixed(1)}" y1="${yGround + 22}" x2="${(fx0 + fw).toFixed(1)}" y2="${yGround + 22}" stroke="#3b6d8c" stroke-width="1.5"/>
  <line x1="${fx0.toFixed(1)}" y1="${yGround + 4}" x2="${fx0.toFixed(1)}" y2="${yGround + 28}" stroke="#3b6d8c" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="${(fx0 + fw).toFixed(1)}" y1="${yGround + 4}" x2="${(fx0 + fw).toFixed(1)}" y2="${yGround + 28}" stroke="#3b6d8c" stroke-width="1" stroke-dasharray="3,3"/>
  <rect x="${(fx0 + fw / 2 - 58).toFixed(1)}" y="${yGround + 12}" width="116" height="20" rx="4" fill="#fbf9f4" stroke="#3b6d8c" stroke-width="1"/>
  <text x="${(fx0 + fw / 2).toFixed(1)}" y="${yGround + 26}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#3b6d8c">車寬 ${car.width_mm ? W.toLocaleString() + " mm" : "待補"}</text>
  <line x1="${(fx0 + fw + 18).toFixed(1)}" y1="${fyTop.toFixed(1)}" x2="${(fx0 + fw + 18).toFixed(1)}" y2="${yGround}" stroke="#244236" stroke-width="1.5"/>
  <line x1="${(fx0 + fw * 0.86).toFixed(1)}" y1="${fyTop.toFixed(1)}" x2="${(fx0 + fw + 24).toFixed(1)}" y2="${fyTop.toFixed(1)}" stroke="#244236" stroke-width="1" stroke-dasharray="3,3"/>
  <text x="${(fx0 + fw + 26).toFixed(1)}" y="${((fyTop + yGround) / 2 + 4).toFixed(1)}" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#244236">高 ${car.height_mm ? H.toLocaleString() : "待補"}</text>
  <rect x="0" y="315" width="760" height="85" fill="#ffffff"/>
  <line x1="0" y1="315" x2="760" y2="315" stroke="#e2ddd3" stroke-width="1"/>
  <g font-family="Noto Sans TC, sans-serif">
    <text x="34" y="343" font-size="11" fill="#6e756f">行李廂容積</text>
    <text x="34" y="366" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#1c211e">${cargoTxt}</text>
    <line x1="210" y1="330" x2="210" y2="380" stroke="#e2ddd3" stroke-width="1"/>
    <text x="230" y="343" font-size="11" fill="#6e756f">空車重</text>
    <text x="230" y="366" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#1c211e">${weightTxt}</text>
    <line x1="365" y1="330" x2="365" y2="380" stroke="#e2ddd3" stroke-width="1"/>
    <text x="385" y="343" font-size="11" fill="#6e756f">最小迴轉半徑</text>
    <text x="385" y="366" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#1c211e">${turnTxt}</text>
    <line x1="515" y1="330" x2="515" y2="380" stroke="#e2ddd3" stroke-width="1"/>
    <text x="535" y="343" font-size="11" fill="#6e756f">原廠輪胎尺碼</text>
    <text x="535" y="366" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="700" fill="#1c211e">${tireTxt}</text>
  </g>
</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function loadCustomCars() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_CUSTOM_CARS) || "[]");
      if (Array.isArray(raw)) state.customCars = raw;
    } catch (_) {
      state.customCars = [];
    }
  }

  function saveCustomCars() {
    try {
      localStorage.setItem(STORAGE_CUSTOM_CARS, JSON.stringify(state.customCars));
    } catch (_) {
      showAlert($("#quick-form-alert"), "warn", "瀏覽器儲存空間不足，已移除內嵌縮圖後重新儲存。");
      state.customCars.forEach((c) => {
        if (c.images?.photo?.startsWith("data:image/jpeg")) {
          c.images.photo = c.images.dim_svg;
        }
      });
      try {
        localStorage.setItem(STORAGE_CUSTOM_CARS, JSON.stringify(state.customCars));
      } catch (__) {}
    }
  }

  function allCars() {
    return [...state.customCars, ...state.builtinCars];
  }

  // ---------- Mode Switcher ----------
  function switchMode(mode) {
    $$(".mode-tab-btn").forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    $("#panel-quick").classList.toggle("active", mode === "quick");
    $("#panel-official").classList.toggle("active", mode === "official");
  }

  // ---------- MODE 1: Instant Local Add ----------
  function collectQuickFormData() {
    const brand = $("#q-brand").value.trim();
    const displayName = $("#q-name").value.trim();
    const modelCode = $("#q-code").value.trim() || "2026年式・自訂頂規";
    const category = $("#q-category").value;
    const statusCode = $("#q-status").value;
    const status = statusCode === "discontinued" ? "已停產" : "販售中";
    const priceWan = numOrNull($("#q-price").value);
    const matchedBrand = OFFICIAL_BRANDS.find((b) => b.brand.toLowerCase() === brand.toLowerCase());
    const distributor = $("#q-distributor").value.trim() || matchedBrand?.dist || "台灣總代理（自訂）";
    const origin = $("#q-origin").value.trim() || "進口";
    const powertrain = $("#q-powertrain").value;
    const cc = numOrNull($("#q-cc").value);
    const engineSpec = $("#q-engine").value.trim() || powertrain;
    const hp = numOrNull($("#q-hp").value);
    const torque = numOrNull($("#q-torque").value);
    const zero100 = numOrNull($("#q-zero100").value);
    const trans = $("#q-trans").value.trim() || "—";
    const drivetrain = $("#q-drive").value;
    const isAwd = /awd|4wd|四輪/i.test(drivetrain);
    const isHybrid = /油電|hybrid|phev|48v/i.test(powertrain);
    const mpg = numOrNull($("#q-mpg").value);
    const len = numOrNull($("#q-len").value);
    const wid = numOrNull($("#q-wid").value);
    const hei = numOrNull($("#q-hei").value);
    const wb = numOrNull($("#q-wb").value);
    const weight = numOrNull($("#q-weight").value);
    const turn = numOrNull($("#q-turn").value);
    const cargoStd = numOrNull($("#q-cargo-std").value);
    const cargoMax = numOrNull($("#q-cargo-max").value);
    const tank = numOrNull($("#q-tank").value);
    const airbags = numOrNull($("#q-airbags").value);
    const tires = $("#q-tires").value.trim() || "—";
    const has360 = $("#q-cam360").checked;
    const hasHud = $("#q-hud").checked;
    const chassis = $("#q-chassis").value.trim() || "—";
    const cockpit = $("#q-cockpit").value.trim() || "—";
    const safety = $("#q-safety").value.trim() || "—";
    const photoUrl = $("#q-photo-url").value.trim();
    const intUrl = $("#q-int-url").value.trim();
    const officialUrl = $("#q-official-url").value.trim();
    const refUrl = $("#q-ref-url").value.trim() || officialUrl;
    const pros = $("#q-pros").value.trim();
    const cons = $("#q-cons").value.trim();
    const notes = $("#q-notes").value.trim();

    const tax = calcTaiwanTax(cc, powertrain);
    const dimsText =
      len && wid && hei
        ? `${len.toLocaleString()} × ${wid.toLocaleString()} × ${hei.toLocaleString()} mm${wb ? `（軸距 ${wb.toLocaleString()} mm）` : ""}`
        : "尺碼待補";
    const cargoDetail = cargoStd
      ? `標準 ${cargoStd.toLocaleString()} L${cargoMax ? ` ／ 後座傾倒 ${cargoMax.toLocaleString()} L` : ""}`
      : "—";
    const powerDetail =
      hp != null || torque != null
        ? `${hp != null ? `最大馬力 ${hp} ps` : ""}${hp != null && torque != null ? "；" : ""}${torque != null ? `最大扭力 ${torque} kg-m` : ""}`
        : "—";

    const idBase = `${brand}-${displayName}`
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36);
    const id = state.editingId || `custom-${idBase || "car"}-${Date.now().toString(36).slice(-4)}`;

    const carObj = {
      id,
      is_custom: true,
      brand,
      brand_full: `${brand}（${distributor}）`,
      display_name: displayName,
      model: `${brand} ${displayName}`,
      model_code: modelCode,
      recommended_by: localStorage.getItem(STORAGE_NICKNAME) || "自訂新增",
      category,
      body_style: `${category}`,
      distributor,
      origin,
      status,
      status_code: statusCode,
      price_wan: priceWan,
      price_short: priceWan != null ? `NT$${priceWan}萬` : "價格待補",
      price_detail: priceWan != null ? `建議售價 NT$${Math.round(priceWan * 10000).toLocaleString()}（本機自訂新增）` : "待補建議售價",
      powertrain_type: powertrain,
      engine_spec: engineSpec,
      displacement_cc: cc,
      horsepower_ps: hp,
      torque_kgm: torque,
      power_detail: powerDetail,
      zero_to_hundred_s: zero100,
      zero_to_hundred_text: zero100 != null ? `${zero100} 秒` : "—",
      transmission: trans,
      drivetrain,
      is_awd: isAwd,
      is_hybrid: isHybrid,
      fuel_economy_kml: mpg,
      fuel_economy_detail: mpg != null ? `平均 ${mpg} km/L` : "—",
      tax_annual_twd: tax.total,
      tax_detail: tax.detail,
      length_mm: len,
      width_mm: wid,
      height_mm: hei,
      wheelbase_mm: wb,
      dimensions_text: dimsText,
      weight_kg: weight,
      turning_radius_m: turn,
      fuel_tank_l: tank,
      cargo_std_l: cargoStd,
      cargo_max_l: cargoMax,
      cargo_detail: cargoDetail,
      chassis_brakes: chassis,
      tires_wheels: tires,
      cockpit_tech: cockpit,
      safety_adas: safety,
      airbags_count: airbags,
      has_hud: hasHud,
      has_360_cam: has360,
      silhouette: categoryToSilhouette(category),
      features: [],
      notes,
      user_pros: pros,
      user_cons: cons,
      official_url: officialUrl,
      ref_url: refUrl,
      sources: [
        ...(officialUrl ? [{ url: officialUrl, used_for: "台灣總代理官方車款連結" }] : []),
        ...(refUrl && refUrl !== officialUrl ? [{ url: refUrl, used_for: "台灣總代理官方規配表 PDF" }] : []),
      ],
      created_at: new Date().toISOString(),
    };

    const dimUri = buildDimSvgDataUri(carObj);
    carObj.images = {
      photo: photoUrl || state.attachedThumbDataUrl || dimUri,
      interior: intUrl || "",
      dim_svg: dimUri,
      official_photo_url: photoUrl || "",
      official_interior_url: intUrl || "",
    };

    return carObj;
  }

  function updateQuickLivePreviews() {
    const cc = numOrNull($("#q-cc").value);
    const pt = $("#q-powertrain").value;
    const tax = calcTaiwanTax(cc, pt);
    $("#q-tax-preview").textContent =
      cc != null || pt === "純電動" ? `試算稅金：${tax.detail}` : "填排氣量自動試算台灣年度牌燃稅";

    const len = numOrNull($("#q-len").value);
    const wid = numOrNull($("#q-wid").value);
    const hei = numOrNull($("#q-hei").value);
    const wb = numOrNull($("#q-wb").value);
    $("#q-dim-summary").textContent =
      len && wid && hei
        ? `${len.toLocaleString()} × ${wid.toLocaleString()} × ${hei.toLocaleString()} mm${wb ? `（軸距 ${wb.toLocaleString()}）` : ""}`
        : "預設比例示意（填入長×寬×高即依實車比例縮放）";

    const previewCar = {
      brand: $("#q-brand").value.trim() || "品牌",
      display_name: $("#q-name").value.trim() || "候選車款",
      model_code: $("#q-code").value.trim() || "2026年式・頂規",
      category: $("#q-category").value,
      horsepower_ps: numOrNull($("#q-hp").value),
      torque_kgm: numOrNull($("#q-torque").value),
      length_mm: len,
      width_mm: wid,
      height_mm: hei,
      wheelbase_mm: wb,
      weight_kg: numOrNull($("#q-weight").value),
      turning_radius_m: numOrNull($("#q-turn").value),
      cargo_std_l: numOrNull($("#q-cargo-std").value),
      cargo_max_l: numOrNull($("#q-cargo-max").value),
      tires_wheels: $("#q-tires").value.trim() || "—",
    };
    $("#q-dim-preview-img").src = buildDimSvgDataUri(previewCar);
  }

  function populateQuickForm(car) {
    state.editingId = car.id;
    $("#quick-form-heading").textContent = `編輯本機自訂車款：${car.brand} ${car.display_name}`;
    $("#edit-mode-badge").style.display = "inline-flex";
    $("#q-submit-btn").textContent = "💾 儲存修改並返回清單";

    $("#q-brand").value = car.brand || "";
    $("#q-name").value = car.display_name || "";
    $("#q-code").value = car.model_code || "";
    $("#q-category").value = car.category || "旅行車";
    $("#q-status").value = car.status_code === "discontinued" ? "discontinued" : "active";
    $("#q-price").value = car.price_wan ?? "";
    $("#q-distributor").value = car.distributor || "";
    $("#q-origin").value = car.origin || "";
    $("#q-powertrain").value = car.powertrain_type || "汽油渦輪";
    $("#q-cc").value = car.displacement_cc ?? "";
    $("#q-engine").value = car.engine_spec || "";
    $("#q-hp").value = car.horsepower_ps ?? "";
    $("#q-torque").value = car.torque_kgm ?? "";
    $("#q-zero100").value = car.zero_to_hundred_s ?? "";
    $("#q-trans").value = car.transmission === "—" ? "" : car.transmission || "";
    $("#q-drive").value = car.is_awd ? "四輪驅動 AWD" : /rwd|後輪/i.test(car.drivetrain || "") ? "後輪驅動 RWD" : "前輪驅動 FWD";
    $("#q-mpg").value = car.fuel_economy_kml ?? "";
    $("#q-len").value = car.length_mm ?? "";
    $("#q-wid").value = car.width_mm ?? "";
    $("#q-hei").value = car.height_mm ?? "";
    $("#q-wb").value = car.wheelbase_mm ?? "";
    $("#q-weight").value = car.weight_kg ?? "";
    $("#q-turn").value = car.turning_radius_m ?? "";
    $("#q-cargo-std").value = car.cargo_std_l ?? "";
    $("#q-cargo-max").value = car.cargo_max_l ?? "";
    $("#q-tank").value = car.fuel_tank_l ?? "";
    $("#q-airbags").value = car.airbags_count ?? "";
    $("#q-tires").value = car.tires_wheels === "—" ? "" : car.tires_wheels || "";
    $("#q-cam360").checked = !!car.has_360_cam;
    $("#q-hud").checked = !!car.has_hud;
    $("#q-chassis").value = car.chassis_brakes === "—" ? "" : car.chassis_brakes || "";
    $("#q-cockpit").value = car.cockpit_tech === "—" ? "" : car.cockpit_tech || "";
    $("#q-safety").value = car.safety_adas === "—" ? "" : car.safety_adas || "";
    const rawPhotoUrl = car.images?.official_photo_url || "";
    $("#q-photo-url").value = rawPhotoUrl.startsWith("data:") ? "" : rawPhotoUrl;
    setAttachedThumb(car.images?.photo?.startsWith("data:image/jpeg") ? car.images.photo : "");
    $("#q-int-url").value = car.images?.official_interior_url || "";
    $("#q-official-url").value = car.official_url || "";
    $("#q-ref-url").value = car.ref_url && car.ref_url !== car.official_url ? car.ref_url : "";
    $("#q-pros").value = car.user_pros || "";
    $("#q-cons").value = car.user_cons || "";
    $("#q-notes").value = car.notes || "";

    updateQuickLivePreviews();
  }

  function resetQuickForm() {
    state.editingId = null;
    state.parsedPdfTrims = [];
    state.activePdfDoc = null;
    $("#trim-picker-box").classList.remove("show");
    $("#pdf-page-viewer").classList.remove("show");
    $("#quick-car-form").reset();
    $("#q-autofill-url").value = "";
    setAttachedThumb("");
    clearAlert($("#q-autofill-alert"));
    clearAlert($("#quick-form-alert"));
    $("#quick-form-heading").textContent = "填寫候選車款規格（建議以台灣總代理最高階頂規為主）";
    $("#edit-mode-badge").style.display = "none";
    $("#q-submit-btn").innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg> 立即加入車輛候選清單`;
    updateQuickLivePreviews();
  }

  async function handlePdfFileUpload(file) {
    if (!file) return;
    const alertEl = $("#q-autofill-alert");
    showAlert(alertEl, "warn", `正在本機解析 PDF 規配表「${esc(file.name)}」中，請稍候...`);
    $("#trim-picker-box").classList.remove("show");
    $("#pdf-page-viewer").classList.remove("show");

    try {
      const buf = await file.arrayBuffer();
      const refUrl = $("#q-ref-url").value.trim() || "";
      const result = await parsePdfArrayBuffer(buf, file.name, refUrl);
      if (result.coverThumb && !$("#q-photo-url").value.trim()) {
        setAttachedThumb(result.coverThumb);
      }

      if (result.isScannedImageOnly) {
        if (result.ctx.brand) $("#q-brand").value = result.ctx.brand;
        if (result.ctx.distributor) $("#q-distributor").value = result.ctx.distributor;
        if (result.ctx.baseModel) $("#q-name").value = result.ctx.baseModel;
        if (result.ctx.category) $("#q-category").value = result.ctx.category;

        // Open interactive page viewer so the user can visually flip to the spec table page right here
        renderPdfPageViewer(result.pdfDoc, file.name);

        const preset = matchOfficialTrimPreset(`${file.name} ${result.ctx.baseModel} ${refUrl}`, result.ctx.brand);
        if (preset) {
          renderTrimPicker(preset.trims, preset.topIdx, preset.metaLabel, refUrl);
          showAlert(
            alertEl,
            "ok",
            `<strong>✓ 已辨識圖片版官方 PDF 並載入 ${preset.trims.length} 個台灣編成！</strong>此 PDF 為圖片匯出版（無文字層），已同步開啟下方 <strong>${result.pageCount} 頁 PDF 頁面檢視器</strong> 並帶入 <strong>${esc(preset.brand)}</strong> 台灣總代理編成（預設頂規「<strong>${esc(preset.trims[preset.topIdx].display_name)}</strong>」），你可點選切換編成並直接對照下方 PDF 頁面微調數值。`
          );
          return;
        }

        updateQuickLivePreviews();
        showAlert(
          alertEl,
          "warn",
          `<strong>此 PDF 為圖片掃描版（無可選取文字層）</strong>：已先擷取封面縮圖、帶入基本車系名稱（${esc(result.ctx.brand)} ${esc(result.ctx.baseModel)}），並開啟下方 <strong>${result.pageCount} 頁 PDF 檢視器</strong> 方便你直接翻到規格頁邊看邊填；也可切換至「模式二」送出由 AI 辨識完整 47 欄規配！`
        );
        return;
      }

      if (!result.trims.length) {
        if (result.ctx.brand) $("#q-brand").value = result.ctx.brand;
        if (result.ctx.distributor) $("#q-distributor").value = result.ctx.distributor;
        if (result.ctx.baseModel) $("#q-name").value = result.ctx.baseModel;
        if (result.ctx.category) $("#q-category").value = result.ctx.category;
        renderPdfPageViewer(result.pdfDoc, file.name);
        updateQuickLivePreviews();
        showAlert(
          alertEl,
          "warn",
          `已讀取 PDF（共 ${result.pageCount} 頁）並帶入車系名稱與封面圖，但未能自動辨識標準規格表格欄位；已開啟下方頁面檢視器方便你直接核對並補填數值。`
        );
        return;
      }

      renderTrimPicker(
        result.trims,
        result.topIdx,
        `來源：${file.name}（共 ${result.pageCount} 頁）`,
        refUrl
      );
      showAlert(
        alertEl,
        "ok",
        `<strong>✓ PDF 解析完成！</strong>共偵測到 <strong>${result.trims.length} 個車型編成</strong>，已自動選取最高階頂規「<strong>${esc(result.trims[result.topIdx].display_name)}</strong>」並帶入規格。你可在下方點選切換其他編成，確認數值無誤後按下加入清單！`
      );
    } catch (err) {
      showAlert(alertEl, "error", `PDF 解析失敗：${esc(err.message)}。請確認檔案為有效 PDF。`);
    }
  }

  async function handleQuickAutofill() {
    const raw = $("#q-autofill-url").value.trim();
    const alertEl = $("#q-autofill-alert");
    $("#trim-picker-box").classList.remove("show");
    $("#pdf-page-viewer").classList.remove("show");
    if (!raw) {
      showAlert(alertEl, "error", "請先貼上台灣總代理車款頁或官方規配表 PDF 網址。");
      return;
    }
    let u;
    try {
      u = cleanUrl(raw);
    } catch {
      showAlert(alertEl, "error", "網址格式不正確，請貼完整的 https:// 網址。");
      return;
    }

    const btn = $("#q-autofill-btn");
    btn.disabled = true;
    btn.textContent = "解析中...";
    clearAlert(alertEl);

    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const bm = detectBrandFromText(u.href, host);
    const pdfMode = isPdfUrl(u.href);

    if (pdfMode) {
      $("#q-ref-url").value = u.href;
      if (bm && !$("#q-official-url").value.trim()) $("#q-official-url").value = bm.url;
    } else {
      $("#q-official-url").value = u.href;
    }

    if (bm) {
      $("#q-brand").value = bm.brand;
      $("#q-distributor").value = bm.dist;
    }

    // Step A: If PDF URL, immediately parse clean filename & try direct browser fetch -> PDF.js first!
    if (pdfMode) {
      const fnInfo = parseModelFromPdfFilename(u.href, bm?.brand);
      if (fnInfo.name) $("#q-name").value = fnInfo.name;
      if (fnInfo.dateHint) $("#q-code").value = `${fnInfo.dateHint}・頂規`;
      const inf = inferCategoryAndDrive(`${fnInfo.name} ${u.href}`, bm?.brand);
      if (inf.category) $("#q-category").value = inf.category;
      if (inf.drive) $("#q-drive").value = inf.drive;
      if (inf.powertrain) $("#q-powertrain").value = inf.powertrain;
      updateQuickLivePreviews();

      // Try direct PDF.js fetch (works if remote server sends CORS headers)
      try {
        const c1 = new AbortController();
        const t1 = setTimeout(() => c1.abort(), 9000);
        const pdfRes = await fetch(u.href, { signal: c1.signal });
        clearTimeout(t1);
        if (pdfRes.ok) {
          const buf = await pdfRes.arrayBuffer();
          const parsed = await parsePdfArrayBuffer(buf, u.pathname.split("/").pop() || "spec.pdf", u.href);
          if (parsed.coverThumb && !$("#q-photo-url").value.trim()) setAttachedThumb(parsed.coverThumb);
          if (parsed.trims.length) {
            renderTrimPicker(parsed.trims, parsed.topIdx, `來源：官網 PDF（共 ${parsed.pageCount} 頁）`, u.href);
            showAlert(
              alertEl,
              "ok",
              `<strong>✓ 已直接讀取官網規配表 PDF！</strong>偵測到 <strong>${parsed.trims.length} 個車型編成</strong>，已自動套用最高階頂規「<strong>${esc(parsed.trims[parsed.topIdx].display_name)}</strong>」，可在下方點選切換其他車型。`
            );
            btn.disabled = false;
            btn.textContent = "抓取並解析";
            return;
          }
        }
      } catch (_) {
        // Expected CORS block on brands like bmw.com.tw -> fall through cleanly to Microlink cover + preset/upload guidance
      }

      // Fetch compressed cover preview via Microlink (never dumping raw base64 into URL input!)
      let gotCover = false;
      try {
        const c2 = new AbortController();
        const t2 = setTimeout(() => c2.abort(), 11000);
        const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(u.href)}`, { signal: c2.signal });
        clearTimeout(t2);
        if (res.ok) {
          const json = await res.json();
          const rawImg = json.data?.image?.url || "";
          if (rawImg.startsWith("data:image/")) {
            const compressed = await compressImageSourceToJpeg(rawImg, 720, 0.78);
            if (compressed) {
              setAttachedThumb(compressed);
              gotCover = true;
            }
          } else if (rawImg && /^https?:\/\//i.test(rawImg)) {
            $("#q-photo-url").value = rawImg.replace(/^http:\/\//i, "https://");
            gotCover = true;
          }
        }
      } catch (_) {}

      btn.disabled = false;
      btn.textContent = "抓取並解析";

      // Check verified multi-trim reference preset (e.g., BMW 3 Series Touring G21)
      const preset = matchOfficialTrimPreset(`${fnInfo.name} ${u.href}`, bm?.brand);
      if (preset) {
        renderTrimPicker(preset.trims, preset.topIdx, preset.metaLabel, u.href);
        showAlert(
          alertEl,
          "ok",
          `<strong>✓ 已精準辨識台灣總代理規配表：</strong>${esc(bm?.brand || preset.brand)} <strong>${esc(fnInfo.name)}</strong>${gotCover ? "（已自動擷取 PDF 封面縮圖）" : ""}。<br/>
           已載入台灣總代理 <strong>${preset.trims.length} 個正式車型編成</strong>（預設最高階頂規「<strong>${esc(preset.trims[preset.topIdx].display_name)}</strong>」），請直接點選下方編成切換；也可點 <a href="${esc(u.href)}" target="_blank" rel="noopener"><strong>下載最新 PDF ↗</strong></a> 拖曳到上方檢視原檔頁面核對。`
        );
        return;
      }

      updateQuickLivePreviews();
      showAlert(
        alertEl,
        "warn",
        `<strong>已辨識為官方規配表 PDF：</strong>${esc(bm?.brand || "")} <strong>${esc(fnInfo.name || "車款")}</strong>${gotCover ? "（已自動擷取 PDF 封面縮圖）" : ""}。<br/>
         因 ${esc(host)} 限制瀏覽器跨網域直接讀取 PDF 規格表，請點 <a href="${esc(u.href)}" target="_blank" rel="noopener"><strong>下載此 PDF ↗</strong></a> 後直接拖曳到上方「<strong>📄 拖曳或點選台灣總代理規配表 PDF</strong>」，即可自動列出該 PDF 內所有車型編成讓你精準挑選並填滿規格！`
      );
      return;
    }

    // Step B: Normal HTML car page -> Microlink with smart title parsing
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 11000);
      const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(u.href)}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        if (json.status === "success" && json.data?.title) {
          const title = String(json.data.title).trim();
          const isBadPage = /\b404\b|just a moment|attention required|access denied|403 forbidden|page not found/i.test(title);
          if (!isBadPage) {
            const parsedTitle = parseCleanModelFromTitle(title, bm?.brand, u.href);
            if (parsedTitle.name) $("#q-name").value = parsedTitle.name;
            const inf = inferCategoryAndDrive(`${title} ${u.href} ${json.data.description || ""}`, bm?.brand);
            if (inf.category) $("#q-category").value = inf.category;
            if (inf.drive) $("#q-drive").value = inf.drive;
            if (inf.powertrain) $("#q-powertrain").value = inf.powertrain;

            const rawImg = json.data.image?.url || "";
            if (rawImg.startsWith("data:image/")) {
              const comp = await compressImageSourceToJpeg(rawImg, 720, 0.78);
              if (comp) setAttachedThumb(comp);
            } else if (rawImg && /^https?:\/\//i.test(rawImg)) {
              $("#q-photo-url").value = rawImg.replace(/^http:\/\//i, "https://");
              setAttachedThumb("");
            }

            const preset = matchOfficialTrimPreset(`${title} ${parsedTitle.name} ${u.href}`, bm?.brand);
            if (preset) {
              renderTrimPicker(preset.trims, preset.topIdx, preset.metaLabel, "");
              showAlert(
                alertEl,
                "ok",
                `<strong>✓ 已精準辨識官方車系並載入 ${preset.trims.length} 個台灣編成：</strong>${esc(bm?.brand || preset.brand)} <strong>${esc(parsedTitle.name)}</strong>（預設頂規「<strong>${esc(preset.trims[preset.topIdx].display_name)}</strong>」），可在下方點選切換其他等級！`
              );
              return;
            }

            showAlert(
              alertEl,
              "ok",
              `<strong>✓ 已自動帶入官方資訊：</strong>${esc(bm?.brand || "")} <strong>${esc(parsedTitle.name)}</strong>（自動偵測類別：${esc($("#q-category").value)}）。因官網車款頁通常包含多等級編成，請確認車型名稱或上傳官網「規配表 PDF」自動抓出所有等級與規格！`
            );
            updateQuickLivePreviews();
            return;
          }
        }
      }
      // Fallback: parse from URL slug cleanly (passing full href so path fallback deduplicates properly)
      const slugInfo = parseModelFromPdfFilename(u.href, bm?.brand);
      if (slugInfo.name) $("#q-name").value = slugInfo.name;
      const inf = inferCategoryAndDrive(`${slugInfo.name} ${u.href}`, bm?.brand);
      if (inf.category) $("#q-category").value = inf.category;
      if (inf.drive) $("#q-drive").value = inf.drive;
      const preset = matchOfficialTrimPreset(`${slugInfo.name} ${u.href}`, bm?.brand);
      if (preset) {
        renderTrimPicker(preset.trims, preset.topIdx, preset.metaLabel, "");
        showAlert(
          alertEl,
          "ok",
          `<strong>✓ 已從網址辨識車系並載入 ${preset.trims.length} 個台灣編成：</strong>${esc(bm?.brand || preset.brand)} <strong>${esc(slugInfo.name)}</strong>（預設頂規「<strong>${esc(preset.trims[preset.topIdx].display_name)}</strong>」），可在下方點選切換！`
        );
        return;
      }
      showAlert(
        alertEl,
        "warn",
        `已從網址辨識${bm ? `品牌（${esc(bm.brand)}）` : ""}${slugInfo.name ? `與車系（${esc(slugInfo.name)}）` : ""}，但該網站啟用防爬蟲保護未能自動讀取內文。建議下載該車款的「官方規配表 PDF」拖曳至上方即可自動精準挑選車型與帶入規格！`
      );
    } catch (_) {
      showAlert(
        alertEl,
        "warn",
        `已帶入總代理網址${bm ? `與品牌（${esc(bm.brand)}）` : ""}，暫無法自動讀取預覽；你可直接上傳官網「規配表 PDF」自動解析，或手動填寫下方欄位。`
      );
    } finally {
      btn.disabled = false;
      btn.textContent = "抓取並解析";
      updateQuickLivePreviews();
    }
  }

  function renderCustomCarsList() {
    $("#custom-count").textContent = state.customCars.length;
    const wrap = $("#custom-cars-list");
    if (!state.customCars.length) {
      wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">目前尚未在本機新增任何自訂車款。使用上方表單或上傳官方規配表 PDF 新增後，會立刻出現在首頁最上方並可與官方車款並列比較。</p>`;
      return;
    }
    wrap.innerHTML = state.customCars
      .map((c) => {
        const thumb = c.images?.photo || c.images?.dim_svg || "";
        const priceTxt = c.price_wan != null ? `NT$${c.price_wan} 萬` : "價格待補";
        const powerTxt = c.horsepower_ps != null ? `${c.horsepower_ps} ps` : "馬力待補";
        return `
          <div class="custom-car-item">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
              ${thumb ? `<img class="custom-car-thumb" src="${esc(thumb)}" alt="${esc(c.display_name)}" />` : ""}
              <div style="min-width:0;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <span class="badge badge-custom">本機自訂</span>
                  <span style="font-weight:700;font-size:0.94rem;">${esc(c.brand)} ${esc(c.display_name)}</span>
                </div>
                <div class="mono" style="font-size:0.78rem;color:var(--ink-secondary);margin-top:3px;">
                  ${esc(priceTxt)} ｜ ${esc(powerTxt)} ｜ ${esc(c.category)} ｜ ${esc(c.dimensions_text)}
                </div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" data-edit-custom="${esc(c.id)}">編輯</button>
              ${c.official_url || c.ref_url ? `<button type="button" class="btn btn-sm" data-promote-custom="${esc(c.id)}">轉送正式收錄</button>` : ""}
              <button type="button" class="btn btn-sm btn-danger-ghost" data-del-custom="${esc(c.id)}">刪除</button>
            </div>
          </div>`;
      })
      .join("");
  }

  function handleQuickSubmit(e) {
    e.preventDefault();
    const alertEl = $("#quick-form-alert");
    clearAlert(alertEl);

    const brand = $("#q-brand").value.trim();
    const name = $("#q-name").value.trim();
    if (!brand || !name) {
      showAlert(alertEl, "error", "請至少填寫<strong>品牌</strong>與<strong>車款名稱（頂規編成）</strong>。");
      (!brand ? $("#q-brand") : $("#q-name")).focus();
      return;
    }

    const carObj = collectQuickFormData();
    const existingIdx = state.customCars.findIndex((c) => c.id === carObj.id);
    if (existingIdx >= 0) {
      state.customCars[existingIdx] = carObj;
    } else {
      state.customCars.unshift(carObj);
    }
    saveCustomCars();

    let goCompare = false;
    if ($("#q-join-compare").checked) {
      try {
        let comp = JSON.parse(localStorage.getItem(STORAGE_COMPARE) || "[]");
        if (!Array.isArray(comp)) comp = [];
        if (!comp.includes(carObj.id)) {
          if (comp.length >= 4) comp.pop();
          comp.unshift(carObj.id);
          if (comp.length === 1 && state.builtinCars[0]) {
            comp.push(state.builtinCars[0].id);
          }
          localStorage.setItem(STORAGE_COMPARE, JSON.stringify(comp));
        }
        goCompare = true;
      } catch (_) {}
    }

    const target = `index.html?added=${encodeURIComponent(carObj.id)}${goCompare ? "&joined=1" : ""}`;
    window.location.href = target;
  }

  // ---------- MODE 2: Official Taiwan Distributor Verification ----------
  function normalizeForCompare(urlStr) {
    try {
      const u = new URL(urlStr);
      return (u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "")).toLowerCase();
    } catch {
      return String(urlStr || "").trim().toLowerCase();
    }
  }

  function cleanUrl(raw) {
    const u = new URL(raw.trim());
    if (!["http:", "https:"].includes(u.protocol)) {
      throw new Error("網址必須以 https:// 或 http:// 開頭。");
    }
    const tracking = ["srsltid", "fbclid", "gclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "spm"];
    tracking.forEach((k) => u.searchParams.delete(k));
    if (u.protocol === "http:") u.protocol = "https:";
    return u;
  }

  function validateOfficialUrl(raw) {
    if (!raw || !raw.trim()) {
      return { ok: false, error: "請先貼上台灣總代理官網的車款介紹頁或官方規配表 PDF 網址。" };
    }
    let u;
    try {
      u = cleanUrl(raw);
    } catch {
      return { ok: false, error: "網址格式不正確，請複製瀏覽器網址列的完整 https:// 網址。" };
    }

    const host = u.hostname.toLowerCase().replace(/^www\./, "");

    for (const b of BLOCKED_DOMAINS) {
      if (host === b.match || host.endsWith("." + b.match)) {
        return { ok: false, error: `<strong>無法接受此網域（${esc(host)}）</strong>：${esc(b.reason)}` };
      }
    }

    const pathClean = u.pathname.replace(/\/+$/, "").toLowerCase();
    const barePaths = ["", "/tw", "/zh", "/zh-tw", "/tw/zh", "/tw/zh/home", "/index.html", "/home", "/models", "/zh/models.html", "/vehicles", "/auto", "/cars"];
    if (barePaths.includes(pathClean) && !u.search) {
      return {
        ok: false,
        error: `<strong>這是品牌首頁或全車系總覽頁（${esc(u.href)}）</strong>，無法判定你要新增哪一台車。請點進該車款的「單一車型介紹頁」或「官方規配表 PDF」後再複製網址。`,
      };
    }

    const brandMatch = OFFICIAL_BRANDS.find((b) => host === b.domain || host.endsWith("." + b.domain));

    return {
      ok: true,
      urlObj: u,
      cleanUrl: u.href,
      host,
      brandMatch,
      isPdf: isPdfUrl(u.href),
    };
  }

  function findDuplicate(urlStr, pageTitle) {
    const norm = normalizeForCompare(urlStr);
    const titleLow = (pageTitle || "").toLowerCase();
    for (const c of allCars()) {
      if (c.official_url && normalizeForCompare(c.official_url) === norm) return c;
      if (c.ref_url && normalizeForCompare(c.ref_url) === norm) return c;
      const nameKey = (c.display_name || "").split("（")[0].trim().toLowerCase();
      if (nameKey.length >= 6 && titleLow && titleLow.includes(nameKey)) return c;
    }
    return null;
  }

  function setLocked(stepId, locked) {
    $(`#${stepId}`).classList.toggle("is-locked", locked);
  }

  function resetAfterStep1() {
    state.verified = null;
    $("#confirm-official-cb").checked = false;
    $("#confirm-official-cb").disabled = true;
    $("#confirm-label").classList.remove("checked");
    $("#submit-github-btn").disabled = true;
    $("#copy-request-btn").disabled = true;
    setLocked("step-2", true);
    setLocked("step-3", true);
    clearAlert($("#dup-alert"));
    clearAlert($("#submit-feedback"));
    if ($("#mode2-trim-chips")) $("#mode2-trim-chips").innerHTML = "";
  }

  async function handleVerify() {
    resetAfterStep1();
    const raw = $("#official-url-input").value;
    const check = validateOfficialUrl(raw);
    const alertEl = $("#url-alert");

    if (!check.ok) {
      showAlert(alertEl, "error", check.error);
      return;
    }

    $("#official-url-input").value = check.cleanUrl;
    clearAlert(alertEl);

    const btn = $("#verify-url-btn");
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "讀取官方頁面中...";

    let meta = { title: "", description: "", image: "", canonicalUrl: check.cleanUrl, previewOk: false };
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(check.cleanUrl)}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        if (json.status === "success" && json.data?.title) {
          const title = String(json.data.title).trim();
          const isBadPage = /\b404\b|just a moment|attention required|access denied|403 forbidden|page not found/i.test(title);
          if (!isBadPage) {
            const rawImg = json.data.image?.url || json.data.logo?.url || "";
            let safeImg = "";
            if (rawImg.startsWith("data:image/")) {
              safeImg = await compressImageSourceToJpeg(rawImg, 480, 0.78);
            } else if (/^https?:\/\//i.test(rawImg)) {
              safeImg = rawImg.replace(/^http:\/\//i, "https://");
            }
            const rawCanon = json.data.url || check.cleanUrl;
            const safeCanon = rawCanon.startsWith("http://") ? check.cleanUrl : rawCanon;
            const cleanParsed = parseCleanModelFromTitle(title, check.brandMatch?.brand, check.cleanUrl);
            const displayTitle = check.isPdf && cleanParsed.name
              ? `${check.brandMatch?.brand || ""} ${cleanParsed.name}（官方規格配備表 PDF）`.trim()
              : cleanParsed.name || title;
            meta = {
              title: displayTitle,
              description: json.data.description || (check.isPdf ? "台灣總代理官方 PDF 規格配備表" : ""),
              image: safeImg,
              canonicalUrl: safeCanon,
              previewOk: true,
            };
          }
        }
      }
    } catch (_) {
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }

    // Even if Microlink couldn't fetch HTML, extract clean model name from PDF filename
    if (!meta.previewOk && check.isPdf) {
      const fnInfo = parseModelFromPdfFilename(check.cleanUrl, check.brandMatch?.brand);
      if (fnInfo.name) {
        meta.title = `${check.brandMatch?.brand || ""} ${fnInfo.name}（官方規格配備表 PDF）`.trim();
        meta.previewOk = true;
      }
    }

    const dup = findDuplicate(meta.canonicalUrl, meta.title);
    state.verified = {
      cleanUrl: check.cleanUrl,
      canonicalUrl: meta.canonicalUrl,
      host: check.host,
      brandMatch: check.brandMatch,
      isPdf: check.isPdf,
      title: meta.title,
      description: meta.description,
      image: meta.image,
      previewOk: meta.previewOk,
      duplicateCar: dup,
    };

    renderPreview();
  }

  function renderPreview() {
    const v = state.verified;
    if (!v) return;

    setLocked("step-2", false);

    const domainBadge = v.brandMatch
      ? `<span class="badge badge-active">✓ 已辨識台灣總代理${v.isPdf ? "規配表 PDF" : "官網"}：${esc(v.brandMatch.name)}</span>`
      : `<span class="badge badge-warn">⚠️ 未在常用總代理清單中，請確認「${esc(v.host)}」為台灣總代理或官方經銷商網站</span>`;

    const thumbHtml = v.image
      ? `<img class="official-preview-thumb" src="${esc(v.image)}" alt="官網頁面縮圖" onerror="this.outerHTML='<div class=&quot;official-preview-placeholder&quot;>無法自動載入縮圖<br/>請點右側連結確認官網頁面</div>'" />`
      : `<div class="official-preview-placeholder">無法自動載入縮圖<br/>請點右側連結確認官網頁面</div>`;

    const titleHtml = v.previewOk
      ? `<div style="font-size:1.05rem;font-weight:700;color:var(--ink);margin-top:6px;">${esc(v.title)}</div>`
      : `<div style="font-size:0.92rem;font-weight:600;color:var(--amber);margin-top:6px;">官網開啟防爬蟲保護，無法自動抓取標題</div>
         <div style="font-size:0.82rem;color:var(--ink-secondary);margin-top:4px;">請點下方連結親自開一次確認這是正確的單一車款頁；正式收錄時會直接依此總代理網址查證最高階頂規。</div>`;

    $("#preview-wrap").innerHTML = `
      <div class="official-preview-card">
        ${thumbHtml}
        <div style="min-width:0;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${domainBadge}
            <span class="badge badge-neutral mono">${esc(v.host)}</span>
          </div>
          ${titleHtml}
          ${v.description ? `<p style="margin:6px 0 0;font-size:0.82rem;color:var(--ink-secondary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${esc(v.description)}</p>` : ""}
          <div style="margin-top:10px;font-size:0.8rem;word-break:break-all;">
            <strong>判定依據網址：</strong>
            <a href="${esc(v.canonicalUrl)}" target="_blank" rel="noopener">${esc(v.canonicalUrl)} ↗</a>
          </div>
        </div>
      </div>`;

    if (v.duplicateCar) {
      showAlert(
        $("#dup-alert"),
        "warn",
        `<strong>這台車已經在清單中囉！</strong> 對應項目：<strong>${esc(v.duplicateCar.brand)} — ${esc(v.duplicateCar.display_name)}</strong>。
         你可以直接回 <a href="index.html">首頁清單</a> 查看規格；若要更新新年式或追加其他車型，仍可勾選下方確認並於備註說明。`
      );
    } else {
      clearAlert($("#dup-alert"));
    }

    $("#confirm-official-cb").disabled = false;

    const chipsWrap = $("#mode2-trim-chips");
    if (chipsWrap) {
      const preset = matchOfficialTrimPreset(`${v.title} ${v.canonicalUrl}`, v.brandMatch?.brand);
      if (preset) {
        chipsWrap.innerHTML = preset.trims
          .map((t, idx) => {
            const label = `${t.display_name}${t.price_wan ? ` / NT$${t.price_wan}萬` : ""}`;
            return `
              <button type="button" class="trim-pill ${idx === preset.topIdx ? "active" : ""}" style="padding:3px 10px;font-size:0.76rem;" data-m2-trim="${esc(label)}">
                <span>${esc(t.trimName)}</span>
                ${t.price_wan ? `<span class="mono" style="font-size:0.7rem;opacity:0.85;">(${t.price_wan}萬)</span>` : ""}
                ${idx === preset.topIdx ? `<span class="trim-top-tag">頂規</span>` : ""}
              </button>`;
          })
          .join("");
        if (!$("#tw-trim-input").value.trim()) {
          const top = preset.trims[preset.topIdx];
          $("#tw-trim-input").value = `${top.display_name}${top.price_wan ? ` / NT$${top.price_wan}萬` : ""}`;
        }
      } else {
        chipsWrap.innerHTML = "";
      }
    }
  }

  function requireNickname() {
    const nick = $("#submitter-input").value.trim();
    if (!nick) {
      showAlert($("#submit-feedback"), "error", "請先填寫<strong>推薦人暱稱（必填）</strong>，再送出申請。");
      $("#submitter-input").focus();
      return null;
    }
    try {
      localStorage.setItem(STORAGE_NICKNAME, nick);
    } catch (_) {}
    return nick;
  }

  function buildRequestPayload() {
    const v = state.verified;
    const submitter = $("#submitter-input").value.trim();
    const twTrim = $("#tw-trim-input").value.trim() || "未指定（依規則採該車系台灣最高階頂規）";
    const pros = $("#pros-input").value.trim() || "未填寫";
    const cons = $("#cons-input").value.trim() || "未填寫";
    const detectedTitle = v.previewOk ? v.title : `（防爬蟲保護，待人工開啟確認：${v.host}）`;
    const brandName = v.brandMatch ? v.brandMatch.name : v.host;

    const issueTitle = `[新增車款] ${v.previewOk ? v.title.slice(0, 72) : v.canonicalUrl.slice(0, 72)}`;
    const body = [
      "### 台灣總代理官網判定依據（唯一基準，一律採最高階頂規）",
      `- **台灣總代理車款頁網址**：${v.canonicalUrl}`,
      `- **官方頁面標題**：${detectedTitle}`,
      `- **辨識總代理／網域**：${brandName}（\`${v.host}\`）`,
      `- **提交者確認**：已核對台灣總代理官網頁面，確認車款無誤並採最高階頂規`,
      "",
      "### 使用者補充備註",
      `- **推薦人**：${submitter}`,
      `- **指定頂規編成 / 參考售價**：${twTrim}`,
      `- **優點／想比較原因**：`,
      pros,
      `- **擔心缺點／想確認事項**：`,
      cons,
      "",
      "<!-- CAR_REQUEST_JSON",
      JSON.stringify(
        {
          official_url: v.canonicalUrl,
          official_title: v.title || null,
          host: v.host,
          brand_hint: brandName,
          submitter,
          tw_trim_note: twTrim,
          pros,
          cons,
          submitted_at: new Date().toISOString(),
        },
        null,
        2
      ),
      "-->",
    ].join("\n");

    const plainText = [
      "【新增車款申請（已通過台灣總代理官網驗證）】",
      `• 台灣總代理車款頁：${v.canonicalUrl}`,
      `• 官方頁面標題：${detectedTitle}`,
      `• 推薦人：${submitter}`,
      `• 頂規備註：${twTrim}`,
      pros !== "未填寫" ? `• 優點／原因：${pros}` : null,
      cons !== "未填寫" ? `• 缺點／疑問：${cons}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    return { issueTitle, body, plainText };
  }

  async function loadPendingRequests() {
    const wrap = $("#pending-requests");
    wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">讀取待收錄清單中...</p>`;
    try {
      const res = await fetch(
        `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/issues?labels=${ISSUE_LABEL}&state=all&per_page=15`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const issues = await res.json();
      if (!Array.isArray(issues) || issues.length === 0) {
        wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">目前尚無待收錄的新增申請，歡迎貼上台灣總代理車款頁提交第一筆！</p>`;
        return;
      }
      wrap.innerHTML = issues
        .map((it) => {
          const isOpen = it.state === "open";
          const urlMatch = (it.body || "").match(/車款頁網址[：:\s*]+(https?:\/\/[^\s)]+)/);
          const offUrl = urlMatch ? urlMatch[1] : "";
          const dateStr = (it.created_at || "").slice(0, 10);
          return `
            <div class="request-item">
              <div style="min-width:0;flex:1;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                  <span class="badge ${isOpen ? "badge-warn" : "badge-active"}">${isOpen ? "⏳ 待查證收錄" : "✓ 已收錄上線"}</span>
                  <span style="font-size:0.76rem;color:var(--ink-muted);">#${it.number} · ${esc(dateStr)}</span>
                </div>
                <div style="font-weight:700;font-size:0.92rem;">${esc(it.title.replace(/^\[新增車款\]\s*/, ""))}</div>
                ${offUrl ? `<div style="font-size:0.8rem;margin-top:3px;word-break:break-all;"><a href="${esc(offUrl)}" target="_blank" rel="noopener">${esc(offUrl)} ↗</a></div>` : ""}
              </div>
              <a class="btn btn-sm" href="${esc(it.html_url)}" target="_blank" rel="noopener">查看進度 ↗</a>
            </div>`;
        })
        .join("");
    } catch (e) {
      wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">暫時無法讀取待收錄清單（${esc(e.message)}）。</p>`;
    }
  }

  // ---------- Init & Events ----------
  function init() {
    if (window.CAR_DATA && Array.isArray(window.CAR_DATA.cars)) {
      state.builtinCars = window.CAR_DATA.cars;
    }
    loadCustomCars();

    const uniqueBrands = Array.from(new Set(OFFICIAL_BRANDS.map((b) => b.brand)));
    $("#tw-brand-datalist").innerHTML = uniqueBrands.map((b) => `<option value="${esc(b)}"></option>`).join("");
    $("#brand-directory").innerHTML = OFFICIAL_BRANDS.filter((b) => !b.name.includes("舊官網"))
      .map((b) => `<a class="brand-chip" href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.name)} ↗</a>`)
      .join("");

    const savedNick = localStorage.getItem(STORAGE_NICKNAME) || "";
    if (savedNick) $("#submitter-input").value = savedNick;

    $$(".mode-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchMode(btn.dataset.mode));
    });

    // Mode 1: URL autofill
    $("#q-autofill-btn").addEventListener("click", handleQuickAutofill);
    $("#q-autofill-url").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleQuickAutofill();
      }
    });

    // Mode 1: PDF drag & drop / file picker
    const dz = $("#pdf-dropzone");
    const pdfInput = $("#q-pdf-file-input");
    pdfInput.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (f) handlePdfFileUpload(f);
      e.target.value = "";
    });
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("is-dragover");
    });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("is-dragover");
      const f = e.dataTransfer?.files?.[0];
      if (f) handlePdfFileUpload(f);
    });

    // Mode 1: Multi-trim picker click
    $("#trim-pill-row").addEventListener("click", (e) => {
      const pill = e.target.closest("[data-select-trim]");
      if (!pill) return;
      const idx = parseInt(pill.dataset.selectTrim, 10);
      const trim = state.parsedPdfTrims[idx];
      if (!trim) return;
      state.activeTrimIdx = idx;
      $$("#trim-pill-row .trim-pill").forEach((p, i) => p.classList.toggle("active", i === idx));
      applyParsedTrimToForm(trim, $("#q-ref-url").value.trim());
    });

    // Mode 1: Interactive PDF page viewer controls
    $("#pdf-page-strip").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-pdf-page]");
      if (!btn || !state.activePdfDoc) return;
      const pNum = parseInt(btn.dataset.pdfPage, 10);
      $$("#pdf-page-strip .pdf-page-thumb").forEach((b) =>
        b.classList.toggle("active", parseInt(b.dataset.pdfPage, 10) === pNum)
      );
      try {
        $("#pdf-page-zoom-img").src = await renderPdfPageToDataUrl(state.activePdfDoc, pNum, 1080);
      } catch (_) {}
    });
    $("#pdf-viewer-close").addEventListener("click", () => {
      $("#pdf-page-viewer").classList.remove("show");
    });

    // Mode 2: Quick trim chip click
    $("#mode2-trim-chips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-m2-trim]");
      if (!chip) return;
      $("#tw-trim-input").value = chip.dataset.m2Trim;
      $$("#mode2-trim-chips .trim-pill").forEach((c) => c.classList.toggle("active", c === chip));
    });

    $("#clear-attached-thumb-btn").addEventListener("click", () => setAttachedThumb(""));

    $("#q-brand").addEventListener("change", () => {
      const b = $("#q-brand").value.trim().toLowerCase();
      const match = OFFICIAL_BRANDS.find((x) => x.brand.toLowerCase() === b);
      if (match && !$("#q-distributor").value.trim()) {
        $("#q-distributor").value = match.dist;
      }
      updateQuickLivePreviews();
    });

    [
      "#q-brand", "#q-name", "#q-code", "#q-category", "#q-powertrain", "#q-cc",
      "#q-hp", "#q-torque", "#q-len", "#q-wid", "#q-hei", "#q-wb",
      "#q-weight", "#q-turn", "#q-cargo-std", "#q-cargo-max", "#q-tires",
    ].forEach((sel) => {
      $(sel).addEventListener("input", updateQuickLivePreviews);
      $(sel).addEventListener("change", updateQuickLivePreviews);
    });

    $("#quick-car-form").addEventListener("submit", handleQuickSubmit);
    $("#q-reset-btn").addEventListener("click", resetQuickForm);

    $("#custom-cars-list").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-custom]");
      if (editBtn) {
        const car = state.customCars.find((c) => c.id === editBtn.dataset.editCustom);
        if (car) {
          populateQuickForm(car);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }
      const delBtn = e.target.closest("[data-del-custom]");
      if (delBtn) {
        const id = delBtn.dataset.delCustom;
        const car = state.customCars.find((c) => c.id === id);
        if (!car || !confirm(`確定要刪除本機自訂車款「${car.brand} ${car.display_name}」嗎？`)) return;
        state.customCars = state.customCars.filter((c) => c.id !== id);
        saveCustomCars();
        try {
          const comp = JSON.parse(localStorage.getItem(STORAGE_COMPARE) || "[]");
          if (Array.isArray(comp)) {
            localStorage.setItem(STORAGE_COMPARE, JSON.stringify(comp.filter((x) => x !== id)));
          }
        } catch (_) {}
        if (state.editingId === id) resetQuickForm();
        renderCustomCarsList();
        return;
      }
      const promBtn = e.target.closest("[data-promote-custom]");
      if (promBtn) {
        const car = state.customCars.find((c) => c.id === promBtn.dataset.promoteCustom);
        const targetUrl = car?.ref_url || car?.official_url;
        if (car && targetUrl) {
          switchMode("official");
          $("#official-url-input").value = targetUrl;
          $("#tw-trim-input").value = `${car.display_name}${car.price_wan ? ` / NT$${car.price_wan}萬` : ""}`;
          $("#pros-input").value = car.user_pros || "";
          $("#cons-input").value = car.user_cons || "";
          handleVerify();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    });

    $("#export-custom-btn").addEventListener("click", () => {
      if (!state.customCars.length) {
        alert("目前沒有本機自訂車款可匯出。");
        return;
      }
      const blob = new Blob([JSON.stringify(state.customCars, null, 2)], { type: "application/json;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "car-compare-custom-cars.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });

    $("#import-custom-input").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "[]"));
          const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.cars) ? parsed.cars : [];
          const valid = arr.filter((c) => c && c.brand && c.display_name);
          if (!valid.length) throw new Error("檔案中找不到有效的車款資料。");
          valid.forEach((c) => {
            c.is_custom = true;
            if (!c.id) c.id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
            if (!c.images?.dim_svg) {
              c.images = c.images || {};
              c.images.dim_svg = buildDimSvgDataUri(c);
            }
            if (!c.images.photo) c.images.photo = c.images.dim_svg;
            const idx = state.customCars.findIndex((x) => x.id === c.id);
            if (idx >= 0) state.customCars[idx] = c;
            else state.customCars.unshift(c);
          });
          saveCustomCars();
          renderCustomCarsList();
          showAlert($("#quick-form-alert"), "ok", `✓ 已成功匯入 ${valid.length} 台自訂車款！回到首頁即可檢視與比較。`);
        } catch (err) {
          showAlert($("#quick-form-alert"), "error", `匯入失敗：${esc(err.message)}`);
        }
      };
      reader.readAsText(file, "utf-8");
      e.target.value = "";
    });

    // Mode 2 events
    $("#verify-url-btn").addEventListener("click", handleVerify);
    $("#official-url-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleVerify();
      }
    });
    $("#official-url-input").addEventListener("input", () => {
      if (state.verified && $("#official-url-input").value.trim() !== state.verified.cleanUrl) {
        resetAfterStep1();
      }
    });

    $("#confirm-official-cb").addEventListener("change", (e) => {
      const checked = e.target.checked && !!state.verified;
      $("#confirm-label").classList.toggle("checked", checked);
      setLocked("step-3", !checked);
      $("#submit-github-btn").disabled = !checked;
      $("#copy-request-btn").disabled = !checked;
    });

    $("#submit-github-btn").addEventListener("click", () => {
      if (!state.verified || !$("#confirm-official-cb").checked) return;
      if (!requireNickname()) return;
      const { issueTitle, body } = buildRequestPayload();
      const params = new URLSearchParams({
        labels: ISSUE_LABEL,
        title: issueTitle,
        body,
      });
      const url = `https://github.com/${REPO_OWNER}/${REPO_NAME}/issues/new?${params.toString()}`;
      window.open(url, "_blank", "noopener");
      showAlert(
        $("#submit-feedback"),
        "ok",
        `已為你開啟預填好的新增申請表單，請在開啟的新分頁按下綠色 <strong>Create / Submit new issue</strong> 即可送出！送出後按下方「重新整理」即可看到排隊進度。`
      );
    });

    $("#copy-request-btn").addEventListener("click", () => {
      if (!state.verified || !$("#confirm-official-cb").checked) return;
      if (!requireNickname()) return;
      const { plainText } = buildRequestPayload();
      navigator.clipboard.writeText(plainText).then(() => {
        showAlert(
          $("#submit-feedback"),
          "ok",
          `<strong>✓ 已複製「台灣總代理驗證申請卡」到剪貼簿！</strong> 直接貼給版主或 Antigravity 即可自動查證頂規並同步寫入 Google Sheet 與網頁。`
        );
      });
    });

    $("#refresh-requests-btn").addEventListener("click", loadPendingRequests);

    const qp = new URLSearchParams(location.search);
    if (qp.get("mode") === "official") {
      switchMode("official");
    }
    const editId = qp.get("edit");
    if (editId) {
      const target = state.customCars.find((c) => c.id === editId);
      if (target) populateQuickForm(target);
    }

    updateQuickLivePreviews();
    renderCustomCarsList();
    loadPendingRequests();
  }

  init();
})();
