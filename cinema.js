/* Plũme cinematic image system. Loaded by index.html only for a story that has "cinema": <version> in books.json.
   What each story shows is in stories/cinema/<id>/scenes.json. The text is only wrapped, never changed or reordered.
   Types:  scene  = the picture stays on screen while the paragraphs that describe it are read
           full   = one wide picture between two paragraphs
           pair   = two pictures of different sizes
           detail = one main picture with two close-ups (cut from the same file, no extra download)
   Movement is transform / opacity only. No scroll listeners, no animated filters, no backdrop-filter, no libraries.

   scenes.json: pics  = {name:{file,w,h,sizes,alt,fx}}; files are <file>-<size>.webp and <file>-soft.webp (small, blurred, muted first look)
                fx    = extra layers: k = effect name (class fx-<k> below), file, box [x,y,w,h] in source pixels, cover:1 = hides somebody until his shot
                scenes= {type:"scene",pic,from,to,lead,shots:[{at,c:[x,y,zoom],d,on}|{at,fit:1}]}
                        from / to: words from the first and last paragraph; lead: end of the big opening sentence; at: start of the sentence that calls
                        the shot; c: point of the picture (0..1) the camera looks at; d: seconds; on: class on-<name> that starts an effect
                        {type:"full"|"pair"|"detail",after,pics:[{pic,c}]}. A sentence that is no longer in the story is simply skipped. */
