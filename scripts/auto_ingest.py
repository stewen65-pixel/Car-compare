#!/usr/bin/env python3
"""
Unattended, 0-cost Auto-Ingestor for Car-compare (runs in GitHub Actions).
Triggered on-demand by Cloudflare Worker's 5-minute Cron ONLY when pending submissions exist.

Flow:
  1. Fetch pending requests from car-compare-api (/api/requests?status=pending).
  2. For each request, query Google AI Studio Free Tier Gemini API (gemini-2.5-flash with
     Google Search grounding) to research verified Taiwan distributor specs (including adaptive
     suspension & standard/folded cargo volumes).
  3. Deterministically compute Taiwan annual license + fuel tax from displacement_cc.
  4. Download & validate official exterior/interior images (with safe SVG fallback).
  5. Generate proportional SVG dimension blueprint (make_dim_svg).
  6. Prepend into site/data/cars.json & site/data/cars.js, bump cache-busters in index.html & add.html.
  7. Optionally sync 51-column table to Google Sheet via free Google Apps Script Web App.
  8. After git push succeeds, `mark-done-batch` marks processed requests as `done` in Worker KV.
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(SCRIPT_DIR)
sys.path.insert(0, SCRIPT_DIR)

import sync as sync_mod
from generate_assets_and_data import make_dim_svg

RESEARCH_DIR = os.path.join(ROOT, "research")
IMG_DIR = os.path.join(ROOT, "site", "images")
DATA_JSON = os.path.join(ROOT, "site", "data", "cars.json")
INDEX_HTML = os.path.join(ROOT, "site", "index.html")
ADD_HTML = os.path.join(ROOT, "site", "add.html")

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

# Taiwan passenger car annual license tax + fuel fee brackets (NT$)
TW_TAX_BRACKETS = [
    (0, 0, 0),
    (500, 1620, 2160),
    (600, 2160, 2880),
    (1200, 4320, 4320),
    (1800, 7120, 4800),
    (2400, 11230, 6180),
    (3000, 15210, 7200),
    (3600, 28220, 8640),
    (4200, 28220, 9810),
    (4800, 46170, 11220),
    (5400, 46170, 12180),
    (6000, 69690, 13080),
    (999999, 117000, 13950),
]


def calc_tw_tax(cc, powertrain_type=""):
    if "純電" in str(powertrain_type) or cc == 0:
        return 0, "純電動免燃料費（牌照稅依馬力級距，暫免徵至政府公告期滿）"
    if cc is None or not isinstance(cc, (int, float)) or cc < 0:
        return None, "待補排氣量"
    for max_cc, lic, fuel in TW_TAX_BRACKETS:
        if cc <= max_cc:
            total = lic + fuel
            return total, f"NT${total:,}／年（牌照稅 NT${lic:,}＋燃料費 NT${fuel:,}）"
    return None, "待補排氣量"


def slugify_id(brand, display_name):
    raw = f"{brand}-{display_name}".lower()
    raw = raw.replace("škoda", "skoda").replace("citroën", "citroen")
    raw = re.sub(r"[^a-z0-9]+", "-", raw).strip("-")
    return raw[:48] or f"car-{int(datetime.now().timestamp())}"


def to_num(val):
    if val is None or val == "" or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return val
    m = re.search(r"-?\d+(?:\.\d+)?", str(val).replace(",", ""))
    if not m:
        return None
    n = float(m.group(0))
    return int(n) if n.is_integer() else round(n, 2)


def extract_json_object(text):
    text = (text or "").strip()
    fence = re.search(r"```(?:json)?\s*(\{[\s\S]*\})\s*```", text)
    if fence:
        text = fence.group(1)
    else:
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            text = text[start : end + 1]
    return json.loads(text)


def fetch_bing_tw_context(query, limit=5):
    try:
        u = "https://www.bing.com/search?format=rss&mkt=zh-TW&setlang=zh-Hant&q=" + urllib.parse.quote(query)
        req = urllib.request.Request(u, headers={"User-Agent": "car-compare-bot/1.0"})
        with urllib.request.urlopen(req, timeout=12) as resp:
            raw = resp.read(80000)
        import xml.etree.ElementTree as ET
        root = ET.fromstring(raw)
        out = []
        for item in root.findall(".//item")[:limit]:
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            desc = (item.findtext("description") or "").strip()
            if title or desc:
                out.append(f"- {title}\n  URL: {link}\n  摘要: {desc[:260]}")
        return "\n".join(out)
    except Exception as e:
        print(f"  [warn] Bing RSS lookup skipped: {e}")
        return ""


def call_gemini_research(req_item):
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Missing GEMINI_API_KEY environment variable")

    preferred = os.environ.get("GEMINI_MODEL", "gemini-4-helium").strip()
    models = [preferred]
    for fb in ("gemini-4-helium", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"):
        if fb not in models:
            models.append(fb)

    trim_instruction = (
        f"推薦人明確指定編成／售價備註：「{req_item.get('tw_trim_note')}」，請優先查證並收錄該指定編成。"
        if (req_item.get("tw_trim_note") or "").strip()
        else "推薦人未指定編成，請一律收錄該車系台灣總代理目前最新年式的「最高階頂規編成」。"
    )

    search_hint = " ".join(
        p for p in [
            req_item.get("brand_hint") or "",
            req_item.get("official_title") or "",
            req_item.get("tw_trim_note") or "",
        ] if p
    ).strip()
    search_hint = re.sub(r"[|>].*$", "", search_hint).strip()[:80] or (req_item.get("official_url") or "")
    tw_ctx_1 = fetch_bing_tw_context(f"{search_hint} 台灣 總代理 規格 售價 配備", limit=5)
    tw_ctx_2 = fetch_bing_tw_context(f"{search_hint} 台灣 電子懸吊 行李廂 傾倒 油耗", limit=4)
    web_context = "\n".join(x for x in [tw_ctx_1, tw_ctx_2] if x) or "（無額外檢索摘要，請直接讀取官方網址與已知台灣總代理最新規格）"

    prompt = f"""你是台灣汽車規格查證專家。請讀取以下台灣總代理官方網址與台灣即時檢索參考資料，整理該候選車款的「台灣總代理最新官方規格配備」，並只輸出單一合法 JSON 物件（不要任何額外解釋文字）：

