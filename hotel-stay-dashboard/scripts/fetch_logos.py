#!/usr/bin/env python3
"""
Download verified official hotel brand SVG logos from Simple Icons CDN & Wikimedia Commons
into assets/logos/ and generate data/logoManifest.json.
"""
import json
import os
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO_DIR = os.path.join(ROOT, "assets", "logos")
MANIFEST_PATH = os.path.join(ROOT, "data", "logoManifest.json")
os.makedirs(LOGO_DIR, exist_ok=True)

UA = "PersonalHotelArchiveBot/1.0 (https://github.com/personal-archive; local-study)"

# Primary sources: (brand_id, list of candidate sources)
# Candidate tuple: ("simpleicons", slug, hex_or_none) | ("wikimedia_file", exact_filename) | ("wikimedia_search", query)
TARGETS = {
    # Marriott
    "ritz-carlton": [
        ("simpleicons", "ritzcarlton", "1B1917"),
        ("wikimedia_file", "The-Ritz-Carlton-Berlin-Logo.svg"),
        ("wikimedia_search", "Ritz-Carlton logo svg"),
    ],
    "marriott-hotels": [
        ("simpleicons", "marriott", "A70023"),
        ("wikimedia_file", "Marriott_Logo.svg"),
    ],
    "st-regis": [
        ("wikimedia_file", "St. Regis Hotels & Resorts logo.svg"),
        ("wikimedia_search", "St. Regis Hotels logo svg"),
    ],
    "jw-marriott": [
        ("wikimedia_file", "JW Marriott Hotels Logo.svg"),
        ("wikimedia_search", "JW Marriott logo svg"),
    ],
    "w-hotels": [
        ("wikimedia_file", "W Hotels Logo.svg"),
        ("wikimedia_search", "W Hotels logo svg"),
    ],
    "westin": [
        ("wikimedia_file", "Westin Hotels & Resorts logo.svg"),
        ("wikimedia_search", "Westin Hotels logo svg"),
    ],
    "sheraton": [
        ("wikimedia_file", "Sheraton (1).svg"),
        ("wikimedia_file", "Sheraton Hotels and Resorts.svg"),
        ("wikimedia_search", "Sheraton logo svg"),
    ],
    "autograph-collection": [
        ("wikimedia_file", "AutographCollection.svg"),
        ("wikimedia_search", "Autograph Collection logo svg"),
    ],
    "edition": [
        ("wikimedia_search", "Edition Hotels logo svg"),
    ],
    "luxury-collection": [
        ("wikimedia_search", "The Luxury Collection logo svg"),
    ],
    "le-meridien": [
        ("wikimedia_file", "LeMeridien.svg"),
        ("wikimedia_search", "Le Meridien logo svg"),
    ],
    "renaissance": [
        ("wikimedia_file", "RenaissanceHotelsNew.svg"),
        ("wikimedia_search", "Renaissance Hotels logo svg"),
    ],
    "courtyard": [
        ("wikimedia_search", "Courtyard by Marriott logo svg"),
    ],
    "four-points": [
        ("wikimedia_search", "Four Points by Sheraton logo svg"),
    ],
    "aloft": [
        ("wikimedia_search", "Aloft Hotels logo svg"),
    ],
    "moxy": [
        ("wikimedia_search", "Moxy Hotels logo svg"),
    ],
    "fairfield": [
        ("wikimedia_search", "Fairfield Inn Marriott logo svg"),
    ],
    "residence-inn": [
        ("wikimedia_search", "Residence Inn logo svg"),
    ],
    "springhill": [
        ("wikimedia_search", "SpringHill Suites logo svg"),
    ],
    "bulgari": [
        ("wikimedia_file", "Bulgari logo.svg"),
        ("wikimedia_search", "Bulgari logo svg"),
    ],
    "ac-hotels": [
        ("wikimedia_search", "AC Hotels logo svg"),
    ],
    "delta-hotels": [
        ("wikimedia_search", "Delta Hotels logo svg"),
    ],

    # Hilton
    "hilton-hotels": [
        ("simpleicons", "hiltonhotelsandresorts", "1E4380"),
        ("simpleicons", "hilton", "1E4380"),
        ("wikimedia_file", "HiltonHotelsLogo.svg"),
    ],
    "waldorf-astoria": [
        ("wikimedia_file", "Waldorf-Astoria-Logo.svg"),
        ("wikimedia_file", "WaldorfLogo.svg"),
        ("wikimedia_search", "Waldorf Astoria logo svg"),
    ],
    "conrad": [
        ("wikimedia_file", "ConradHotelsLogo.svg"),
        ("wikimedia_search", "Conrad Hotels logo svg"),
    ],
    "hampton": [
        ("wikimedia_file", "Hampton by Hilton logo.svg"),
        ("wikimedia_search", "Hampton by Hilton logo svg"),
    ],
    "doubletree": [
        ("wikimedia_search", "DoubleTree by Hilton logo svg"),
    ],
    "hilton-garden-inn": [
        ("wikimedia_search", "Hilton Garden Inn logo svg"),
    ],
    "embassy-suites": [
        ("wikimedia_search", "Embassy Suites logo svg"),
    ],
    "curio": [
        ("wikimedia_search", "Curio Collection Hilton logo svg"),
    ],
    "canopy": [
        ("wikimedia_search", "Canopy by Hilton logo svg"),
    ],
    "homewood-suites": [
        ("wikimedia_search", "Homewood Suites logo svg"),
    ],
    "tru": [
        ("wikimedia_search", "Tru by Hilton logo svg"),
    ],

    # IHG
    "regent": [
        ("wikimedia_file", "Regent Hotels & Resorts logo.svg"),
        ("wikimedia_search", "Regent Hotels logo svg"),
    ],
    "intercontinental": [
        ("simpleicons", "intercontinental", "1B1917"),
        ("wikimedia_search", "InterContinental Hotels logo svg"),
        ("wikimedia_file", "IHG Hotels & Resorts logo.svg"),
    ],
    "holiday-inn": [
        ("wikimedia_file", "Holiday Inn by IHG logo.svg"),
        ("wikimedia_search", "Holiday Inn logo svg"),
    ],
    "holiday-inn-express": [
        ("wikimedia_search", "Holiday Inn Express logo svg"),
    ],
    "crowne-plaza": [
        ("wikimedia_search", "Crowne Plaza logo svg"),
    ],
    "six-senses": [
        ("wikimedia_search", "Six Senses logo svg"),
    ],
    "kimpton": [
        ("wikimedia_search", "Kimpton Hotels logo svg"),
    ],
    "hotel-indigo": [
        ("wikimedia_search", "Hotel Indigo logo svg"),
    ],
    "staybridge": [
        ("wikimedia_search", "Staybridge Suites logo svg"),
    ],
    "candlewood": [
        ("wikimedia_search", "Candlewood Suites logo svg"),
    ],
    "iberostar": [
        ("wikimedia_search", "Iberostar logo svg"),
    ],

    # Hyatt
    "park-hyatt": [
        ("wikimedia_search", "Park Hyatt logo svg"),
        ("wikimedia_file", "Hyatt Logo.svg"),
    ],
    "grand-hyatt": [
        ("wikimedia_file", "Grand Hyatt logo.svg"),
        ("wikimedia_search", "Grand Hyatt logo svg"),
    ],
    "hyatt-regency": [
        ("wikimedia_search", "Hyatt Regency logo svg"),
    ],
    "andaz": [
        ("wikimedia_search", "Andaz logo svg"),
    ],
    "hyatt-place": [
        ("wikimedia_search", "Hyatt Place logo svg"),
    ],
    "hyatt-house": [
        ("wikimedia_search", "Hyatt House logo svg"),
    ],
    "hyatt-centric": [
        ("wikimedia_search", "Hyatt Centric logo svg"),
    ],
    "alila": [
        ("wikimedia_search", "Alila Hotels logo svg"),
    ],

    # Accor
    "raffles": [
        ("wikimedia_search", "Raffles Hotels logo svg"),
    ],
    "fairmont": [
        ("wikimedia_file", "Fairmont Hotels and Resorts logo.svg"),
        ("wikimedia_search", "Fairmont Hotels logo svg"),
    ],
    "sofitel": [
        ("wikimedia_file", "Sofitel.svg"),
        ("wikimedia_search", "Sofitel logo svg"),
    ],
    "novotel": [
        ("wikimedia_file", "Novotel logo (2016).svg"),
        ("wikimedia_file", "Logo Novotel Hotels.svg"),
        ("wikimedia_search", "Novotel logo svg"),
    ],
    "mercure": [
        ("wikimedia_search", "Mercure Hotels logo svg"),
    ],
    "pullman": [
        ("wikimedia_search", "Pullman Hotels logo svg"),
    ],
    "swissotel": [
        ("wikimedia_search", "Swissotel logo svg"),
    ],
    "movenpick": [
        ("wikimedia_search", "Movenpick Hotels logo svg"),
    ],
    "ibis": [
        ("wikimedia_search", "Ibis Hotels logo svg"),
    ],
    "banyan-tree": [
        ("wikimedia_search", "Banyan Tree logo svg"),
    ],
    "mgallery": [
        ("wikimedia_search", "MGallery logo svg"),
    ],
    "tribe": [
        ("wikimedia_search", "Tribe Hotels Accor logo svg"),
    ],
    "orient-express": [
        ("wikimedia_search", "Orient Express logo svg"),
    ],
    "adagio": [
        ("wikimedia_search", "Adagio aparthotel logo svg"),
    ],
    "rixos": [
        ("wikimedia_search", "Rixos Hotels logo svg"),
    ],

    # Mandarin Oriental / Peninsula / Rosewood
    "mandarin-oriental": [
        ("wikimedia_file", "Mandarin Oriental Hotel Group logo.svg"),
        ("wikimedia_search", "Mandarin Oriental logo svg"),
    ],
    "the-peninsula": [
        ("wikimedia_file", "ThePeninsulaHotelsLogo.svg"),
        ("wikimedia_search", "The Peninsula Hotels logo svg"),
    ],
    "rosewood": [
        ("wikimedia_search", "Rosewood Hotels logo svg"),
    ],

    # GHA & Independent Flagships
    "kempinski": [
        ("wikimedia_file", "Kempinski Hotels & Resorts Logo.svg"),
        ("wikimedia_file", "Kempinski Logo 2015.svg"),
        ("wikimedia_search", "Kempinski logo svg"),
    ],
    "anantara": [
        ("wikimedia_search", "Anantara logo svg"),
    ],
    "nh-hotels": [
        ("wikimedia_search", "NH Hotels logo svg"),
    ],
    "nh-collection": [
        ("wikimedia_search", "NH Collection logo svg"),
    ],
    "pan-pacific": [
        ("wikimedia_search", "Pan Pacific Hotels logo svg"),
    ],
    "rotana": [
        ("wikimedia_search", "Rotana Hotels logo svg"),
    ],
    "tivoli": [
        ("wikimedia_search", "Tivoli Hotels logo svg"),
    ],
    "corinthia": [
        ("wikimedia_search", "Corinthia Hotels logo svg"),
    ],
    "four-seasons": [
        ("wikimedia_search", "Four Seasons Hotels logo svg"),
    ],
    "mgm-resorts": [
        ("wikimedia_search", "MGM Resorts International logo svg"),
    ],
    "lhw": [
        ("wikimedia_search", "Leading Hotels of the World logo svg"),
    ],
}


