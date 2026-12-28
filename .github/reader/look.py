# the new reader (reader.js) in Safari's engine, on the public site, as the owner's preview on an iPhone (?ns=1; no account, public stories only)
import sys,time,json
from playwright.sync_api import sync_playwright
from tools import *
published()
WH="""()=>{const S=document.getElementById('rStage'),m=plumeReader.mark(),k=document.querySelector('.stbody').children[m[0]],d=document.getElementById('reader').dataset,s=st(R.id);return {at:m,words:k.textContent.slice(m[1],m[1]+24),y:Math.round(S.scrollTop),ui:d.ui,sheet:d.sheet,pct:s.progress,saved:s.at||null,shelf:s.shelf}}"""
FIT="""()=>{const S=document.getElementById('rStage'),b=document.querySelector('.stbody'),r=document.createRange(),W=S.clientWidth;let over=0,out=[];for(const p of b.querySelectorAll('p')){r.selectNodeContents(p);for(const q of r.getClientRects()){if(q.left<-1||q.right>W+1){over++;out.push(p.textContent.slice(0,20))}}}
 const p=[...b.querySelectorAll('p')].find(x=>x.textContent.startsWith('«')),g=document.createRange();let hang=null;if(p){const t=document.createTreeWalker(p,4).nextNode();g.setStart(t,0);g.setEnd(t,1);const c=g.getClientRects()[0],o=p.getBoundingClientRect();hang=Math.round((c.right-o.right)*10)/10}
 return {over,out:out.slice(0,3),sideways:S.scrollWidth-S.clientWidth,'quote hangs out by':hang,pretty:CSS.supports('text-wrap','pretty'),face:getComputedStyle(b).fontFamily.slice(0,40),loaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replace(/"/g,'')+' '+f.weight).filter((x,i,a)=>a.indexOf(x)===i)}}"""
with sync_playwright() as p:
    b=p.webkit.launch();say('WebKit',b.version);o=dict(p.devices['iPhone 15']);o.pop('default_browser_type',None);o['viewport']={'width':390,'height':797};o['device_scale_factor']=2
    c=b.new_context(**o,locale='ar');c.route('**/cloud.umami.is/**',lambda r:r.abort());c.add_init_script("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}");pg=c.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)[:200]))
    def shot(n):f=f'out/{n}.png';pg.screenshot(path=f);out(n,f,390)
    go=lambda y:pg.evaluate("y=>document.getElementById('rStage').scrollTop=y",y);tap=lambda q:(pg.locator(q).first.tap(),pg.wait_for_timeout(650))
    def opened(id):
        if pg.url.startswith('http'):pg.evaluate("document.getElementById('reader').classList.contains('on')&&document.getElementById('rClose').onclick()");pg.wait_for_timeout(900);pg.goto('about:blank')
        pg.goto(LIVE+'?ns=1');pg.wait_for_selector(f'.ban[data-id="{id}"]');pg.wait_for_timeout(5600);pg.locator(f'.ban[data-id="{id}"]').first.click();pg.wait_for_timeout(900);pg.locator('#modal [data-read]').click();pg.wait_for_function("R.type==='txt'");pg.wait_for_timeout(1300)
    opened('maataf-mulattakh');say('===== reader',pg.evaluate("document.getElementById('reader').className"),pg.evaluate(FIT));shot('1-open');say('open',pg.evaluate(WH))
    go(900);pg.wait_for_timeout(700);shot('2-read');say('read',pg.evaluate(WH));pg.touchscreen.tap(195,420);pg.wait_for_timeout(600);shot('3-tap');say('tap',pg.evaluate(WH));tap('#nra');shot('4-aa')
    for q in('[data-z="1"]','[data-z="1"]','[data-k=face] [data-v="1"]','[data-k=face] [data-v="2"]','[data-k=face] [data-v="0"]','[data-z="-1"]','[data-z="-1"]','.nmore','[data-k=line] [data-v="2"]','[data-k=para] [data-v="0"]','[data-k=para] [data-v="1"]','[data-k=line] [data-v="1"]','[data-k=theme] [data-v=dark]'):
        tap('#nrs '+q);w=pg.evaluate(WH);say('  ',q,w['at'],w['words'])
    shot('5-dark');go(1500);pg.wait_for_timeout(800);w=pg.evaluate(WH);say('reads on',w);pg.reload();pg.wait_for_function("window.R!==undefined||true");pg.wait_for_selector('#reader.on .stbody p',timeout=20000);pg.wait_for_timeout(3500);z=pg.evaluate(WH);say('after a refresh',z,'same line',w['at']==z['at']);shot('6-again')
    pg.evaluate("document.getElementById('rStage').scrollTop=1e6");pg.wait_for_timeout(900);say('the end',pg.evaluate(WH));shot('7-end')
    for i,(id,th) in enumerate((('qitat-jareeda','sepia'),('rahn-addayn','paper'),('al-laylah-dhatuha','paper'))):
        opened(id);pg.evaluate("t=>{state['~look']={...state['~look'],theme:t};plumeReader.look()}",th);pg.wait_for_timeout(700);say(id,pg.evaluate(FIT));shot(f'8-{i}')
    say('errors',err);b.close()