【待查證申請】
- 台灣總代理官方網址：{req_item.get('official_url', '')}
- 偵測標題：{req_item.get('official_title') or req_item.get('brand_hint') or ''}
- 推薦人：{req_item.get('submitter') or '匿名'}
- 編成規則：{trim_instruction}
- 推薦人優點筆記：{req_item.get('pros') or '無'}
- 推薦人疑問／缺點：{req_item.get('cons') or '無'}

【台灣網路檢索參考摘要（可透過 url_context 讀取相關連結）】
{web_context}

【嚴格規定】
1. 數據必須以台灣總代理最新官方規格配備表／型錄與經濟部能源署油耗測試值為主，嚴禁編造數字；查不到數值時填 null。
2. 必查「電子懸吊（主動阻尼可調避震，如 DCC / CCD / M 跑車化電子懸吊 / 主動式阻尼懸吊）」並精確區分：
   - adaptive_suspension_code 只能是 "standard"（台灣標配）、"optional"（台灣選配非標配）或 "none"（無配備）。
   - has_adaptive_suspension 僅在 "standard" 時為 true，其餘為 false。
3. 必查「行李廂標準容積 (cargo_std_l)」與「後座傾倒最大容積 (cargo_max_l)」（單位公升 L，純數字）。
4. 扭力 torque_kgm 單位一律換算為 kg-m（若原廠寫 Nm，除以 9.80665 四捨五入到小數一位）。
5. 類別 category 只能是：旅行車、運動休旅、性能鋼砲、房車、雙門跑車、電動車 之一；silhouette 只能是：wagon、suv、hatch、sedan、coupe 之一。
6. official_photo_url 與 official_interior_url 請提供該車款該世代清晰的官方或開放媒體實車外觀與座艙圖 HTTPS 網址；若不確定填 ""。

