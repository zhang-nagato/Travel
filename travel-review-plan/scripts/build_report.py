from pathlib import Path
import json
P=Path(__file__).resolve().parents[1];d=json.loads((P/'data/travel_data.json').read_text());v=d['visited'];r=d['future'];tr=d['planner_trips']
def img(n,name):return f'![PLATE {n:02d}](maps/{name})'
def names(items):return '、'.join(f"{p['name_zh']}（{p['name_en']}）" for p in items)
def span(a):return f'{a[0]}–{a[1]}'
L=['# 全球足迹档案与 19 线深度出行规划','', '> THE TRAVEL DISPATCH · VOL. 01 / DEC 2026','','## 一、卷首总览与统计口径','','原清单为 **13 项**；本档案记录 **54 个已到访地点**、**2 个仅机场转机枢纽**与 **19 趟未来独立出行**。台湾单独列示；香港为**香港（特别行政区城市）**。英国四个构成国均已到访，梵蒂冈为独立城邦国。','','完成规划预计新增 **18 个国家**，覆盖大洲由亚洲、欧洲、北美洲的 **3 洲扩展至 5 洲**，新增大洋洲与非洲。法属波利尼西亚为法国海外集体，不另计国家。','',img(1,'01_world_visited_and_transit.png'),'','## 二、已到访足迹与深度点评','']
for country,label in [('中国内地','中国内地 · 22 城'),('香港','香港（特别行政区城市） · 1 城'),('台湾','台湾 · 4 城')]:L+=['### '+label,'',names([p for p in v if p['country']==country])+'。','']
L+=['### 五条足迹洞察','']
for x in d['curated_footprint_review']:L += [f"- **{x['title']}**：{x['detail']}"]
L+=['','### 国内高价值补全建议','','| 建议 | 时间 | 价值与安排 |','|---|---|---|']
for x in d['domestic_supplements']:L.append(f"| {x['title']} | {x['days']} | {x['reason']} |")
L+=['','### 2026–2028 文化与政策时间窗口','','| 专题 | 窗口 | 说明与来源 |','|---|---|---|']
for x in d['timed_windows_2026_2028']:L.append(f"| {x['title']} | {x['window']} | {x['detail']} [来源]({x['source_url']}) |")
L+=['']
L+=['### 英国 · 16 城','']
for group in ['英格兰','苏格兰','威尔士','北爱尔兰']:
 vv=[p for p in v if p['region']==group];L.append(f'- **{group}（{len(vv)}）**：{names(vv)}。')
L+=['','### 其他已到访地点 · 11 城','',names([p for p in v if p['country'] not in ('中国内地','香港','台湾','英国')])+'。','','**仅转机**：'+ '；'.join(f"{p['name_zh']}（{p['code']}，{p['country']}）" for p in d['transit'])+'。机场转机不等同城市正式到访。','','### 旅行画像','','长三角 13 城由浙 5、苏 3、皖 4 和沪 1 构成，连接江淮与江南的都市、运河、古城与海岛。熟悉的高密度网络，是继续观察区域生活的底盘。','','英国足迹不只在首都：Buxton 的峰区、Durham 的古城与大学、Lancaster、Sheffield 和 Coventry 提供地方尺度。四大构成国的大满贯让旅行具有横跨不同城市肌理的深度。','','台湾四城从台北经台中、台南至高雄，形成西岸纵贯。北美目前的纽约可与波士顿、费城、华盛顿接成铁路走廊；东亚和欧洲则已有更多城市节点。','','FRA 与 HEL 是仅转机资产：分别在 #05、#15 安排机场外停留才升级为正式到访。南美、南极洲与中亚丝路是值得留给远期的空间。','',img(2,'02_china_mainland_and_hk.png'),'',img(3,'03_taiwan_and_east_asia.png'),'',img(4,'04_uk_grand_slam_cities.png'),'','## 三、19 条原始路线与五大战略','','| 编号 / 目的地 | 当地天数 | 总假期 | 推荐季节 | 动线与节奏 |','|---|---|---|---|---|']
for x in r:
 h=span(x['holiday_days'])+' 天' if x['holiday_days'] else x['holiday_original'];L.append(f"| #{x['id']:02d} {x['title']} | {span(x['local_days'])} 天 | {h} | {x['season']} | {x['detail']} |")
