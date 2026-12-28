from pathlib import Path
import json, math, os
os.environ.setdefault('MPLCONFIGDIR', '/private/tmp/travel-atlas-matplotlib')
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Patch
from matplotlib.lines import Line2D
from matplotlib import font_manager
import numpy as np
P=Path(__file__).resolve().parents[1];D=json.loads((P/'data/travel_data.json').read_text()); world=json.loads((P/'data/geo/world_50m.geojson').read_text()); china=json.loads((P/'data/geo/china_provinces.json').read_text())
font_manager.fontManager.addfont('/System/Library/Fonts/Hiragino Sans GB.ttc');plt.rcParams.update({'font.family':'Hiragino Sans GB','axes.unicode_minus':False,'figure.facecolor':'#FAF8F4','savefig.facecolor':'#FAF8F4','text.color':'#273840','font.size':9})
BG='#FAF8F4';SEA='#DCE6EC';LAND='#EAE6DC';INK='#1B4965';RED='#C05A3C';GOLD='#D9822B';TEAL='#2A9D8F';PURPLE='#4F5D95'
visited_codes={'CHN','JPN','KOR','THA','GBR','FRA','ESP','ITA','VAT','NLD','USA'}
def mercator(lon,lat):
 lat_c=np.clip(lat,-82.0,82.0)
 return lon,np.rad2deg(np.log(np.tan(np.pi/4+np.deg2rad(lat_c)/2)))
def xy(lon,lat,globalmap=False):
 if not globalmap:return mercator(lon,lat)
 # Equal Earth projection, radians; Bos et al. 2018.
 lon=np.deg2rad(lon);lat=np.deg2rad(lat);t=np.arcsin(np.sqrt(3)/2*np.sin(lat));a1,a2,a3,a4=1.340264,-0.081106,0.000893,0.003796
 return 2*np.sqrt(3)*lon*np.cos(t)/(3*(a1+3*a2*t*t+7*a3*t**6+9*a4*t**8)), t*(a1+a2*t*t+a3*t**6+a4*t**8)
def rings(f):
 g=f['geometry']; coords=g['coordinates']; return [p[0] for p in coords] if g['type']=='MultiPolygon' else ([coords[0]] if g['type']=='Polygon' else [])
def draw(ax,extent=None,glob=False,fade=False,china_layer=False,palette=None):
 ax.set_facecolor(SEA)
 for f in (china['features'] if china_layer else world['features']):
  code=f['properties'].get('ADM0_A3',''); color=LAND
  if china_layer:
   color='#EAD2C6' if f['properties'].get('name') in {'北京市','天津市','上海市','重庆市','浙江省','江苏省','安徽省','湖北省','四川省','广东省','福建省','山东省','内蒙古自治区','香港特别行政区','台湾省'} else '#EFECE6'
  if not china_layer and code in visited_codes: color=RED if code in ('CHN','TWN') else INK
  if not china_layer and code in ('DEU','FIN'):color='#E8C38E'
  if fade and color!=LAND:color='#B7C8CB' if code not in ('CHN','TWN') else '#D8C4B9'
  if palette is not None:color=palette.get(code,LAND)
  for ring in rings(f):
   a=np.array(ring);x,y=xy(a[:,0],a[:,1],glob)
   if glob and np.any(np.abs(np.diff(x))>3):continue
   ax.add_patch(Polygon(np.c_[x,y],closed=True,facecolor=color,edgecolor='#F7F4ED',linewidth=.25,zorder=1))
 if extent:ax.set_xlim(*extent[:2]);ax.set_ylim(*extent[2:])
 elif glob:ax.set_xlim(-2.8,2.8);ax.set_ylim(-1.35,1.35)
 ax.set_aspect('equal');ax.set_xticks([]);ax.set_yticks([])
 for s in ax.spines.values():s.set_visible(False)
def base(title,sub):
 fig=plt.figure(figsize=(15,10),facecolor=BG);fig.text(.055,.953,'ATLAS  /  旅行回顾与未来蓝图',fontsize=9,color=TEAL,weight='bold');fig.text(.055,.905,title,fontsize=24,weight='bold');fig.text(.055,.87,sub,fontsize=10,color='#617078');return fig
