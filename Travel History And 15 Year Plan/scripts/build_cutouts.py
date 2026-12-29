import json, math, os, sys
ART = "/Users/zhangqiyue/.gemini/antigravity/brain/09a376cd-1194-4fc8-883f-3f97dc57fc8a"
SCRATCH = f"{ART}/scratch"
sys.path.append(SCRATCH)
from prep_maps import decode_topojson, robinson_proj, mercator_proj, dp_simplify

with open(f"{SCRATCH}/countries-110m.json") as f: f110 = decode_topojson(json.load(f))
with open(f"{SCRATCH}/countries-50m.json") as f: f50 = decode_topojson(json.load(f))

def ring_to_abs(ring, proj_fn, eps, bbox=None):
    if bbox:
        lmin, lmax, amin, amax = bbox
        if not any(lmin <= lo <= lmax and amin <= la <= amax for lo, la in ring):
            return ""
    for i in range(1, len(ring)):
        if abs(ring[i][0] - ring[i-1][0]) > 180:
            chunks, cur = [], [ring[0]]
            for j in range(1, len(ring)):
                if abs(ring[j][0] - ring[j-1][0]) > 180:
                    if len(cur) >= 3: chunks.append(cur)
                    cur = [ring[j]]
                else: cur.append(ring[j])
            if len(cur) >= 3: chunks.append(cur)
            return "".join(ring_to_abs(c, proj_fn, eps, None) for c in chunks)
    pts = dp_simplify([proj_fn(lo, la) for lo, la in ring], eps)
    if len(pts) < 3: return ""
    return f"M{pts[0][0]:.1f},{pts[0][1]:.1f}" + "".join(f"L{x:.1f},{y:.1f}" for x, y in pts[1:]) + "Z"

