import json,subprocess,time,urllib.request,base64,sys
def sh(c,t=600): 
    r=subprocess.run(c,shell=True,capture_output=True,text=True,timeout=t); return (r.stdout+r.stderr).strip()
def call(port,method,path,body=None,t=240):
    q=urllib.request.Request(f'http://127.0.0.1:{port}{path}',data=json.dumps(body or {}).encode() if method=='POST' else None,method=method,headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(q,timeout=t) as r:return json.loads(r.read())['value']
    except urllib.error.HTTPError as e:return {'error':e.read().decode()[:600]}
    except Exception as e:return {'error':repr(e)}
drv=subprocess.Popen(['safaridriver','-p','4444','--diagnose']);time.sleep(3)
def session(caps,name):
    t=time.time();s=call(4444,'POST','/session',{'capabilities':{'alwaysMatch':caps}});print(name,round(time.time()-t),'s',json.dumps(s)[:700],flush=True)
    if 'sessionId' not in s:return
    p='/session/'+s['sessionId'];print(call(4444,'POST',p+'/url',{'url':'https://plumestories.pages.dev/?story=maataf-mulattakh'}));time.sleep(9)
    print(json.dumps(call(4444,'POST',p+'/execute/sync',{'script':"return {ua:navigator.userAgent,size:[innerWidth,innerHeight,devicePixelRatio],reader:document.getElementById('reader').className,sw:!!navigator.serviceWorker,mode:document.getElementById('rMode').hidden,title:document.title}",'args':[]})),flush=True)
    im=call(4444,'GET',p+'/screenshot');
    if isinstance(im,str):open(f'out/{name}.png','wb').write(base64.b64decode(im))
    call(4444,'DELETE',p)
session({'browserName':'safari'},'mac')
L=json.loads(sh('xcrun simctl list devices available -j'))['devices'];pick={}
for rt in sorted(L,key=lambda r:[int(x) for x in r.split('iOS-')[-1].split('-')] if 'iOS-' in r else [0],reverse=True):
    for d in L[rt]:
        for k in('iPhone','iPad'):
            if k not in pick and d['name'].startswith(k) and 'iOS' in rt:pick[k]=(d['udid'],d['name'],rt.split('iOS-')[-1].replace('-','.'))
print(pick,flush=True)
for k,(u,n,v) in pick.items():
    t=time.time();print(sh(f'xcrun simctl boot {u}'),sh(f'xcrun simctl bootstatus {u} -b')[-200:],round(time.time()-t),'s',flush=True)
    session({'browserName':'safari','platformName':'iOS','safari:useSimulator':True,'safari:deviceUDID':u},k)
    print(sh(f'xcrun simctl openurl {u} "https://plumestories.pages.dev/?story=maataf-mulattakh"'));time.sleep(12);print(sh(f'xcrun simctl io {u} screenshot out/{k}-open.png'))
drv.kill();print(sh('tail -40 ~/Library/Logs/com.apple.WebDriver/*.txt 2>/dev/null | cut -c1-300 | tail -60'))
