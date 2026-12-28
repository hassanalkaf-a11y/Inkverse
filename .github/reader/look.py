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
    SCROLL=False                                          # True: the backup (no story on the site has the key)
    def opened(id):
        if pg.url.startswith('http'):pg.evaluate("document.getElementById('reader').classList.contains('on')&&document.getElementById('rClose').onclick()");pg.wait_for_timeout(900);pg.goto('about:blank')
        pg.goto(LIVE+'?ns=1');pg.wait_for_selector(f'.ban[data-id="{id}"]');pg.wait_for_timeout(5600);pg.evaluate("v=>BOOKS.forEach(b=>{b.scroll=v})",SCROLL);pg.locator(f'.ban[data-id="{id}"]').first.click();pg.wait_for_timeout(900);pg.locator('#modal [data-read]').click();pg.wait_for_function("R.type==='txt'");pg.wait_for_timeout(1300)
    PG="""()=>{const c=plumeReader.pages,i=c.info,S=c.slides(),B=c.book,n=s=>s.replace(/\\s+/g,' ').trim(),E=[...document.querySelectorAll('.pgl')].reverse(),bad=[],got=[];let last=null;E.forEach(e=>e.classList.add('nr'));
 S.forEach((s,k)=>{if(s.k!=='page')return;const a=E[k].querySelector('.pgx'),ps=[...a.querySelectorAll('p')],o=a.getBoundingClientRect(),r=ps[ps.length-1].getBoundingClientRect();if(r.bottom>o.bottom+1)bad.push([s.n,'over',Math.round(r.bottom-o.bottom)]);s.p.parts.forEach((x,j)=>{const t=n(ps[j].textContent);if(last===x.b.i)got[got.length-1]+=' '+t;else got.push(t);last=x.b.i});const t=ps[ps.length-1].textContent.trim(),x=s.p.parts[s.p.parts.length-1];if(!/[.!؟?…][»”"'’)\\]]*$/.test(t)&&x.end<x.b.t.length)bad.push([s.n,'cut',t.slice(-16)])});
 const want=[];B.ch.forEach(x=>x.scenes.forEach(q=>q.forEach(b=>want.push(n(b.t)))));const T=document.querySelector('.pgt'),v=E[i.cur];return {slides:i.slides,pages:i.total,ms:Math.round(i.took),'every word once':want.length===got.length&&want.every((w,k)=>w===got[k]),bad,at:i.at,kind:i.kind,cur:i.cur,'left edge':Math.round(v.getBoundingClientRect().left),dissolve:getComputedStyle(v.querySelector('.pgi')).opacity,timeline:CSS.supports('animation-timeline','view()'),plain:!!document.querySelector('.pgs.plain'),fill:S.filter(s=>s.p).map(s=>+s.p.fill.toFixed(2))}}"""
    # is every page the same: where its first line begins, how many px earlier than on the fullest page its last line ends, both edges
    EVEN="""()=>{const S=plumeReader.pages.slides(),E=[...document.querySelectorAll('.pgl')].reverse(),r=document.createRange(),T=[],B=[],R=[],L=[];E.forEach(e=>e.classList.add('nr'));S.forEach((s,k)=>{if(s.k!=='page')return;const X=E[k].getBoundingClientRect().left,q=[];E[k].querySelectorAll('.pgx p').forEach(p=>{r.selectNodeContents(p);q.push(...r.getClientRects())});T.push(q[0].top);B.push(q[q.length-1].bottom);R.push(Math.max(...q.map(x=>x.right-X)));L.push(Math.min(...q.map(x=>x.left-X)))});const m=Math.max(...B),d=a=>Math.round((Math.max(...a)-Math.min(...a))*10)/10;return {'first lines differ by':d(T),'last lines end earlier by':B.map(x=>Math.round((m-x)*10)/10),'right edges differ by':d(R),'left edges':[...new Set(L.map(Math.round))],justified:getComputedStyle(document.querySelector('.pgx')).textAlign}}"""
    opened('maataf-mulattakh');pg.wait_for_timeout(2500);say('===== pages',pg.evaluate(PG));say('every page the same',pg.evaluate(EVEN));shot('p1-open');tap('.pgl.on [data-go]');pg.wait_for_timeout(1600);shot('p2-page');say('first page',pg.evaluate("[plumeReader.pages.info,st(R.id).at,st(R.id).progress]"))
    pg.touchscreen.tap(40,400);pg.wait_for_timeout(1200);pg.touchscreen.tap(40,400);pg.wait_for_timeout(1200);w=pg.evaluate("plumeReader.pages.info");say('two taps on the left',w);shot('p3-page')
    say('half way under a finger',pg.evaluate("async()=>{const T=document.querySelector('.pgt'),W=T.clientWidth,x=T.scrollLeft;T.style.scrollSnapType='none';const o=[];for(const f of [.2,.5,.8]){T.scrollLeft=x-W*f;await new Promise(r=>setTimeout(r,700));o.push([f,[...document.querySelectorAll('.pgl.nr .pgi')].filter(e=>{const q=e.getBoundingClientRect();return q.right>2&&q.left<W-2}).map(e=>[Math.round(e.getBoundingClientRect().left),+(+getComputedStyle(e).opacity).toFixed(2)])])}T.scrollLeft=x;T.style.scrollSnapType='';await new Promise(r=>setTimeout(r,600));return o}"))
    pg.reload();pg.wait_for_selector('#reader.on .pgs',timeout=20000);pg.wait_for_timeout(3500);z=pg.evaluate("plumeReader.pages.info");say('after a refresh',z,'same page',z['at']==w['at'])
    UI="(()=>{const g=document.querySelector('.pgs'),e=document.elementFromPoint(195,420);return [g.dataset.ui,g.dataset.sheet,document.getElementById('reader').dataset.sheet,document.querySelectorAll('.pgs').length,e&&(e.className||e.tagName),window.__clicks]})()"
    pg.evaluate("window.__clicks=[];for(const n of['touchstart','touchend','click'])addEventListener(n,e=>__clicks.push([n,Math.round(performance.now()),e.target.className||e.target.tagName,document.querySelector('.pgs').dataset.ui]),true);1")
    for k in range(4):
        pg.touchscreen.tap(195,420);pg.wait_for_timeout(700);u=pg.evaluate(UI);say('tap in the middle',k+1,u)
        if u[0]=='1':break
    shot('p4-controls')
    # the options over the pages: three grounds, letters, typeface, lines, paragraphs, width; the words stay, the pages stay equal
    LK="(()=>{const i=plumeReader.pages.info,r=document.getElementById('reader'),x=document.querySelector('.pgl.on .pgx'),c=getComputedStyle(x);return [i.cur+'/'+i.slides,r.dataset.theme,c.color,c.fontSize+'/'+c.lineHeight,c.fontFamily.slice(0,20),x.textContent.trim().slice(0,16),r.dataset.sheet]})()"
    pg.locator('.pgs>.aa').tap();pg.wait_for_timeout(900);shot('p4-options');say('options',pg.evaluate(LK))
    for q,n in(('[data-k=theme] [data-v=paper]','p4-white'),('[data-k=theme] [data-v=sepia]','p4-beige'),('[data-k=theme] [data-v=dark]',0),('[data-k=face] [data-v="1"]',0),('[data-k=face] [data-v="2"]',0),('[data-k=face] [data-v="0"]',0),('.nmore',0),('[data-k=line] [data-v="2"]',0),('[data-k=line] [data-v="1"]',0),('[data-k=para] [data-v="0"]',0),('[data-k=para] [data-v="1"]',0),('[data-k=width] [data-v="2"]',0),('[data-k=width] [data-v="1"]',0)):
        pg.locator('#nrs '+q).first.tap();pg.wait_for_timeout(900);say('  ',q,pg.evaluate(LK),pg.evaluate(EVEN)['last lines end earlier by'])
        if n:shot(n)
    for k in range(3):pg.locator('#nrs [data-z="1"]').tap();pg.wait_for_timeout(700)
    say('largest letters',pg.evaluate(PG));shot('p5-large')
    for k in range(3):pg.locator('#nrs [data-z="-1"]').tap();pg.wait_for_timeout(600)
    pg.touchscreen.tap(195,150);pg.wait_for_timeout(700);say('and back',pg.evaluate("plumeReader.pages.info"))
    pg.evaluate("plumeReader.pages.go(plumeReader.pages.info.slides-1)");pg.wait_for_timeout(3200);shot('p6-end');say('the end',pg.evaluate("[st(R.id).progress,st(R.id).shelf]"));pg.evaluate("plumeReader.pages.go(2)");pg.wait_for_timeout(1500)
    for id in('daeni-ashrah','qitat-jareeda','al-laylah-dhatuha'):opened(id);pg.wait_for_timeout(1500);say(id,pg.evaluate(PG));say('   every page the same',pg.evaluate(EVEN));pg.evaluate('plumeReader.pages.go(2)');pg.wait_for_timeout(1500);shot('p8-'+id[:3])
    SCROLL=True
    opened('maataf-mulattakh');say('===== reader',pg.evaluate("document.getElementById('reader').className"),pg.evaluate(FIT));shot('1-open');say('open',pg.evaluate(WH))
    go(900);pg.wait_for_timeout(700);shot('2-read');say('read',pg.evaluate(WH));pg.touchscreen.tap(195,420);pg.wait_for_timeout(600);shot('3-tap');say('tap',pg.evaluate(WH));tap('#nra');shot('4-aa')
    for q in('[data-z="1"]','[data-z="1"]','[data-k=face] [data-v="1"]','[data-k=face] [data-v="2"]','[data-k=face] [data-v="0"]','[data-z="-1"]','[data-z="-1"]','.nmore','[data-k=line] [data-v="2"]','[data-k=para] [data-v="0"]','[data-k=para] [data-v="1"]','[data-k=line] [data-v="1"]','[data-k=theme] [data-v=dark]'):
        tap('#nrs '+q);w=pg.evaluate(WH);say('  ',q,w['at'],w['words'])
    shot('5-dark');go(1500);pg.wait_for_timeout(800);w=pg.evaluate(WH);say('reads on',w)
    pg.evaluate("document.getElementById('rStage').scrollTop=1e6");pg.wait_for_timeout(900);say('the end',pg.evaluate(WH));shot('7-end')
    for i,(id,th) in enumerate((('qitat-jareeda','sepia'),('rahn-addayn','paper'),('al-laylah-dhatuha','paper'))):
        opened(id);pg.evaluate("t=>{state['~look']={...state['~look'],theme:t};plumeReader.look()}",th);pg.wait_for_timeout(700);say(id,pg.evaluate(FIT));shot(f'8-{i}')
    # his other devices: Safari on an iPad (both ways round) and on a Mac
    SCROLL=False
    for name,w,h,touch in(('iPad',820,1180,True),('iPad side',1180,820,True),('Mac',1440,900,False)):
        c2=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=touch,is_mobile=touch,locale='ar',user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15')
        c2.route('**/cloud.umami.is/**',lambda r:r.abort());c2.add_init_script("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}");pg=c2.new_page();pg.on('pageerror',lambda e:err.append(str(e)[:200]))
        for id in('maataf-mulattakh','daeni-ashrah'):
            opened(id);pg.wait_for_timeout(1500);r=pg.evaluate(PG);say('=====',name,id,{k:r[k] for k in('pages','ms','every word once','bad','left edge','dissolve','timeline','plain')});say('   every page the same',pg.evaluate(EVEN))
        f='out/w-'+name[:4].strip()+str(w)[:2]+'0.png';pg.screenshot(path=f);out('w-'+name.replace(' ','')+'-open',f,600)
        if touch:pg.touchscreen.tap(w*.12,h*.5);pg.wait_for_timeout(1500);pg.touchscreen.tap(w*.12,h*.5)
        else:pg.keyboard.press('ArrowLeft');pg.wait_for_timeout(1500);pg.keyboard.press('ArrowLeft')
        pg.wait_for_timeout(1500);say('   two on',pg.evaluate("plumeReader.pages.info.cur"),'first word',pg.evaluate("[...document.querySelectorAll('.pgx b')].map(e=>getComputedStyle(e).fontSize+' in '+getComputedStyle(e.parentElement).fontSize)"));f='out/x.png';pg.screenshot(path=f);out('w-'+name.replace(' ','')+'-page',f,600)
        pg.evaluate("document.getElementById('rClose').onclick()");pg.wait_for_timeout(1200);say('   back',pg.evaluate("[document.getElementById('reader').className,document.querySelectorAll('.pgs').length]"));c2.close()
    # the typeface comes seconds after the pages were made (the first time on a device): are they made again?
    c3=b.new_context(**o,locale='ar');c3.route('**/cloud.umami.is/**',lambda r:r.abort());gate=[]
    c3.route('**/fonts.gstatic.com/**scheherazade**',lambda r:gate.append(r));c3.add_init_script("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}");pg=c3.new_page()
    opened('daeni-ashrah');pg.wait_for_timeout(1500);pg.evaluate("window.__fe=[];['loading','loadingdone','loadingerror'].forEach(n=>document.fonts.addEventListener(n,()=>__fe.push(n+' '+Math.round(performance.now()))));1")
    say('===== late typeface: before',len(gate),pg.evaluate(EVEN)['last lines end earlier by'],pg.evaluate("plumeReader.pages.info.total"));t=pg.evaluate("Math.round(performance.now())")
    for r in gate:r.continue_()
    for ms in(700,3000,5000):pg.wait_for_timeout(ms);say('   after',ms,pg.evaluate(EVEN)['last lines end earlier by'],pg.evaluate("[plumeReader.pages.info.total,__fe,[...document.fonts].filter(f=>/Scheher/.test(f.family)&&f.status==='loaded').length]"),'given at',t)
    say('errors',err);b.close()
