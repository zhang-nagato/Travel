#!/usr/bin/env python3
"""Fetch licensed Wikimedia photographs; caches successful files and records attribution.
Run from any directory. Inspect contact sheet / metadata before publication.
"""
import io,json,re,time,html,urllib.request,urllib.parse,hashlib,subprocess
from pathlib import Path
from PIL import Image,ImageOps
P=Path(__file__).resolve().parents[1]; out=P/'assets/photos';out.mkdir(parents=True,exist_ok=True)
UA='TravelAtlasV3/1.0 (travel atlas research; https://commons.wikimedia.org/)'
last=0

def get(url):
 global last
 time.sleep(max(0,1-(time.monotonic()-last)))
 for attempt in range(2):
  try:
   result=subprocess.run(['curl','-fsSL','--max-time','20','-A',UA,url],capture_output=True,check=True)
   last=time.monotonic();return result.stdout
  except Exception:
   if attempt==1: raise
   time.sleep(2)

def api(**kw):
 return json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',**kw))))

def clean(s):return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]*>',' ',s or ''))).strip()
items={
'hero':['Milford Sound / Piopiotahi','Milford Sound'],
'visited_china':['West Lake','The Bund'], 'visited_hk':['Hong Kong skyline','Victoria Harbour'], 'visited_taiwan':['Taipei 101'], 'visited_uk':['Tower Bridge'],
'trip_01':['Himeji Castle','Kiyomizu-dera'], 'trip_02':['Mount Fuji','Tokyo Tower'], 'trip_03':['Otaru Canal','Otaru'], 'trip_04':['Zamami Island','Okinawa Churaumi Aquarium'],
'trip_05':['Charles Bridge','Hungarian Parliament Building'], 'trip_06':['United States Capitol','National Mall'], 'trip_07':['Yosemite Valley','Grand Canyon'], 'trip_08':['San Antonio River Walk','Austin, Texas'],
'trip_09':['Skógafoss','Kirkjufell'], 'trip_10':['Sydney Opera House'], 'trip_11':['Lake Tekapo','Milford Sound'], 'trip_12':['Milan Cathedral'],
'trip_13':['Pena Palace','Ribeira Square'], 'trip_14':['Lauterbrunnen','Lake Annecy'], 'trip_15':['Geirangerfjord','Nyhavn'],
'trip_16':['Marina Bay, Singapore','Gardens by the Bay'], 'trip_17':['Maldives','Maldives atoll'], 'trip_18':['Bora Bora'],
'trip_19a':['Giza pyramid complex','Great Pyramid of Giza'], 'trip_19b':['Chefchaouen','Koutoubia Mosque']}
vendor=P/'assets/vendor';vendor.mkdir(parents=True,exist_ok=True)
for f,want in {'leaflet.js':'db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a','leaflet.css':'a7837102824184820dfa198d1ebcd109ff6d0ff9a2672a074b9a1b4d147d04c6'}.items():
 target=vendor/f
 if not target.exists() or hashlib.sha256(target.read_bytes()).hexdigest()!=want:
  content=get('https://unpkg.com/leaflet@1.9.4/dist/'+f)
  if hashlib.sha256(content).hexdigest()!=want:raise ValueError('Leaflet integrity mismatch: '+f)
  target.write_bytes(content)
for f in ('layers.png','layers-2x.png','marker-icon.png','marker-icon-2x.png','marker-shadow.png'):
 target=vendor/'images'/f;target.parent.mkdir(exist_ok=True)
 if not target.exists():target.write_bytes(get('https://unpkg.com/leaflet@1.9.4/dist/images/'+f))
