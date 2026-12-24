#!/usr/bin/env python3
"""Fetch remaining high-priority official SVGs from English Wikipedia & Wikimedia Commons."""
import json
import os
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO_DIR = os.path.join(ROOT, "assets", "logos")
MANIFEST_PATH = os.path.join(ROOT, "data", "logoManifest.json")
UA = "PersonalHotelArchiveBot/1.0 (https://github.com/personal-archive; local-study)"

EXTRA = {
    "jw-marriott": [
        "https://en.wikipedia.org/wiki/Special:FilePath/JW_Marriott_Hotels_Logo.svg",
        "https://en.wikipedia.org/wiki/Special:FilePath/JW_Marriott_logo.svg",
    ],
    "rosewood": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Rosewood_Hotel_Group.svg",
        "https://en.wikipedia.org/wiki/Special:FilePath/Rosewood_Hotels_%26_Resorts_logo.svg",
    ],
    "four-seasons": [
        "https://commons.wikimedia.org/wiki/Special:FilePath/Logo_Four_Seasons.svg",
        "https://en.wikipedia.org/wiki/Special:FilePath/Four_Seasons_Hotels_and_Resorts_logo.svg",
    ],
    "mgm-resorts": [
        "https://commons.wikimedia.org/wiki/Special:FilePath/MGM_Resorts_International_logo.svg",
        "https://en.wikipedia.org/wiki/Special:FilePath/MGM_Resorts_International_logo.svg",
    ],
    "intercontinental": [
        "https://en.wikipedia.org/wiki/Special:FilePath/InterContinental_Hotels_%26_Resorts_logo.svg",
        "https://commons.wikimedia.org/wiki/Special:FilePath/InterContinental_logo.svg",
    ],
    "park-hyatt": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Park_Hyatt_logo.svg",
    ],
    "hyatt-regency": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Hyatt_Regency_logo.svg",
    ],
    "andaz": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Andaz_logo.svg",
    ],
    "raffles": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Raffles_Hotels_%26_Resorts_logo.svg",
        "https://commons.wikimedia.org/wiki/Special:FilePath/Raffles_Hotels_%26_Resorts_logo.svg",
    ],
    "doubletree": [
        "https://en.wikipedia.org/wiki/Special:FilePath/DoubleTree_by_Hilton_logo.svg",
        "https://commons.wikimedia.org/wiki/Special:FilePath/DoubleTree_logo.svg",
    ],
    "crowne-plaza": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Crowne_Plaza_logo.svg",
        "https://commons.wikimedia.org/wiki/Special:FilePath/Crowne_Plaza_logo.svg",
    ],
    "courtyard": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Courtyard_by_Marriott_logo.svg",
        "https://commons.wikimedia.org/wiki/Special:FilePath/Courtyard_by_Marriott_logo.svg",
    ],
    "six-senses": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Six_Senses_logo.svg",
    ],
    "edition": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Edition_Hotels_logo.svg",
    ],
    "luxury-collection": [
        "https://en.wikipedia.org/wiki/Special:FilePath/The_Luxury_Collection_logo.svg",
    ],
    "anantara": [
        "https://en.wikipedia.org/wiki/Special:FilePath/Anantara_logo.svg",
    ],
    "nh-hotels": [
        "https://commons.wikimedia.org/wiki/Special:FilePath/NH_Hotel_Group_logo.svg",
    ],
    "nh-collection": [
        "https://commons.wikimedia.org/wiki/Special:FilePath/NH_Collection_logo.svg",
    ],
    "lhw": [
        "https://en.wikipedia.org/wiki/Special:FilePath/The_Leading_Hotels_of_the_World_logo.svg",
    ],
}


def fetch_svg(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=10) as resp:
            if resp.status != 200:
                return None
            data = resp.read()
            head = data[:500].decode("utf-8", errors="ignore").lower()
            if "<svg" in head and "<html" not in head and "<!doctype html" not in head:
                return data
    except Exception:
        pass
    return None


def main():
    for bid, urls in EXTRA.items():
        for u in urls:
            data = fetch_svg(u)
            if data:
                out = os.path.join(LOGO_DIR, f"{bid}.svg")
                with open(out, "wb") as f:
                    f.write(data)
                print(f"[OK]   {bid:<20} ({len(data):>6} B) <- {u}")
                break
        else:
            print(f"[MISS] {bid}")

    # Rebuild manifest cleanly from every real .svg/.png file currently on disk
    manifest = {}
    for fn in sorted(os.listdir(LOGO_DIR)):
        if fn.startswith("."):
            continue
        ext = os.path.splitext(fn)[1].lower()
        if ext not in (".svg", ".png", ".webp"):
            continue
        bid = os.path.splitext(fn)[0]
        manifest[bid] = f"assets/logos/{fn}"
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"\nManifest finalized: {len(manifest)} verified local brand logos ready in assets/logos/.")


if __name__ == "__main__":
    main()
