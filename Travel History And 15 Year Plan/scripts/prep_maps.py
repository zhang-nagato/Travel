import json, math, os

SCRATCH = "/Users/zhangqiyue/.gemini/antigravity/brain/09a376cd-1194-4fc8-883f-3f97dc57fc8a/scratch"

def decode_topojson(topo):
    scale = topo['transform']['scale']
    translate = topo['transform']['translate']
    decoded_arcs = []
    for arc in topo['arcs']:
        x, y = 0, 0
        pts = []
        for dx, dy in arc:
            x += dx
            y += dy
            lon = x * scale[0] + translate[0]
            lat = y * scale[1] + translate[1]
            pts.append((lon, lat))
        decoded_arcs.append(pts)

    def stitch_ring(arc_indices):
        ring = []
        for idx in arc_indices:
            if idx < 0:
                pts = list(reversed(decoded_arcs[~idx]))
            else:
                pts = decoded_arcs[idx]
            if ring and pts and ring[-1] == pts[0]:
                ring.extend(pts[1:])
            else:
                ring.extend(pts)
        return ring

    features = []
    for g in topo['objects']['countries']['geometries']:
        gid = str(g.get('id', ''))
        name = g.get('properties', {}).get('name', '')
        gtype = g.get('type')
        polys = []
        if gtype == 'Polygon':
            polys = [[stitch_ring(r) for r in g['arcs']]]
        elif gtype == 'MultiPolygon':
            polys = [[stitch_ring(r) for r in poly] for poly in g['arcs']]
        features.append({'id': gid, 'name': name, 'polys': polys})
    return features

# Natural Earth I / Equirectangular-like pleasant world projection (Robinson approx or Winkel / Equirectangular with cos scaling)
# Let's use clean Natural Earth / Robinson lookup or simple clean Mercator/Equirectangular!
# Actually, Robinson projection is super easy with the 19-row standard table and looks GORGEOUS!
ROB_AA = [0.8487, 0.84751182, 0.84479598, 0.840213, 0.83359314, 0.8257851, 0.814752, 0.80006949, 0.78216192, 0.76060494, 0.73658673, 0.7086645, 0.67777182, 0.64475739, 0.60987582, 0.57134484, 0.52729731, 0.48562614, 0.45167814]
ROB_BB = [0.0, 0.0838426, 0.1676852, 0.2515278, 0.3353704, 0.419213, 0.5030556, 0.5868982, 0.67182264, 0.75336633, 0.83518048, 0.91537187, 0.99339958, 1.06872269, 1.14066505, 1.20841528, 1.27035062, 1.31998003, 1.3523]

