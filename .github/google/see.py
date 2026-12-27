# What Google gets from the site and from its two old addresses: status, headers, title, description, canonical, robots. It only looks.
import re,urllib.request,urllib.error,html
UA='Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(s,*a,**k):return None
go=urllib.request.build_opener(Stay)
def get(u):
    try:r=go.open(urllib.request.Request(u,headers={'User-Agent':UA,'Accept':'text/html,*/*','Accept-Language':'ar'}),timeout=25)
    except urllib.error.HTTPError as e:r=e
    return r.status if hasattr(r,'status') else r.code,dict((k.lower(),v) for k,v in r.headers.items()),r.read().decode('utf8','replace')
one=lambda p,t:(lambda m:html.unescape(m.group(1).strip())[:260] if m else None)(re.search(p,t,re.S|re.I))
for u in('https://plumestories.pages.dev/','https://plumestories.pages.dev/googlef28ea0c807f1f14b','https://plumestories.pages.dev/?story=daeni-ashrah','https://plumestories.pages.dev/index.html','https://plumestories.pages.dev/robots.txt','https://plumestories.pages.dev/sitemap.xml','https://plumestories.pages.dev/googlef28ea0c807f1f14b.html','https://plume-stories.github.io/','https://plume-stories.github.io/sitemap.xml','https://plume-stories.github.io/robots.txt','https://hassanalkaf-a11y.github.io/Inkverse/','https://hassanalkaf-a11y.github.io/robots.txt'):
    try:
        s,h,t=get(u);print('>>',u);print('   status',s,{k:h[k] for k in('location','x-robots-tag','cache-control','etag','last-modified','content-type','server','age','cf-cache-status','cf-mitigated') if k in h},'size',len(t))
        if 'html' in h.get('content-type',''):
            print('   title      ',one(r'<title>(.*?)</title>',t));print('   description',one(r'<meta name="description" content="(.*?)"',t));print('   canonical  ',one(r'<link rel="canonical" href="(.*?)"',t),'| robots',one(r'<meta name="robots" content="(.*?)"',t));print('   redirect   ',one(r'(location\.replace\([^;]{0,160})',t),'| refresh',one(r'(<meta http-equiv="refresh"[^>]*>)',t))
        else:print('   '+t[:700].replace('\n','\n   '))
    except Exception as e:print('>>',u,'failed',repr(e)[:200])
