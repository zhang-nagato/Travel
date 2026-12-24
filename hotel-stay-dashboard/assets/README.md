# Custom Brand Logos & Mandarin Oriental Property Fans

This directory reserves drop-in slots for official high-resolution hotel brand logos and individual Mandarin Oriental signature fan images.

## How to Replace Built-in Vector Emblems

### Method 1: Instant In-App Upload (Zero File Edits)
1. Open `index.html` in your browser.
2. Open any stay's **Detail Drawer**, click **Brand Explorer**, or open **Icon & Asset Manager** from the top bar.
3. Click **Upload Custom Emblem / 上传专属图标** to pick any local `.png`, `.svg`, or `.webp` image.
4. Images are persisted locally in `localStorage` and can be exported/backed up as JSON anytime.

### Method 2: Static Local Files (Git / Folder Managed)
1. Place official brand logos in `assets/logos/` matching the `localAssetPath` in `data/brandMatrix.json`, for example:
   - `assets/logos/st-regis.png`
   - `assets/logos/jw-marriott.png`
   - `assets/logos/regent.png`
   - `assets/logos/intercontinental.png`
   - `assets/logos/w-hotels.png`
   - `assets/logos/westin.png`
2. Place property-specific Mandarin Oriental fan artworks in `assets/mo-fans/` matching `data/moFanRegistry.json`, for example:
   - `assets/mo-fans/mo-hong-kong.png`
   - `assets/mo-fans/mo-pudong-shanghai.png`
   - `assets/mo-fans/mo-bangkok.png`
   - `assets/mo-fans/mo-tokyo.png`
   - `assets/mo-fans/mo-wangfujing-beijing.png`
   - `assets/mo-fans/mo-hyde-park-london.png`
3. Set `"useLocalAsset": true` on the corresponding entry in `data/moFanRegistry.json` (or `data/brandMatrix.json`), then run `python3 scripts/sync_excel.py` to refresh `data/bundle-data.js`.

> Built-in editorial SVG emblems are always used by default so there are zero broken image requests or console 404 errors when local asset files have not yet been added.