L+=['','### 按此刻旅行目标选目的地','','| 旅行目标 | 推荐行程 | 选择理由 |','|---|---|---|']
trip_names={t['trip_id']:t['short_title'] for t in tr}
for x in d['goal_matcher']:L.append(f"| {x['goal']} | "+'、'.join(f"{i} {trip_names[i]}" for i in x['trip_ids'])+f" | {x['reason']} |")
L+=['','### 五大战略','']
for x in d['strategy_pillars']:L+=['#### '+x['title'],'',x['detail'],'']
L+=['#05 可保留柏林→布拉格→维也纳→布达佩斯→慕尼黑，并核查末段铁路、夜车或短飞；也可改序为柏林→布拉格→慕尼黑→维也纳→布达佩斯。FRA 若要升级为正式到访，需要安排机场外停留。','','#14+#12 从里昂或日内瓦入境，穿越瑞士后以伯尔尼纳线或欧洲城际列车等实际可行路径抵达米兰；它们并非同一路径，应先查时刻与衔接。#15 在赫尔辛基进城后可乘波罗的海过夜游轮至斯德哥尔摩，再向哥本哈根、奥斯陆和峡湾推进。#06 则以 Amtrak 东北走廊连接已有纽约经验。','','日本四线可作为短假调节阀；冰岛、美西、德州和新西兰的自驾强度须按年度错开，留足天气、休息与交通缓冲。','',img(5,'05_europe_review_and_plan.png'),'',img(6,'06_world_future_blueprint.png'),'','## 四、19 趟可执行行程档案','']
for t in tr:
 L += [f"### {t['trip_id']} / {t['short_title']}",'',f"**优先级**：{t['priority_tier']}　｜　**象限**：{t['quadrant']}　｜　**假期档位**：{t['holiday_tier']}",'',f"**推荐窗口**：{t['recommended_slot']}　｜　**当地**：{span(t['local_days'])} 天　｜　**总假期**：{span(t['holiday_days'])} 天　｜　**拼假年假估算**：{span(t['paid_leave_days'])} 个工作日。",'',t['paid_leave_assumption'],'',f"**住宿晚数分配**：{t['nights_plan']}。{t['nights_plan_note']}",'',f"**节奏与交通**：{t['intensity']}；{t['transport_mode']}。 **签证准备**：{t['visa_cluster']}。",'',f"**人均预算**：{t['budget_reference']}",'','| 日程 | 地点 | 主题 | 详细安排 | 住宿 |','|---|---|---|---|---|']
 for row in t['itinerary']:
  L.append('| '+' | '.join(str(row[k]).replace('|','\\|').replace('\n','<br>') for k in ['day','location','headline','details','stay'])+' |')
 L += ['',f"**建筑与餐饮亮点**：{t['architecture_and_food']}",'',f"**开口程与动线策略**：{t['open_jaw_strategy']}",'',f"**拆分 / 合并方案**：{t['split_or_merge_option']}",'',f"**文化时间窗口**：{t['cultural_window_note']}",'',f"**旧足迹联动**：{t['synergy_note']}",'',t['editorial_note'],'','**避坑提醒**：'+'；'.join(t['pitfalls'])+'。','',f"[在 Google Maps 查看路线]({t['google_maps_url']})。{t['google_maps_note']}",'']
L+=['## 五、月度窗口与双版本排期','','月份表示推荐窗口，不代表天气保证、车船班次或签证已获批。']
for m in range(1,13):L.append(f"- **{m} 月**："+'、'.join('#'+str(x['id']) for x in r if m in x['months'])+'。')
L+=['','10 月共 13 线、4 月共 10 线；可利用冬夏窗口错峰。两套方案的总假期均为 **189–235 个自然日**。自然日不等于带薪年假，年假区间仅是拼周末和法定节假日的估算，须按具体年份、调休、航班逐日核算。','','| 年份 | 五年均衡方案 | 五年主题 | 六年从容方案 | 六年主题 |','|---|---|---|---|---|']
def year(n,y):
 a=[x for x in tr if x[f'year_{n}yr']==y]
 return (span([sum(x['holiday_days'][i] for x in a) for i in (0,1)])+' 天（'+ '、'.join(x['trip_id'] for x in a)+'）',d[f'year_themes_{n}yr'].get(str(y),'—')) if a else ('—','—')
for y in range(2027,2033):
 a,b=year(5,y);c,e=year(6,y);L.append(f'| {y} | {a} | {b} | {c} | {e} |')
L+=['','合并 #12 与 #14 按当地 12–15 天、总假期 14–17 天估算，其中国际往返预留两天；#19 分埃及、摩洛哥两次，各 11–14 天假期。富良野、美瑛、石垣／宫古、科莫湖与新马海岛扩展另计，不能与已合并行程重复累加。跨年行程按出发年归档。','',img(7,'07_season_matrix_and_five_year_plan.png'),'','## 六、数据、地图与维护说明','','- 唯一事实源为 `data/travel_data.json`；城市坐标为代表点，路线为策划示意。地图使用 Natural Earth 与 DataV 缓存边界；南海图为源数据示意，非审图标准地图。','- `scripts/build_planner_data.py` 用于从现有原始路线重建规划字段，运行前应备份 JSON；该脚本会重新计算并覆盖规划相关字段。','- 生成与检查顺序：`build_maps.py` → `build_report.py` → `validate.py`。全球地图使用 Equal Earth，区域地图使用 Web Mercator；地图为旅行示意。','- `scripts/build_report_and_html.py` 是历史 V1 生成器，使用旧数据口径，不应用于生成 V2 报告与图册。']
credits=json.loads((P/'assets/photos/PHOTO_CREDITS.json').read_text())
L+=['','### 网页参考照片来源与署名','','网页使用的 25 张照片均为参考摄影，具体授权以各来源页面为准。','']
for key,c in credits.items():L.append(f"- **{c['title']}**：{c['photographer']}；{c['license']}；[来源]({c['source_page']})。")
(P/'travel_review_and_plan.md').write_text('\n'.join(L)+'\n',encoding='utf-8');print('V3 report generated')