def save(fig,name):
 if name != '01_world_visited_and_transit.png' and (not os.environ.get('TRAVEL_MAPS') or name[:2] in os.environ['TRAVEL_MAPS'].split(',')): fig.savefig(P/'maps'/name,dpi=300,bbox_inches='tight',facecolor=BG)
 plt.close(fig)
def pt(ax,p,c=INK,glob=False,size=18):
 x,y=xy(p['longitude'],p['latitude'],glob);ax.scatter([x],[y],s=size,c=c,edgecolors='white',linewidths=.5,zorder=5);return x,y
def footer(fig,text):fig.text(.055,.025,text,fontsize=8,color='#68777b')
# Sprint 2A: editorial plates, selected independently via TRAVEL_MAPS.
import sys
from matplotlib.font_manager import FontProperties
from matplotlib.patches import Rectangle
from matplotlib import patheffects
SONG=FontProperties(fname='/System/Library/Fonts/Supplemental/Songti.ttc'); GEORGIA=FontProperties(fname='/System/Library/Fonts/Supplemental/Georgia.ttf'); SANS=FontProperties(fname='/System/Library/Fonts/Hiragino Sans GB.ttc')
PAPER='#FFFFFF'; OCEAN='#D6E9F8'; EARTH='#EEF2F6'; DARK='#0F2942'; TERRA='#D94E3B'; FOREST='#0E8A6D'; SAGE='#C5EAE0'; BRONZE='#F5B700'; EDGE='#B8CDDE'
SONG=SANS
plt.rcParams['figure.facecolor']=PAPER;plt.rcParams['savefig.facecolor']=PAPER

def editorial(n,title,subtitle):
 f=plt.figure(figsize=(15,10),facecolor=PAPER)
 f.text(.055,.964,f'THE TRAVEL DISPATCH  ·  PLATE {n:02}',fontproperties=GEORGIA,fontsize=9,color=DARK)
 f.text(.945,.964,'VOL. 01  ·  DEC 2026',fontproperties=GEORGIA,fontsize=9,color=DARK,ha='right')
 for y in (.955,.855,.045):f.add_artist(Line2D([.055,.945],[y,y],transform=f.transFigure,color=EDGE,lw=.75))
 f.text(.055,.900,title,fontproperties=SANS,fontsize=26,color=DARK,weight='bold');f.text(.055,.87,subtitle,fontproperties=SANS,fontsize=9,color='#657577')
 return f

def colophon(f,s):f.text(.055,.025,s,fontproperties=SANS,fontsize=7,color='#68777b')
def geo(ax,extent=None,glob=False,source=world,palette=None,china=False):
 ax.set_facecolor(OCEAN);pal=palette or {}
 for feature in source['features']:
  prop=feature['properties'];key=prop.get('name','') if china else prop.get('ADM0_A3','');fill=pal.get(key,EARTH)
  for ring in rings(feature):
   z=np.array(ring);x,y=xy(z[:,0],z[:,1],glob)
   if glob and np.any(np.abs(np.diff(x))>3):continue
   ax.add_patch(Polygon(np.c_[x,y],closed=True,facecolor=fill,edgecolor=PAPER,linewidth=.32,zorder=1))
 if extent:
  ax.set_xlim(extent[0],extent[1]);ax.set_ylim(mercator(0,extent[2])[1],mercator(0,extent[3])[1])
 else:ax.set_xlim(-2.8,2.8);ax.set_ylim(-1.35,1.35)
 ax.set_aspect('equal');ax.set_xticks([]);ax.set_yticks([])
 for spine in ax.spines.values():spine.set_color('#B9B0A0');spine.set_linewidth(.75);spine.set_visible(True)
 if glob:
  for lat in range(-60,90,30):
   xx,yy=xy(np.linspace(-180,180,300),np.full(300,lat),True);ax.plot(xx,yy,color='#C7D1D6',lw=.35,alpha=.55,zorder=2)
  for lon in range(-150,181,30):
   xx,yy=xy(np.full(170,lon),np.linspace(-85,85,170),True);ax.plot(xx,yy,color='#C7D1D6',lw=.35,alpha=.55,zorder=2)
 else:
  spacing=1 if extent and extent[1]-extent[0]<5 else 10
  for x in np.arange(math.ceil(extent[0]/spacing)*spacing,extent[1],spacing):ax.axvline(x,color='#C7D1D6',lw=.35,alpha=.55,zorder=2)
  for y in np.arange(math.ceil(extent[2]/spacing)*spacing,extent[3],spacing):ax.axhline(mercator(0,y)[1],color='#C7D1D6',lw=.35,alpha=.55,zorder=2)
