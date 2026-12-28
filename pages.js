/* Plũme, an experiment (Dec 28, 2026): cinematic chapters, read in pages that move sideways. A file of its own; reader.js opens it («goPages»),
   so far for the owner on his iPhone.
     plumePages.open({host,story:{title,tag,cover,coverInvert,coverAt},text,place:[block,character],look:{theme,size,face,line,para,width},onPlace,onSize,
                      onClose,app:true (inside #reader), quiet (no fading in), flown (the cover comes flying from the card), onBack, onAa (the options),
                      hint (say how a page is turned), onHint (he has turned one)})
   The text is the app's own story file, untouched: an empty line = a paragraph, "# " = a chapter, "***" = a new scene. Nothing is cut by hand:
   every page break is worked out when the story opens, from the screen, the size of the letters and the way the phone is held.
   How: the story is a row of sentences. Each paragraph is laid out once from each of its sentences on, unseen, in the real letters, which gives
   the lines of any stretch of it. Then the breaks are chosen all together (not page by page) so that every page of the story holds as much as
   the others, ends with a sentence, never on «قال:», and leaves no single line behind.
   One frame for the whole story (the owner's wish): every page begins on the same line and ends on the same line, with the same edges. What a
   page has less than the others (a line or so) goes between its paragraphs and, by a hair, between its lines.
   A place is [block, character], the same as in reader.js, so a page can always be found again on another screen or in other letters. */
