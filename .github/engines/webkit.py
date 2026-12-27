import sys,time,json,os
from playwright.sync_api import sync_playwright
from tools import *
from scenario import walk,AT,until,LOADS
os.makedirs('out',exist_ok=True)
new=os.path.exists('.github/engines/candidate.patch')
if new:print(sh('git apply --whitespace=nowarn .github/engines/candidate.patch && git status --short | head'));subprocess.Popen(['python3','-m','http.server','8791'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
else:published()
BASE='http://localhost:8791/' if new else LIVE
class D:
    def __init__(s,pg,tag):s.p=pg;s.tag=tag
    def js(s,c,*a):return s.p.evaluate("([c,a])=>(new Function(c)).apply(null,a)",[c,list(a)])
    def goto(s,u):s.p.goto(u)
    def click(s,css):s.p.locator(css).first.click(timeout=8000)
    def back(s):s.p.go_back()
    def reload(s):s.p.reload()
    def shot(s,n):f=f'out/{s.tag}-{n}.png';s.p.screenshot(path=f);out(f'{s.tag}-{n}',f,1000 if s.p.viewport_size['width']>1000 else 420)
PART=os.environ.get('PART','')          # first, phone, ipad or desk; empty = all of them
with sync_playwright() as p:
    # a brand-new visitor who comes from Google: how many times does the page load? Chrome itself (Android and laptop sizes) and Safari's engine
    for eng,name,o in ((p.chromium,'Chrome, Android size',dict(p.devices['Pixel 7'])),(p.chromium,'Chrome, laptop',{'viewport':{'width':1440,'height':860}}),(p.webkit,'WebKit, iPhone',dict(p.devices['iPhone 15'])),(p.webkit,'WebKit, laptop',{'viewport':{'width':1440,'height':860}})) if PART in('','first') else ():
        try:
            b=eng.launch(**({'channel':'chrome'} if eng is p.chromium else {}));o.pop('default_browser_type',None);c=b.new_context(**o,locale='ar');c.route('**/cloud.umami.is/**',lambda r:r.abort());c.add_init_script(LOADS);pg=c.new_page();pg.goto(BASE,referer='https://www.google.com/');pg.wait_for_timeout(32000)
            say('first visit',name,b.version,pg.evaluate("JSON.parse(sessionStorage.__loads||'[]')"));b.close()
        except Exception as e:say('first visit',name,'stopped at',repr(e)[:300])
    b=p.webkit.launch();say('WebKit',b.version)
    calm={'reduced_motion':'reduce'}
    for tag,dev,extra in (('iphone','iPhone 15',{}),('iphone-calm','iPhone 15',calm),('ipad-up','iPad Pro 11',{}),('ipad-side','iPad Pro 11 landscape',{}),('desk',None,{'viewport':{'width':1440,'height':860}}),('desk-calm',None,{'viewport':{'width':1440,'height':860},**calm})):
        if PART and not tag.startswith({'phone':'iphone'}.get(PART,PART)):continue
        o=dict(p.devices[dev]) if dev else {};o.pop('default_browser_type',None);o.update(extra);c=b.new_context(**o,locale='ar');c.route('**/cloud.umami.is/**',lambda r:r.abort());pg=c.new_page();say('=====',tag,o.get('viewport'))
        d=D(pg,'wk-'+tag)
        try:walk(d,BASE,say,shots='calm' not in tag)
        except Exception as e:say('stopped at',repr(e)[:300])
        c.close()
    b.close()
