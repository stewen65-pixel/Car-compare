#!/usr/bin/env python3
"""
Two-way sync between Google Sheets ('規格總表') and the Car Comparison Web App.

Usage:
  python3 scripts/sync.py push   # Push local site/data/cars.json -> Google Sheet '規格總表' (with formatting & =IMAGE())
  python3 scripts/sync.py pull   # Pull latest rows from Google Sheet '規格總表' -> update web app & download new images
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


def load_sheet_config():
    sid = os.environ.get("CAR_SPREADSHEET_ID", "")
    tab = os.environ.get("CAR_SHEET_TAB", "規格總表")
    if os.path.exists(CONFIG_PATH):
        with open(CONFIG_PATH, "r", encoding="utf-8") as f:
            cfg = json.load(f)
            sid = cfg.get("spreadsheet_id", sid)
            tab = cfg.get("sheet_tab", tab)
    if not sid:
        raise RuntimeError("Missing spreadsheet_id in .sheet-config.json or CAR_SPREADSHEET_ID env var")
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
    "外觀圖預覽",              # 8  I  -> =IF(AR2<>"",IMAGE(AR2),"")
    "內裝圖預覽",              # 9  J  -> =IF(AS2<>"",IMAGE(AS2),"")
    "建議售價 (萬)",           # 10 K
    "建議售價明細",            # 11 L
    "動力型式",                # 12 M
    "引擎規格",                # 13 N
    "排氣量 (c.c.)",           # 14 O
    "最大馬力 (ps)",           # 15 P
    "最大扭力 (kg-m)",         # 16 Q
    "動力輸出明細",            # 17 R
    "0-100 km/h (秒)",         # 18 S
    "變速箱",                  # 19 T
    "驅動方式",                # 20 U
    "四輪驅動",                # 21 V
    "平均油耗 (km/L)",         # 22 W
    "油耗與能效等級",          # 23 X
    "年度稅金合計 (元)",       # 24 Y
    "稅金明細",                # 25 Z
    "車長 (mm)",               # 26 AA
    "車寬 (mm)",               # 27 AB
    "車高 (mm)",               # 28 AC
    "軸距 (mm)",               # 29 AD
    "車身尺碼 (mm)",           # 30 AE
    "空車重 (kg)",             # 31 AF
    "最小迴轉半徑 (m)",        # 32 AG
    "行李廂容積 (L)",          # 33 AH
    "行李廂容積明細",          # 34 AI
    "懸吊與煞車底盤",          # 35 AJ
    "輪胎與鋁圈規格",          # 36 AK
    "座艙與科技配備",          # 37 AL
    "主被動安全與氣囊",        # 38 AM
    "氣囊數",                  # 39 AN
    "優點筆記",                # 40 AO
    "缺點筆記",                # 41 AP
    "補充說明",                # 42 AQ
    "台灣總代理官方連結",      # 43 AR
    "官方型錄 / 規配表連結",   # 44 AS
    "外觀圖網址",              # 45 AT
    "內裝圖網址",              # 46 AU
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
    with open(DATA_JSON, "r", encoding="utf-8") as f:
        payload = json.load(f)
    cars = payload["cars"]

    sheets = get_sheets_map()
    if SHEET_TAB not in sheets:
        # Repurpose default tab (sheetId 0) if only 1 default sheet exists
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
    print(f"Target sheet '{SHEET_TAB}' (sheetId={sheet_id}), writing {len(cars)} cars...")

    rows = [HEADERS]
    for i, c in enumerate(cars, start=2):
        rows.append(car_to_row(c, i))

    num_rows = len(rows)
    num_cols = len(HEADERS)

    # Ensure grid size & freeze header + first 3 columns
    resize_req = [
        {
            "updateSheetProperties": {
                "properties": {
                    "sheetId": sheet_id,
                    "gridProperties": {
                        "rowCount": max(40, num_rows + 20),
                        "columnCount": max(50, num_cols + 3),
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

    # Write values with batch op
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

    # Styling & widths matching Tent-compare's warm pine editorial theme
    col_widths = [
        155, 110, 235, 165, 165, 95, 175, 130,     # A..H
        195, 195,                                   # I..J image previews
        95, 240, 120, 240, 95, 95, 95, 230,         # K..R
        95, 200, 200, 75, 95, 220, 105, 200,        # S..Z
        85, 85, 85, 85, 210, 85, 95, 95, 230,       # AA..AI
        280, 210, 320, 320, 75, 220, 220, 280,      # AJ..AQ
        240, 240, 200, 200,                         # AR..AU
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
                "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": num_rows, "startColumnIndex": 8, "endColumnIndex": 10},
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
                    "range": {"sheetId": sheet_id, "startRowIndex": r_idx, "endRowIndex": r_idx + 1, "startColumnIndex": 0, "endColumnIndex": 8},
                    "cell": {"userEnteredFormat": {"backgroundColor": {"red": 0.976, "green": 0.969, "blue": 0.949}}},
                    "fields": "userEnteredFormat.backgroundColor",
                }
            })
            fmt_reqs.append({
                "repeatCell": {
                    "range": {"sheetId": sheet_id, "startRowIndex": r_idx, "endRowIndex": r_idx + 1, "startColumnIndex": 10, "endColumnIndex": num_cols},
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

    print(f"Successfully pushed {len(cars)} cars to Google Sheet tab '{SHEET_TAB}'!")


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

        entry = {
            **old,
            "order": row_i,
            "id": cid,
            "brand": brand or old.get("brand", "—"),
            "brand_full": old.get("brand_full") or f"{brand}（{cell(r, '台灣總代理 / 經銷商')}）",
            "display_name": name or old.get("display_name", cid),
            "model_code": cell(r, "年式 / 代碼") or "—",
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
            "cargo_std_l": to_num(cell(r, "行李廂容積 (L)")),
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


def main():
    parser = argparse.ArgumentParser(description="Sync Car Comparison Web App with Google Sheet")
    parser.add_argument("action", choices=["pull", "push"], help="pull: Sheet -> Web; push: Web -> Sheet")
    parser.add_argument("--no-download", action="store_true", help="Skip downloading new remote images during pull")
    args = parser.parse_args()
    if args.action == "push":
        push_to_sheet()
    else:
        pull_from_sheet(download_images=not args.no_download)


if __name__ == "__main__":
    main()
