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
AT="""var q=arguments[0],f=arguments[1],s=document.getElementById('rStage'),e=[].slice.call(document.querySelectorAll('#rText p')).find(function(p){return p.textContent.indexOf(q)>=0}),w=document.createTreeWalker(e,4),n;while((n=w.nextNode())&&n.data.indexOf(q)<0);var r=document.createRange();r.setStart(n,n.data.indexOf(q));r.setEnd(n,n.data.indexOf(q)+2);var to=r.getBoundingClientRect().top+s.scrollTop-s.clientHeight*f,a=s.scrollTop,t0=performance.now();window.__at=0;(function g(){var k=Math.min(1,(performance.now()-t0)/500);s.scrollTop=a+(to-a)*k;if(k<1)requestAnimationFrame(g);else window.__at=1})();return Math.round(to)"""
def until(d,code,t=20):
    a=time.time()
    while time.time()-a<t:
        try:
            if d.js(code):return round(time.time()-a,1)
        except Exception as e:pass
        time.sleep(.15)
    return None
def tap(d,css,done,say):
    d.js("var e=document.querySelector(arguments[0]);if(e)e.scrollIntoView({block:'center'});return 1",css);time.sleep(.7)
    for k in range(3):
        try:d.click(css)
        except Exception as e:say('tap',css,repr(e)[:120])
        if until(d,done,3) is not None:return say('tap',css,'worked at try',k+1) if k else None
    d.js("document.querySelector(arguments[0]).click();return 1",css);say('tap',css,'needed a click from the script',until(d,done,3))
# the film: which close-up is on, how much of the screen the picture's part takes, the oval's place, and whether the story starts below it
FILM="""if(!SC.on||!SC.on.film)return 'no film';var f=SC.on.film(),r=document.getElementById('reader'),h=r.clientHeight,b=document.querySelector('.im-front').getBoundingClientRect(),d=document.querySelector('.im-dark');return {film:r.classList.contains('film'),shot:f&&[f.pic,f.k,f.phase],picture:Math.round(1000*b.height/h)/10+'%',light:d?1-getComputedStyle(d).opacity:null}"""
CARD="return document.getElementById('scrim').classList.contains('on')&&document.getElementById('modal').dataset.id==='%s'"
# runs before the page's own scripts: counts the loads of a first visit and notes when a worker takes over or the page leaves
LOADS="""try{var q=JSON.parse(sessionStorage.__loads||'[]'),t0=Date.now(),me={at:new Date().toISOString().slice(14,23),kind:(performance.getEntriesByType('navigation')[0]||{}).type,ref:document.referrer,ctl:!!(navigator.serviceWorker&&navigator.serviceWorker.controller),notes:[]};q.push(me);var put=function(n){me.notes.push(Date.now()-t0+' '+n);sessionStorage.__loads=JSON.stringify(q)};put('start');if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('controllerchange',function(){put('worker took over')});addEventListener('pagehide',function(){put('left')});addEventListener('load',function(){put('loaded')})}catch(e){}"""
def walk(d,base,say,shots=True):
    shot=d.shot if shots else (lambda n:None)
    d.goto(base);d.js(WATCH);say('library ready after',until(d,"return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')"),'s');time.sleep(1.2);say('env',d.js("return [innerWidth,innerHeight,devicePixelRatio,navigator.userAgent.slice(-70),document.documentElement.className]"))
    d.js("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}var w=document.getElementById('welcome');if(w)w.classList.remove('on');return 1");shot('1-library')
    tap(d,'.ban[data-id="%s"]'%K,CARD%K,say);time.sleep(1.2);shot('2-card');tap(d,'#modal [data-read]',"return !!document.querySelector('#reader.on')",say);say('story open after',until(d,"return !!document.querySelector('#reader.on #rText p')"),'s');time.sleep(1.8);s=d.js(STATE);say('reading',s);shot('3-reading')
    tap(d,'#rMode [data-m=visual]',"return SC.vis",say);say('first picture after',until(d,"return !!document.querySelector('.im-front .im-pic.on img')"),'s');time.sleep(1.9);s=d.js(STATE);say('visual',s);say('film',d.js(FILM));shot('4-visual')
    for i,(q,f) in enumerate((('ونظر إلى أول',.5),('معطفك غارق',.6),('لا وشوم عصابات',.6),('آثار مقاومة',.6),('وبدأت ترتسم',.62))):
        d.js(AT,q,f);until(d,"return window.__at===1",15);time.sleep(3.6);say('at «%s»'%q,d.js(FILM));shot('5-%d'%(i+1))
    YM="var s=document.getElementById('rStage');return [Math.round(s.scrollTop*10)/10,s.scrollHeight-s.clientHeight]"
    for q,f in (('وبدأت ترتسم',.62),('أي نظريات',.6),('هل أنت متوتر',.66)):
        d.js(AT,q,f);until(d,"return window.__at===1",15);time.sleep(1.4);e1=[d.js(EYE),d.js(YM)];d.js("pickMode('reading');return 1");time.sleep(.7);e2=[d.js(EYE),d.js(YM)]
        if q[0]=='و':shot('6-same-place-reading')
        d.js("pickMode('visual');return 1");e=[d.js(YM)];time.sleep(.15);e+=[d.js(YM)];time.sleep(1.1);e3=[d.js(EYE),d.js(YM)];say('same words when switching',e1,e2,e3,'at once',e)
    d.js(RUN,1.6);until(d,"return !!window.__run",60);say('scrolling, pictures',d.js("return window.__run"));time.sleep(1.5);shot('7-end');say('end',d.js(STATE))
    d.js("document.getElementById('rClose').click();return 1");time.sleep(1.2);s=d.js(STATE);say('arrow: story closed',not s['story'],'card',s['card']);shot('8-card-again')
    tap(d,'#modal [data-read]',"return !!document.querySelector('#reader.on')",say);until(d,"return !!document.querySelector('#reader.on #rText p')");time.sleep(2.2);s=d.js(STATE);say('reopened: on Reading, at the first line',not s['visual'] and s['y']<3,'y',s['y'],s['err'])
    d.js("pickMode('visual');return 1");until(d,"return !!document.querySelector('.im-front .im-pic.on img')");time.sleep(1.2);d.js("var s=document.getElementById('rStage');s.scrollTop=(s.scrollHeight-s.clientHeight)*.6;return 1");time.sleep(1.4);y=d.js(STATE)['y'];d.reload();d.js(WATCH);until(d,"return !!document.querySelector('#reader.on #rText p')&&!document.getElementById('splash')",25);time.sleep(1.5);s=d.js(STATE);say('after refresh: same story',s['story']==K,'place',y,s['y'],'visual',s['visual']);shot('9-refreshed')
    d.back();time.sleep(1.4);
    try:s=d.js(STATE);say('Back: story closed',not s['story'],'still on the site',d.js('return location.href'))
    except Exception as e:say('Back left the page',repr(e)[:120])
    d.goto(base+'?story='+N);d.js(WATCH);until(d,"return !!document.querySelector('#reader.on #rText p')&&!document.getElementById('splash')",25);time.sleep(2.4);s=d.js(STATE);say('link to the other story: on Reading',not s['visual'],s);d.js("pickMode('visual');return 1");until(d,"return !!document.querySelector('.im-front .im-pic.on img')");time.sleep(5);say('film',d.js(FILM));shot('10-link')
    d.js("pickMode('reading');return 1");time.sleep(.8);d.js(RUN,1.6);until(d,"return !!window.__run",60);say('scrolling, words only',d.js("return window.__run"));say('errors so far',d.js("return window.__err"))
    d.goto(base+'?story=laqta-nadira');d.js(WATCH);until(d,"return !!document.querySelector('#reader.on #rText p')&&!document.getElementById('splash')",25);time.sleep(2.4);d.js("pickMode('visual');return 1");until(d,"return !!document.querySelector('.im-front .im-pic.on img')");time.sleep(3)
    for i,(q,f) in enumerate((('وقفتُ على الرصيف',.55),('ثم رأيتُ صبيًّا',.6),('فأنزلتُ الكاميرا',.5),('احتضنه الرجل',.52),('طفلةٌ تبكي',.52),('لكن الفرصة',.6))):
        d.js(AT,q,f);until(d,"return window.__at===1",15);time.sleep(4);say('«وهْج..» at «%s»'%q,d.js(FILM));shot('12-%d'%(i+1))
    say('errors',d.js("return window.__err"))
