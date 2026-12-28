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
def walk(d,base,say,shots=True):                       # the old reader with Reading / Visualize: only by hand since Dec 28 (?old=1), WHAT=old
    shot=d.shot if shots else (lambda n:None)
    d.goto(base+'?old=1');d.js(WATCH);say('library ready after',until(d,"return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')"),'s');time.sleep(1.2);say('env',d.js("return [innerWidth,innerHeight,devicePixelRatio,navigator.userAgent.slice(-70),document.documentElement.className]"))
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
    d.goto(base+'?old=1&story='+N);d.js(WATCH);until(d,"return !!document.querySelector('#reader.on #rText p')&&!document.getElementById('splash')",25);time.sleep(2.4);s=d.js(STATE);say('link to the other story: on Reading',not s['visual'],s);d.js("pickMode('visual');return 1");until(d,"return !!document.querySelector('.im-front .im-pic.on img')");time.sleep(5);say('film',d.js(FILM));shot('10-link')
    d.js("pickMode('reading');return 1");time.sleep(.8);d.js(RUN,1.6);until(d,"return !!window.__run",60);say('scrolling, words only',d.js("return window.__run"));say('errors so far',d.js("return window.__err"))
    d.goto(base+'?old=1&story=laqta-nadira');d.js(WATCH);until(d,"return !!document.querySelector('#reader.on #rText p')&&!document.getElementById('splash')",25);time.sleep(2.4);d.js("pickMode('visual');return 1");until(d,"return !!document.querySelector('.im-front .im-pic.on img')");time.sleep(3)
    for i,(q,f) in enumerate((('وقفتُ على الرصيف',.55),('ثم رأيتُ صبيًّا',.6),('فأنزلتُ الكاميرا',.5),('احتضنه الرجل',.52),('طفلةٌ تبكي',.52),('لكن الفرصة',.6))):
        d.js(AT,q,f);until(d,"return window.__at===1",15);time.sleep(4);say('«وهْج..» at «%s»'%q,d.js(FILM));shot('12-%d'%(i+1))
    say('errors',d.js("return window.__err"))
# the new reader (reader.js + pages.js): sideways pages, as every visitor sees them
PAGE="""var i=plumeReader.pages.info,s=st(R.id),g=document.querySelector('.pgs');return {cur:i.cur,kind:i.kind,slides:i.slides,took:Math.round(i.took),at:i.at||null,saved:s.at||null,pct:s.progress,shelf:s.shelf,size:[innerWidth,innerHeight],plain:g.classList.contains('plain'),timeline:CSS.supports('animation-timeline','view()'),ui:g.dataset.ui}"""
# is every page the same: first line, last line, edges; and what the letters are
SAME="""var S=plumeReader.pages.slides(),E=[].slice.call(document.querySelectorAll('.pgl')).reverse(),r=document.createRange(),T=[],B=[],X=[],L=[];E.forEach(function(e){e.classList.add('nr')});S.forEach(function(s,k){if(s.k!=='page')return;var o=E[k].getBoundingClientRect().left,q=[];E[k].querySelectorAll('.pgx p').forEach(function(p){r.selectNodeContents(p);q=q.concat([].slice.call(r.getClientRects()))});T.push(q[0].top);B.push(q[q.length-1].bottom);X.push(Math.max.apply(0,q.map(function(z){return z.right-o})));L.push(Math.round(Math.min.apply(0,q.map(function(z){return z.left-o}))))});
 var m=Math.max.apply(0,B),d=function(a){return Math.round((Math.max.apply(0,a)-Math.min.apply(0,a))*10)/10},p=document.querySelector('.pgx'),c=getComputedStyle(p),w=document.querySelector('.pgx b');return {'first lines differ by':d(T),'last lines end earlier by':B.map(function(x){return Math.round((m-x)*10)/10}),'right edges differ by':d(X),left:L.filter(function(x,i){return L.indexOf(x)===i}),letters:c.fontSize+' '+c.fontFamily.slice(0,22),'first word':w&&getComputedStyle(w).fontSize,fonts:Array.from(document.fonts).filter(function(f){return f.status==='loaded'&&/Scheher/.test(f.family)}).length}"""