(()=>{
const SIDE="(min-width:1000px) and (orientation:landscape)";
const CSS=`
.cx{--ink:#cfc6b6;--lead:#f3e8d2;position:relative;isolation:isolate;background:#000;color:var(--ink);width:var(--W,100%);margin-inline:calc((100% - var(--W,100%))/2)}
.cx-stage{position:sticky;top:var(--T,0px);height:var(--H,100svh);z-index:2;pointer-events:none}
.cx-frame{position:relative;overflow:hidden;background:#000;contain:layout paint}
.cx-stage .cx-frame{position:absolute;top:0;left:0;right:0;height:47%}
.cx-frame>div,.cx-frame>i,.cx-zoom{position:absolute;inset:0}
.cx-zoom{transform-origin:50% 46%}
.cx-cam{position:absolute;left:0;top:0;transform-origin:0 0;transition:transform var(--d,3s) cubic-bezier(.42,0,.12,1)}
.cx-cam>*{position:absolute;pointer-events:none}
.cx-cam img{inset:0;width:100%;height:100%;display:block;-webkit-user-select:none;user-select:none}
.cx-cam .soft{transition:opacity 2.6s cubic-bezier(.3,0,.2,1) .15s}
.cx-cam .edge{inset:-1px;background:linear-gradient(to bottom,#000,rgba(0,0,0,0) 11%,rgba(0,0,0,0) 89%,#000)}
.cx-over{background:var(--grain),radial-gradient(120% 105% at 50% 44%,rgba(6,2,12,0) 48%,rgba(6,2,12,.62) 100%);background-size:128px 128px,auto}
.cx-stage .cx-over{background:linear-gradient(to bottom,#000,rgba(0,0,0,.52) 6%,rgba(0,0,0,0) 19%,rgba(0,0,0,0) 90%,#000 99.5%),var(--grain),radial-gradient(120% 105% at 50% 44%,rgba(6,2,12,0) 48%,rgba(6,2,12,.62) 100%);background-size:auto,128px 128px,auto}
.cx-melt{display:none}
.cx-stage .cx-melt{display:block;background:linear-gradient(to bottom,rgba(0,0,0,0) 56%,rgba(0,0,0,.70) 86%,#000 99%);transition:opacity 3s cubic-bezier(.42,0,.12,1)}
.cx-frame.wide .cx-melt{opacity:0}
.cx-black{background:#000;transition:opacity 1.5s cubic-bezier(.3,0,.2,1)}
.cx-frame.in .cx-black,.cx-frame.in .soft{opacity:0}
.cx-frame.gone .cx-black{opacity:1;transition-duration:1.1s}
.cx-veil{position:absolute;left:0;right:0;top:calc(47% - 1px);height:58px;background:linear-gradient(to bottom,#000 8%,rgba(0,0,0,0))}
.cx-copy{position:relative;z-index:1;margin-top:calc(var(--H,100svh)*-1);padding:calc(var(--H,100svh)*.47 + 52px) 30px calc(var(--H,100svh)*.26);max-width:640px;margin-inline:auto;box-sizing:border-box}
.rtext .cx-copy p,.cx-copy p{text-align:start;font-size:.95em;line-height:2;margin:0 0 1em}
.cx-copy .lead{display:block;font-size:max(1em,min(1.46em,36px));line-height:1.62;color:var(--lead);margin:0 0 .62em;text-wrap:balance}
.cx-off .cx-stage{display:none}.cx-off .cx-copy{margin-top:0;padding-block:0}
/* laptop and landscape tablet: picture on the left, words on the dark right side */
@media ${SIDE}{
 .cx-stage .cx-frame{right:auto;width:65%;height:100%}
 .cx-stage .cx-over{background:linear-gradient(to left,#000 .5%,rgba(0,0,0,0) 13%),linear-gradient(to bottom,#000,rgba(0,0,0,.5) 5%,rgba(0,0,0,0) 16%,rgba(0,0,0,0) 82%,rgba(0,0,0,.6) 94%,#000),var(--grain),radial-gradient(120% 105% at 50% 46%,rgba(6,2,12,0) 48%,rgba(6,2,12,.55) 100%);background-size:auto,auto,128px 128px,auto}
 .cx-stage .cx-melt{background:linear-gradient(to left,#000 1%,rgba(0,0,0,.70) 14%,rgba(0,0,0,0) 40%)}
 .cx-stage .edge{background:linear-gradient(to left,#000,rgba(0,0,0,0) 8%),linear-gradient(to bottom,#000,rgba(0,0,0,0) 11%,rgba(0,0,0,0) 89%,#000)}
 .cx-veil{top:0;left:65%;height:130px}
 .cx-copy{width:29%;max-width:470px;margin-inline:6% auto;padding:calc(var(--H,100svh)*.36) 0 calc(var(--H,100svh)*.46)}
 .cx-copy .lead{font-size:max(1em,min(1.72em,46px))}
}
/* paper mode: the page melts into the dark scene and back; the dock's light fade steps aside while a picture is on screen */
.reader.light .cx::before,.reader.light .cx::after{content:"";position:absolute;left:0;right:0;height:110px;z-index:3;pointer-events:none}
.reader.light .cx::before{top:-1px;background:linear-gradient(to bottom,#f1ebdf,rgba(241,235,223,0))}
.reader.light .cx::after{bottom:-1px;background:linear-gradient(to top,#f1ebdf,rgba(241,235,223,0))}
.reader.light:has(.cx .cx-frame.vis) .rfade{opacity:0}.reader.light:has(.cx .cx-frame.vis) .rhide{color:rgba(255,255,255,.7)}
/* pictures between paragraphs */
.cx-pic{margin:2em 0 2.2em;width:var(--W,100%);margin-inline:calc((100% - var(--W,100%))/2)}
.cx-full .cx-frame{width:min(100%,1120px);margin-inline:auto;aspect-ratio:16/9}
.cx-full .cx-over{background:linear-gradient(to bottom,#000,rgba(0,0,0,0) 9%,rgba(0,0,0,0) 91%,#000),var(--grain),radial-gradient(120% 105% at 50% 44%,rgba(6,2,12,0) 48%,rgba(6,2,12,.62) 100%);background-size:auto,128px 128px,auto}
.cx-pair{display:grid;grid-template-columns:7fr 5fr;gap:10px;padding-inline:14px;box-sizing:border-box}
.cx-pair .cx-frame{border-radius:16px}
.cx-pair .cx-frame:nth-child(1){aspect-ratio:4/5}
.cx-pair .cx-frame:nth-child(2){aspect-ratio:3/4;align-self:end;margin-bottom:-26px}
.cx-pair{margin-bottom:4em}
.cx-detail{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-inline:14px;box-sizing:border-box}
.cx-detail .cx-frame{border-radius:16px;aspect-ratio:1/1}
.cx-detail .cx-frame:first-child{grid-column:1/-1;aspect-ratio:16/9}
@media (min-width:700px){
 .cx-pair,.cx-detail{--P:min(var(--W,100%) - 72px,1080px);gap:16px;padding-inline:0;width:var(--P);margin-inline:calc((100% - var(--P))/2)}
 .cx-pair .cx-frame:nth-child(1){aspect-ratio:16/11}.cx-pair .cx-frame:nth-child(2){aspect-ratio:1/1;margin-bottom:-44px}
 .cx-detail{grid-template-columns:2.05fr 1fr}.cx-detail .cx-frame:first-child{grid-column:1;grid-row:1/3;aspect-ratio:auto}.cx-detail .cx-frame{aspect-ratio:16/11}
}
/* effects that belong to one picture */
.fx{opacity:0}
.fx-door,.fx-man,.fx-cops{opacity:1}
.fx-door{transition:opacity 3.4s cubic-bezier(.35,0,.25,1) .5s}.on-door .fx-door{opacity:0}
.fx-man{transition:opacity 1.9s cubic-bezier(.35,0,.25,1) .7s}.on-man .fx-man{opacity:0}
.fx-cops{transition:opacity 1.3s cubic-bezier(.35,0,.25,1) .45s}.on-siren .fx-cops{opacity:0}
.fx-dark{inset:0;background:#020304}
.fx-cold{transition:opacity 2.4s ease}.on-fridge .fx-cold{opacity:.34}
.fx-blueL{inset:0 45% 0 0;background:linear-gradient(to right,rgba(46,92,255,.62),rgba(46,92,255,0))}
.fx-blueR{inset:0 0 0 45%;background:linear-gradient(to left,rgba(46,92,255,.62),rgba(46,92,255,0))}
@media (prefers-reduced-motion:no-preference){
 .cx-frame.vis .cx-cam,.cx-frame.vis .cx-zoom{will-change:transform}
 .cx-frame.in .cx-zoom{animation:cxZoom 24s cubic-bezier(.2,.1,.3,1) both}
 .cx-frame.in .fx-lamp{animation:cxLamp 10s linear 2.8s 4}
 .cx-frame.in .fx-tube{animation:cxTube 8s linear 2.4s 4}
 .cx-frame.in .fx-broken{animation:cxLamp 6.5s linear 2s 5}
 .on-fridge .fx-cold{animation:cxCold 5.5s ease-in-out .8s 2}
 .on-siren .fx-blueL{animation:cxBlue 1.9s ease-in-out .5s 5}
 .on-siren .fx-blueR{animation:cxBlue 1.9s ease-in-out 1.45s 5}
 .cx-frame:not(.vis) *{animation-play-state:paused!important}
 @supports (animation-timeline:view()){.cx-pic .cx-par{inset:-5% 0;animation:cxPar linear both;animation-timeline:view()}}
}
@media (prefers-reduced-motion:reduce){.cx-cam,.cx-cam *,.cx-frame>i{transition-duration:.01s!important;transition-delay:0s!important}}
@keyframes cxZoom{from{transform:scale(1)}to{transform:scale(1.055)}}
@keyframes cxPar{from{transform:translate3d(0,-3.6%,0)}to{transform:translate3d(0,3.6%,0)}}
@keyframes cxLamp{0%,5%{opacity:0}5.6%{opacity:.46}6.4%{opacity:.06}7.1%{opacity:.36}8.2%,58%{opacity:0}58.6%{opacity:.26}59.4%,100%{opacity:0}}
@keyframes cxTube{0%,4%{opacity:0}4.5%{opacity:.17}5.1%{opacity:.03}5.8%{opacity:.13}6.8%,63%{opacity:0}63.5%{opacity:.11}64.2%,100%{opacity:0}}
@keyframes cxCold{0%,100%{opacity:.34}45%{opacity:.72}}
@keyframes cxBlue{0%,100%{opacity:0}45%{opacity:.85}}`;

const el=(t,c,p)=>{ const e=document.createElement(t); if(c) e.className=c; if(p) p.appendChild(e); return e; };
let styled=0, live=[];

/* one picture with its own virtual camera */
function makeFrame(host,pic,url){
  const par=el("div","cx-par",host), zoom=el("div","cx-zoom",par), cam=el("div","cx-cam",zoom), scene=!!host.closest(".cx-stage"), f={host,pic};
  let W=0,H=0,iw=0,ih=0;
  f.place=(s,cut)=>{ f.shot=s; host.classList.toggle("wide",!!s.fit); if(!W) return;
    // beside the text the right part of the picture is dark, so the camera keeps its subject left of the middle and may look a little past the edge
    const side=scene&&matchMedia(SIDE).matches, z=s.fit?W/iw:1+((s.c[2]||1)-1)*(side?.7:1), w=iw*z, h=ih*z, cx=s.fit?.5:s.c[0], cy=s.fit?.5:s.c[1], ay=H*(!scene?.5:s.fit?.56:.47),
      tx=w<=W+1?(W-w)/2:Math.min(0,Math.max(W-w-(side?W*.16:0),W*(side?.44:.5)-cx*w)), ty=h<=H+1?Math.max(0,ay-h/2):Math.min(0,Math.max(H-h,ay-cy*h));
    if(cut) cam.style.transition="none"; else cam.style.setProperty("--d",(s.d||3)+"s");
    cam.style.transform=`translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${z.toFixed(4)})`; if(cut){ cam.offsetWidth; cam.style.transition=""; } };
  f.size=()=>{ const w=par.clientWidth,h=par.clientHeight; if(!w||!h||(w===W&&h===H)) return; W=w;H=h; iw=Math.max(w,h*pic.w/pic.h); ih=iw*pic.h/pic.w; cam.style.width=iw+"px"; cam.style.height=ih+"px"; if(f.shot) f.place(f.shot,true); };
  // the files are asked for only when the reader gets close
  f.load=()=>{ if(f.asked) return; f.asked=1; const im=new Image(), so=new Image(), fx=scene?pic.fx||[]:[], wait=[]; im.alt=pic.alt||""; so.alt=""; so.className="soft";
    const ready=i=>new Promise((ok,no)=>{ i.onload=()=>i.decode?i.decode().then(ok,()=>i.naturalWidth?ok():no()):ok(); i.onerror=no; });
    wait.push(ready(im)); im.decoding=so.decoding="async"; im.sizes=Math.round(iw||host.clientWidth)+"px"; im.srcset=pic.sizes.map(w=>`${url(pic.file+"-"+w+".webp")} ${w}w`).join(", "); im.src=url(pic.file+"-"+pic.sizes[pic.sizes.length-1]+".webp"); so.src=url(pic.file+"-soft.webp");
    const add=x=>{ const e=x.file?new Image():el("i"); e.className="fx fx-"+x.k; if(x.file){ e.alt=""; if(x.cover) wait.push(ready(e).catch(()=>{})); e.src=url(x.file); }
      if(x.box){ const [l,t,w,h]=x.box, q=(a,b)=>(a/b*100).toFixed(3)+"%"; e.style.cssText=`inset:auto;left:${q(l,pic.w)};top:${q(t,pic.h)};width:${q(w,pic.w)};height:${q(h,pic.h)}`; } if(x.css) e.style.cssText+=";"+x.css; cam.append(e); };
    cam.append(im); fx.filter(x=>x.cover).forEach(add); cam.append(so); fx.filter(x=>!x.cover).forEach(add); if(scene) el("i","edge",cam);
    Promise.all(wait).then(()=>{ f.ready=1; f.show(); },()=>{ if(f.onfail) f.onfail(); }); };
  f.show=()=>{ if(f.ready&&f.seen) requestAnimationFrame(()=>host.classList.add("in")); };
  ["over","melt","black"].forEach(c=>el("i","cx-"+c,host));
  host._f=f; return f;
}

/* wrap a run of paragraphs so their picture can stay beside them; the words stay exactly as they are */
function buildScene(body,sc,pics,url){
  const ps=[...body.querySelectorAll("p")], a=ps.findIndex(p=>p.textContent.includes(sc.from)), b=ps.findIndex((p,i)=>i>=a&&p.textContent.includes(sc.to)); if(a<0||b<0) return null;
  const box=el("section","cx"); ps[a].before(box); const stage=el("div","cx-stage",box), host=el("div","cx-frame",stage); el("i","cx-veil",stage); const copy=el("div","cx-copy",box), beats=[];
  for(let i=a;i<=b;i++) copy.appendChild(ps[i]);
  [...copy.children].forEach((p,pi)=>{ if(p.children.length) return; const t=p.textContent, cuts=new Map(); let le=0;
    if(!pi&&sc.lead&&t.includes(sc.lead)){ le=t.indexOf(sc.lead)+sc.lead.length; while(t[le]===" ") le++; }
    sc.shots.forEach((s,k)=>{ const at=t.indexOf(s.at); if(at>=0&&!beats[k]&&!cuts.has(at)) cuts.set(at,k); });
    if(!le&&!cuts.size) return; const marks=[...new Set([0,le,...cuts.keys(),t.length])].sort((x,y)=>x-y); p.textContent="";
    for(let m=0;m<marks.length-1;m++){ const s=el("span",marks[m]<le?"lead":"",p); s.textContent=t.slice(marks[m],marks[m+1]); if(cuts.has(marks[m])) beats[cuts.get(marks[m])]=s; } });
  const f=makeFrame(host,pics[sc.pic],url); f.place(sc.shots[0]); f.onfail=()=>box.classList.add("cx-off"); const end=el("i","",box); end.style.cssText="position:absolute;left:0;bottom:0;width:1px;height:1px";
  return {host,f,beats,sc,end,cur:0};
}
function buildPic(body,sc,pics,url){
  const p=[...body.querySelectorAll("p")].find(p=>p.textContent.includes(sc.after)); if(!p) return []; const fig=el("figure","cx-pic cx-"+sc.type); p.after(fig);
  return sc.pics.map(x=>{ const f=makeFrame(el("div","cx-frame",fig),pics[x.pic],url); f.place({c:x.c||[.5,.5,1]}); return f; });
}

window.cinema=(body,conf,{root=null,url=x=>x}={})=>{
  if(!styled){ styled=1; const s=el("style"); s.id="cxcss"; s.textContent=CSS; document.head.appendChild(s); }
  live.forEach(f=>f()); live=[]; const keep=o=>{ live.push(()=>o.disconnect()); return o; };
  body.style.setProperty("--grain",`url(${url("grain.png")})`);
  if(root) body.style.setProperty("--T","-"+getComputedStyle(root).paddingTop);      // a sticky box stops at the scroller's padding, so step over it
  let vw=0,vh=0; const frames=[], scenes=[], view=()=>root?[root.clientWidth,root.clientHeight]:[document.documentElement.clientWidth,innerHeight];
  const fit=()=>{ const [w,h]=view(); if(!w||!h) return; if(w!==vw||Math.abs(h-vh)>130){ vw=w;vh=h; body.style.setProperty("--W",w+"px"); body.style.setProperty("--H",h+"px"); } frames.forEach(f=>f.size()); };
  conf.scenes.forEach(sc=>{ if(sc.type==="scene"){ const s=buildScene(body,sc,conf.pics,url); if(s){ scenes.push(s); frames.push(s.f); } } else frames.push(...buildPic(body,sc,conf.pics,url)); });
  fit(); keep(new ResizeObserver(fit)).observe(root||document.documentElement);
  const near=keep(new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ near.unobserve(e.target); e.target._f.load(); } }),{root,rootMargin:"140% 0px"}));
  // everything stops while the picture is off screen; a scene that was left completely starts fresh next time
  const seen=keep(new IntersectionObserver(es=>es.forEach(e=>{ const h=e.target,f=h._f; h.classList.toggle("vis",e.isIntersecting); if(!e.isIntersecting&&f.reset) f.reset(); if(e.intersectionRatio>=.45){ f.seen=1; f.show(); } }),{root,threshold:[0,.45]}));
  frames.forEach(f=>{ near.observe(f.host); seen.observe(f.host); });
  // which sentence is being read: the last one whose first line has passed the reading line
  const mq=matchMedia(SIDE); let eyes=[];
  const watch=()=>{ eyes.forEach(o=>o.disconnect()); eyes=[]; const m=mq.matches?[42,30]:[24,40];
    scenes.forEach(s=>{ const {host,f,beats,sc}=s, up=new Set(), on=()=>sc.shots.forEach((x,i)=>x.on&&i<=s.cur&&host.classList.add("on-"+x.on));
      f.reset=()=>{ sc.shots.forEach((x,i)=>x.on&&i>s.cur&&host.classList.remove("on-"+x.on)); };
      const io=new IntersectionObserver(es=>{ es.forEach(e=>{ const i=beats.indexOf(e.target); if(e.isIntersecting) up.add(i); else up.delete(i); }); const k=Math.max(0,...up); if(k!==s.cur){ s.cur=k; f.place(sc.shots[k]); on(); } },{root,rootMargin:`20000px 0px -${m[0]}% 0px`}); beats.forEach(b=>b&&io.observe(b));
      const out=new IntersectionObserver(es=>es.forEach(e=>host.classList.toggle("gone",e.isIntersecting)),{root,rootMargin:`20000px 0px -${m[1]}% 0px`}); out.observe(s.end); eyes.push(io,out); }); };
  watch(); mq.addEventListener("change",watch); live.push(()=>{ mq.removeEventListener("change",watch); eyes.forEach(o=>o.disconnect()); });
};
})();
