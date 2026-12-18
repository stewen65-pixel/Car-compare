(() => {
  "use strict";

  const REPO_OWNER = "stewen65-pixel";
  const REPO_NAME = "Car-compare";
  const ISSUE_LABEL = "car-request";
  const STORAGE_CUSTOM_CARS = "car_compare_custom_cars_v1";
  const STORAGE_COMPARE = "car_compare_selected_v1";
  const STORAGE_NICKNAME = "car_user_nickname_v1";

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

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const state = {
    builtinCars: [],
    customCars: [],
    editingId: null,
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
    const n = Number(val);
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

  function categoryToSilhouette(cat) {
    if (cat === "運動休旅") return "suv";
    if (cat === "性能鋼砲") return "hatch";
    if (cat === "雙門跑車") return "coupe";
    if (cat === "房車") return "sedan";
    return "wagon";
  }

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
    } catch (_) {}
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
    const matchedBrand = OFFICIAL_BRANDS.find(
      (b) => b.brand.toLowerCase() === brand.toLowerCase()
    );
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
      body_style: `${category}（5門5座）`,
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
      sources: officialUrl ? [{ url: officialUrl, used_for: "使用者提供之台灣總代理官網連結" }] : [],
      created_at: new Date().toISOString(),
    };

    const dimUri = buildDimSvgDataUri(carObj);
    carObj.images = {
      photo: photoUrl || dimUri,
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
    $("#q-photo-url").value = car.images?.official_photo_url || "";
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
    $("#quick-car-form").reset();
    $("#q-autofill-url").value = "";
    clearAlert($("#q-autofill-alert"));
    clearAlert($("#quick-form-alert"));
    $("#quick-form-heading").textContent = "填寫候選車款規格（建議以台灣總代理最高階頂規為主）";
    $("#edit-mode-badge").style.display = "none";
    $("#q-submit-btn").innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg> 立即加入車輛候選清單`;
    updateQuickLivePreviews();
  }

  async function handleQuickAutofill() {
    const raw = $("#q-autofill-url").value.trim();
    const alertEl = $("#q-autofill-alert");
    if (!raw) {
      showAlert(alertEl, "error", "請先貼上台灣總代理車款頁網址。");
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
    btn.textContent = "抓取中...";
    clearAlert(alertEl);

    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const bm = OFFICIAL_BRANDS.find((b) => host === b.domain || host.endsWith("." + b.domain));
    $("#q-official-url").value = u.href;
    if (bm) {
      if (!$("#q-brand").value.trim()) $("#q-brand").value = bm.brand;
      if (!$("#q-distributor").value.trim()) $("#q-distributor").value = bm.dist;
    }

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
          const isBotWall = /just a moment|attention required|access denied|403 forbidden|404 not found/i.test(title);
          if (!isBotWall) {
            if (!$("#q-name").value.trim()) {
              $("#q-name").value = title.split(/[|\-｜]/)[0].trim().slice(0, 70);
            }
            const img = json.data.image?.url || "";
            if (img && !$("#q-photo-url").value.trim()) {
              $("#q-photo-url").value = img;
            }
            showAlert(
              alertEl,
              "ok",
              `<strong>✓ 已自動帶入官方資訊：</strong>${esc(title)}${img ? "（含外觀縮圖）" : ""}。請核對並補填售價、動力與尺碼即可加入比較！`
            );
            updateQuickLivePreviews();
            return;
          }
        }
      }
      showAlert(
        alertEl,
        "warn",
        `已帶入總代理網址${bm ? `與品牌（${esc(bm.brand)}）` : ""}，但該網站啟用防爬蟲保護未能自動抓取標題／縮圖，請手動填寫下方欄位即可。`
      );
    } catch (_) {
      showAlert(
        alertEl,
        "warn",
        `已帶入總代理網址${bm ? `與品牌（${esc(bm.brand)}）` : ""}，暫無法自動讀取預覽，請手動填寫下方欄位即可。`
      );
    } finally {
      btn.disabled = false;
      btn.textContent = "抓取標題與縮圖";
      updateQuickLivePreviews();
    }
  }

  function renderCustomCarsList() {
    $("#custom-count").textContent = state.customCars.length;
    const wrap = $("#custom-cars-list");
    if (!state.customCars.length) {
      wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">目前尚未在本機新增任何自訂車款。使用上方表單新增後，會立刻出現在首頁最上方並可與官方 8 款車並列比較。</p>`;
      return;
    }
    wrap.innerHTML = state.customCars
      .map((c) => {
        const thumb = c.images?.official_photo_url || c.images?.dim_svg || "";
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
              ${c.official_url ? `<button type="button" class="btn btn-sm" data-promote-custom="${esc(c.id)}">轉送正式收錄</button>` : ""}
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
          // If only 1 car in compare, pair with the first builtin car so Compare View works right away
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
      return { ok: false, error: "請先貼上台灣總代理官網的車款介紹頁網址。" };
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
        error: `<strong>這是品牌首頁或全車系總覽頁（${esc(u.href)}）</strong>，無法判定你要新增哪一台車。請點進該車款的「單一車型介紹頁」後再複製網址。`,
      };
    }

    const brandMatch = OFFICIAL_BRANDS.find((b) => host === b.domain || host.endsWith("." + b.domain));

    return {
      ok: true,
      urlObj: u,
      cleanUrl: u.href,
      host,
      brandMatch,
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
            const safeImg = rawImg.startsWith("http://") ? rawImg.replace(/^http:\/\//i, "https://") : rawImg;
            const rawCanon = json.data.url || check.cleanUrl;
            const safeCanon = rawCanon.startsWith("http://") ? check.cleanUrl : rawCanon;
            meta = {
              title,
              description: json.data.description || "",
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

    const dup = findDuplicate(meta.canonicalUrl, meta.title);
    state.verified = {
      cleanUrl: check.cleanUrl,
      canonicalUrl: meta.canonicalUrl,
      host: check.host,
      brandMatch: check.brandMatch,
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
      ? `<span class="badge badge-active">✓ 已辨識台灣總代理官網：${esc(v.brandMatch.name)}</span>`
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

    // Populate brand datalist & official directory
    const uniqueBrands = Array.from(new Set(OFFICIAL_BRANDS.map((b) => b.brand)));
    $("#tw-brand-datalist").innerHTML = uniqueBrands.map((b) => `<option value="${esc(b)}"></option>`).join("");
    $("#brand-directory").innerHTML = OFFICIAL_BRANDS.filter((b) => !b.name.includes("舊官網"))
      .map((b) => `<a class="brand-chip" href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.name)} ↗</a>`)
      .join("");

    // Pre-fill saved nickname
    const savedNick = localStorage.getItem(STORAGE_NICKNAME) || "";
    if (savedNick) $("#submitter-input").value = savedNick;

    // Mode tabs
    $$(".mode-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchMode(btn.dataset.mode));
    });

    // Mode 1 events
    $("#q-autofill-btn").addEventListener("click", handleQuickAutofill);
    $("#q-autofill-url").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleQuickAutofill();
      }
    });

    // Auto-fill distributor when typing known brand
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
        // Clean compareIds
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
        if (car && car.official_url) {
          switchMode("official");
          $("#official-url-input").value = car.official_url;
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

    // Handle URL query params (?mode=official or ?edit=<id>)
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
