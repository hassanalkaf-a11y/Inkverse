const CACHE="inkverse-v147";
const STORE="inkverse-stories"; // story texts, covers and fonts: kept across app updates so stories open offline
const SHELL=["./","index.html","thoughts.js","books.json","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==STORE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const keep=u=>u.pathname.includes("/stories/")||/\.(jpg|jpeg|png|webp)$/i.test(u.pathname);
const isFont=u=>u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com";
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET") return;
  if(isFont(u)){ // fonts: saved copy first, so the reader looks right offline
    e.respondWith(caches.open(STORE).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{ if(r.ok||r.type==="opaque") c.put(e.request,r.clone()); return r; }))));
    return;
  }
  if(u.origin!==location.origin) return;
  const store=keep(u)?STORE:CACHE;
  // always ask the server for the newest version; use the saved copy only when offline
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const c=r.clone();caches.open(store).then(x=>x.put(e.request,c))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:e.request.mode==="navigate"}).then(hit=>hit||(e.request.mode==="navigate"?caches.match("index.html"):undefined))));
});
