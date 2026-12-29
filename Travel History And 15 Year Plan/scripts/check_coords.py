import sys, json
SCRATCH = "/Users/zhangqiyue/.gemini/antigravity/brain/09a376cd-1194-4fc8-883f-3f97dc57fc8a/scratch"
sys.path.append(SCRATCH)
from prep_maps import robinson_proj, mercator_proj

# Verify key UK cities on uk_proj (800x620)
uk_proj = lambda lo,la: mercator_proj(lo,la,-10.8,2.5,49.6,60.6,800,620)
uk_cities = [
    ("London", -0.1276, 51.5074), ("Manchester", -2.2426, 53.4808), ("Leeds", -1.5491, 53.8008),
    ("Liverpool", -2.9916, 53.4084), ("York", -1.0803, 53.9591), ("Sheffield", -1.4701, 53.3811),
    ("Durham", -1.5849, 54.7753), ("Birmingham", -1.8904, 52.4862), ("Coventry", -1.5197, 52.4068),
    ("Buxton", -1.9153, 53.2589), ("Lancaster", -2.8007, 54.0466), ("Newcastle", -1.6178, 54.9783),
    ("Edinburgh", -3.1883, 55.9533), ("Glasgow", -4.2518, 55.8642), ("Cardiff", -3.1791, 51.4816),
    ("Belfast", -5.9301, 54.5973)
]
print("UK projected (800x620):")
for n, lo, la in uk_cities:
    x, y = uk_proj(lo, la)
    print(f"  {n:12s}: ({x:5.1f}, {y:5.1f})")

# Check Asia projected (900x600)
asia_proj = lambda lo,la: mercator_proj(lo,la,73,146,8,54,900,600)
asia_check = [
    ("Beijing", 116.407, 39.904), ("Shanghai", 121.474, 31.230), ("Hailar", 119.766, 49.212),
    ("Taipei", 121.565, 25.033), ("Kaohsiung", 120.301, 22.627), ("Hong Kong", 114.169, 22.319),
    ("Osaka", 135.502, 34.694), ("Seoul", 126.978, 37.567), ("Bangkok", 100.502, 13.756),
    ("Chengdu", 104.066, 30.573), ("Shenzhen", 114.058, 22.543), ("Xiamen", 118.089, 24.480)
]
print("Asia projected (900x600):")
for n, lo, la in asia_check:
    x, y = asia_proj(lo, la)
    print(f"  {n:12s}: ({x:5.1f}, {y:5.1f})")

# Check Bora Bora, Maldives, Iceland, NZ on world robinson (1000x508)
print("World Robinson (1000x508):")
for n, lo, la in [("Bora Bora", -151.741, -16.500), ("Maldives JOALI", 72.97, 5.56), ("Reykjavik", -21.94, 64.15), ("Queenstown", 168.66, -45.03), ("Rio", -43.17, -22.91), ("Tromso", 18.96, 69.65)]:
    x, y = robinson_proj(lo, la)
    print(f"  {n:15s}: ({x:5.1f}, {y:5.1f})")
