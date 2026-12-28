# do words with vowel marks stand on the line? the same lines in the three faces of the new reader and in the old reader, on whatever engine this machine has
import sys,json
from playwright.sync_api import sync_playwright
from tools import *
with sync_playwright() as p:
    b=p.webkit.launch();say('WebKit',b.version,sys.platform);o=dict(p.devices['iPhone 15']);o.pop('default_browser_type',None);o['viewport']={'width':390,'height':797};o['device_scale_factor']=2
    c=b.new_context(**o,locale='ar');c.route('**/cloud.umami.is/**',lambda r:r.abort());c.add_init_script("try{localStorage.setItem('inkverse:welcomed','1');localStorage.setItem('umami.disabled','1');localStorage.setItem('inkverse:nrHint','true')}catch(e){}");pg=c.new_page()
    def shot(n):f=f'out/{n}.png';pg.screenshot(path=f,clip={'x':0,'y':440,'width':390,'height':230});out(n,f,780)
    for q,n in(('?ns=1&story=rahn-addayn','new'),('?story=rahn-addayn','old')):
        pg.goto(LIVE+q);pg.wait_for_function("window.R!==undefined||typeof R!=='undefined'&&R.type==='txt'",timeout=30000);pg.wait_for_timeout(5500)
        for i in ((0,1,2) if n=='new' else (0,)):
            if n=='new':pg.evaluate("i=>{state['~look']={theme:'paper',size:3,face:i,line:1,para:1,width:1};plumeReader.look()}",i);pg.evaluate("i=>document.fonts.load('21px \"'+['Scheherazade New','Amiri','Noto Naskh Arabic'][i]+'\"','قصة')",i)
            else:pg.evaluate("document.getElementById('rStage').scrollTop=130")
            pg.wait_for_timeout(1300);shot(f'{n}-{i}')
        pg.evaluate("document.getElementById('rClose').onclick()");pg.wait_for_timeout(800);pg.goto('about:blank')
    b.close()
