import json, re, time, hashlib, pathlib, concurrent.futures, urllib.parse, urllib.request, socket, ipaddress
from bs4 import BeautifulSoup
from datetime import datetime, timezone
ROOT=pathlib.Path(__file__).resolve().parents[1]
old=json.loads((ROOT/'index-data.json').read_text())
names="Appling|Atkinson|Bacon|Baker|Baldwin|Banks|Barrow|Bartow|Ben Hill|Berrien|Bibb|Bleckley|Brantley|Brooks|Bryan|Bulloch|Burke|Butts|Calhoun|Camden|Candler|Carroll|Catoosa|Charlton|Chatham|Chattahoochee|Chattooga|Cherokee|Clarke|Clay|Clayton|Clinch|Cobb|Coffee|Colquitt|Columbia|Cook|Coweta|Crawford|Crisp|Dade|Dawson|Decatur|DeKalb|Dodge|Dooly|Dougherty|Douglas|Early|Echols|Effingham|Elbert|Emanuel|Evans|Fannin|Fayette|Floyd|Forsyth|Franklin|Fulton|Gilmer|Glascock|Glynn|Gordon|Grady|Greene|Gwinnett|Habersham|Hall|Hancock|Haralson|Harris|Hart|Heard|Henry|Houston|Irwin|Jackson|Jasper|Jeff Davis|Jefferson|Jenkins|Johnson|Jones|Lamar|Lanier|Laurens|Lee|Liberty|Lincoln|Long|Lowndes|Lumpkin|Macon|Madison|Marion|McDuffie|McIntosh|Meriwether|Miller|Mitchell|Monroe|Montgomery|Morgan|Murray|Muscogee|Newton|Oconee|Oglethorpe|Paulding|Peach|Pickens|Pierce|Pike|Polk|Pulaski|Putnam|Quitman|Rabun|Randolph|Richmond|Rockdale|Schley|Screven|Seminole|Spalding|Stephens|Stewart|Sumter|Talbot|Taliaferro|Tattnall|Taylor|Telfair|Terrell|Thomas|Tift|Toombs|Towns|Treutlen|Troup|Turner|Twiggs|Union|Upson|Walker|Walton|Ware|Warren|Washington|Wayne|Webster|Wheeler|White|Whitfield|Wilcox|Wilkes|Wilkinson|Worth".split("|")
assert len(names)==159 and len(set(names))==159
def norm(x): return re.sub(r'[^a-z0-9]','',x.lower())
def clean(x):return re.sub(r'\s+',' ',x or '').strip()
def valid_url(url):
 p=urllib.parse.urlsplit(url)
 if p.scheme!='https' or not p.hostname or p.username or p.password or p.port not in (None,443): raise ValueError('Non-public HTTPS URL')
 for a in socket.getaddrinfo(p.hostname,443,type=socket.SOCK_STREAM):
  if not ipaddress.ip_address(a[4][0]).is_global: raise ValueError('Non-public address')
 return url
class Redirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  valid_url(newurl);return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=urllib.request.build_opener(Redirect)
def fetch(url):
 valid_url(url)
 req=urllib.request.Request(url,headers={'User-Agent':'FirstVoteIndex/1.0 (public election information research; one request per page)','Accept':'text/html,application/xhtml+xml'})
 with opener.open(req,timeout=10) as res:
  if 'html' not in res.headers.get('Content-Type','').lower():raise ValueError('Not HTML')
  raw=res.read(2000001)
  if len(raw)>2000000:raise ValueError('Page over limit')
  final=valid_url(res.geturl())
  return final,raw,BeautifulSoup(raw,'html.parser')
def links(soup,url):
 for a in soup.select('a[href]'):
  label=clean(a.get('aria-label') or a.get_text(' ',strip=True) or ' '.join(i.get('alt','') for i in a.select('img[alt]')))
  dest=urllib.parse.urljoin(url,a['href'])
  p=urllib.parse.urlsplit(dest)
  if label and p.scheme=='https' and p.hostname and not p.username and not p.password:
   yield label,urllib.parse.urldefrag(dest)[0]