def robinson_proj(lon, lat):
    # Returns x in [0, 1000], y in [0, 508]
    alat = abs(lat)
    if alat > 89.99: alat = 89.99
    idx = int(alat // 5)
    if idx >= 18: idx = 17
    t = (alat - idx * 5) / 5.0
    aa = ROB_AA[idx] + t * (ROB_AA[idx+1] - ROB_AA[idx])
    bb = ROB_BB[idx] + t * (ROB_BB[idx+1] - ROB_BB[idx])
    # x_raw in [-pi*0.8487, pi*0.8487] = [-2.6663, 2.6663]
    x_raw = math.radians(lon) * aa
    y_raw = bb * (1.0 if lat >= 0 else -1.0)
    # Normalize to viewBox 0..1000 x 0..508 (excluding Antarctica below -58? keep down to -60 for clean world!)
    x = 500.0 + (x_raw / 2.6663) * 485.0
    y = 272.0 - (y_raw / 1.3523) * 255.0
    return x, y

def mercator_proj(lon, lat, lon_min, lon_max, lat_min, lat_max, w, h):
    def my(la):
        la = max(-85.0, min(85.0, la))
        return math.log(math.tan(math.pi/4.0 + math.radians(la)/2.0))
    ymin, ymax = my(lat_min), my(lat_max)
    # Keep true aspect ratio
    dx = math.radians(lon_max - lon_min)
    dy = ymax - ymin
    scale = min(w / dx, h / dy)
    ox = (w - dx * scale) / 2.0
    oy = (h - dy * scale) / 2.0
    x = ox + math.radians(lon - lon_min) * scale
    y = oy + (ymax - my(lat)) * scale
    return x, y

def dp_simplify(pts, eps):
    if len(pts) <= 2:
        return pts
    # Iterative Douglas-Peucker
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    eps2 = eps * eps
    while stack:
        s, e = stack.pop()
        x1, y1 = pts[s]
        x2, y2 = pts[e]
        dx, dy = x2 - x1, y2 - y1
        d2 = dx*dx + dy*dy
        max_d = -1.0
        max_i = -1
        for i in range(s + 1, e):
            px, py = pts[i]
            if d2 == 0:
                dist2 = (px - x1)**2 + (py - y1)**2
            else:
                t = ((px - x1)*dx + (py - y1)*dy) / d2
                if t < 0: t = 0
                elif t > 1: t = 1
                dist2 = (px - (x1 + t*dx))**2 + (py - (y1 + t*dy))**2
            if dist2 > max_d:
                max_d = dist2
                max_i = i
        if max_d > eps2 and max_i != -1:
            keep[max_i] = True
            stack.append((s, max_i))
            stack.append((max_i, e))
    return [pts[i] for i, k in enumerate(keep) if k]

def split_antimeridian(ring):
    # Break ring if jump > 180 deg lon (avoids horizontal streaks across world map)
    for i in range(1, len(ring)):
        if abs(ring[i][0] - ring[i-1][0]) > 180:
            return None # Skip rare wrapping ring fragment or split
    return ring

def ring_to_path(ring, proj_fn, eps=0.6, bbox=None):
    # Filter bbox in lon/lat if provided
    if bbox:
        lmin, lmax, amin, amax = bbox
        # Check if any point is near bbox
        if not any((lmin - 15 <= lon <= lmax + 15 and amin - 10 <= lat <= amax + 10) for lon, lat in ring):
            return ""
    # Handle antimeridian jumps by checking max lon step
    for i in range(1, len(ring)):
        if abs(ring[i][0] - ring[i-1][0]) > 180:
            # Split into West/East chunks by clamping to same hemisphere
            # Simple safe filter: drop ring if it wraps (only affects Chukotka/Fiji edge tiny sliver)
            # Wait: let's properly split into chunks!
            chunks = []
            cur = [ring[0]]
            for j in range(1, len(ring)):
                if abs(ring[j][0] - ring[j-1][0]) > 180:
                    if len(cur) >= 3: chunks.append(cur)
                    cur = [ring[j]]
                else:
                    cur.append(ring[j])
            if len(cur) >= 3: chunks.append(cur)
            out = []
            for ch in chunks:
                p = ring_to_path(ch, proj_fn, eps, None)
                if p: out.append(p)
            return "".join(out)

    proj = [proj_fn(lon, lat) for lon, lat in ring]
    simp = dp_simplify(proj, eps)
    if len(simp) < 3:
        return ""
    # Skip tiny sub-pixel islands unless important? Keep anything with bbox >= 0.8px
    xs = [p[0] for p in simp]
    ys = [p[1] for p in simp]
    if (max(xs) - min(xs)) < 0.7 and (max(ys) - min(ys)) < 0.7:
        return ""
    parts = [f"M{simp[0][0]:.1f},{simp[0][1]:.1f}"]
    for x, y in simp[1:]:
        parts.append(f"L{x:.1f},{y:.1f}")
    parts.append("Z")
    return "".join(parts)

def build_layer(features, proj_fn, eps, bbox=None, drop_antarctica=True):
    out = {}
    for f in features:
        if drop_antarctica and f['id'] == '010':
            continue
        paths = []
        for poly in f['polys']:
            for ring in poly:
                p = ring_to_path(ring, proj_fn, eps, bbox)
                if p:
                    paths.append(p)
        if paths:
            out[f['id']] = {'n': f['name'], 'd': "".join(paths)}
    return out

with open(f"{SCRATCH}/countries-110m.json") as f:
    f110 = decode_topojson(json.load(f))
with open(f"{SCRATCH}/countries-50m.json") as f:
    f50 = decode_topojson(json.load(f))

world = build_layer(f110, robinson_proj, eps=0.9)
# Ensure Hong Kong, Vatican, Maldives, Singapore, Fr. Polynesia are present even as markers; world has 176 countries
europe = build_layer(f50, lambda lo, la: mercator_proj(lo, la, -12, 34, 34, 71, 900, 620), eps=0.9, bbox=(-12, 34, 34, 71))
uk = build_layer(f50, lambda lo, la: mercator_proj(lo, la, -10.8, 3.2, 49.5, 60.8, 800, 620), eps=0.7, bbox=(-11, 4, 49, 61))
asia = build_layer(f50, lambda lo, la: mercator_proj(lo, la, 73, 146, 8, 54, 900, 600), eps=1.0, bbox=(73, 146, 8, 54))

layers = {'world': world, 'europe': europe, 'uk': uk, 'asia': asia}
for k, v in layers.items():
    s = json.dumps(v, separators=(',', ':'))
    print(f"{k}: {len(v)} countries, {len(s)/1024:.1f} KB")
    with open(f"{SCRATCH}/layer_{k}.json", "w") as out:
        out.write(s)

# Also build extra regional crops for the 15-year plan map (Europe+Nordics, Americas, Asia+Oceania)
plan_europe = build_layer(f50, lambda lo, la: mercator_proj(lo, la, -25, 34, 35, 72, 900, 600), eps=1.0, bbox=(-25, 34, 35, 72))
plan_asia_oceania = build_layer(f110, lambda lo, la: mercator_proj(lo, la, 68, 180, -48, 48, 900, 600), eps=0.9, bbox=(68, 180, -48, 48))
plan_americas = build_layer(f110, lambda lo, la: mercator_proj(lo, la, -142, -32, -36, 62, 900, 600), eps=0.9, bbox=(-142, -32, -36, 62))
for k, v in [('plan_europe', plan_europe), ('plan_asia_oceania', plan_asia_oceania), ('plan_americas', plan_americas)]:
    s = json.dumps(v, separators=(',', ':'))
    print(f"{k}: {len(v)} countries, {len(s)/1024:.1f} KB")
    with open(f"{SCRATCH}/layer_{k}.json", "w") as out:
        out.write(s)
