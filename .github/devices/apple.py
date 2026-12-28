import os,sys,time,json,subprocess
from tools import *
from scenario import walk,newreader
which,todo=sys.argv[1],targets(sys.argv[2] if len(sys.argv)>2 else 'auto');sh('mkdir -p out');sh("sudo sh -c 'echo \"127.0.0.1 cloud.umami.is\" >> /etc/hosts'")      # these visits are not readers: keep them out of the statistics
print(sh('sudo safaridriver --enable'));here=serve();drv=subprocess.Popen(['safaridriver','-p','4444'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(2);u=None
if which=='mac':caps={'browserName':'safari'}
else:
    L=json.loads(sh('xcrun simctl list devices available -j'))['devices'];P=[]
    for rt,ds in L.items():
        if 'iOS-' in rt:P+=[([int(x) for x in rt.split('iOS-')[-1].split('-')],d['name'],d['udid']) for d in ds]
    want=('iPhone 17','iPhone 17e','iPhone 16') if which=='iphone' else ('iPad Air 11','iPad (A16)','iPad');P.sort(key=lambda p:p[0],reverse=True);v,n,u=next(p for w in want for p in P if p[1]==w or p[1].startswith(w+'-') or p[1].startswith(w+' ') and which=='ipad');say('device',n,'iOS',v)
    t=time.time();sh(f'xcrun simctl boot {u}');sh(f'xcrun simctl bootstatus {u} -b',900);say('booted in',round(time.time()-t),'s');sh('open -a Simulator')
    for k in range(6):
        r=sh(f'xcrun simctl openurl {u} {here}icon-192.png',150);say('Safari opened' if not r else r[:160]);
        if not r:break
        time.sleep(20)
    time.sleep(35);caps={'browserName':'safari','platformName':'iOS','safari:useSimulator':True,'safari:deviceUDID':u}
d=None
for k in range(6):
    try:
        d=Driver(4444,caps,which);d.udid=u
        if d.s:break
    except Exception as e:say('no session yet',repr(e)[:260]);time.sleep(15);d=None
if d and d.s:
    say('session',d.info['capabilities'].get('browserVersion'),d.info['capabilities'].get('safari:deviceName'))
    if which=='mac':say(d.call('POST',d.s+'/window/rect',{'x':0,'y':0,'width':1440,'height':900}),sh('system_profiler SPDisplaysDataType | grep -i resolution'))
    for t in todo:
        if t=='live':published()
        d.tag=which+'-'+t;say('=====',which,t)
        def finger(d):                                 # one swipe to the right over the middle of the screen
            w,h=d.js('return [innerWidth,innerHeight]');P=lambda x,ms:{'type':'pointerMove','duration':ms,'x':round(w*x),'y':round(h*.5),'origin':'viewport'}
            d.call('POST',d.s+'/actions',{'actions':[{'type':'pointer','id':'f1','parameters':{'pointerType':'touch'},'actions':[P(.25,0),{'type':'pointerDown','button':0},P(.8,180),{'type':'pointerUp','button':0}]}]})
        try:newreader(d,here if t=='new' else LIVE,say,None if which=='mac' else finger)
        except Exception as e:say('the new reader stopped at',repr(e)[:400])
        if os.environ.get('WHAT')=='reader':continue
        try:walk(d,here if t=='new' else LIVE,say)
        except Exception as e:say('stopped at',repr(e)[:400])
        if which=='ipad':
            try:                                       # the iPad on its side
                d.call('POST',d.s+'/orientation',{'orientation':'LANDSCAPE'});time.sleep(3);d.shot('11-side')
            except Exception as e:say('turning',repr(e)[:160])
    d.quit()
else:
    # without a driver: at least what real Safari shows
    for t in todo:
        if t=='live':published()
        for q in('','?story=maataf-mulattakh'):
            sh(f'xcrun simctl openurl {u} "{(here if t=="new" else LIVE)+q}"',150);time.sleep(14);f=f'out/{which}-{t}-{len(q)}.png';sh(f'xcrun simctl io {u} screenshot {f}');out(f'{which}-{t}-{"story" if q else "library"}',f,420)
