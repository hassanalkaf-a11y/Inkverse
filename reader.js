/* Plũme: the reader (Dec 28, 2026). A page of a book: nothing on it but the text. A tap brings Plũme's glass, reading on sends it away.
   It lives inside #reader (class "nr") and leans on what the app already has around a story: loading, the cover's flight from the card and
   back, the browser's Back, refresh, sync. index.html calls:
     head(el,b)        the opening page: cover, title
     body(el,b,text)   the story
     look()            the reader's settings (state["~look"], so they follow the account)
     go(s)             to the saved place        moved()  the page was scrolled        end()  the story is being closed
     font()            the story's typeface is here (or has taken too long)
     cover()           the cover on the page, for its flight from the card and back
   Every story opens in pages.js: chapters like title cards, and pages that turn sideways (the owner's word: no scrolling down), with the options
   (#nrs: ground, letters, lines, paragraphs, width) from here. The page of a
   book below, read by scrolling, waits as the backup: when pages.js cannot be had, or for a story with "scroll" in books.json (none so far).
   A place is a character, not a share of the page's height: s.at = [block, character, px from the top edge, the s.scroll it was saved with].
   s.scroll and s.progress go on being written as before: the library, the other devices and the old reader read them. */
window.plumeReader=(()=>{
const PAGES="pages.js?v=10";
const $=id=>document.getElementById(id), RD=$("reader"), S=$("rStage"), wait=ms=>new Promise(r=>setTimeout(r,ms));
const PAPER={paper:"#FAF7F0",sepia:"#ECDEC3",dark:"#120F18"}, FACE=["sch","ami","nas"], FAM={sch:"Scheherazade New",ami:"Amiri",nas:"Noto Naskh Arabic"};
const css=document.createElement("style"); css.id="nrcss"; css.textContent=`
#reader.nr{--nf:"Scheherazade New";--nk:1;--nh:1.8;--ns:21.5px;--nl:1;--nm:30px;--nc:620px;--rbg:var(--nb);color:var(--ni);-webkit-text-size-adjust:100%;text-size-adjust:100%}
#reader.nr:not(.enter,.leave){background:var(--nb);transition:background-color .35s ease}
#reader.nr:is(.enter,.leave){background:transparent}
#reader.nr :is(.rbar,.rprog,.rdock,.rfade){display:none!important}
/* in pages: the ground in three colours; of the controls below only the options (pages.js has a bar of its own) */
#reader.nr[data-way=pages][data-theme=dark]{--nb:#0B0911;--nq:#9389A6;--nn:rgba(189,165,234,.15);--rbg:radial-gradient(120% 78% at 50% 40%,#15111F 0,#0B0911 62%,#07060B 100%) #0B0911}
#reader.nr[data-way=pages][data-theme=paper]{--rbg:radial-gradient(120% 78% at 50% 40%,#FFFEFC 0,#FBF8F2 62%,#F5F0E6 100%) #FAF7F0}
#reader.nr[data-way=pages][data-theme=sepia]{--rbg:radial-gradient(120% 78% at 50% 40%,#F1E5CE 0,#ECDEC3 62%,#E4D3B4 100%) #ECDEC3}
#reader.nr[data-way=pages]:not(.enter,.leave){background:var(--rbg)}
#reader.nr[data-way=pages] :is(.nsc,.nti,.ngl:not(#nrs)){display:none}
#reader.nr[data-way=pages] #nrs{z-index:6}
#reader.nr .npb{position:absolute;inset:0;z-index:3;pointer-events:none}      /* the old ground, going */
#reader.nr.leave>.pgs{animation:rbFadeOut .2s var(--ease-exit) both}
/* three papers, one ink: Plũme's violet */
#reader.nr,#reader.nr[data-theme=paper]{--nb:#FAF7F0;--ni:#241D2F;--nq:#6B6276;--na:#573B8C;--nn:rgba(87,59,140,.15);--g1:rgba(247,241,255,.66);--g2:rgba(226,214,248,.52);--r1:rgba(255,255,255,.95);--r2:rgba(120,90,180,.26);--sd:rgba(72,46,118,.20);--nu:#43306B;--nv:#6F6088;--no:rgba(118,82,190,.17);--kn:rgba(255,255,255,.78)}
#reader.nr[data-theme=sepia]{--nb:#ECDEC3;--ni:#38271C;--nq:#6E5642;--na:#713B60;--nn:rgba(113,59,96,.17);--g1:rgba(236,226,248,.76);--g2:rgba(212,196,234,.66);--r1:rgba(255,252,250,.94);--r2:rgba(112,72,140,.28);--sd:rgba(74,44,66,.22);--nu:#4C2F5C;--nv:#6E5673;--no:rgba(118,72,146,.18);--kn:rgba(255,251,250,.70)}
#reader.nr[data-theme=dark]{--nb:#120F18;--ni:#D8D1E2;--nq:#978EA8;--na:#BDA5EA;--nn:rgba(189,165,234,.15);--g1:rgba(74,54,114,.56);--g2:rgba(38,27,60,.62);--r1:rgba(238,230,255,.62);--r2:rgba(200,180,240,.14);--sd:rgba(0,0,0,.5);--nu:#EDE6FA;--nv:#AFA4C4;--no:rgba(176,140,240,.30);--kn:rgba(255,255,255,.10)}
#reader.nr[data-face=ami]{--nf:"Amiri";--nk:.96;--nh:1.96}
#reader.nr[data-face=nas]{--nf:"Noto Naskh Arabic";--nk:.84;--nh:2.06}
#reader.nr[data-size="0"]{--ns:17px}#reader.nr[data-size="1"]{--ns:18.5px}#reader.nr[data-size="2"]{--ns:20px}#reader.nr[data-size="4"]{--ns:23.5px}#reader.nr[data-size="5"]{--ns:26px}#reader.nr[data-size="6"]{--ns:29px}
#reader.nr[data-line="0"]{--nl:.88}#reader.nr[data-line="2"]{--nl:1.15}
#reader.nr[data-width="0"]{--nm:46px;--nc:540px}#reader.nr[data-width="2"]{--nm:18px;--nc:740px}
/* the page */
#reader.nr .rstage{display:block!important;position:absolute;inset:0;padding:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:manipulation}
#reader.nr .rstage::-webkit-scrollbar{display:none}
#reader.nr .rtext{width:auto;max-width:calc(var(--nc) + 2*var(--nm));margin:0 auto;padding:0 var(--nm);font-family:var(--nf),"Amiri",serif;font-size:calc(var(--ns)*var(--nk));line-height:calc(var(--nh)*var(--nl));color:var(--ni);transition:color .35s ease;-webkit-font-smoothing:antialiased}
/* the opening page */
#reader.nr .sthead{margin:0;padding:calc(76px + env(safe-area-inset-top)) 0 40px;border:0;text-align:center;font-size:21.5px}
#reader.nr .ncv{width:252px;height:252px;margin:0 auto 18px;overflow:hidden;-webkit-mask-image:radial-gradient(closest-side,#000 66%,transparent 100%);mask-image:radial-gradient(closest-side,#000 66%,transparent 100%)}
#reader.nr .nlv{width:100%;height:100%;animation:nrAlive 17s ease-in-out infinite alternate}
#reader.nr:is(.prep,.enter,.leave) .nlv{animation-play-state:paused}
#reader.nr .nlv.still{animation:none}   /* off the screen: no animation at all, so reading costs nothing */
#reader.nr .ncv .stcover{display:block;width:100%;height:100%;max-width:none;margin:0;object-fit:cover;object-position:var(--at,50% 50%);filter:none;-webkit-mask-image:none;mask-image:none}
#reader.nr[data-theme=dark] .ncv .stcover{filter:brightness(.88) saturate(.92)}
#reader.nr[data-theme=dark] .ncv .stcover.inv{filter:invert(1) brightness(.86)}
#reader.nr:not([data-theme=dark]) .ncv:has(.inv){mix-blend-mode:multiply}
@keyframes nrAlive{from{transform:scale(1)}to{transform:scale(1.075) translate(-1.4%,-1.1%)}}
#reader.nr .sthead h1{margin:0;font-family:"Scheherazade New","Amiri",serif;font-size:43px;line-height:1.3;font-weight:700;color:var(--na);text-shadow:none}
#reader.nr .sthead .nab{margin:2px 0 0;text-align:inherit;font-family:"Scheherazade New","Amiri",serif;font-size:18px;line-height:1.6;color:var(--nq)}
/* the text: nothing in it moves */
#reader.nr .rtext p{margin:0;font:inherit;line-height:inherit;text-align:start;text-wrap:pretty;hanging-punctuation:first;overflow-wrap:break-word}
#reader.nr[data-para="0"] .stbody p+p{text-indent:1.5em}
#reader.nr[data-para="1"] .stbody>*+p{margin-top:.52em}
#reader.nr[data-para="2"] .stbody>*+p{margin-top:1.15em}
#reader.nr .stbody .nrb{color:var(--na)}
#reader.nr .stbody h2{margin:3.2em 0 .8em;font-size:1.5em;line-height:1.4;font-weight:700;text-align:start;color:var(--na)}
#reader.nr .stbody h2:first-child{margin-top:.3em}
#reader.nr[data-para] .stbody h2+p{margin-top:0;text-indent:0}
#reader.nr .stbody .stbreak{display:flex;justify-content:center;gap:9px;margin:0;padding:1.7em 0;font-size:inherit;line-height:1}
#reader.nr .stbreak i{width:6px;height:6px;background:var(--na);transform:rotate(45deg)}
#reader.nr[data-para] .stbody .stbreak+p{margin-top:0;text-indent:0}
#reader.nr[data-para] .stbody p.stclue{margin:1.1em 0;text-align:center;text-indent:0;font-family:"Cormorant Garamond",Georgia,serif;font-size:1.12em;line-height:1.5;letter-spacing:.05em;color:var(--na)}
#reader.nr .stbody .stend{margin:0;padding:52px 0 calc(150px + env(safe-area-inset-bottom));font-family:"Scheherazade New","Amiri",serif;font-size:25px;line-height:1.5;letter-spacing:0;color:var(--na)}
#reader.nr .stskel i{background:var(--nn)}
#reader.nr .rload{padding:40px 0;color:var(--nq);font-family:inherit}
/* what the text sinks into while the controls are there */
#reader.nr .nsc{position:absolute;left:0;right:0;z-index:2;pointer-events:none}
#reader.nr .nst{top:0;height:calc(128px + env(safe-area-inset-top));background:linear-gradient(180deg,var(--nb) 46%,transparent)}
#reader.nr .nsb{bottom:0;height:calc(156px + env(safe-area-inset-bottom)*.7);background:linear-gradient(0deg,var(--nb) 40%,transparent)}
#reader.nr .nti{position:absolute;z-index:3;top:calc(12px + env(safe-area-inset-top));left:74px;right:74px;height:48px;line-height:48px;text-align:center;font-family:"Scheherazade New","Amiri",serif;font-size:20px;color:var(--na);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
/* Plũme's glass */
#reader.nr .ngl{position:absolute;z-index:4;isolation:isolate;background:linear-gradient(180deg,var(--g1),var(--g2));-webkit-backdrop-filter:blur(22px) saturate(170%);backdrop-filter:blur(22px) saturate(170%);box-shadow:0 14px 38px var(--sd),0 2px 8px var(--sd);color:var(--nu);font-family:var(--ui)}
#reader.nr .ngl::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;background:linear-gradient(135deg,var(--r1),var(--r2) 42%,var(--r2) 60%,var(--r1));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
#reader.nr .ngl button{position:relative;font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .16s ease,opacity .16s ease}
#reader.nr .ngl button:active{transform:scale(.94)}
#reader.nr .ngl button:focus-visible{outline:2px solid var(--na);outline-offset:2px}
#reader.nr .ngl button:disabled{opacity:.34;cursor:default;transform:none}
#reader.nr .nbk{top:calc(12px + env(safe-area-inset-top));right:16px;width:48px;height:48px;border-radius:50%}
#reader.nr .nbk button{width:48px;height:48px;display:grid;place-items:center}
#reader.nr .nba{left:16px;right:16px;bottom:max(16px,calc(env(safe-area-inset-bottom) - 6px));height:62px;border-radius:31px;display:flex;align-items:center;padding:0 7px}
#reader.nr .nba button{height:48px;min-width:52px;display:flex;align-items:center;justify-content:center}
#reader.nr .nba button[hidden]{display:none}
#reader.nr .nba .naa{width:58px;font:600 21px/1 Georgia,"Times New Roman",serif;direction:ltr}
#reader.nr .naa small{font-size:15px}
#reader.nr .npr{flex:1;min-width:0;display:flex;align-items:center;gap:13px;padding:0 15px;direction:rtl}
#reader.nr .npr b{min-width:40px;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
#reader.nr .npr s{flex:1;height:3px;border-radius:3px;background:var(--no);overflow:hidden}
#reader.nr .npr s i{display:block;height:100%;border-radius:3px;background:var(--na);transform-origin:100% 50%}
#reader.nr .nsh{left:10px;right:10px;bottom:max(10px,calc(env(safe-area-inset-bottom) - 16px));border-radius:34px;padding:16px;direction:rtl}
#reader.nr .nth{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#reader.nr .nth button{height:68px;border-radius:20px;font:400 24px/68px "Scheherazade New","Amiri",serif;box-shadow:inset 0 0 0 1px rgba(90,60,140,.18)}
#reader.nr .nth button[aria-pressed=true]{box-shadow:0 0 0 2.5px var(--na)}
#reader.nr .nth [data-v=paper]{background:#FAF7F0;color:#241D2F}#reader.nr .nth [data-v=sepia]{background:#ECDEC3;color:#38271C}#reader.nr .nth [data-v=dark]{background:#120F18;color:#D8D1E2}
#reader.nr .nsz{display:flex;align-items:center;margin-top:12px;height:52px;border-radius:26px;background:var(--kn)}
#reader.nr .nsz button{width:64px;height:52px;font-family:"Scheherazade New","Amiri",serif;line-height:1}
#reader.nr .nsz div{flex:1;display:flex;justify-content:space-between;align-items:center;padding:0 6px}
#reader.nr .nsz i{width:5px;height:5px;border-radius:50%;background:var(--nv);opacity:.42;transition:transform .2s ease,opacity .2s ease,background-color .2s ease}
#reader.nr .nsz i.on{background:var(--na);opacity:1;transform:scale(2.6)}
#reader.nr .nsg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);height:48px;padding:4px;border-radius:24px;background:var(--kn)}
#reader.nr .nsg button{border-radius:20px;height:40px;display:grid;place-items:center;line-height:1}
#reader.nr .nsg button[aria-pressed=true]{background:var(--no);box-shadow:inset 0 0 0 1px var(--r2)}
#reader.nr .nfc{margin-top:12px}
#reader.nr .nro{display:flex;align-items:center;justify-content:space-between;margin-top:9px;padding-right:8px;font-size:14.5px;font-weight:500}
#reader.nr .nro .nsg{width:186px}
#reader.nr .nmore{display:block;width:100%;height:44px;margin-top:6px!important;font-size:14.5px;font-weight:500}
#reader.nr .nsh:not([data-more="1"]) .nro,#reader.nr .nsh[data-more="1"] .nmore{display:none}
#reader.nr .nhd{padding:4px 10px 10px;font:700 22px/1.35 "Scheherazade New","Amiri",serif}
#reader.nr .nls{max-height:52vh;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
#reader.nr .nls button{display:flex;width:100%;min-height:54px;align-items:center;justify-content:space-between;gap:14px;padding:8px 14px!important;border-radius:18px;text-align:start}
#reader.nr .nls b{font:400 21px/1.35 "Scheherazade New","Amiri",serif}
#reader.nr .nls span{flex:none;font-size:13px;color:var(--nv)}
#reader.nr .nls [aria-current=true]{background:var(--no)}#reader.nr .nls [aria-current=true] b{font-weight:700}
#reader.nr{white-space:normal}#reader.nr b{margin:0}      /* an iPad's page carries the class of the app's tabs */
#reader.nr .nhi{left:50%;bottom:max(26px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:13px 20px;border-radius:999px;font-size:14px;font-weight:500;line-height:1.3;white-space:nowrap;pointer-events:none}
/* coming and going: opacity and transform only, and out of the drawing altogether when away */
#reader.nr :is(.nsc,.nti,.ngl){transition:opacity .26s ease,transform .36s cubic-bezier(.22,1,.36,1),visibility 0s linear 0s}
#reader.nr:not([data-ui="1"]) :is(.nsc,.nti,.nba),#reader.nr:not([data-ui="1"]) .nbk:not(.top),#reader.nr:not([data-sheet=""]) .nba,#reader.nr:not([data-sheet=aa]) #nrs,#reader.nr:not([data-sheet=ch]) #nrc,#reader.nr .nhi:not(.on),#reader.nr:is(.prep,.leave) :is(.nsc,.nti,.ngl){opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s ease,transform .26s ease,visibility 0s linear .26s}
#reader.nr:not([data-ui="1"]) .nbk:not(.top){transform:translateY(-10px)}
#reader.nr:not([data-ui="1"]) .nba,#reader.nr:not([data-sheet=""]) .nba{transform:translateY(14px)}
#reader.nr:not([data-sheet=aa]) #nrs,#reader.nr:not([data-sheet=ch]) #nrc{transform:translateY(44px)}
/* a chapter further on: the page goes out and comes back there, nothing races past */
#reader.nr .rtext.nfade{opacity:0;transition:opacity .16s ease}
#reader.nr .rtext.nback{transition:opacity .24s ease}
/* a tablet */
@media (min-width:700px){
#reader.nr{--ns:24px;--nm:40px}
#reader.nr[data-size="0"]{--ns:18px}#reader.nr[data-size="1"]{--ns:20px}#reader.nr[data-size="2"]{--ns:22px}#reader.nr[data-size="4"]{--ns:26.5px}#reader.nr[data-size="5"]{--ns:30px}#reader.nr[data-size="6"]{--ns:34px}
#reader.nr .stbody p:not(.stclue){text-align:justify;text-justify:inter-word;text-wrap:wrap}
#reader.nr .sthead{padding:calc(104px + env(safe-area-inset-top)) 0 56px}
#reader.nr .ncv{width:340px;height:340px;margin-bottom:24px}
#reader.nr .sthead h1{font-size:58px}#reader.nr .sthead .nab{font-size:21px}
#reader.nr :is(.nba,.nsh){left:50%;right:auto;width:440px;margin-left:-220px}
#reader.nr :is(.nba,.nsh){bottom:calc(30px + env(safe-area-inset-bottom))}
#reader.nr .nbk{top:calc(24px + env(safe-area-inset-top));right:26px}#reader.nr .nti{top:calc(24px + env(safe-area-inset-top))}
}
/* a wide screen, or a phone on its side: title and text share one right edge, the cover stands beside them */
@media (min-width:1100px),(min-width:640px) and (max-height:500px){
#reader.nr .sthead{display:grid;grid-template-columns:minmax(0,1fr) var(--nw,380px);grid-template-rows:1fr auto auto 1fr;column-gap:20px;text-align:start;padding:calc(64px + env(safe-area-inset-top)) 0 48px;margin-left:calc(-1*var(--nx,130px))}
#reader.nr .ncv{grid-column:2;grid-row:1 / span 4;width:var(--nw,380px);height:var(--nw,380px);margin:0}
#reader.nr .sthead h1{grid-row:2;grid-column:1;font-size:66px}#reader.nr .sthead .nab{grid-row:3;grid-column:1}
}
@media (min-width:1100px){#reader.nr .nsh{left:34px;margin-left:0;width:372px}}
/* in pages on a wide screen: under the two letters that open them */
@media (min-width:1100px) and (min-height:560px){#reader.nr[data-way=pages] #nrs{top:calc(78px + env(safe-area-inset-top));bottom:auto;left:28px}#reader.nr[data-way=pages]:not([data-sheet=aa]) #nrs{transform:translateY(-14px)}}
@media (min-width:640px) and (max-height:500px){
#reader.nr{--nw:210px;--nx:0px;--ns:21.5px}
#reader.nr .sthead{padding:calc(26px + env(safe-area-inset-top)) 0 26px}#reader.nr .sthead h1{font-size:46px}
#reader.nr :is(.nba,.nsh){left:50%;right:auto;width:400px;margin-left:-200px;bottom:calc(10px + env(safe-area-inset-bottom))}
#reader.nr .nsh{max-height:calc(100% - 20px);overflow-y:auto;scrollbar-width:none}
}
@media (prefers-reduced-motion:reduce){#reader.nr .nlv{animation:none}}
`; document.head.appendChild(css);

/* ---- the controls ---- */
const line=(v)=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="${v.map(([y,x,w])=>`M${x} ${y}h${w}`).join("")}"/></svg>`;
const ROWS=[["line","المسافة بين السطور",["متقاربة","مريحة","متباعدة"],[[8,12,16],[6.5,12,17.5],[4.5,12,19.5]].map(a=>line(a.map(y=>[y,4,16])))],
["para","المسافة بين الفقرات",["مثل الكتاب","مريحة","واسعة"],[[[6,4,13],[10,4,16],[14,4,13],[18,4,16]],[[5,4,16],[9,8,12],[15,4,16],[19,8,12]],[[4,4,16],[7.6,8,12],[16.4,4,16],[20,8,12]]].map(line)],
["width","عرض النص",["ضيّق","متوسط","عريض"],[8,5.5,3].map(x=>line([6.5,12,17.5].map(y=>[y,x,24-2*x])))]];
const seg=(k,names,inner,st)=>`<div class="nsg ${k==="face"?"nfc":""}" role="group" data-k="${k}">${names.map((n,i)=>`<button type="button" data-v="${i}" aria-label="${n}"${st?` style="${st[i]}"`:""}>${inner[i]}</button>`).join("")}</div>`;
const ui=document.createElement("div"); ui.className="nrui"; ui.style.display="contents"; ui.innerHTML=`<div class="nsc nst"></div><div class="nsc nsb"></div><div class="nti" id="nrt"></div>
<div class="ngl nbk"><button type="button" id="nrb" aria-label="رجوع"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg></button></div>
<div class="ngl nba" role="toolbar" aria-label="أدوات القراءة"><button type="button" id="nrl" aria-label="الفصول" hidden><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M20 6.5h.01M20 12h.01M20 17.5h.01M4 6.5h12M4 12h12M4 17.5h12"/></svg></button><div class="npr"><b id="nrp">0%</b><s><i id="nri"></i></s></div><button type="button" class="naa" id="nra" aria-label="شكل القراءة"><span>A<small>a</small></span></button></div>
<div class="ngl nsh" id="nrs" role="dialog" aria-label="شكل القراءة"><div class="nth" role="group" data-k="theme">${[["paper","أبيض"],["sepia","بيج"],["dark","أسود"]].map(([v,n])=>`<button type="button" data-v="${v}">${n}</button>`).join("")}</div>
<div class="nsz"><button type="button" data-z="-1" aria-label="أصغر" style="font-size:19px">أ</button><div aria-hidden="true">${"<i></i>".repeat(7)}</div><button type="button" data-z="1" aria-label="أكبر" style="font-size:32px">أ</button></div>
${seg("face",["شهرزاد","أميري","نسخ"],["شهرزاد","أميري","نسخ"],["font-family:'Scheherazade New','Amiri',serif;font-size:22px","font-family:'Amiri',serif;font-size:20px","font-family:'Noto Naskh Arabic','Amiri',serif;font-size:18px"])}
${ROWS.map(([k,l,n,ic])=>`<div class="nro"><span>${l}</span>${seg(k,n,ic)}</div>`).join("")}<button type="button" class="nmore">المسافات والعرض</button></div>
<div class="ngl nsh" id="nrc" role="dialog" aria-label="الفصول"><div class="nhd" id="nrh"></div><div class="nls" id="nrn"></div></div>
<div class="ngl nhi" id="nrq" role="status">اضغط الصفحة تطلع لك الأدوات</div>`;
RD.appendChild(ui);
const D=RD.dataset, bk=ui.querySelector(".nbk"); D.ui="0"; D.sheet=""; bk.classList.add("top");

/* ---- the reader's settings ---- */
const cur=()=>{ const l=state["~look"]; if(l&&l.theme) return l;
  // the first time: what was chosen in the old reader
  const old=store.get("rLight",null), n=+store.get("rFsN",12)||12, px=n*1.75/.96, F=[17,18.5,20,21.5,23.5,26,29];
  return {theme:old===false?"dark":"paper",size:n===12?3:F.reduce((b,x,i)=>Math.abs(x-px)<Math.abs(F[b]-px)?i:b,0),face:0,line:1,para:1,width:1}; };
let late=false;   // the typeface did not arrive in time: this opening goes on in the one that is here
const metaC=document.querySelector('meta[name="theme-color"]'), meta0=metaC&&metaC.content;
// in pages the ground is black until he chooses another (bg): so they were from the first day
const ground=l=>paged?l.bg||"dark":l.theme;
function look(){ const l=cur(), th=ground(l);
  if(paged&&pg&&D.theme!==th&&!rbReduced()){ const g=document.createElement("div"), c=getComputedStyle(RD); g.className="npb"; g.style.backgroundColor=c.backgroundColor; g.style.backgroundImage=c.backgroundImage; RD.insertBefore(g,pg.root); const a=g.animate([{opacity:1},{opacity:0}],{duration:380,easing:"ease-out",fill:"forwards"}); a.finished.then(()=>g.remove(),()=>g.remove()); }
  D.theme=th; D.size=l.size; D.face=late?"ami":FACE[l.face]; D.line=l.line; D.para=l.para; D.width=l.width; D.way=paged?"pages":"scroll";
  if(metaC&&RD.classList.contains("on")) metaC.content=paged&&th==="dark"?"#0B0911":PAPER[th];
  ui.querySelectorAll("[data-k]").forEach(g=>g.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.v===String(g.dataset.k==="theme"?th:l[g.dataset.k])))));
  ui.querySelectorAll(".nsz i").forEach((x,i)=>x.classList.toggle("on",i===l.size));
  ui.querySelector('[data-z="-1"]').disabled=l.size<=0; ui.querySelector('[data-z="1"]').disabled=l.size>=6; if(paged&&pg) pg.look(opts(l)); }
const opts=l=>({theme:ground(l),size:l.size,face:l.face,line:l.line,para:l.para,width:l.width});
// a change of the type keeps the line at the top of the page where it is; one change after another keeps the same word there (hold), so the text does not creep
async function set(k,v){ const l={...cur(),[k]:v}; delete l.t; if(k==="theme") l.bg=v;
  if(k==="face"){ try{ await Promise.race([document.fonts.load(`21px "${FAM[FACE[v]]}"`,"قصة"),wait(2500)]); }catch(e){} late=false; }
  if(paged){ state["~look"]=l; look(); save(); return; }                       // pages.js makes new pages and keeps the words
  const a=k==="theme"?null:hold=hold||mark(); state["~look"]=l; look(); if(a){ still(); seek(a); from=S.scrollTop; last=a; } save(); }

/* ---- in pages (pages.js) ---- */
let pg=null, paged=false, art=null, pgJs=null;
const pagesLoad=()=>window.plumePages?Promise.resolve(true):pgJs||(pgJs=new Promise(ok=>{ const x=document.createElement("script"); x.src=PAGES; x.onload=()=>ok(true); x.onerror=()=>{ pgJs=null; x.remove(); ok(false); }; document.head.appendChild(x); }));
function goPages(s){ const f=s.scroll||0; let at=null;
  if(f>0){ if(s.at&&Math.abs((s.at[3]||0)-f)<1e-4) at=[s.at[0],s.at[1]]; else try{ const a=fromOld(story,words,f); if(a&&a[2]<=200) at=[a[0],a[1]]; }catch(e){} }
  const unseen=RD.classList.contains("prep"), sc=$("scrim"), b=story, id=R.id;
  try{ pg=plumePages.open({host:RD,app:true,quiet:unseen,flown:unseen&&!at&&!!b.cover&&!b.coverInvert&&sc.classList.contains("on")&&$("modal").dataset.id===id,
    story:{title:b.title,tag:b.tag,cover:b.cover,coverInvert:b.coverInvert,coverAt:b.coverAt||AT[b.id]},text:words,place:at,look:opts(cur()),
    onPlace:(p,_,i)=>{ if(i.quiet||R.id!==id) return; if(D.sheet) hide(); placed(st(id),p,i); }, onBack:()=>$("rClose").onclick(), onAa:()=>open("aa"),hint:!store.get("pgHint",false),onHint:()=>store.set("pgHint",true)}); }
  catch(e){ console.error(e); plain(s); } }
// a browser in which the pages cannot be made: the book's page, read by scrolling. Nobody is left without the story
function plain(s){ pg=null; paged=false; RD.querySelectorAll(".pgs").forEach(x=>x.remove()); const a=art, h=document.createElement("div"); let el=a.querySelector(".stbody"); if(!el){ el=document.createElement("div"); el.className="stbody"; a.appendChild(el); }
  el.textContent=""; head(h,story,true); art=a; a.insertBefore(h.firstChild,el); draw(el,story,words); go(s); }
// a page has turned: the place and how much has been read, as every other reader understands them
function placed(s,p,i){ if(i.kind==="open") return; const B=pg?pg.book.blocks:[], len=B.reduce((n,b)=>n+(b.t||"").length,0)||1, done=i.kind==="end";
  const share=done?1:(B.reduce((n,b)=>b.i<p[0]?n+(b.t||"").length:n,0)+p[1])/len, T=len/36*43+B.length*23;        // about where that is on the old reader's page (his other devices)
  s.scroll=done?1:+Math.min(.985,Math.max(.001,(520+share*T-40)/Math.max(1,T+710-innerHeight+67))).toFixed(5); s.at=done?[B.length?B[B.length-1].i:0,0,16,1]:[p[0],p[1],16,s.scroll]; delete s.v;
  s.progress=done?100:Math.max(1,Math.min(98,Math.round(i.read*100))); s.lr=Date.now(); if(s.reread&&!done){ s.shelf="reading"; delete s.reread; }
  if(done){ s.shelf="done"; delete s.reread; } else if(s.shelf!=="done") s.shelf="reading"; save(); }

/* ---- the typeface: fetched when the library is at rest, ready before the page is shown ---- */
let sheet=null;
function warm(){ if(sheet) return sheet; const l=document.createElement("link"); l.rel="stylesheet"; l.href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&family=Scheherazade+New:wght@400;700&display=swap";
  const here=new Promise((ok,no)=>{ l.onload=ok; l.onerror=no; }); document.head.appendChild(l);
  sheet=here.then(()=>Promise.all([`21px "Scheherazade New"`,`700 40px "Scheherazade New"`,`21px "${FAM[FACE[cur().face]]}"`].map(f=>document.fonts.load(f,"قصة «»")))).then(()=>true);
  sheet.catch(()=>{ sheet=null; l.remove(); }); return sheet; }
const font=()=>{ late=false; const file=paged?pagesLoad():Promise.resolve(true); return Promise.race([warm().catch(()=>false),wait(1600).then(()=>false)]).then(async ok=>{ late=!ok&&cur().face!==1; if(late) look(); await Promise.race([file,wait(5000)]); }); };

/* ---- a place in the text ---- */
let body=null, end=null, last=null, hold=null, dirty=false, quiet=0, from=0, timer=0;
const RG=document.createRange(), still=()=>{ quiet=performance.now()+260; };
function charOf(el,c){ const w=document.createTreeWalker(el,4); let n; while(n=w.nextNode()){ if(c<n.length) return [n,c]; c-=n.length; } return null; }
function rectOf(el,c){ const n=el.textContent.length; for(let k=c;k<Math.min(n,c+5);k++){ const q=charOf(el,k); if(!q) break; RG.setStart(q[0],q[1]); RG.setEnd(q[0],q[1]+1); const r=RG.getClientRects()[0]; if(r&&r.height) return r; } return el.getBoundingClientRect(); }
// the first line that is (nearly) whole at the top of the page: which block, which character, how far from the edge
function mark(box=body,view=S,at=14){ if(!box||!box.children.length) return null; const T=view.getBoundingClientRect().top, y=T+at, K=box.children; let a=0,z=K.length-1;
  while(a<z){ const m=(a+z)>>1; if(K[m].getBoundingClientRect().bottom>y) z=m; else a=m+1; }
  let k=K[a]; while(k&&!k.textContent.trim()) k=k.nextElementSibling; if(!k) return null;
  let lo=0,hi=k.textContent.length-1; while(lo<hi){ const m=(lo+hi)>>1; if(rectOf(k,m).bottom>y+1) hi=m; else lo=m+1; }
  return [Array.prototype.indexOf.call(K,k),lo,Math.round((rectOf(k,lo).top-T)*10)/10]; }
function seek(a){ const k=body&&body.children[a[0]]; if(!k) return false; const r=rectOf(k,Math.min(a[1],Math.max(0,k.textContent.length-1))); S.scrollTop+=r.top-S.getBoundingClientRect().top-a[2]; return true; }
// a place from the old reader (or from a device that still has it) is a share of its page: laid out once, unseen, the way it was, and read off there
function fromOld(b,text,f){ const w=document.createElement("div"); w.className="reader on txt"; w.setAttribute("aria-hidden","true"); w.style.cssText=`position:fixed;inset:0;z-index:-1;visibility:hidden;pointer-events:none;height:${Math.max(200,innerHeight-67)}px`;
  w.innerHTML='<div class="rstage" style="display:flex"><article class="rtext"></article></div>'; document.body.appendChild(w); const v=w.firstChild, t=v.firstChild; t.style.fontSize=Math.min(20,Math.max(7,+store.get("rFsN",12)||12))*1.75+"px"; renderStory(t,b,text);
  const box=document.createElement("div"); [...t.children].slice(1).forEach(x=>box.appendChild(x)); t.appendChild(box); v.scrollTop=f*(v.scrollHeight-v.clientHeight); const a=mark(box,v,14); w.remove(); return a; }
let story=null, words="";
function go(s){ if(paged) return goPages(s); still(); dirty=false; hold=null; const f=s.scroll||0;
  if(f<=0){ S.scrollTop=0; last=null; }
  else { let a=s.at&&Math.abs((s.at[3]||0)-f)<1e-4?s.at:null; if(!a){ try{ a=fromOld(story,words,f); if(a&&a[2]>200) a=null; else if(a) a=[a[0],a[1],16]; }catch(e){ a=null; } }
    if(!a||!seek(a)) S.scrollTop=f*(S.scrollHeight-S.clientHeight); last=mark(); }
  from=S.scrollTop; top(); }
const part=()=>{ if(!end) return 0; const need=S.scrollTop+end.getBoundingClientRect().top+Math.min(70,end.offsetHeight)-S.getBoundingClientRect().bottom+30; return need<=S.scrollTop?1:Math.min(1,Math.max(0,S.scrollTop/need)); };   // 1 = the end can be seen
function keep(){ clearTimeout(timer); dirty=false; if(R.type!=="txt"||!body||!body.isConnected) return; const s=st(R.id), p=part(); last=mark();
  s.scroll=+(S.scrollTop/Math.max(1,S.scrollHeight-S.clientHeight)).toFixed(5); if(s.scroll>0&&last) s.at=[last[0],last[1],last[2],s.scroll]; else delete s.at; delete s.v;
  s.progress=Math.round(p*100); s.lr=Date.now(); if(s.reread&&s.progress>1&&s.progress<99){ s.shelf="reading"; delete s.reread; }
  // finished: no message, «تمّت» on the page says it
  if(s.progress>=99&&s.shelf!=="done"){ s.shelf="done"; delete s.reread; } else if(s.shelf!=="done") s.shelf="reading";
  save(); }
// (only the back button and the cover hear of it, and only when it changes: a word on #reader would make the browser look at the whole page again)
let cov=null, isTop=true, isFar=false;
function top(){ const y=S.scrollTop, t=y<36, f=y>S.clientHeight*.55; if(isTop!==t) bk.classList.toggle("top",isTop=t); if(isFar!==f&&cov) cov.classList.toggle("still",isFar=f); }
// every scroll event: next to nothing. The place is worked out and saved once the page has come to rest
function moved(){ if(paged) return; top(); if(R.type!=="txt") return; if(performance.now()<quiet) return; dirty=true; hold=null;
  if((D.ui==="1"||D.sheet)&&Math.abs(S.scrollTop-from)>(D.sheet?40:10)) hide(); hint(false);
  clearTimeout(timer); timer=setTimeout(keep,220); }

/* ---- a tap: the controls come; a tap again, or reading on: they go ---- */
function show(){ from=S.scrollTop; const p=part(); $("nrp").textContent=Math.round(p*100)+"%"; $("nri").style.transform=`scaleX(${p.toFixed(3)})`; D.ui="1"; hint(false); }
function hide(){ D.ui="0"; D.sheet=""; $("nrs").classList.remove("on"); $("nrc").classList.remove("on"); if(pg){ pg.root.dataset.sheet="0"; pg.ui(false); } }
function open(w){ from=S.scrollTop; D.sheet=w; $(w==="aa"?"nrs":"nrc").classList.add("on"); if(w==="aa") $("nrs").dataset.more="0"; else chapters(); if(pg) pg.root.dataset.sheet="1"; }
// in pages: a tap beside the options (or on their two letters again) puts them away, and does nothing else
RD.addEventListener("click",e=>{ if(paged&&D.sheet&&!e.target.closest("#nrs,.bk")){ e.stopPropagation(); e.preventDefault(); hide(); } },true);
let ht=0; const hint=on=>{ clearTimeout(ht); const q=$("nrq"); q.classList.toggle("on",!!on); if(on) ht=setTimeout(()=>q.classList.remove("on"),5200); };
S.addEventListener("click",e=>{ if(paged||!RD.classList.contains("nr")||R.type!=="txt"||e.target.closest("a,button")) return; const g=getSelection&&getSelection(); if(g&&!g.isCollapsed&&String(g).trim()) return; if(D.ui==="1") hide(); else show(); });
$("nrb").onclick=()=>$("rClose").onclick(); $("nra").onclick=()=>open("aa"); $("nrl").onclick=()=>open("ch");
$("nrs").onclick=e=>{ const b=e.target.closest("button"); if(!b) return; if(b.dataset.z){ const n=cur().size+ +b.dataset.z; if(n>=0&&n<=6) set("size",n); return; } if(b.classList.contains("nmore")){ $("nrs").dataset.more="1"; return; }
  const k=b.parentElement.dataset.k; if(k) set(k,k==="theme"?b.dataset.v:+b.dataset.v); };
addEventListener("keydown",e=>{ if(e.key==="Escape"&&RD.classList.contains("nr")&&RD.classList.contains("on")&&D.sheet){ e.stopImmediatePropagation(); hide(); } },true);

/* ---- chapters: only a story that has them shows the button ---- */
const heads=()=>body?[...body.querySelectorAll("h2")]:[];
function chapters(){ const T=S.getBoundingClientRect().top+90; let now=-1; const H=heads(); H.forEach((h,i)=>{ if(h.getBoundingClientRect().top<=T) now=i; });
  $("nrh").textContent=story?story.title:""; $("nrn").innerHTML=H.map((h,i)=>`<button type="button" data-i="${i}" aria-current="${i===now}"><b>${esc(h.textContent)}</b><span>${i===now?"وصلت لين هنا":""}</span></button>`).join(""); }
$("nrn").onclick=e=>{ const b=e.target.closest("button"); if(!b) return; const h=heads()[+b.dataset.i], t=$("rText"); if(!h) return; hide(); t.classList.add("nfade");
  setTimeout(()=>{ still(); S.scrollTop+=h.getBoundingClientRect().top-S.getBoundingClientRect().top-86; from=S.scrollTop; top(); keep(); t.classList.remove("nfade"); t.classList.add("nback"); setTimeout(()=>t.classList.remove("nback"),280); },170); };

/* ---- the story on the page ---- */
function head(el,b,same){ story=b; art=el; if(!same){ if(pg){ pg.dispose(); pg=null; } RD.querySelectorAll(".pgs").forEach(x=>x.remove()); paged=!b.scroll; }
  if(paged){ hide(); hint(false); body=end=null; look(); return; }                                                                            // the opening is a page of its own (goPages)
  hide(); cov=null; isFar=false; bk.classList.toggle("top",isTop=true); look();
  const h=document.createElement("div"); h.className="sthead";
  if(b.cover){ const c=document.createElement("div"); c.className="ncv"; c.style.setProperty("--at",b.coverAt||AT[b.id]||"50% 50%"); const v=document.createElement("div"); v.className="nlv"; cov=v; const im=document.createElement("img"); im.className="stcover"+(b.coverInvert?" inv":""); im.alt=""; im.decoding="async"; im.src=b.cover; v.appendChild(im); c.appendChild(v); h.appendChild(c); }
  const t=document.createElement("h1"); t.dir="auto"; t.textContent=b.title; h.appendChild(t);
  if(b.tag){ const p=document.createElement("p"); p.className="nab"; p.textContent=b.tag; h.appendChild(p); }
  el.appendChild(h); $("nrt").textContent=b.title; body=end=null; }
const AT={"tawqeet-sayyi":"50% 52%"};
const arabic=/[\u0600-\u06FF]/g, latin=/[A-Za-z]/g;
function draw(el,b,text){ words=text; story=b; if(paged){ if(window.plumePages) return; paged=false; const h=document.createElement("div"); head(h,b,true); art=el.parentElement; art.insertBefore(h.firstChild,el); }        // pages.js could not be had: the book's page
  renderStoryBody(el,text); let first=true;
  for(const n of [...el.children]){
    if(n.className==="stbreak"){ n.textContent=""; n.append(...[0,1,2].map(()=>document.createElement("i"))); n.setAttribute("role","separator"); first=false; continue; }
    if(n.className==="stend"){ n.textContent="تمّت"; end=n; continue; }
    if(n.className!=="stclue") n.dir=(n.textContent.match(latin)||[]).length>(n.textContent.match(arabic)||[]).length?"ltr":"rtl";     // an Arabic line that opens with a name in Latin letters stays an Arabic line
    if(n.tagName==="H2"){ first=true; continue; }
    if(first&&!n.className){ first=false; const m=/^\S+/.exec(n.textContent); if(m&&m[0].length<n.textContent.length){ const s=document.createElement("span"); s.className="nrb"; s.textContent=m[0]; const r=n.textContent.slice(m[0].length); n.textContent=""; n.append(s,r); } }   // the first word in Plũme's ink, as a scribe would
  }
  body=el; $("nrl").hidden=heads().length<2; $("nrt").textContent=b.title;
  if(!store.get("nrHint",false)) setTimeout(()=>{ if(RD.classList.contains("on")&&body===el&&D.ui!=="1"){ store.set("nrHint",true); hint(true); } },1500); }
function finish(){ if(pg){ hide(); const old=pg.root; pg.dispose(); setTimeout(()=>old.remove(),420); pg=null; body=null; if(metaC) metaC.content=meta0; return; }
  if(dirty) keep(); clearTimeout(timer); hide(); hint(false); if(metaC) metaC.content=meta0; }
// the phone is turned, the window changes: the same line stays at the top
let wide=S.clientWidth; new ResizeObserver(()=>{ const w=S.clientWidth; if(!w||w===wide) return; wide=w; if(paged||!RD.classList.contains("nr")||!RD.classList.contains("on")||R.type!=="txt"||!last) return; still(); if(S.scrollTop>0||last[0]>0||last[1]>0) seek(last); from=S.scrollTop; top(); }).observe(S);
addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden"&&dirty&&RD.classList.contains("on")) keep(); });
const cover=()=>paged?RD.querySelector('.pgs .pgl[data-k="open"] img.stcover'):art&&art.querySelector(".stcover");
return {head,body:draw,look,go,moved,end:finish,warm:()=>{ pagesLoad(); return warm(); },font,cover,mark:()=>mark(),show,hide,part,get paged(){ return paged; },get pages(){ return pg; }};
})();