def dot(ax,p,color=TERRA,gl=False,size=17):
 x,y=xy(p['longitude'],p['latitude'],gl);ax.scatter([x],[y],s=size,c=color,edgecolors=PAPER,linewidths=.6,zorder=6);return x,y
def finish(f,name):f.savefig(P/'maps'/name,dpi=300,bbox_inches='tight',facecolor=PAPER);plt.close(f)
sel=set(os.environ.get('TRAVEL_MAPS','01,02,03,04,05,06,07').split(','));visited=D['visited'];mainland=[p for p in visited if p['country']=='中国内地'];hk=[p for p in visited if p['country']=='香港'];tw=[p for p in visited if p['country']=='台湾'];by={p['name_en']:p for p in visited}
halo=[patheffects.withStroke(linewidth=2.3,foreground=PAPER)]
if '01' in sel:
 f=editorial(1,'全球已到访足迹与转机总览','原清单的 13 项记忆，跨越亚洲、欧洲与北美洲')
 for i,(num,lab) in enumerate([('13','原清单已到访项'),('54','已到访地点'),('2','仅转机机场'),('3','覆盖大洲')]):
  f.text(.075+i*.22,.815,num,fontproperties=GEORGIA,fontsize=19,color=DARK);f.text(.075+i*.22,.792,lab,fontproperties=SANS,fontsize=8,color=DARK)
  if i:f.add_artist(Line2D([.06+i*.22]*2,[.79,.84],transform=f.transFigure,lw=.6,color=EDGE))
 a=f.add_axes([.045,.18,.91,.60]);pal={k:DARK for k in ['TWN','JPN','KOR','THA','GBR','FRA','ESP','ITA','VAT','NLD','USA']};pal.update({'CHN':TERRA,'TWN':FOREST,'DEU':'#FDF0C4','FIN':'#FDF0C4'});geo(a,glob=True,palette=pal)
 for p in visited:dot(a,p,TERRA if p['country'] in ('中国内地','香港') else FOREST if p['country']=='台湾' else DARK,True,11)
 for p in D['transit']:
  x,y=xy(p['longitude'],p['latitude'],True);a.scatter([x],[y],s=85,facecolors='none',edgecolors=BRONZE,lw=1.5,zorder=8);a.annotate(p['code']+(' 芬兰转机' if p['code']=='HEL' else ' 德国转机'),(x,y),xytext=(5,9 if p['code']=='HEL' else -13),textcoords='offset points',fontproperties=SANS,fontsize=7,color='#78511F',bbox=dict(facecolor=PAPER,edgecolor='none',alpha=.96,pad=1.3))
 f.legend(handles=[Patch(facecolor=TERRA,label='中国内地与香港特区（22+1 城）'),Patch(facecolor=FOREST,label='台湾（4 城）'),Patch(facecolor=DARK,label='其他已到访目的地'),Patch(facecolor='#FDF0C4',edgecolor=BRONZE,label='仅机场转机（芬兰 HEL、德国 FRA）')],loc='lower left',bbox_to_anchor=(.055,.10),ncol=2,frameon=False,prop=SANS,fontsize=7)
 colophon(f,'原清单 13 项，台湾单独列示，香港为特别行政区城市。深色包含法属圭亚那等法国海外领土；Equal Earth 投影。')
 finish(f,'01_world_visited_and_transit.png')