【必須輸出的 JSON 欄位結構】
{{
  "id": "english-kebab-slug",
  "brand": "品牌簡稱（例如 BMW、Audi、Volvo）",
  "brand_full": "品牌（台灣總代理公司全稱）",
  "display_name": "車款與編成名稱（不含重複品牌）",
  "model": "完整官方車型名稱",
  "model_code": "例如：2026年式・世代代碼",
  "category": "旅行車",
  "body_style": "例如：歐系五門掀背車（5門5座）",
  "distributor": "台灣總代理名稱",
  "origin": "產地（例如：德國進口 / 日本進口）",
  "status": "販售中",
  "status_code": "active",
  "price_wan": 139.0,
  "price_short": "NT$139.0萬（2026年式）",
  "price_detail": "建議售價與車系編成說明",
  "powertrain_type": "汽油渦輪 | 輕油電渦輪 | 油電混合 | 自然進氣 | 純電動",
  "engine_spec": "引擎規格",
  "displacement_cc": 1498,
  "horsepower_ps": 150,
  "torque_kgm": 25.5,
  "power_detail": "馬力與扭力轉速明細",
  "zero_to_hundred_s": 8.1,
  "zero_to_hundred_text": "8.1 秒（原廠公佈）",
  "transmission": "變速箱規格",
  "drivetrain": "前輪驅動 FWD | 後輪驅動 RWD | 四輪驅動 AWD",
  "is_awd": false,
  "is_hybrid": false,
  "has_adaptive_suspension": false,
  "adaptive_suspension_code": "none",
  "adaptive_suspension_short": "標配／選配／無（簡短說明）",
  "adaptive_suspension_detail": "台灣規格電子懸吊詳細說明",
  "fuel_economy_kml": 18.0,
  "fuel_economy_detail": "平均油耗與市區／高速／能效等級明細",
  "length_mm": 4352,
  "width_mm": 1816,
  "height_mm": 1441,
  "wheelbase_mm": 2636,
  "dimensions_text": "4,352 × 1,816 × 1,441 mm（軸距 2,636 mm）",
  "weight_kg": 1325,
  "turning_radius_m": 5.5,
  "fuel_tank_l": 50,
  "cargo_std_l": 380,
  "cargo_max_l": 1200,
  "cargo_detail": "標準與後座傾倒機能明細",
  "chassis_brakes": "底盤懸吊與煞車系統",
  "tires_wheels": "輪胎尺碼・鋁圈規格",
  "cockpit_tech": "座艙螢幕、音響、座椅與科技配備重點",
  "safety_adas": "氣囊數、Level 2 輔助、頭燈與安全配備重點",
  "airbags_count": 6,
  "has_hud": false,
  "has_360_cam": false,
  "silhouette": "hatch",
  "features": ["特色1", "特色2", "特色3", "特色4"],
  "notes": "綜合評析與同車系其他編成對照說明",
  "official_url": "台灣總代理官方車款介紹頁網址",
  "ref_url": "官方規配表或型錄網址",
  "official_photo_url": "",
  "fallback_photo_urls": [],
  "official_interior_url": ""
}}"""

    body_with_url = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "tools": [{"url_context": {}}],
        "generationConfig": {"temperature": 0.1},
    }
    body_plain = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
    }

    last_err = None
    for model in models:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        for mode, payload in (("url_context", body_with_url), ("plain_json", body_plain)):
            req = urllib.request.Request(
                endpoint,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": api_key,
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=90) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                parts = (((data.get("candidates") or [{}])[0]).get("content") or {}).get("parts") or []
                raw_text = "\n".join(p.get("text", "") for p in parts if isinstance(p, dict))
                if not raw_text.strip():
                    raise RuntimeError(f"Empty Gemini response from {model}/{mode}")
                return extract_json_object(raw_text), f"{model} ({mode})"
            except urllib.error.HTTPError as e:
                err_body = e.read().decode("utf-8", errors="replace")[:400]
                last_err = f"{model}/{mode} HTTP {e.code}: {err_body}"
                print(f"[warn] {last_err}")
                if e.code in (400, 404, 429, 503):
                    if e.code in (404, 503):
                        break  # try next model
                    continue  # try plain_json fallback on same model
                raise RuntimeError(last_err)
            except Exception as e:
                last_err = f"{model}/{mode} error: {e}"
                print(f"[warn] {last_err}")
                continue
    raise RuntimeError(f"All Gemini models failed: {last_err}")


def detect_image_ext(raw_bytes):
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return ".webp"
    return None


def download_validated_image(url, basename_no_ext):
    if not url or not re.match(r"^https?://", str(url)):
        return None
    try:
        parsed = urllib.parse.urlparse(url)
        is_wiki = "wikimedia.org" in (parsed.netloc or "").lower()
        referer = f"{parsed.scheme}://{parsed.netloc}/" if parsed.netloc else ""
        headers = {
            "User-Agent": "car-compare-bot/1.0 (https://github.com/stewen65-pixel/Car-compare)" if is_wiki else UA,
            "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
            "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
        }
        if referer and not is_wiki:
            headers["Referer"] = referer
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read(6 * 1024 * 1024)
        ext = detect_image_ext(raw)
        if not ext or len(raw) < 4000:
            print(f"  [warn] Rejected image ({url[:100]}): ext={ext}, bytes={len(raw)}")
            return None
        fname = f"{basename_no_ext}{ext}"
        dest = os.path.join(IMG_DIR, fname)
        os.makedirs(IMG_DIR, exist_ok=True)
        with open(dest, "wb") as f:
            f.write(raw)
        print(f"  Saved image: site/images/{fname} ({len(raw)} bytes)")
        return f"images/{fname}"
    except Exception as e:
        print(f"  [warn] Image download failed ({url}): {e}")
        return None


def fetch_microlink_image(page_url):
    if not page_url:
        return ""
    try:
        u = f"https://api.microlink.io/?url={urllib.parse.quote(page_url, safe='')}"
        req = urllib.request.Request(u, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=15) as resp:
            j = json.loads(resp.read().decode("utf-8"))
        img = ((j.get("data") or {}).get("image") or {}).get("url") or ""
        return img if img.startswith("http") else ""
    except Exception:
        return ""


def is_junk_image_url(url):
    u = str(url or "").lower()
    return (not u) or any(bad in u for bad in ("favicon", ".ico", ".svg", "logo", "apple-touch-icon", "sprite", "icon-", "placeholder"))


def clean_model_tokens(display_name):
    filler = {"the", "new", "all", "allnew", "edition", "limited", "special", "my24", "my25", "my26", "my27", "version"}
    clean = re.sub(r"[^A-Za-z0-9 ]+", " ", str(display_name or "")).strip()
    tokens = [t for t in clean.split() if t and t.lower() not in filler]
    return tokens


def fetch_official_page_images(page_url, brand, display_name, limit=6):
    if not page_url or re.search(r"\.pdf(?:$|[?#]|\.asset\.)", page_url, re.I):
        return []
    try:
        req = urllib.request.Request(
            page_url,
            headers={"User-Agent": UA, "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8"},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            if "html" not in ctype and "text" not in ctype:
                return []
            html = resp.read(3 * 1024 * 1024).decode("utf-8", errors="replace")
    except Exception as e:
        print(f"  [warn] Official page HTML scrape skipped ({page_url}): {e}")
        return []

    html_clean = html.replace("\\/", "/").replace("\\u002F", "/").replace("&amp;", "&")
    urls = set()
    # 1. Signed Adobe Scene7 CDN URLs (e.g., Volkswagen Taiwan assets.volkswagen.com/is/image/...)
    for m in re.findall(r'https://assets\.volkswagen\.com/is/image/volkswagenag/[^"\'\\<>\s]+', html_clean):
        if "?" in m:
            urls.add(m)
    # 2. Standard high-res image URLs embedded in HTML/JSON
    for m in re.findall(r'https?://[^\s"\'<>\\]+?\.(?:jpg|jpeg|png|webp)(?:\?[^\s"\'<>\\]*)?', html_clean, re.I):
        urls.add(m)

    model_toks = [t.lower() for t in clean_model_tokens(display_name)[:3] if len(t) >= 2]
    bad_page_words = ("logo", "favicon", "icon", "sprite", "avatar", "banner-ad", "qr", "facebook", "youtube", "instagram", "brochure", "tvc", "news", "wheel", "rim", "polo", "roof", "box")
    scored = []
    for u in urls:
        if is_junk_image_url(u):
            continue
        ul = u.lower()
        path_l = urllib.parse.urlparse(u).path.lower()
        if any(b in path_l for b in bad_page_words):
            continue
        score = 0
        # Prefer VW studio cutouts & landscape 1280/960px Scene7 params
        if "_avp2d_" in ul or "mofa" in ul:
            score += 60
        if "d2lkpteyoda" in ul or "wid=1280" in ul or "1280" in ul or "1200" in ul:
            score += 25
        elif "d2lkptk2mc" in ul or "wid=960" in ul or "960" in ul:
            score += 18
        elif "d2lkptmyma" in ul or "wid=320" in ul or "thumb" in ul or "small" in ul:
            score -= 30
        if "Zm10PXBuZy1hbHBoYSZ3aWQ9MTI4MA" in u:
            score += 25
        for tok in model_toks:
            if tok in ul:
                score += 20
        if brand and brand.lower() in ul:
            score += 5
        scored.append((score, u))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [u for _, u in scored[:limit]]


def fetch_wikimedia_car_images(brand, display_name, model_code="", limit=5):
    tokens = clean_model_tokens(display_name)
    gen_tokens = re.findall(r"\b[A-Z][0-9]{1,2}\b|\b[0-9][A-Z]\b|\bMk\d\b|\bB\d\b|\bG\d{2}\b", str(model_code or ""))
    queries = []
    if gen_tokens and tokens:
        queries.append(f"{brand} {' '.join(tokens[:2])} {gen_tokens[0]}".strip())
    for n in (2, 3, len(tokens), 1):
        if n > 0:
            q = f"{brand} {' '.join(tokens[:n])}".strip()
            if q and q not in queries:
                queries.append(q)

    bad_words = ("logo", "emblem", "interior", "badge", "wheel", "steering", "dash", "engine", "seat", "cockpit", "cabriolet", "wreck", "crash", "police")
    for query in queries:
        try:
            u = (
                "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
                "&gsrnamespace=6&gsrsearch=" + urllib.parse.quote(query)
                + "&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1200&format=json"
            )
            req = urllib.request.Request(u, headers={"User-Agent": "car-compare-bot/1.0 (https://github.com/stewen65-pixel/Car-compare)"})
            with urllib.request.urlopen(req, timeout=15) as resp:
                j = json.loads(resp.read().decode("utf-8"))
            candidates = []
            for p in (j.get("query") or {}).get("pages", {}).values():
                title = (p.get("title") or "").lower()
                if any(bad in title for bad in bad_words):
                    continue
                ii = (p.get("imageinfo") or [{}])[0]
                mime = ii.get("mime") or ""
                w = ii.get("width") or 0
                h = ii.get("height") or 0
                if mime not in ("image/jpeg", "image/png", "image/webp") or w < 800 or w <= h:
                    continue
                score = 0
                for gt in gen_tokens:
                    if gt.lower() in title:
                        score += 50
                for tok in tokens[:3]:
                    if len(tok) >= 2 and tok.lower() in title:
                        score += 15
                for yr in ("2026", "2025", "2024", "2023"):
                    if yr in title:
                        score += 20
                for old_yr in ("199", "200", "2010", "2011", "2012", "2013", "2014", "2015", "2016"):
                    if old_yr in title:
                        score -= 40
                if "front" in title or "3/4" in title or "img" in title:
                    score += 5
                urls_pair = []
                if ii.get("thumburl"):
                    urls_pair.append(ii["thumburl"])
                if ii.get("url") and ii.get("size", 0) <= 5 * 1024 * 1024:
                    urls_pair.append(ii["url"])
                if urls_pair:
                    candidates.append((score, -(p.get("index") or 99), urls_pair))
            if candidates:
                candidates.sort(reverse=True)
                out = []
                for _, _, pair in candidates[:limit]:
                    for cand in pair:
                        if cand not in out:
                            out.append(cand)
                return out[: limit * 2]
        except Exception as e:
            print(f"  [warn] Wikimedia lookup failed ({query}): {e}")
    return []


def normalize_car_record(raw, req_item, model_used):
    brand = str(raw.get("brand") or req_item.get("brand_hint") or "Unknown").strip()
    display_name = str(raw.get("display_name") or req_item.get("official_title") or "未命名車款").strip()
    cid = slugify_id(brand, raw.get("id") or display_name)
    if raw.get("id") and re.match(r"^[a-z0-9-]{4,56}$", str(raw["id"])):
        cid = str(raw["id"])

    cc = to_num(raw.get("displacement_cc"))
    pt = str(raw.get("powertrain_type") or "汽油渦輪").strip()
    tax_total, tax_detail = calc_tw_tax(cc, pt)

    adap_code = str(raw.get("adaptive_suspension_code") or "").strip().lower()
    if adap_code not in ("standard", "optional", "none"):
        adap_code = "standard" if raw.get("has_adaptive_suspension") else "none"
    has_adap = adap_code == "standard"

    length_mm = to_num(raw.get("length_mm")) or 4650
    width_mm = to_num(raw.get("width_mm")) or 1825
    height_mm = to_num(raw.get("height_mm")) or 1480
    wheelbase_mm = to_num(raw.get("wheelbase_mm")) or 2750
    weight_kg = to_num(raw.get("weight_kg")) or 1550
    turning_m = to_num(raw.get("turning_radius_m")) or 5.5
    cargo_std = to_num(raw.get("cargo_std_l"))
    cargo_max = to_num(raw.get("cargo_max_l"))
    price_wan = to_num(raw.get("price_wan"))
    hp = to_num(raw.get("horsepower_ps"))
    torque = to_num(raw.get("torque_kgm"))

    dim_svg_rel = f"images/{cid}_dim.svg"
    off_photo_url = str(raw.get("official_photo_url") or req_item.get("official_image") or "").strip()
    if is_junk_image_url(off_photo_url):
        off_photo_url = ""
    off_int_url = str(raw.get("official_interior_url") or "").strip()
    if is_junk_image_url(off_int_url):
        off_int_url = ""

    ext_candidates = []
    for u in [off_photo_url, *(raw.get("fallback_photo_urls") or []), req_item.get("official_image") or ""]:
        u = str(u or "").strip()
        if u and not is_junk_image_url(u) and u not in ext_candidates:
            ext_candidates.append(u)

    local_ext = None
    for cand_url in ext_candidates:
        local_ext = download_validated_image(cand_url, f"{cid}_ext")
        if local_ext:
            off_photo_url = cand_url
            break
    if not local_ext:
        for page_img in fetch_official_page_images(raw.get("official_url") or req_item.get("official_url"), brand, display_name):
            local_ext = download_validated_image(page_img, f"{cid}_ext")
            if local_ext:
                off_photo_url = page_img
                break
    if not local_ext:
        ml_img = fetch_microlink_image(raw.get("official_url") or req_item.get("official_url"))
        if ml_img and not is_junk_image_url(ml_img):
            local_ext = download_validated_image(ml_img, f"{cid}_ext")
            if local_ext:
                off_photo_url = ml_img
    if not local_ext:
        for wm_img in fetch_wikimedia_car_images(brand, display_name, raw.get("model_code", "")):
            local_ext = download_validated_image(wm_img, f"{cid}_ext")
            if local_ext:
                off_photo_url = wm_img
                break
    local_int = download_validated_image(off_int_url, f"{cid}_int") if off_int_url else None

    status = str(raw.get("status") or "販售中").strip()
    status_code = "discontinued" if any(k in status for k in ("停產", "完售", "下架")) else "active"
    category = str(raw.get("category") or "旅行車").strip()
    if category not in ("旅行車", "運動休旅", "性能鋼砲", "房車", "雙門跑車", "電動車"):
        category = "旅行車"
    sil = str(raw.get("silhouette") or "").strip().lower()
    if sil not in ("wagon", "suv", "hatch", "sedan", "coupe"):
        sil = {"運動休旅": "suv", "性能鋼砲": "hatch", "房車": "sedan", "雙門跑車": "coupe"}.get(category, "wagon")

    req_url = req_item.get("official_url") or ""
    off_url = str(raw.get("official_url") or req_url).strip() or req_url
    ref_url = str(raw.get("ref_url") or req_url).strip() or req_url

    car = {
        "order": 1,
        "id": cid,
        "brand": brand,
        "brand_full": str(raw.get("brand_full") or f"{brand}（{raw.get('distributor') or '台灣總代理'}）"),
        "display_name": display_name,
        "model": str(raw.get("model") or f"{brand} {display_name}"),
        "model_code": str(raw.get("model_code") or "最新年式"),
        "recommended_by": str(req_item.get("submitter") or "匿名").strip() or "匿名",
        "category": category,
        "body_style": str(raw.get("body_style") or f"{category}（5門5座）"),
        "distributor": str(raw.get("distributor") or req_item.get("brand_hint") or "台灣總代理"),
        "origin": str(raw.get("origin") or "進口"),
        "status": status,
        "status_code": status_code,
        "price_wan": price_wan,
        "price_short": str(raw.get("price_short") or (f"NT${price_wan}萬" if price_wan is not None else "—")),
        "price_detail": str(raw.get("price_detail") or "—"),
        "powertrain_type": pt,
        "engine_spec": str(raw.get("engine_spec") or "—"),
        "displacement_cc": cc,
        "horsepower_ps": hp,
        "torque_kgm": torque,
        "power_detail": str(raw.get("power_detail") or "—"),
        "zero_to_hundred_s": to_num(raw.get("zero_to_hundred_s")),
        "zero_to_hundred_text": str(raw.get("zero_to_hundred_text") or "—"),
        "transmission": str(raw.get("transmission") or "—"),
        "drivetrain": str(raw.get("drivetrain") or "—"),
        "is_awd": bool(raw.get("is_awd")),
        "is_hybrid": bool(raw.get("is_hybrid")) or any(k in pt for k in ("油電", "Hybrid", "PHEV", "純電")),
        "has_adaptive_suspension": has_adap,
        "adaptive_suspension_code": adap_code,
        "adaptive_suspension_short": str(raw.get("adaptive_suspension_short") or ("標配電子懸吊" if has_adap else "無")),
        "adaptive_suspension_detail": str(raw.get("adaptive_suspension_detail") or "—"),
        "fuel_economy_kml": to_num(raw.get("fuel_economy_kml")),
        "fuel_economy_detail": str(raw.get("fuel_economy_detail") or "—"),
        "tax_annual_twd": tax_total,
        "tax_detail": tax_detail,
        "length_mm": length_mm,
        "width_mm": width_mm,
        "height_mm": height_mm,
        "wheelbase_mm": wheelbase_mm,
        "dimensions_text": str(raw.get("dimensions_text") or f"{length_mm:,} × {width_mm:,} × {height_mm:,} mm（軸距 {wheelbase_mm:,} mm）"),
        "weight_kg": weight_kg,
        "turning_radius_m": turning_m,
        "fuel_tank_l": to_num(raw.get("fuel_tank_l")),
        "cargo_std_l": cargo_std,
        "cargo_max_l": cargo_max,
        "cargo_detail": str(raw.get("cargo_detail") or "—"),
        "chassis_brakes": str(raw.get("chassis_brakes") or "—"),
        "tires_wheels": str(raw.get("tires_wheels") or "—"),
        "cockpit_tech": str(raw.get("cockpit_tech") or "—"),
        "safety_adas": str(raw.get("safety_adas") or "—"),
        "airbags_count": to_num(raw.get("airbags_count")),
        "has_hud": bool(raw.get("has_hud")),
        "has_360_cam": bool(raw.get("has_360_cam")),
        "silhouette": sil,
        "features": raw.get("features") if isinstance(raw.get("features"), list) and raw["features"] else [f"由 {req_item.get('submitter') or '訪客'} 提交並自動查證收錄"],
        "notes": str(raw.get("notes") or f"由雲端自動收錄引擎（{model_used}）依台灣總代理資料查證收錄。"),
        "user_pros": str(req_item.get("pros") or "").strip(),
        "user_cons": str(req_item.get("cons") or "").strip(),
        "official_url": off_url,
        "ref_url": ref_url,
        "sources": [
            {"url": req_url, "used_for": f"使用者提交之台灣總代理來源（雲端自動查證：{model_used}）"},
        ],
        "images": {
            "photo": local_ext or dim_svg_rel,
            "interior": local_int or "",
            "dim_svg": dim_svg_rel,
            "official_photo_url": off_photo_url,
            "official_interior_url": off_int_url,
        },
    }

    # Generate proportional dimension blueprint SVG
    svg_car = {
        **car,
        "horsepower_ps": hp if hp is not None else "—",
        "torque_kgm": torque if torque is not None else "—",
        "cargo_std_l": cargo_std if cargo_std is not None else "—",
        "cargo_max_l": cargo_max,
        "tires_wheels": car["tires_wheels"] or "原廠標配",
    }
    svg = make_dim_svg(svg_car).replace(">行李廂容積<", ">行李廂（標準–傾倒）<")
    os.makedirs(IMG_DIR, exist_ok=True)
    with open(os.path.join(IMG_DIR, f"{cid}_dim.svg"), "w", encoding="utf-8") as f:
        f.write(svg)

    return car


def bump_html_version_and_count(total_cars):
    tz_tw = timezone(timedelta(hours=8))
    ver = datetime.now(tz_tw).strftime("%Y%m%d-%H%M")
    for path in (INDEX_HTML, ADD_HTML):
        if not os.path.exists(path):
            continue
        html = open(path, "r", encoding="utf-8").read()
        html = re.sub(r"\?v=[0-9A-Za-z-]+", f"?v={ver}", html)
        if path == INDEX_HTML:
            html = re.sub(r'(<span class="tab-count" id="count-catalog">)\d+(</span>)', rf"\g<1>{total_cars}\g<2>", html)
            html = re.sub(r'(<span id="filter-summary">顯示全部 )\d+( 台候選車款</span>)', rf"\g<1>{total_cars}\g<2>", html)
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)


def sync_google_sheet_via_webhook():
    webhook_url = os.environ.get("SHEET_WEBHOOK_URL", "").strip()
    if not webhook_url:
        print("SHEET_WEBHOOK_URL not set; skipping automatic Google Sheet sync.")
        return
    secret = os.environ.get("SHEET_WEBHOOK_SECRET", "").strip()
    with open(DATA_JSON, "r", encoding="utf-8") as f:
        cars = json.load(f).get("cars") or []
    rows = [sync_mod.HEADERS]
    for i, c in enumerate(cars, start=2):
        rows.append(sync_mod.car_to_row(c, i))
    payload = {
        "secret": secret,
        "tab": os.environ.get("CAR_SHEET_TAB", "規格總表"),
        "rows": rows,
    }
    req = urllib.request.Request(
        webhook_url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = resp.read().decode("utf-8", errors="replace")[:300]
        print(f"Google Sheet webhook sync HTTP {resp.status}: {body}")


def sync_market_images():
    market_json_path = os.path.join(ROOT, "site", "data", "market.json")
    if not os.path.exists(market_json_path):
        return
    try:
        with open(market_json_path, "r", encoding="utf-8") as f:
            mdata = json.load(f)
    except Exception as e:
        print(f"Failed to read market.json: {e}", file=sys.stderr)
        return

    listings = mdata.get("listings") or []
    for it in listings:
        img_rel = it.get("image")
        src_url = it.get("image_source_url")
        if img_rel and src_url:
            clean_rel = img_rel.split("?")[0]
            dest_path = os.path.join(ROOT, "site", clean_rel)
            if not os.path.exists(dest_path) or os.path.getsize(dest_path) == 0:
                os.makedirs(os.path.dirname(dest_path), exist_ok=True)
                try:
                    req = urllib.request.Request(src_url, headers={
                        "User-Agent": UA,
                        "Referer": "https://sscars.com.tw/",
                        "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"
                    })
                    with urllib.request.urlopen(req, timeout=30) as resp, open(dest_path, "wb") as out_f:
                        out_f.write(resp.read())
                    print(f"  ✓ Downloaded {dest_path} ({os.path.getsize(dest_path)} bytes)")
                except Exception as e:
                    print(f"  ✗ Failed downloading {src_url}: {e}", file=sys.stderr)

        if "sscars" in it.get("id", "") and it.get("url"):
            try:
                page_req = urllib.request.Request(it["url"], headers={"User-Agent": UA})
                with urllib.request.urlopen(page_req, timeout=20) as p_resp:
                    html_text = p_resp.read().decode("utf-8", errors="ignore")
                found_imgs = re.findall(r'https://sscars\.com\.tw/wp-content/uploads/2026/12/[a-zA-Z0-9_-]+(?:-\d+x\d+)?\.jpg', html_text)
                seen = set()
                uniq_imgs = []
                for u in found_imgs:
                    clean_u = re.sub(r'-\d+x\d+\.jpg$', '.jpg', u)
                    if clean_u not in seen:
                        seen.add(clean_u)
                        uniq_imgs.append(clean_u)
                with open(os.path.join(ROOT, "site", "images", "market", "sscars_gallery.json"), "w", encoding="utf-8") as gf:
                    json.dump(uniq_imgs, gf, indent=2)
                for idx, u in enumerate(uniq_imgs[:6]):
                    c_path = os.path.join(ROOT, "site", "images", "market", f"sscars_cand_{idx}.jpg")
                    try:
                        r = urllib.request.Request(u, headers={"User-Agent": UA, "Referer": "https://sscars.com.tw/"})
                        with urllib.request.urlopen(r, timeout=20) as r_resp, open(c_path, "wb") as cf:
                            cf.write(r_resp.read())
                    except Exception as err:
                        pass
            except Exception as e:
                print(f"Failed fetching gallery for {it.get('id')}: {e}")


def cmd_run(max_items=3, dry_run=False, out_manifest="/tmp/ingested_requests.json"):
    sync_market_images()
    data = sync_mod.worker_api("GET", "/api/requests?status=pending")
    pending = data.get("requests") or []
    if not pending:
        print("No pending car requests found. Exiting cleanly.")
        with open(out_manifest, "w", encoding="utf-8") as f:
            json.dump([], f)
        return

    print(f"Found {len(pending)} pending car request(s); processing up to {max_items}...")
    ingested = []
    os.makedirs(RESEARCH_DIR, exist_ok=True)

    for req_item in pending[:max_items]:
        rid = req_item.get("id")
        print(f"\n--> Processing [{rid}] {req_item.get('official_title') or req_item.get('official_url')}")
        if dry_run:
            print("  [dry-run] Skipping Gemini API call and writes.")
            continue
        try:
            raw_car, model_used = call_gemini_research(req_item)
            car = normalize_car_record(raw_car, req_item, model_used)
            res_path = os.path.join(RESEARCH_DIR, f"{car['id']}.json")
            with open(res_path, "w", encoding="utf-8") as f:
                json.dump(car, f, ensure_ascii=False, indent=2)
            sync_mod.add_car_from_json(res_path)
            ingested.append({"req_id": rid, "car_id": car["id"], "title": f"{car['brand']} {car['display_name']}"})
            print(f"  ✓ Ingested {car['brand']} {car['display_name']} (susp={car['adaptive_suspension_code']}, cargo={car['cargo_std_l']}/{car['cargo_max_l']}L)")
        except Exception as e:
            print(f"  ✗ Failed to ingest {rid}: {e}", file=sys.stderr)

    with open(out_manifest, "w", encoding="utf-8") as f:
        json.dump(ingested, f, ensure_ascii=False, indent=2)

    if not dry_run and pending and not ingested:
        print("All pending requests failed to ingest; exiting with error so CI reports failure.", file=sys.stderr)
        sys.exit(1)

    if ingested:
        with open(DATA_JSON, "r", encoding="utf-8") as f:
            total = len(json.load(f).get("cars") or [])
        bump_html_version_and_count(total)
        try:
            sync_google_sheet_via_webhook()
        except Exception as e:
            print(f"  [warn] Google Sheet webhook sync failed (web update will still proceed): {e}", file=sys.stderr)


def cmd_mark_done_batch(manifest_path):
    if not os.path.exists(manifest_path):
        print("No manifest file found; nothing to mark done.")
        return
    items = json.load(open(manifest_path, "r", encoding="utf-8"))
    for it in items:
        sync_mod.mark_request_status(it["req_id"], status="done", car_id=it["car_id"])


def main():
    parser = argparse.ArgumentParser(description="Unattended Gemini Free Tier auto-ingestor for Car-compare")
    sub = parser.add_subparsers(dest="cmd", required=True)
    p_run = sub.add_parser("run", help="Fetch pending requests, research via Gemini, update repo & Sheet")
    p_run.add_argument("--max", type=int, default=3, help="Max requests per run")
    p_run.add_argument("--dry-run", action="store_true", help="Only inspect pending queue without calling Gemini")
    p_run.add_argument("--manifest", default="/tmp/ingested_requests.json", help="Output JSON manifest of ingested items")

    p_done = sub.add_parser("mark-done-batch", help="Mark ingested requests as done after git push")
    p_done.add_argument("manifest", help="Path to ingested manifest JSON")

    args = parser.parse_args()
    if args.cmd == "run":
        cmd_run(max_items=args.max, dry_run=args.dry_run, out_manifest=args.manifest)
    elif args.cmd == "mark-done-batch":
        cmd_mark_done_batch(args.manifest)


if __name__ == "__main__":
    main()
