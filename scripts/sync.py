#!/usr/bin/env python3
"""
Two-way sync between Google Sheets ('規格總表'), Cloudflare Worker ('car-compare-api'),
and the Car Comparison Web App (matching Tent-compare's latest automation workflow).

Usage:
  python3 scripts/sync.py push        # Push local site/data/cars.json -> Google Sheet '規格總表'
  python3 scripts/sync.py pull        # Pull latest rows from Google Sheet '規格總表' -> update web app
  python3 scripts/sync.py inbox       # List pending add-car requests from Cloudflare Worker KV
  python3 scripts/sync.py mark-done <req_id> --car-id <id>
  python3 scripts/sync.py notes       # List cloud-synced pros/cons notes
  python3 scripts/sync.py delete-note <car_id> <note_id>
  python3 scripts/sync.py fetch-page <url> [--out /tmp/page.html]
  python3 scripts/sync.py download-image <url> --out <filename>
  python3 scripts/sync.py add-car <json_path>
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.request
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_JSON = os.path.join(ROOT, "site", "data", "cars.json")
DATA_JS = os.path.join(ROOT, "site", "data", "cars.js")
IMG_DIR = os.path.join(ROOT, "site", "images")
CONFIG_PATH = os.path.join(ROOT, ".sheet-config.json")
WORKER_CONFIG_PATH = os.path.join(ROOT, ".worker-config.json")


DEFAULT_WORKER_URL = "https://car-compare-api.stewen65.workers.dev"


def load_worker_config():
    url = os.environ.get("CAR_WORKER_URL", "").rstrip("/")
    token = os.environ.get("CAR_WORKER_ADMIN_TOKEN", "")
    if os.path.exists(WORKER_CONFIG_PATH):
        with open(WORKER_CONFIG_PATH, "r", encoding="utf-8") as f:
            cfg = json.load(f)
            url = (cfg.get("worker_url") or cfg.get("api_base") or url).rstrip("/")
            token = cfg.get("admin_token") or token
    if not url:
        url = DEFAULT_WORKER_URL
    return url, token


def worker_api(method, path, body=None, admin=False):
    base, token = load_worker_config()
    headers = {"User-Agent": "car-compare-sync/1.0"}
    if admin:
        if not token:
            raise RuntimeError("Missing admin_token in .worker-config.json or CAR_WORKER_ADMIN_TOKEN")
        headers["X-Admin-Token"] = token
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(f"{base}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


def load_sheet_config():
    sid = os.environ.get("CAR_SPREADSHEET_ID", "")
    tab = os.environ.get("CAR_SHEET_TAB", "規格總表")
    if os.path.exists(CONFIG_PATH):
        with open(CONFIG_PATH, "r", encoding="utf-8") as f:
            cfg = json.load(f)
            sid = cfg.get("spreadsheet_id", sid)
            tab = cfg.get("sheet_tab", tab)
    return sid, tab


SPREADSHEET_ID, SHEET_TAB = load_sheet_config()

HEADERS = [
    "id",                      # 0  A
    "品牌",                    # 1  B
    "車款名稱（頂規）",        # 2  C
    "年式 / 代碼",             # 3  D
    "販售狀態",                # 4  E
    "車身型式",                # 5  F
    "台灣總代理 / 經銷商",     # 6  G
    "產地",                    # 7  H
    "推薦人",                  # 8  I
    "外觀圖預覽",              # 9  J  -> =IF(EXT_COL<>"",IMAGE(EXT_COL),"")
    "內裝圖預覽",              # 10 K  -> =IF(INT_COL<>"",IMAGE(INT_COL),"")
    "建議售價 (萬)",           # 11 L
    "建議售價明細",            # 12 M
    "動力型式",                # 13 N
    "引擎規格",                # 14 O
    "排氣量 (c.c.)",           # 15 P
    "最大馬力 (ps)",           # 16 Q
    "最大扭力 (kg-m)",         # 17 R
    "動力輸出明細",            # 18 S
    "0-100 km/h (秒)",         # 19 T
    "變速箱",                  # 20 U
    "驅動方式",                # 21 V
    "四輪驅動",                # 22 W
    "電子懸吊",                # 23 X
    "電子懸吊明細",            # 24 Y
    "平均油耗 (km/L)",         # 25 Z
    "油耗與能效等級",          # 26 AA
    "年度稅金合計 (元)",       # 27 AB
    "稅金明細",                # 28 AC
    "車長 (mm)",               # 29 AD
    "車寬 (mm)",               # 30 AE
    "車高 (mm)",               # 31 AF
    "軸距 (mm)",               # 32 AG
    "車身尺碼 (mm)",           # 33 AH
    "空車重 (kg)",             # 34 AI
    "最小迴轉半徑 (m)",        # 35 AJ
    "行李廂標準 (L)",          # 36 AK
    "行李廂傾倒最大 (L)",      # 37 AL
    "行李廂容積明細",          # 38 AM
    "懸吊與煞車底盤",          # 39 AN
    "輪胎與鋁圈規格",          # 40 AO
    "座艙與科技配備",          # 41 AP
    "主被動安全與氣囊",        # 42 AQ
    "氣囊數",                  # 43 AR
    "優點筆記",                # 44 AS
    "缺點筆記",                # 45 AT
    "補充說明",                # 46 AU
    "台灣總代理官方連結",      # 47 AV
    "官方型錄 / 規配表連結",   # 48 AW
    "外觀圖網址",              # 49 AX
    "內裝圖網址",              # 50 AY
]


def col_letter(idx):
    """Convert 0-based column index to A1 column letters (0->A, 25->Z, 26->AA)."""
    out = ""
    n = idx
    while True:
        out = chr(ord("A") + (n % 26)) + out
        n = n // 26 - 1
        if n < 0:
            break
    return out


EXT_URL_COL = col_letter(HEADERS.index("外觀圖網址"))
INT_URL_COL = col_letter(HEADERS.index("內裝圖網址"))
EXT_IMG_IDX = HEADERS.index("外觀圖預覽")
INT_IMG_IDX = HEADERS.index("內裝圖預覽")


def run_gsheets(args):
    cmd = ["gsheets"] + args
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        sys.stderr.write(f"gsheets failed ({res.returncode}): {' '.join(cmd)}\n")
        sys.stderr.write(res.stdout + "\n" + res.stderr + "\n")
        sys.exit(res.returncode)
    return res.stdout


def get_sheets_map():
    out = run_gsheets(["readonly", "list-sheets", SPREADSHEET_ID, "--json"])
    data = json.loads(out)
    sheets = data if isinstance(data, list) else data.get("sheets", [])
    result = {}
    for s in sheets:
        title = s.get("title") or s.get("properties", {}).get("title")
        sid = s.get("id") if "id" in s else (s.get("sheetId") if "sheetId" in s else s.get("sheet_id", s.get("properties", {}).get("sheetId")))
        if title is not None:
            result[title] = sid
    return result


def adaptive_status_label(c):
    code = c.get("adaptive_suspension_code")
    if code == "standard" or c.get("has_adaptive_suspension"):
        return f"標配（{c.get('adaptive_suspension_short', '電子懸吊').replace('標配 ', '')}）"
    if code == "optional":
        return c.get("adaptive_suspension_short") or "選配（非標配）"
    return c.get("adaptive_suspension_short") or "無"


def car_to_row(c, row_num):
    imgs = c.get("images", {})
    return [
        c.get("id", ""),
        c.get("brand", ""),
        c.get("display_name", ""),
        c.get("model_code", ""),
        c.get("status", ""),
        c.get("category", ""),
        c.get("distributor", ""),
        c.get("origin", ""),
        c.get("recommended_by", "Stewen"),
        f'=IF({EXT_URL_COL}{row_num}<>"",IMAGE({EXT_URL_COL}{row_num}),"")',
        f'=IF({INT_URL_COL}{row_num}<>"",IMAGE({INT_URL_COL}{row_num}),"")',
        "" if c.get("price_wan") is None else c.get("price_wan"),
        c.get("price_detail", ""),
        c.get("powertrain_type", ""),
        c.get("engine_spec", ""),
        "" if c.get("displacement_cc") is None else c.get("displacement_cc"),
        "" if c.get("horsepower_ps") is None else c.get("horsepower_ps"),
        "" if c.get("torque_kgm") is None else c.get("torque_kgm"),
        c.get("power_detail", ""),
        "" if c.get("zero_to_hundred_s") is None else c.get("zero_to_hundred_s"),
        c.get("transmission", ""),
        c.get("drivetrain", ""),
        "是" if c.get("is_awd") else "否",
        adaptive_status_label(c),
        c.get("adaptive_suspension_detail", ""),
        "" if c.get("fuel_economy_kml") is None else c.get("fuel_economy_kml"),
        c.get("fuel_economy_detail", ""),
        "" if c.get("tax_annual_twd") is None else c.get("tax_annual_twd"),
        c.get("tax_detail", ""),
        "" if c.get("length_mm") is None else c.get("length_mm"),
        "" if c.get("width_mm") is None else c.get("width_mm"),
        "" if c.get("height_mm") is None else c.get("height_mm"),
        "" if c.get("wheelbase_mm") is None else c.get("wheelbase_mm"),
        c.get("dimensions_text", ""),
        "" if c.get("weight_kg") is None else c.get("weight_kg"),
        "" if c.get("turning_radius_m") is None else c.get("turning_radius_m"),
        "" if c.get("cargo_std_l") is None else c.get("cargo_std_l"),
        "" if c.get("cargo_max_l") is None else c.get("cargo_max_l"),
        c.get("cargo_detail", ""),
        c.get("chassis_brakes", ""),
        c.get("tires_wheels", ""),
        c.get("cockpit_tech", ""),
        c.get("safety_adas", ""),
        "" if c.get("airbags_count") is None else c.get("airbags_count"),
        c.get("user_pros", ""),
        c.get("user_cons", ""),
        c.get("notes", ""),
        c.get("official_url", ""),
        c.get("ref_url", ""),
        imgs.get("official_photo_url", ""),
        imgs.get("official_interior_url", ""),
    ]


def push_to_sheet():
    if not SPREADSHEET_ID:
        raise RuntimeError("Missing spreadsheet_id in .sheet-config.json or CAR_SPREADSHEET_ID")
    with open(DATA_JSON, "r", encoding="utf-8") as f:
        payload = json.load(f)
    cars = payload["cars"]

    sheets = get_sheets_map()
    if SHEET_TAB not in sheets:
        if len(sheets) == 1:
            first_title, first_id = next(iter(sheets.items()))
            print(f"Renaming default sheet '{first_title}' (sheetId={first_id}) -> '{SHEET_TAB}'...")
            run_gsheets(["mutate", "rename-sheet", SPREADSHEET_ID, "--sheet-id", str(first_id), "--title", SHEET_TAB])
            sheets = get_sheets_map()
        else:
            print(f"Creating sheet tab '{SHEET_TAB}'...")
            run_gsheets(["mutate", "add-sheet", SPREADSHEET_ID, "--title", SHEET_TAB])
            sheets = get_sheets_map()

    sheet_id = sheets[SHEET_TAB]
    print(f"Target sheet '{SHEET_TAB}' (sheetId={sheet_id}), writing {len(cars)} cars ({len(HEADERS)} columns)...")

    rows = [HEADERS]
    for i, c in enumerate(cars, start=2):
        rows.append(car_to_row(c, i))

    num_rows = len(rows)
    num_cols = len(HEADERS)

    resize_req = [
        {
            "updateSheetProperties": {
                "properties": {
                    "sheetId": sheet_id,
                    "gridProperties": {
                        "rowCount": max(40, num_rows + 20),
                        "columnCount": max(54, num_cols + 3),
                        "frozenRowCount": 1,
                        "frozenColumnCount": 3,
                    },
                },
                "fields": "gridProperties.rowCount,gridProperties.columnCount,gridProperties.frozenRowCount,gridProperties.frozenColumnCount",
            }
        }
    ]
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump({"requests": resize_req}, tf, ensure_ascii=False)
        resize_path = tf.name
    try:
        run_gsheets(["mutate", "raw-batch", SPREADSHEET_ID, "-f", resize_path])
    finally:
        os.unlink(resize_path)

    end_col = col_letter(num_cols - 1)
    run_gsheets(["mutate", "clear", SPREADSHEET_ID, f"'{SHEET_TAB}'!A1:{end_col}{max(40, num_rows + 20)}"])

    batch_ops = [
        {"op": "write", "range": f"'{SHEET_TAB}'!A1", "data": rows}
    ]
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump(batch_ops, tf, ensure_ascii=False)
        batch_path = tf.name
    try:
        run_gsheets(["mutate", "batch", SPREADSHEET_ID, "-f", batch_path])
    finally:
        os.unlink(batch_path)

    col_widths = [
        155, 110, 235, 165, 155, 95, 175, 130, 95,      # A..I
        195, 195,                                        # J..K image previews
        95, 240, 120, 240, 95, 95, 95, 230,              # L..S
        95, 200, 190, 75, 195, 290,                      # T..Y (incl. 電子懸吊)
        95, 220, 105, 200,                               # Z..AC
        85, 85, 85, 85, 210, 85, 95,                     # AD..AJ
        105, 120, 260,                                   # AK..AM (標準 + 傾倒最大 + 明細)
        280, 210, 320, 320, 75, 220, 220, 280,           # AN..AU
        240, 240, 200, 200,                              # AV..AY
    ]

    fmt_reqs = [
        {
            "repeatCell": {
                "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": 1, "startColumnIndex": 0, "endColumnIndex": num_cols},
                "cell": {
                    "userEnteredFormat": {
                        "backgroundColor": {"red": 0.141, "green": 0.259, "blue": 0.212},
                        "horizontalAlignment": "CENTER",
                        "verticalAlignment": "MIDDLE",
                        "wrapStrategy": "WRAP",
                        "textFormat": {"foregroundColor": {"red": 1, "green": 1, "blue": 1}, "bold": True, "fontSize": 10},
                    }
                },
                "fields": "userEnteredFormat(backgroundColor,horizontalAlignment,verticalAlignment,wrapStrategy,textFormat)",
            }
        },
        {
            "repeatCell": {
                "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": num_rows, "startColumnIndex": 0, "endColumnIndex": num_cols},
                "cell": {
                    "userEnteredFormat": {
                        "verticalAlignment": "TOP",
                        "wrapStrategy": "WRAP",
                        "textFormat": {"fontSize": 10},
                    }
                },
                "fields": "userEnteredFormat(verticalAlignment,wrapStrategy,textFormat)",
            }
        },
        {
            "repeatCell": {
                "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": num_rows, "startColumnIndex": EXT_IMG_IDX, "endColumnIndex": INT_IMG_IDX + 1},
                "cell": {
                    "userEnteredFormat": {
                        "horizontalAlignment": "CENTER",
                        "verticalAlignment": "MIDDLE",
                        "backgroundColor": {"red": 1, "green": 1, "blue": 1},
                    }
                },
                "fields": "userEnteredFormat(horizontalAlignment,verticalAlignment,backgroundColor)",
            }
        },
        {
            "updateDimensionProperties": {
                "range": {"sheetId": sheet_id, "dimension": "ROWS", "startIndex": 0, "endIndex": 1},
                "properties": {"pixelSize": 42},
                "fields": "pixelSize",
            }
        },
        {
            "updateDimensionProperties": {
                "range": {"sheetId": sheet_id, "dimension": "ROWS", "startIndex": 1, "endIndex": num_rows},
                "properties": {"pixelSize": 135},
                "fields": "pixelSize",
            }
        },
        {
            "updateBorders": {
                "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": num_rows, "startColumnIndex": 0, "endColumnIndex": num_cols},
                "top": {"style": "SOLID", "color": {"red": 0.85, "green": 0.83, "blue": 0.79}},
                "bottom": {"style": "SOLID", "color": {"red": 0.85, "green": 0.83, "blue": 0.79}},
                "left": {"style": "SOLID", "color": {"red": 0.85, "green": 0.83, "blue": 0.79}},
                "right": {"style": "SOLID", "color": {"red": 0.85, "green": 0.83, "blue": 0.79}},
                "innerHorizontal": {"style": "SOLID", "color": {"red": 0.88, "green": 0.86, "blue": 0.82}},
                "innerVertical": {"style": "SOLID", "color": {"red": 0.90, "green": 0.89, "blue": 0.86}},
            }
        },
    ]

    for r_idx in range(1, num_rows):
        if r_idx % 2 == 0:
            fmt_reqs.append({
                "repeatCell": {
                    "range": {"sheetId": sheet_id, "startRowIndex": r_idx, "endRowIndex": r_idx + 1, "startColumnIndex": 0, "endColumnIndex": EXT_IMG_IDX},
                    "cell": {"userEnteredFormat": {"backgroundColor": {"red": 0.976, "green": 0.969, "blue": 0.949}}},
                    "fields": "userEnteredFormat.backgroundColor",
                }
            })
            fmt_reqs.append({
                "repeatCell": {
                    "range": {"sheetId": sheet_id, "startRowIndex": r_idx, "endRowIndex": r_idx + 1, "startColumnIndex": INT_IMG_IDX + 1, "endColumnIndex": num_cols},
                    "cell": {"userEnteredFormat": {"backgroundColor": {"red": 0.976, "green": 0.969, "blue": 0.949}}},
                    "fields": "userEnteredFormat.backgroundColor",
                }
            })

    for col_i, px in enumerate(col_widths[:num_cols]):
        fmt_reqs.append({
            "updateDimensionProperties": {
                "range": {"sheetId": sheet_id, "dimension": "COLUMNS", "startIndex": col_i, "endIndex": col_i + 1},
                "properties": {"pixelSize": px},
                "fields": "pixelSize",
            }
        })

    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump({"requests": fmt_reqs}, tf, ensure_ascii=False)
        fmt_path = tf.name
    try:
        run_gsheets(["mutate", "raw-batch", SPREADSHEET_ID, "-f", fmt_path])
    finally:
        os.unlink(fmt_path)

    print(f"Successfully pushed {len(cars)} cars ({num_cols} columns) to Google Sheet tab '{SHEET_TAB}'!")


def download_image_if_needed(url, prefix):
    if not url or not url.startswith("http"):
        return None
    ext = ".jpg"
    m = re.search(r"\.(png|jpg|jpeg|webp)(?:\?|$)", url, re.I)
    if m:
        ext = "." + m.group(1).lower().replace("jpeg", "jpg")
    h = hashlib.md5(url.encode("utf-8")).hexdigest()[:8]
    fname = f"{prefix}_{h}{ext}"
    fpath = os.path.join(IMG_DIR, fname)
    if os.path.exists(fpath) and os.path.getsize(fpath) > 500:
        return f"images/{fname}"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = resp.read()
        if len(data) > 500:
            with open(fpath, "wb") as f:
                f.write(data)
            return f"images/{fname}"
    except Exception as e:
        print(f"  Warning: could not download {url}: {e}")
    return url


def to_num(val):
    if val is None or val == "":
        return None
    m = re.search(r"[\d.]+", str(val).replace(",", ""))
    if not m:
        return None
    n = float(m.group(0))
    return int(n) if n.is_integer() else n


def slugify(text, idx):
    s = re.sub(r"[^a-zA-Z0-9]+", "-", str(text).lower()).strip("-")
    return s or f"car-{idx}"


def pull_from_sheet(download_images=True):
    if not SPREADSHEET_ID:
        raise RuntimeError("Missing spreadsheet_id in .sheet-config.json or CAR_SPREADSHEET_ID")
    existing_map = {}
    existing_meta = {}
    if os.path.exists(DATA_JSON):
        with open(DATA_JSON, "r", encoding="utf-8") as f:
            old = json.load(f)
            existing_meta = old.get("meta", {})
            for c in old.get("cars", []):
                existing_map[c["id"]] = c

    end_col = col_letter(len(HEADERS) - 1)
    out = run_gsheets(["readonly", "read", SPREADSHEET_ID, f"'{SHEET_TAB}'!A1:{end_col}200", "--json"])
    rows = json.loads(out)
    if not rows or len(rows) < 2:
        print(f"No data rows found in '{SHEET_TAB}'.")
        return

    head = [str(c).strip() for c in rows[0]]
    idx_map = {h: i for i, h in enumerate(head)}

    def cell(r, col_name):
        i = idx_map.get(col_name)
        if i is None or i >= len(r):
            return ""
        return str(r[i]).strip()

    cars = []
    for row_i, r in enumerate(rows[1:], start=1):
        if not any(str(c).strip() for c in r):
            continue
        brand = cell(r, "品牌")
        name = cell(r, "車款名稱（頂規）")
        if not name and not brand:
            continue

        cid = cell(r, "id") or slugify(f"{brand}-{name}", row_i)
        old = existing_map.get(cid, {})
        old_imgs = old.get("images", {})

        status = cell(r, "販售狀態") or old.get("status", "販售中")
        if any(k in status for k in ["停產", "完售", "下架"]):
            status_code = "discontinued"
        elif "改款" in status or "預售" in status:
            status_code = "updated"
        else:
            status_code = "active"

        ext_url = cell(r, "外觀圖網址") or old_imgs.get("official_photo_url", "")
        int_url = cell(r, "內裝圖網址") or old_imgs.get("official_interior_url", "")

        if ext_url and ext_url == old_imgs.get("official_photo_url") and old_imgs.get("photo"):
            local_photo = old_imgs["photo"]
        elif ext_url and download_images:
            local_photo = download_image_if_needed(ext_url, f"{cid}_ext") or ext_url
        else:
            local_photo = old_imgs.get("photo") or ext_url

        if int_url and int_url == old_imgs.get("official_interior_url") and old_imgs.get("interior"):
            local_int = old_imgs["interior"]
        elif int_url and download_images:
            local_int = download_image_if_needed(int_url, f"{cid}_int") or int_url
        else:
            local_int = old_imgs.get("interior") or int_url

        awd_val = cell(r, "四輪驅動")
        is_awd = awd_val in ("是", "TRUE", "true", "Yes", "yes")
        pt_type = cell(r, "動力型式") or old.get("powertrain_type", "汽油渦輪")
        is_hybrid = any(k in pt_type for k in ["油電", "Hybrid", "PHEV", "純電"])
        price_wan = to_num(cell(r, "建議售價 (萬)"))

        adap_txt = cell(r, "電子懸吊")
        if adap_txt:
            if adap_txt.startswith("標配") or adap_txt in ("是", "有", "TRUE", "true"):
                has_adap = True
                adap_code = "standard"
            elif "選配" in adap_txt:
                has_adap = False
                adap_code = "optional"
            else:
                has_adap = False
                adap_code = "none"
        else:
            has_adap = bool(old.get("has_adaptive_suspension", False))
            adap_code = old.get("adaptive_suspension_code", "standard" if has_adap else "none")

        cargo_std = to_num(cell(r, "行李廂標準 (L)") or cell(r, "行李廂容積 (L)"))
        cargo_max = to_num(cell(r, "行李廂傾倒最大 (L)")) or old.get("cargo_max_l")

        entry = {
            **old,
            "order": row_i,
            "id": cid,
            "brand": brand or old.get("brand", "—"),
            "brand_full": old.get("brand_full") or f"{brand}（{cell(r, '台灣總代理 / 經銷商')}）",
            "display_name": name or old.get("display_name", cid),
            "model_code": cell(r, "年式 / 代碼") or "—",
            "recommended_by": cell(r, "推薦人") or old.get("recommended_by", "Stewen"),
            "status": status,
            "status_code": status_code,
            "category": cell(r, "車身型式") or old.get("category", "旅行車"),
            "distributor": cell(r, "台灣總代理 / 經銷商") or old.get("distributor", "—"),
            "origin": cell(r, "產地") or old.get("origin", "—"),
            "price_wan": price_wan,
            "price_short": old.get("price_short") or (f"NT${price_wan}萬" if price_wan is not None else "—"),
            "price_detail": cell(r, "建議售價明細") or "—",
            "powertrain_type": pt_type,
            "engine_spec": cell(r, "引擎規格") or "—",
            "displacement_cc": to_num(cell(r, "排氣量 (c.c.)")),
            "horsepower_ps": to_num(cell(r, "最大馬力 (ps)")),
            "torque_kgm": to_num(cell(r, "最大扭力 (kg-m)")),
            "power_detail": cell(r, "動力輸出明細") or "—",
            "zero_to_hundred_s": to_num(cell(r, "0-100 km/h (秒)")),
            "transmission": cell(r, "變速箱") or "—",
            "drivetrain": cell(r, "驅動方式") or "—",
            "is_awd": is_awd,
            "is_hybrid": is_hybrid,
            "has_adaptive_suspension": has_adap,
            "adaptive_suspension_code": adap_code,
            "adaptive_suspension_short": adap_txt or old.get("adaptive_suspension_short", "—"),
            "adaptive_suspension_detail": cell(r, "電子懸吊明細") or old.get("adaptive_suspension_detail", "—"),
            "fuel_economy_kml": to_num(cell(r, "平均油耗 (km/L)")),
            "fuel_economy_detail": cell(r, "油耗與能效等級") or "—",
            "tax_annual_twd": to_num(cell(r, "年度稅金合計 (元)")),
            "tax_detail": cell(r, "稅金明細") or "—",
            "length_mm": to_num(cell(r, "車長 (mm)")),
            "width_mm": to_num(cell(r, "車寬 (mm)")),
            "height_mm": to_num(cell(r, "車高 (mm)")),
            "wheelbase_mm": to_num(cell(r, "軸距 (mm)")),
            "dimensions_text": cell(r, "車身尺碼 (mm)") or "—",
            "weight_kg": to_num(cell(r, "空車重 (kg)")),
            "turning_radius_m": to_num(cell(r, "最小迴轉半徑 (m)")),
            "cargo_std_l": cargo_std,
            "cargo_max_l": cargo_max,
            "cargo_detail": cell(r, "行李廂容積明細") or "—",
            "chassis_brakes": cell(r, "懸吊與煞車底盤") or "—",
            "tires_wheels": cell(r, "輪胎與鋁圈規格") or "—",
            "cockpit_tech": cell(r, "座艙與科技配備") or "—",
            "safety_adas": cell(r, "主被動安全與氣囊") or "—",
            "airbags_count": to_num(cell(r, "氣囊數")),
            "user_pros": cell(r, "優點筆記"),
            "user_cons": cell(r, "缺點筆記"),
            "notes": cell(r, "補充說明"),
            "official_url": cell(r, "台灣總代理官方連結"),
            "ref_url": cell(r, "官方型錄 / 規配表連結"),
            "images": {
                **old_imgs,
                "photo": local_photo,
                "interior": local_int,
                "official_photo_url": ext_url,
                "official_interior_url": int_url,
            },
        }
        cars.append(entry)

    tz_tw = timezone(timedelta(hours=8))
    public_meta = {k: v for k, v in existing_meta.items() if k not in ("spreadsheet_id", "spreadsheet_url", "sheet_tab")}
    payload = {
        "meta": {
            **public_meta,
            "title": "車輛候選清單｜台灣總代理頂規規格與比較",
            "updated_at": datetime.now(tz_tw).strftime("%Y-%m-%d %H:%M"),
            "count": len(cars),
        },
        "cars": cars,
    }

    with open(DATA_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    with open(DATA_JS, "w", encoding="utf-8") as f:
        f.write("// Auto-generated by scripts/sync.py\nwindow.CAR_DATA = ")
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write(";\n")

    print(f"Pulled {len(cars)} cars from Google Sheet '{SHEET_TAB}' -> updated site/data/cars.json & cars.js!")


def list_inbox_requests(status="pending"):
    data = worker_api("GET", f"/api/requests?status={status}")
    items = data.get("requests") or []
    if not items:
        print(f"目前沒有 status={status} 的新增車款申請。")
        return
    print(f"找到 {len(items)} 筆（status={status}）車款申請：")
    for it in items:
        title = it.get("official_title") or it.get("brand_hint") or it.get("host") or "(未抓取標題)"
        print(f"  [{it.get('id')}] ({it.get('status')}) {title}")
        print(f"    總代理網址: {it.get('official_url', '')}")
        print(f"    推薦人: {it.get('submitter', '—')} | 時間: {(it.get('submitted_at') or '')[:16]}")
        if it.get("tw_trim_note") or it.get("pros") or it.get("cons"):
            print(f"    備註: 編成/價={it.get('tw_trim_note', '')} | 優={it.get('pros', '')} | 缺={it.get('cons', '')}")


def mark_request_status(req_id, status="done", car_id=""):
    payload = {"status": status}
    if car_id:
        payload["car_id"] = car_id
    res = worker_api("PATCH", f"/api/requests/{req_id}", body=payload, admin=True)
    print(f"已更新申請 {req_id} -> {res.get('request', {}).get('status')}")


def list_cloud_notes():
    data = worker_api("GET", "/api/notes")
    notes_map = data.get("notes") or {}
    if not notes_map:
        print("目前雲端尚無訪客新增的優缺點筆記。")
        return
    total = sum(len(v) for v in notes_map.values())
    print(f"目前雲端共有 {total} 則訪客優缺點筆記（涵蓋 {len(notes_map)} 台車）：")
    for cid, arr in notes_map.items():
        print(f"  [{cid}]")
        for n in arr:
            tag = "優點" if n.get("type") == "pro" else "缺點"
            print(f"    - ({n.get('id')}) [{tag}] {n.get('author')}: {n.get('text')}")


def delete_cloud_note(car_id, note_id):
    worker_api("DELETE", f"/api/notes/{car_id}/{note_id}", admin=True)
    print(f"已刪除雲端筆記 {car_id}/{note_id}")


def fetch_page_summary(url, out_path=""):
    ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    req = urllib.request.Request(url, headers={"User-Agent": ua})
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read()
        html = raw.decode("utf-8", errors="replace")
    if out_path:
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(html)
    title_m = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    title = re.sub(r"\s+", " ", title_m.group(1)).strip() if title_m else ""
    imgs = sorted(set(re.findall(r'https?://[^\s"\'<>\\]+?\.(?:jpg|jpeg|png|webp)(?:\?[^\s"\'<>\\]*)?', html, re.I)))
    print(f"HTTP 200 | bytes={len(raw)} | title={title}")
    if out_path:
        print(f"Saved HTML -> {out_path}")
    print(f"Found {len(imgs)} image URLs (showing up to 30):")
    for u in imgs[:30]:
        print(f"  {u}")


def download_official_image(url, filename):
    if not filename or "/" in filename or "\\" in filename or ".." in filename:
        raise ValueError("filename must be a single basename under site/images/")
    ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    req = urllib.request.Request(url, headers={"User-Agent": ua})
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = resp.read()
    if len(data) < 500:
        raise RuntimeError(f"Downloaded image too small ({len(data)} bytes)")
    dest = os.path.join(IMG_DIR, filename)
    with open(dest, "wb") as f:
        f.write(data)
    print(f"Saved {dest} ({len(data)} bytes)")


def add_car_from_json(json_path):
    with open(json_path, "r", encoding="utf-8") as f:
        new_car = json.load(f)
    if not isinstance(new_car, dict) or not new_car.get("id") or not new_car.get("display_name"):
        raise ValueError("Car JSON must contain 'id' and 'display_name'")
    with open(DATA_JSON, "r", encoding="utf-8") as f:
        payload = json.load(f)
    cars = [c for c in payload["cars"] if c.get("id") != new_car["id"]]
    new_car.setdefault("recommended_by", "Stewen")
    # Insert newly added official car at the top (order 1, newest first)
    cars.insert(0, new_car)
    for idx, c in enumerate(cars, start=1):
        c["order"] = idx
    tz_tw = timezone(timedelta(hours=8))
    public_meta = {k: v for k, v in (payload.get("meta") or {}).items() if k not in ("spreadsheet_id", "spreadsheet_url", "sheet_tab")}
    payload["meta"] = {
        **public_meta,
        "count": len(cars),
        "updated_at": datetime.now(tz_tw).strftime("%Y-%m-%d %H:%M"),
    }
    payload["cars"] = cars
    with open(DATA_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    with open(DATA_JS, "w", encoding="utf-8") as f:
        f.write("// Auto-generated by scripts/sync.py\nwindow.CAR_DATA = ")
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write(";\n")
    print(f"Added car '{new_car['id']}' at position #1, total={len(cars)}")


def print_digest():
    data = worker_api("GET", "/api/digest")
    dig = data.get("digest") or {}
    channels = data.get("channels_configured") or {}
    print("=== 24/7 雲端巡檢狀態（car-compare-api）===")
    print(f"排程頻率：{data.get('cron_schedule', '—')}")
    print(f"最後巡檢時間：{dig.get('last_checked_at') or '尚未執行過'}")
    print(f"目前待收錄車款：{data.get('pending_count', 0)} 筆（歷史總申請 {data.get('total_requests_count', 0)} 筆）")
    print(f"雲端訪客筆記總數：{data.get('total_notes_count', 0)} 則")
    print(
        f"自動喚醒與通知通道：GitHub Actions 自動收錄={'已啟用' if channels.get('auto_ingest_dispatch') else '未設定'}"
        f"｜GitHub Issue={'已啟用' if channels.get('github_issue_alert') else '未設定'}"
        f"｜Webhook={'已啟用' if channels.get('webhook_alert') else '未設定'}"
    )
    pending = data.get("recent_pending") or []
    if pending:
        print("\n待收錄車款清單：")
        for r in pending:
            print(f"  - [{r.get('id')}] {r.get('title')}（推薦人：{r.get('submitter') or '匿名'}）")
            print(f"    {r.get('official_url')}")
            if r.get("tw_trim_note"):
                print(f"    指定編成／售價：{r.get('tw_trim_note')}")


def trigger_cron_run(force=False):
    res = worker_api("POST", "/api/cron/run", body={"force": force}, admin=True)
    print(
        f"手動巡檢完成：待收錄 {res.get('pending_count', 0)} 筆"
        f"（新申請 {res.get('new_requests_count', 0)}、新筆記 {res.get('new_notes_count', 0)}），"
        f"已觸發通道：{', '.join(res.get('notified_channels') or []) or '無'}"
    )


def main():
    parser = argparse.ArgumentParser(description="Sync Car Comparison Web App with Google Sheet & Cloudflare Worker")
    parser.add_argument(
        "action",
        choices=["pull", "push", "inbox", "digest", "cron-run", "mark-done", "notes", "delete-note", "fetch-page", "download-image", "add-car"],
        help="pull: Sheet->Web; push: Web->Sheet; inbox: list Worker requests; digest: show 24/7 patrol summary; cron-run: trigger Worker patrol; mark-done: mark request done; notes: list cloud notes; delete-note: admin delete note; fetch-page: fetch official page; download-image: save image; add-car: prepend car JSON",
    )
    parser.add_argument("args", nargs="*", help="Optional positional args")
    parser.add_argument("--no-download", action="store_true", help="Skip downloading new remote images during pull")
    parser.add_argument("--all", action="store_true", help="Show all requests (not only pending) in inbox")
    parser.add_argument("--force", action="store_true", help="Force re-sending patrol alert in cron-run")
    parser.add_argument("--car-id", default="", help="Associated car ID when marking a request done")
    parser.add_argument("--out", default="", help="Output file path or image basename")
    parsed = parser.parse_args()
    if parsed.action == "push":
        push_to_sheet()
    elif parsed.action == "inbox":
        list_inbox_requests(status="all" if parsed.all else "pending")
    elif parsed.action == "digest":
        print_digest()
    elif parsed.action == "cron-run":
        trigger_cron_run(force=parsed.force)
    elif parsed.action == "mark-done":
        if not parsed.args:
            parser.error("mark-done requires <req_id>")
        mark_request_status(parsed.args[0], status="done", car_id=parsed.car_id)
    elif parsed.action == "notes":
        list_cloud_notes()
    elif parsed.action == "delete-note":
        if len(parsed.args) < 2:
            parser.error("delete-note requires <car_id> <note_id>")
        delete_cloud_note(parsed.args[0], parsed.args[1])
    elif parsed.action == "fetch-page":
        if not parsed.args:
            parser.error("fetch-page requires <url>")
        fetch_page_summary(parsed.args[0], out_path=parsed.out)
    elif parsed.action == "download-image":
        if not parsed.args or not parsed.out:
            parser.error("download-image requires <url> --out <filename>")
        download_official_image(parsed.args[0], parsed.out)
    elif parsed.action == "add-car":
        if not parsed.args:
            parser.error("add-car requires <json_path>")
        add_car_from_json(parsed.args[0])
    else:
        pull_from_sheet(download_images=not parsed.no_download)


if __name__ == "__main__":
    main()