# where a page has another number of lines than was reckoned: which paragraph, how many lines, how wide; and whether making the pages again mends it
DIAG="""var S=plumeReader.pages.slides(),E=[].slice.call(document.querySelectorAll('.pgl')).reverse(),r=document.createRange(),out=[];E.forEach(function(e){e.classList.add('nr')});S.forEach(function(s,k){if(s.k!=='page')return;var ps=E[k].querySelectorAll('.pgx p');s.p.parts.forEach(function(x,j){var i=x.b.s.findIndex(function(z){return z.from===x.from}),e=x.b.s.findIndex(function(z){return z.end===x.end}),want=x.b.L[i][e];r.selectNodeContents(ps[j]);var T=[],W=[];[].slice.call(r.getClientRects()).forEach(function(q){var t=Math.round(q.top/9);if(!T.length||Math.abs(T[T.length-1]-t)>1){T.push(t);W.push(Math.round(q.width*10)/10)}else W[W.length-1]=Math.round((W[W.length-1]+q.width)*10)/10});
 if(T.length!==want)out.push({page:s.n,want:want,got:T.length,widths:W,words:ps[j].textContent.slice(0,16),cut:x.from+'-'+x.end+'/'+x.b.t.length})})});var m=document.querySelector('.pgm');return {'other number of lines':out,column:[getComputedStyle(document.querySelector('.pgx')).width,getComputedStyle(m).width],W:[innerWidth,document.querySelector('.pgs').clientWidth],dpr:devicePixelRatio,fonts:Array.from(document.fonts).filter(function(f){return /Scheher|Amiri/.test(f.family)}).map(function(f){return f.family.replace(/"/g,'').slice(0,6)+f.weight+f.status[0]}).join(' '),events:window.__fe||null}"""