# the new reader (reader.js): the owner's preview on an iPhone, no account
PLACE="""var S=document.getElementById('rStage'),m=plumeReader.mark(),k=document.querySelector('.stbody').children[m[0]],q=document.getElementById('reader').dataset,s=st(R.id);return {at:m,words:k.textContent.slice(m[1],m[1]+22),y:Math.round(S.scrollTop),ui:q.ui,sheet:q.sheet,pct:s.progress,saved:s.at||null,shelf:s.shelf}"""
def newreader(d,base,say):
    ready="return !!(window.plumeReader&&window.plumeReader.mark&&document.querySelector('#reader.nr.on .stbody p')&&!document.getElementById('splash'))"
    d.goto(base+'?ns=1&story='+K);d.js(WATCH);say('new reader open',until(d,ready,30));time.sleep(3.5)
    say('page',d.js("""var b=document.querySelector('.stbody'),S=document.getElementById('rStage'),g=document.createRange(),p=[].slice.call(b.querySelectorAll('p')).find(function(x){return x.textContent[0]==='«'}),t=document.createTreeWalker(p,4).nextNode();g.setStart(t,0);g.setEnd(t,1);return {size:[innerWidth,innerHeight],sideways:S.scrollWidth-S.clientWidth,quote:Math.round(g.getClientRects()[0].right-p.getBoundingClientRect().right),pretty:CSS.supports('text-wrap','pretty'),font:document.fonts.check('21px "Scheherazade New"','قصة'),theme:document.querySelector('meta[name=theme-color]').content,errors:window.__err}"""));d.shot('20-open')
    d.js(RUN,1.6);until(d,"return !!window.__run",60);say('new reader, scrolling',d.js("return window.__run"));time.sleep(1);say('the end',d.js(PLACE));d.shot('21-end')
    d.js("document.getElementById('rStage').scrollTop=900;return 1");time.sleep(1.2);a=d.js(PLACE);say('read',a);d.shot('22-read');d.click('#rText .stbody p:nth-of-type(6)');time.sleep(.9);say('tap',d.js(PLACE));d.shot('23-tap');d.click('#nra');time.sleep(.9);d.shot('24-aa')
    for q in('[data-z="1"]','[data-z="1"]','[data-k=face] [data-v="1"]','[data-k=face] [data-v="0"]','.nmore','[data-k=line] [data-v="2"]','[data-k=theme] [data-v=dark]'):
        d.click('#nrs '+q);time.sleep(.7);w=d.js(PLACE);say('  ',q,w['at'],w['words'])
    d.shot('25-dark');d.js("document.getElementById('rStage').scrollTop=1500;return 1");time.sleep(1.3);w=d.js(PLACE);say('reads on',w);d.reload();say('open again',until(d,ready,30));time.sleep(3);z=d.js(PLACE);say('after a refresh',z,'same line',w['at']==z['at']);d.shot('26-again');say('errors',d.js("return window.__err||[]"))
