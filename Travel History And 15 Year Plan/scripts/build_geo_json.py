import json, math, sys
SCRATCH = "/Users/zhangqiyue/.gemini/antigravity/brain/09a376cd-1194-4fc8-883f-3f97dc57fc8a/scratch"
sys.path.append(SCRATCH)
from prep_maps import decode_topojson, robinson_proj, mercator_proj, dp_simplify

with open(f"{SCRATCH}/countries-110m.json") as f: f110 = decode_topojson(json.load(f))
with open(f"{SCRATCH}/countries-50m.json") as f: f50 = decode_topojson(json.load(f))

def rel_ring(ring, proj_fn, eps, bbox=None, min_span=1.6, force_keep=False):
    if bbox:
        lmin, lmax, amin, amax = bbox
        if not any(lmin <= lo <= lmax and amin <= la <= amax for lo, la in ring):
            return ''
    for i in range(1, len(ring)):
        if abs(ring[i][0] - ring[i-1][0]) > 180:
            chunks, cur = [], [ring[0]]
            for j in range(1, len(ring)):
                if abs(ring[j][0] - ring[j-1][0]) > 180:
                    if len(cur) >= 3: chunks.append(cur)
                    cur = [ring[j]]
                else: cur.append(ring[j])
            if len(cur) >= 3: chunks.append(cur)
            return ''.join(rel_ring(c, proj_fn, eps, None, min_span, force_keep) for c in chunks)
    proj = [proj_fn(lo, la) for lo, la in ring]
    simp = dp_simplify(proj, eps)
    if len(simp) < 3: return ''
    xs = [p[0] for p in simp]; ys = [p[1] for p in simp]
    if not force_keep and max(xs)-min(xs) < min_span and max(ys)-min(ys) < min_span: return ''
    pts = [(round(x), round(y)) for x, y in simp]
    clean = [pts[0]]
    for p in pts[1:]:
        if p != clean[-1]: clean.append(p)
    if len(clean) < 3: return ''
    cx, cy = clean[0]
    deltas = []
    for x, y in clean[1:]:
        deltas.append(f'{x-cx} {y-cy}')
        cx, cy = x, y
    return f'M{clean[0][0]} {clean[0][1]}l' + ' '.join(deltas) + 'z'

def build(features, proj_fn, eps, bbox=None, keep_ids=None, min_span=1.6, must_keep=set()):
    out = {}
    for f in features:
        if f['id'] == '010': continue
        if keep_ids and f['id'] not in keep_ids: continue
        ps = []
        fk = f['id'] in must_keep
        for poly in f['polys']:
            for ring in poly:
                p = rel_ring(ring, proj_fn, eps, bbox, min_span, fk)
                if p: ps.append(p)
        if ps: out[f['id']] = ''.join(ps)
    return out

must = {'158','528','756','208','233','428','440','352','620','040','203','348','826','392','410','764','372'}
world = build(f110, robinson_proj, eps=1.6, min_span=1.9, must_keep=must)

uk_proj = lambda lo,la: mercator_proj(lo,la,-10.8,2.5,49.6,60.6,800,620)
uk_ids = {'826','372','250','056','528'}
uk = build(f50, uk_proj, eps=1.5, bbox=(-11,3,49.5,61), keep_ids=uk_ids, min_span=2.8, must_keep={'826','372'})

eu_proj = lambda lo,la: mercator_proj(lo,la,-12,33,35,70.5,900,600)
eu_ids = {'826','372','250','724','620','380','528','056','442','276','756','040','203','348','616','208','578','752','246','233','428','440','352','703','705','191','300','100','642','804','112','643','792','070','688','499','008','807','498','504','012','788'}
eu = build(f50, eu_proj, eps=2.2, bbox=(-13,34,34,71), keep_ids=eu_ids, min_span=3.0, must_keep=must)

asia_proj = lambda lo,la: mercator_proj(lo,la,73,146,8,54,900,600)
asia_ids = {'156','158','344','392','410','408','764','704','458','702','608','360','116','418','104','356','496','398','643','050','524','064','144'}
asia = build(f50, asia_proj, eps=2.2, bbox=(72,147,7,55), keep_ids=asia_ids, min_span=3.0, must_keep={'158','392','410','764','156'})

for name, obj in [('world', world), ('uk', uk), ('eu', eu), ('asia', asia)]:
    s = json.dumps(obj, separators=(',',':'))
    with open(f"{SCRATCH}/c_{name}.json", "w") as out: out.write(s)
    print(f"c_{name}.json: {len(obj)} countries, {len(s)/1024:.1f} KB")