def render_cutout(filename, title, kicker, subtitle, W, H, features, proj_fn, bbox, keep_ids, cities, visited_isos, taiwan_iso='158', transit_isos=set(), extra_svg="", eps=0.8):
    # Ocean + LP editorial frame
    paths_svg = []
    for f in features:
        gid = f['id']
        if gid == '010': continue
        if keep_ids and gid not in keep_ids: continue
        ps = []
        for poly in f['polys']:
            for ring in poly:
                p = ring_to_abs(ring, proj_fn, eps, bbox)
                if p: ps.append(p)
        if not ps: continue
        d = "".join(ps)
        if gid == taiwan_iso:
            fill, stroke, dash = "#0d9488", "#0f766e", ""
        elif gid in transit_isos:
            fill, stroke, dash = "url(#hatch)", "#d97706", ' stroke-dasharray="4 3"'
        elif gid in visited_isos:
            fill, stroke, dash = "#dbeafe", "#2563eb", ""
        else:
            fill, stroke, dash = "#f1f5f9", "#cbd5e1", ""
        paths_svg.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="1.0"{dash}/>')

    pins_svg = []
    labels_svg = []
    for c in cities:
        x, y = proj_fn(c['lon'], c['lat'])
        col = c.get('color', '#0057d9')
        r = c.get('r', 5.2)
        if c.get('transit'):
            pins_svg.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r+3}" fill="none" stroke="#d97706" stroke-width="1.5" stroke-dasharray="3 2"/>')
            pins_svg.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#ffffff" stroke="#d97706" stroke-width="2.2"/>')
        else:
            if c.get('ring'):
                pins_svg.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r+3.5}" fill="none" stroke="{col}" stroke-width="1.4" opacity="0.5"/>')
            pins_svg.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}" stroke="#ffffff" stroke-width="1.8"/>')

        if c.get('label', True):
            dx, dy = c.get('dx', 9), c.get('dy', 4)
            tx, ty = x + dx, y + dy
            anchor = c.get('anchor', 'start')
            if math.hypot(dx, dy) > 12:
                labels_svg.append(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{tx + (3 if anchor=="end" else -3):.1f}" y2="{ty-4:.1f}" stroke="#64748b" stroke-width="0.9" opacity="0.65"/>')
            lbl = c['name']
            if c.get('museums'):
                lbl += f" · {c['museums']}馆"
            labels_svg.append(f'<text x="{tx:.1f}" y="{ty:.1f}" text-anchor="{anchor}" font-family="-apple-system, BlinkMacSystemFont, \'PingFang SC\', sans-serif" font-size="{c.get("fs", 13)}" font-weight="700" fill="{c.get("tcol", "#0f172a")}" stroke="#ffffff" stroke-width="3.6" paint-order="stroke">{lbl}</text>')

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <defs>
    <pattern id="hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="#fef3c7"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="#d97706" stroke-width="2.2"/>
    </pattern>
    <clipPath id="mapClip"><rect x="24" y="88" width="{W-48}" height="{H-128}" rx="12"/></clipPath>
  </defs>
  <rect width="{W}" height="{H}" fill="#ffffff"/>
  <rect x="0" y="0" width="{W}" height="6" fill="#0057d9"/>
  <rect x="24" y="20" width="168" height="22" rx="4" fill="#0057d9"/>
  <text x="108" y="35" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="1.4" fill="#ffffff">{kicker}</text>
  <text x="204" y="36" font-family="Georgia, \'PingFang SC\', serif" font-size="22" font-weight="700" fill="#0f172a">{title}</text>
  <text x="24" y="68" font-family="-apple-system, \'PingFang SC\', sans-serif" font-size="13" fill="#475569">{subtitle}</text>
  <rect x="24" y="88" width="{W-48}" height="{H-128}" rx="12" fill="#eef6ff" stroke="#cbd5e1" stroke-width="1.2"/>
  <g clip-path="url(#mapClip)">
    {"".join(paths_svg)}
    {extra_svg}
    {"".join(pins_svg)}
    {"".join(labels_svg)}
  </g>
  <text x="{W-28}" y="{H-14}" text-anchor="end" font-family="-apple-system, \'PingFang SC\', sans-serif" font-size="11" fill="#64748b">Lonely Planet Personal Atlas · Natural Earth Vector Edition</text>
</svg>'''
    out_path = f"{ART}/{filename}"
    with open(out_path, "w") as out:
        out.write(svg)
    print(f"Wrote {filename}: {len(svg)/1024:.1f} KB")

# 1. Yangtze River Delta Cutout (长三角片区：沪苏浙皖 13 城)
yrd_proj = lambda lo, la: mercator_proj(lo, la, 115.6, 123.3, 28.6, 33.8, 1080, 740)
yrd_cities = [
    dict(name="上海 Shanghai", lon=121.474, lat=31.230, dx=12, dy=-4, color="#0057d9", r=6.5, ring=True, fs=14),
    dict(name="苏州", lon=120.585, lat=31.299, dx=-10, dy=-12, anchor="end"),
    dict(name="常州", lon=119.974, lat=31.811, dx=10, dy=-14),
    dict(name="南京", lon=118.797, lat=32.060, dx=11, dy=12, r=6.0, ring=True),
    dict(name="滁州", lon=118.317, lat=32.301, dx=4, dy=-16, anchor="middle"),
    dict(name="蚌埠", lon=117.389, lat=32.916, dx=10, dy=-10),
    dict(name="淮南", lon=116.999, lat=32.625, dx=-12, dy=5, anchor="end"),
    dict(name="合肥", lon=117.227, lat=31.821, dx=-12, dy=10, anchor="end", r=6.0, ring=True),
    dict(name="嘉兴", lon=120.755, lat=30.747, dx=14, dy=4),
    dict(name="杭州", lon=120.155, lat=30.274, dx=-12, dy=4, anchor="end", r=6.0, ring=True),
    dict(name="绍兴", lon=120.580, lat=30.030, dx=-8, dy=20, anchor="end"),
    dict(name="宁波", lon=121.550, lat=29.868, dx=8, dy=18),
    dict(name="舟山", lon=122.207, lat=29.985, dx=12, dy=-2),
]
# Add subtle Yangtze River / YRD highlight dashed border
render_cutout(
    "cutout_yangtze_delta.svg",
    "长三角片区高清打卡图（沪苏浙皖 13 城）",
    "YANGTZE DELTA",
    "覆盖上海、苏州、常州、南京、杭州、宁波、绍兴、舟山、嘉兴，及安徽合肥、滁州、淮南、蚌埠",
    1080, 740, f50, yrd_proj, (115, 124, 28, 34.5), {'156'}, yrd_cities, {'156'}, eps=0.5
)

# 2. China Mainland + Taiwan + HK Cutout (中国大陆片区 23城 + 台湾4城 + 香港特区)
cn_proj = lambda lo, la: mercator_proj(lo, la, 94, 128, 18.5, 51.5, 1080, 820)
x_yrd1, y_yrd1 = cn_proj(116.5, 33.4)
x_yrd2, y_yrd2 = cn_proj(122.7, 29.3)
yrd_box = f'<rect x="{x_yrd1:.1f}" y="{y_yrd1:.1f}" width="{x_yrd2-x_yrd1:.1f}" height="{y_yrd2-y_yrd1:.1f}" rx="8" fill="#0057d9" fill-opacity="0.09" stroke="#0057d9" stroke-width="1.6" stroke-dasharray="5 3"/><text x="{x_yrd2+8:.1f}" y="{y_yrd1+14:.1f}" font-family="-apple-system, \'PingFang SC\', sans-serif" font-size="12" font-weight="700" fill="#0057d9">长三角片区 13城 ↗</text>'
cn_cities = [
    dict(name="海拉尔", lon=119.766, lat=49.212, dx=10, dy=4),
    dict(name="北京", lon=116.407, lat=39.904, dx=-10, dy=-6, anchor="end", r=6.2, ring=True),
    dict(name="天津", lon=117.201, lat=39.085, dx=11, dy=5),
    dict(name="青岛", lon=120.383, lat=36.067, dx=11, dy=4),
    dict(name="连云港", lon=119.222, lat=34.597, dx=11, dy=3),
    dict(name="武汉", lon=114.305, lat=30.593, dx=-11, dy=5, anchor="end"),
    dict(name="成都", lon=104.066, lat=30.573, dx=-11, dy=-4, anchor="end", r=5.8),
    dict(name="重庆", lon=106.552, lat=29.563, dx=10, dy=11),
    dict(name="厦门", lon=118.089, lat=24.480, dx=-11, dy=-4, anchor="end"),
    dict(name="深圳", lon=114.058, lat=22.543, dx=-11, dy=-7, anchor="end"),
    dict(name="香港 (特区)", lon=114.169, lat=22.319, dx=-10, dy=14, anchor="end", color="#d97706", tcol="#b45309", r=6.0, ring=True),
    dict(name="台北", lon=121.565, lat=25.033, dx=11, dy=-3, color="#0d9488", tcol="#0f766e"),
    dict(name="台中", lon=120.674, lat=24.148, dx=18, dy=6, color="#0d9488", tcol="#0f766e", fs=11.5),
    dict(name="台南", lon=120.227, lat=22.999, dx=-10, dy=8, anchor="end", color="#0d9488", tcol="#0f766e", fs=11.5),
    dict(name="高雄", lon=120.301, lat=22.627, dx=12, dy=14, color="#0d9488", tcol="#0f766e"),
    # YRD dots without overlapping labels (shown in dedicated YRD cutout)
    dict(name="上海", lon=121.474, lat=31.230, dx=11, dy=4, r=5.5),
    dict(name="南京", lon=118.797, lat=32.060, label=False, r=4.0),
    dict(name="合肥", lon=117.227, lat=31.821, dx=-10, dy=6, anchor="end", r=4.4),
    dict(name="杭州", lon=120.155, lat=30.274, dx=-10, dy=12, anchor="end", r=4.8),
    dict(name="苏州", lon=120.585, lat=31.299, label=False, r=3.6),
    dict(name="常州", lon=119.974, lat=31.811, label=False, r=3.6),
    dict(name="嘉兴", lon=120.755, lat=30.747, label=False, r=3.6),
    dict(name="绍兴", lon=120.580, lat=30.030, label=False, r=3.6),
    dict(name="宁波", lon=121.550, lat=29.868, label=False, r=3.6),
    dict(name="舟山", lon=122.207, lat=29.985, label=False, r=3.6),
    dict(name="滁州", lon=118.317, lat=32.301, label=False, r=3.6),
    dict(name="淮南", lon=116.999, lat=32.625, label=False, r=3.6),
    dict(name="蚌埠", lon=117.389, lat=32.916, label=False, r=3.6),
]
render_cutout(
    "cutout_china_mainland.svg",
    "中国大陆片区（23城）· 含台湾（4城）与香港特区",
    "CHINA & STRAIT",
    "中国大陆 23 城全景（长三角 13 城详见独立高清切片）· 台湾单独计列为一个国家 · 香港标注为特区城市",
    1080, 820, f50, cn_proj, (92, 130, 17, 52), {'156','158','344','410','408','392','496','704','104','418'}, cn_cities, {'156'}, eps=0.7
)

# 3. UK 4-Nation Cutout (英国片区 16 城 + 22 座博物馆)
uk_proj = lambda lo, la: mercator_proj(lo, la, -9.2, 2.2, 49.8, 59.2, 960, 860)
uk_cities = [
    dict(name="London", lon=-0.1276, lat=51.5074, museums=8, dx=14, dy=4, color="#0057d9", r=7.0, ring=True, fs=14),
    dict(name="Manchester", lon=-2.2426, lat=53.4808, museums=4, dx=-14, dy=-16, anchor="end", color="#0057d9", r=6.2, ring=True),
    dict(name="Liverpool", lon=-2.9916, lat=53.4084, museums=2, dx=-14, dy=8, anchor="end", color="#0057d9", r=5.6),
    dict(name="Leeds", lon=-1.5491, lat=53.8008, dx=16, dy=-2, color="#0057d9"),
    dict(name="York", lon=-1.0803, lat=53.9591, dx=16, dy=-18, color="#0057d9"),
    dict(name="Sheffield", lon=-1.4701, lat=53.3811, dx=16, dy=12, color="#0057d9"),
    dict(name="Buxton", lon=-1.9153, lat=53.2589, dx=-12, dy=22, anchor="end", color="#0057d9"),
    dict(name="Lancaster", lon=-2.8007, lat=54.0466, dx=-14, dy=-4, anchor="end", color="#0057d9"),
    dict(name="Durham", lon=-1.5849, lat=54.7753, dx=16, dy=12, color="#0057d9"),
    dict(name="Newcastle", lon=-1.6178, lat=54.9783, dx=16, dy=-8, color="#0057d9"),
    dict(name="Birmingham", lon=-1.8904, lat=52.4862, dx=-16, dy=4, anchor="end", color="#0057d9"),
    dict(name="Coventry", lon=-1.5197, lat=52.4068, dx=16, dy=12, color="#0057d9"),
    dict(name="Edinburgh", lon=-3.1883, lat=55.9533, museums=3, dx=16, dy=-4, color="#4f46e5", tcol="#3730a3", r=6.2, ring=True),
    dict(name="Glasgow", lon=-4.2518, lat=55.8642, museums=3, dx=-14, dy=6, anchor="end", color="#4f46e5", tcol="#3730a3", r=6.0, ring=True),
    dict(name="Cardiff", lon=-3.1791, lat=51.4816, museums=1, dx=-14, dy=14, anchor="end", color="#e11d48", tcol="#be123c", r=6.0, ring=True),
    dict(name="Belfast", lon=-5.9301, lat=54.5973, museums=1, dx=-14, dy=-6, anchor="end", color="#d97706", tcol="#b45309", r=6.0, ring=True),
]
render_cutout(
    "cutout_uk_grandslam.svg",
    "英国片区四地大满贯（16 城 · 22 座艺术与历史博物馆）",
    "BRITISH ISLES",
    "英格兰 12 城（蓝）· 苏格兰 2 城（靛）· 威尔士 1 城（红）· 北爱尔兰 1 城（琥珀），完整标注 22 座打卡博物馆分布",
    960, 860, f50, uk_proj, (-10, 3, 49.5, 60), {'826','372','250','056'}, uk_cities, {'826'}, eps=0.6
)

# 4. Europe Cutout (欧洲片区 + 12 座欧陆名馆 + 2 转机枢纽)
eu_proj = lambda lo, la: mercator_proj(lo, la, -10.5, 29.0, 36.0, 64.0, 1080, 780)
eu_cities = [
    dict(name="London", lon=-0.1276, lat=51.5074, museums=8, dx=-14, dy=6, anchor="end", r=6.2, ring=True),
    dict(name="Edinburgh", lon=-3.1883, lat=55.9533, museums=3, dx=-12, dy=-4, anchor="end", r=5.0),
    dict(name="Manchester", lon=-2.2426, lat=53.4808, museums=4, dx=-12, dy=-8, anchor="end", r=4.8),
    dict(name="巴黎 Paris", lon=2.352, lat=48.857, museums=4, dx=-12, dy=10, anchor="end", r=6.2, ring=True),
    dict(name="阿姆斯特丹", lon=4.904, lat=52.368, museums=1, dx=12, dy=-10, r=5.6),
    dict(name="马德里 Madrid", lon=-3.704, lat=40.417, museums=3, dx=-12, dy=5, anchor="end", r=6.0, ring=True),
    dict(name="巴塞罗那", lon=2.173, lat=41.385, dx=12, dy=4, r=5.2),
    dict(name="佛罗伦萨", lon=11.256, lat=43.770, museums=3, dx=14, dy=-6, r=6.0, ring=True),
    dict(name="罗马 Rome", lon=12.496, lat=41.903, dx=14, dy=12, r=5.6),
    dict(name="梵蒂冈", lon=12.453, lat=41.903, museums=1, dx=-14, dy=-4, anchor="end", color="#d97706", tcol="#b45309", r=5.6, ring=True),
    dict(name="✈ 法兰克福 (转机)", lon=8.562, lat=50.038, transit=True, dx=14, dy=5, tcol="#b45309"),
    dict(name="✈ 赫尔辛基 (转机)", lon=24.963, lat=60.317, transit=True, dx=-14, dy=6, anchor="end", tcol="#b45309"),
]
eu_keep = {'826','372','250','724','620','380','528','056','442','276','756','040','203','348','616','208','578','752','246','233','428','440','703','705','191','300','100','642','804','112','643','070','688','499','008'}
render_cutout(
    "cutout_europe_museums.svg",
    "欧洲片区打卡图（含 34 座英欧博物馆 + 2 大转机枢纽）",
    "EUROPE & ART",
    "覆盖英、法、西、意、梵蒂冈、荷 6 国与 34 座世界级艺术博物馆，虚线斜纹标注芬兰(HEL)与德国(FRA)机场转机",
    1080, 780, f50, eu_proj, (-12, 32, 35, 66), eu_keep, eu_cities, {'826','250','724','380','528'}, transit_isos={'246','276'}, eps=0.7
)
