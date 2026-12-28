const CACHE="inkverse-v262";
const STORE="inkverse-stories"; // story texts, covers and fonts: kept across app updates so stories open offline
const SHELL=["./","index.html","thoughts.js","books.json","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(Promise.all([
  caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==STORE).map(x=>caches.delete(x)))),
  // navigation preload must stay OFF. Safari cancels the preload when the page is answered from the saved copy and then
  // event.preloadResponse never settles; an unfinished event keeps the next worker "waiting" (even with skipWaiting), so an
  // installed iPhone app froze on its old release (Dec 25-27). The setting lives on the registration, hence the explicit disable.
  self.registration.navigationPreload?self.registration.navigationPreload.disable().catch(()=>{}):null
]).then(()=>self.clients.claim()))});
const keep=u=>u.pathname.includes("/stories/")||/\.(jpg|jpeg|png|webp)$/i.test(u.pathname);
const isImg=u=>/\.(jpg|jpeg|png|webp|avif|ico)$/i.test(u.pathname);
// the picture scenes (scenes.js, scenes.json and the pictures) and replaced covers carry their version in the address
const versioned=u=>u.searchParams.has("v")&&(u.pathname.includes("/stories/")||/\/(scenes|reader|pages)\.js$/.test(u.pathname));
const isFont=u=>u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com";
// background work may never hold a worker longer than this, so an update can always take over
const calm=p=>Promise.race([p.catch(()=>{}),new Promise(r=>setTimeout(r,20000))]);
const save=(store,req,r)=>{ if(r&&r.ok){ const c=r.clone(); caches.open(store).then(x=>x.put(req,c)); } return r; };
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET") return;
  if(isFont(u)){ // fonts: saved copy first, so the reader looks right offline
    e.respondWith(caches.open(STORE).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{ if(r.ok||r.type==="opaque") c.put(e.request,r.clone()); return r; }))));
    return;
  }
  if(u.origin!==location.origin) return;
  const store=keep(u)?STORE:CACHE;
  if(versioned(u)){ // from the saved copy at once, so a scene never waits for the network. A picture of a version does not change and is not asked for again;
    // the script and scenes.json are refreshed quietly. A new version replaces the old copies of the same file
    const keepIt=r=>{ if(!r.ok||/text\/html/.test(r.headers.get("content-type")||"")) return r; const copy=r.clone();        // a missing file is answered with the page itself: never saved
      caches.open(STORE).then(async c=>{ for(const k of await c.keys(e.request,{ignoreSearch:true})) if(k.url!==e.request.url) await c.delete(k); await c.put(e.request,copy); }).catch(()=>{});
      return r; };
    e.respondWith(caches.match(e.request).then(hit=>{ if(!hit) return fetch(e.request).then(keepIt);
      if(!isImg(u)) e.waitUntil(calm(fetch(e.request,{cache:"no-cache"}).then(keepIt)));
      return hit; }));
    return;
  }
  if(isImg(u)){ // covers and icons: show the saved copy at once, refresh it quietly in the background (a replaced cover shows on the next visit)
    const net=fetch(e.request,{cache:"no-cache"}).then(r=>save(store,e.request,r));
    e.respondWith(caches.match(e.request).then(hit=>{ if(hit){ e.waitUntil(calm(net)); return hit; } return net; }));
    return;
  }
  // the page itself: open instantly from the saved copy (an iPhone home-screen launch otherwise shows a white screen while the
  // network answers), then refresh the saved copy in the background, so a new release shows from the next opening on
  if(e.request.mode==="navigate"){
    const net=fetch(e.request,{cache:"no-cache"})
      .then(r=>{ if(r&&r.ok){ const c=r.clone(); caches.open(CACHE).then(x=>{ x.put(e.request,c.clone()); x.put("index.html",c); }); } return r; });
    e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||caches.match("index.html")).then(hit=>{
      if(hit){ e.waitUntil(calm(net)); return hit; } return net.catch(()=>caches.match("index.html")); }));
    return;
  }
  // catalog, story texts, scripts: always ask the server for the newest version; use the saved copy only when offline
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>save(store,e.request,r))
    .catch(()=>caches.match(e.request)));
});
