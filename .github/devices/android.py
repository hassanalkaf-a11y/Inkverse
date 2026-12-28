import sys,time,json,urllib.request
from tools import *
from scenario import walk,WATCH,LOADS,until
from camera import camera,LISTEN,pace,open_story
say(sh('adb shell dumpsys package com.android.chrome | grep -m1 versionName'),sh('adb shell wm size'),sh('adb shell wm density'));here=serve();sh('adb reverse tcp:8791 tcp:8791')
snap=lambda f:sh(f'adb exec-out screencap -p > {f}')
def attach(tag):
    sh('adb forward tcp:9222 localabstract:chrome_devtools_remote')
    for k in range(40):
        try:
            L=[t for t in json.loads(urllib.request.urlopen('http://127.0.0.1:9222/json/list',timeout=5).read()) if t.get('type')=='page']
            if L:return CDP(L[0]['webSocketDebuggerUrl'],tag,snap)
        except Exception as e:time.sleep(1.5)
    say('Chrome does not answer')
for t in targets(sys.argv[1] if len(sys.argv)>1 else 'auto'):
    if t=='live':published()
    base=here if t=='new' else LIVE;say('=====','android',t)
    # a brand-new visitor whose Google app opens the site in Chrome: nothing saved, the referrer says Google
    sh('adb shell am force-stop com.android.chrome');sh('adb shell pm clear com.android.chrome');sh('adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS');sh('adb shell am set-debug-app --persistent com.android.chrome');sh(f'adb shell "am start -a android.intent.action.VIEW -d \'{base}\' --es android.intent.extra.REFERRER_NAME \'https://www.google.com/\' com.android.chrome"')
    time.sleep(16);snap(f'out/a.png');out(f'android-{t}-0-from-google','out/a.png',420);d=attach('android-'+t)
    if not d:continue
    try:
        say('entering from Google',d.js("var n=performance.getEntriesByType('navigation')[0];return {from:document.referrer,kind:n&&n.type,paint:performance.getEntriesByType('paint').map(function(p){return [p.name,Math.round(p.startTime)]}),loaded:n&&Math.round(n.loadEventEnd)}"));walk(d,base,say)
        try:
            camera(d,base,say,pictures=(.1,.35,.6,.9))
            open_story(d,base,'maataf-mulattakh');d.js("document.getElementById('rStage').scrollTop=300;return 1");time.sleep(1.2)      # and now a real finger on the glass
            for n,ms,a,z in(('slow drag',1600,1900,1300),('normal swipe',260,1900,1250),('normal swipe',260,1900,1250),('hard flick',80,2000,800),('hard flick back',80,900,2000),('drag to and fro',900,1500,1900)):
                d.js(LISTEN,3600);time.sleep(.25);sh(f'adb shell input swipe 540 {a} 540 {z} {ms}');until(d,'return !!window.__rec',15);o=d.js('return window.__rec');i=max([k for k in range(1,len(o)) if abs(o[k][1]-o[k-1][1])>.6] or [0]);e=o[-1];ok=next((f[0] for f in o if f[2]==e[2] and f[3]==e[3] and f[4]>.9 and f[0]>=o[i][0]-900),None)
                say('real finger,',n,pace(o),'moved',round(e[1]-o[0][1]),'px, from',o[0][2:4],'to',e[2:5],'| right picture',None if ok is None else round((ok-o[i][0])/1000,2),'s after the page came to rest')
        except Exception as e:say('camera stopped at',repr(e)[:400])
        # the same first visit again with a counter in the page: nothing saved, a link from Google, forty seconds of waiting
        for k in range(2):
            d.goto('about:blank');d.c('Network.enable');d.c('Storage.clearDataForOrigin',origin=base.rstrip('/'),storageTypes='all');d.c('Network.clearBrowserCache')
            if not k:d.c('Page.addScriptToEvaluateOnNewDocument',source=LOADS)
            d.c('Page.navigate',url=base,referrer='https://www.google.com/',transitionType='link');time.sleep(40);say('first visit, loads',d.js("return JSON.parse(sessionStorage.__loads||'[]')"),d.js("return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')"));d.js("sessionStorage.clear();return 1")
        say('memory MB',d.js("return performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null"),sh("adb shell dumpsys meminfo com.android.chrome | grep -m1 'TOTAL'")[:120])
    except Exception as e:say('stopped at',repr(e)[:400])