FE="window.__fe=[];['loading','loadingdone','loadingerror'].forEach(function(n){document.fonts.addEventListener(n,function(){__fe.push(n+' '+Math.round(performance.now()))})});return 1"
FRAMES="window.__fr=[];var l=0,n=0;requestAnimationFrame(function f(t){if(l)__fr.push(Math.round(t-l));l=t;if(n++<110)requestAnimationFrame(f)});return 1"
def newreader(d,base,say,finger=None):                 # finger(d): one swipe to the right, by the device itself
    ready="return !!(window.plumeReader&&plumeReader.pages&&document.querySelector('#reader.nr.on .pgs .pgl.on')&&!document.getElementById('splash'))"
    d.goto(base);d.js(WATCH);d.js(FE);say('library ready after',until(d,"return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')",40),'s');d.js("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}var w=document.getElementById('welcome');if(w)w.classList.remove('on');return 1");time.sleep(3.5)
    tap(d,'.ban[data-id="%s"]'%K,CARD%K,say);time.sleep(1.2);tap(d,'#modal [data-read]',"return !!document.querySelector('#reader.on')",say);say('pages open after',until(d,ready,40),'s');time.sleep(4.2);say('opening',d.js(PAGE));d.shot('21-opening');say('every page the same',d.js(SAME));say('lines',d.js(DIAG));d.js('plumeReader.pages.again();return 1');time.sleep(.8);say('made again: the same',d.js(SAME)['last lines end earlier by'],d.js(DIAG)['other number of lines'])
    tap(d,'.pgl.on [data-go]',"return plumeReader.pages.info.cur===1",say);time.sleep(2);say('first page',d.js(PAGE));d.shot('22-page')
    for k in range(2):
        if finger and d.tag.startswith('android'):d.js(FRAMES);finger(d)
        else:d.js("plumeReader.pages.next();return 1")
        time.sleep(2);f=sorted(d.js("return window.__fr||[]"));w=d.js(PAGE);say('a swipe' if finger else 'next',w['cur'],w['kind'],w['at'],'frames ms: half',f[len(f)//2] if f else None,'95%',f[int(len(f)*.95)] if f else None,'longest',f[-1] if f else None)
    d.shot('23-page');d.js("document.querySelector('.pgs').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:innerWidth/2,clientY:innerHeight/2}));return 1");time.sleep(.9);w=d.js(PAGE);say('controls',w['ui']);d.shot('24-controls')
    d.reload();say('open again after',until(d,ready,40),'s');time.sleep(3);z=d.js(PAGE);say('after a refresh: same page',z['at']==w['at'],z['cur'])
    d.js("plumeReader.pages.go(plumeReader.pages.info.slides-1);return 1");time.sleep(3.6);say('the end',d.js(PAGE));d.shot('25-end');tap(d,'.pgl.on [data-close]',"return !document.querySelector('.pgs')",say);time.sleep(1.4);say('closed',d.js("return [document.getElementById('reader').className,document.querySelectorAll('.pgs').length]"));d.shot('26-library')
    d.goto(base+'?story='+N);until(d,ready,40);time.sleep(3.5);say('the other story',d.js(PAGE)['slides'],d.js(SAME));say('lines',d.js(DIAG));d.js('plumeReader.pages.again();return 1');time.sleep(.8);say('made again: the same',d.js(SAME)['last lines end earlier by'],d.js(DIAG)['other number of lines']);d.js("plumeReader.pages.go(3);return 1");time.sleep(2);d.shot('27-other');say('errors',d.js("return window.__err||[]"))
    # the options: two letters in the corner; three grounds
    tap(d,'.pgs>.aa',"return document.getElementById('reader').dataset.sheet==='aa'",say);time.sleep(.9)
    for q,n in(('[data-v=paper]','28-white'),('[data-v=sepia]','29-beige'),('[data-v=dark]','30-black')):
        tap(d,'#nrs '+q,"return document.getElementById('reader').dataset.theme==='%s'"%q[8:-1],say);time.sleep(1);d.shot(n)
    say('options',d.js("return [plumeReader.pages.info.look,document.getElementById('reader').dataset.sheet]"),'errors',d.js("return window.__err||[]"))
    if finger and not d.tag.startswith('android'):
        a=d.js(PAGE)['cur'];d.js("document.querySelector('.pgs>.aa').click();return 1");time.sleep(.6)
        try:finger(d);time.sleep(2);say('a real finger: page',a,'to',d.js(PAGE)['cur'])
        except Exception as e:say('finger',repr(e)[:160])
# the first seconds of a story, frame by frame: the old reader against the new one, and the new one without this or that, all on the same machine
VAR=(('old reader','?old=1',''),('new','',''),('no zoom of the cover','','.pgv i{animation:none!important}'),('no zoom, no mask','','.pgv i{animation:none!important}.pgv{-webkit-mask-image:none!important;mask-image:none!important}'),('no glow','','.pgz{display:none!important}'),('only this page drawn','','.pgs[data-card="1"] .pgl:not(.on) .pgi{display:none!important}'),
 ('no dissolve','','.pgi{animation:none!important}'),('none of it','','.pgv i,.pgi{animation:none!important}.pgv{-webkit-mask-image:none!important;mask-image:none!important}.pgz{display:none!important}.pgs[data-card="1"] .pgl:not(.on) .pgi{display:none!important}'),('new again','',''))
def opening(d,base,say):
    for n,q,css in VAR:
        d.goto(base+q);until(d,"return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')",40);time.sleep(5);d.js("var c=document.createElement('style');c.textContent=arguments[0];document.head.appendChild(c);var e=document.querySelector('.ban[data-id=\"%s\"]');e.scrollIntoView({block:'center'});return 1"%K,css);time.sleep(1);d.js("document.querySelector('.ban[data-id=\"%s\"]').click();return 1"%K);time.sleep(2.5)
        d.js("""window.__f=[];window.__e=[];window.__t0=performance.now();var l=0,r=document.getElementById('reader'),was='';requestAnimationFrame(function f(t){if(l)__f.push([Math.round(t-__t0),Math.round(t-l)]);l=t;var c=r.className;if(c!==was){__e.push([Math.round(performance.now()-__t0),c.replace('reader ','')]);was=c}if(t-__t0<7000)requestAnimationFrame(f)});
 try{new PerformanceObserver(function(z){z.getEntries().forEach(function(x){__e.push(['task',Math.round(x.startTime-__t0),Math.round(x.duration)])})}).observe({entryTypes:['longtask']})}catch(e){}
 setTimeout(function(){document.querySelector('#modal [data-read]').click()},30);return 1""");time.sleep(8)
        F=d.js("return window.__f");R=[]
        for a,z in((0,1000),(1000,3000),(3000,7000)):
            v=sorted(x[1] for x in F if a<=x[0]<z);R.append([len(v),v[len(v)//2] if v else None,v[int(len(v)*.95)] if v else None,v[-1] if v else None])
        say('the opening |',n,'| frames, half, 95%, longest ms in 0-1, 1-3, 3-7 s',R,'|',d.js("return window.__e.filter(function(x){return x[0]!=='task'||x[2]>90})"))
