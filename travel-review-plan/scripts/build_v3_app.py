#!/usr/bin/env python3
"""Build the V3 travel atlas from the curated Sprint 1 dataset and local assets."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / 'data/travel_data.json').read_text(encoding='utf-8'))
credits = json.loads((ROOT / 'assets/photos/PHOTO_CREDITS.json').read_text(encoding='utf-8'))
template = (ROOT / 'scripts/v3_app_template.html').read_text(encoding='utf-8')
payload = json.dumps({'data': data, 'credits': credits}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
(ROOT / 'interactive_travel_atlas.html').write_text(template.replace('__ATLAS_DATA__', payload), encoding='utf-8')
print('Built', ROOT / 'interactive_travel_atlas.html')