directory='https://scangov.org/rankings/counties/ga/'
lookup={}
try:
 _,_,soup=fetch(directory)
 for row in soup.select('tr'):
  a=row.select('a[href]')
  name=next((n for n in names if any(re.fullmatch(r'(?:County of )?'+re.escape(n)+r'(?: County)?, GA',clean(x.get_text(' ',strip=True)),re.I) for x in a)),None)
  domain=next((clean(x.get_text(' ',strip=True)) for x in a if re.fullmatch(r'(?:www\.)?[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}',clean(x.get_text(' ',strip=True)))),None)
  if name and domain:lookup[name]='https://'+domain+'/'
except Exception as e:print('Directory:',str(e)[:160])
# Independent candidate directory; never treat directory rankings as our measurements.
for path in ['county-websites/','d-j/','l-r/','s-w/']:
 try:
  _,_,soup=fetch('https://georgiapa.com/'+path)
  for row in soup.select('tr'):
   cells=row.select('td')
   if len(cells)<2:continue
   name=clean(cells[0].get_text(' ',strip=True))
   if name not in names or name in lookup:continue
   a=cells[1].find('a',href=True)
   if a:
    p=urllib.parse.urlsplit(a['href'])
    if p.hostname and p.hostname not in ('georgia.gov','www.georgia.gov'):
     lookup[name]='https://'+p.hostname+'/'
 except Exception as e:print('Directory supplement:',path,str(e)[:100])
print('Candidate county sites:',len(lookup),flush=True)
known={c['name']:c['entry'] for c in old['counties'] if c.get('entry')}
# Direct official pages independently found through public search.
known['Appling']='https://applingcountyga.org/?page_id=149'
patterns=[
 r'\b(?:register (?:to vote|online)|voter registration(?: application| form)?|registration to vote)\b',
 r'\b(?:voter (?:qualifications|eligibility)|eligibility (?:to vote|requirements)|who can (?:vote|register)|registration (?:requirements|eligibility)|qualifications (?:to vote|for registration))\b',
 r'\b(?:check (?:my |your )?(?:voter |registration )?status|am i registered|check(?:/update| or update)? (?:voter )?registration|verify (?:your )?registration|voter status)\b',
 r'\b(?:find (?:my |your )?polling (?:place|location|site)|poll(?:ing)? (?:place |site |location )?locator|polling (?:places|locations|sites)|election day (?:polling|voting) (?:locations|sites))\b',
 r'\b(?:early voting|advance(?:d)? voting|in-person absentee voting)\b',
 r'\b(?:absentee(?: ballot| voting| application| information)?|vote by mail|mail-in ballot)\b',
 r'\b(?:voter (?:id|identification)|photo id|identification requirements|id needed to vote)\b',
 r'\b(?:sample ballots?|view (?:my |your )?ballot|preview (?:my |your )?ballot)\b',
 r'\b(?:election (?:calendar|dates|schedule)|key election dates|upcoming elections|current elections)\b',
 r'\b(?:contact (?:the )?(?:elections?|registrar|office)|contact (?:us|information)|office (?:contact|information|hours))\b',
 r'\b(?:vot(?:er|ing) (?:faq|guide|information|resources)|frequently asked questions|know before you vote|first.time voters|faq[s]?)\b',
 r'\b(?:language assistance|language access|voting in spanish|spanish (?:ballot|voting|voter)|bilingual|voter translation)\b'
]
patterns=[re.compile(p,re.I) for p in patterns]
portal=re.compile(r'\b(?:my voter page|mvp)\b',re.I)
def election_link(label,dest):
 l=label.lower()
 if re.search(r'\b(?:results|candidate|qualif|minutes|agenda|map|district|board meeting|poll worker|employment|202[0-9])\b',l):return 0
 if re.fullmatch(r'(?:board of )?(?:elections?(?: and (?:voter )?registration)?|voter registration(?: and elections)?|elections? department|elections? office|board of registrars|registrar(?: office)?)',l):return 5
 if re.search(r'\b(?:elections?|registrar)\b',l) and len(l)<65:return 3
 if re.search(r'/[^/?]*(?:election|registrar)[^/?]*',urllib.parse.urlsplit(dest).path,re.I) and len(l)<65:return 1
 return 0