window.plumePages=(()=>{
const css=document.createElement("style"); css.textContent=`
.pgs{--ink:#DDD7E7;--soft:#9389A6;--ac:#C4AEF1;--ti:#EFEAF7;--gi:#EDE6FA;--gs:#BDB2D2;--g1:rgba(74,54,114,.54);--g2:rgba(38,27,60,.60);--r1:rgba(238,230,255,.60);--r2:rgba(200,180,240,.14);--sh:rgba(0,0,0,.42);--tr:rgba(196,174,241,.16);--on:rgba(176,140,240,.26);--z1:rgba(134,100,206,.17);--z2:rgba(110,80,180,.06);--ff:"Scheherazade New","Amiri",serif;
 --fs:21.5px;--ln:39px;--gp:12px;--down:0px;--ta:justify;--side:32px;--top:84px;--foot:98px;--shift:0px;
 position:fixed;inset:0;z-index:60;overflow:hidden;direction:rtl;background:radial-gradient(120% 78% at 50% 40%,#15111F 0,#0B0911 62%,#07060B 100%) #0B0911;color:var(--ink);font-family:"Scheherazade New","Amiri",serif;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;text-size-adjust:100%;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;white-space:normal;transition:color .36s ease}
/* white and beige: the same papers as the book's page in reader.js */
.pgs[data-theme=paper]{--ink:#241D2F;--soft:#6B6276;--ac:#573B8C;--ti:#573B8C;--gi:#43306B;--gs:#6F6088;--g1:rgba(247,241,255,.66);--g2:rgba(226,214,248,.52);--r1:rgba(255,255,255,.95);--r2:rgba(120,90,180,.26);--sh:rgba(72,46,118,.20);--tr:rgba(87,59,140,.17);--on:rgba(118,82,190,.17);--z1:rgba(134,100,206,.10);--z2:rgba(134,100,206,.035)}
.pgs[data-theme=sepia]{--ink:#38271C;--soft:#6E5642;--ac:#713B60;--ti:#713B60;--gi:#4C2F5C;--gs:#6E5673;--g1:rgba(236,226,248,.76);--g2:rgba(212,196,234,.66);--r1:rgba(255,252,250,.94);--r2:rgba(112,72,140,.28);--sh:rgba(74,44,66,.22);--tr:rgba(113,59,96,.19);--on:rgba(118,72,146,.18);--z1:rgba(134,80,150,.09);--z2:rgba(134,80,150,.03)}
.pgs[data-theme=paper]:not(.app){background:radial-gradient(120% 78% at 50% 40%,#FFFEFC 0,#FBF8F2 62%,#F5F0E6 100%) #FAF7F0}
.pgs[data-theme=sepia]:not(.app){background:radial-gradient(120% 78% at 50% 40%,#F1E5CE 0,#ECDEC3 62%,#E4D3B4 100%) #ECDEC3}
.pgs *{box-sizing:border-box}
.pgs button{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer;touch-action:manipulation}
.pgs button:focus-visible{outline:2px solid var(--ac);outline-offset:3px}
.pgs [hidden]{display:none!important}
/* the row of pages: the phone's own sideways scrolling, one page at a time. The row itself runs from left to right with the first page at its
   right end: browsers disagree about rows that run the other way */
.pgt{position:absolute;inset:0;display:flex;direction:ltr;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-x;outline:none}
.pgt::-webkit-scrollbar{display:none}
.pgl{position:relative;direction:rtl;flex:0 0 100%;height:100%;min-width:0;overflow:clip;scroll-snap-align:start;scroll-snap-stop:always;contain:layout paint style}
.pgl:not(.nr) .pgi{display:none}      /* only the page being read and its neighbours are drawn, however long the story */
.pgi{position:absolute;inset:0}
/* under the finger a page dissolves as it leaves and the next comes out of the dark as it arrives */
@supports (animation-timeline:view()){
.pgs:not(.plain) .pgi{animation:pgPass linear both;animation-timeline:view(inline)}
@keyframes pgPass{0%,20%{opacity:0}46%,54%{opacity:1}80%,100%{opacity:0}}
}
.pgw{position:absolute;inset:0}
/* a page of text */
.pgx,.pgm{font-size:var(--fs);line-height:var(--ln);text-align:var(--ta);text-wrap:wrap;font-family:var(--ff);overflow-wrap:break-word;font-kerning:normal}
.pgx{position:absolute;top:calc(var(--top) + var(--down) - var(--dl,0px)/2);bottom:var(--foot);line-height:calc(var(--ln) + var(--dl,0px));right:calc((100% - var(--col))/2 - var(--shift));width:var(--col)}
.pgx p,.pgm p{margin:0}
.pgx p+p,.pgx p+i,.pgx i+p{margin-top:calc(var(--gp) + var(--dg,0px))}
.pgx p.in,.pgm p.in{text-indent:1.5em}      /* «like a book»: no space between the paragraphs, a beginning moves in */
.pgx>i{display:block;height:var(--ln);background:radial-gradient(circle at 50% 50%,var(--soft) 0 1.7px,transparent 2.3px) 50% 50%/19px 100% no-repeat,radial-gradient(circle at 50% 50%,var(--soft) 0 1.7px,transparent 2.3px) calc(50% - 19px) 50%/19px 100% no-repeat,radial-gradient(circle at 50% 50%,var(--soft) 0 1.7px,transparent 2.3px) calc(50% + 19px) 50%/19px 100% no-repeat;opacity:.8}
.pgx p.lat,.pgm p.lat{text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-size:1.1em;letter-spacing:.05em;color:var(--ac)}
.pgx b{font:inherit;margin:0;color:var(--ac)}      /* the app calls an iPad's page «tab», the same name as its tabs: «.tab b», «.tab» must not reach in here */
.pgm{position:absolute;top:0;right:0;width:var(--col);visibility:hidden;pointer-events:none;z-index:-1;contain:layout style}
/* the titles */
.pgc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:env(safe-area-inset-top) 34px calc(var(--pb) + env(safe-area-inset-bottom))}
.pgc h2,.pgc h3{margin:0;font-weight:400;color:var(--ti)}
.pgc h2{font-size:var(--t1);line-height:1.35;font-weight:700}
.pgc h2+span{margin-top:calc(var(--t1)*.2)}      /* clear of the tails and dots under the title («دعني», «أشرح») */
.pgc h3{font-size:var(--t2);line-height:1.4}
.pgc span{display:block;font-size:var(--t3);line-height:1.6;color:var(--soft)}
.pgc span.no{margin-bottom:10px;color:var(--ac)}
.pgv{width:var(--cv);height:var(--cv);margin-bottom:26px;overflow:hidden;-webkit-mask-image:radial-gradient(closest-side,#000 58%,transparent 100%);mask-image:radial-gradient(closest-side,#000 58%,transparent 100%)}
.pgv i{display:block;width:100%;height:100%}
.pgs .pgv i img{display:block;width:100%;height:100%;max-width:none;margin:0;object-fit:cover;object-position:var(--at,50% 50%);filter:brightness(.9) saturate(.9);-webkit-mask-image:none;mask-image:none}
.pgs .pgv i img.inv{filter:invert(1) brightness(.85)}
.pgs:is([data-theme=paper],[data-theme=sepia]) .pgv i img{filter:none}
.pgs:is([data-theme=paper],[data-theme=sepia]) .pgv:has(.inv){mix-blend-mode:multiply}
.pgz{position:absolute;left:50%;top:44%;width:130vmin;height:130vmin;margin:-65vmin;border-radius:50%;background:radial-gradient(closest-side,var(--z1),var(--z2) 46%,transparent 74%);pointer-events:none}
/* …and how they come: black, light, words. Opacity and transform only */
.pgl.pgk :is(.pgz,.pgv,h2,h3,span,.go){opacity:0}
.pgl.pgk.on .pgz{animation:pgIn 3.2s .1s cubic-bezier(.3,0,.2,1) both}
.pgl.pgk.on .pgv{animation:pgIn 2.2s .15s cubic-bezier(.3,0,.25,1) both}
.pgl.pgk.on .pgv i{animation:pgPush 9s .1s cubic-bezier(.2,.6,.2,1) both}
.pgl.pgk.on span.no{animation:pgIn 1.2s .5s ease-out both}
.pgl.pgk.on :is(h2,h3){animation:pgTitle 1.9s .95s cubic-bezier(.22,.7,.2,1) both}
.pgl.pgk.on span:not(.no){animation:pgIn 1.2s 1.65s ease-out both}
.pgl.pgk.on .go{animation:pgIn 1.1s 2.1s ease-out both}
.pgl.pgk.on.seen :is(.pgz,.pgv,h2,h3,span,.go){animation:pgIn .5s ease-out both}
/* the cover has come flying from the story's card: it is there already, and the words follow sooner */
.pgs.flown .pgl.pgk.on:not(.seen) .pgv{opacity:1;animation:none}
.pgs.flown .pgl.pgk.on:not(.seen) .pgv i{animation-name:pgDrift}
.pgs.flown .pgl.pgk.on:not(.seen) :is(h2,h3){animation-delay:.5s}
.pgs.flown .pgl.pgk.on:not(.seen) span:not(.no){animation-delay:1.15s}
.pgs.flown .pgl.pgk.on:not(.seen) .go{animation-delay:1.55s}
/* an Android phone: the cover comes, and then stands still. The slow drift means the whole screen drawn anew sixty times a second */
.pgs.rest .pgl.pgk.on .pgv i{animation:none}
@keyframes pgDrift{from{transform:scale(1)}to{transform:scale(1.06)}}
@keyframes pgIn{from{opacity:0}to{opacity:1}}
@keyframes pgTitle{from{opacity:0;transform:scale(1.045)}to{opacity:1;transform:none}}
@keyframes pgPush{from{transform:scale(1.12)}to{transform:scale(1.02)}}
/* Plũme's glass */
.gls{position:relative;isolation:isolate;background:linear-gradient(180deg,var(--g1),var(--g2));-webkit-backdrop-filter:blur(20px) saturate(160%);backdrop-filter:blur(20px) saturate(160%);box-shadow:0 12px 34px var(--sh);color:var(--gi);font-family:"IBM Plex Sans Arabic",system-ui,sans-serif}
.gls::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;background:linear-gradient(135deg,var(--r1),var(--r2) 42%,var(--r2) 60%,var(--r1));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.pgc .go .gls{-webkit-backdrop-filter:none;backdrop-filter:none}      /* there is only the even ground behind them: the same look, and nothing to blur in every frame */
.pgc .go{position:absolute;bottom:calc(var(--gb) + env(safe-area-inset-bottom));display:flex;gap:12px}
.pgs button.gls{background:linear-gradient(180deg,var(--g1),var(--g2));height:46px;padding:0 26px;border-radius:23px;font-size:15px;font-weight:500;line-height:46px;transition:transform .16s ease}
.pgs button.gls:active{transform:scale(.95)}
/* where I am: shows itself after a page has turned, then leaves the reader alone */
.pgf{position:absolute;right:calc((100% - var(--col))/2 - var(--shift));width:var(--col);bottom:calc(26px + env(safe-area-inset-bottom));pointer-events:none;direction:rtl}
.pgf div{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:15px;line-height:1.5;color:var(--soft);opacity:0;transition:opacity .9s ease}
.pgf div b{font:inherit;margin:0;color:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pgf div i{flex:none;font:400 12.5px/1.5 "IBM Plex Sans Arabic",system-ui,sans-serif;font-variant-numeric:tabular-nums}
.pgf.up div{opacity:1;transition-duration:.35s}
.pgf s{display:flex;gap:5px;height:1px;margin-top:9px;opacity:.55;text-decoration:none;transition:opacity .9s ease}
.pgf.up s{opacity:1;transition-duration:.35s}
.pgf u{position:relative;flex:1 1 0;height:1px;background:var(--tr);overflow:hidden;text-decoration:none}
.pgf u::after{content:"";position:absolute;inset:0;background:var(--ac);opacity:.75;transform:scaleX(var(--p,0));transform-origin:100% 50%;transition:transform .5s cubic-bezier(.22,1,.36,1)}
.pgs[data-card="1"] .pgf,.pgs[data-ui="1"] .pgf{opacity:0}
.pgf{transition:opacity .5s ease}
/* the middle of the screen: back, chapters, letters */
.pgu{position:absolute;inset:0;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .22s ease,visibility 0s linear .22s;z-index:5}
.pgs[data-ui="1"] .pgu{opacity:1;visibility:visible;transition:opacity .22s ease,visibility 0s}
.pgu>*{pointer-events:auto}
.pgs button.bk{padding:0;width:48px;height:48px;border-radius:50%;line-height:1}
.pgu .bk{position:absolute;top:calc(12px + env(safe-area-inset-top));right:16px;width:48px;height:48px;padding:0;border-radius:50%;display:grid;place-items:center}
.pgu .bar{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));width:min(400px,calc(100% - 32px));margin-left:calc(min(400px,100% - 32px)/-2);height:60px;border-radius:30px;display:flex;align-items:center;padding:0 7px;direction:rtl}
.pgu .bar button{height:46px;min-width:54px;padding:0 10px;font-size:15px;transition:opacity .15s ease}
.pgu .bar button:active{opacity:.5}.pgu .bar button:disabled{opacity:.3}
.pgu .bar p{flex:1;margin:0;text-align:center;font-size:14px;color:var(--gs);font-variant-numeric:tabular-nums}
.pgu .bar .z{font-family:"Scheherazade New","Amiri",serif;line-height:1}
.pgu .ls{position:absolute;left:50%;bottom:calc(88px + env(safe-area-inset-bottom));width:min(400px,calc(100% - 32px));margin-left:calc(min(400px,100% - 32px)/-2);max-height:56vh;overflow-y:auto;border-radius:28px;padding:10px;direction:rtl;scrollbar-width:none}
.pgu .ls button{display:block;width:100%;min-height:52px;padding:8px 16px;border-radius:18px;text-align:start;font:400 20px/1.5 "Scheherazade New","Amiri",serif}
.pgu .ls button small{display:block;font-size:14.5px;color:var(--gs)}
.pgu .ls button[aria-current=true]{background:var(--on)}
/* the reading options: two letters in the corner, nothing round them, there on every page (the owner's wish) */
.pgs button.aa{position:absolute;z-index:4;top:calc(10px + env(safe-area-inset-top));left:6px;width:60px;height:52px;display:grid;place-items:center;direction:ltr;font:600 26px/1 "Cormorant Garamond",Georgia,serif;color:var(--soft);transition:color .25s ease,transform .16s ease;animation:pgIn .9s .45s ease-out both}
.pgs button.aa:active{transform:scale(.9);color:var(--ac)}
.pgs[data-sheet="1"] button.aa{color:var(--ac)}
.pgs[data-sheet="1"] .pgf{opacity:0}
@media (hover:hover) and (pointer:fine){.pgs button.aa:hover{color:var(--ac)}}
@media (min-width:700px) and (min-height:560px){.pgs button.aa{top:calc(16px + env(safe-area-inset-top));left:20px;font-size:31px}}
/* without a list of chapters and without letters in it the bar only says where I am, so it is no wider than that */
.pgu .bar.few{left:0;right:0;margin-inline:auto;width:max-content;padding:0 26px;height:48px;border-radius:24px}
/* the first time on a device: how a page is turned. It stands below the words, where the page number is otherwise */
.pgs .tip{position:absolute;z-index:4;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));padding:12px 20px;border-radius:999px;font-size:14px;font-weight:500;line-height:1.4;white-space:nowrap;pointer-events:none;opacity:0;visibility:hidden;transform:translate(-50%,10px);transition:opacity .4s ease,transform .5s cubic-bezier(.22,1,.36,1),visibility 0s linear .5s}
.pgs .tip.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .5s ease,transform .6s cubic-bezier(.22,1,.36,1),visibility 0s}
.pgs:has(.tip.on) .pgf,.pgs:is([data-ui="1"],[data-sheet="1"]) .tip{opacity:0}
/* the options (reader.js) stand where the bar was */
.pgu .bar,.pgu .ls{transition:opacity .2s ease,transform .3s cubic-bezier(.22,1,.36,1),visibility 0s}
.pgs[data-sheet="1"] .pgu :is(.bar,.ls){opacity:0;visibility:hidden;transform:translateY(14px);pointer-events:none;transition:opacity .16s ease,transform .24s ease,visibility 0s linear .24s}
/* inside the app: the reader itself carries the ground, so that opening and closing go on as they are */
.pgs.app{position:absolute;z-index:4;background:none}
/* the very edges of the glass: there an iPhone would go «back»; here they turn the page like the rest */
.pge{position:absolute;top:0;bottom:0;width:20px;touch-action:none;z-index:3}.pge.l{left:0}.pge.r{right:0}
@media (hover:hover) and (pointer:fine){.pgs{cursor:default}.pgs[data-at=l]{cursor:w-resize}.pgs[data-at=r]{cursor:e-resize}.pge{display:none}}
@media (prefers-reduced-motion:reduce){.pgs *{animation-duration:.01s!important;animation-delay:0s!important}.pgi{animation:none!important}}
`; document.head.appendChild(css);

const ORD=["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر","الثالث عشر","الرابع عشر","الخامس عشر","السادس عشر","السابع عشر","الثامن عشر","التاسع عشر","العشرون"];
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches, E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---- the story as it is stored ---- */
function read(text){
  const blocks=String(text).replace(/\r\n?/g,"\n").split(/\n\s*\n/).map(b=>b.trim()).filter(Boolean).map((s,i)=>/^#{1,3}\s/.test(s)?{i,k:"h",t:s.replace(/^#+\s*/,"").replace(/\n/g," ")}:/^(\*\s*){3,}$|^[-—]{3,}$|^✦$/.test(s)?{i,k:"cut"}:{i,k:"p",t:s.replace(/\n/g," ")});
  const ch=[{title:null,scenes:[[]]}];
  for(const b of blocks){ const c=ch[ch.length-1];
    if(b.k==="h") ch.push({title:b.t,at:b.i,scenes:[[]]}); else if(b.k==="cut"){ if(c.scenes[c.scenes.length-1].length) c.scenes.push([]); } else c.scenes[c.scenes.length-1].push(b); }
  ch.forEach(c=>c.scenes=c.scenes.filter(s=>s.length));
  let sub=null; if(ch.length>1){ const f=ch[0].scenes; if(!f.length) ch.shift(); else if(f.length===1&&f[0].length===1&&f[0][0].t.split(/\s+/).length<=8){ sub=f[0][0]; ch.shift(); } }     // a word or two before the first chapter belong on the opening
  let n=0; ch.forEach(c=>{ if(c.title===null) return; n++; c.no=/^\s*(الفصل|المشهد|الجزء)\s/.test(c.title)?"":"الفصل "+(ORD[n-1]||n); });
  return {blocks,ch,sub};
}
/* where the sentences of a paragraph end. w: not a clean end («…», or a question that somebody then asks: «من؟» سأل دينيس), q: inside somebody's speech */
function sentences(t){ const out=[], re=/([.!؟?…]+)([»”"'’)\]]*)(\s+|$)/g; let m, from=0;
  while(m=re.exec(t)){ const end=m.index+m[0].length, w=(/(\S+)$/.exec(t.slice(from,m.index))||[""])[0];
    if(end<t.length&&m[1]==="."&&w.replace(/[«(\["]/g,"").length<2) continue;                                      // «د. خالد», «1. »
    const h=t.slice(0,end), open=(h.match(/«/g)||[]).length>(h.match(/»/g)||[]).length, nx=t[end]||"";
    out.push({from,end,w:/^(…|\.{2,})/.test(m[1])||!!m[2]&&nx!==""&&!/[«"(]/.test(nx),q:open}); from=end; }
  if(from<t.length) out.push({from,end:t.length,w:false,q:false});
  // a long sentence may go over to the next page at a comma, when the pages would not be equal otherwise (com)
  return out.flatMap(s=>{ if(s.end-s.from<64) return [s]; const r=[], c=/[،؛]\s+/g; let m, a=s.from; c.lastIndex=a+24; while((m=c.exec(t))&&m.index<s.end-24){ const e=m.index+m[0].length; if(e-a<24) continue; const h=t.slice(0,e); r.push({from:a,end:e,w:false,q:(h.match(/«/g)||[]).length>(h.match(/»/g)||[]).length,com:true}); a=e; } r.push({...s,from:a}); return r; }); }

/* ---- pages ---- */
const RG=document.createRange();
function paginate(book,ms,G){            // G: {line,gap,room, give: how far a gap may be stretched, book: beginnings move in} in px; ms: the unseen column, already in the right letters
  const P=[]; for(const c of book.ch) for(const s of c.scenes) for(const b of s){ if(!b.s) b.s=sentences(b.t); b.top=b===s[0]; P.push(b); }
  const lat=b=>b.t.length<70&&/[A-Za-z]/.test(b.t)&&!/[\u0621-\u06FF]/.test(b.t.replace(/[،؛؟]/g,"")), rtl=b=>(b.t.match(/[A-Za-z]/g)||[]).length<=(b.t.match(/[\u0621-\u06FF]/g)||[]).length;
  const max=Math.max(1,Math.floor(G.room/G.line+.02));
  const lay=list=>{ ms.textContent=""; const f=document.createDocumentFragment(), els=list.map(b=>{ b.lat=lat(b); b.dir=rtl(b)?"rtl":"ltr"; return b.s.map(s=>{ const p=document.createElement("p"); p.dir=b.dir; if(b.lat) p.className="lat"; else if(G.book&&s===b.s[0]&&!b.top) p.className="in"; p.textContent=b.t.slice(s.from).trimEnd(); f.appendChild(p); return p; }); }); ms.appendChild(f);
    list.forEach((b,k)=>{ b.L=els[k].map((p,i)=>{ const box=p.getBoundingClientRect(), n=p.firstChild, len=n.length, all=Math.max(1,Math.round(box.height/G.line)), r=[]; const lineAt=c=>{ RG.setStart(n,c); RG.setEnd(n,c+1); const q=RG.getClientRects(), z=q[q.length-1]; return z?Math.min(all,Math.max(1,Math.floor((z.top+z.height/2-box.top)/G.line)+1)):all; };
        for(let j=i;j<b.s.length;j++){ if(j===b.s.length-1){ r[j]=all; break; } let c=Math.min(len,b.s[j].end-b.s[i].from)-1; while(c>0&&/\s/.test(b.t[b.s[i].from+c])) c--; r[j]=lineAt(c); }
        b.at=b.at||[]; b.at[i]=lineAt; return r; }); }); };
  lay(P);
  // a sentence longer than a whole page (large letters, a phone on its side): cut at a comma, else between two words. Seldom, never silently wrong
  for(let turn=0;turn<12;turn++){ const long=P.filter(b=>b.s.some((s,i)=>b.L[i][i]>max)); if(!long.length) break;
    for(const b of long){ const i=b.s.findIndex((s,i)=>b.L[i][i]>max), s=b.s[i]; let best=0,word=0; for(let c=1;c<s.end-s.from-1;c++){ const ch=b.t[s.from+c]; if(ch!==" ") continue; if(b.at[i](c-1)>max) break; word=c+1; if(/[،؛:,;]/.test(b.t[s.from+c-1])) best=c+1; }
      const cut=best>word*.45?best:word; if(!cut) { b.L[i][i]=max; continue; } b.s=[...b.s.slice(0,i),{from:s.from,end:s.from+cut,w:true,q:true,mid:true},{...s,from:s.from+cut},...b.s.slice(i+1)]; }
    lay(long); }
  ms.textContent="";
  // each chapter as one row of sentences; a new scene inside it is a mark between two paragraphs (one line high)
  const C=book.ch.map(c=>{ const sc=c.scenes.flat(), brk=new Set(c.scenes.slice(1).map(s=>s[0])), U=[], full=[0], cuts=[0]; sc.forEach((b,p)=>{ b.s.forEach((s,i)=>U.push([p,i])); full[p+1]=full[p]+b.L[0][b.s.length-1]; cuts[p+1]=cuts[p]+(brk.has(b)?1:0); });
    const N=U.length, lines=(a,z)=>{ const [p,i]=U[a],[q,j]=U[z]; return p===q?sc[p].L[i][j]:sc[p].L[i][sc[p].s.length-1]+(full[q]-full[p+1])+sc[q].L[0][j]; };
    const marks=(a,z)=>cuts[U[z][0]+1]-cuts[U[a][0]+1]+(U[a][1]===0&&brk.has(sc[U[a][0]])?1:0), height=(a,z)=>{ const m=marks(a,z); return (lines(a,z)+m)*G.line+(U[z][0]-U[a][0]+m)*G.gap; };
    const end=z=>{ if(z===N-1) return 0; const [p,i]=U[z], b=sc[p], last=i===b.s.length-1;
      if(last){ const n=sc[p+1]; return brk.has(n)?30:/[:：]\s*$/.test(b.t)?90:/؟»?\s*$/.test(b.t)&&/^«/.test(n.t)&&n.t.split(/\s+/).length<5?7:0; }
      const s=b.s[i]; let c=s.com?26:5; if(b.L[0][i]===1) c+=10; if(b.L[i+1][b.s.length-1]===1) c+=14; if(s.q) c+=5; if(s.w) c+=14; if(s.mid) c+=60; return c; };
    return {c,sc,U,N,lines,marks,height,ends:U.map((_,z)=>end(z))}; });
  // what a page has less than the frame goes between its paragraphs and lines: up to «soft» nobody sees it, «most» is as far as it goes
  const give=(x,a,z,l,g)=>{ const m=x.marks(a,z); return l*(x.lines(a,z)+m-1)+(x.U[z][0]-x.U[a][0]+m)*G.give*g; }, soft=(x,a,z)=>6+give(x,a,z,.8,.55), most=(x,a,z)=>give(x,a,z,2,1.6);
  // every stretch that fits on a page, measured once: [beginning, height, soft, most …] for each end
  C.forEach(x=>{ x.fits=[]; for(let z=0;z<x.N;z++){ const l=[]; for(let a=z;a>=0;a--){ const h=x.height(a,z); if(h>G.room+.5&&a<z) break; l.push(a,h,soft(x,a,z),most(x,a,z)); } x.fits.push(l); } });
  // the best breaks of a chapter for a frame of this height
  const cutUp=(x,F)=>{ const {N,fits,ends}=x, best=new Float64Array(N+1).fill(Infinity), prev=new Int32Array(N+1); best[0]=0;
    for(let z=0;z<N;z++) for(let l=fits[z],k=0;k<l.length;k+=4){ const a=l[k], h=l[k+1]; if(h>F+.5&&a<z) break; if(best[a]===Infinity) continue;
      const miss=F-h, sf=l[k+2], mx=l[k+3], c=best[a]+(miss<0?60*(miss/G.line)**2:8*(Math.min(miss,mx)/sf)**2+(miss>mx?(z===N-1?35:60)*(miss-mx)/G.line:0))+ends[z]+1.2*(G.room-F)/G.line+1; if(c<best[z+1]){ best[z+1]=c; prev[z+1]=a; } }
    const cut=[]; for(let z=N;z>0;z=prev[z]) cut.unshift([prev[z],z-1]); return {cost:N?best[N]:0,cut}; };
  let F=G.room, won=null; for(let f=G.room;f>=G.room*.72;f-=G.line/4){ const r=C.map(x=>cutUp(x,f)), t=r.reduce((n,x)=>n+x.cost,0); if(!won||t<won.t-1e-6) won={t,r,F:f}; }
  F=0; won.r.forEach((r,k)=>r.cut.forEach(([a,z])=>F=Math.max(F,C[k].height(a,z)))); F=Math.min(F,G.room);        // the fullest page gives the frame
  const out=[]; out.frame=F;
  C.forEach((x,k)=>{ const {c,sc,U,height,lines,marks}=x; c.pages=[]; won.r[k].cut.forEach(([a,z],i)=>{ const parts=[]; for(let p=U[a][0];p<=U[z][0];p++){ const b=sc[p], i=p===U[a][0]?U[a][1]:0, j=p===U[z][0]?U[z][1]:b.s.length-1; parts.push({b,from:b.s[i].from,end:b.s[j].end,mark:i===0&&marks(a,z)>0&&c.scenes.some((s,n)=>n&&s[0]===b)}); }
      const h=height(a,z), miss=F-h, n=lines(a,z)+marks(a,z)-1, g=U[z][0]-U[a][0]+marks(a,z); let dl=0, dg=0;      // a page that has far less (the end of a chapter) keeps its shape
      if(miss>0&&miss<=most(x,a,z)+n){ if(!g) dl=+(miss/Math.max(1,n)).toFixed(2); else { dl=Math.min(2,Math.round(miss/(n+4*g))); while((miss-n*dl)/g>G.give*1.6&&dl<3) dl++; while(dl&&n*dl>miss) dl--; dg=(miss-n*dl)/g; } }
      c.pages.push({parts,first:i===0,at:[parts[0].b.i,parts[0].from],fill:h/G.room,dl,dg,miss}); }); out.push(...c.pages); });
  return out;
}

/* ---- the reader ---- */
function open(o){
  const host=o.host||document.body, root=document.createElement("div"); root.className="pgs"+(o.app?" app":"")+(o.flown?" flown":"")+(/Android/.test(navigator.userAgent)?" rest":""); root.setAttribute("role","dialog"); root.setAttribute("aria-label",o.story.title); root.dataset.ui="0"; root.dataset.card="1"; root.dataset.sheet="0";
  root.innerHTML=`<div class="pgm" aria-hidden="true"></div><div class="pgt" tabindex="0"></div><div class="pgf"><div><b></b><i></i></div><s></s></div><div class="pge l"></div><div class="pge r"></div>${o.onAa?'<button type="button" class="aa" aria-label="شكل القراءة">Aa</button>':""}
<div class="pgu"><button type="button" class="gls bk" aria-label="رجوع"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg></button>
<div class="gls ls" hidden></div><div class="gls bar"><button type="button" class="cl" aria-label="الفصول"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M20 6.5h.01M20 12h.01M20 17.5h.01M4 6.5h12M4 12h12M4 17.5h12"/></svg></button><p></p>${o.onAa?"":'<button type="button" class="z" data-z="-1" aria-label="أصغر" style="font-size:19px">أ</button><button type="button" class="z" data-z="1" aria-label="أكبر" style="font-size:31px">أ</button>'}</div></div>`;
  const q=s=>root.querySelector(s), T=q(".pgt"), ms=q(".pgm"), foot=q(".pgf"), book=read(o.text); host.appendChild(root);
  let L={theme:"dark",size:o.size??3,face:0,line:1,para:1,width:1,...o.look}, S=[], cur=0, mine=o.place||null, W=0, H=0, total=0, dead=false, timer=0, took=0; const chapters=book.ch.filter(c=>c.title!==null);
  // the room for the words on this screen. Bigger screens get larger letters and more air, never longer lines
  function room(){ W=root.clientWidth; H=root.clientHeight; const side=W>H&&H<560, wide=W>=1000&&!side, pad=W>=700&&!side&&!wide;
    const B=(pad||wide?[18,20,22,24.5,27,30.5,35]:[17,18.5,20,21.5,23.5,26,29])[L.size], F=+(B*[1,.96,.84][L.face]).toFixed(2), ln=Math.round(F*[1.8,1.96,2.06][L.face]*[.88,1,1.15][L.line]), gp=[0,Math.round(B*.56),Math.round(B*1.12)][L.para];     // the three typefaces brought to one apparent size
    const v={"--fs":F+"px","--ln":ln+"px","--gp":gp+"px","--ff":['"Scheherazade New","Amiri",serif','"Amiri",serif','"Noto Naskh Arabic","Amiri",serif'][L.face],"--col":Math.round(Math.min(W-2*(W<360?[32,24,16]:side?[96,70,44]:[46,32,20])[L.width],B*(wide?26:pad?24.5:side?27:26)*[.86,1,1.2][L.width]))+"px",
      "--top":Math.round(side?44:wide?Math.max(96,H*.15):Math.max(62,H*(pad?.125:.105)))+"px","--foot":Math.round(side?58:wide?Math.max(104,H*.16):Math.max(84,H*(pad?.13:.122)))+"px",
      "--shift":"0px","--t1":(side?38:wide?66:pad?60:44)+"px","--t2":(side?32:wide?50:pad?46:35)+"px","--t3":(wide||pad?21:17.5)+"px","--pb":Math.round(side?92:H*.12)+"px","--gb":Math.round(side?22:H*.095)+"px","--cv":Math.round(side?H*.34:Math.min(W*.66,H*.36,420))+"px"};
    v["--ta"]=parseFloat(v["--col"])/B>=13.8?"justify":"start";      // straight edges on both sides, but not with letters so large that holes would open between the words
    for(const k in v) root.style.setProperty(k,v[k]); return {line:ln,gap:gp,give:Math.max(gp,ln*.3),book:!gp,room:H-parseFloat(v["--top"])-parseFloat(v["--foot"])}; }
  const words=(p,head,book)=>p.parts.map((x,k)=>{ let t=x.b.t.slice(x.from,x.end).trimEnd(), h=E(t); if(k===0&&head){ const m=/^\S+/.exec(t); if(m) h=`<b>${E(m[0])}</b>${E(t.slice(m[0].length))}`; } return `${x.mark?"<i></i>":""}<p dir="${x.b.dir}"${x.b.lat?' class="lat"':book&&!x.b.top&&x.from===x.b.s[0].from?' class="in"':""}>${h}</p>`; }).join("");
  const card=(k,inner,go)=>`<section class="pgl pgk" data-k="${k}"><div class="pgi"><div class="pgz"></div><div class="pgw"><div class="pgc">${inner}<div class="go">${go}</div></div></div></div></section>`;
  function build(stay){ const t0=performance.now(), G=room(), st=o.story; S=[]; const h=[];
    const fr=paginate(book,ms,G).frame; root.style.setProperty("--down",Math.round((G.room-fr)*.45)+"px"); total=book.ch.reduce((n,c)=>n+c.pages.length,0);
    const go='<button type="button" class="gls" data-go>تابع</button>';
    h.push(card("open",`${st.cover?`<div class="pgv"${st.coverAt?` style="--at:${E(st.coverAt)}"`:""}><i><img src="${E(st.cover)}" alt="" class="${o.app?"stcover":""}${st.coverInvert?" inv":""}"></i></div>`:""}<h2>${E(st.title)}</h2>${book.sub?`<span>${E(book.sub.t)}</span>`:st.tag?`<span>${E(st.tag)}</span>`:""}`,go)); S.push({k:"open"});
    let n=0; book.ch.forEach((c,ci)=>{ if(c.title!==null){ h.push(card("intro",`${c.no?`<span class="no">${E(c.no)}</span>`:""}<h3>${E(c.title)}</h3>`,go)); S.push({k:"intro",c:ci,at:[c.at,0]}); }
      c.pages.forEach((p,i)=>{ n++; h.push(`<section class="pgl" aria-label="صفحة ${n} من ${total}"><div class="pgi"><div class="pgw"><article class="pgx"${p.dl||p.dg?` style="--dl:${p.dl}px;--dg:${p.dg.toFixed(2)}px"`:""}>${words(p,p.first,G.book)}</article></div></div></section>`); S.push({k:"page",c:ci,i,n,p,at:p.at}); }); });
    h.push(card("end",`<h3>تمّت</h3>`,'<button type="button" class="gls" data-again>من البداية</button><button type="button" class="gls" data-close>رجوع</button>')); S.push({k:"end"});
    ruler=width(); const i=stay?where(stay):-1, n0=stay&&stay.k!=="page"?stay.el:null;
    if(n0){ [...T.children].forEach(x=>x!==n0&&x.remove()); n0.insertAdjacentHTML("beforebegin",h.slice(i+1).reverse().join("")); n0.insertAdjacentHTML("afterend",h.slice(0,i).reverse().join("")); } else T.innerHTML=h.reverse().join(""); mid=-1; q(".pgf s").innerHTML=book.ch.map(c=>`<u style="flex-grow:${c.pages.length}"></u>`).join(""); q(".cl").hidden=chapters.length<2; q(".bar").classList.toggle("few",!!o.onAa&&chapters.length<2); took=performance.now()-t0; }
  const el=i=>T.children[S.length-1-i], jump=i=>{ T.scrollLeft=(S.length-1-i)*W; };     // the next page lies to the left
  let eye=0, mid=-1, ruler=0, far=1; const near=i=>{ if(i===mid) return; mid=i; S.forEach((_,k)=>el(k).classList.toggle("nr",Math.abs(k-i)<=far)); };      // while the story opens only the next page is drawn, then two each way
  const wide=setTimeout(()=>{ far=2; if(!dead&&mid>=0){ const i=mid; mid=-1; near(i); } },2800);
  // the page a place is on
  function find(at){ let r=0; S.forEach((s,i)=>{ if(s.at&&(s.at[0]<at[0]||s.at[0]===at[0]&&s.at[1]<=at[1])) r=i; }); return r; }
  function arrive(i,quiet){ if(dead) return; const was=cur, s=S[i]; cur=i; S.forEach((_,k)=>{ const x=el(k); if(k!==i&&x.classList.contains("on")){ x.classList.remove("on"); x.classList.add("seen"); } x.toggleAttribute("inert",k!==i); }); el(i).classList.add("on");
    near(i); root.dataset.card=s.k==="page"?"0":"1"; const c=book.ch[s.c];
    if(s.k==="page"){ q(".pgf b").textContent=c.title===null?o.story.title:c.title; q(".pgf i").textContent=s.n+" / "+total; }
    [...q(".pgf s").children].forEach((u,k)=>{ const done=s.k==="end"||s.c!==undefined&&k<s.c?1:s.k==="page"&&k===s.c?(s.i+1)/book.ch[k].pages.length:0; u.style.setProperty("--p",done); });
    q(".bar p").textContent=s.k==="page"?`صفحة ${s.n} من ${total}`:""; clearTimeout(timer); foot.classList.add("up"); timer=setTimeout(()=>foot.classList.remove("up"),quiet?2600:1700);
    // a browser that reckons the dissolve wrongly does without it: a page at rest has to be there. Looked at twice, a page that was not drawn before needs a moment
    clearTimeout(eye); let n=0; const look=()=>{ if(dead||run||cur!==i||!W||Math.abs(T.scrollLeft-(S.length-1-i)*W)>=2||root.classList.contains("plain")||+getComputedStyle(el(i).firstElementChild).opacity>=.9) return; if(n++) root.classList.add("plain"); else eye=setTimeout(look,60); }; eye=setTimeout(look,40);
    if(!quiet||!mine||s.k!=="page") mine=s.at||null;                                                                                        // turning the phone or changing the letters does not move the reader
    const before=book.ch.slice(0,s.c).reduce((n,x)=>n+x.pages.length,0);
    if(o.onPlace) o.onPlace(s.k==="open"?null:s.k==="end"?[1e9,0]:mine,s.k==="end"?1:s.n?s.n/total:0,{kind:s.k,read:s.k==="end"?1:s.k==="page"?(s.n-.5)/total:s.k==="intro"?before/total:0,quiet:!!quiet}); if(was!==i){ ui(false); tell(i); } }
  let hint=!!o.hint, tip=null, tipT=0; const quietTip=()=>{ clearTimeout(tipT); if(tip) tip.classList.remove("on"); }, learnt=()=>{ if(!hint) return; hint=false; quietTip(); if(o.onHint) o.onHint(); };
  function tell(i){ quietTip(); if(!hint||S[i].k!=="page") return; tipT=setTimeout(()=>{ if(dead||!hint) return; if(!tip){ tip=document.createElement("div"); tip.className="gls tip"; tip.setAttribute("role","status"); tip.textContent=matchMedia("(hover:hover) and (pointer:fine)").matches?"السهم اليسار، أو اضغط يسار الصفحة":"اسحب لليمين، أو اضغط يسار الشاشة"; root.appendChild(tip); tip.getBoundingClientRect(); } tip.classList.add("on"); tipT=setTimeout(quietTip,7000); },1100); }
  // a tap, a key: the page goes, the next is there. Between a title and the words it takes its time, like a dissolve
  let run=null;
  function turn(d){ const to=(run?run.to:cur)+d; if(to<0||to>=S.length) return false; const from=run?run.to:cur; if(S[from].k==="page") learnt(); if(run) run.skip(); ui(false);
    const slow=S[from].k!=="page"||S[to].k!=="page", a=el(from).querySelector(".pgw"), z=el(to).querySelector(".pgw"), dx=W<700?16:22;
    near(to); if(calm()){ jump(to); arrive(to); return true; }
    const out=slow?(S[from].k==="page"?420:300):120, dark=slow&&S[to].k!=="page"?160:0, inn=slow?(S[to].k==="page"?760:1):300, sg=slow?0:d*dx;
    const A=a.animate([{opacity:1,transform:"none"},{opacity:0,transform:`translateX(${sg}px)`}],{duration:out,easing:"cubic-bezier(.4,0,1,1)",fill:"forwards"}); let Z=null, done=false, tm=0;
    const land=()=>{ if(done) return; done=true; clearTimeout(tm); jump(to); arrive(to); A.cancel(); if(run===me) run=null; };
    const me={to,skip:()=>{ land(); if(Z) Z.cancel(); }}; run=me;
    A.finished.then(()=>{ if(done) return; tm=setTimeout(()=>{ if(done) return; Z=z.animate([{opacity:0,transform:`translateX(${-sg}px)`},{opacity:1,transform:"none"}],{duration:inn,easing:"cubic-bezier(.16,.8,.3,1)",fill:"backwards"}); land(); },dark); }).catch(()=>{}); return true; }
  const next=()=>turn(1), prev=()=>turn(-1);
  // the finger: the phone moves the row by itself; here only where it came to rest
  let rest=0; let ready=false; const settle=()=>{ clearTimeout(rest); if(dead||run||!W||!ready) return; const i=Math.min(S.length-1,Math.max(0,S.length-1-Math.round(T.scrollLeft/W))); if(i!==cur&&Math.abs(T.scrollLeft-(S.length-1-i)*W)<2){ learnt(); arrive(i); } };      // a finger that rests half way has not arrived
  T.addEventListener("scroll",()=>{ if(W) near(Math.min(S.length-1,Math.max(0,S.length-1-Math.round(T.scrollLeft/W)))); clearTimeout(rest); rest=setTimeout(settle,110); },{passive:true}); T.addEventListener("scrollend",settle);
  function ui(on){ root.dataset.ui=on?"1":"0"; q(".ls").hidden=true; const z=root.querySelectorAll("[data-z]"); if(z[0]){ z[0].disabled=L.size<=0; z[1].disabled=L.size>=6; } }
  function go(i,slow){ if(i===cur) return ui(false); if(run) run.skip(); ui(false); if(calm()){ jump(i); return arrive(i); } const a=T.animate([{opacity:1},{opacity:0}],{duration:240,fill:"forwards"}); a.finished.then(()=>{ near(i); jump(i); arrive(i); a.cancel(); T.animate([{opacity:0},{opacity:1}],{duration:420}); }).catch(()=>{}); }
  root.addEventListener("click",e=>{ const b=e.target.closest("button"); if(b){ if("go" in b.dataset) next(); else if("again" in b.dataset) go(0); else if("close" in b.dataset||b.classList.contains("bk")) close(); else if(b.classList.contains("aa")) o.onAa(); else if(b.dataset.z) resize(L.size+ +b.dataset.z); else if(b.classList.contains("cl")) list(); else if(b.dataset.c) go(+b.dataset.c); return; }
    if(e.target.closest(".bar,.ls")) return; const x=(e.clientX-root.getBoundingClientRect().left)/W; if(x<.35) next(); else if(x>.65) prev()||ui(root.dataset.ui!=="1"); else ui(root.dataset.ui!=="1"); });
  root.addEventListener("pointermove",e=>{ if(e.pointerType!=="mouse") return; const x=e.clientX/W, a=e.target.closest("button,.bar,.ls")?"":x<.35?"l":x>.65?"r":""; if(root.dataset.at!==a) root.dataset.at=a; },{passive:true});
  root.querySelectorAll(".pge").forEach(g=>{ let x0=0,done=false; g.addEventListener("touchstart",e=>{ e.preventDefault(); x0=e.touches[0].clientX; done=false; },{passive:false}); g.addEventListener("touchmove",e=>{ const d=e.touches[0].clientX-x0; if(!done&&Math.abs(d)>26){ done=true; d>0?next():prev(); } },{passive:true}); g.addEventListener("touchend",()=>{ if(!done) g.classList.contains("l")?next():prev(); }); });
  let acc=0, hush=0; root.addEventListener("wheel",e=>{ if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.target.closest(".ls")) return; const t=performance.now(); if(t<hush){ hush=Math.max(hush,t+90); return; } acc+=e.deltaY; if(Math.abs(acc)>40){ acc>0?next():prev(); acc=0; hush=t+420; } },{passive:true});
  const key=e=>{ if(dead||e.metaKey||e.ctrlKey||e.altKey) return; const k=e.key, f=/^(ArrowLeft|PageDown|Enter)$/.test(k)||k===" "&&!e.shiftKey, b=/^(ArrowRight|PageUp)$/.test(k)||k===" "&&e.shiftKey;
    if((k==="Enter"||k===" ")&&document.activeElement&&document.activeElement.closest(".pgu")) return; if(f){ e.preventDefault(); next(); } else if(b){ e.preventDefault(); prev(); } else if(k==="Home") go(0); else if(k==="End") go(S.length-1); else if(k==="Escape"){ if(root.dataset.ui==="1") ui(false); else close(); } }; addEventListener("keydown",key);
  function list(){ const l=q(".ls"); if(!l.hidden){ l.hidden=true; return; } l.innerHTML=S.map((s,i)=>s.k==="intro"?`<button type="button" data-c="${i}" aria-current="${S[cur].c===s.c}">${book.ch[s.c].no?`<small>${E(book.ch[s.c].no)}</small>`:""}${E(book.ch[s.c].title)}</button>`:"").join(""); l.hidden=false; }
  // other letters, another screen, the phone turned: new pages, the same words
  const where=x=>x.k==="page"?find(x.at):x.k==="intro"?S.findIndex(y=>y.k==="intro"&&y.c===x.c):x.k==="end"?S.length-1:0;
  function again(){ if(run) run.skip(); const u=root.dataset.ui, s=S[cur], stay={k:s.k,c:s.c,at:s.k==="page"?mine||s.at:null,el:el(cur)}; build(stay); const i=where(stay); jump(i); cur=-1; if(s.k==="page") el(i).classList.add("seen"); arrive(i,true); if(u==="1") ui(true); }
  // the typeface came later than the pages (the first time on a device): new pages in its letters, or they would not be equal
  const width=()=>{ ms.innerHTML='<p style="display:inline-block;white-space:nowrap">كانت هذه قضيته الأولى، فكان أول الواصلين</p>'; const w=ms.firstChild.getBoundingClientRect().width; ms.textContent=""; return w; };
  const came=()=>{ if(!dead&&S.length&&Math.abs(width()-ruler)>.5) again(); }; if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener("loadingdone",came);
  const asks=[300,900,2000,4000,8000].map(ms=>setTimeout(came,ms));      // Safari does not say when a typeface has come: it is looked at a few times
  function resize(n){ if(n<0||n>6||n===L.size) return; L={...L,size:n}; again(); ui(true); if(o.onSize) o.onSize(n); }
  // other options: another ground is only another colour, all else means new pages with the same words
  function look(l){ const was=L; L={...L,...l}; root.dataset.theme=L.theme; if(S.length&&["size","face","line","para","width"].some(k=>was[k]!==L[k])) again(); }
  let rt=0; const ro=new ResizeObserver(()=>{ if(!S.length||root.clientWidth===W&&root.clientHeight===H) return; clearTimeout(rt); if(Math.abs(root.clientWidth-W)>2){ jump(cur); } rt=setTimeout(()=>{ if(!dead) again(); },90); });
  function dispose(){ if(dead) return; dead=true; clearTimeout(timer); clearTimeout(rest); clearTimeout(rt); clearTimeout(eye); clearTimeout(tipT); clearTimeout(wide); asks.forEach(clearTimeout); ro.disconnect(); removeEventListener("keydown",key); if(document.fonts&&document.fonts.removeEventListener) document.fonts.removeEventListener("loadingdone",came); }      // stops listening; the page itself stays until it is taken away
  function close(){ if(o.onBack) return o.onBack(); if(dead) return; dispose(); const end=()=>{ root.remove(); if(o.onClose) o.onClose(); }; if(calm()) return end(); root.animate([{opacity:1},{opacity:0}],{duration:260,fill:"forwards"}).finished.then(end,end); }
  root.dataset.theme=L.theme; build(); const at=o.place?find(o.place):0; jump(at); requestAnimationFrame(()=>{ if(dead) return; if(at) el(at).classList.add("seen"); cur=-1; arrive(at,true); ready=true; ro.observe(root); try{ T.focus({preventScroll:true}); }catch(e){} });
  if(!calm()&&!o.quiet) root.animate([{opacity:0},{opacity:1}],{duration:420,easing:"ease-out"});
  return {root,dispose,next,prev,close,again,go,resize,look,ui,get info(){ return {cur,kind:S[cur]&&S[cur].k,slides:S.length,total,took,at:S[cur]&&S[cur].at,size:L.size,look:L,W,H}; },slides:()=>S,book};
}
return {open,read,sentences,paginate};
})();
