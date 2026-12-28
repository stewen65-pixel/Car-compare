#!/usr/bin/env python3
"""
Deterministic 4-dealership used-car patrol for Car-compare (0-cost GitHub Actions).

Replaces Antigravity /automation scheduled conversations so twice-daily checks
(10:00 / 17:00 Asia/Taipei) run silently on GitHub Actions without spawning new
AI chat threads or relying on LLM guesswork.

Dealerships scanned:
  1. 小施汽車 (sscars.com.tw)       — Vehica WP JSON API
  2. 阿慈車庫 (twgc91.com)          — Vehica WP JSON API
  3. 杰運汽車 (jwincar.com.tw)      — Paginated POST HTML + detail verification
  4. 兩千好車 (2000car.tw)          — Paginated HTML

Usage:
  python3 scripts/market_scan.py [--dry-run] [--keep-delisted] [--summary-out /tmp/summary.md]
"""

import argparse
import html as html_mod
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARS_JSON = os.path.join(ROOT, "site", "data", "cars.json")
MARKET_JSON = os.path.join(ROOT, "site", "data", "market.json")
MARKET_JS = os.path.join(ROOT, "site", "data", "market.js")
MARKET_IMG_DIR = os.path.join(ROOT, "site", "images", "market")
HTML_FILES = [
    os.path.join(ROOT, "site", "index.html"),
    os.path.join(ROOT, "site", "add.html"),
    os.path.join(ROOT, "site", "market.html"),
]

TZ_TW = timezone(timedelta(hours=8))
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)

# Color mapping for newly discovered cars
COLOR_MAP = [
    ("消光深灰", "#4b5563"), ("水泥灰", "#8e979e"), ("灰", "#6b7280"),
    ("黑", "#22252a"), ("白", "#f2f2ef"), ("銀", "#c0c5ce"),
    ("紅", "#c0392b"), ("藍", "#2563eb"), ("綠", "#15803d"),
    ("黃", "#eab308"), ("橘", "#ea580c"), ("棕", "#78350f"),
]

# Reference MSRP fallback by candidate_id
DEFAULT_MSRP = {
    "volkswagen-golf-gti": 159.8,
    "vw-golf-r-variant": 220.8,
    "vw-passat": 197.8,
    "skoda-octavia-combi-rs": 161.8,
    "skoda-superb-combi": 186.8,
    "bmw-320i-touring-m-racing": 264.0,
    "audi-a4-avant-40-tfsi-s-line": 253.0,
    "subaru-wrx-ts-wagon-2-4-es": 189.8,
    "mazda-cx60": 171.9,
    "toyota-gr-yaris": 199.0,
    "focus-wagon-st": 158.9,
    "focus-wagon-stline": 99.9,
}

CANDIDATE_LABELS = {
    "volkswagen-golf-gti": "Golf GTI / R",
    "vw-golf-r-variant": "Golf R Variant",
    "vw-passat": "Passat Variant",
    "skoda-octavia-combi-rs": "Octavia Combi RS",
    "skoda-superb-combi": "Superb Combi 2.0 4x4",
    "bmw-320i-touring-m-racing": "BMW 3 Series Touring",
    "audi-a4-avant-40-tfsi-s-line": "Audi A4 Avant",
    "subaru-wrx-ts-wagon-2-4-es": "WRX tS Wagon",
    "mazda-cx60": "MAZDA CX-60 33T",
    "toyota-gr-yaris": "GR YARIS",
    "focus-wagon-st": "Focus ST X Wagon",
    "focus-wagon-stline": "Focus Wagon ST-Line Vignale",
}

TRACKED_MAKES = [
    "volkswagen", "ford", "skoda", "bmw", "audi", "subaru", "mazda", "toyota"
]


def norm_url(url: str) -> str:
    if not url:
        return ""
    return urllib.parse.unquote(url.strip()).rstrip("/").lower()


