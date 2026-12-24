#!/usr/bin/env python3
"""
Sync Stays.xlsx and standalone JSON registries into data/staysData.json and data/bundle-data.js.
Zero external Python dependencies (uses stdlib zipfile + xml.etree.ElementTree).
"""
import datetime
import json
import os
import zipfile
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX_PATH = os.path.join(os.path.dirname(ROOT), "Stays.xlsx")
DATA_DIR = os.path.join(ROOT, "data")

NS = {
    "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}

MAJOR_GROUPS = {
    "Marriott": "Marriott",
    "Hilton": "Hilton",
    "IHG": "IHG",
    "Hyatt": "Hyatt",
    "Accor": "Accor",
    "Mandarin Oriental": "Mandarin Oriental",
    "Rosewood": "Rosewood",
    "The Peninsula": "The Peninsula",
    "The Peninsula Hotels": "The Peninsula",
    "GHA Discovery": "GHA Discovery",
    "GHA": "GHA Discovery",
}

INFERRED_TIER_OVERRIDES = {
    "mgm reserve qingdao": ("Luxury", "inferred"),
    "bellagio by mgm shanghai": ("Luxury", "inferred"),
    "the grand hotel taipei": ("Upper Upscale", "inferred"),
    "midtown richardson kaohsiung bo ai": ("Midscale & Upper Midscale", "inferred"),
    "del style osaka-higashitemma": ("Midscale & Upper Midscale", "inferred"),
    "four seasons resort bora bora": ("Ultra-Luxury", "matrix"),
    "hoshinoya okinawa": ("Ultra-Luxury", "inferred"),
    "joali being": ("Ultra-Luxury", "inferred"),
    "the puli shanghai": ("Luxury", "inferred"),
}


def col_to_idx(col: str) -> int:
    n = 0
    for ch in col:
        if ch.isalpha():
            n = n * 26 + (ord(ch.upper()) - ord("A") + 1)
    return n - 1


def excel_date(serial) -> str:
    if serial in (None, ""):
        return ""
    if isinstance(serial, str) and ("-" in serial or "/" in serial):
        return serial
    base = datetime.datetime(1899, 12, 30)
    dt = base + datetime.timedelta(days=float(serial))
    return dt.strftime("%Y-%m-%d")


def excel_time(serial) -> str:
    if serial in (None, ""):
        return ""
    if isinstance(serial, str) and ":" in serial:
        return serial
    total_mins = round(float(serial) * 24 * 60)
    h, m = divmod(total_mins, 60)
    return f"{h:02d}:{m:02d}"


def num(val, default=0.0):
    if val in (None, ""):
        return default
    try:
        return round(float(val), 2)
    except (ValueError, TypeError):
        return default


def int_num(val, default=0):
    if val in (None, ""):
        return default
    try:
        return int(round(float(val)))
    except (ValueError, TypeError):
        return default


def build_brand_lookup(brand_matrix):
    lookup = {}
    for grp in brand_matrix["groups"]:
        for b in grp["brands"]:
            keys = [b["name"].strip().lower()] + [a.strip().lower() for a in b.get("aliases", [])]
            for k in keys:
                lookup[k] = (grp["id"], b["tier"], b["id"], b["name"])
    return lookup


def infer_payment_method(cash, points, free_nights):
    has_cash = cash > 0
    has_pts = points > 0
    has_fn = free_nights > 0
    if has_cash and not has_pts and not has_fn:
        return "Cash"
    if has_pts and not has_cash and not has_fn:
        return "Points"
    if has_fn and not has_cash and not has_pts:
        return "Free Night"
    if has_cash and (has_pts or has_fn):
        return "Cash + Points/FN"
    if has_pts and has_fn:
        return "Points + Free Night"
    return "Unspecified"


def read_xlsx(path):
    sheets = {}
    with zipfile.ZipFile(path) as z:
        sst = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall("m:si", NS):
                sst.append("".join(t.text or "" for t in si.findall(".//m:t", NS)))
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {el.attrib["Id"]: el.attrib["Target"] for el in rels}
        for s in wb.findall(".//m:sheet", NS):
            name = s.attrib["name"]
            rid = s.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            target = "xl/" + rel_map[rid].lstrip("/")
            root = ET.fromstring(z.read(target))
            rows = []
            for r in root.findall(".//m:sheetData/m:row", NS):
                rd = {}
                for c in r.findall("m:c", NS):
                    ref = c.attrib["r"]
                    idx = col_to_idx("".join(ch for ch in ref if ch.isalpha()))
                    t = c.attrib.get("t")
                    v = c.find("m:v", NS)
                    val = None
                    if t == "s" and v is not None:
                        val = sst[int(v.text)]
                    elif t == "inlineStr":
                        val = "".join(x.text or "" for x in c.findall(".//m:t", NS))
                    elif v is not None:
                        val = v.text
                    rd[idx] = val
                rows.append(rd)
            sheets[name] = rows
    return sheets


def parse_record_rows(rows, brand_lookup, prefix="stay"):
    if not rows:
        return []
    max_c = max(max(r.keys()) for r in rows if r) + 1
    headers = [rows[0].get(i, "") for i in range(max_c)]
    out = []
    for idx, r in enumerate(rows[1:], start=1):
        raw = {headers[i]: (r.get(i) or "").strip() if isinstance(r.get(i), str) else r.get(i) for i in range(len(headers))}
        hotel_name = str(raw.get("Hotel Name") or "").strip()
        if not hotel_name:
            continue
        brand_raw = str(raw.get("Hotel Brand") or "").strip()
        chain_raw = str(raw.get("Hotel Chain") or "").strip()
        check_in = excel_date(raw.get("Check-in Date"))
        check_out = excel_date(raw.get("Check-out Date"))
        nights = int_num(raw.get("Nights"), 0)
        if nights == 0 and check_in and check_out:
            try:
                d1 = datetime.date.fromisoformat(check_in)
                d2 = datetime.date.fromisoformat(check_out)
                nights = max(1, (d2 - d1).days)
            except ValueError:
                nights = 0

        cash = num(raw.get("Cost in Cash"), 0.0)
        pts = int_num(raw.get("Cost in Points"), 0)
        fn = int_num(raw.get("Cost in Free Nights"), 0)
        currency = str(raw.get("Currency") or "CNY").strip() or "CNY"

        # Resolve Group + Tier from Brand Matrix or Overrides
        bkey = brand_raw.lower()
        hkey = hotel_name.lower()
        group = MAJOR_GROUPS.get(chain_raw, "Independent & Regional")
        brand_id = None
        tier = "Upscale"
        tier_source = "inferred"

        if bkey in brand_lookup:
            m_grp, m_tier, m_bid, _ = brand_lookup[bkey]
            if group == "Independent & Regional":
                group = m_grp
            tier = m_tier
            brand_id = m_bid
            tier_source = "matrix"

        if hkey in INFERRED_TIER_OVERRIDES:
            tier, tier_source = INFERRED_TIER_OVERRIDES[hkey]

        stay_type_raw = str(raw.get("Stay Type") or "Leisure").strip()
        purpose = "Business" if stay_type_raw.lower() == "business" else "Leisure"

        rec = {
            "id": f"{prefix}-{idx:03d}",
            "confirmationNumber": str(raw.get("Confirmation Number") or "").strip(),
            "hotelName": hotel_name,
            "brand": brand_raw,
            "brandId": brand_id,
            "originalChain": chain_raw,
            "group": group,
            "tier": tier,
            "tierSource": tier_source,
            "city": str(raw.get("City") or "").strip(),
            "country": str(raw.get("Country / Region") or "").strip(),
            "checkInDate": check_in,
            "checkOutDate": check_out,
            "checkInTime": excel_time(raw.get("Check-in Time")),
            "checkOutTime": excel_time(raw.get("Check-out Time")),
            "nights": nights,
            "roomNumber": str(raw.get("Room Number") or "").strip(),
            "roomType": str(raw.get("Room Type") or "").strip(),
            "roomView": str(raw.get("Room View") or "").strip(),
            "purpose": purpose,
            "loyaltyProgram": str(raw.get("Loyalty Program") or "").strip(),
            "loyaltyLevel": str(raw.get("Loyalty Program Level") or "").strip(),
            "costCash": cash,
            "currency": currency,
            "costPoints": pts,
            "costFreeNights": fn,
            "pointsNights": int_num(raw.get("Points Nights"), 0),
            "paymentMethod": infer_payment_method(cash, pts, fn),
            "overallRating": num(raw.get("Overall Rating"), 0.0),
            "roomsRating": num(raw.get("Rooms Ratings"), 0.0),
            "serviceRating": num(raw.get("Service Ratings"), 0.0),
            "locationRating": num(raw.get("Location Ratings"), 0.0),
            "foodRating": num(raw.get("Food Ratings"), 0.0),
            "notes": str(raw.get("Notes") or "").strip(),
            "basePointsEarned": int_num(raw.get("Base Points Earned"), 0),
            "bonusPointsEarned": int_num(raw.get("Bonus Points Earned"), 0),
            "extraPointsEarned": int_num(raw.get("Extra Points Earned"), 0),
            "qualifyingNights": int_num(raw.get("Qualifying Nights"), 0),
            "qualifyingSpend": num(raw.get("Qualifying Spend"), 0.0),
            "qualifyingSpendCurrency": str(raw.get("Qualifying Spend Currency") or "").strip(),
            "perks": str(raw.get("Perks") or "").strip(),
        }
        out.append(rec)
    return out


def parse_dropdowns(rows):
    opts = {}
    for r in rows:
        if 0 in r and r[0]:
            key = str(r[0]).strip()
            vals = [str(r[i]).strip() for i in sorted(r.keys()) if i > 0 and r.get(i)]
            if key == "Stay Type":
                vals = ["Business" if v.lower() == "business" else v for v in vals]
            opts[key] = vals
    return opts


def main():
    with open(os.path.join(DATA_DIR, "brandMatrix.json"), "r", encoding="utf-8") as f:
        brand_matrix = json.load(f)
    with open(os.path.join(DATA_DIR, "awardsRegistry.json"), "r", encoding="utf-8") as f:
        awards_registry = json.load(f)
    with open(os.path.join(DATA_DIR, "moFanRegistry.json"), "r", encoding="utf-8") as f:
        mo_fan_registry = json.load(f)
    manifest_path = os.path.join(DATA_DIR, "logoManifest.json")
    logo_manifest = {}
    if os.path.exists(manifest_path):
        with open(manifest_path, "r", encoding="utf-8") as f:
            logo_manifest = json.load(f)

    # Also auto-discover any local MO fan files dropped into assets/mo-fans/
    mo_fan_dir = os.path.join(ROOT, "assets", "mo-fans")
    mo_fan_manifest = {}
    if os.path.isdir(mo_fan_dir):
        for fn in sorted(os.listdir(mo_fan_dir)):
            if fn.startswith("."):
                continue
            ext = os.path.splitext(fn)[1].lower()
            if ext in (".svg", ".png", ".webp", ".jpg", ".jpeg"):
                mo_fan_manifest[os.path.splitext(fn)[0]] = f"assets/mo-fans/{fn}"

    brand_lookup = build_brand_lookup(brand_matrix)
    sheets = read_xlsx(XLSX_PATH)

    stays = parse_record_rows(sheets.get("Stays", []), brand_lookup, prefix="stay")
    wishlist = parse_record_rows(sheets.get("Wishlist", []), brand_lookup, prefix="wish")
    dropdowns = parse_dropdowns(sheets.get("dropdown options", []))

    stays_payload = {
        "_meta": {
            "sourceFile": "Stays.xlsx",
            "syncedAt": datetime.datetime.now().isoformat(timespec="seconds"),
            "staysCount": len(stays),
            "wishlistCount": len(wishlist),
            "totalNights": sum(s["nights"] for s in stays),
            "totalCashCNY": round(sum(s["costCash"] for s in stays), 2),
        },
        "stays": stays,
        "wishlist": wishlist,
        "dropdownOptions": dropdowns,
    }

    with open(os.path.join(DATA_DIR, "staysData.json"), "w", encoding="utf-8") as f:
        json.dump(stays_payload, f, ensure_ascii=False, indent=2)

    bundle = {
        "staysData": stays_payload,
        "brandMatrix": brand_matrix,
        "awardsRegistry": awards_registry,
        "moFanRegistry": mo_fan_registry,
        "logoManifest": logo_manifest,
        "moFanManifest": mo_fan_manifest,
    }
    js_content = (
        "// Auto-generated by scripts/sync_excel.py — mirrors standalone JSON files in data/ for zero-CORS file:// loading.\n"
        "window.__ARCHIVE_DATA__ = "
        + json.dumps(bundle, ensure_ascii=False, indent=2)
        + ";\n"
    )
    with open(os.path.join(DATA_DIR, "bundle-data.js"), "w", encoding="utf-8") as f:
        f.write(js_content)

    print(
        f"Synced successfully: {len(stays)} stays ({stays_payload['_meta']['totalNights']} nights, "
        f"{stays_payload['_meta']['totalCashCNY']:.2f} CNY), {len(wishlist)} wishlist properties."
    )


if __name__ == "__main__":
    main()