def extract(name,url,raw,soup):
 title=clean(soup.title.get_text(' ',strip=True) if soup.title else '')
 header=clean(' '.join(e.get_text(' ',strip=True) for e in soup.select('h1,h2')[:12]))
 text=clean(soup.get_text(' ',strip=True))
 if len(text)<150 or re.search(r'^(?:just a moment|access denied|attention required|request blocked|page not found|404)',title,re.I):raise ValueError('Blocked or insufficient content')
 if not re.search(r'\b(?:elections?|voter registration|registrar)\b',title+' '+header,re.I):raise ValueError('Election office identity not established')
 identity=norm(title+' '+header+' '+url+' '+text[:3000])
 aliases={'Bibb':'maconbibb','Clarke':'athensclarke','Richmond':'augusta','Muscogee':'columbus','Chattahoochee':'cusseta'}
 if norm(name) not in identity and aliases.get(name,'!') not in identity:raise ValueError('County identity not established')
 # Use source labels, not an inferred destination or an untested claim about task completion.
 candidates=list(links(soup,url));items=[]
 for i,p in enumerate(patterns):
  matches=[(label,dest) for label,dest in candidates if p.search(label) and not re.search(r'\b(?:results|candidate|qualifying|meeting minutes|poll worker)\b',label,re.I) and len(label)<200]
  if matches:
   label,dest=min(matches,key=lambda x:len(x[0]))
   items.append({'status':'named','label':label,'support':dest})
  elif i in (2,3,7) and any(portal.search(l) and urllib.parse.urlsplit(u).hostname and urllib.parse.urlsplit(u).hostname.endswith('.sos.ga.gov') for l,u in candidates):
   label,dest=next((l,u) for l,u in candidates if portal.search(l) and (urllib.parse.urlsplit(u).hostname or '').endswith('.sos.ga.gov'))
   items.append({'status':'general','label':label+' (state voter portal)','support':dest})
  else:
   items.append({'status':'missing','label':'No matching link label detected in retrieved HTML'})
 return {'id':norm(name),'name':name,'entry':url,'status':'scanned','capturedAt':datetime.now(timezone.utc).isoformat(),'sha256':hashlib.sha256(raw).hexdigest(),'title':title,'items':items}
def collect(name):
 start=known.get(name) or lookup.get(name)
 failure={'id':norm(name),'name':name,'entry':None,'status':'unassessed','items':[{'status':'unknown','label':'Not assessed'} for _ in patterns]}
 if not start:return dict(failure,reason='No candidate county website located')
 try:
  url,raw,soup=fetch(start)
  if name in known:
   result=extract(name,url,raw,soup)
  else:
   candidates=sorted(((election_link(l,u),l,u) for l,u in links(soup,url) if u!=url),reverse=True)
   seen=set();result=None
   for score,label,dest in candidates:
    if score<3 or len(seen)>=2:break
    if dest in seen:continue
    seen.add(dest)
    try:
     target,body,page=fetch(dest);result=extract(name,target,body,page);break
    except Exception:continue
   if result is None:raise ValueError('No verified election-office entry page found')
  return result
 except Exception as e:return dict(failure,reason=str(e)[:160],candidate=start)
# No authentication, no circumvention. Each county has at most three requests.
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
 records=list(pool.map(collect,names))
count=sum(c['status']=='scanned' for c in records)
print('SCANNED',count,'UNASSESSED',159-count,flush=True)
for c in records:
 if c['status']=='scanned':print('SCAN',c['name'],sum(x['status']=='named' for x in c['items']),c['entry'])
 else:print('UNASSESSED',c['name'],c.get('reason'))
new={**old,'version':'ga-source-scan-v1-'+datetime.now(timezone.utc).strftime('%Y%m%d'),'date':datetime.now(timezone.utc).date().isoformat(),'method':'Automated entry-page link-label scan, four equally weighted categories of three checkpoints each. Clear matching label = 1, explicitly identified Georgia My Voter Page portal for status/polling/ballot = 0.5, no matching label detected = 0. Failed retrieval or unresolved county page = unassessed, never zero. This is a narrow source-level screening score, not verified legal guidance, accessibility, destination completion, or overall voter experience. Directory links are discovery candidates only; the source for each score is the retrieved election page. All scores are provisional.','countyDirectorySources':[directory,'https://georgiapa.com/county-websites/','https://georgiapa.com/d-j/','https://georgiapa.com/l-r/','https://georgiapa.com/s-w/'],'counties':records}
out=ROOT/'collection-output';out.mkdir(exist_ok=True);(out/'index-data.json').write_text(json.dumps(new,ensure_ascii=False,indent=2)+'\n')
(out/'summary.json').write_text(json.dumps({'scanned':count,'unassessed':159-count,'directoryCandidates':len(lookup),'version':new['version']},indent=2))
