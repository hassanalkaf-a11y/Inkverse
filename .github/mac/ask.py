import subprocess,time,json
from tools import *
sh('mkdir -p out');sh("sudo sh -c 'echo \"127.0.0.1 cloud.umami.is\" >> /etc/hosts'");sh('sudo safaridriver --enable');
subprocess.Popen(['python3','-m','http.server','8791'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);subprocess.Popen(['safaridriver','-p','4444'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(2)
d=Driver(4444,{'browserName':'safari'},'mac');d.udid=None;d.call('POST',d.s+'/window/rect',{'x':0,'y':0,'width':1440,'height':900})
d.goto('http://localhost:8791/?story=maataf-mulattakh');time.sleep(6)
Q="""window.q=function(){var S=document.getElementById('rStage'),rd=document.getElementById('reader'),P=document.querySelectorAll('#rText p'),h=document.querySelector('.sthead'),g=getComputedStyle(rd),o=rd.getBoundingClientRect().top-S.scrollTop;return {top:S.scrollTop,sh:S.scrollHeight,ch:S.clientHeight,head:Math.round(h.getBoundingClientRect().height),pad:getComputedStyle(h).paddingTop,h1:Math.round(h.querySelector('h1').getBoundingClientRect().height),p0:Math.round(P[0].getBoundingClientRect().top-o),p20:Math.round(P[20].getBoundingClientRect().top-o),H:rd.style.getPropertyValue('--H'),rise:rd.style.getPropertyValue('--rise'),cls:rd.className,line:getComputedStyle(P[0]).lineHeight,font:getComputedStyle(P[0]).fontSize,rpad:getComputedStyle(document.getElementById('rText')).padding,spad:getComputedStyle(S).padding,meta:Math.round(document.querySelector('.stmeta').getBoundingClientRect().height),anims:document.getAnimations().map(a=>(a.animationName||a.transitionProperty)+'@'+(a.effect.target.id||a.effect.target.className)).slice(0,8),ch2:document.getElementById('reader').clientHeight,cover:getComputedStyle(document.querySelector('.stcover')).display+document.querySelector('.stcover').getBoundingClientRect().height,anchor:getComputedStyle(S).overflowAnchor}};return CSS.supports('overflow-anchor','none')"""
say('knows overflow-anchor',d.js(Q));say('reading',d.js("return q()"))
for y in(0,1600):
    d.js("document.getElementById('rStage').scrollTop=arguments[0];return 1",y);time.sleep(.6);say('--- from',y);say('before',d.js("return q()"))
    say('in the same moment',d.js("pickMode('visual');return q()"))
    for w in(.05,.3,.6):time.sleep(w);say('later',d.js("return q()"))
    say('back in the same moment',d.js("pickMode('reading');return q()"));time.sleep(.6);say('later',d.js("return q()"))
    say('again visual, step by step',d.js("""var o=[],rd=document.getElementById('reader');rd.classList.add('scenes');o.push(q());rd.classList.remove('scenes');o.push(q());return o"""))
say('errors',d.js("return window.__err||[]"));d.quit()
