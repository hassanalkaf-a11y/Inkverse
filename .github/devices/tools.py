import subprocess,base64,json,time,urllib.request,os,sys
for f in(sys.stdout,sys.stderr):os.set_blocking(f.fileno(),True)      # a browser on the same pipe can leave it non-blocking, and a long picture then breaks the run
def sh(c,t=600):
    try:r=subprocess.run(c,shell=True,capture_output=True,text=True,timeout=t);return (r.stdout+r.stderr).strip()
    except subprocess.TimeoutExpired:return 'timeout: '+c[:80]
def say(*a):os.set_blocking(1,True);print('>>',*[json.dumps(x,ensure_ascii=False) if not isinstance(x,str) else x for x in a],flush=True)
# pictures travel inside the log (small ones), between two marks
def out(name,png,w=520):
    j=png.rsplit('.',1)[0]+'.jpg'
    if os.uname().sysname=='Darwin':sh(f'sips -s format jpeg -s formatOptions 62 --resampleWidth {w} "{png}" --out "{j}"')
    else:
        from PIL import Image
        i=Image.open(png).convert('RGB');i.resize((w,round(i.height*w/i.width)),Image.LANCZOS).save(j,quality=62)
    b=base64.b64encode(open(j,'rb').read()).decode();n=3000;os.set_blocking(1,True);print(f'@@IMG {name} {len(b)}')
    for k in range(0,len(b),n):print('@@'+b[k:k+n])
    print('@@END',flush=True)
class Driver:                                          # WebDriver (Safari)
    def __init__(s,port,caps,tag):
        s.p=port;s.tag=tag;v=s.call('POST','/session',{'capabilities':{'alwaysMatch':caps}},150);s.s='/session/'+v['sessionId'] if 'sessionId' in v else None;s.info=v
    def call(s,m,path,body=None,t=120):
        q=urllib.request.Request(f'http://127.0.0.1:{s.p}{path}',data=json.dumps(body or {}).encode() if m=='POST' else None,method=m,headers={'Content-Type':'application/json'})
        try:
            with urllib.request.urlopen(q,timeout=t) as r:return json.loads(r.read())['value']
        except urllib.error.HTTPError as e:raise RuntimeError(e.read().decode()[:500])
    def js(s,c,*a):return s.call('POST',s.s+'/execute/sync',{'script':c,'args':list(a)})
    def goto(s,u):s.call('POST',s.s+'/url',{'url':u})
    def click(s,css):
        e=s.call('POST',s.s+'/element',{'using':'css selector','value':css});s.call('POST',s.s+'/element/'+list(e.values())[0]+'/click')
    def back(s):s.call('POST',s.s+'/back')
    def reload(s):s.call('POST',s.s+'/refresh')
    def shot(s,n):
        f=f'out/{s.tag}-{n}.png'
        if s.tag.startswith('mac'):
            try:open(f,'wb').write(base64.b64decode(s.call('GET',s.s+'/screenshot')));r=''
            except Exception as e:r=repr(e)
        else:r= sh(f'xcrun simctl io {s.udid} screenshot "{f}"')      # what the screen really shows
        if not os.path.exists(f):say('no picture',r[:200]);return
        out(f'{s.tag}-{n}',f,1000 if s.tag.startswith('mac') else 420 if 'iphone' in s.tag else 700)
    def quit(s):
        try:s.call('DELETE',s.s)
        except Exception:pass
class CDP:                                             # Chrome on Android
    def __init__(s,ws,tag,snap):
        import websocket;s.w=websocket.create_connection(ws,timeout=90,suppress_origin=True);s.n=0;s.tag=tag;s.snap=snap
        for m in('Page','Runtime'):s.c(m+'.enable')
    def c(s,m,**k):
        s.n+=1;i=s.n;s.w.send(json.dumps({'id':i,'method':m,'params':k}))
        while True:
            r=json.loads(s.w.recv())
            if r.get('id')==i:
                if 'error' in r:raise RuntimeError(m+' '+r['error']['message'])
                return r['result']
    def js(s,c,*a):
        r=s.c('Runtime.evaluate',expression='(function(){%s}).apply(null,%s)'%(c,json.dumps(list(a))),returnByValue=True,userGesture=True)
        if 'exceptionDetails' in r:raise RuntimeError(json.dumps(r['exceptionDetails'])[:300])
        return r['result'].get('value')
    def goto(s,u):s.c('Page.navigate',url=u);time.sleep(1.2)
    def reload(s):s.c('Page.reload');time.sleep(1.2)
    def back(s):sh('adb shell input keyevent 4')      # the phone's own Back button
    def click(s,css):
        x,y=s.js("var e=document.querySelector(arguments[0]);e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]",css);time.sleep(.25);x,y=s.js("var r=document.querySelector(arguments[0]).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]",css)
        s.c('Input.dispatchTouchEvent',type='touchStart',touchPoints=[{'x':x,'y':y}]);time.sleep(.05);s.c('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
    def shot(s,n):f=f'out/{s.tag}-{n}.png';s.snap(f);out(f'{s.tag}-{n}',f,420)
def serve():                                           # the version under test, on this machine
    if os.path.exists('.github/devices/candidate.patch'):print(sh('git apply --whitespace=nowarn .github/devices/candidate.patch && git status --short | head -20'))
    subprocess.Popen(['python3','-m','http.server','8791'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1);return 'http://localhost:8791/'
LIVE='https://plumestories.pages.dev/'
# auto = the version waiting in candidate.patch, or else the public site once it serves the release of this repo
def targets(t):return (['new'] if os.path.exists('.github/devices/candidate.patch') else ['live']) if t in('','auto') else t.split(',')
def published(minutes=8):
    import re
    want=re.search(r'inkverse-v\d+',open('sw.js').read()).group(0);t=time.time();got='?'
    while time.time()-t<minutes*60:
        try:
            q=lambda f:urllib.request.urlopen(urllib.request.Request(LIVE+f+'?t='+str(int(time.time())),headers={'User-Agent':'Mozilla/5.0 plume-check'}),timeout=20).read().decode('utf8','replace')
            got=re.search(r'inkverse-v\d+',q('sw.js')).group(0)
            if got==want:
                h=q('');same={f:q(f)==open(f,encoding='utf8').read() for f in('scenes.js','books.json','sw.js','thoughts.js')};say('the public site serves',got,'| page identical to the repo',h==open('index.html',encoding='utf8').read(),'| files',same,'| scenes for everyone','(!!(b.scenes||b.film)||' in h);return True
        except Exception as e:got=repr(e)[:120]
        time.sleep(10)
    say('the public site still serves',got,'and not',want);return False
