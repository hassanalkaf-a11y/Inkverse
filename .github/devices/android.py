import os,sys,time,json,urllib.request
from tools import *
from scenario import walk,newreader,opening,WATCH,LOADS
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
    if os.environ.get('WHAT')=='opening':
        try:opening(d,base,say)
        except Exception as e:say('the opening stopped at',repr(e)[:400])
        continue
    try:                                               # the new reader first: a real finger on the phone's screen
        W,H=[int(x) for x in sh('adb shell wm size').split(':')[-1].strip().split('x')];newreader(d,base,say,lambda _:sh(f'adb shell input swipe {int(W*.25)} {int(H*.5)} {int(W*.8)} {int(H*.5)} 180'))
    except Exception as e:say('the new reader stopped at',repr(e)[:400])
    try:
        say('entering from Google',d.js("var n=performance.getEntriesByType('navigation')[0];return {from:document.referrer,kind:n&&n.type,paint:performance.getEntriesByType('paint').map(function(p){return [p.name,Math.round(p.startTime)]}),loaded:n&&Math.round(n.loadEventEnd)}"))
        if os.environ.get('WHAT')=='old':walk(d,base,say)
        # the same first visit again with a counter in the page: nothing saved, a link from Google, forty seconds of waiting
        for k in range(2):
            d.goto('about:blank');d.c('Network.enable');d.c('Storage.clearDataForOrigin',origin=base.rstrip('/'),storageTypes='all');d.c('Network.clearBrowserCache')
            if not k:d.c('Page.addScriptToEvaluateOnNewDocument',source=LOADS)
            d.c('Page.navigate',url=base,referrer='https://www.google.com/',transitionType='link');time.sleep(40);say('first visit, loads',d.js("return JSON.parse(sessionStorage.__loads||'[]')"),d.js("return !!document.querySelector('.ban[data-id]')&&!document.getElementById('splash')"));d.js("sessionStorage.clear();return 1")
        say('memory MB',d.js("return performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null"),sh("adb shell dumpsys meminfo com.android.chrome | grep -m1 'TOTAL'")[:120])
    except Exception as e:say('stopped at',repr(e)[:400])
