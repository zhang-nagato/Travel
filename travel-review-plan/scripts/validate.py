from pathlib import Path
import json
from collections import Counter
P=Path(__file__).resolve().parents[1];d=json.loads((P/'data/travel_data.json').read_text());v=d['visited'];t=d['planner_trips'];f=d['future']
expected='Beijing Shanghai Shenzhen Hangzhou Ningbo Shaoxing Zhoushan Jiaxing Nanjing Suzhou Changzhou Hefei Huainan Bengbu Chuzhou Wuhan Chengdu Chongqing Tianjin Hailaer Xiamen Qingdao'.split()+['Hong Kong']+'Taipei Taichung Tainan Kaohsiung Osaka Seoul Bangkok London Manchester Leeds Liverpool York Sheffield Durham Birmingham Coventry Buxton Lancaster Newcastle Edinburgh Glasgow Cardiff Belfast Paris Madrid Barcelona Rome Florence'.split()+['Vatican City','Amsterdam','New York']
assert len(v)==54 and len({x['name_en'] for x in v})==54 and {x['name_en'] for x in v}==set(expected)
assert sum(x['country']=='中国内地' and x['region']=='中国内地' and bool(x.get('administrative_area')) for x in v)==22
assert sum(x['country']=='香港' and x['region']=='香港（特别行政区城市）' and x.get('is_sar') is True and x['administrative_area']=='香港特别行政区' for x in v)==1
assert {x['name_en'] for x in v if x['country']=='台湾' and x['region']=='台湾' and x.get('is_separate') is True and x['administrative_area']=='台湾'}=={'Taipei','Taichung','Tainan','Kaohsiung'}
assert not any(x['name_en'] in {'Taipei','Taichung','Tainan','Kaohsiung'} and x['country'] in ('中国','中国内地') for x in v)
assert len([x for x in v if x['country']=='英国'])==16 and [sum(x['region']==r for x in v) for r in ['英格兰','苏格兰','威尔士','北爱尔兰']]==[12,2,1,1]
assert len(f)==19 and {x['id'] for x in f}==set(range(1,20)) and len(d['transit'])==2 and {x['code'] for x in d['transit']}=={'HEL','FRA'}
assert len(t)==19 and len({x['trip_id'] for x in t})==19 and {x['trip_id'] for x in t}=={f'{i:02}' for i in range(1,12)}|{'13','14+12','15','16','17','18','19A','19B'}
required='short_title recommended_slot paid_leave_days intensity transport_mode visa_cluster open_jaw_strategy synergy_note editorial_note pitfalls stops year_5yr year_6yr'.split()
for x in t:
 assert all(x.get(k) for k in required),x['trip_id']
 assert x['intensity'] in ('轻松休整','城市文化','中高节奏','高强度自驾') and len(x['pitfalls']) in (2,3)
 assert len(x['paid_leave_days'])==2 and x['paid_leave_days'][0]<=x['paid_leave_days'][1]
 for point in x['stops']:assert all(k in point for k in ('name_zh','name_en','longitude','latitude')) and -180<=point['longitude']<=180 and -90<=point['latitude']<=90
assert next(x for x in t if x['trip_id']=='14+12')['source_ids']==[14,12]
assert sum((x['source_ids'] for x in t),[]).count(19)==2
for field,expected_sum in [('local_days',[162,205]),('holiday_days',[189,235])]:assert [sum(x[field][i] for x in t) for i in (0,1)]==expected_sum
expected={5:{2027:[32,42],2028:[39,47],2029:[39,48],2030:[37,47],2031:[42,51]},6:{2027:[27,35],2028:[28,33],2029:[32,41],2030:[35,43],2031:[37,47],2032:[30,36]}}
for n,yrs in expected.items():
 print(f'{n}年方案：')
 for y,want in yrs.items():
  subset=[x for x in t if x[f'year_{n}yr']==y];got=[sum(x['holiday_days'][i] for x in subset) for i in (0,1)];assert got==want and got[1]<=(51 if n==5 else 47);print(f"  {y}: {got[0]}–{got[1]} 天  "+'、'.join(x['trip_id'] for x in subset))
 assert [sum(v[i] for v in yrs.values()) for i in (0,1)]==[189,235]
assert len(d['accounting']['new_country_names'])==18 and len(set(d['accounting']['new_country_names']))==18 and len(d['strategy_pillars'])==5
print('PASS：54 地点、2 机场、19 原线路、19 独立行程；当地 162–205 天、总假期 189–235 天；两套年表和必填字段均通过。')

from PIL import Image
names=['01_world_visited_and_transit.png','02_china_mainland_and_hk.png','03_taiwan_and_east_asia.png','04_uk_grand_slam_cities.png','05_europe_review_and_plan.png','06_world_future_blueprint.png','07_season_matrix_and_five_year_plan.png']
assert {x.name for x in (P/'maps').glob('*.png')}==set(names)
for name in names:
 image=Image.open(P/'maps'/name);assert min(image.size)>=2500 and abs(image.info['dpi'][0]-300)<1 and (P/'maps'/name).stat().st_size>100000;image.verify()
print('PASS：7 张新版地图均为 300 DPI，文件名及图像完整性通过。')