credits_path=out/'PHOTO_CREDITS.json'; credits=json.loads(credits_path.read_text()) if credits_path.exists() else {}
search_overrides={'visited_taiwan':'Taipei skyline','trip_04':'Zamami beach','trip_11':'Lake Tekapo','trip_17':'Maldives overwater bungalows','trip_18':'Bora Bora lagoon','trip_19b':'Chefchaouen city'}
seeds={'trip_17':['File:Maldives resort beach, water villas and lagoon, Maldives (Radisson resort) (DSC05647).jpg','File:Water Bungalows - Rannalhi, Maldives - 2016.jpg'], 'trip_18':['File:Bora bora 9601a.jpg','File:Matira Beach, Bora Bora, French Polynesia.jpg']}
search_cache={}
for name,pages in items.items():
 dest=out/(name+'.jpg')
 if dest.exists() and name in credits:
  try:
   with Image.open(dest) as im: im.verify()
   if hashlib.sha256(dest.read_bytes()).hexdigest()!=credits[name]['sha256']:raise ValueError('cached image checksum mismatch')
   continue
  except Exception:pass
 errors=[]
 search=search_overrides.get(name,pages[0])
 candidates=(['FILE:'+credits[name]['title']] if name in credits else [])+['FILE:'+x for x in seeds.get(name,[])]+([] if name in search_overrides else pages)+['SEARCH:'+search+'|'+str(i) for i in range(10)]
 for page in candidates:
  try:
   if page.startswith('FILE:'):
    file=page[5:];result=api(prop='imageinfo',titles=file,iiprop='url|size|extmetadata',iiurlwidth=1400)
    pageinfo=next(iter(result['query']['pages'].values()));ii=pageinfo['imageinfo'][0];meta=ii.get('extmetadata',{});s={'content_urls':{'desktop':{'page':ii['descriptionurl']}}}
   elif page.startswith('SEARCH:'):
    search,idx=page[7:].rsplit('|',1);idx=int(idx)
    if search not in search_cache:
     result=api(list='search',srsearch=search,srnamespace=6,srlimit=25)
     if 'error' in result:raise ValueError(result['error'].get('info','search error'))
     search_cache[search]=[x['title'] for x in result.get('query',{}).get('search',[]) if not re.search(r'montage|collage|flag|map|logo|coat.of.arms|watermark|satellite|junk|scrap|\bISS\b',x['title'],re.I)]
    choices=search_cache[search]
    if len(choices)<=idx:raise ValueError('no suitable search candidate')
    result=api(prop='imageinfo',titles=choices[idx],iiprop='url|size|extmetadata',iiurlwidth=1400)
    pageinfo=next(iter(result['query']['pages'].values()));ii=pageinfo['imageinfo'][0];meta=ii.get('extmetadata',{});s={'content_urls':{'desktop':{'page':ii['descriptionurl']}}};file=pageinfo['title']
   else:
    s=json.loads(get('https://en.wikipedia.org/api/rest_v1/page/summary/'+urllib.parse.quote(page.replace(' ','_'),safe='')))
    src=s['originalimage']['source']; u=urllib.parse.urlparse(src); parts=u.path.split('/')
    file=urllib.parse.unquote(parts[-2] if '/thumb/' in u.path else parts[-1])
    if re.search(r'montage|collage|flag|map|logo|coat.of.arms',file,re.I):raise ValueError('non-photo candidate '+file)
    j=api(prop='imageinfo',titles='File:'+file,iiprop='url|size|extmetadata',iiurlwidth=1400)
    pageinfo=next(iter(j['query']['pages'].values()));ii=pageinfo['imageinfo'][0];meta=ii.get('extmetadata',{})
   if ii['width']<1100 or ii['width']<=ii['height'] or ii.get('mime','')=='image/svg+xml':raise ValueError('not landscape at source')
   license_name=clean(meta.get('LicenseShortName',{}).get('value',''));artist=clean(meta.get('Artist',{}).get('value',''))
   if not license_name or not artist:raise ValueError('missing license/author')
   raw=get(ii.get('thumburl',ii['url']));im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
   if im.width<1100 or im.width<=im.height:raise ValueError('invalid landscape thumbnail')
   if im.width>1400:im.thumbnail((1400,1400),Image.Resampling.LANCZOS)
   for width in (1400,1300,1200,1100):
    trial=im.copy();trial.thumbnail((width,width),Image.Resampling.LANCZOS)
    buf=io.BytesIO();trial.save(buf,'JPEG',quality=85,optimize=True,progressive=True);data=buf.getvalue()
    if 80000<=len(data)<=250000:im=trial;break
   else:raise ValueError(f'quality-85 file outside 80–250 KB: {len(data)}')
   dest.write_bytes(data)
   credits[name]={'file':dest.name,'title':pageinfo['title'],'subject_page':s.get('content_urls',{}).get('desktop',{}).get('page',''), 'source_page':ii['descriptionurl'],'original_url':ii['url'],'photographer':artist,'license':license_name,'license_url':meta.get('LicenseUrl',{}).get('value',''),'attribution':clean(meta.get('Credit',{}).get('value','')),'transformation':'缩放并转换为 JPEG（质量 85）；未裁剪。','width':im.width,'height':im.height,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
   credits_path.write_text(json.dumps(credits,ensure_ascii=False,indent=2)+'\n');print(name,page,file,im.size,len(data),flush=True);break
  except Exception as e:errors.append(page+': '+str(e))
 else:print('FAILED',name,'; '.join(errors),flush=True)
print('Complete',len(credits),'of',len(items))
if len(credits)!=len(items):raise SystemExit(1)
