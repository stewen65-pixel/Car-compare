#!/usr/bin/env python3
"""Generate standardized car dataset (cars.json / cars.js), research logs, and SVG dimension blueprints."""
import json
import os
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE_DATA = os.path.join(ROOT, "site", "data")
SITE_IMGS = os.path.join(ROOT, "site", "images")
RESEARCH_DIR = os.path.join(ROOT, "research")

os.makedirs(SITE_DATA, exist_ok=True)
os.makedirs(SITE_IMGS, exist_ok=True)
os.makedirs(RESEARCH_DIR, exist_ok=True)

CARS = [
    {
        "order": 1,
        "id": "focus-wagon-stline",
        "brand": "Ford",
        "brand_full": "Ford（福特六和汽車）",
        "display_name": "Focus Wagon ST-Line Vignale",
        "model": "New Ford Focus Wagon EcoBoost 182 ST-Line Vignale",
        "model_code": "2025年式・Mk4.5 國產頂規",
        "recommended_by": "Stewen",
        "category": "旅行車",
        "body_style": "德規運動旅行車（5門5座）",
        "distributor": "福特六和汽車",
        "origin": "台灣國產",
        "status": "已停產（2026/05 官網下架）",
        "status_code": "discontinued",
        "price_wan": 99.9,
        "price_short": "NT$99.9萬（舊換新 94.9萬）",
        "price_detail": "建議售價 NT$999,000（舊換新 NT$949,000）；為國產 Focus Wagon 最高階 ST-Line Vignale 編成（2025/06 曾以同價 99.9萬推限量紐柏林限定版，動力與核心規配相同）",
        "powertrain_type": "汽油渦輪",
        "engine_spec": "1.5L 直列三缸 EcoBoost®182 渦輪增壓（PFI+GDI 雙噴油、VDE 汽缸間歇）",
        "displacement_cc": 1497,
        "horsepower_ps": 182,
        "torque_kgm": 24.5,
        "power_detail": "最大馬力 182 ps / 6,000 rpm；最大扭力 24.5 kg-m / 1,600–4,500 rpm",
        "zero_to_hundred_s": None,
        "zero_to_hundred_text": "原廠未公佈（媒體實測約 8.4 秒）",
        "transmission": "SelectShift™ 8速手自排（附換檔撥片、E-Shifter 旋鈕排檔）",
        "drivetrain": "前輪驅動",
        "is_awd": False,
        "is_hybrid": False,
        "fuel_economy_kml": 15.4,
        "fuel_economy_detail": "平均 15.4 km/L（市區 12.49 / 高速 17.77）・能源效率 2 級・年耗油量 974 L",
        "tax_annual_twd": 11920,
        "tax_detail": "NT$11,920／年（牌照稅 NT$7,120＋燃料費 NT$4,800）",
        "length_mm": 4672,
        "width_mm": 1825,
        "height_mm": 1493,
        "wheelbase_mm": 2700,
        "dimensions_text": "4,672 × 1,825 × 1,493 mm（軸距 2,700 mm）",
        "weight_kg": 1425,
        "turning_radius_m": 5.49,
        "fuel_tank_l": 52,
        "cargo_std_l": 635,
        "cargo_max_l": 1653,
        "cargo_detail": "標準 635 L ／ 後座 6/4 傾倒 1,653 L（附平整化底板垂直固定、後座一鍵傾倒、Hands-Free 足踢感應電動尾門）",
        "chassis_brakes": "前麥花臣／後獨立多連桿（ST-Line 專屬運動調校車身降 10mm）；四輪加大碟煞（前 308mm／後 302mm，附紅色卡鉗）＋EBB 電子煞車增壓",
        "tires_wheels": "235/40 R18 Michelin Pilot Sport 4・18吋 ST Edition 旋壓輕量性能鋁圈",
        "cockpit_tech": "12.3吋全彩數位儀表、13.2吋 SYNC®4 2K 觸控螢幕（無線 Apple CarPlay/Android Auto、原廠中文導航）、HUD 抬頭顯示器、B&O 675W 10支揚聲器（含後廂重低音）、Ford Sensico® 永續皮革座椅（駕駛座8向電調＋電動腰靠）、Qi 無線充電、雙區恆溫空調、足踢感應電動尾門",
        "safety_adas": "6具 SRS 氣囊；Ford Co-Pilot360™ Level 2（iACC 智慧定速、全速域 ACC Stop & Go、LCA 車道導正、AEB 附十字路口煞停、ESA 閃避轉向、BSA 盲點、CTA 倒車煞停）、FAPA 2.0 主動停車輔助、Ford Matrix LED 矩陣式頭燈（120顆 LED 晶片）、33% 航太級硼鋼車體",
        "airbags_count": 6,
        "has_hud": True,
        "has_360_cam": False,
        "silhouette": "wagon",
        "features": [
            "百萬內唯一德規底盤＋後獨立多連桿國產運動旅行車，635–1,653L 空間媲美中型休旅",
            "ST-Line Vignale 頂規標配 Matrix LED 矩陣頭燈、B&O 10支揚聲器、HUD 與足踢感應電動尾門",
            "1.5T 排氣量享 1,201–1,800 c.c. 低稅金（年稅 NT$11,920）與 15.4 km/L 2級油耗",
            "2025年式全車系 Vignale 新增 FAPA 2.0 主動式停車輔助（自動控制方向盤/油門/煞車/換檔）",
        ],
        "notes": "福特六和於 2026 年 5 月將 Focus 車系自台灣官網下架，結束在台 26 年銷售歷程；目前僅剩經銷商庫存或原廠認證中古車管道。2025/06 曾以同售價 99.9萬推出限量「Focus Wagon 紐柏林限定版」（基於 ST-Line Vignale 追加 Vapor Blue 限定車色與運動套件）。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.fordlioho.com.tw/media-center/20250205142/",
        "ref_url": "https://static.fordlioho.com.tw/assets/upload/Brochure/Focus/2025.10/New_Ford_Focus_Brochure.pdf",
        "sources": [
            {"url": "https://static.fordlioho.com.tw/assets/upload/Brochure/Focus/2025.10/New_Ford_Focus_Brochure.pdf", "used_for": "福特六和官方型錄與完整規格配備表（尺寸、車重、油耗、輪胎、底盤、配備、安全）"},
            {"url": "https://www.fordlioho.com.tw/media-center/20250205142/", "used_for": "福特六和官方新聞稿（2025年式 99.9萬售價與新增 FAPA 2.0）"},
        ],
        "images": {
            "photo": "images/focus-wagon-stline_ext.jpg",
            "interior": "images/focus-wagon-stline_int.jpg",
            "dim_svg": "images/focus-wagon-stline_dim.svg",
            "official_photo_url": "https://autos.yahoo.com.tw/p/r/w880/car-trim/February2023/0e2e0b3f9263acc23228ca7850975a47.jpeg",
            "official_interior_url": "https://static.fordlioho.com.tw/assets/upload/News/2025/2025/02/0205/08.jpg",
        },
    },
    {
        "order": 2,
        "id": "focus-wagon-st",
        "brand": "Ford",
        "brand_full": "Ford（福特六和汽車）",
        "display_name": "Focus ST X Wagon",
        "model": "New Ford Focus ST X Wagon（2.3L EcoBoost 280）",
        "model_code": "2025年式・Mk4.5 德製性能頂規",
        "recommended_by": "Stewen",
        "category": "旅行車",
        "body_style": "德製高性能旅行車（5門5座）",
        "distributor": "福特六和汽車",
        "origin": "德國進口（Saarlouis 廠）",
        "status": "已停產（2025/10 德廠停產）",
        "status_code": "discontinued",
        "price_wan": 158.9,
        "price_short": "NT$158.9萬（25年式）",
        "price_detail": "建議售價 NT$1,589,000（25年式正式售價，台灣導入唯一 Wagon 性能自排頂規；掀背 ST X 6MT 為 148.9萬）",
        "powertrain_type": "汽油渦輪",
        "engine_spec": "2.3L 直列四缸 EcoBoost®280 雙渦流渦輪增壓（附 Ford GT 同源偏時點火系統）",
        "displacement_cc": 2261,
        "horsepower_ps": 280,
        "torque_kgm": 42.3,
        "power_detail": "最大馬力 280 ps / 6,000 rpm；最大扭力 42.3 kg-m / 3,000 rpm",
        "zero_to_hundred_s": 5.8,
        "zero_to_hundred_text": "5.8 秒（原廠公佈）",
        "transmission": "SelectShift™ 7速手自排（Ford Performance 性能調校、附換檔撥片）",
        "drivetrain": "前輪驅動（附 eLSD 電子式限滑差速器）",
        "is_awd": False,
        "is_hybrid": False,
        "fuel_economy_kml": 12.2,
        "fuel_economy_detail": "平均 12.2 km/L（市區 7.48 / 高速 13.73）",
        "tax_annual_twd": 17410,
        "tax_detail": "NT$17,410／年（牌照稅 NT$11,230＋燃料費 NT$6,180）",
        "length_mm": 4675,
        "width_mm": 1825,
        "height_mm": 1490,
        "wheelbase_mm": 2700,
        "dimensions_text": "4,675 × 1,825 × 1,490 mm（軸距 2,700 mm）",
        "weight_kg": 1535,
        "turning_radius_m": 5.49,
        "fuel_tank_l": 52,
        "cargo_std_l": 635,
        "cargo_max_l": 1653,
        "cargo_detail": "標準 635 L ／ 後座 6/4 傾倒 1,653 L（附足踢感應電動尾門、一鍵傾倒）",
        "chassis_brakes": "前麥花臣／後獨立多連桿（Ford Performance 賽道級懸吊＋eLSD 電子限滑差速器＋防滑/標準/運動/賽道4模式）；前 330mm 雙活塞紅卡鉗＋後 302mm 碟煞＋EBB 電子煞車增壓",
        "tires_wheels": "235/35 R19・19吋 ST 專屬運動鋁圈",
        "cockpit_tech": "12.3吋 Vision X 全彩液晶儀表（性能表組）、13.2吋 SYNC®4 觸控螢幕（無線 Apple CarPlay/Android Auto、原廠導航）、HUD 抬頭顯示器、B&O 10支揚聲器重低音環艙音響、雙前座 Ford Performance 電動加熱跑車座椅、全景天窗、Qi 無線充電、25年式新增四門伸縮防護邊條",
        "safety_adas": "6具 SRS 氣囊；Ford Co-Pilot360™ Level 2（iACC、全速域 ACC、LCA 車道導正、AEB、ESA 閃避轉向、BSA 盲點、CTA 倒車煞停）、25年式新增 FAPA 2.0 自動停車輔助、Ford Matrix LED 矩陣式頭燈（120顆晶片）",
        "airbags_count": 6,
        "has_hud": True,
        "has_360_cam": False,
        "silhouette": "wagon",
        "features": [
            "純正德國 Saarlouis 廠製造進口，2.3L 渦輪 280ps／42.3kg-m 搭配偏時點火系統，0–100 km/h 僅 5.8 秒",
            "標配 eLSD 電子式限滑差速器、前 330mm 雙活塞強化制動與四種動態行車模式（含賽道模式）",
            "158.9萬兼具熱血性能、635–1,653L 實用旅行車空間、全景天窗與完整 Level 2 智駕科技",
            "25年式升級 Vision X 數位儀表介面、FAPA 2.0 主動停車輔助與四門伸縮防護邊條",
        ],
        "notes": "德國 Saarlouis 工廠已於 2025 年 10 月正式停產 Focus ST 車系，台灣福特六和亦於 2026 年 5 月自官網下架 Focus 資訊，新車已絕版（僅能尋覓極少量經銷庫存或中古市場）。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.fordlioho.com.tw/media-center/20241015166/",
        "ref_url": "https://www.fordlioho.com.tw/media-center/20230201210/",
        "sources": [
            {"url": "https://www.fordlioho.com.tw/media-center/20241015166/", "used_for": "福特六和 25年式 Focus ST X Wagon 官方上市新聞稿（售價 158.9萬、動力、煞車、Vision X、FAPA 2.0）"},
            {"url": "https://www.fordlioho.com.tw/media-center/20230201210/", "used_for": "福特六和官方 Focus ST X Wagon 技術資料（0-100 5.8秒、偏時點火、330mm/302mm 碟盤）"},
        ],
        "images": {
            "photo": "images/focus-wagon-st_ext.jpg",
            "interior": "images/focus-wagon-st_int.jpg",
            "dim_svg": "images/focus-wagon-st_dim.svg",
            "official_photo_url": "https://static.fordlioho.com.tw/assets/upload/News/2024/2024/10/1015/03.jpg",
            "official_interior_url": "https://static.fordlioho.com.tw/assets/upload/News/2024/2024/10/1015/04.jpg",
        },
    },
    {
        "order": 3,
        "id": "toyota-gr-yaris",
        "brand": "TOYOTA",
        "brand_full": "TOYOTA（和泰汽車）",
        "display_name": "GR YARIS AT（暴力鴨・8速自排）",
        "model": "TOYOTA GR YARIS AT（GR-DAT 8速手自排頂規）",
        "model_code": "2026年式・GXPA16（2026/05 規配）",
        "recommended_by": "Stewen",
        "category": "性能鋼砲",
        "body_style": "WRC 賽事基因三門性能鋼砲（3門4座）",
        "distributor": "和泰汽車（TOYOTA TAIWAN）",
        "origin": "日本進口（元町工廠 GR Factory）",
        "status": "販售中",
        "status_code": "active",
        "price_wan": 199.0,
        "price_short": "NT$199.0萬（AT 頂規）",
        "price_detail": "建議售價 NT$1,990,000（最高階 GR YARIS AT 自排；同車系 GR YARIS MT 6速手排為 NT$1,950,000）",
        "powertrain_type": "汽油渦輪",
        "engine_spec": "1.6L G16E-GTS 直列三缸 DOHC 12V 渦輪增壓（Dual VVT-i）",
        "displacement_cc": 1618,
        "horsepower_ps": 280,
        "torque_kgm": 39.8,
        "power_detail": "最大馬力 280 ps / 6,500 rpm；最大扭力 39.8 kg-m / 3,250–4,600 rpm",
        "zero_to_hundred_s": 5.2,
        "zero_to_hundred_text": "約 5.2 秒（海外原廠參考值；和泰台灣規配表未列）",
        "transmission": "DAT 8速手自排變速箱（GR-DAT，附方向盤換檔撥片）",
        "drivetrain": "GR-FOUR 四輪驅動（附前、後軸 Torsen® LSD 限滑差速器）",
        "is_awd": True,
        "is_hybrid": False,
        "fuel_economy_kml": 12.3,
        "fuel_economy_detail": "平均 12.3 km/L・能源效率 5 級・年耗油量 1,220 L（較 MT 版 11.5 km/L 更省油）",
        "tax_annual_twd": 11920,
        "tax_detail": "NT$11,920／年（牌照稅 NT$7,120＋燃料費 NT$4,800）",
        "length_mm": 3995,
        "width_mm": 1805,
        "height_mm": 1455,
        "wheelbase_mm": 2560,
        "dimensions_text": "3,995 × 1,805 × 1,455 mm（軸距 2,560 mm）",
        "weight_kg": 1310,
        "turning_radius_m": 5.3,
        "fuel_tank_l": 50,
        "cargo_std_l": 174,
        "cargo_max_l": None,
        "cargo_detail": "約 174 L（海外原廠標準值；和泰台灣規配表未標示，附行李廂遮物簾）",
        "chassis_brakes": "前獨立麥花臣／後獨立雙A臂（附防傾桿）；GR-FOUR 三段扭力分配（Normal/Gravel/Track）＋前後軸 Torsen® LSD；前對向4活塞／後對向2活塞 GR 紅卡鉗四輪碟煞；碳纖維車頂＋鋁合金引擎蓋/前車門/尾門",
        "tires_wheels": "225/40 R18・18吋 BBS 鍛造式輪圈",
        "cockpit_tech": "GR Full TFT 12.3吋數位儀表、7吋觸控音響主機（Apple CarPlay/Android Auto、6具揚聲器）、BRIN NAUB®類麂皮與豪華皮質前座椅、智慧型雙區獨立恆溫空調、Smart Entry/Push Start、空力孔洞後保桿（AT 專屬）",
        "safety_adas": "6具 SRS 氣囊；TSS 3.0 智動駕駛輔助（AT 獨享全速域 ACC、PCS 含行人/自行車/機車與路口辨識、LTA 車道循跡輔助、AHB、RSA 限速辨識）、AT 獨享 PKSB 防碰撞輔助、BSM 盲點偵測、SEA 安全離座警示、RVC 倒車影像、8具停車雷達",
        "airbags_count": 6,
        "has_hud": False,
        "has_360_cam": False,
        "silhouette": "hatch",
        "features": [
            "WRC 拉力血統小改款暴力鴨，1.6L 三缸渦輪榨出 280ps／39.8kg-m，空車重僅 1,310kg（馬力重量比極優）",
            "頂規 AT 版搭載賽事開發 GR-DAT 8速手自排＋換檔撥片，同時補齊全速域 ACC、PKSB 與空力孔洞後保桿",
            "標配碳纖維車頂、輕量化鋁合金車體鈑件、18吋 BBS 鍛造輪圈與前後軸 Torsen® LSD 限滑差速器",
            "排氣量僅 1,618 c.c.，享有與一般小車相同的 1,201–1,800 c.c. 低稅賦（年稅 NT$11,920）",
        ],
        "notes": "依 2026 年 5 月和泰汽車最新官方規配表，GR YARIS 在台提供 MT（195萬）與 AT（199萬）雙編成；本表依「同款以最高規為主」收錄 199萬 GR YARIS AT（多出 GR-DAT 8速手自排、換檔撥片、全速域 ACC、PKSB 防碰撞輔助與空力孔洞後保桿）。三門四座設計，後座與行李廂空間偏小，著重純粹操控樂趣。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.toyota.com.tw/showroom/GR_YARIS/",
        "ref_url": "https://www.toyota.com.tw/showroom/GR_YARIS/fullsepc.aspx",
        "sources": [
            {"url": "https://www.toyota.com.tw/showroom/GR_YARIS/fullsepc.aspx", "used_for": "和泰汽車 2026/05 官方完整規配表（199萬售價、尺碼、動力、油耗、GR-FOUR、TSS 3.0）"},
            {"url": "https://www.toyota.com.tw/showroom/GR_YARIS/", "used_for": "TOYOTA 台灣官網 GR YARIS 展示頁與官方圖資"},
        ],
        "images": {
            "photo": "images/toyota-gr-yaris_ext.jpg",
            "interior": "images/toyota-gr-yaris_int.jpg",
            "dim_svg": "images/toyota-gr-yaris_dim.svg",
            "official_photo_url": "https://hotaicdn.azureedge.net/toyotaweb/BANNER_20241218175802DH0DDF93.jpg",
            "official_interior_url": "https://hotaicdn.azureedge.net/toyotaweb/CMS_202606121053063TQNFCEQ.jpg",
        },
    },
    {
        "order": 4,
        "id": "mazda-cx60",
        "brand": "MAZDA",
        "brand_full": "MAZDA（台灣馬自達汽車）",
        "display_name": "MAZDA CX-60 33T AWD Premium Sport",
        "model": "2027年式 MAZDA CX-60 33T AWD Premium Sport",
        "model_code": "2027年式・33T 直六頂規",
        "recommended_by": "Stewen",
        "category": "運動休旅",
        "body_style": "縱置後驅平台性能 SUV（5門5座）",
        "distributor": "台灣馬自達（MAZDA MOTOR TAIWAN）",
        "origin": "日本進口（防府工廠）",
        "status": "販售中",
        "status_code": "active",
        "price_wan": 171.9,
        "price_short": "NT$171.9萬（2027年式頂規）",
        "price_detail": "建議售價 NT$1,719,000（2027年式三編成最高規；25S Elite Plus 129.9萬、25S AWD Exclusive 139.9萬；選色晶艷魂動紅 +1.5萬、雪幻白/鋼鐵灰 +1萬）",
        "powertrain_type": "汽油渦輪＋48V輕油電",
        "engine_spec": "3.3L e-SKYACTIV-G 縱置直列六缸渦輪增壓＋M Hybrid Boost 48V 輕油電",
        "displacement_cc": 3283,
        "horsepower_ps": 284,
        "torque_kgm": 45.9,
        "power_detail": "最大馬力 284 ps / 5,000–6,000 rpm；最大扭力 45.9 kg-m / 2,000–3,500 rpm",
        "zero_to_hundred_s": 6.9,
        "zero_to_hundred_text": "約 6.9 秒（海外原廠參考值；台灣規配表未列）",
        "transmission": "SKYACTIV-DRIVE 8速手自排（多片式離合器無扭力轉換器、附換檔撥片）",
        "drivetrain": "後驅導向 i-ACTIV AWD 智慧型四輪驅動（前後軸 30:70～10:90）",
        "is_awd": True,
        "is_hybrid": True,
        "fuel_economy_kml": 13.9,
        "fuel_economy_detail": "平均 13.9 km/L（市區 10.5 / 高速 17.2）・能源效率 1 級・年耗油量 1,079 L",
        "tax_annual_twd": 36860,
        "tax_detail": "NT$36,860／年（牌照稅 NT$28,220＋燃料費 NT$8,640）",
        "length_mm": 4740,
        "width_mm": 1890,
        "height_mm": 1680,
        "wheelbase_mm": 2870,
        "dimensions_text": "4,740 × 1,890 × 1,680 mm（軸距 2,870 mm）",
        "weight_kg": 1924,
        "turning_radius_m": 5.4,
        "fuel_tank_l": 58,
        "cargo_std_l": 570,
        "cargo_max_l": 1726,
        "cargo_detail": "標準 570 L ／ 4/2/4 分離傾倒 1,726 L（附 Hands-Free 感應式電動尾門、單鍵快傾、行李廂網籃）",
        "chassis_brakes": "SKYACTIV-CHASSIS 前獨立雙A臂／後獨立多連桿＋KPC 車身平衡控制技術；前後通風碟煞；縱置引擎近 50:50 配重",
        "tires_wheels": "235/50 R20・20吋爍黑渦漩造型十幅鋁圈",
        "cockpit_tech": "雙 12.3吋數位儀表與中控顯示幕（無線 Apple CarPlay/Android Auto）、大型前擋投影式全彩 HUD、BOSE® 12具揚聲器環繞音響、暖沙棕 Nappa 菱格紋真皮座椅＋暖沙棕麂皮飾板、雙前座導流式通風座椅、雙前座10向電調（駕駛座記憶）、四向電動方向盤、Driver Personalization System 駕駛面部辨識個人化系統、雙模式全景天窗、無線充電",
        "safety_adas": "10具 SRS 氣囊（2027年式新增前座中央氣囊＋駕駛座膝部＋後座側氣囊）；完整 i-ACTIVSENSE Level 2（全速域 MRCC、CTS 車道維持、ALH 進階智慧頭燈附行人標記、SBS 含路口/轉向來車防撞、FCTA/RCTA、ELK/車道盲點避讓/對向超車避讓、離車警示）、360° 環景附 See-Through View 透視視角、DM 駕駛面部偵測、HDC 陡坡緩降",
        "airbags_count": 10,
        "has_hud": True,
        "has_360_cam": True,
        "silhouette": "suv",
        "features": [
            "200萬內罕見「縱置後驅平台＋3.3L 直列六缸渦輪＋前雙A臂懸吊」，45.9 kg-m 扭力為本清單之冠",
            "48V 輕油電加持，3.3L 六缸竟繳出 13.9 km/L 與能源效率 1 級表現，且迴轉半徑僅 5.4m",
            "2027年式全面升級 10 具氣囊（新增前座中央氣囊）、雙前座導流式通風座椅與 5 項新主動安全",
            "33T Premium Sport 專屬暖沙棕 Nappa 菱格紋真皮、麂皮座艙、BOSE 12支音響與人臉辨識自動調整坐姿",
        ],
        "notes": "台灣馬自達於 2026 年 10 月發表 2027 年式 CX-60，全車系精簡為三車型，頂規維持 33T AWD Premium Sport（171.9萬）。須留意 3,283 c.c. 排氣量落在 3,001–3,600 c.c. 稅級，年度牌燃稅合計 NT$36,860 為本清單最高。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.mazda.com.tw/cars/all-new-mazda-cx-60/",
        "ref_url": "https://www.mazda.com.tw/globalassets/cars/cx-60/pdf/2027_mazda-cx-60_brochure-1.pdf",
        "sources": [
            {"url": "https://www.mazda.com.tw/cars/all-new-mazda-cx-60/", "used_for": "台灣馬自達 2027年式 CX-60 官方車系頁與官方圖資"},
            {"url": "https://www.mazda.com.tw/globalassets/cars/cx-60/pdf/2027_mazda-cx-60_brochure-1.pdf", "used_for": "2027年式 MAZDA CX-60 官方電子型錄"},
            {"url": "https://www.7car.tw/uploads/article/315/118315/1792571177.pdf", "used_for": "2027年式 MAZDA CX-60 完整官方規格配備表（171.9萬、10氣囊、13.9 km/L、5.4m 迴轉半徑）"},
        ],
        "images": {
            "photo": "images/mazda-cx60_ext.jpg",
            "interior": "images/mazda-cx60_int.jpg",
            "dim_svg": "images/mazda-cx60_dim.svg",
            "official_photo_url": "https://autos.yahoo.com.tw/p/r/w880/car-trim/October2023/4facd28a9ed344b9eb5c3ca31d5f32a1.jpeg",
            "official_interior_url": "https://www.mazda.com.tw/globalassets/cars/cx-60/03-gallery/02_/20261016/1_1800x851_01_20261020.jpg",
        },
    },
    {
        "order": 5,
        "id": "vw-golf-r-variant",
        "brand": "Volkswagen",
        "brand_full": "Volkswagen（台灣福斯汽車）",
        "display_name": "The Golf R Variant（Mk8.5）",
        "model": "Volkswagen The Golf R Variant（333ps 4MOTION）",
        "model_code": "2026年式・MY26 Mk8.5 頂規",
        "recommended_by": "Stewen",
        "category": "旅行車",
        "body_style": "德製旗艦性能旅行車（5門5座）",
        "distributor": "台灣福斯汽車（Volkswagen Taiwan）",
        "origin": "德國進口（Wolfsburg 廠）",
        "status": "販售中",
        "status_code": "active",
        "price_wan": 220.8,
        "price_short": "NT$220.8萬（MY26）",
        "price_detail": "建議售價 NT$2,208,000（MY26 正式定價；Golf Variant 全車系最高性能頂規，不定期搭配現金／汰舊換新優惠）",
        "powertrain_type": "汽油渦輪",
        "engine_spec": "2.0L EA888 evo4 直列四缸 TSI 渦輪增壓汽油引擎",
        "displacement_cc": 1984,
        "horsepower_ps": 333,
        "torque_kgm": 42.8,
        "power_detail": "最大馬力 333 ps / 5,600–6,500 rpm；最大扭力 42.8 kg-m / 2,100–5,500 rpm",
        "zero_to_hundred_s": 4.8,
        "zero_to_hundred_text": "4.8 秒（極速 250 km/h；Vmax 套件可解鎖至 270 km/h）",
        "transmission": "7速 DSG 雙離合器自手排（DQ381，附跑車式換檔撥片）",
        "drivetrain": "4MOTION Active Control 四輪驅動（附 R Performance 扭力分導系統）",
        "is_awd": True,
        "is_hybrid": False,
        "fuel_economy_kml": 12.3,
        "fuel_economy_detail": "平均 12.3 km/L（市區 9.57 / 高速 14.68）・能源效率 4 級",
        "tax_annual_twd": 17410,
        "tax_detail": "NT$17,410／年（牌照稅 NT$11,230＋燃料費 NT$6,180）",
        "length_mm": 4651,
        "width_mm": 1789,
        "height_mm": 1462,
        "wheelbase_mm": 2678,
        "dimensions_text": "4,651 × 1,789 × 1,462 mm（軸距 2,678 mm）",
        "weight_kg": 1622,
        "turning_radius_m": 6.1,
        "fuel_tank_l": 56.5,
        "cargo_std_l": 611,
        "cargo_max_l": 1642,
        "cargo_detail": "標準 611 L ／ 後座傾倒 1,642 L（附電動尾門）",
        "chassis_brakes": "前麥花臣／後獨立多連桿；R 專屬運動化懸吊降 20mm＋DCC 主動式底盤控制＋VDM 車輛動態管理＋R Performance 後軸左右扭力分導（過彎外側輪最高 100% 輸出）＋Progressive Steering 動態齒比轉向；R 專屬藍色雙活塞卡鉗＋雙邊四出尾管",
        "tires_wheels": "235/35 R19・19吋輕量化鋁合金輪圈",
        "cockpit_tech": "Digital Cockpit Pro 10.25吋數位儀表（R View 性能模式）、Discover Pro 12.9吋 MIB 4 觸控螢幕（台灣專屬中文語音助理、無線 Apple CarPlay/Android Auto、原廠中文導航）、投影式 HUD 抬頭顯示器、Harman Kardon 480W 10支揚聲器（含重低音）、R 專屬 Nappa 真皮電動跑車座椅（含通風/加熱、駕駛座記憶）、三區獨立恆溫空調、大尺寸電動全景天窗、無線充電",
        "safety_adas": "7具 SRS 氣囊（含前座中央氣囊）；IQ.DRIVE 智能駕駛輔助 Level 2（全速域 ACC、Travel Assist 智慧車陣穿梭、Lane Assist、Front Assist AEB、車側盲點、RTA 後方橫向警示、Park Assist 自動停車）、IQ.LIGHT LED Matrix 矩陣頭燈（廠徽光標定位燈、DLA 動態遠光遮蔽、3D 動態尾燈）、MCB 二次碰撞預煞",
        "airbags_count": 7,
        "has_hud": True,
        "has_360_cam": False,
        "silhouette": "wagon",
        "features": [
            "全場最強 333 ps 馬力與 4.8 秒零百加速，同時擁有 611–1,642L 旅行車實用大空間",
            "標配 R Performance 扭力分導四驅＋VDM 車輛動態管理＋DCC 電子主動懸吊（每秒 200 次阻尼調整）",
            "Mk8.5 小改款升級 MIB 4 12.9吋主機、台灣專屬中文語音助理、背光 Touch Slider 與發光廠徽定位燈",
            "台灣標配 Nappa 真皮通風加熱跑車椅、Harman Kardon 480W 音響與全景天窗，並可售後選配 Akrapovič 鈦合金尾管",
        ],
        "notes": "台灣福斯針對 Golf R 掀背車另有 R Black Edition（207.8萬），但 Golf Variant 旅行車僅單一頂規 The Golf R Variant（220.8萬），配備已直接攻頂（含 Nappa 真皮通風座椅、Harman Kardon、全景天窗、DCC）。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.volkswagen.com.tw/zh/models/golf-r.html",
        "ref_url": "https://www.volkswagen.com.tw/idhub/content/dam/onehub_pkw/importers/tw/brochure/20250519/The%20new%20Golf%20250718.pdf",
        "sources": [
            {"url": "https://www.volkswagen.com.tw/zh/models/golf-r.html", "used_for": "台灣福斯汽車官方 The Golf R & The Golf R Variant 車款頁與官方圖資"},
            {"url": "https://www.volkswagen.com.tw/idhub/content/dam/onehub_pkw/importers/tw/brochure/20250519/The%20new%20Golf%20250718.pdf", "used_for": "台灣福斯汽車官方 The new Golf 全車系型錄與規配表（333ps、42.8kg-m、12.3 km/L）"},
            {"url": "https://myvw.tw/zh_TW/form/view/233", "used_for": "台灣福斯官方線上下訂頁（確認 MY26 The Golf R Variant 建議售價 NT$2,208,000）"},
        ],
        "images": {
            "photo": "images/vw-golf-r-variant_ext.png",
            "interior": "images/vw-golf-r-variant_int.jpg",
            "dim_svg": "images/vw-golf-r-variant_dim.svg",
            "official_photo_url": "https://assets.volkswagen.com/is/image/volkswagenag/the-new-golf-R-Variant-mofa-0407-2?Zm10PXBuZy1hbHBoYSZ3aWQ9MTI4MCZiZmM9b2ZmJjJiMjM=",
            "official_interior_url": "https://assets.volkswagen.com/is/image/volkswagenag/The%20new%20Golf%20R_1?Zml0PWNyb3AsMSZmbXQ9d2VicC1hbHBoYSZxbHQ9Nzkmd2lkPTk2MCZoZWk9NzIwJmFsaWduPTAuMDAsMC4wMCZiZmM9b2ZmJjRhMTM=",
        },
    },
    {
        "order": 6,
        "id": "vw-passat",
        "brand": "Volkswagen",
        "brand_full": "Volkswagen（台灣福斯汽車）",
        "display_name": "Passat 430 TSI R-Line Performance",
        "model": "Volkswagen The all-new Passat 430 TSI R-Line Performance",
        "model_code": "2026年式・MY26 B9 旗艦頂規",
        "recommended_by": "Stewen",
        "category": "旅行車",
        "body_style": "德系中大型旗艦旅行車（5門5座）",
        "distributor": "台灣福斯汽車（Volkswagen Taiwan）",
        "origin": "斯洛伐克進口（Volkswagen Group）",
        "status": "販售中",
        "status_code": "active",
        "price_wan": 197.8,
        "price_short": "NT$197.8萬（430 TSI 頂規）",
        "price_detail": "建議售價 NT$1,978,000（B9 Passat 全車系三編成最高規；330 TSI Elegance 157.8萬、330 TSI R-Line 182.8萬）",
        "powertrain_type": "汽油渦輪",
        "engine_spec": "2.0L EA888 evo4 直列四缸 TSI 渦輪增壓汽油引擎",
        "displacement_cc": 1984,
        "horsepower_ps": 265,
        "torque_kgm": 40.8,
        "power_detail": "最大馬力 265 ps / 5,000–6,500 rpm；最大扭力 40.8 kg-m / 1,650–4,350 rpm",
        "zero_to_hundred_s": 5.8,
        "zero_to_hundred_text": "5.8 秒（極速 250 km/h）",
        "transmission": "7速 DSG 雙離合器自手排（附方向盤換檔撥片）",
        "drivetrain": "4MOTION 主動式智慧型四輪驅動系統",
        "is_awd": True,
        "is_hybrid": False,
        "fuel_economy_kml": 12.1,
        "fuel_economy_detail": "平均 12.1 km/L（市區 8.82 / 高速 15.42）",
        "tax_annual_twd": 17410,
        "tax_detail": "NT$17,410／年（牌照稅 NT$11,230＋燃料費 NT$6,180）",
        "length_mm": 4917,
        "width_mm": 1849,
        "height_mm": 1521,
        "wheelbase_mm": 2837,
        "dimensions_text": "4,917 × 1,849 × 1,521 mm（軸距 2,837 mm）",
        "weight_kg": 1764,
        "turning_radius_m": 6.0,
        "fuel_tank_l": 68.3,
        "cargo_std_l": 690,
        "cargo_max_l": 1920,
        "cargo_detail": "標準 690 L ／ 後座傾倒 1,920 L（全平坦底板＋行李廂機能擴充套件＋感應式電動尾門）",
        "chassis_brakes": "前麥花臣＋防傾桿／後獨立多連桿＋防傾桿；DCC Pro 進階主動式雙閥門底盤控制系統＋15mm 運動化懸吊＋VDM 車輛動態管理＋XDS 主動電子防滑＋Progressive Steering 動態齒比轉向；風阻係數僅 0.25",
        "tires_wheels": "235/40 R19・19吋黑化 Leeds 鋁合金輪圈",
        "cockpit_tech": "Digital Cockpit Pro 10.25吋數位儀表、Discover Pro Max 15吋 MIB 4 觸控螢幕（中文語音助理、無線 Apple CarPlay/Android Auto、原廠導航）、投影式 HUD、Harman Kardon 700W 14支揚聲器音響、R-Line Signature 黑化套件（Puglia 植鞣真皮 ergoActive 跑車座椅、雙前座通風/加熱/氣動按摩/記憶、ArtVelours 類麂皮湛黑頂篷）、前後雙層隔音玻璃、全景天窗、三區恆溫、手動後窗遮陽簾",
        "safety_adas": "10具 SRS 氣囊（含前座中央氣囊＋駕駛座膝部＋後座側氣囊）；IQ.DRIVE 智能駕駛輔助 Level 2（全速域 ACC、Travel Assist、Lane Assist、Front Assist、盲點偵測、主動乘員防護含前後偵測、自動停車）、Area View 360° 環景影像、IQ.LIGHT LED Matrix 矩陣頭燈、MCB 二次碰撞預煞",
        "airbags_count": 10,
        "has_hud": True,
        "has_360_cam": True,
        "silhouette": "wagon",
        "features": [
            "第九代 B9 旗艦旅行車空間霸主：車長 4,917mm、行李廂 690–1,920L，全場最大裝載空間（露營裝裝備首選）",
            "430 TSI 頂規直上 265ps／40.8kg-m＋4MOTION 四驅＋DCC Pro 雙閥門電子懸吊，零百加速僅 5.8 秒",
            "200萬內滿配豪華規格：15吋 MIB 4 螢幕、Harman Kardon 14支音響、Puglia 植鞣真皮按摩通風椅、雙層隔音玻璃、10氣囊",
            "標配 R-Line Signature 專屬黑化內外套件（含黑色車頂與 ArtVelours 類麂皮湛黑頂篷）與 Area View 360° 環景",
        ],
        "notes": "第九代 Passat 全球僅提供 Variant 旅行車型，台灣福斯自 2025/05 導入、2026年式續售三編成，430 TSI R-Line Performance（197.8萬）為最高階頂規。車長達 4.92 米、迴轉半徑 6.0m，購買前建議確認自家車位長度。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.volkswagen.com.tw/zh/models/passat.html",
        "ref_url": "https://www.7car.tw/uploads/article/623/111623/1747904727.pdf",
        "sources": [
            {"url": "https://www.volkswagen.com.tw/zh/models/passat.html", "used_for": "台灣福斯汽車官方 The Passat 車款資訊頁與官方圖資"},
            {"url": "https://www.7car.tw/uploads/article/623/111623/1747904727.pdf", "used_for": "台灣福斯官方 The all-new Passat 完整規格配備表 PDF（尺碼、行李廂 690-1920L、DCC Pro、10氣囊、R-Line Signature）"},
        ],
        "images": {
            "photo": "images/vw-passat_ext.png",
            "interior": "images/vw-passat_int.png",
            "dim_svg": "images/vw-passat_dim.svg",
            "official_photo_url": "https://assets.volkswagen.com/is/image/volkswagenag/the-all-new-Passat-Rline-Performance-white-mofa-0407-1?Zm10PXBuZy1hbHBoYSZ3aWQ9ODAwJmJmYz1vZmYmMGFmYw==",
            "official_interior_url": "https://assets.volkswagen.com/is/image/volkswagenag/P20?Zm10PXBuZy1hbHBoYSZ3aWQ9ODAwJmJmYz1vZmYmMGFmYw==",
        },
    },
    {
        "order": 7,
        "id": "skoda-superb-combi",
        "brand": "Škoda",
        "brand_full": "Škoda（台灣福斯集團 Škoda Taiwan）",
        "display_name": "Superb Combi 2.0 TSI 4x4 SportPlus",
        "model": "All New Škoda Superb Combi 2.0 TSI 4x4 SportPlus",
        "model_code": "2026年式・MY26 第四代頂規",
        "recommended_by": "Stewen",
        "category": "旅行車",
        "body_style": "歐洲旗艦四驅旅行車（5門5座）",
        "distributor": "Škoda Taiwan（台灣福斯集團）",
        "origin": "斯洛伐克進口（Bratislava 廠）",
        "status": "販售中",
        "status_code": "active",
        "price_wan": 186.8,
        "price_short": "NT$186.8萬（2026年式）",
        "price_detail": "建議售價 NT$1,868,000（2026年式，較 2025年式上市價 182.8萬調漲 4 萬並升級雙前座通風座椅與自動停車輔助；另有 1.5 TSI e-TEC 141.8萬、2.0 TSI Sportline 172.8萬，SportPlus 為 Combi 車系最高階頂規）",
        "powertrain_type": "汽油渦輪",
        "engine_spec": "2.0L 直列四缸 TSI 渦輪增壓汽油引擎（EA888 EVO4）",
        "displacement_cc": 1984,
        "horsepower_ps": 265,
        "torque_kgm": 40.8,
        "power_detail": "最大馬力 265 hp / 5,000–6,500 rpm；最大扭力 40.8 kg-m / 1,650–4,350 rpm",
        "zero_to_hundred_s": 5.7,
        "zero_to_hundred_text": "5.7 秒（原廠公佈；極速 250 km/h）",
        "transmission": "7速雙離合器自手排（DSG，方向機柱電子線傳排檔＋換檔撥片）",
        "drivetrain": "4x4 智慧全時四輪驅動（新世代 Haldex 電控＋XDS+ 主動電子限滑差速器）",
        "is_awd": True,
        "is_hybrid": False,
        "fuel_economy_kml": 12.8,
        "fuel_economy_detail": "平均 12.8 km/L・能源效率 4 級・年耗油量 1,172 L",
        "tax_annual_twd": 17410,
        "tax_detail": "NT$17,410／年（牌照稅 NT$11,230＋燃料費 NT$6,180）",
        "length_mm": 4902,
        "width_mm": 1849,
        "height_mm": 1482,
        "wheelbase_mm": 2841,
        "dimensions_text": "4,902 × 1,849 × 1,482 mm（軸距 2,841 mm）",
        "weight_kg": 1899,
        "turning_radius_m": 5.55,
        "fuel_tank_l": 66,
        "cargo_std_l": 690,
        "cargo_max_l": 1920,
        "cargo_detail": "標準 690 L ／ 後座 6/4 傾倒 1,920 L（附智慧體感電動尾門、鋁合金吊床式行李廂管理系統、快速傾倒拉桿、分隔遮網）",
        "chassis_brakes": "前麥花臣／後多連桿（車高降低 15mm 運動化懸吊＋標配 DCC Plus 15段雙閥門電子可變阻尼懸吊＋5種駕駛模式）；四輪碟煞＋Progressive Steering 動態齒比轉向輔助＋XDS+ 主動式電子限滑差速器",
        "tires_wheels": "235/40 R19（防穿刺輪胎）・8J × 19吋 TORCULAR 雙色切削鋁圈",
        "cockpit_tech": "10吋全螢幕全彩數位儀表、13吋觸控資訊娛樂系統（無線 Apple CarPlay/Android Auto）、Smart Dials 智慧旋鈕、HUD 投影式平視顯示器、雙前座 8向電調深層按摩跑車座椅（8種模式/3段力道/加熱/記憶；2026年式升級通風功能）、德國 Canton 725W 環繞音響（13支喇叭＋1重低音）、Smart Clima 三區恆溫空調、前後窗雙層隔音玻璃、全景式電動玻璃天窗、後座尊榮套件（舒眠頭枕/保暖毯/遮陽簾）、通風手機高速無線充電、KESSY Advanced 免鑰匙（接近解鎖/離車上鎖）",
        "safety_adas": "10具 SRS 氣囊（含駕駛膝部與前座中央氣囊）；聰明 EYE 2.5 智能駕駛輔助科技 Level 2（ACC 0–210 km/h、Travel Assist 智慧車陣、Front Assist/AEB、Lane Assist 車道維持、Side Assist 4.0 90m 盲點、Exit Warning 2.0 開門警示、RTA 2.0 後方車流與行人煞車輔助、Turn Assist 轉彎車流、Front Cross Traffic Assist 前方橫向車流、Emergency Assist 3.0 緊急待援、Crew Protect Assist 乘員防護、Area View 360° 全車俯瞰顯影；2026年式升級自動停車輔助）；Matrix LED 2.0 智慧複眼頭燈組、動態序列式 LED 尾燈、Euro NCAP 五星",
        "airbags_count": 10,
        "has_hud": True,
        "has_360_cam": True,
        "silhouette": "wagon",
        "features": [
            "與第九代 Passat 共用 MQB Evo 平台與 265ps/40.8kg-m 動力，0–100 km/h 5.7 秒且標配 4x4 四驅與 DCC Plus 15段雙閥門電子懸吊",
            "690–1,920 L 旗艦巨無霸行李廂＋Cd=0.25 超低風阻＋鋁合金吊床式行李廂管理系統與後座尊榮舒眠套件",
            "座艙滿配 13吋螢幕、Smart Dials 智慧實體旋鈕、HUD、Canton 725W 14支音響、前後雙層隔音玻璃與雙前座 10氣囊深層按摩椅",
            "比同平台 Passat 430 TSI（197.8萬）親民 11 萬，2026年式同步補齊雙前座通風座椅、自動停車輔助與 Area View 360° 環景",
        ],
        "notes": "Škoda Taiwan 現行 Superb 車系中，L&K 頂規僅導入五門斜背轎車，Combi 旅行車官方最高編成即為 2.0 TSI 4x4 SportPlus（全面黑化運動外觀套件＋降低 15mm 懸吊＋DCC Plus）。2026年式定價調整為 186.8萬（+4萬）並新增雙前座通風座椅與自動停車輔助。車長達 4.90 米，購買前建議確認車位尺碼。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.skoda.com.tw/models/new-superb/allnewsuperbcombi25",
        "ref_url": "https://www.skoda.com.tw/_doc/c310c45d-a71f-4040-879c-43268d724f91",
        "sources": [
            {"url": "https://www.skoda.com.tw/models/new-superb/allnewsuperbcombi25", "used_for": "Škoda Taiwan 官方 All New Superb Combi 車款頁與官方 Sportline/SportPlus 內裝圖資"},
            {"url": "https://www.skoda.com.tw/_doc/c310c45d-a71f-4040-879c-43268d724f91", "used_for": "Škoda Taiwan 官方 Superb Combi 完整規格配備表 PDF（尺寸 4,902mm、車重 1,899kg、油耗 12.8 km/L、DCC Plus、10氣囊、Canton 音響、Area View）"},
            {"url": "https://c.8891.com.tw/news/skoda/octavia/21087", "used_for": "台灣 2026年式 Superb Combi 2.0 TSI 4x4 SportPlus 官方調價（186.8萬）與新增通風座椅／自動停車輔助資訊"},
        ],
        "images": {
            "photo": "images/skoda-superb-combi_ext.jpg",
            "interior": "images/skoda-superb-combi_int.jpg",
            "dim_svg": "images/skoda-superb-combi_dim.svg",
            "official_photo_url": "https://autos.yahoo.com.tw/p/r/w880/car-trim/June2025/895df202f56fce1c480cabc49f1940e4.jpeg",
            "official_interior_url": "https://cdn.skoda-auto.com/images/sites/zhtw-v2/0de8416c-4a1d-481c-8cb6-dc3897f0da57/23820b250a0efcda9c2637a93916c41b/ModelCharacterGalleryModule/b1495230eecad41e612cc0f8ebe3f7201e934991273aaaf8cc61493dd56240e4/Default_bp1440_1.webp",
        },
    },
    {
        "order": 8,
        "id": "skoda-octavia-combi-rs",
        "brand": "Škoda",
        "brand_full": "Škoda（台灣福斯集團 Škoda Taiwan）",
        "display_name": "Octavia Combi RS",
        "model": "New Škoda Octavia Combi RS（2.0 TSI 265hp）",
        "model_code": "2026年式・MY26 小改款頂規",
        "recommended_by": "Stewen",
        "category": "旅行車",
        "body_style": "歐洲性能旅行車（5門5座）",
        "distributor": "Škoda Taiwan（台灣福斯集團）",
        "origin": "捷克進口（Mladá Boleslav 廠）",
        "status": "販售中",
        "status_code": "active",
        "price_wan": 161.8,
        "price_short": "NT$161.8萬（2026年式）",
        "price_detail": "建議售價 NT$1,618,000（2026年式，為 Octavia Combi 車系最高階性能頂規；另有 Joy 119.8萬、1.5 TSI e-TEC 131.8萬、2.0 TSI 4x4 142.8萬）",
        "powertrain_type": "汽油渦輪",
        "engine_spec": "2.0L 直列四缸 TSI 渦輪增壓汽油引擎（EA888 EVO4）",
        "displacement_cc": 1984,
        "horsepower_ps": 265,
        "torque_kgm": 37.8,
        "power_detail": "最大馬力 265 hp / 5,250–6,500 rpm；最大扭力 37.8 kg-m / 1,600–4,500 rpm",
        "zero_to_hundred_s": 6.5,
        "zero_to_hundred_text": "6.5 秒（原廠公佈；極速 250 km/h）",
        "transmission": "7速雙離合器自手排（DSG，附方向盤換檔撥片）",
        "drivetrain": "前輪驅動（附 VAQ 電子限滑差速器）",
        "is_awd": False,
        "is_hybrid": False,
        "fuel_economy_kml": 13.8,
        "fuel_economy_detail": "平均 13.8 km/L（WLTC 測試值）・能源效率 3 級・年耗油量 1,087 L",
        "tax_annual_twd": 17410,
        "tax_detail": "NT$17,410／年（牌照稅 NT$11,230＋燃料費 NT$6,180）",
        "length_mm": 4709,
        "width_mm": 1829,
        "height_mm": 1455,
        "wheelbase_mm": 2681,
        "dimensions_text": "4,709 × 1,829 × 1,455 mm（軸距 2,681 mm）",
        "weight_kg": 1534,
        "turning_radius_m": 5.2,
        "fuel_tank_l": 50,
        "cargo_std_l": 640,
        "cargo_max_l": 1700,
        "cargo_detail": "標準 640 L ／ 後座 6/4 傾倒 1,700 L（附智慧體感電動尾門、後座椅快速傾倒拉桿、行李廂雙層底板、分隔網與固定組）",
        "chassis_brakes": "前麥花臣／後多連桿（RS 專屬運動化懸吊降 15mm）；四輪碟煞（紅色卡鉗）＋VAQ 電子限滑差速器＋Progressive Steering 漸進式轉向系統＋Driving Mode Selection 駕駛模式選擇",
        "tires_wheels": "225/40 R19・7.5J × 19吋 ELIAS 專屬鋁圈",
        "cockpit_tech": "10吋全螢幕全彩數位儀表、13吋觸控資訊娛樂系統（Touch Slider 觸控列、無線 Apple CarPlay/Android Auto）、HUD 投影式平視顯示器、RS 專屬 Suedia/真皮跑車座椅（雙前座電調附電熱、記憶及按摩功能）、HOD 電容感應三幅平把跑車方向盤、15W 通風降溫手機無線充電、8支揚聲器、三區恆溫空調、全景式電動玻璃天窗、KESSY Advanced 免鑰匙（接近解鎖/離車上鎖）、智慧體感電動尾門",
        "safety_adas": "10具 SRS 氣囊（含駕駛膝部與前座中央氣囊）；新世代聰明 EYE 智能駕駛輔助科技 Level 2（全速域 ACC、Travel Assist 智慧車陣輔助、Front Assist 含 AEB、Lane Assist 車道維持及偏移警示、Side Assist 盲點、Exit Warning 開門警示、RTA 後方車流警示、Emergency Assist 3.0 緊急待援、Traffic Jam Assist 塞車輔助、Crew Protect Assist 乘員防護、Driver Alert 疲勞警示）；Matrix LED 2.0 智慧複眼頭燈組、動態序列式 LED 尾燈",
        "airbags_count": 10,
        "has_hud": True,
        "has_360_cam": False,
        "silhouette": "wagon",
        "features": [
            "161.8萬享 265hp EA888 EVO4＋VAQ 電子限滑差速器＋漸進式轉向，與 Golf GTI 同源動力搭配 640–1,700L 實用旅行車大空間",
            "2026年式滿配 Matrix LED 2.0（單側 36 顆單體）、13吋中控大螢幕、HUD 抬頭顯示器、全景電動天窗與雙前座電調按摩椅",
            "全車標配 10 氣囊（含前座中央氣囊與駕駛膝部）＋聰明 EYE Level 2 全套智駕輔助，WLTC 油耗 13.8 km/L 兼顧日常代步",
            "4.71 米車長＋5.2 米靈活迴轉半徑，在 Focus ST X Wagon 停產後成為 160 萬級距唯一現售歐系性能旅行車",
        ],
        "notes": "小改款第四代 Octavia Combi RS 動力自 245hp 升級至 265hp（0–100 km/h 縮短至 6.5 秒），並全面換上 13吋資訊娛樂螢幕、Matrix LED 2.0 頭燈與 10氣囊。注意台規 MY26 配備倒車後方顯影與前後雷達，未配置 Area View 360° 環景與 DCC 電子懸吊；若有四驅需求可比較同門 Superb Combi SportPlus 或 Golf R Variant。",
        "user_pros": "",
        "user_cons": "",
        "official_url": "https://www.skoda.com.tw/models/new-octavia2024/newoctaviars24",
        "ref_url": "https://www.skoda.com.tw/_doc/2b12cea2-db24-4b1e-879d-4690ebee1128",
        "sources": [
            {"url": "https://www.skoda.com.tw/models/new-octavia2024/newoctaviars24", "used_for": "Škoda Taiwan 官方 Octavia RS 車款頁與官方 RS 內裝圖資"},
            {"url": "https://www.skoda.com.tw/_doc/2b12cea2-db24-4b1e-879d-4690ebee1128", "used_for": "Škoda Taiwan 官方 MY 2026 Octavia Combi RS 完整規格配備表 PDF（製表日期 2026.03：265hp/37.8kg-m、4,709mm、1,534kg、640L、WLTC 13.8 km/L 3級、10氣囊、VAQ）"},
        ],
        "images": {
            "photo": "images/skoda-octavia-combi-rs_ext.jpg",
            "interior": "images/skoda-octavia-combi-rs_int.jpg",
            "dim_svg": "images/skoda-octavia-combi-rs_dim.svg",
            "official_photo_url": "https://autos.yahoo.com.tw/p/r/w880/car-trim/October2024/5e0f51adf911c194e0b09421405ba56f.jpeg",
            "official_interior_url": "https://cdn.skoda-auto.com/images/sites/zhtw-v2/ade23a48-c5db-4cd6-957c-cb611bed318e/6af589a0d951758ef5908c700c5b6c3f/ModelCharacterGalleryModule/b1495230eecad41e612cc0f8ebe3f7201e934991273aaaf8cc61493dd56240e4/Default_bp1440_1.webp",
        },
    },
]