import re
report=(P/'travel_review_and_plan.md').read_text()
refs=re.findall(r'\]\((maps/[^)]+\.png)\)',report)
assert len(refs)==7 and len(set(refs))==7 and all((P/x).is_file() for x in refs)
assert not any(x in report for x in ['02_china_visited_cities.png','03_uk_grand_slam_cities.png','04_europe_review_and_plan.png','05_world_future_blueprint.png','06_season_matrix_and_roadmap.png'])
print('PASS：报告引用七张新版地图，路径均存在，无旧版失效图名。')

# V3 assets and editorial schema: verify byte integrity and reproducibility metadata.
import hashlib
expected_hashes={'leaflet.js':'db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a','leaflet.css':'a7837102824184820dfa198d1ebcd109ff6d0ff9a2672a074b9a1b4d147d04c6'}
for filename,want in expected_hashes.items():
 b=(P/'assets/vendor'/filename).read_bytes();assert b and hashlib.sha256(b).hexdigest()==want,filename
for filename in ['layers.png','layers-2x.png','marker-icon.png','marker-icon-2x.png','marker-shadow.png']:
 im=Image.open(P/'assets/vendor/images'/filename);im.verify()
print('PASS：Leaflet 1.9.4 JS/CSS SHA-256 与本地五个地图图标。')
photo_names={'hero','visited_china','visited_hk','visited_taiwan','visited_uk'}|{f'trip_{i:02}' for i in range(1,19)}|{'trip_19a','trip_19b'}
credits=json.loads((P/'assets/photos/PHOTO_CREDITS.json').read_text())
assert set(credits)==photo_names and len(photo_names)==25
for name in sorted(photo_names):
 path=P/'assets/photos'/f'{name}.jpg'; b=path.read_bytes();c=credits[name]
 assert 80000<=len(b)<=250000 and c['bytes']==len(b) and c['sha256']==hashlib.sha256(b).hexdigest(),name
 assert all(c.get(k) for k in ['title','source_page','photographer','license','original_url']),name
 with Image.open(path) as image:
  assert image.format=='JPEG' and 1100<=image.width<=1400 and image.width>image.height and image.size==(c['width'],c['height']),name
  image.verify()
print('PASS：25 张 JPEG 均为横图、1100–1400 像素、80–250 KB，文件哈希和署名来源齐全。')
fields='photo photo_caption priority_tier quadrant holiday_tier nights_plan itinerary split_or_merge_option architecture_and_food budget_reference cultural_window_note google_maps_url'.split()
for x in t:
 k=x['trip_id'];assert all(x.get(z) for z in fields),k
 assert (P/x['photo']).is_file() and x['google_maps_url'].startswith(('https://www.google.com/maps/search/?api=1&query=','https://www.google.com/maps/dir/?api=1&'))
 assert x['priority_tier'] in {'第一梯队 · 优先出发','第二梯队 · 进阶拓展','第三梯队 · 史诗大线与海岛'}
 assert x['quadrant'] in {'补全已知国度纵深','中欧与北欧拓展','跨文明断层线','极致自然与新大陆','海岛休整回血'}
 assert x['holiday_tier'] in {'短假 4–7 天','中假 8–13 天','长假 14–20 天'}
 assert 5<=len(x['itinerary'])<=9
 assert all(all(row.get(key) for key in ['day','location','headline','details','stay']) for row in x['itinerary'])
 # Each day of the minimum-duration example is present; partial-day labels may repeat a day.
 covered=set()
 for row in x['itinerary']:
  match=re.match(r'D(\d+)(?:[–-]D?(\d+))?',row['day']);assert match,(k,row['day'])
  start=int(match.group(1));end=int(match.group(2) or start);assert start<=end
  covered.update(range(start,end+1))
 assert covered==set(range(1,x['local_days'][0]+1)),(k,covered,x['local_days'])
 nights=sum(map(int,re.findall(r'(\d+)晚',x['nights_plan'])));assert nights==x['local_days'][0]-1,(k,nights)
assert [len(d[x]) for x in ['curated_footprint_review','domestic_supplements','goal_matcher','timed_windows_2026_2028']]==[5,6,8,6]
ids={x['trip_id'] for x in t}
for item in d['goal_matcher']:assert 2<=len(item['trip_ids'])<=4 and set(item['trip_ids'])<=ids and item['reason']
print('PASS：19 趟行程逐日覆盖当地最短天数，住宿晚数、12 项字段、4 个专题和目标映射均通过。')

# Verify generated report against every data-backed itinerary, rather than only the JSON.
assert report.startswith('# 全球足迹档案与 19 线深度出行规划\n')
for trip in t:
 heading=f"### {trip['trip_id']} / {trip['short_title']}"
 assert heading in report,trip['trip_id']
 section=report.split(heading,1)[1].split('\n### ',1)[0].split('\n## 五、',1)[0]
 for key in ('priority_tier','quadrant','recommended_slot','nights_plan','budget_reference','architecture_and_food','open_jaw_strategy','split_or_merge_option','google_maps_url'):
  assert trip[key] in section,(trip['trip_id'],key)
 for row in trip['itinerary']:
  assert all(str(row[key]).replace('|','\\|').replace('\n','<br>') in section for key in ('day','location','headline','details','stay')),(trip['trip_id'],row['day'])
for key in ('curated_footprint_review','domestic_supplements','timed_windows_2026_2028','goal_matcher','strategy_pillars'):
 for item in d[key]:assert item.get('title',item.get('goal')) in report,(key,item)
print('PASS：报告包含 19 趟逐日或分段表、核心规划字段、全部专题及地图链接。')