if '02' in sel:
 f=editorial(2,'中国内地 22 城与香港特别行政区','22 座内地城市 ＋ 香港特别行政区城市  /  23 个地点')
 keys=['北京市','天津市','上海市','重庆市','浙江省','江苏省','安徽省','湖北省','四川省','广东省','福建省','山东省','内蒙古自治区','香港特别行政区'];pal={k:'#F6D2CC' for k in keys}
 a=f.add_axes([.04,.30,.58,.52]);geo(a,(73,135,17,54),source=china,palette=pal,china=True)
 for p in mainland+hk:dot(a,p,size=15)
 for name,offset in {'Beijing':(-13,6),'Tianjin':(4,-10),'Hailaer':(5,1),'Qingdao':(5,1),'Wuhan':(0,-11),'Chengdu':(-25,0),'Chongqing':(4,-10),'Xiamen':(-25,0)}.items():
  p=by[name];a.annotate('海拉尔' if name=='Hailaer' else p['name_zh'],mercator(p['longitude'],p['latitude']),xytext=offset,textcoords='offset points',fontproperties=SANS,fontsize=7,color=DARK,path_effects=halo)
 for label,(x,y,w,h) in {'A':(116.1,29.1,7.2,4.6),'B':(113.5,22.05,1.1,.9)}.items():a.add_patch(Rectangle(mercator(x,y),w,mercator(x,y+h)[1]-mercator(x,y)[1],fill=False,edgecolor='#8D6B5E',linestyle='--',lw=.9));a.text(*mercator(x,y+h),label,fontproperties=GEORGIA,fontsize=8,color=DARK)
 for i,p in enumerate(mainland):f.text(.66+(i//11)*.14,.81-(i%11)*.031,f"{i+1:02}  {p['name_zh'].replace('（呼伦贝尔）','')}",fontproperties=SANS,fontsize=8,color=DARK)
 f.text(.66,.435,'23  香港 · 特别行政区城市',fontproperties=SANS,fontsize=8,color=TERRA);f.add_artist(Line2D([.66,.86],[.421,.421],transform=f.transFigure,color=EDGE,lw=.75));f.text(.66,.35,'长三角 13 城\n浙 5 · 苏 3 · 皖 4 · 沪 1\n江淮与江南之间，城市与海岸\n构成一条熟悉而丰富的走廊。',fontproperties=SANS,fontsize=8,color='#647572',linespacing=1.8)
 y=f.add_axes([.045,.075,.27,.20]);geo(y,(116.1,123.3,29.1,33.7),source=china,palette=pal,china=True);y.set_title('A. 长三角 13 城特写',fontproperties=SANS,fontsize=8,loc='left')
 for side,names in enumerate([['Bengbu','Huainan','Chuzhou','Hefei'],['Nanjing','Changzhou','Suzhou','Shanghai','Jiaxing','Hangzhou','Shaoxing','Zhoushan','Ningbo']]):
  for j,name in enumerate(names):
   p=by[name];x,z=dot(y,p,size=10);y.annotate(p['name_zh'],(x,z),xytext=(.01 if side==0 else .99,.94-j*.88/(len(names)-1)),textcoords='axes fraction',ha='left' if side==0 else 'right',va='center',fontproperties=SANS,fontsize=5,color=DARK,arrowprops=dict(arrowstyle='-',color=DARK,lw=.35),bbox=dict(facecolor=PAPER,edgecolor='none',pad=.2,alpha=.85))
 a2=f.add_axes([.34,.08,.15,.18]);geo(a2,(113.5,114.6,22.05,22.95),source=china,palette=pal,china=True);a2.set_title('B. 粤港澳',fontproperties=SANS,fontsize=8,loc='left')
 for name,label,off in [('Shenzhen','深圳',(4,5)),('Hong Kong','香港\n特别行政区城市',(-35,-14))]:
  x,z=dot(a2,by[name]);a2.annotate(label,(x,z),xytext=off,textcoords='offset points',fontproperties=SANS,fontsize=5.5,color=DARK,path_effects=halo)
 a3=f.add_axes([.53,.075,.09,.20]);geo(a3,(105,124,3,24.5),source=china,palette=pal,china=True);a3.set_title('C. 南海诸岛',fontproperties=SANS,fontsize=7,loc='left')
 for patch in a3.patches:patch.set_edgecolor('#829398');patch.set_linewidth(.5)
 colophon(f,'省级边界：阿里云 DataV；南海附图为源数据裁切旅行示意，非审图标准地图。')
 finish(f,'02_china_mainland_and_hk.png')
if '03' in sel:
 f=editorial(3,'台湾西岸 4 城与东亚走廊','西岸城市纵贯  /  东亚足迹与未来线路')
 a=f.add_axes([.055,.15,.40,.65]);feature=[x for x in china['features'] if x['properties'].get('name')=='台湾省'];geo(a,(119.2,123.5,21.6,25.7),source={'features':feature},palette={'台湾省':'#CBEBE2'},china=True)
 for patch in a.patches:patch.set_edgecolor('#4A655D');patch.set_linewidth(.6)
 a.plot(*mercator(np.array([p['longitude'] for p in tw]),np.array([p['latitude'] for p in tw])),ls='--',lw=.9,color=FOREST,zorder=4)
 notes=['设计书店与都会切片','美术馆与中台湾节奏','府城巷弄与风土味觉','港湾再生与南国海风']
 for p,n in zip(tw,notes):
  x,y=dot(a,p,FOREST,size=35);a.annotate(f"{p['name_zh']}  {p['name_en']}\n{p['latitude']:.2f}°N  {p['longitude']:.2f}°E\n{n}",(x,y),xytext=(10,5),textcoords='offset points',fontproperties=SANS,fontsize=6.5,color=DARK,path_effects=halo,zorder=8)
 a.set_title('台湾西岸  /  四城纵贯',fontproperties=SONG,fontsize=12,loc='left',color=DARK)
 b=f.add_axes([.51,.19,.43,.56]);geo(b,(99,148,0,46),palette={'CHN':'#F6D2CC','TWN':SAGE,'JPN':'#CDD6DA','KOR':'#CDD6DA','THA':'#CDD6DA'})
 for p in visited:
  if p['continent']=='亚洲' and 99<=p['longitude']<=148 and 0<=p['latitude']<=46:dot(b,p,TERRA if p['country'] in ('中国内地','香港') else DARK,size=12)
 for i,(ident,offset) in enumerate([(1,(-16,12)),(2,(10,12)),(3,(8,8)),(4,(7,-10)),(16,(10,10))]):
  p=D['future'][ident-1]['stops'][0];x,y=dot(b,p,FOREST,size=10);b.annotate(f'#{ident:02}',(x,y),xytext=offset,textcoords='offset points',fontproperties=GEORGIA,fontsize=7,color='white',bbox=dict(boxstyle='circle,pad=.2',facecolor=FOREST,edgecolor=PAPER,lw=.5),arrowprops=dict(arrowstyle='-',color='#829398',lw=.5))
 for name,label,off in [('Seoul','首尔',(5,5)),('Osaka','大阪',(-22,-10)),('Bangkok','曼谷',(5,5)),('Hong Kong','香港',(5,-10)),('Taipei','台湾',(6,-7))]:
  p=by[name];b.annotate(label,mercator(p['longitude'],p['latitude']),xytext=off,textcoords='offset points',fontproperties=SANS,fontsize=6,color=DARK,path_effects=halo,zorder=9)
 b.set_title('东亚与东南亚  /  足迹 × 未来',fontproperties=SONG,fontsize=12,loc='left',color=DARK)
 f.text(.52,.145,'#01 京都+兵库   /   #02 东京+横滨+箱根   /   #03 札幌\n#04 冲绳   /   #16 新加坡+马来西亚',fontproperties=SANS,fontsize=7,color=FOREST,linespacing=1.7)
 colophon(f,'台湾单独成图；海岸线：DataV 省级边界与 Natural Earth。点位为城市代表坐标，地图仅供旅行参考。')
 finish(f,'03_taiwan_and_east_asia.png')
if '04' in sel:
 f=editorial(4,'英国四构成国 16 城足迹','英格兰 12  /  苏格兰 2  /  威尔士 1  /  北爱尔兰 1')
 a=f.add_axes([.04,.13,.43,.68]);geo(a,(-8.8,2.3,49.7,59.3),palette={'GBR':'#D7E1E6'})
 for patch in a.patches:patch.set_edgecolor('#AAB7BC')
 uk=[p for p in visited if p['country']=='英国'];c4={'英格兰':'#1C2B36','苏格兰':'#2D5A4C','威尔士':'#B34B32','北爱尔兰':'#6B4C9A'};dense=['Lancaster','Liverpool','Manchester','Leeds','York','Sheffield','Buxton']
 ins=f.add_axes([.52,.49,.42,.31]);geo(ins,(-3.25,-.75,53.12,54.22),palette={'GBR':'#D7E1E6'});ins.set_title('北英格兰 / 峰区 · 7 城',fontproperties=SONG,fontsize=11,loc='left')
 offsets={'Lancaster':(7,3),'Liverpool':(-55,-10),'Manchester':(7,-10),'Buxton':(-5,-13),'York':(0,-13),'Leeds':(0,8),'Sheffield':(0,-13)}
 for i,p in enumerate(uk):
  x,y=dot(a,p,c4[p['region']],size=22)
  if p['name_en'] in dense:
   x,y=dot(ins,p,c4[p['region']],size=22);ins.annotate(f"{i+1:02d} {p['name_zh']}",(x,y),xytext=offsets[p['name_en']],textcoords='offset points',fontproperties=SANS,fontsize=6,color=DARK,path_effects=halo)
  else:
   off={'Cardiff':(-35,0),'Coventry':(5,-10),'Birmingham':(-37,4),'Glasgow':(-45,-5),'Belfast':(-58,1),'Durham':(3,-10)}.get(p['name_en'],(4,4));a.annotate(p['name_zh'],(x,y),xytext=off,textcoords='offset points',fontproperties=SANS,fontsize=6.5,color=DARK,path_effects=halo)
 a.add_patch(Rectangle(mercator(-3.25,53.12),2.5,mercator(0,54.22)[1]-mercator(0,53.12)[1],fill=False,edgecolor=TERRA,linestyle='--',lw=.7))
 for i,p in enumerate(uk):f.text(.52+(i//8)*.215,.43-(i%8)*.037,f"{i+1:02d}  {p['name_zh']} / {p['name_en']}",fontproperties=SANS,fontsize=7,color=c4[p['region']])
 f.legend(handles=[Line2D([0],[0],marker='o',linestyle='',color=c,label=k) for k,c in c4.items()],loc='lower left',bbox_to_anchor=(.045,.075),ncol=4,frameon=False,prop=SANS)
 colophon(f,'Natural Earth 1:50m；四种颜色表示城市所在构成国。');finish(f,'04_uk_grand_slam_cities.png')
if '05' in sel:
 f=editorial(5,'欧洲足迹复盘与未来 5 条动线','已到访  /  转机升级  /  五条新的城市与山海线路');a=f.add_axes([.04,.17,.68,.64]);pal={**{x:'#BDCAD1' for x in ['GBR','FRA','ESP','ITA','VAT','NLD']},**{x:'#FDF0C4' for x in ['DEU','FIN']},**{x:SAGE for x in ['AUT','HUN','CZE','CHE','PRT','ISL','DNK','SWE','NOR']}};geo(a,(-28,34,35,72),palette=pal)
 for p in visited:
  if p['continent']=='欧洲':dot(a,p,DARK,size=10)
 for p in D['transit']:
  x,y=dot(a,p,BRONZE,size=30);a.annotate(p['code']+' · 转机',(x,y),xytext=(5,-12),textcoords='offset points',fontproperties=SANS,fontsize=6,color='#805E2E',bbox=dict(facecolor=PAPER,edgecolor='none',pad=1))
 cols={5:FOREST,9:'#6B4C9A',13:TERRA,14:'#98764C',15:'#537387'}
 for rid,c in cols.items():
  stops=D['future'][rid-1]['stops']
  for q,r in zip(stops,stops[1:]):a.annotate('',xy=mercator(r['longitude'],r['latitude']),xytext=mercator(q['longitude'],q['latitude']),arrowprops=dict(arrowstyle='->',color=c,lw=.8))
  for j,p in enumerate(stops):
   x,y=dot(a,p,c,size=14);a.annotate(p['name_zh'],(x,y),xytext=((4 if j%2==0 else -18),(4 if j%2==0 else -8)),textcoords='offset points',fontproperties=SANS,fontsize=5.5,color=DARK,path_effects=halo)
  p=stops[0];a.annotate('#14+#12' if rid==14 else f'#{rid:02}',mercator(p['longitude'],p['latitude']),xytext=((-34,16) if rid in (14,15) else (-6,20) if rid==9 else (4,16) if rid in (5,13) else (4,10)),textcoords='offset points',fontproperties=GEORGIA,fontsize=6,color='white',bbox=dict(facecolor=c,edgecolor='none',boxstyle='round,pad=.2'))
 for name in ['London','Amsterdam','Paris','Madrid','Barcelona','Florence','Rome']:
  p=by[name];a.annotate('罗马/梵蒂冈' if name=='Rome' else p['name_zh'],mercator(p['longitude'],p['latitude']),xytext=(4,-9),textcoords='offset points',fontproperties=SANS,fontsize=5.7,color=DARK,path_effects=halo)
 handles=[Patch(facecolor='#BDCAD1',label='已到访'),Patch(facecolor='#FDF0C4',label='转机升级'),Patch(facecolor=SAGE,label='未来新增')]+[Line2D([0],[0],color=c,label=lab) for c,lab in [(cols[5],'#05 中欧'),(cols[9],'#09 冰岛'),(cols[13],'#13 葡萄牙'),(cols[14],'#14+#12 瑞法与米兰'),(cols[15],'#15 北欧')]];f.legend(handles=handles,loc='upper left',bbox_to_anchor=(.75,.79),frameon=False,prop=SANS,labelspacing=1)
 f.text(.055,.095,'#05 可核实铁路、夜车或改序减少折返；#12 米兰可借阿尔卑斯铁路并入 #14。',fontproperties=SANS,fontsize=8,color=FOREST)
 colophon(f,'路线与边界为示意；跨境铁路运营、班次、夜车与预订以实际查询为准。');finish(f,'05_europe_review_and_plan.png')
if '06' in sel:
 f=editorial(6,'全球未来 19 线探索蓝图','从已到访的城市出发，向新的大陆与海岛延伸');a=f.add_axes([.03,.22,.72,.60]);new='DEU AUT HUN CZE ISL AUS NZL PRT CHE FIN DNK SWE NOR SGP MYS MDV EGY MAR'.split();pal={**{x:'#CDD6DA' for x in visited_codes},'CHN':'#F6D2CC','TWN':'#CBEBE2',**{x:SAGE for x in new}};geo(a,glob=True,palette=pal)
 rc={'东亚':TERRA,'欧洲':FOREST,'北美':'#3D5A80','大洋洲':'#6B4C9A','东南亚':'#BD883C','印度洋':'#BD883C','非洲':'#B56576'}; offsets={1:(-15,-13),2:(15,10),5:(18,13),12:(18,-15),13:(-16,-12),14:(-15,12),15:(10,12)}
 for r in D['future']:
  c='#BD883C' if r['id']==18 else rc[r['region']];points=[(r['stops'][0],str(r['id']))] if r['id']!=19 else [(r['stops'][0],'19a'),(r['stops'][4],'19b')]
  for p,label in points:
   x,y=xy(p['longitude'],p['latitude'],True);a.scatter([x],[y],s=8,c=c,edgecolors=PAPER,linewidths=.5,zorder=5);a.annotate(label,(x,y),xytext=offsets.get(r['id'],(0,0)),textcoords='offset points',ha='center',va='center',fontproperties=GEORGIA,fontsize=5.5,color='white',bbox=dict(boxstyle='circle,pad=.22',facecolor=c,edgecolor=PAPER,lw=.5),arrowprops=dict(arrowstyle='-',color='#839397',lw=.5),zorder=9)
   badge=a.texts[-1].get_bbox_patch();badge.set_zorder(8)
 for i,r in enumerate(D['future']):f.text(.77,.81-i*.031,f"#{r['id']:02d} {r['title']}",fontproperties=SANS,fontsize=7,color='#BD883C' if r['id']==18 else rc[r['region']])
 for lon,lat,label in [(20,-17,'非洲 · 新大陆'),(136,-20,'大洋洲 · 新大陆'),(5,66,'FRA / HEL 转机升级')]:
  x,y=xy(lon,lat,True);a.text(x,y,label,fontproperties=SANS,fontsize=6,color=FOREST,ha='center',bbox=dict(facecolor=PAPER,alpha=.85,edgecolor='none'))
 f.legend(handles=[Patch(facecolor=c,label=l) for l,c in [('东亚',TERRA),('欧洲',FOREST),('北美','#3D5A80'),('大洋洲','#6B4C9A'),('东南亚与海岛','#BD883C'),('非洲','#B56576')]],loc='lower left',bbox_to_anchor=(.04,.11),ncol=3,frameon=False,prop=SANS)
 colophon(f,'中国内地与台湾以不同浅色呈现；19a 埃及、19b 摩洛哥各为独立行程。');finish(f,'06_world_future_blueprint.png')
if '07' in sel:
 f=editorial(7,'1–12 月季节拥堵矩阵与 5/6 年均衡排期','19 条原始路线  /  19 趟可执行行程  /  两套年假节奏')
 rs=D['future'];arr=np.array([[m in r['months'] for m in range(1,13)] for r in rs],dtype=int);counts=arr.sum(axis=0);arr[:,9]*=2
 a=f.add_axes([.30,.54,.64,.24]);a.imshow(arr,aspect='auto',cmap=matplotlib.colors.ListedColormap(['#EEF2F6','#A9D2F3',TERRA]),vmin=0,vmax=2);a.set_xticks(range(12),[str(m) for m in range(1,13)],fontproperties=GEORGIA,fontsize=7);a.xaxis.tick_top();a.set_yticks(range(19),[f"#{r['id']:02d} {r['title']}" for r in rs],fontproperties=SANS,fontsize=6);a.set_xticks(np.arange(-.5,12,1),minor=True);a.set_yticks(np.arange(-.5,19,1),minor=True);a.grid(which='minor',color=PAPER,lw=.8);a.tick_params(which='both',length=0);[sp.set_visible(False) for sp in a.spines.values()]
 h=f.add_axes([.30,.795,.64,.035]);h.bar(range(12),counts,color=[TERRA if i in (4,10) else '#BACBC1' for i in range(1,13)],width=.7);h.set_xlim(-.5,11.5);h.set_ylim(0,16.5);h.axis('off')
 for i,v in enumerate(counts):h.text(i,v+.3,str(v),ha='center',fontproperties=GEORGIA,fontsize=6,color=TERRA if i in (3,9) else DARK)
 trips=D['planner_trips'];b=f.add_axes([.19,.11,.30,.35]);b.set_facecolor(PAPER)
 for i,r in enumerate(trips):
  lo,hi=r['holiday_days'];c=TERRA if r['intensity']=='高强度自驾' else FOREST if r['intensity']=='轻松休整' else DARK;b.barh(i,hi-lo,left=lo,height=.55,color=c);b.text(hi+.3,i,f'{lo}–{hi}',va='center',fontproperties=GEORGIA,fontsize=5.5)
 b.set_yticks(range(len(trips)),[f"{r['trip_id']} {r['short_title']}" for r in trips],fontproperties=SANS,fontsize=6);b.invert_yaxis();b.set_xlim(0,25);b.set_xlabel('总假期自然日',fontproperties=SANS,fontsize=7,labelpad=1);b.tick_params(axis='x',labelsize=6);b.spines[['top','right','left']].set_visible(False);b.set_title('19 趟行程 · 假期区间',fontproperties=SONG,fontsize=11,loc='left')
 for col,n in enumerate([5,6]):
  x=.54+col*.205;f.text(x,.46,f'{n} 年方案',fontproperties=SONG,fontsize=12,color=DARK)
  for i,y in enumerate(range(2027,2027+n)):
   seltrip=[r for r in trips if r[f'year_{n}yr']==y];lo=sum(r['holiday_days'][0] for r in seltrip);hi=sum(r['holiday_days'][1] for r in seltrip);theme=D[f'year_themes_{n}yr'][str(y)];f.text(x,.415-i*.047,f'{y}   {lo}–{hi} 天',fontproperties=SANS,fontsize=8,color=FOREST);f.text(x,.397-i*.047,theme,fontproperties=SANS,fontsize=6,color='#78847D')
  f.text(x,.105,'合计 189–235 天',fontproperties=SANS,fontsize=8,color=TERRA)
 f.legend(handles=[Patch(facecolor=TERRA,label='高强度自驾'),Patch(facecolor=FOREST,label='轻松休整'),Patch(facecolor=DARK,label='城市与中高节奏')],loc='lower left',bbox_to_anchor=(.19,.482),ncol=3,columnspacing=1.6,frameon=False,prop=SANS)
 f.text(.055,.515,'月度拥堵：10 月 13 线  ·  4 月 10 线',fontproperties=SANS,fontsize=8,color=TERRA)
 colophon(f,'月度计数基于 19 条原始路线；假期是自然日，带薪年假需按具体日期另算。');finish(f,'07_season_matrix_and_five_year_plan.png')
