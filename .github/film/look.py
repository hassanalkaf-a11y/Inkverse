# the film (close-ups out of one picture) in Safari's engine, before it is published: every close-up at rest and two changes on their way
import sys,time,json,subprocess
from playwright.sync_api import sync_playwright
from tools import *
if len(sys.argv)<2:print(sh('git apply --whitespace=nowarn .github/film/candidate.patch && git status --short | head'));subprocess.Popen(['python3','-m','http.server','8791'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1);BASE='http://localhost:8791/'
else:published();BASE=LIVE
import os
K=os.environ.get('STORY','daeni-ashrah')
if os.environ.get('WHO')!='timed':      # the reading camera, as every friend has it
    from camera import camera
    class Page:
        def __init__(s,g):s.g=g
        def js(s,c,*a):return s.g.evaluate('([c,a])=>(new Function(c)).apply(null,a)',[c,list(a)])
        def goto(s,u):s.g.goto(u)
        def shot(s,n):f=f'out/{n}.png';s.g.screenshot(path=f);out(n,f,300)
    with sync_playwright() as p:
        for rm in ('no-preference','reduce'):
            b=p.webkit.launch();say('=====','WebKit',b.version,'motion',rm);o=dict(p.devices['iPhone 15']);o.pop('default_browser_type',None);o['viewport']={'width':390,'height':797};o['device_scale_factor']=1;c=b.new_context(**o,locale='ar',reduced_motion=rm);c.route('**/cloud.umami.is/**',lambda r:r.abort());g=c.new_page()
            camera(Page(g),BASE,say,(K,),[x/23 for x in range(24)] if rm=='no-preference' else ());b.close()
    sys.exit()
EXP="""()=>{const S=document.getElementById('rStage'),y=S.scrollTop,t=SC.on.film(1),n=SC.on.film();let s=null;for(const x of t)if(y>=x[1]&&(x[3]==null||y<x[3]))s=x;let k=s?s[4]:null;if(s)s[2].forEach((v,i)=>{if(y>=v)k=Math.max(k,i)});
 const f=document.querySelector('.im-front'),near=[...f.querySelectorAll('.im-pic.near')];return {y:Math.round(y),want:s&&s[0]+' '+k,is:n.pic+' '+n.k,phase:n.phase,dark:+(+getComputedStyle(f.querySelector('.im-dark')).opacity).toFixed(2),iris:+(+getComputedStyle(f.querySelector('.im-iris')).opacity).toFixed(2),near:near.length}}"""
# where the sentence of every view stands on the screen when the view arrives (.59 = right at the eyes, smaller = the picture is late), with the real fonts
PACE="""async id=>{const S=document.getElementById('rStage'),g=f=>fetch(`stories/scenes/${id}/${f}`).then(r=>r.json()),[C,F]=[await g('scenes.json'),await g('shots.json')],H=document.getElementById('reader').clientHeight,ps=[...document.querySelectorAll('#rText p')],o=[];
 const top=w=>{for(const p of ps)for(const n of p.childNodes){const i=n.nodeType===3?n.data.indexOf(w):-1;if(i<0)continue;const m=document.createRange();m.setStart(n,i);m.setEnd(n,i+1);return m.getBoundingClientRect().top+S.scrollTop}return 0};
 SC.on.film(1).forEach(([pic,a,t,l,k],n)=>{const c=C.scenes[n];if(k<0)o.push(pic+' whole '+((top(c.at||c.from)-a)/H).toFixed(2));F[pic].shots.slice(0,t.length).forEach((q,i)=>o.push(pic+' '+i+' '+((top(q.at)-t[i])/H).toFixed(2)))});
 return {lines:ps.map(p=>Math.round(p.getBoundingClientRect().height/parseFloat(getComputedStyle(p).lineHeight))).join(' '),font:document.fonts.check('20px Amiri'),end:S.scrollHeight-S.clientHeight,pace:o.join(' | ')}}"""
with sync_playwright() as p:
    for K in [K]:
        b=p.webkit.launch();say('WebKit',b.version);o=dict(p.devices['iPhone 15']);o.pop('default_browser_type',None);o['viewport']={'width':393,'height':852};o['device_scale_factor']=1;c=b.new_context(**o,locale='ar');c.route('**/cloud.umami.is/**',lambda r:r.abort());c.add_init_script("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}");pg=c.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)[:300]));pg.on('console',lambda m:err.append('console '+m.text[:200]) if m.type=='error' else None)
        def shot(n):f=f'out/{n}.png';pg.screenshot(path=f);out(n,f,300)
        pg.goto(BASE);pg.wait_for_function("typeof SC==='object'");pg.evaluate('SC.cam=false');pg.wait_for_selector(f'.ban[data-id="{K}"]');pg.wait_for_timeout(4500);pg.locator(f'.ban[data-id="{K}"]').first.click();pg.wait_for_timeout(900);pg.locator('#modal [data-read]').click();pg.wait_for_selector('#reader.on #rText p');pg.wait_for_timeout(1800);say('opens on',pg.evaluate("SC.vis?'Visualize':'Reading'"));pg.locator('#rMode [data-m=visual]').click();pg.wait_for_timeout(5000);say('=====',K,'film on',pg.evaluate("document.getElementById('reader').className"));shot(K[:2]+'-00-title')
        T=pg.evaluate("SC.on.film(1)");say('table',T);say('pace',pg.evaluate(PACE,K) if K=='laqta-nadira' else '-');dark={f'{a} {i}' for a,q in json.load(open(f'stories/scenes/{K}/shots.json',encoding='utf8')).items() for i,v in enumerate(q['shots']) if v.get('dark')};n=1;bad=0;go=lambda y:pg.evaluate("y=>document.getElementById('rStage').scrollTop=y",y)
        for pic,a,t,l,first in T:
            for y in ([a+4] if first<0 and a>0 else [])+[v+8 for v in t]:
                go(y);pg.wait_for_timeout(2900);r=pg.evaluate(EXP);bad+=r['want']!=r['is'] or r['phase']!=('dark' if r['want'] in dark else 'rest');say(r);(n%3 and K!='laqta-nadira') or shot(f'{K[:2]}-{n:02d}-{pic}');n+=1
        for name,a,z in(('dark',T[0][2][0]+8,T[0][2][1]+8),('zoom',T[-1][2][-2]+8,T[-1][2][-1]+8)):
            go(a);pg.wait_for_timeout(5000);go(z);t0=time.time()
            for k in range(6):shot(f'{K[:2]}-{name}-{k}');say(name,round(time.time()-t0,2),pg.evaluate(EXP));pg.wait_for_timeout(120)
        say('wrong places',bad,'errors',err);b.close()