def strip_html(s: str) -> str:
    if not s:
        return ""
    return re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def fetch_text(url: str, data=None, referer=None, timeout=25):
    uas = [UA, "Mozilla/5.0"]
    last_code = -1
    for attempt, ua in enumerate(uas):
        headers = {"User-Agent": ua}
        if referer:
            headers["Referer"] = referer
        req = urllib.request.Request(url, data=data, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.status, resp.read().decode("utf-8", "ignore")
        except urllib.error.HTTPError as e:
            last_code = e.code
            if e.code in (404, 410):
                return e.code, ""
        except Exception as e:
            if attempt == len(uas) - 1:
                print(f"  [warn] fetch error {url}: {e}", file=sys.stderr)
    return last_code, ""


def parse_price_wan(raw) -> float | None:
    if raw is None:
        return None
    if isinstance(raw, (int, float)):
        v = float(raw)
        return round(v / 10000.0, 2) if v > 5000 else round(v, 2)
    s = str(raw).strip()
    m_wan = re.search(r"(\d+(?:\.\d+)?)\s*萬", s)
    if m_wan:
        v = float(m_wan.group(1))
        if 10 <= v <= 1000:
            return round(v, 2)
    m_num = re.search(r"[\$NT\s]*([\d,]{5,9})", s)
    if m_num:
        v = int(m_num.group(1).replace(",", ""))
        if 100000 <= v <= 10000000:
            return round(v / 10000.0, 2)
    return None


def parse_year(text: str) -> int | None:
    m = re.search(r"\b(20[0-2]\d)\b", text or "")
    return int(m.group(1)) if m else None


def parse_mileage(raw) -> int | None:
    if raw is None:
        return None
    s = str(raw).replace(",", "")
    m_w = re.search(r"(\d+(?:\.\d+)?)\s*[wW萬]", s)
    if m_w:
        return int(round(float(m_w.group(1)) * 10000))
    m_k = re.search(r"(\d{3,6})\s*(?:km|KM|公里)?", s)
    if m_k:
        v = int(m_k.group(1))
        if 100 <= v <= 500000:
            return v
    return None


def detect_color(text: str):
    for name, hex_code in COLOR_MAP:
        if name in (text or ""):
            return name, hex_code
    return "未標示", "#6b7280"


def slugify_id(prefix: str, title: str, url: str) -> str:
    raw = f"{prefix}-{title}"
    slug = re.sub(r"[^a-z0-9]+", "-", raw.lower()).strip("-")
    if len(slug) > 48:
        slug = slug[:48].rstrip("-")
    # Ensure uniqueness with short url hash if needed
    tail = re.sub(r"[^a-z0-9]+", "", urllib.parse.unquote(url).rstrip("/").split("/")[-1].lower())[-6:]
    if tail and tail not in slug:
        slug = f"{slug}-{tail}"
    return slug


def match_candidate(title: str, active_ids: set[str]) -> tuple[str | None, str | None]:
    """
    Strict candidate matcher: target trim or higher-performance trim of same body style.
    Excludes lower trims, wrong body styles, and sold/reserved tags.
    """
    t = title or ""
    low = t.lower()
    if any(bad in t for bad in ("已售出", "已收訂", "已成交", "已下架", "已預訂")):
        return None, None

    # 1. VW Golf R Variant (must check before Golf GTI / 5D R)
    if "vw-golf-r-variant" in active_ids:
        if "golf" in low and "variant" in low and re.search(r"\b(8r|7\.?5r|7r|r)\b", low):
            if "r-line" not in low and "r line" not in low:
                return "vw-golf-r-variant", CANDIDATE_LABELS["vw-golf-r-variant"]

    # 2. VW Golf GTI / 5D Golf R
    if "volkswagen-golf-gti" in active_ids:
        if "golf" in low and "variant" not in low:
            if "gti" in low:
                return "volkswagen-golf-gti", CANDIDATE_LABELS["volkswagen-golf-gti"]
            if re.search(r"golf\s*(?:8\.?5?|7\.?5?)?\s*r\b", low) and "r-line" not in low and "r line" not in low:
                return "volkswagen-golf-gti", CANDIDATE_LABELS["volkswagen-golf-gti"]

    # 3. VW Passat 430 TSI R-Line Performance (Variant only, 380/400/430/R-Line Performance)
    if "vw-passat" in active_ids:
        if "passat" in low and "variant" in low:
            if any(k in low for k in ("430", "380", "400", "r-line performance")):
                return "vw-passat", CANDIDATE_LABELS["vw-passat"]

    # 4. Skoda Octavia Combi RS
    if "skoda-octavia-combi-rs" in active_ids:
        if "octavia" in low and "combi" in low and re.search(r"\brs\b", low):
            return "skoda-octavia-combi-rs", CANDIDATE_LABELS["skoda-octavia-combi-rs"]

    # 5. Skoda Superb Combi 2.0 TSI 4x4 SportPlus / L&K / 280
    if "skoda-superb-combi" in active_ids:
        if "superb" in low and "combi" in low:
            if any(k in low for k in ("sportplus", "sportline", "4x4", "280", "l&k")):
                return "skoda-superb-combi", CANDIDATE_LABELS["skoda-superb-combi"]

    # 6. BMW 3 Series Touring (320i M Sport/M Racing, 330i, M340i, M3; exclude 318i & Sedan)
    if "bmw-320i-touring-m-racing" in active_ids:
        if ("touring" in low or "g21" in low) and "318" not in low:
            if any(k in low for k in ("m340i", "330i", "m3 touring")):
                return "bmw-320i-touring-m-racing", CANDIDATE_LABELS["bmw-320i-touring-m-racing"]
            if "320i" in low and any(k in low for k in ("m sport", "m racing", "racing")):
                return "bmw-320i-touring-m-racing", CANDIDATE_LABELS["bmw-320i-touring-m-racing"]

    # 7. Audi A4 Avant 40 TFSI S line / 45 TFSI quattro S line / S4 Avant / RS 4 Avant
    if "audi-a4-avant-40-tfsi-s-line" in active_ids:
        if "avant" in low:
            if any(k in low for k in ("rs4", "rs 4", "s4 avant")):
                return "audi-a4-avant-40-tfsi-s-line", CANDIDATE_LABELS["audi-a4-avant-40-tfsi-s-line"]
            if "a4" in low and ("45" in low or "s line" in low or "s-line" in low):
                return "audi-a4-avant-40-tfsi-s-line", CANDIDATE_LABELS["audi-a4-avant-40-tfsi-s-line"]

    # 8. Subaru WRX tS Wagon 2.4 ES (exclude GT-S & Sedan)
    if "subaru-wrx-ts-wagon-2-4-es" in active_ids:
        if "wrx" in low and "wagon" in low and re.search(r"\bts\b", low) and "gt-s" not in low:
            return "subaru-wrx-ts-wagon-2-4-es", CANDIDATE_LABELS["subaru-wrx-ts-wagon-2-4-es"]

    # 9. Mazda CX-60 33T AWD (exclude 25S)
    if "mazda-cx60" in active_ids:
        if ("cx-60" in low or "cx60" in low) and "33t" in low:
            return "mazda-cx60", CANDIDATE_LABELS["mazda-cx60"]

    # 10. Toyota GR Yaris (exclude regular Yaris / Yaris Cross)
    if "toyota-gr-yaris" in active_ids:
        if "gr yaris" in low or "gr-yaris" in low:
            return "toyota-gr-yaris", CANDIDATE_LABELS["toyota-gr-yaris"]

    # 11. Ford Focus Wagon ST (must be Wagon + ST, NOT ST-Line)
    if "focus-wagon-st" in active_ids:
        if "focus" in low and "wagon" in low and "st-line" not in low and "st line" not in low:
            if re.search(r"\bst\b", low):
                return "focus-wagon-st", CANDIDATE_LABELS["focus-wagon-st"]

    # 12. Ford Focus Wagon ST-Line Vignale (must be Wagon + Vignale)
    if "focus-wagon-stline" in active_ids:
        if "focus" in low and "wagon" in low and "vignale" in low:
            return "focus-wagon-stline", CANDIDATE_LABELS["focus-wagon-stline"]

    return None, None


# ── Dealership Scanners ──────────────────────────────────────────────

def scan_vehica_dealer(dealer_name: str, base_url: str):
    """Scan Vehica-based dealer (小施汽車 / 阿慈車庫) via WP JSON API."""
    st_tot, txt_tot = fetch_text(f"{base_url}/wp-json/vehica/v1/cars?limit=1")
    total_scanned = 0
    if st_tot == 200:
        try:
            total_scanned = int(json.loads(txt_tot).get("resultsCount") or 0)
        except Exception:
            pass

    items_by_url = {}
    ok_requests = 0
    for make in TRACKED_MAKES:
        st, txt = fetch_text(f"{base_url}/wp-json/vehica/v1/cars?make={make}&limit=100")
        if st != 200:
            continue
        ok_requests += 1
        try:
            payload = json.loads(txt)
        except Exception:
            continue
        for r in payload.get("results") or []:
            url = (r.get("url") or "").strip()
            if not url:
                continue
            name = strip_html(r.get("name") or "")
            desc = strip_html(r.get("description") or "")
            attrs = {}
            price_wan = None
            mileage_km = None
            year = parse_year(name)
            color_txt = name
            for a in r.get("attributes") or []:
                aname = a.get("name") or ""
                dv = a.get("displayValue")
                if isinstance(dv, dict):
                    dv_str = " ".join(str(v) for v in dv.values())
                elif isinstance(dv, list):
                    dv_str = " ".join(
                        str(x.get("name") if isinstance(x, dict) else x) for x in dv
                    )
                else:
                    dv_str = str(dv or "")
                attrs[aname] = dv_str
                if ("價" in aname or a.get("type") == "price") and price_wan is None:
                    price_wan = parse_price_wan(dv_str)
                if "里程" in aname and mileage_km is None:
                    mileage_km = parse_mileage(dv_str)
                if "年" in aname and year is None:
                    year = parse_year(dv_str)
                if "色" in aname:
                    color_txt = dv_str
            if mileage_km is None:
                mileage_km = parse_mileage(desc)

            # Extract first image URL from API response if present
            img_url = ""
            for key in ("featuredImage", "image", "thumbnail"):
                val = r.get(key)
                if isinstance(val, str) and val.startswith("http"):
                    img_url = val
                    break
                if isinstance(val, dict):
                    for k2 in ("url", "large", "full", "medium"):
                        if isinstance(val.get(k2), str) and val[k2].startswith("http"):
                            img_url = val[k2]
                            break
                    if img_url:
                        break
            if not img_url and isinstance(r.get("gallery"), list) and r["gallery"]:
                g0 = r["gallery"][0]
                if isinstance(g0, str) and g0.startswith("http"):
                    img_url = g0
                elif isinstance(g0, dict) and g0.get("url"):
                    img_url = g0["url"]

            color, color_hex = detect_color(color_txt)
            items_by_url[norm_url(url)] = {
                "dealer": dealer_name,
                "url": url,
                "title": name,
                "price_wan": price_wan,
                "year": year,
                "mileage_km": mileage_km,
                "color": color,
                "color_hex": color_hex,
                "desc": desc,
                "image_url": img_url,
            }

    return {
        "ok": ok_requests >= 4 and (total_scanned > 0 or len(items_by_url) > 0),
        "scanned": total_scanned or len(items_by_url),
        "items": items_by_url,
    }


def scan_jwincar():
    """Scan 杰運汽車 paginated POST listings, split cleanly by <div class="row item">."""
    items_by_url = {}
    total_pages = 1
    seen_pkeys = set()
    ok_pages = 0

    for page in range(1, 55):
        if page > total_pages and page > 1:
            break
        body = urllib.parse.urlencode({"Page": page}).encode("utf-8")
        st, txt = fetch_text("https://www.jwincar.com.tw/p1_buy.php", data=body)
        if st != 200 or not txt:
            continue
        ok_pages += 1
        if page == 1:
            m_tot = re.search(r"共(\d+)頁", txt)
            if m_tot:
                total_pages = min(int(m_tot.group(1)), 50)

        blocks = txt.split('<div class="row item">')[1:]
        if not blocks:
            break
        for block in blocks:
            m_pk = re.search(r"p1_buy_detail\.php\?detail_PKey=(\d+)", block)
            if not m_pk:
                continue
            pk = m_pk.group(1)
            seen_pkeys.add(pk)
            url = f"https://www.jwincar.com.tw/p1_buy_detail.php?detail_PKey={pk}"

            m_st = re.search(r"車輛狀態</span><b[^>]*>(.*?)</b>", block, re.S)
            status_str = strip_html(m_st.group(1)) if m_st else ""
            if status_str != "在庫":
                continue

            m_title = re.search(r'<h2[^>]*class="title"[^>]*>(.*?)</h2>', block, re.S)
            title = strip_html(m_title.group(1)) if m_title else ""
            if not title:
                continue

            m_price = re.search(r'<p[^>]*class="red"[^>]*>.*?(\d+(?:\.\d+)?)\s*萬</p>', block, re.S)
            price_wan = round(float(m_price.group(1)), 2) if m_price else None
            m_year = re.search(r"年份</span>\s*(20\d{2})", block)
            year = int(m_year.group(1)) if m_year else parse_year(title)
            m_km = re.search(r"里程數</span>\s*([\d,]+)", block)
            mileage_km = int(m_km.group(1).replace(",", "")) if m_km else None
            m_img = re.search(r'src="([^"]*Upload/publish/[^"]+)"', block)
            img_url = ""
            if m_img:
                raw_src = m_img.group(1)
                img_url = raw_src if raw_src.startswith("http") else f"https://www.jwincar.com.tw/{raw_src.lstrip('/')}"
            color, color_hex = detect_color(title)
            items_by_url[norm_url(url)] = {
                "dealer": "杰運汽車",
                "url": url,
                "title": title,
                "price_wan": price_wan,
                "year": year,
                "mileage_km": mileage_km,
                "color": color,
                "color_hex": color_hex,
                "desc": title,
                "image_url": img_url,
            }

    return {
        "ok": ok_pages >= 1 and len(seen_pkeys) > 0,
        "scanned": len(seen_pkeys),
        "items": items_by_url,
    }


def scan_2000car():
    """Scan 兩千好車 paginated inventory by carloopblock containers."""
    items_by_url = {}
    ok_pages = 0
    total_cards = 0

    for page in range(1, 10):
        url = "https://www.2000car.tw/usedcar/" if page == 1 else f"https://www.2000car.tw/usedcar/page/{page}/"
        st, txt = fetch_text(url)
        if st != 200 or not txt:
            break
        ok_pages += 1
        blocks = txt.split("carloopblock")[1:]
        if not blocks:
            break
        page_found = 0
        for blk in blocks:
            m_url = re.search(r'href="(https://www\.2000car\.tw/car/[^"]+)"', blk)
            m_title = re.search(r'<h2[^>]*class="[^"]*elementor-heading-title[^"]*"[^>]*>(.*?)</h2>', blk, re.S)
            if not m_url or not m_title:
                continue
            car_url = m_url.group(1).strip()
            title = strip_html(m_title.group(1))
            if not title or "©" in title:
                continue
            page_found += 1
            total_cards += 1
            m_img = re.search(r'src="(https://www\.2000car\.tw/wp-content/uploads/[^"]+)"', blk)
            color, color_hex = detect_color(title)
            items_by_url[norm_url(car_url)] = {
                "dealer": "兩千好車",
                "url": car_url,
                "title": title,
                "price_wan": None,
                "year": parse_year(title),
                "mileage_km": None,
                "color": color,
                "color_hex": color_hex,
                "desc": "",
                "image_url": m_img.group(1) if m_img else "",
            }
        if page_found == 0:
            break

    return {
        "ok": ok_pages >= 1 and total_cards > 0,
        "scanned": total_cards,
        "items": items_by_url,
    }


def _unwrap_next_img(raw_url: str, base: str) -> str:
    if not raw_url:
        return ""
    u = html_mod.unescape(raw_url)
    if "/_next/image" in u:
        qs = urllib.parse.parse_qs(urllib.parse.urlsplit(u).query)
        if qs.get("url"):
            return qs["url"][0]
    return urllib.parse.urljoin(base, u)


def scan_fulltrust():
    """Scan 福川車業 (fulltrust.com.tw) available-only listings (?sold=exclude)."""
    items_by_url = {}
    ok_pages = 0
    total_cards = 0

    for page in range(1, 10):
        url = (
            "https://fulltrust.com.tw/for-sale-vehicles?sold=exclude"
            if page == 1
            else f"https://fulltrust.com.tw/for-sale-vehicles?sold=exclude&p={page}"
        )
        st, txt = fetch_text(url)
        if st != 200 or not txt:
            break
        ok_pages += 1
        matches = list(re.finditer(r'<a[^>]+href="(/for-sale-vehicles/[^"?#]+)"[^>]*>(.*?)</a>', txt, re.S))
        page_new = 0
        for m in matches:
            slug_path = m.group(1).strip()
            car_url = f"https://fulltrust.com.tw{slug_path}"
            nurl = norm_url(car_url)
            if nurl in items_by_url:
                continue
            card_html = m.group(2)
            card_txt = strip_html(card_html)
            if not card_txt or "已售出" in card_txt or "已收訂" in card_txt:
                continue
            p_m = re.search(r"\$\s*([\d,]+)", card_txt)
            price_wan = round(int(p_m.group(1).replace(",", "")) / 10000.0, 2) if p_m else None
            km_m = re.search(r"([\d,]+)\s*公里", card_txt)
            mileage_km = int(km_m.group(1).replace(",", "")) if km_m else None
            yr_m = re.search(r"\b(20\d{2}|199\d)\b", card_txt)
            year = int(yr_m.group(1)) if yr_m else None
            img_m = re.search(r'src="([^"]+)"', card_html)
            img_url = _unwrap_next_img(img_m.group(1), "https://fulltrust.com.tw") if img_m else ""
            # Extract clean title (remove leading number/brand/location and trailing specs)
            title = re.sub(r"^\d+\s+", "", card_txt)
            title = re.sub(r"\s+[\d,]+\s*公里.*$", "", title).strip()
            color, color_hex = detect_color(card_txt)
            items_by_url[nurl] = {
                "dealer": "福川車業",
                "url": car_url,
                "title": title,
                "price_wan": price_wan,
                "year": year,
                "mileage_km": mileage_km,
                "color": color,
                "color_hex": color_hex,
                "desc": card_txt,
                "image_url": img_url,
            }
            page_new += 1
            total_cards += 1
        if page_new == 0:
            break

    return {
        "ok": ok_pages >= 1 and total_cards > 0,
        "scanned": total_cards,
        "items": items_by_url,
    }


def scan_piopro():
    """Scan 鑫總汽車 (piopro.com.tw/car-list?page=N)."""
    items_by_url = {}
    ok_pages = 0
    total_cards = 0

    for page in range(1, 25):
        url = f"https://piopro.com.tw/car-list?page={page}"
        st, txt = fetch_text(url)
        if st != 200 or not txt:
            break
        ok_pages += 1
        # Only parse main card-list (before recommended sections)
        main_section = txt.split('<div class="card-list-wrap">', 1)
        if len(main_section) < 2:
            break
        chunk = main_section[1].split("</ul>", 1)[0]
        blocks = chunk.split('<li class="card-list__item">')[1:]
        if not blocks:
            break
        page_new = 0
        for blk in blocks:
            m_href = re.search(r'href="(car/show/[^"]+)"', blk)
            if not m_href:
                continue
            car_url = f"https://piopro.com.tw/{m_href.group(1).lstrip('/')}"
            nurl = norm_url(car_url)
            if nurl in items_by_url:
                continue
            if re.search(r"已售出|已收訂|已成交", blk):
                continue
            m_brand = re.search(r'class="card-brand"[^>]*>(.*?)</p>', blk, re.S)
            m_title = re.search(r'class="card-title"[^>]*>(.*?)</h3>', blk, re.S)
            brand = strip_html(m_brand.group(1)) if m_brand else ""
            raw_title = strip_html(m_title.group(1)) if m_title else ""
            m_yr = re.search(r"<dt>年式</dt>\s*<dd>(.*?)</dd>", blk, re.S)
            year = int(re.search(r"(20\d{2})", m_yr.group(1)).group(1)) if (m_yr and re.search(r"(20\d{2})", m_yr.group(1))) else None
            m_km = re.search(r"<dt>公里數</dt>\s*<dd>(.*?)</dd>", blk, re.S)
            km_str = re.sub(r"[^\d]", "", m_km.group(1)) if m_km else ""
            mileage_km = int(km_str) if km_str else None
            m_p = re.search(r"<dt>價格</dt>\s*<dd>(.*?)</dd>", blk, re.S)
            price_wan = parse_price_wan(strip_html(m_p.group(1))) if m_p else None
            m_img = re.search(r'<img[^>]+src="([^"]+)"', blk)
            img_url = html_mod.unescape(m_img.group(1)) if m_img else ""

            full_title = f"{year or ''} {brand} {raw_title}".strip()
            # PioPro card titles omit "Touring" for BMW 3-Series; check detail <title> for BMW 3-series candidates
            if brand.upper() == "BMW" and re.search(r"\b(320i|330i|m340i|m3)\b", raw_title, re.I):
                dst, dtxt = fetch_text(car_url)
                if dst == 200 and dtxt:
                    tm = re.search(r"<title>(.*?)</title>", dtxt, re.S)
                    if tm:
                        full_title = strip_html(tm.group(1)).split("｜")[0].strip()

            color, color_hex = detect_color(full_title)
            items_by_url[nurl] = {
                "dealer": "鑫總汽車",
                "url": car_url,
                "title": full_title,
                "price_wan": price_wan,
                "year": year,
                "mileage_km": mileage_km,
                "color": color,
                "color_hex": color_hex,
                "desc": full_title,
                "image_url": img_url,
            }
            page_new += 1
            total_cards += 1
        if page_new == 0:
            break

    return {
        "ok": ok_pages >= 1 and total_cards > 0,
        "scanned": total_cards,
        "items": items_by_url,
    }


# ── Live HTML Verification (Anti-False-Alarm Guardrail) ──────────────

def verify_live_page(dealer: str, url: str):
    """
    Fetch the listing's live detail page directly to verify:
      - exists (not 404 / 410 / 520 / sold)
      - exact displayed price_wan
      - exterior photo URL (if needed)
    """
    st, txt = fetch_text(url)
    if st in (404, 410, 520) or not txt:
        return {"alive": False, "price_wan": None, "image_url": ""}

    if dealer in ("阿慈車庫", "小施汽車"):
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", txt, re.S)
        if h1 and strip_html(h1.group(1)) == "404":
            return {"alive": False, "price_wan": None, "image_url": ""}
        if re.search(r"<title>[^<]*找不到頁面|Page not found|404", txt, re.I):
            return {"alive": False, "price_wan": None, "image_url": ""}
        p_m = re.search(r"vehica-car-price[^>]*>(.*?)</div>", txt, re.S)
        price_wan = parse_price_wan(strip_html(p_m.group(1))) if p_m else None
        og_img = re.search(r'property="og:image"\s+content="([^"]+)"', txt)
        img_url = og_img.group(1) if og_img else ""
        sold = bool(re.search(r"已售出|已收訂|已成交", strip_html(h1.group(1)) if h1 else ""))
        return {"alive": not sold, "price_wan": price_wan, "image_url": img_url}

    if dealer == "杰運汽車":
        if "查無此車" in txt or "已售出" in txt[:5000]:
            return {"alive": False, "price_wan": None, "image_url": ""}
        st_m = re.search(r"車輛狀態.{0,120}", txt, re.S)
        st_txt = strip_html(st_m.group(0)) if st_m else ""
        if "在庫" not in st_txt:
            return {"alive": False, "price_wan": None, "image_url": ""}
        # Look for network promo price near 網路價/售價
        p_m = re.search(r"(?:網路(?:優惠)?價|售價)[^0-9]{0,40}(\d+(?:\.\d+)?)\s*萬", strip_html(txt))
        price_wan = round(float(p_m.group(1)), 2) if p_m else None
        img_m = re.search(r'(https?://(?:www\.jwincar\.com\.tw/Upload/publish|photo\.8891\.com\.tw)/[^"\']+\.(?:jpg|jpeg|png|webp))', txt, re.I)
        img_url = img_m.group(1) if img_m else ""
        return {"alive": True, "price_wan": price_wan, "image_url": img_url}

    if dealer == "福川車業":
        if re.search(r"<title>[^<]*404|找不到", txt, re.I):
            return {"alive": False, "price_wan": None, "image_url": ""}
        # Check main section before recommended cars for 已售出
        main_txt = strip_html(txt.split("相關車款", 1)[0] if "相關車款" in txt else txt[:20000])
        if re.search(r"已售出|已收訂|已成交", main_txt[:4000]):
            return {"alive": False, "price_wan": None, "image_url": ""}
        p_m = re.search(r"\$\s*([\d,]{6,})", main_txt)
        price_wan = round(int(p_m.group(1).replace(",", "")) / 10000.0, 2) if p_m else None
        og_img = re.search(r'property="og:image"[^>]+content="([^"]+)"', txt)
        img_url = _unwrap_next_img(og_img.group(1), "https://fulltrust.com.tw") if og_img else ""
        return {"alive": True, "price_wan": price_wan, "image_url": img_url}

    if dealer == "鑫總汽車":
        if re.search(r"<title>[^<]*404|找不到", txt, re.I) or "已售出" in txt[:6000]:
            return {"alive": False, "price_wan": None, "image_url": ""}
        p_m = re.search(r"(\d+(?:\.\d+)?)\s*萬", strip_html(txt[:12000]))
        price_wan = round(float(p_m.group(1)), 2) if p_m else None
        img_m = re.search(r'(https://(?:firebasestorage\.googleapis\.com|ucar-tw\.storage\.googleapis\.com)/[^\s"\'<>]+)', txt)
        img_url = html_mod.unescape(img_m.group(1)) if img_m else ""
        return {"alive": True, "price_wan": price_wan, "image_url": img_url}

    # 兩千好車
    if "已售出" in txt[:8000] or "找不到" in txt[:3000]:
        return {"alive": False, "price_wan": None, "image_url": ""}
    p_m = re.search(r"(\d+(?:\.\d+)?)\s*萬", strip_html(txt[:15000]))
    price_wan = round(float(p_m.group(1)), 2) if p_m else None
    og_img = re.search(r'property="og:image"\s+content="([^"]+)"', txt)
    img_url = og_img.group(1) if og_img else ""
    return {"alive": True, "price_wan": price_wan, "image_url": img_url}


def download_image(img_url: str, dest_path: str, referer: str = "") -> bool:
    if not img_url or not img_url.startswith("http"):
        return False
    headers = {
        "User-Agent": UA,
        "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
    }
    if referer:
        headers["Referer"] = referer
    req = urllib.request.Request(img_url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = resp.read()
        if len(data) < 10000:
            return False
        # Validate magic bytes (JPEG, PNG, WEBP)
        if not (data[:3] == b"\xff\xd8\xff" or data[:8] == b"\x89PNG\r\n\x1a\n" or (data[:4] == b"RIFF" and data[8:12] == b"WEBP")):
            return False
        os.makedirs(os.path.dirname(dest_path), exist_ok=True)
        with open(dest_path, "wb") as f:
            f.write(data)
        return True
    except Exception as e:
        print(f"  [warn] image download failed {img_url}: {e}", file=sys.stderr)
        return False


def update_html_badges(active_count: int, total_count: int, ver: str):
    for path in HTML_FILES:
        if not os.path.exists(path):
            continue
        txt = open(path, encoding="utf-8").read()
        txt = re.sub(r"市面二手車（\d+）", f"市面二手車（{active_count}）", txt)
        txt = re.sub(r'id="market-count-tab">\d+<', f'id="market-count-tab">{total_count}<', txt)
        txt = re.sub(r"顯示全部 \d+ 輛追蹤紀錄", f"顯示全部 {total_count} 輛追蹤紀錄", txt)
        txt = re.sub(r"\?v=2026\d{4}-\d{4}", f"?v={ver}", txt)
        open(path, "w", encoding="utf-8").write(txt)


def notify_webhook(market_data: dict, events: dict):
    url = os.environ.get("MARKET_WEBHOOK_URL", "").strip()
    secret = os.environ.get("MARKET_WEBHOOK_SECRET", "").strip()
    if not url:
        return
    payload = {
        "secret": secret,
        "updated_at": market_data["meta"]["updated_at"],
        "listings": market_data["listings"],
        "events": events,
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": UA},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            print(f"  ✓ Webhook sync ok: HTTP {resp.status}")
    except Exception as e:
        print(f"  [warn] Webhook sync failed: {e}", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="Scan & print diff without writing files")
    ap.add_argument("--summary-out", default="", help="Write Markdown patrol summary to this file")
    args = ap.parse_args()

    now_tw = datetime.now(TZ_TW)
    today = now_tw.strftime("%Y-%m-%d")
    now_str = now_tw.strftime("%Y-%m-%d %H:%M")
    ver_str = now_tw.strftime("%Y%m%d-%H%M")

    cars_data = json.load(open(CARS_JSON, encoding="utf-8"))
    cars = cars_data["cars"]
    active_ids = {c["id"] for c in cars}
    msrp_by_id = {c["id"]: c.get("price_wan") or DEFAULT_MSRP.get(c["id"], 160.0) for c in cars}

    market_data = json.load(open(MARKET_JSON, encoding="utf-8"))
    old_listings = market_data["listings"]

    print(f"[{now_str}] Scanning 6 dealerships for {len(active_ids)} candidate models...")
    scans = {
        "小施汽車": scan_vehica_dealer("小施汽車", "https://sscars.com.tw"),
        "阿慈車庫": scan_vehica_dealer("阿慈車庫", "https://www.twgc91.com"),
        "杰運汽車": scan_jwincar(),
        "兩千好車": scan_2000car(),
        "福川車業": scan_fulltrust(),
        "鑫總汽車": scan_piopro(),
    }
    for dname, res in scans.items():
        print(f"  - {dname}: ok={res['ok']}, scanned={res['scanned']}, fetched={len(res['items'])}")

    events = {
        "new_listings": [],
        "price_drops": [],
        "delisted": [],
        "restored": [],
    }
    changed = False

    existing_urls = set()
    updated_listings = []

    # 1. Check all existing tracked listings (NEVER delete sold/delisted history!)
    for item in old_listings:
        dealer = item.get("dealer", "")
        nurl = norm_url(item.get("url", ""))
        existing_urls.add(nurl)
        scan = scans.get(dealer)

        if not scan or not scan["ok"]:
            # Dealer temporarily unreachable — keep unchanged
            updated_listings.append(item)
            continue

        live = scan["items"].get(nurl)
        if live:
            # Restored if previously marked delisted
            if item.get("status") != "在庫":
                item["status"] = "在庫"
                item.pop("delisted_at", None)
                events["restored"].append(f"{dealer} {item['trim']}")
                changed = True

            # Check price changes (double-verify live HTML before recording any drop!)
            live_p = live.get("price_wan")
            old_p = item.get("price_wan")
            if live_p and old_p and live_p < old_p - 0.05:
                v = verify_live_page(dealer, item["url"])
                if v["alive"] and v["price_wan"] and v["price_wan"] < old_p - 0.05:
                    drop = round(old_p - v["price_wan"], 2)
                    item["prev_price_wan"] = old_p
                    item["price_wan"] = v["price_wan"]
                    item["price_drop"] = True
                    item["price_drop_wan"] = drop
                    item["price_dropped_at"] = today
                    events["price_drops"].append(
                        f"{dealer} {item['trim']}：{old_p}萬 → {v['price_wan']}萬（降 {drop}萬）"
                    )
                    changed = True
            elif live_p and old_p and live_p > old_p + 0.05:
                v = verify_live_page(dealer, item["url"])
                if v["alive"] and v["price_wan"] and abs(v["price_wan"] - live_p) < 0.05:
                    item["price_wan"] = v["price_wan"]
                    item.pop("price_drop", None)
                    item.pop("prev_price_wan", None)
                    item.pop("price_drop_wan", None)
                    item.pop("price_dropped_at", None)
                    changed = True

            updated_listings.append(item)
        else:
            # Already marked 已下架 — preserve as-is for depreciation tracking
            if item.get("status") == "已下架":
                updated_listings.append(item)
                continue
            # Missing from dealer list — double-verify direct URL before marking 已下架
            v = verify_live_page(dealer, item["url"])
            if not v["alive"]:
                item["status"] = "已下架"
                item["delisted_at"] = today
                events["delisted"].append(f"{dealer} {item['trim']}（已標記下架，保留紀錄）")
                changed = True
            updated_listings.append(item)

    # 2. Discover new matching listings across all 6 dealers
    dealer_prefix = {
        "小施汽車": "sscars",
        "阿慈車庫": "twgc91",
        "杰運汽車": "jwincar",
        "兩千好車": "2000car",
        "福川車業": "fulltrust",
        "鑫總汽車": "piopro",
    }
    existing_ids = {x["id"] for x in updated_listings}

    for dealer, scan in scans.items():
        if not scan["ok"]:
            continue
        for nurl, live in scan["items"].items():
            if nurl in existing_urls:
                continue
            cand_id, cand_label = match_candidate(live["title"], active_ids)
            if not cand_id:
                continue
            # Double-verify detail page
            v = verify_live_page(dealer, live["url"])
            if not v["alive"]:
                continue
            price_wan = v["price_wan"] or live["price_wan"]
            if not price_wan:
                continue
            cid = slugify_id(dealer_prefix[dealer], live["title"], live["url"])
            while cid in existing_ids:
                cid += "-2"
            existing_ids.add(cid)

            img_src = v["image_url"] or live["image_url"]
            img_rel = f"images/market/{cid}.jpg"
            img_dest = os.path.join(ROOT, "site", img_rel)
            if not args.dry_run and img_src:
                ok_img = download_image(img_src, img_dest, referer=live["url"])
                if not ok_img:
                    img_rel = ""
            elif args.dry_run:
                img_rel = img_rel if img_src else ""

            new_entry = {
                "id": cid,
                "recorded_at": today,
                "dealer": dealer,
                "candidate_model": cand_label,
                "candidate_id": cand_id,
                "trim": live["title"],
                "year": live["year"] or now_tw.year,
                "price_wan": price_wan,
                "price_note": "",
                "msrp_wan": msrp_by_id.get(cand_id, 160.0),
                "mileage_km": live["mileage_km"] or 0,
                "color": live["color"],
                "color_hex": live["color_hex"],
                "condition": f"{dealer}在庫實車（自動巡檢收錄）",
                "mods": "詳見車行原頁面",
                "has_mods": False,
                "has_warranty": "保固" in (live.get("desc") or ""),
                "status": "在庫",
                "url": live["url"],
                "image": img_rel,
                "image_source_url": img_src,
            }
            updated_listings.insert(0, new_entry)
            events["new_listings"].append(f"{dealer} {live['title']}（{price_wan}萬）")
            changed = True

    active_cnt = len([x for x in updated_listings if x.get("status") == "在庫"])
    delisted_cnt = len(updated_listings) - active_cnt

    # Build summary
    lines = [
        f"## 🚗 六家中古車行定時巡檢報告（{now_str}）",
        "",
        f"- **掃描車行**：小施汽車 ({scans['小施汽車']['scanned']})、阿慈車庫 ({scans['阿慈車庫']['scanned']})、杰運汽車 ({scans['杰運汽車']['scanned']})、兩千好車 ({scans['兩千好車']['scanned']})、福川車業 ({scans['福川車業']['scanned']})、鑫總汽車 ({scans['鑫總汽車']['scanned']})",
        f"- **目前追蹤**：在庫 **{active_cnt}** 輛／歷史已下架保留 **{delisted_cnt}** 輛（共 {len(updated_listings)} 輛）",
        f"- **新上架**：{len(events['new_listings'])} 輛｜**降價**：{len(events['price_drops'])} 輛｜**新下架（已保留）**：{len(events['delisted'])} 輛",
        "",
    ]
    for label, key in [("🆕 新上架", "new_listings"), ("🔻 確認降價", "price_drops"), ("🏷️ 已下架（保留紀錄）", "delisted"), ("🔄 恢復在庫", "restored")]:
        if events[key]:
            lines.append(f"### {label}")
            for msg in events[key]:
                lines.append(f"- {msg}")
            lines.append("")
    if not changed:
        lines.append("✅ 本次巡檢無異動（無新車、無降價、無下架）。")

    summary_md = "\n".join(lines)
    print("\n" + summary_md)

    if args.summary_out:
        with open(args.summary_out, "w", encoding="utf-8") as f:
            f.write(summary_md + "\n")
    gh_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if gh_summary:
        with open(gh_summary, "a", encoding="utf-8") as f:
            f.write(summary_md + "\n")

    if args.dry_run:
        print("\n[dry-run] No files modified.")
        return

    if not changed:
        print("\nNo data changes — skipping file writes and commit.")
        return

    # Update metadata & save
    active_cand_ids = {x["candidate_id"] for x in updated_listings if x.get("status") == "在庫"}
    market_data["meta"]["updated_at"] = now_str
    market_data["meta"]["dealerships"] = [
        {"name": "小施汽車", "url": "https://sscars.com.tw/search/?current-page=1&sort-by=newest", "scanned": scans["小施汽車"]["scanned"]},
        {"name": "阿慈車庫", "url": "https://www.twgc91.com/search/?current-page=1&sort-by=newest", "scanned": scans["阿慈車庫"]["scanned"]},
        {"name": "杰運汽車", "url": "https://www.jwincar.com.tw/p1_buy.php", "scanned": scans["杰運汽車"]["scanned"]},
        {"name": "兩千好車", "url": "https://www.2000car.tw/usedcar/", "scanned": scans["兩千好車"]["scanned"]},
        {"name": "福川車業", "url": "https://fulltrust.com.tw/for-sale-vehicles?sold=exclude", "scanned": scans["福川車業"]["scanned"]},
        {"name": "鑫總汽車", "url": "https://piopro.com.tw/car-list", "scanned": scans["鑫總汽車"]["scanned"]},
    ]
    market_data["meta"]["tracked_candidate_ids"] = [c["id"] for c in cars]
    market_data["meta"]["zero_inventory_models"] = [
        c["display_name"] for c in cars if c["id"] not in active_cand_ids
    ]
    market_data["listings"] = updated_listings

    with open(MARKET_JSON, "w", encoding="utf-8") as f:
        json.dump(market_data, f, ensure_ascii=False, indent=2)
    with open(MARKET_JS, "w", encoding="utf-8") as f:
        f.write("// Auto-generated market listings data\nwindow.MARKET_DATA = ")
        json.dump(market_data, f, ensure_ascii=False, indent=2)
        f.write(";\n")

    update_html_badges(active_cnt, len(updated_listings), ver_str)
    notify_webhook(market_data, events)
    print(f"\n✓ Updated market.json / market.js (active={active_cnt}, delisted={delisted_cnt}) and HTML cache-busters.")


if __name__ == "__main__":
    main()
