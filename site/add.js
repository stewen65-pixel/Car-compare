(() => {
  "use strict";

  const API_BASE = "https://car-compare-api.stewen65.workers.dev";
  const REPO_OWNER = "stewen65-pixel";
  const REPO_NAME = "Car-compare";
  const ISSUE_LABEL = "car-request";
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

  // Strictly blocked non-official domains (video, social, media/forums, used car portals, e-commerce, shortlinks)
  const BLOCKED_DOMAINS = [
    { match: "youtube.com", reason: "YouTube 影片不是台灣總代理官網車款頁，請改貼總代理官網。" },
    { match: "youtu.be", reason: "YouTube 短網址不是台灣總代理官網車款頁。" },
    { match: "facebook.com", reason: "Facebook 貼文不是官方車款規配頁，請改貼總代理官網。" },
    { match: "fb.com", reason: "Facebook 連結不是官方車款頁。" },
    { match: "instagram.com", reason: "Instagram 貼文不是官方車款頁。" },
    { match: "threads.net", reason: "Threads 貼文不是官方車款頁。" },
    { match: "tiktok.com", reason: "TikTok 影片不是官方車款頁。" },
    { match: "8891.com.tw", reason: "8891 為第三方汽車資訊／中古車平台，請改貼台灣總代理官方車款頁以確保頂規數據無誤。" },
    { match: "autos.yahoo.com.tw", reason: "Yahoo 汽車為媒體資料庫（偶有舊年式資料），請改貼台灣總代理官方車款頁。" },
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

  // Verified Taiwan official multi-trim quick-pick presets (for clickable trim chips in Step 3)
  const OFFICIAL_TRIM_PRESETS = [
    {
      brand: "BMW",
      matchRe: /(?:3[-_\s]?series|3系列).*touring|\bg21\b|\b(?:318i|320i|330i|m340i)\b.*touring/i,
      trims: [
        { trimName: "318i Touring Sport", price_wan: 199, adaptiveSusp: false },
        { trimName: "318i Touring M Sport", price_wan: 225, adaptiveSusp: false },
        { trimName: "320i Touring M Racing Edition", price_wan: 264, adaptiveSusp: true },
        { trimName: "330i Touring M Sport", price_wan: 306, adaptiveSusp: true },
        { trimName: "M340i xDrive Touring", price_wan: 375, adaptiveSusp: true },
      ],
      topIdx: 4,
    },
  ];

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const state = {
    cars: [],
    verified: null,
    submitting: false,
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

  function isPdfUrl(urlStr) {
    return /\.pdf(?:$|[?#]|\.asset\.)/i.test(String(urlStr || ""));
  }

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

  function matchBrand(host) {
    return OFFICIAL_BRANDS.find((b) => host === b.domain || host.endsWith("." + b.domain)) || null;
  }

  function matchOfficialTrimPreset(text, brand) {
    const s = String(text || "");
    for (const p of OFFICIAL_TRIM_PRESETS) {
      if (brand && p.brand.toLowerCase() !== brand.toLowerCase()) continue;
      if (p.matchRe.test(s)) return p;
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
    const upperTokens = new Set(["rs", "st", "gt", "gti", "gr", "awd", "4wd", "rwd", "fwd", "amg", "tsi", "tfsi", "suv", "ev", "phev", "hev", "mhev", "lci", "lk", "l&k"]);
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
    if (!t || isPdfUrl(t) || /^\d{6}[-_]/i.test(t) || isPdfUrl(urlStr)) {
      const fromUrl = parseModelFromPdfFilename(t && /\.pdf/i.test(t) ? t : urlStr, brandHint);
      if (fromUrl.name) return fromUrl;
    }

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
    if (brandHint) {
      const escBrand = brandHint.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      best = best.replace(new RegExp(`^(?:全新|The\\s+All[- ]New\\s+|All[- ]New\\s+|New\\s+)?${escBrand}\\s*`, "i"), "").trim();
    }
    best = best.replace(/^(?:全新|The\s+All[- ]New\s+|All[- ]New\s+|New\s+)/i, "").trim();
    return { name: best.slice(0, 75), dateHint: "" };
  }

  function compressImageSourceToJpeg(imgSrc, maxW = 480, quality = 0.78) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const ratio = Math.min(1, maxW / (img.naturalWidth || maxW));
          const w = Math.max(1, Math.round((img.naturalWidth || maxW) * ratio));
          const h = Math.max(1, Math.round((img.naturalHeight || 320) * ratio));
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
      if (host === b.match || host.endsWith("." + b.match) || (b.match.endsWith(".") && host.includes(b.match))) {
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

    const brandMatch = matchBrand(host);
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
    for (const c of state.cars) {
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
    $("#submit-request-btn").disabled = true;
    $("#copy-request-btn").disabled = true;
    setLocked("step-2", true);
    setLocked("step-3", true);
    clearAlert($("#dup-alert"));
    clearAlert($("#submit-feedback"));
    if ($("#trim-quick-chips")) $("#trim-quick-chips").innerHTML = "";
  }

  async function fetchPreviewFromWorker(cleanUrlStr) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${API_BASE}/api/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: cleanUrlStr }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 400 && data?.error) {
          return { rejected: true, error: data.error };
        }
        return { rejected: false, data: null };
      }
      return { rejected: false, data };
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchPreviewFromMicrolink(cleanUrlStr, check) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 11000);
    try {
      const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(cleanUrlStr)}`, {
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (json.status === "success" && json.data && json.data.title) {
        const title = String(json.data.title).trim();
        const isBotWall = /\b404\b|just a moment|attention required|access denied|403 forbidden|404 not found|page not found/i.test(title);
        if (!isBotWall) {
          const rawImg = json.data.image?.url || json.data.logo?.url || "";
          let previewImg = "";
          let remoteImg = "";
          if (rawImg.startsWith("data:image/")) {
            previewImg = await compressImageSourceToJpeg(rawImg, 480, 0.78);
          } else if (/^https?:\/\//i.test(rawImg)) {
            remoteImg = rawImg.replace(/^http:\/\//i, "https://");
            previewImg = remoteImg;
          }
          const rawCanon = json.data.url || cleanUrlStr;
          const safeCanon = rawCanon.startsWith("http://") ? cleanUrlStr : rawCanon;
          const cleanParsed = parseCleanModelFromTitle(title, check.brandMatch?.brand, cleanUrlStr);
          const displayTitle =
            check.isPdf && cleanParsed.name
              ? `${check.brandMatch?.brand || ""} ${cleanParsed.name}（官方規格配備表 PDF）`.trim()
              : cleanParsed.name
              ? `${check.brandMatch?.brand ? `${check.brandMatch.brand} ` : ""}${cleanParsed.name}`
              : title;
          return {
            title: displayTitle,
            description: json.data.description || (check.isPdf ? "台灣總代理官方 PDF 規格配備表" : ""),
            image: previewImg,
            remoteImage: remoteImg,
            canonicalUrl: safeCanon,
            previewOk: true,
          };
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function handleVerify() {
    resetAfterStep1();
    clearAlert($("#submit-result-banner"));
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
    btn.textContent = "讀取總代理頁面中...";

    let meta = {
      title: "",
      description: "",
      image: "",
      remoteImage: "",
      canonicalUrl: check.cleanUrl,
      host: check.host,
      isPdf: check.isPdf,
      previewOk: false,
    };

    try {
      const wRes = await fetchPreviewFromWorker(check.cleanUrl);
      if (wRes.rejected) {
        showAlert(alertEl, "error", esc(wRes.error));
        return;
      }
      if (wRes.data && wRes.data.ok) {
        const wTitle = wRes.data.title || "";
        const cleanParsed = wTitle ? parseCleanModelFromTitle(wTitle, check.brandMatch?.brand, check.cleanUrl) : { name: "" };
        const formattedTitle = wTitle
          ? cleanParsed.name
            ? `${check.brandMatch?.brand ? `${check.brandMatch.brand} ` : ""}${cleanParsed.name}`
            : wTitle
          : "";
        meta = {
          title: formattedTitle,
          description: wRes.data.description || "",
          image: wRes.data.image || "",
          remoteImage: wRes.data.image || "",
          canonicalUrl: wRes.data.canonicalUrl || check.cleanUrl,
          host: wRes.data.host || check.host,
          isPdf: !!(wRes.data.isPdf || check.isPdf),
          previewOk: !!wRes.data.previewOk,
        };
      }
      if (!meta.previewOk) {
        const fb = await fetchPreviewFromMicrolink(check.cleanUrl, { ...check, isPdf: meta.isPdf });
        if (fb && fb.previewOk) {
          meta = { ...meta, ...fb };
        }
      }
    } catch {
      const fb = await fetchPreviewFromMicrolink(check.cleanUrl, check);
      if (fb && fb.previewOk) {
        meta = { ...meta, ...fb };
      }
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }

    // Even if Microlink/Worker couldn't scrape PDF metadata, extract clean model name from PDF filename
    if (!meta.previewOk && meta.isPdf) {
      const fnInfo = parseModelFromPdfFilename(check.cleanUrl, check.brandMatch?.brand);
      if (fnInfo.name) {
        meta.title = `${check.brandMatch?.brand || ""} ${fnInfo.name}（官方規格配備表 PDF）`.trim();
        meta.description = fnInfo.dateHint ? `台灣總代理官方規配表 PDF（${fnInfo.dateHint}）` : "台灣總代理官方規配表 PDF";
        meta.previewOk = true;
      }
    }

    const dup = findDuplicate(meta.canonicalUrl, meta.title);
    const finalBrand = matchBrand(meta.host) || check.brandMatch;
    state.verified = {
      cleanUrl: check.cleanUrl,
      canonicalUrl: meta.canonicalUrl,
      host: meta.host,
      brandMatch: finalBrand,
      isPdf: meta.isPdf,
      title: meta.title,
      description: meta.description,
      image: meta.image,
      remoteImage: meta.remoteImage,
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
      : `<span class="badge badge-warn">⚠️ 未在常用總代理清單中，請確認「${esc(v.host)}」確實為台灣總代理或官方經銷商網站</span>`;

    const thumbHtml = v.image
      ? `<img class="official-preview-thumb" src="${esc(v.image)}" alt="台灣總代理頁面縮圖" onerror="this.outerHTML='<div class=&quot;official-preview-placeholder&quot;>無法自動載入縮圖<br/>請點右側連結確認官網頁面</div>'" />`
      : `<div class="official-preview-placeholder">無法自動載入縮圖<br/>請點右側連結確認官網頁面</div>`;

    const titleHtml = v.previewOk
      ? `<div style="font-size:1.05rem;font-weight:700;color:var(--ink);margin-top:6px;">${esc(v.title)}</div>`
      : `<div style="font-size:0.92rem;font-weight:600;color:var(--amber);margin-top:6px;">總代理網站開啟防爬蟲保護，無法自動抓取標題</div>
         <div style="font-size:0.82rem;color:var(--ink-secondary);margin-top:4px;">請點下方連結親自開一次確認這是正確的單一車款頁；收錄時會直接依你提供的總代理網址查證最高階頂規。</div>`;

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
         你可以直接回 <a href="index.html">首頁清單</a> 查看規格與電子懸吊／後座傾倒空間；若要更新新年式或追加不同編成，仍可勾選下方確認送出並於備註說明。`
      );
    } else {
      clearAlert($("#dup-alert"));
    }

    $("#confirm-official-cb").disabled = false;

    // Render clickable official trim chips when matched (e.g. BMW 3 Series Touring G21 5 trims)
    const chipsWrap = $("#trim-quick-chips");
    if (chipsWrap) {
      const preset = matchOfficialTrimPreset(`${v.title} ${v.canonicalUrl}`, v.brandMatch?.brand);
      if (preset) {
        chipsWrap.innerHTML = preset.trims
          .map((t, idx) => {
            const label = `${t.trimName}${t.price_wan ? ` / NT$${t.price_wan}萬` : ""}`;
            return `
              <button type="button" class="trim-pill ${idx === preset.topIdx ? "active" : ""}" style="padding:3px 10px;font-size:0.76rem;" data-trim-chip="${esc(label)}" title="${t.adaptiveSusp ? "標配電子懸吊" : "無電子懸吊"}">
                <span>${esc(t.trimName)}</span>
                ${t.price_wan ? `<span class="mono" style="font-size:0.7rem;opacity:0.85;">(${t.price_wan}萬)</span>` : ""}
                ${t.adaptiveSusp ? `<span style="font-size:0.68rem;">⚡電子懸吊</span>` : ""}
                ${idx === preset.topIdx ? `<span class="trim-top-tag">頂規</span>` : ""}
              </button>`;
          })
          .join("");
        if (!$("#tw-trim-input").value.trim()) {
          const top = preset.trims[preset.topIdx];
          $("#tw-trim-input").value = `${top.trimName}${top.price_wan ? ` / NT$${top.price_wan}萬` : ""}`;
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
    return nick;
  }

  function buildRequestData() {
    const v = state.verified;
    const submitter = $("#submitter-input").value.trim();
    const twTrim = $("#tw-trim-input").value.trim();
    const pros = $("#pros-input").value.trim();
    const cons = $("#cons-input").value.trim();
    const detectedTitle = v.previewOk ? v.title : `（防爬蟲保護，待人工確認：${v.host}）`;
    const brandName = v.brandMatch ? v.brandMatch.name : v.host;

    const apiPayload = {
      official_url: v.canonicalUrl,
      official_title: v.title || "",
      official_image: v.remoteImage || "",
      host: v.host,
      brand_hint: brandName,
      submitter,
      confirmed: true,
      tw_trim_note: twTrim,
      pros,
      cons,
    };

    const plainText = [
      "【新增車款申請（已通過台灣總代理官網驗證）】",
      `• 台灣總代理車款頁：${v.canonicalUrl}`,
      `• 官方頁面標題：${detectedTitle}`,
      `• 推薦人：${submitter}`,
      twTrim ? `• 指定頂規編成 / 參考售價：${twTrim}` : "• 指定頂規編成：依規則採台灣官網最高階頂規",
      pros ? `• 優點／原因：${pros}` : null,
      cons ? `• 缺點／疑問：${cons}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const issueTitle = `[新增車款] ${(v.previewOk ? v.title : v.canonicalUrl).slice(0, 72)}`;
    const issueBody = [
      "### 台灣總代理官網判定依據（唯一基準，一律採最高階頂規）",
      `- **台灣總代理車款頁網址**：${v.canonicalUrl}`,
      `- **官方頁面標題**：${detectedTitle}`,
      `- **辨識總代理／網域**：${brandName}（\`${v.host}\`）`,
      `- **提交者確認**：已核對台灣總代理官網頁面，確認車款無誤並採最高階頂規`,
      "",
      "### 使用者補充備註",
      `- **推薦人**：${submitter}`,
      `- **指定頂規編成 / 參考售價**：${twTrim || "未指定（依規則採官網最高階）"}`,
      `- **優點／想比較原因**：${pros || "未填寫"}`,
      `- **擔心缺點／想確認事項**：${cons || "未填寫"}`,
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

    const githubIssueUrl = `https://github.com/${REPO_OWNER}/${REPO_NAME}/issues/new?${new URLSearchParams({
      labels: ISSUE_LABEL,
      title: issueTitle,
      body: issueBody,
    }).toString()}`;

    return { apiPayload, plainText, githubIssueUrl };
  }

  async function handleSubmitRequest() {
    if (state.submitting || !state.verified || !$("#confirm-official-cb").checked) return;
    const nick = requireNickname();
    if (!nick) return;

    clearAlert($("#submit-feedback"));
    clearAlert($("#submit-result-banner"));

    const { apiPayload, githubIssueUrl } = buildRequestData();
    const btn = $("#submit-request-btn");
    const origHtml = btn.innerHTML;
    state.submitting = true;
    btn.disabled = true;
    btn.textContent = "送出申請中...";

    try {
      const res = await fetch(`${API_BASE}/api/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(apiPayload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 409) {
        showAlert($("#submit-feedback"), "warn", `<strong>${esc(data.error || "這台車已在待收錄清單中！")}</strong>`);
        return;
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      try {
        localStorage.setItem(STORAGE_NICKNAME, nick);
      } catch (_) {}

      const submittedTitle = apiPayload.official_title || apiPayload.official_url;
      $("#official-url-input").value = "";
      $("#tw-trim-input").value = "";
      $("#pros-input").value = "";
      $("#cons-input").value = "";
      $("#preview-wrap").innerHTML = `<p style="margin:0;font-size:0.86rem;color:var(--ink-muted);">完成步驟 1 驗證後，這裡會顯示台灣總代理官網的頁面標題、縮圖與網域驗證結果。</p>`;
      clearAlert($("#url-alert"));
      resetAfterStep1();

      showAlert(
        $("#submit-result-banner"),
        "ok",
        `<strong>✓ 已成功送出新增申請！</strong><br/>
         已將 <strong>${esc(submittedTitle)}</strong>（推薦人：<strong>${esc(nick)}</strong>）加入全站共享的待收錄清單。查證台灣總代理頂規、電子懸吊與後座傾倒空間後，就會同步寫入 Google Sheet 並上線到首頁！`
      );
      $("#submit-result-banner").scrollIntoView({ behavior: "smooth", block: "nearest" });
      await loadPendingRequests();
    } catch {
      try {
        localStorage.setItem(STORAGE_NICKNAME, nick);
      } catch (_) {}
      showAlert(
        $("#submit-feedback"),
        "warn",
        `<strong>雲端免登入 API（car-compare-api）尚未部署完成或暫時無法連線</strong><br/>
         你現在仍可立即透過下方備援方式送出，讓所有人同步看到待收錄清單：
         <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
           <a class="btn btn-sm btn-primary" href="${esc(githubIssueUrl)}" target="_blank" rel="noopener">改用 GitHub Issue 送出待收錄 ↗</a>
         </div>
         <div style="margin-top:6px;font-size:0.78rem;opacity:0.88;">或按上方「複製已驗證申請卡文字」直接貼給版主／Antigravity 立即收錄。</div>`
      );
    } finally {
      state.submitting = false;
      btn.innerHTML = origHtml;
      btn.disabled = !(state.verified && $("#confirm-official-cb").checked);
    }
  }

  function renderWorkerRequests(wrap, items) {
    if (!items.length) {
      wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">目前尚無待收錄的新增申請，歡迎貼上台灣總代理車款頁或規配表 PDF 提交第一筆！</p>`;
      return;
    }
    wrap.innerHTML = items
      .map((it) => {
        const badgeCls =
          it.status === "done"
            ? "badge-active"
            : it.status === "rejected"
            ? "badge-neutral"
            : "badge-warn";
        const badgeTxt =
          it.status === "done"
            ? "✓ 已收錄上線"
            : it.status === "rejected"
            ? "已略過"
            : "⏳ 待查證收錄";
        const dateStr = (it.submitted_at || "").slice(0, 10);
        const title = it.official_title || `${it.brand_hint || it.host || "台灣總代理頁面"}`;
        const noteLine = [
          it.tw_trim_note ? `編成／售價：${it.tw_trim_note}` : "",
          it.pros ? `優點：${it.pros}` : "",
          it.cons ? `疑問：${it.cons}` : "",
        ]
          .filter(Boolean)
          .join("｜");
        return `
          <div class="request-item">
            ${
              it.official_image
                ? `<img src="${esc(it.official_image)}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px;flex-shrink:0;border:1px solid var(--border);" onerror="this.style.display='none'" />`
                : ""
            }
            <div style="min-width:0;flex:1;">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                <span class="badge ${badgeCls}">${badgeTxt}</span>
                <span class="badge badge-recommender">推薦人：${esc(it.submitter || "匿名")}</span>
                <span style="font-size:0.76rem;color:var(--ink-muted);">${esc(dateStr)}</span>
              </div>
              <div style="font-weight:700;font-size:0.92rem;">${esc(title)}</div>
              ${
                it.official_url
                  ? `<div style="font-size:0.79rem;margin-top:3px;word-break:break-all;"><a href="${esc(it.official_url)}" target="_blank" rel="noopener">${esc(it.official_url)} ↗</a></div>`
                  : ""
              }
              ${
                noteLine
                  ? `<div style="font-size:0.78rem;color:var(--ink-secondary);margin-top:4px;">${esc(noteLine)}</div>`
                  : ""
              }
            </div>
            ${
              it.official_url
                ? `<a class="btn btn-sm" href="${esc(it.official_url)}" target="_blank" rel="noopener">查看官網 ↗</a>`
                : ""
            }
          </div>`;
      })
      .join("");
  }

  function renderGithubRequests(wrap, issues) {
    if (!Array.isArray(issues) || !issues.length) {
      wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">目前尚無待收錄的新增申請，歡迎貼上台灣總代理車款頁或規配表 PDF 提交第一筆！</p>`;
      return;
    }
    wrap.innerHTML = issues
      .map((it) => {
        const isOpen = it.state === "open";
        const urlMatch = (it.body || "").match(/車款頁網址[：:\s*]+(https?:\/\/[^\s)]+)/);
        const offUrl = urlMatch ? urlMatch[1] : "";
        const subMatch = (it.body || "").match(/推薦人[：:\s*]+([^\n]+)/);
        const submitter = subMatch ? subMatch[1].trim() : it.user?.login || "匿名";
        const dateStr = (it.created_at || "").slice(0, 10);
        return `
          <div class="request-item">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                <span class="badge ${isOpen ? "badge-warn" : "badge-active"}">${isOpen ? "⏳ 待查證收錄" : "✓ 已收錄上線"}</span>
                <span class="badge badge-recommender">推薦人：${esc(submitter)}</span>
                <span style="font-size:0.76rem;color:var(--ink-muted);">#${it.number} · ${esc(dateStr)}</span>
              </div>
              <div style="font-weight:700;font-size:0.92rem;">${esc(it.title.replace(/^\[新增車款\]\s*/, ""))}</div>
              ${offUrl ? `<div style="font-size:0.79rem;margin-top:3px;word-break:break-all;"><a href="${esc(offUrl)}" target="_blank" rel="noopener">${esc(offUrl)} ↗</a></div>` : ""}
            </div>
            <a class="btn btn-sm" href="${esc(it.html_url)}" target="_blank" rel="noopener">查看進度 ↗</a>
          </div>`;
      })
      .join("");
  }

  async function loadPendingRequests() {
    const wrap = $("#pending-requests");
    wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">讀取待收錄清單中...</p>`;
    try {
      const res = await fetch(`${API_BASE}/api/requests?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.requests)) {
        renderWorkerRequests(wrap, data.requests);
        return;
      }
      throw new Error("Invalid worker payload");
    } catch {
      // Seamless fallback to GitHub Issues queue while Worker is pending deployment
      try {
        const ghRes = await fetch(
          `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/issues?labels=${ISSUE_LABEL}&state=all&per_page=15`
        );
        if (!ghRes.ok) throw new Error(`HTTP ${ghRes.status}`);
        const issues = await ghRes.json();
        renderGithubRequests(wrap, issues);
      } catch (e) {
        wrap.innerHTML = `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">暫時無法讀取待收錄清單（${esc(e.message)}）。</p>`;
      }
    }
  }

  function init() {
    if (window.CAR_DATA && Array.isArray(window.CAR_DATA.cars)) {
      state.cars = window.CAR_DATA.cars;
    }

    try {
      const savedNick = localStorage.getItem(STORAGE_NICKNAME);
      if (savedNick) $("#submitter-input").value = savedNick;
    } catch (_) {}

    $("#brand-directory").innerHTML = OFFICIAL_BRANDS.filter((b) => !b.name.includes("舊官網"))
      .map((b) => `<a class="brand-chip" href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.name)} ↗</a>`)
      .join("");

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
      $("#submit-request-btn").disabled = !checked;
      $("#copy-request-btn").disabled = !checked;
    });

    $("#trim-quick-chips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-trim-chip]");
      if (!chip) return;
      $("#tw-trim-input").value = chip.dataset.trimChip;
      $$("#trim-quick-chips .trim-pill").forEach((c) => c.classList.toggle("active", c === chip));
    });

    $("#submit-request-btn").addEventListener("click", handleSubmitRequest);

    $("#copy-request-btn").addEventListener("click", () => {
      if (!state.verified || !$("#confirm-official-cb").checked) return;
      if (!requireNickname()) return;
      const { plainText } = buildRequestData();
      navigator.clipboard.writeText(plainText).then(() => {
        showAlert(
          $("#submit-feedback"),
          "ok",
          `<strong>✓ 已複製「台灣總代理驗證申請卡」到剪貼簿！</strong> 可直接貼給版主／Antigravity 或分享到 LINE 群組。`
        );
      });
    });

    $("#refresh-requests-btn").addEventListener("click", loadPendingRequests);
    loadPendingRequests();
  }

  init();
})();