def make_dim_svg(car):
    """Create a crisp, proportional technical dimension blueprint SVG for each car."""
    L = car["length_mm"]
    W = car["width_mm"]
    H = car["height_mm"]
    WB = car["wheelbase_mm"]
    sil = car["silhouette"]

    # Scale side profile proportionally (max length 5000mm -> 410px)
    scale = 400.0 / 5000.0
    car_w = L * scale
    car_h = H * scale
    wb_px = WB * scale

    x0 = 60 + (400 - car_w) / 2.0
    y_ground = 218.0
    y_top = y_ground - car_h

    # Wheel positions
    wheel_r = 22.0 if sil == "suv" else 19.5
    front_x = x0 + car_w * 0.205
    rear_x = front_x + wb_px
    if rear_x > x0 + car_w - wheel_r - 12:
        shift = (x0 + car_w - wheel_r - 14) - rear_x
        front_x += shift * 0.5
        rear_x += shift * 0.5

    # Silhouette body path (side view facing left)
    if sil == "hatch":
        body_path = (
            f"M {x0+10:.1f},{y_ground-16:.1f} "
            f"Q {x0:.1f},{y_ground-24:.1f} {x0+4:.1f},{y_ground-48:.1f} "
            f"Q {x0+10:.1f},{y_ground-62:.1f} {x0+car_w*0.24:.1f},{y_ground-68:.1f} "
            f"L {x0+car_w*0.44:.1f},{y_top+4:.1f} "
            f"Q {x0+car_w*0.64:.1f},{y_top:.1f} {x0+car_w*0.86:.1f},{y_top+6:.1f} "
            f"L {x0+car_w-4:.1f},{y_ground-52:.1f} "
            f"Q {x0+car_w:.1f},{y_ground-26:.1f} {x0+car_w-8:.1f},{y_ground-16:.1f} Z"
        )
        win_path = (
            f"M {x0+car_w*0.28:.1f},{y_ground-66:.1f} "
            f"L {x0+car_w*0.46:.1f},{y_top+11:.1f} "
            f"L {x0+car_w*0.79:.1f},{y_top+13:.1f} "
            f"L {x0+car_w*0.86:.1f},{y_ground-64:.1f} Z"
        )
    elif sil == "suv":
        body_path = (
            f"M {x0+12:.1f},{y_ground-22:.1f} "
            f"Q {x0:.1f},{y_ground-32:.1f} {x0+4:.1f},{y_ground-66:.1f} "
            f"Q {x0+10:.1f},{y_ground-82:.1f} {x0+car_w*0.28:.1f},{y_ground-86:.1f} "
            f"L {x0+car_w*0.46:.1f},{y_top+4:.1f} "
            f"Q {x0+car_w*0.68:.1f},{y_top:.1f} {x0+car_w*0.87:.1f},{y_top+6:.1f} "
            f"L {x0+car_w-4:.1f},{y_ground-62:.1f} "
            f"Q {x0+car_w:.1f},{y_ground-32:.1f} {x0+car_w-10:.1f},{y_ground-22:.1f} Z"
        )
        win_path = (
            f"M {x0+car_w*0.32:.1f},{y_ground-82:.1f} "
            f"L {x0+car_w*0.48:.1f},{y_top+13:.1f} "
            f"L {x0+car_w*0.83:.1f},{y_top+15:.1f} "
            f"L {x0+car_w*0.90:.1f},{y_ground-80:.1f} Z"
        )
    else:  # wagon
        body_path = (
            f"M {x0+10:.1f},{y_ground-16:.1f} "
            f"Q {x0:.1f},{y_ground-24:.1f} {x0+4:.1f},{y_ground-48:.1f} "
            f"Q {x0+10:.1f},{y_ground-60:.1f} {x0+car_w*0.25:.1f},{y_ground-65:.1f} "
            f"L {x0+car_w*0.43:.1f},{y_top+3:.1f} "
            f"L {x0+car_w*0.88:.1f},{y_top+5:.1f} "
            f"L {x0+car_w-3:.1f},{y_ground-50:.1f} "
            f"Q {x0+car_w:.1f},{y_ground-26:.1f} {x0+car_w-8:.1f},{y_ground-16:.1f} Z"
        )
        win_path = (
            f"M {x0+car_w*0.29:.1f},{y_ground-63:.1f} "
            f"L {x0+car_w*0.45:.1f},{y_top+10:.1f} "
            f"L {x0+car_w*0.85:.1f},{y_top+12:.1f} "
            f"L {x0+car_w*0.92:.1f},{y_ground-61:.1f} Z"
        )

    # Front view box on right side
    fw = W * scale
    fx0 = 540 + (170 - fw) / 2.0
    fy_top = y_ground - car_h
    front_body = (
        f"M {fx0+6:.1f},{y_ground-18:.1f} "
        f"L {fx0:.1f},{y_ground-50:.1f} "
        f"L {fx0+fw*0.14:.1f},{fy_top+6:.1f} "
        f"Q {fx0+fw*0.5:.1f},{fy_top:.1f} {fx0+fw*0.86:.1f},{fy_top+6:.1f} "
        f"L {fx0+fw:.1f},{y_ground-50:.1f} "
        f"L {fx0+fw-6:.1f},{y_ground-18:.1f} Z"
    )
    front_win = (
        f"M {fx0+fw*0.14:.1f},{y_ground-56:.1f} "
        f"L {fx0+fw*0.21:.1f},{fy_top+12:.1f} "
        f"L {fx0+fw*0.79:.1f},{fy_top+12:.1f} "
        f"L {fx0+fw*0.86:.1f},{y_ground-56:.1f} Z"
    )

    cargo_txt = f"{car['cargo_std_l']}–{car['cargo_max_l']} L" if car["cargo_max_l"] else f"約 {car['cargo_std_l']} L"
    title = f"{car['brand']} {car['display_name']}"
    sub = f"{car['body_style']}・台灣總代理官方尺碼"

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 400" width="760" height="400">
  <defs>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#ece7dc" stroke-width="0.8"/>
    </pattern>
  </defs>
  <rect width="760" height="400" fill="#fbf9f4"/>
  <rect width="760" height="315" fill="url(#grid)"/>

  <!-- Header -->
  <text x="28" y="34" font-family="Noto Sans TC, sans-serif" font-size="16" font-weight="700" fill="#1c211e">{title}</text>
  <text x="28" y="54" font-family="Noto Sans TC, sans-serif" font-size="12" fill="#6e756f">{sub}</text>
  <rect x="615" y="18" width="117" height="26" rx="13" fill="#e7efe9"/>
  <text x="673.5" y="35" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#244236">{car['horsepower_ps']} ps / {car['torque_kgm']} kgm</text>

  <!-- Ground line -->
  <line x1="28" y1="{y_ground}" x2="732" y2="{y_ground}" stroke="#cfc8ba" stroke-width="1.5"/>

  <!-- SIDE VIEW -->
  <path d="{body_path}" fill="#e7efe9" stroke="#244236" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="{win_path}" fill="#ffffff" stroke="#244236" stroke-width="1.5" stroke-linejoin="round"/>
  <!-- Wheels -->
  <circle cx="{front_x:.1f}" cy="{y_ground-wheel_r:.1f}" r="{wheel_r:.1f}" fill="#244236"/>
  <circle cx="{front_x:.1f}" cy="{y_ground-wheel_r:.1f}" r="{wheel_r*0.56:.1f}" fill="#f6f3ec"/>
  <circle cx="{rear_x:.1f}" cy="{y_ground-wheel_r:.1f}" r="{wheel_r:.1f}" fill="#244236"/>
  <circle cx="{rear_x:.1f}" cy="{y_ground-wheel_r:.1f}" r="{wheel_r*0.56:.1f}" fill="#f6f3ec"/>

  <!-- Dimension: Length (top) -->
  <line x1="{x0:.1f}" y1="{y_top-24:.1f}" x2="{x0+car_w:.1f}" y2="{y_top-24:.1f}" stroke="#b85d32" stroke-width="1.5"/>
  <line x1="{x0:.1f}" y1="{y_top-30:.1f}" x2="{x0:.1f}" y2="{y_ground-48:.1f}" stroke="#b85d32" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="{x0+car_w:.1f}" y1="{y_top-30:.1f}" x2="{x0+car_w:.1f}" y2="{y_ground-48:.1f}" stroke="#b85d32" stroke-width="1" stroke-dasharray="3,3"/>
  <rect x="{x0+car_w/2-62:.1f}" y="{y_top-35:.1f}" width="124" height="21" rx="4" fill="#fbf9f4" stroke="#b85d32" stroke-width="1"/>
  <text x="{x0+car_w/2:.1f}" y="{y_top-20.5:.1f}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" fill="#b85d32">車長 {L:,} mm</text>

  <!-- Dimension: Wheelbase (bottom) -->
  <line x1="{front_x:.1f}" y1="{y_ground+22:.1f}" x2="{rear_x:.1f}" y2="{y_ground+22:.1f}" stroke="#244236" stroke-width="1.5"/>
  <line x1="{front_x:.1f}" y1="{y_ground+4:.1f}" x2="{front_x:.1f}" y2="{y_ground+28:.1f}" stroke="#244236" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="{rear_x:.1f}" y1="{y_ground+4:.1f}" x2="{rear_x:.1f}" y2="{y_ground+28:.1f}" stroke="#244236" stroke-width="1" stroke-dasharray="3,3"/>
  <rect x="{(front_x+rear_x)/2-58:.1f}" y="{y_ground+12:.1f}" width="116" height="20" rx="4" fill="#fbf9f4" stroke="#244236" stroke-width="1"/>
  <text x="{(front_x+rear_x)/2:.1f}" y="{y_ground+26:.1f}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#244236">軸距 {WB:,} mm</text>

  <!-- FRONT VIEW -->
  <path d="{front_body}" fill="#e7efe9" stroke="#244236" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="{front_win}" fill="#ffffff" stroke="#244236" stroke-width="1.5" stroke-linejoin="round"/>
  <!-- Front tires -->
  <rect x="{fx0+8:.1f}" y="{y_ground-20:.1f}" width="18" height="20" rx="3" fill="#244236"/>
  <rect x="{fx0+fw-26:.1f}" y="{y_ground-20:.1f}" width="18" height="20" rx="3" fill="#244236"/>
  <!-- Headlights -->
  <rect x="{fx0+10:.1f}" y="{y_ground-48:.1f}" width="22" height="8" rx="3" fill="#ffffff" stroke="#244236" stroke-width="1.2"/>
  <rect x="{fx0+fw-32:.1f}" y="{y_ground-48:.1f}" width="22" height="8" rx="3" fill="#ffffff" stroke="#244236" stroke-width="1.2"/>

  <!-- Dimension: Width (bottom front) -->
  <line x1="{fx0:.1f}" y1="{y_ground+22:.1f}" x2="{fx0+fw:.1f}" y2="{y_ground+22:.1f}" stroke="#3b6d8c" stroke-width="1.5"/>
  <line x1="{fx0:.1f}" y1="{y_ground+4:.1f}" x2="{fx0:.1f}" y2="{y_ground+28:.1f}" stroke="#3b6d8c" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="{fx0+fw:.1f}" y1="{y_ground+4:.1f}" x2="{fx0+fw:.1f}" y2="{y_ground+28:.1f}" stroke="#3b6d8c" stroke-width="1" stroke-dasharray="3,3"/>
  <rect x="{fx0+fw/2-58:.1f}" y="{y_ground+12:.1f}" width="116" height="20" rx="4" fill="#fbf9f4" stroke="#3b6d8c" stroke-width="1"/>
  <text x="{fx0+fw/2:.1f}" y="{y_ground+26:.1f}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#3b6d8c">車寬 {W:,} mm</text>

  <!-- Dimension: Height (right side of front view) -->
  <line x1="{fx0+fw+18:.1f}" y1="{fy_top:.1f}" x2="{fx0+fw+18:.1f}" y2="{y_ground:.1f}" stroke="#244236" stroke-width="1.5"/>
  <line x1="{fx0+fw*0.86:.1f}" y1="{fy_top:.1f}" x2="{fx0+fw+24:.1f}" y2="{fy_top:.1f}" stroke="#244236" stroke-width="1" stroke-dasharray="3,3"/>
  <text x="{fx0+fw+26:.1f}" y="{(fy_top+y_ground)/2+4:.1f}" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600" fill="#244236">高 {H:,}</text>

  <!-- Bottom Spec Strip -->
  <rect x="0" y="315" width="760" height="85" fill="#ffffff"/>
  <line x1="0" y1="315" x2="760" y2="315" stroke="#e2ddd3" stroke-width="1"/>

  <g font-family="Noto Sans TC, sans-serif">
    <text x="34" y="343" font-size="11" fill="#6e756f">行李廂容積</text>
    <text x="34" y="366" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#1c211e">{cargo_txt}</text>

    <line x1="210" y1="330" x2="210" y2="380" stroke="#e2ddd3" stroke-width="1"/>
    <text x="230" y="343" font-size="11" fill="#6e756f">空車重</text>
    <text x="230" y="366" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#1c211e">{car['weight_kg']:,} kg</text>

    <line x1="365" y1="330" x2="365" y2="380" stroke="#e2ddd3" stroke-width="1"/>
    <text x="385" y="343" font-size="11" fill="#6e756f">最小迴轉半徑</text>
    <text x="385" y="366" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#1c211e">{car['turning_radius_m']} m</text>

    <line x1="515" y1="330" x2="515" y2="380" stroke="#e2ddd3" stroke-width="1"/>
    <text x="535" y="343" font-size="11" fill="#6e756f">原廠輪胎尺碼</text>
    <text x="535" y="366" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="700" fill="#1c211e">{car['tires_wheels'].split('・')[0]}</text>
  </g>