def http_get(url, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, resp.read(), resp.headers.get("Content-Type", "")


def is_valid_svg(data: bytes) -> bool:
    if not data or len(data) < 60:
        return False
    head = data[:500].decode("utf-8", errors="ignore").lower()
    return ("<svg" in head) and ("<!doctype html" not in head) and ("<html" not in head)


def fetch_simpleicons(slug, color):
    url = f"https://cdn.simpleicons.org/{slug}/{color}" if color else f"https://cdn.simpleicons.org/{slug}"
    try:
        status, data, _ = http_get(url)
        if status == 200 and is_valid_svg(data):
            return data, url
    except Exception:
        pass
    return None, None


def fetch_wikimedia_file(filename):
    encoded = urllib.parse.quote(filename.replace(" ", "_"))
    url = f"https://commons.wikimedia.org/wiki/Special:FilePath/{encoded}"
    try:
        status, data, _ = http_get(url)
        if status == 200 and is_valid_svg(data):
            return data, url
    except Exception:
        pass
    return None, None


def search_wikimedia_svg(query):
    api = (
        "https://commons.wikimedia.org/w/api.php?action=query&list=search"
        "&srnamespace=6&srlimit=5&format=json&srsearch="
        + urllib.parse.quote(query)
    )
    try:
        status, raw, _ = http_get(api)
        if status != 200:
            return None, None
        hits = json.loads(raw.decode("utf-8")).get("query", {}).get("search", [])
        for h in hits:
            title = h.get("title", "")
            if not title.lower().endswith(".svg"):
                continue
            fname = title.replace("File:", "", 1)
            data, url = fetch_wikimedia_file(fname)
            if data:
                return data, url
    except Exception:
        pass
    return None, None


def main():
    manifest = {}
    ok = 0
    for bid, candidates in TARGETS.items():
        found = False
        for c in candidates:
            kind = c[0]
            data, src = None, None
            if kind == "simpleicons":
                data, src = fetch_simpleicons(c[1], c[2])
            elif kind == "wikimedia_file":
                data, src = fetch_wikimedia_file(c[1])
            elif kind == "wikimedia_search":
                data, src = search_wikimedia_svg(c[1])
            if data:
                out_path = os.path.join(LOGO_DIR, f"{bid}.svg")
                with open(out_path, "wb") as f:
                    f.write(data)
                manifest[bid] = {
                    "file": f"assets/logos/{bid}.svg",
                    "source": src,
                    "bytes": len(data),
                }
                ok += 1
                print(f"[OK]   {bid:<22} ({len(data):>6} B) <- {src}")
                found = True
                break
            time.sleep(0.15)
        if not found:
            print(f"[MISS] {bid}")

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"\nDownloaded {ok}/{len(TARGETS)} official SVG brand logos into assets/logos/.")


if __name__ == "__main__":
    main()
