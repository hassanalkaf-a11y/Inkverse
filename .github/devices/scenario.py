# One walk through the reader, the same on every browser. d = a browser: js(code), click(css), shot(name), goto(url), back(), reload()
import time,json
K='maataf-mulattakh';N='daeni-ashrah'
STATE="""var r=document.getElementById('reader'),s=document.getElementById('rStage');return {reader:r.className,story:r.classList.contains('on')?R.id:'',card:document.getElementById('scrim').classList.contains('on'),switch:!document.getElementById('rMode').hidden,visual:SC.vis,
 y:Math.round(s.scrollTop),max:s.scrollHeight-s.clientHeight,pic:(function(i){return i?[i.currentSrc.split('/').pop(),i.naturalWidth,Math.round(i.getBoundingClientRect().width)]:null})(document.querySelector('.im-front .im-pic.on img')),near:document.querySelectorAll('.im-pic.near').length,err:window.__err||[],side:s.scrollWidth>s.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1}"""
WATCH="if(!window.__err){window.__err=[];addEventListener('error',function(e){__err.push(String(e.message||e.type).slice(0,160))},true);addEventListener('unhandledrejection',function(e){__err.push('promise '+String(e.reason).slice(0,160))})}return 1"
# the words at the height of the eyes, to compare the place in both ways to read
EYE="""var h=innerHeight*.64,b=null,n=0;document.querySelectorAll('#rText p').forEach(function(p,i){var r=p.getBoundingClientRect();if(r.top<=h&&r.bottom>=h)b=[i,Math.round(r.top)];});return b"""
# scrolls through the whole story at an even speed and times every frame
RUN="""window.__run=null;var s=document.getElementById('rStage'),m=s.scrollHeight-s.clientHeight,F=[],l=0,y=0,v=arguments[0]||1.6;s.scrollTop=0;function f(t){if(l)F.push(t-l);var d=l?Math.min(50,t-l):16;l=t;y+=v*d;s.scrollTop=y;if(y<m)requestAnimationFrame(f);else{F.sort(function(a,b){return a-b});var q=function(p){return Math.round(F[Math.floor(F.length*p)]*10)/10};window.__run={frames:F.length,median:q(.5),p95:q(.95),worst:Math.round(F[F.length-1]),over25:F.filter(function(x){return x>25}).length,over50:F.filter(function(x){return x>50}).length}}}requestAnimationFrame(f);return m"""
AT="""var q=arguments[0],f=arguments[1],s=document.getElementById('rStage'),e=[].slice.call(document.querySelectorAll('#rText p')).find(function(p){return p.textContent.indexOf(q)>=0}),w=document.createTreeWalker(e,4),n;while((n=w.nextNode())&&n.data.indexOf(q)<0);var r=document.createRange();r.setStart(n,n.data.indexOf(q));r.setEnd(n,n.data.indexOf(q)+2);var to=r.getBoundingClientRect().top+s.scrollTop-s.clientHeight*f,a=s.scrollTop,k=0;(function g(){k++;s.scrollTop=a+(to-a)*k/30;if(k<30)requestAnimationFrame(g)})();return Math.round(to)"""
def until(d,code,t=20):
    a=time.time()
    while time.time()-a<t:
        try:
            if d.js(code):return round(time.time()-a,1)
        except Exception as e:pass
        time.sleep(.15)
    return None
def walk(d,base,say,shots=True):
    shot=d.shot if shots else (lambda n:None)
    d.goto(base);d.js(WATCH);say('library ready after',until(d,"return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')"),'s');time.sleep(1.2);say('env',d.js("return [innerWidth,innerHeight,devicePixelRatio,navigator.userAgent.slice(-70),document.documentElement.className]"))
    d.js("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}var w=document.getElementById('welcome');if(w)w.classList.remove('on');return 1");shot('1-library')
    d.click('.ban[data-id="%s"]'%K);time.sleep(1.2);shot('2-card');t=time.time();d.click('#modal [data-read]');say('story open after',until(d,"return !!document.querySelector('#reader.on #rText p')"),'s');time.sleep(1.8);s=d.js(STATE);say('reading',s);shot('3-reading')
    d.click('#rMode [data-m=visual]');say('first picture after',until(d,"return !!document.querySelector('.im-front .im-pic.on img')"),'s');time.sleep(1.9);s=d.js(STATE);say('visual',s);shot('4-visual')
    for i,(q,f) in enumerate((('ونظر إلى أول',.5),('معطفك غارق',.6),('لا وشوم عصابات',.6),('آثار مقاومة',.6),('وبدأت ترتسم',.62))):
        d.js(AT,q,f);time.sleep(2.6);shot('5-%d'%(i+1))
    e1=d.js(EYE);d.js("pickMode('reading');return 1");time.sleep(.7);e2=d.js(EYE);shot('6-same-place-reading');d.js("pickMode('visual');return 1");time.sleep(1.2);e3=d.js(EYE);say('same words when switching',e1,e2,e3)
    d.js(RUN,1.6);until(d,"return !!window.__run",60);say('scrolling, pictures',d.js("return window.__run"));time.sleep(1.5);shot('7-end');say('end',d.js(STATE))
    d.js("document.getElementById('rClose').click();return 1");time.sleep(1.2);s=d.js(STATE);say('arrow: story closed',not s['story'],'card',s['card']);shot('8-card-again')
    d.click('#modal [data-read]');until(d,"return !!document.querySelector('#reader.on #rText p')");time.sleep(2.2);s=d.js(STATE);say('reopened: remembers Visualize',s['visual'],'y',s['y'],s['err'])
    d.js("document.getElementById('rStage').scrollTop=2600;return 1");time.sleep(1.4);y=d.js(STATE)['y'];d.reload();d.js(WATCH);until(d,"return !!document.querySelector('#reader.on #rText p')&&!document.getElementById('splash')",25);time.sleep(1.5);s=d.js(STATE);say('after refresh: same story',s['story']==K,'place',y,s['y'],'visual',s['visual']);shot('9-refreshed')
    d.back();time.sleep(1.4);
    try:s=d.js(STATE);say('Back: story closed',not s['story'],'still on the site',d.js('return location.href'))
    except Exception as e:say('Back left the page',repr(e)[:120])
    d.goto(base+'?story='+N);d.js(WATCH);until(d,"return !!document.querySelector('#reader.on #rText p')&&!document.getElementById('splash')",25);time.sleep(2.4);s=d.js(STATE);say('link to the other story',s);shot('10-link')
    d.js("pickMode('reading');return 1");time.sleep(.8);d.js(RUN,1.6);until(d,"return !!window.__run",60);say('scrolling, words only',d.js("return window.__run"));say('errors',d.js("return window.__err"))
