# the reading camera (camera.js) under a finger, the same on every browser. d = a browser: js(code), shot(name), goto(url); say = print
import math,time
from scenario import until,WATCH
# a finger made of small steps, one in every frame: moves = [[to, ms, runs out?]] (to = null: stands still). Every frame is written down
GO="""var moves=arguments[0];window.__rec=null;var s=document.getElementById('rStage'),f=document.querySelector('.im-front'),o=[],t0=0,i=0,a=s.scrollTop,t1=0;
function top(){var L=[].slice.call(f.querySelectorAll('.im-pic.on')).filter(function(x){return +getComputedStyle(x).opacity>.02});if(!L.length)return null;var m=new DOMMatrix(getComputedStyle(L[L.length-1].querySelector('.im-cam')).transform);return [+m.m41.toFixed(2),+m.m42.toFixed(2),+m.a.toFixed(5)]}
function g(now){if(!t0)t0=t1=now;if(i<moves.length){var q=moves[i],k=Math.min(1,(now-t1)/q[1]);if(q[0]!=null)s.scrollTop=a+(q[0]-a)*(q[2]?1-Math.pow(1-k,3.2):k);if(k>=1){i++;a=s.scrollTop;t1=now}}
 var n=SC.on.film();o.push([+(now-t0).toFixed(1),+s.scrollTop.toFixed(1),n.pic,n.k,+(+n.light||0).toFixed(3),top(),n.phase]);if(i<moves.length)requestAnimationFrame(g);else window.__rec=o}requestAnimationFrame(g);return 1"""
LISTEN="""window.__rec=null;var ms=arguments[0],s=document.getElementById('rStage'),o=[],t0=0;function g(now){if(!t0)t0=now;var n=SC.on.film();o.push([+(now-t0).toFixed(1),+s.scrollTop.toFixed(1),n.pic,n.k,+(+n.light||0).toFixed(3),null,n.phase]);now-t0<ms?requestAnimationFrame(g):window.__rec=o}requestAnimationFrame(g);return 1"""
def shift(a,b,W=390,CY=139,RX=158,RY=97):
    if not a or not b:return 0
    return max(math.hypot(b[0]+b[2]*(px-a[0])/a[2]-px,b[1]+b[2]*(py-a[1])/a[2]-py) for px,py in((W/2-RX,CY),(W/2+RX,CY),(W/2,CY-RY),(W/2,CY+RY)))
def go(d,m):d.js(GO,m);until(d,'return !!window.__rec',sum(x[1] for x in m)/1000+40);return d.js('return window.__rec')
def pace(o):
    f=sorted(b[0]-a[0] for a,b in zip(o,o[1:]));return {'frames':len(f),'median ms':round(f[len(f)//2],1),'slowest 5% ms':round(f[int(len(f)*.95)],1),'over 50 ms':sum(x>50 for x in f)}
def open_story(d,base,k,on=None):      # on: None = as everybody gets it, False = the timed camera
    d.goto(base);d.js(WATCH);until(d,"return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')",30);d.js("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1')}catch(e){}var w=document.getElementById('welcome');if(w)w.classList.remove('on');SC.cam=arguments[0];return 1",on)
    d.js("openBook(arguments[0]);return 1",k);time.sleep(1.2);d.js("document.querySelector('#modal [data-read]').click();return 1");until(d,"return !!document.querySelector('#reader.on #rText p')");time.sleep(2);d.js("pickMode('visual');return 1");r=until(d,"return !!document.querySelector('.im-front .im-pic.on img')");time.sleep(1.6);return r
def camera(d,base,say,stories=('laqta-nadira','maataf-mulattakh','daeni-ashrah'),pictures=()):
    for k in stories:
        say('=== reading camera:',k,'first picture after',open_story(d,base,k),'s, camera',d.js("return !!(SC.on&&SC.on.led&&SC.on.led())"));mx=d.js("var s=document.getElementById('rStage');return s.scrollHeight-s.clientHeight")
        if not d.js("return !!(SC.on&&SC.on.led&&SC.on.led())"):continue
        dk=lambda f:f[2]=='people' and f[3]==5
        o=go(d,[[mx*.30,mx*.30/.11,0]]);say('slow finger (110 px a second)',pace(o),'least light',min([f[4] for f in o if f[0]>400 and not dk(f)]))
        d.js("document.getElementById('rStage').scrollTop=0;return 1");time.sleep(1);m=[];y=0
        for _ in range(9):y+=172;m+=[[y,700,1],[None,900,0]]
        o=go(d,m);say('normal reading, nine flicks',pace(o),'black altogether',round(sum(b[0]-a[0] for a,b in zip(o,o[1:]) if b[4]<.08 and b[0]>400 and not dk(b))/1000,2),'s')
        d.js("document.getElementById('rStage').scrollTop=0;return 1");time.sleep(1);o=go(d,[[mx*.8,1300,1],[None,1500,0]]);e=o[-1];stop=max([o[i][0] for i in range(1,len(o)) if abs(o[i][1]-o[i-1][1])>2] or [0]);ok=next((f[0] for f in o if f[2]==e[2] and f[3]==e[3] and f[4]>.9),None);say('fast flick over 80 %',pace(o),'right picture',None if ok is None else round((ok-stop)/1000,2),'s after the text came to rest')
        S=[]
        for f in(.06,.21,.37,.52,.68,.83):
            d.js("document.getElementById('rStage').scrollTop=arguments[0];return 1",mx*f);time.sleep(1);o=go(d,[[mx*f+150,430,0],[None,900,0]]);i=max([n for n in range(1,len(o)) if abs(o[n][1]-o[n-1][1])>.05] or [0]);S.append(round(max([b[0]-o[i][0] for a,b in zip(o[i:],o[i+1:]) if a[2]==b[2] and shift(a[5],b[5])>.25] or [0])/1000,2))
        say('sudden stops: the camera stands after',S,'s');A={}
        for w in(1,-1):
            for n in range(14)[::w]:
                d.js("document.getElementById('rStage').scrollTop=arguments[0];return 1",mx*(.12+n*.055));time.sleep(.62);f=go(d,[[None,40,0]])[-1]
                if w>0:A[n]=f
                else:A[n]=0 if A[n][2]==f[2] and shift(A[n][5],f[5])<.6 and abs(A[n][4]-f[4])<.02 else [A[n],f]
        say('the same places from above and from below: different frames',[v for v in A.values() if v]);
        for n,f in enumerate(pictures):d.js("document.getElementById('rStage').scrollTop=arguments[0];return 1",mx*f);time.sleep(.8);d.shot(f'cam-{k[:2]}-{n:02d}')
        say('errors',d.js('return window.__err'))