</svg>
"""
    return svg


def main():
    # Reverse default list order: Passat (1) -> Golf R Variant (2) -> CX-60 (3) -> GR Yaris (4) -> Focus ST (5) -> Focus ST-Line (6)
    ordered_cars = list(reversed(CARS))
    for idx, car in enumerate(ordered_cars, start=1):
        car["order"] = idx
    CARS[:] = ordered_cars

    tz_tw = timezone(timedelta(hours=8))
    now_str = datetime.now(tz_tw).strftime("%Y-%m-%d %H:%M")

    for car in CARS:
        svg = make_dim_svg(car)
        svg_path = os.path.join(SITE_IMGS, f"{car['id']}_dim.svg")
        with open(svg_path, "w", encoding="utf-8") as f:
            f.write(svg)
        res_path = os.path.join(RESEARCH_DIR, f"{car['id']}.json")
        with open(res_path, "w", encoding="utf-8") as f:
            json.dump(car, f, ensure_ascii=False, indent=2)

    payload = {
        "meta": {
            "title": "車輛候選清單｜台灣總代理頂規規格與比較",
            "updated_at": now_str,
            "count": len(CARS),
            "default_compare_ids": [
                "vw-golf-r-variant",
                "vw-passat",
                "mazda-cx60",
            ],
        },
        "cars": CARS,
    }

    with open(os.path.join(SITE_DATA, "cars.json"), "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    with open(os.path.join(SITE_DATA, "cars.js"), "w", encoding="utf-8") as f:
        f.write("// Auto-generated by scripts/generate_assets_and_data.py\nwindow.CAR_DATA = ")
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write(";\n")

    print(f"Generated {len(CARS)} cars -> site/data/cars.json, cars.js, research/*.json, and site/images/*_dim.svg")


if __name__ == "__main__":
    main()
