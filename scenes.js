/* Plũme picture scenes: the picture is the page and the story moves through it.
   Loaded by index.html only for a story that has "scenes": <version> in books.json (sceneOK).

   Order from back to front inside .reader: picture, story text (#rStage), the upper part of the same picture, dark foot, bar and dock.
   Lines rise out of the dark foot and dissolve into the photograph, so nothing has to be animated to show or hide them.

   stories/scenes/<id>/scenes.json
     pics:   {name: {file, w, h, sizes, alt}}          files are <file>-<size>.avif and .webp in the same folder (WebP only where AVIF is unknown)
     scenes: [{pic, from, to, x, stops: [{at, x}]}]    from / to = words from the first and last paragraph of the scene
             x = the point of the picture (0 left .. 1 right) in the middle of a tall phone screen. The picture stays still while it is read;
             when the sentence that starts with "at" comes up, it glides to the next x with the reader's own scrolling, never by itself.
             "y" (0 top .. 1 bottom, with any x) tilts the view: that height of the picture stands in the middle of the clear upper part of the screen,
             for something that lies low in the picture. Without it the view starts at the top of the picture.
             {at, x, "cut": true} changes the view with a dissolve instead of a glide: for a jump to the other end of the picture.
             {at, "all": true} pulls the view back instead until the whole picture is on the screen, its foot where the lines dissolve.
             a stop may also say "when" (height of its sentence on the screen, 0 top .. 1 bottom, when the view arrives) and "over" (how much
             scrolling the move takes, in screens) if the usual timing leaves the person of the sentence before too early. "pause" leaves that
             much of a screen free before its paragraph: a breath in which the view can move before the line comes (for a last line).
   The controls (text size, light, dock arrow) step back while reading on and return on scrolling back, a tap, or at either end.
   The words are never changed or moved; a scene's paragraphs only get a <section> around them. Paragraphs outside every scene stay on the plain dark page. If a sentence is missing
   or a picture cannot load, that scene is plain text. Everything is scoped to .reader.scenes: without that class the reader is the usual one.

   Two ways to read, one place: dark(true) = the scenes, dark(false) = the usual page with words only. Both have the same column of text, so
   every line keeps its words. For each paragraph edge the module knows where it stands in both layouts (knots); switching, saving and coming
   back all go through them, and the saved place and progress are always those of the usual page.
   Cost while scrolling: one passive listener, one frame callback, two transforms. No filters. Only the picture on the screen (and the one it takes
   over from, while they cross) is in the page at all; the next one is fetched and decoded ahead, far ones are let go.
   On screens on their side the reading window is measured, not fixed: about five and a half clear lines, whatever the height of the window. */
(() => {
const style = document.createElement("style"); style.id = "scenescss"; style.textContent = `
.reader{--ground:5,3,10;--plum:22,12,38;--gone:42%;--full:52%}   /* text has dissolved above --gone and is completely clear below --full */
.reader.scenes{background:rgb(var(--ground))}
html.ns .reader.scenes{--rbg:rgb(5,3,10)}
.im-back,.im-front{display:none;position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.im-back.live,.im-front.live{display:block}
.im-back.out,.im-front.out{opacity:0;transition:opacity .32s linear}   /* back to words only: the pictures leave softly behind text that is already in place */
.im-back.out{z-index:-1}
.reader.swap .im-pic.on{transition-duration:.45s,0s}
.reader.swap .sthead{animation:rbFade .3s linear both}
.reader.still,.reader.still *,.reader.still *::before,.reader.still *::after{transition:none!important}
.im-back{top:var(--cut,0px)}                    /* the upper part is drawn once only, by .im-front */
.im-front{z-index:2;bottom:auto;height:var(--full);-webkit-mask-image:linear-gradient(to bottom,#000 var(--melt,80.8%),transparent);mask-image:linear-gradient(to bottom,#000 var(--melt,80.8%),transparent)}
.im-pic{display:none;position:absolute;inset:0;background:rgb(var(--ground));opacity:0;visibility:hidden;transition:opacity 1.3s cubic-bezier(.4,0,.2,1),visibility 0s 1.3s}
.im-pic.near{display:block}                     /* on the screen, or still crossing with the one that is */
.im-pic.on{opacity:1;visibility:visible;z-index:2;transition:opacity 1.3s cubic-bezier(.4,0,.2,1),visibility 0s}
.im-pic.cut.on{transition-duration:.9s,0s}
.im-pic.under{z-index:1;transition:opacity 0s 1.3s,visibility 0s 1.3s}      /* the old picture stays until the new one has covered it */
.im-pic img{position:absolute;left:0;top:0;max-width:none;display:block;transform-origin:0 0}
.im-pic.on img,.im-pic.under img{will-change:transform}
.im-pic::after{content:"";position:absolute;left:0;right:0;top:0;height:var(--H,100svh);background:
  linear-gradient(to bottom,rgba(var(--ground),.55),rgba(var(--ground),0) 17%),
  linear-gradient(to top,rgb(var(--ground)) 20%,rgba(var(--ground),.86) 30%,rgba(var(--plum),.64) 44%,rgba(var(--plum),.28) 56%,rgba(var(--plum),0) 69%)}
.im-back .im-pic img,.im-back .im-pic::after,.im-back .im-edge{top:calc(var(--cut,0px)*-1)}
.im-edge{position:absolute;left:0;right:0;top:0;opacity:0;background:linear-gradient(to bottom,rgb(var(--ground)) 3px,rgba(var(--ground),.72) 34%,rgba(var(--ground),0))}   /* a picture seen whole: its head and foot melt into the dark */
.im-edge{transform-origin:50% 0}
.im-edge.foot{transform-origin:50% 100%;background:linear-gradient(to top,rgb(var(--ground)) 3px,rgba(var(--ground),.62) 36%,rgba(var(--ground),0))}
.im-pic.on .im-edge,.im-pic.under .im-edge{will-change:transform,opacity}
.reader.scenes .im-scene.wide{padding-bottom:calc(var(--H,100svh)*.62)}      /* a quiet moment with the whole picture before the next scene */

/* «film»: the picture has the upper part of the screen for itself (--stage, set by measure()), the story its own section below; nothing lies over the picture or behind the words */
.reader.film{--ground:0,0,0;--plum:0,0,0}
html.ns .reader.scenes.film{--rbg:rgb(0,0,0)}
.film .im-back{display:none}
.film .im-front{height:var(--stage,58%);background:#000;-webkit-mask-image:none;mask-image:none}
.film .im-pic,.film .im-pic.on{transition:none;background:#000}
.film .im-pic::after{display:none}
.im-cam{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.im-cam .im-edge,.im-cam::before,.im-cam::after{opacity:0;transition:opacity 1.1s}      /* only a picture seen whole shows its own borders: they melt into the black */
.im-cam .im-edge{top:0;height:17%}
.im-cam .im-edge.foot{top:auto;bottom:0;height:15%}
.im-cam::before,.im-cam::after{content:"";position:absolute;z-index:1;top:0;bottom:0;left:-1px;width:7%;background:linear-gradient(to right,#000 2px,rgba(0,0,0,0))}
.im-cam::after{left:auto;right:-1px;background:linear-gradient(to left,#000 2px,rgba(0,0,0,0))}
.im-cam.whole .im-edge,.im-cam.whole::before,.im-cam.whole::after{opacity:1}
.im-iris,.im-dark{position:absolute;left:0;top:0;pointer-events:none}
.im-iris{z-index:3;will-change:transform}
.im-dark{z-index:5;width:100%;height:100%;background:#000;will-change:opacity}
.im-rule{display:none;position:absolute;z-index:2;left:0;right:0;top:var(--stage,58%);height:24px;pointer-events:none;background:linear-gradient(to bottom,#000 18%,rgba(0,0,0,0))}      /* lines leave softly below the picture, never over it */
.reader.scenes.film .im-rule{display:block}

.reader.scenes .rstage{position:absolute;inset:0;z-index:1;padding:0;overflow-x:hidden;overflow-anchor:none;overscroll-behavior:contain;outline:0}   /* the place is kept here (settle, hold), not by the browser as well */
.reader.scenes.txt .rtext{max-width:668px;padding:0 36px 204px}   /* the usual page's column exactly: 14 + 22 at each side, 596 at most, and 190 + 14 under the last line */
.reader.scenes .sthead{margin:0;padding:calc(var(--H,100svh)*.60) 0 calc(var(--H,100svh)*.14);border:0}
.reader.scenes .stcover,.reader.scenes .stmeta{display:none}
.reader.scenes .sthead h1{margin:0;font:400 clamp(46px,12.4vw,84px)/1.25 var(--display);color:#efe9f8;text-shadow:0 2px 3px rgba(0,0,0,.55),0 0 34px rgba(5,3,10,.7)}
/* a scene: room for the picture alone first, then its paragraphs */
.reader.scenes .im-scene{color:#f1ebdf;text-shadow:0 1px 2px rgba(0,0,0,.6),0 0 16px rgba(5,3,10,.55);padding-top:calc(var(--H,100svh)*.74);padding-bottom:calc(var(--H,100svh)*.40);transition:opacity .9s}
.reader.scenes .im-scene+.im-scene{padding-top:calc(var(--H,100svh)*.04)}
.reader.scenes .im-scene.first{padding-top:0}
.reader.scenes .im-scene.last{padding-bottom:0}
.reader.scenes .im-scene .im-pause{margin-top:calc(var(--H,100svh)*var(--pause))}
.reader.scenes .im-scene.past{opacity:0}                       /* its lines already dissolved into the picture, so they don't come back when it goes */

/* film: the words run on as on the usual page, one column under the picture */
.reader.scenes.film .sthead{padding:calc(var(--stage,70svh) + 30px) 0 10px}      /* the hamza of «أشرح» stands above its line: it stays clear of the fade */
.reader.scenes.film .sthead h1{font-size:clamp(34px,9.8vw,60px)}
.reader.scenes.film .im-scene,.reader.scenes.film .im-scene+.im-scene{padding-top:0;padding-bottom:0}
.reader.scenes.film .im-scene.wide:not(.last){padding-bottom:calc(var(--H,100svh)*.13)}
.reader.scenes.film .im-scene .im-pause{margin-top:calc(var(--H,100svh)*.15)}
.reader.scenes.film .im-scene.past{opacity:1}

/* the reader's own bar, progress line, foot and dock, laid over the picture */
.reader.scenes .rbar{position:relative;z-index:4;background:none;-webkit-backdrop-filter:none;backdrop-filter:none}
.reader.scenes .rbar::before{content:"";position:absolute;z-index:-1;left:0;right:0;top:0;bottom:-22px;pointer-events:none;background:linear-gradient(to bottom,rgb(var(--ground)) 62%,rgba(var(--ground),0));transition:opacity .9s}
.reader.scenes .rbar .rt{transition:opacity .6s}
.reader.scenes.lit .rbar::before,.reader.scenes.lit .rbar .rt{opacity:0}
.reader.scenes .rprog{position:absolute;z-index:4;left:0;right:0;bottom:0;height:2px;background:none;opacity:.8}
.reader.scenes.txt .rfade{z-index:3;height:17%;opacity:1;background:linear-gradient(to top,rgb(var(--ground)) 14%,rgba(var(--ground),0))}
.reader.scenes.txt .rfade::before{content:"";position:absolute;left:0;right:0;bottom:0;height:calc(178px + env(safe-area-inset-bottom));background:linear-gradient(to top,rgb(var(--ground)) 60%,rgba(var(--ground),0));transition:opacity .35s}   /* under the controls: no lines behind the buttons */
.reader.scenes.txt:is(.away,.dockoff) .rfade::before{opacity:0}
.reader.scenes.txt .rdock{z-index:4;transition:transform var(--dur-base) var(--ease-standard),opacity .3s,visibility 0s}
.reader.scenes.away .rdock{opacity:0;visibility:hidden;transform:translateY(16px);transition:transform var(--dur-base) var(--ease-standard),opacity .3s,visibility 0s .35s}   /* reading on: the controls step back; scrolling back or a tap brings them */
.reader.scenes .rbtn{transition:opacity .4s}
.reader.scenes.away .rbtn{opacity:.5}
.reader.scenes .rmode{-webkit-backdrop-filter:blur(14px) saturate(150%);backdrop-filter:blur(14px) saturate(150%);transition:opacity .3s,visibility 0s}
.reader.scenes.away .rmode{opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s .3s}
.reader.scenes.film.txt .rfade{height:9%}
html.ns .reader.leave .im-back,html.ns .reader.leave .im-front,html.ns .reader.leave .im-rule{animation:rbFadeOut .2s var(--ease-exit) both}

/* tablets on their side and laptops: the whole photograph, text over its foot. --gone, --full, --melt, --k and --rise are set by measure() */
@media (orientation:landscape){
  .reader{--gone:49%;--full:58%;--melt:84.4%}
  .im-pic::after{background:linear-gradient(to bottom,rgba(var(--ground),.5),rgba(var(--ground),0) 14%),radial-gradient(58% calc(62%*var(--k,1)) at 50% 100%,rgba(var(--ground),.84) 30%,rgba(var(--ground),0)),linear-gradient(to top,rgba(var(--ground),.90),rgba(var(--plum),.52) calc(34%*var(--k,1)),rgba(var(--plum),0) calc(62%*var(--k,1)))}
  .reader.scenes .sthead{padding:calc(var(--H,100svh)*var(--rise,.62)) 0 calc(var(--H,100svh)*.08)}
}
@media (orientation:landscape) and (max-height:520px){
  .im-pic::after{background:linear-gradient(to top,rgba(var(--ground),.95) 8%,rgba(var(--ground),.80) 40%,rgba(var(--plum),.66) 60%,rgba(var(--plum),0) 92%)}
}
@media (prefers-reduced-motion:reduce){.im-pic,.im-pic.on{transition-duration:.25s,0s}.im-pic.under{transition-delay:.25s}}`;
document.head.append(style);

const calm = matchMedia("(prefers-reduced-motion:reduce)"), tall = matchMedia("(orientation:portrait)");
const box = cls => { const e = document.createElement("div"); e.className = cls; return e; };
// size of a picture on this screen: 80% of the height on a tall one (its foot is dark anyway), the whole screen on a wide one
const fit = (p, W, H) => { const fh = tall.matches ? H * .80 : H, k = p.w / p.h, w = Math.max(W, fh * k) * (tall.matches ? 1 : 1.05); return { iw: w, ih: w / k, fh }; };
// AVIF is about a quarter lighter at the same quality; asked once with a 2x2 picture. A weak connection gets the light size, so a scene never keeps the reader waiting
let kind = "webp", slow = (c => !!c && (c.saveData || /2g|3g/.test(c.effectiveType || "")))(navigator.connection);
const able = Promise.race([new Promise(ok => { const i = new Image(); i.onload = () => { if (i.naturalWidth === 2) kind = "avif"; ok(); }; i.onerror = ok; i.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIwAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAK21kYXQSAAoIGAA2iAhoNCAyFRxHh4Xd0000wsAAAJA1jjx+yg1ICw=="; }), new Promise(ok => setTimeout(ok, 500))]);
const photo = (p, at, w, as = kind) => { const i = new Image(), f = n => at(`${p.file}-${n}.${as}`), all = slow ? p.sizes.slice(0, 1) : p.sizes; i.decoding = "async"; i.sizes = Math.round(w) + "px"; i.srcset = all.map(n => `${f(n)} ${n}w`).join(", "); i.src = f(all[0]); return i; };

// reader = .reader, scroll = #rStage, body = the element that holds the paragraphs, at(file) = address of a scene file, ended() = called once when it is over
// camera = the reading camera (camera.js, an experiment for the owner): it takes the place of the timed one below and uses its places and frames
const start = ({ reader, scroll, body, conf, at, ended, film, camera }) => {
  const back = box("im-back"), front = box("im-front");
  reader.prepend(back); scroll.after(front); reader.classList.toggle("film", !!film); if (film) front.after(box("im-rule"));

  // a scene's paragraphs go into one section, in their own order, with everything that stands between them
  const all = [...body.querySelectorAll("p")], end = body.querySelector(".stend");
  // where a sentence begins: a range over its first letter; the paragraphs themselves stay untouched
  const letter = (ps, words) => { for (const p of ps) for (const n of p.childNodes) { const i = n.nodeType === 3 ? n.data.indexOf(words) : -1; if (i < 0) continue; const m = document.createRange(); m.setStart(n, i); m.setEnd(n, i + 1); return { p, m }; } return null; };
  const seenPics = new Set(), scenes = conf.scenes.flatMap(c => {
    let own, part, mark = null;
    if (c.at) {      // film: a picture that takes over in the middle of a paragraph. The words stay where they are, in the section of the scene before
      const k = film && conf.pics[c.pic] && letter(all, c.at); part = k && k.p.closest(".im-scene"); if (!part) return [];
      mark = k.m; own = [...part.querySelectorAll("p")]; own = own.slice(own.indexOf(k.p));
    } else {
      const a = all.findIndex(p => p.textContent.includes(c.from)), b = all.findIndex((p, i) => i >= a && p.textContent.includes(c.to));
      if (a < 0 || b < 0 || !conf.pics[c.pic]) return [];
      const run = []; own = all.slice(a, b + 1); part = document.createElement("section"); part.className = "im-scene";
      for (let e = own[0]; e; e = e.nextElementSibling) { run.push(e); if (e === all[b]) break; }
      own[0].before(part); part.append(...run);
      if (!part.previousElementSibling) part.classList.add("first");
    }
    if (part.nextElementSibling === end) { part.classList.add("last"); if (end) part.append(end); }
    // where the sentences that turn the view begin (a range over their first letter; the paragraphs themselves stay untouched)
    const marks = (c.stops || []).map(k => { for (const p of own) for (const n of p.childNodes) { const i = n.nodeType === 3 ? n.data.indexOf(k.at) : -1; if (i < 0) continue;
      const m = document.createRange(); m.setStart(n, i); m.setEnd(n, i + 1); if (k.pause) { p.classList.add("im-pause"); p.style.setProperty("--pause", k.pause); } return { m, all: !!k.all, cut: !!k.cut, x: k.x, y: k.y, when: k.when, over: k.over }; } return null; }).filter(Boolean);
    if (film) {
      const f = film[c.pic] || {}, shots = (f.shots || []).map(k => { const l = letter(own, k.at); if (!l) return null; if (k.pause) { l.p.classList.add("im-pause"); l.p.style.setProperty("--pause", k.pause); } return { ...k, m: l.m }; }).filter(Boolean);
      if (shots.length && shots[shots.length - 1].all) part.classList.add("wide");
      const cams = [], layers = [front].map(h => { const l = box("im-pic"), m = box("im-cam"); m.append(box("im-edge"), box("im-edge foot")); l.append(m); h.append(l); cams.push(m); return l; });
      return [{ x: c.x, y: c.y, marks: [], part, mark, when: c.when, pic: conf.pics[c.pic], layers, cams, shots, wide: { all: true, x: .5, w: .64, ...f.open }, near: f.open === false || seenPics.has(c.pic) || !seenPics.add(c.pic), soft: false, edges: [], end: true, imgs: [], keys: [], ready: false }];
    }
    // a scene has one view of its picture, and one more for every cut
    const views = [{ x: c.x, y: c.y, all: c.all, marks: [] }]; marks.forEach(k => { if (k.cut) views.push({ x: k.x, y: k.y, all: k.all, cut: k, marks: [] }); else views[views.length - 1].marks.push(k); });
    return views.map((v, i) => {
      const layers = [back, front].map(h => { const l = box(v.cut ? "im-pic cut" : "im-pic"); h.append(l); return l; }), soft = [v, ...v.marks].some(k => k.all || k.y != null), edges = [];
      if (v.marks.some(k => k.all)) part.classList.add("wide");
      if (soft) { layers.forEach(l => { const a = box("im-edge"), b = box("im-edge foot"); l.append(a, b); edges.push([a, b]); }); }
      return { ...v, part, pic: conf.pics[c.pic], layers, soft, edges, end: i === views.length - 1, imgs: [], keys: [], ready: false }; });
  });

  let W = 0, H = 0, cur = null, old = null, frameAsk = 0, gone = .42, alive = true, spot = null, moved = 0, rest = 0, turn = 0, seen = 0, away = false, popped = false;
  let plain = null, wide = null, knots = [[0, 0]], pin = null, soon = 0, fade = 0, tidy = 0, gone1 = null; const EYE = .64;                          // EYE = the height of the screen where the eyes read
  const on = () => reader.classList.contains("scenes"), joined = e => !!e && e.classList.contains("im-scene");
  // top and foot of every paragraph in the layout of this moment, measured from the top of the reader with nothing scrolled
  const edges = () => { const o = reader.getBoundingClientRect().top - scroll.scrollTop, y = []; for (const p of all) { const r = p.getBoundingClientRect(); y.push(r.top - o, r.bottom - o); } return { y, max: Math.max(1, scroll.scrollHeight - scroll.clientHeight) }; };
  // pairs of scroll positions [in the scenes, on the usual page] that have the same words at the height of the eyes; both start at 0 and end together
  const knit = () => { if (!plain || !wide) return; const E = reader.clientHeight * EYE, p = plain.y, v = wide.y; knots = [[0, 0]];
    const add = (a, b) => { const l = knots[knots.length - 1]; if (a > l[0] && b > l[1] && a < wide.max - 1 && b < plain.max - 1) knots.push([a, b]); };
    const d = v[0] - p[0]; add(Math.max(20, 20 + d), Math.max(20, 20 - d));                                 // the headers differ in height: right from the first lines the words keep their place
    p.forEach((y, k) => { const a = v[k] - E, b = y - E; if (a > 20 && b > 20) add(a, b);
      // where the scenes leave the picture alone between two paragraphs, the nearer paragraph keeps its place
      const g = p[k + 1] - y; if (k % 2 && k + 1 < p.length && v[k + 1] - v[k] > g + 4) { add(a + g / 2, b + g / 2); add(v[k + 1] - E - g / 2, b + g / 2 + .01); } }); knots.push([wide.max, plain.max]); };
  const cross = (side, y) => { const o = 1 - side; let a = knots[0]; for (const b of knots) { if (y <= b[side]) return a === b ? b[o] : a[o] + (b[o] - a[o]) * (y - a[side]) / (b[side] - a[side]); a = b; } return a[o]; };
  // for the switch: going straight back, with no scrolling in between, returns to exactly where it came from
  const swap = (side, y) => { const to = pin && Math.abs(pin[side] - y) < 1.5 ? pin[1 - side] : cross(side, y); pin = side ? [to, y] : [y, to]; return to; };
  // the usual page measured behind the scenes: one class off and on again in the same moment, nothing is painted in between. Never under a moving finger
  const peek = () => { if (!alive || !on()) return; if (performance.now() - moved < 300) return later();
    const y = scroll.scrollTop; reader.classList.add("still"); reader.classList.remove("scenes"); plain = edges(); reader.classList.add("scenes"); scroll.scrollTop = y; void reader.offsetWidth; reader.classList.remove("still");
    knit(); scroll.dispatchEvent(new Event("scroll")); };
  const later = () => { clearTimeout(soon); soon = setTimeout(peek, 260); };
  // a frame = the part of the picture on the screen, in widths of the picture: its left edge, its top edge, its width
  const frame = (s, v) => {
    if (v.all) return [0, -Math.max(0, H * gone - W * s.ih / s.iw) / W, 1];                               // seen whole: as wide as the screen, its foot where the lines dissolve
    const spare = s.iw - W, left = Math.min(spare, Math.max(0, tall.matches ? v.x * s.iw - W / 2 : spare * v.x));
    const top = v.y == null || !tall.matches && v.y < .6 ? Math.min((s.ih - s.fh) * .3, s.ih * .03) :      // a wide screen shows the whole height anyway: it only bows down for what lies on the ground
      Math.max(0, Math.min(s.ih - H * (gone + .04), v.y * s.ih - H * gone / 2));
    return [left / s.iw, top / s.iw, W / s.iw]; };
  // on its side a screen can be 390 or 1400 high: the clear part for the lines is as high as five and a half of them, the rest belongs to the picture
  const room = () => { const line = parseFloat(getComputedStyle(all[0]).lineHeight) || 43, full = Math.max(.38, Math.min(.58, .83 - 5.6 * line / H)), gone = full - (H < 520 ? .14 : .09);
    const set = tall.matches ? {} : { "--gone": (gone * 100).toFixed(1) + "%", "--full": (full * 100).toFixed(1) + "%", "--melt": (gone / full * 100).toFixed(1) + "%", "--k": ((1 - full) / .42).toFixed(3), "--rise": (full + .04).toFixed(3) };
    ["--gone", "--full", "--melt", "--k", "--rise"].forEach(n => set[n] ? reader.style.setProperty(n, set[n]) : reader.style.removeProperty(n)); };
  // «reduce motion» gives every property of every element a 1 ms transition, so a layout that has just changed still measures as the old one: no transitions while the page is measured
  const hush = f => { if (!calm.matches || reader.classList.contains("still")) return f(); reader.classList.add("still"); try { return f(); } finally { void reader.offsetWidth; reader.classList.remove("still"); } };
  const measure = () => hush(() => {
    const w = reader.clientWidth, h = reader.clientHeight; if (!alive || !w || !h || !on()) return;
    if (w !== W || Math.abs(h - H) > 90) { W = w; H = h; reader.style.setProperty("--H", H + "px"); }
    room(); if (film) reader.style.setProperty("--stage", lens.stage() + "px");
    gone = parseFloat(getComputedStyle(reader).getPropertyValue("--gone")) / 100; reader.style.setProperty("--cut", Math.round(H * (gone - .01)) + "px");
    const o = reader.getBoundingClientRect().top - scroll.scrollTop, last = scroll.scrollHeight - scroll.clientHeight - 2;   // where the text would start with nothing scrolled, and how far it can go
    scenes.forEach(s => {
      const r = s.part.getBoundingClientRect(), next = s.part.nextElementSibling; s.top = (s.mark ? s.mark.getBoundingClientRect() : r).top - o; s.bottom = r.bottom - o;
      // the picture comes in once the paragraph before has left the middle of the screen, and goes when its own last line has dissolved
      s.enter = s.cut ? s.cut.m.getBoundingClientRect().top - o - H * .72 : s.part.classList.contains("first") ? -1 : s.top - H * (joined(s.part.previousElementSibling) ? .90 : .26);
      s.leave = joined(next) ? s.bottom - H * .90 : next ? s.bottom - H * (gone + .38) : Infinity;
      Object.assign(s, fit(s.pic, W, H));
      s.imgs.forEach(i => { i.style.width = s.iw + "px"; i.style.height = s.ih + "px"; });
      // the view arrives when its sentence is in the middle of the reading area (or at the very end of the story, on a tall screen that never brings it that high)
      let was = s.enter, f = s.base = frame(s, s); s.keys = []; s.eye = null;
      s.marks.forEach(k => { const there = Math.min(last, k.m.getBoundingClientRect().top - o - H * (k.when || gone + (k.all ? .08 : .12))), from = Math.max(was, there - H * (k.over || (k.all ? .50 : k.y != null ? .42 : .36))); if (there > from) { const to = frame(s, k); s.keys.push([from, there, f, to]); was = there; f = to; } });
      s.sill = Math.round(s.ih * .13); s.edges.forEach(([a, b]) => { a.style.height = Math.round(s.ih * .20) + "px"; b.style.height = s.sill + "px"; });
    });
    scenes.forEach((s, i) => { if (!s.end) s.leave = scenes[i + 1].enter; });
    if (film) lens.fit(o, last);      // it also sets when each picture comes and goes
    wide = edges(); knit();
  });
  const load = s => { if (s.asked || performance.now() < (s.again || 0)) return; s.asked = true; const t = performance.now();
    s.imgs = (s.cams || s.layers).map((l, k) => { const i = photo(s.pic, at, s.iw, s.fails ? "webp" : kind); i.alt = k || s.cut ? "" : s.pic.alt || ""; i.style.width = s.iw + "px"; i.style.height = s.ih + "px"; l.prepend(i); return i; });
    const done = i => new Promise((ok, no) => { const dec = () => i.decode ? i.decode().then(ok, () => i.naturalWidth ? ok() : no()) : ok(); if (i.complete && i.naturalWidth) dec(); else { i.onload = dec; i.onerror = no; } });
    const mine = s.imgs; Promise.all(mine.map(done)).then(() => { if (mine !== s.imgs) return; if (performance.now() - t > 3500) slow = true; s.ready = true; s.fails = 0; if (alive) draw(); })
      // no answer: the lines go on over the dark, and the picture is asked for again a little later (or as soon as the connection is back)
      .catch(() => { if (mine !== s.imgs) return; drop(s); s.fails = (s.fails || 0) + 1; const wait = Math.min(20000, 700 * 2 ** s.fails); s.again = performance.now() + wait; setTimeout(() => { if (alive) draw(); }, wait + 20); }); };
  const drop = s => { s.imgs.forEach(i => { i.onload = i.onerror = null; i.remove(); if (camera && !s.ready) { i.removeAttribute("srcset"); i.removeAttribute("src"); } }); s.imgs = []; s.asked = s.ready = false; };
  const back2 = () => { scenes.forEach(s => { s.again = 0; }); draw(); };
  const put = (e, k, v) => { if (e["_" + k] !== v) { e["_" + k] = v; e.style[k] = v; } };                      // a picture that stands still costs nothing
  const glide = (s, y, now) => { if (!s || !s.imgs.length) return;
    let f = s.base; for (const [a, b, m, n] of s.keys) { if (y <= a) break; const t = Math.min(1, (y - a) / (b - a)), u = calm.matches ? +(t > .5) : t * t * (3 - 2 * t); f = m.map((v, i) => v + (n[i] - v) * u); }
    if (!s.soft) { s.imgs.forEach(i => put(i, "transform", `translate3d(${(-f[0] * s.iw).toFixed(2)}px,${(-f[1] * s.iw).toFixed(1)}px,0)`)); return; }
    // a scene that steps back or tilts: the view follows the scrolling softly (about a tenth of a second behind), so uneven finger steps never show
    const e = s.eye, q = e && now && s === cur && !calm.matches ? 1 - Math.exp(-Math.min(50, now - e.now) / 90) : 1, g = e ? e.f.map((v, i) => v + (f[i] - v) * q) : f, far = g.some((v, i) => Math.abs(v - f[i]) > .0004);
    s.eye = { f: far ? g : f, now }; if (far) frameAsk = frameAsk || requestAnimationFrame(draw);
    const [L, T, R] = s.eye.f, w = W / R, z = w / s.iw, top = -T * w, foot = top + s.ih * z;
    s.imgs.forEach(i => put(i, "transform", `translate3d(${(-L * w).toFixed(2)}px,${top.toFixed(2)}px,0) scale(${z.toFixed(5)})`));
    // the picture's own head and foot melt into the dark as soon as they stand inside the screen
    const low = (tall.matches ? H * .80 : H) - foot; s.edges.forEach(([a, b]) => { put(a, "opacity", Math.min(1, Math.max(0, top / 10)).toFixed(3)); put(b, "opacity", Math.min(1, Math.max(0, (low - 1) / 10)).toFixed(3));
      put(a, "transform", `translate3d(0,${(top - 1.5).toFixed(2)}px,0) scaleY(${z.toFixed(4)})`); put(b, "transform", `translate3d(0,${(foot + 1.5 - s.sill).toFixed(2)}px,0) scaleY(${z.toFixed(4)})`); }); };
  const show = s => { if (s === cur) return; old = cur; cur = s; if (s) s.eye = null; reader.classList.toggle("lit", !!s);
    [s, old].forEach(e => e && e.layers.forEach(l => { if (!l.classList.contains("near")) { l.classList.add("near"); void l.offsetWidth; } }));      // in the page first, so that it can fade in
    scenes.forEach(e => e.layers.forEach(l => { l.classList.toggle("on", e === s); l.classList.toggle("under", e === old && !!s); if (e !== s && e !== old && e !== gone1) l.classList.remove("near"); })); gone1 = old;      // three at the most, however fast the finger
    clearTimeout(tidy); tidy = setTimeout(() => { old = gone1 = null; scenes.forEach(e => { if (e !== cur) e.layers.forEach(l => l.classList.remove("near", "under")); }); }, 1500); };
  const draw = time => { frameAsk = 0; if (!alive || !on() || !H) return; const y = scroll.scrollTop; let now = null;
    if (led) led.read(y, time || performance.now()); else {
    // pictures: the one of this place first; once it is here, the next (and the one just left) if they are near. Far ones are let go
    let at0 = scenes.findIndex(s => y < s.leave); if (at0 < 0) at0 = scenes.length - 1; const here = scenes[at0];
    scenes.forEach((s, i) => { if (s === here || (Math.abs(i - at0) === 1 && (here.ready || here.fails) || film && i === at0 + 2 && scenes[i - 1].ready && y > s.enter - H * 1.1) && y > s.enter - H * 2.5 && y < s.leave + H * 2) { if (y > s.enter - H * 2.5) load(s); }
      else if (s.ready && s !== cur && s !== old && (y < s.enter - H * 5 || y > s.leave + H * 4)) drop(s); });
    let before = null; for (const s of scenes) {
      if (y >= s.enter && y < s.leave) now = s.ready ? s : before && before.part === s.part && before.ready ? before : now;      // a new view that is still loading: the one before it stays
      if (s.end && !film) s.part.classList.toggle("past", s.ready && y >= s.leave); before = s; }
    if (film) lens.aim(now, y); else { show(now); glide(cur, y, time); glide(old, y, time); } }
    // controls: gone after 40px of reading on, back after 24px of scrolling back, always there at both ends and while the text size is open
    const max = scroll.scrollHeight - scroll.clientHeight; if (Math.abs(y - seen) > H * .8) turn = y; seen = y; turn = away ? Math.max(turn, y) : Math.min(turn, y);
    if (!away && y > turn + 40 && y > H * (film ? .04 : .3) && y < max - 40 && !reader.querySelector(".rfpop.on")) step(true, y); else if (away && (y < turn - 24 || y > max - 24 || y < 40)) step(false, y); };
  const step = (yes, y) => { away = yes; turn = y; reader.classList.toggle("away", yes); };

  /* ---- film: a sequence of close-ups out of one picture (the owner's brief, Dec 27: «Hidden Cinematic Viewport Transitions») ----
     shots.json: {picture: {open, shots: [{at, x, y, w}]}}. When the sentence that starts with "at" is being read, the camera shows the part of the picture round the point x, y
     (0 .. 1) that is "w" of its width wide; {at, "all": true} steps back to the whole picture (with x, y, w: to that much of it); "when" = height of the sentence on the screen at that moment.
     {at, "dark": true} puts the light out until the next close-up (somebody lowers his camera); "in": true = out of the whole picture the camera goes in to this one instead of through the dark.
     In scenes.json a film scene may say "at" instead of from / to: its picture takes over at that sentence, in the middle of a paragraph; "when" there = height of its first line when it does.
     A picture first shows itself whole, then the camera goes in to its first close-up while the dark closes round it ("open": false, or a picture that was there before, starts with the close-up).
     From one close-up to the next the light goes down, the camera is already on its way, and the new one comes out of the dark while the camera settles; when the two lie close
     together the camera simply glides over. All of it runs on time, never on the finger: transform and opacity only, handed to the compositor.
     The window with the picture stands still in the upper part of the screen; the story runs under it in its own section (his brief of the same night: picture above, words below, nothing overlaps). */
  const timed = film && (() => {
    const sets = [front].map(h => { const iris = document.createElement("canvas"), dark = box("im-dark"); iris.className = "im-iris"; h.append(iris, dark); return { iris, dark }; });
    const irises = sets.map(e => e.iris), darks = sets.map(e => e.dark), T = p => `translate3d(${p[0].toFixed(2)}px,${p[1].toFixed(2)}px,0) scale(${p[2].toFixed(5)})`, S = (k, y = k) => `scale(${k.toFixed(4)},${y.toFixed(4)})`;
    let shot = null, want = null, phase = "dark", run = [], timer = 0, turnNo = 0, w0 = 0, h0 = 0, hs = 0, wp = 0, rx = 0, ry = 0, cy = 0;        // hs = height of the part above the text; the frame is an oval: rx, ry = its half axes, wp = its width, cy = the height of its middle
    const same = (a, b) => a === b || !!a && !!b && a.s === b.s && a.k === b.k, view = q => q.k < 0 ? q.s.wide : q.s.shots[q.k];
    const set = (l, k, v) => l.forEach(e => { e.style[k] = v; }), wait = (ms, f) => { clearTimeout(timer); timer = setTimeout(f, ms); };
    const play = (l, frames, o) => l.forEach(e => run.push(e.animate(frames, { fill: "backwards", ...o })));
    const stop = () => { run.forEach(a => a.cancel()); run = []; clearTimeout(timer); };
    // what is on the screen at this moment, also in the middle of a move; everything stops there
    const freeze = () => { const m = shot && new DOMMatrixReadOnly(getComputedStyle(shot.s.cams[0]).transform), i = getComputedStyle(irises[0]), n = { p: m && [m.m41, m.m42, m.a], dark: +getComputedStyle(darks[0]).opacity, open: i.transform };
      if (shot) set(shot.s.cams, "transform", T(n.p)); set(darks, "opacity", n.dark); set(irises, "transform", n.open); stop(); return n; };
    // the way from one place to another: the point it is about goes straight to its new place on the screen while the picture grows evenly round it
    const ease = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2, soft = t => t * t * t * (t * (6 * t - 15) + 10);
    const way = (a, b, fx, fy, e, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const p = e(i / n), z = a[2] * (b[2] / a[2]) ** p, x = a[0] + fx * a[2], y = a[1] + fy * a[2]; return { transform: T([x + (b[0] + fx * b[2] - x) * p - fx * z, y + (b[1] + fy * b[2] - y) * p - fy * z, z]) }; });
    const put = s => scenes.forEach(e => e.layers.forEach(l => { l.classList.toggle("near", e === s); l.classList.toggle("on", e === s); }));
    const edge = () => shot.s.cams.forEach(c => c.classList.toggle("whole", shot.k >= 0 && !!view(shot).all));
    const rested = () => { phase = "rest"; next(); };
    // out of the dark: the camera is still arriving from the side it came from
    const rise = async from => { const no = ++turnNo; stop(); if (!want || view(want).dark) { shot = want; phase = "dark"; put(null); return; }
      const goal = want, s = goal.s, v = view(goal), f = v.f, other = !shot || shot.s !== s || view(shot).dark; phase = "dark"; shot = goal; cur = s; set(s.cams, "transform", T(f)); set(darks, "opacity", 1);
      if (other) { put(s); await Promise.race([Promise.all(s.imgs.map(i => i.decode ? i.decode().catch(() => {}) : 0)), new Promise(r => setTimeout(r, 260))]); if (no !== turnNo || !alive) return; if (!same(want, goal)) return rise(from); }
      let a = f; if (!calm.matches) { const q = v.all ? 1.035 : .95; a = [W / 2 - (W / 2 - f[0]) * q, cy - (cy - f[1]) * q, f[2] * q];
        if (from && from.s === s && !v.all && !view(from).all && !view(from).dark) { const o = view(from), dx = (v.x - o.x) * s.iw * f[2], dy = (v.y - o.y) * s.ih * f[2], d = Math.hypot(dx, dy) || 1, m = Math.min(d * .12, wp * .15) / d; a = [a[0] + dx * m, a[1] + dy * m, a[2]]; } }
      phase = "rise"; edge(); set(darks, "opacity", 0); set(irises, "transform", S(1));
      if (calm.matches) { play(darks, [{ opacity: 1 }, { opacity: 0 }], { duration: 280 }); return wait(300, rested); }
      play(s.cams, [{ transform: T(a) }, { transform: T(f) }], { duration: 2600, easing: "cubic-bezier(.14,.62,.2,1)" });
      play(darks, [{ opacity: 1 }, { opacity: 0 }], { duration: 1150, delay: 40, easing: "cubic-bezier(.32,0,.3,1)" });
      play(irises, [{ transform: S(.82) }, { transform: S(1) }], { duration: 1700, easing: "cubic-bezier(.2,.5,.2,1)" });
      wait(v.all ? 1500 : 900, rested); };
    // into the dark: the light closes from the edges and the camera sets off towards the next close-up
    const dim = () => { const n = freeze(), from = shot, s = shot.s; ++turnNo; phase = "dim"; const t = calm.matches ? 160 : 130 + 470 * (1 - n.dark); let to = n.p;
      if (!calm.matches && want && want.s === s && !view(want).all && !view(want).dark) { const v = view(want), dx = W / 2 - (n.p[0] + v.x * s.iw * n.p[2]), dy = cy - (n.p[1] + v.y * s.ih * n.p[2]), d = Math.hypot(dx, dy) || 1, m = Math.min(d * .12, wp * .15) / d; to = [n.p[0] + dx * m, n.p[1] + dy * m, n.p[2]]; }
      set(s.cams, "transform", T(to)); set(darks, "opacity", 1); set(irises, "transform", S(.88));
      play(s.cams, [{ transform: T(n.p) }, { transform: T(to) }], { duration: t, easing: "cubic-bezier(.55,0,.85,.6)" });
      play(darks, [{ opacity: n.dark }, { opacity: 1 }], { duration: t, easing: "cubic-bezier(.42,0,.68,1)" });
      if (!calm.matches) play(irises, [{ transform: n.open }, { transform: S(.88) }], { duration: t, easing: "cubic-bezier(.4,0,.8,.7)" });
      wait(t + 40, () => rise(from)); };
    // in the light: from the whole picture into the close-up (the dark closes round it), back out again, or over to a place close by
    const travel = zoom => { const n = freeze(), s = shot.s, v = view(want), about = v.all ? view(shot) : v, t = zoom ? 2700 : 1900; ++turnNo; const a = about.all ? [.5, .5] : [about.x, about.y]; shot = want; phase = "travel"; edge();
      set(s.cams, "transform", T(v.f)); set(darks, "opacity", 0); set(irises, "transform", S(1));
      play(s.cams, way(n.p, v.f, a[0] * s.iw, a[1] * s.ih, zoom ? soft : ease), { duration: t, easing: "linear" });
      play(darks, zoom ? [{ opacity: n.dark }, { opacity: 0 }] : [{ opacity: n.dark, easing: "ease-in-out" }, { opacity: .5, offset: .46, easing: "ease-in-out" }, { opacity: 0 }], { duration: zoom ? 500 : t });
      play(irises, [{ transform: n.open }, { transform: S(1) }], { duration: zoom ? t * .92 : t, easing: "cubic-bezier(.5,0,.3,1)" });
      wait(t * .82, rested); };
    // two close-ups are neighbours when the second one is already partly in the frame of the first
    const beside = (a, b) => { const v = view(a), q = view(b), z = q.f[2]; return Math.hypot((v.x - q.x) * a.s.iw * z, (v.y - q.y) * a.s.ih * z) < wp * .78; };
    const next = () => { if (same(want, shot)) return; if (!shot || phase === "dark") return rise(null); if (phase === "dim") return;                          // it looks again once it is dark
      if (want && want.s === shot.s && !view(want).dark && !calm.matches) { const a = !!view(shot).all, b = !!view(want).all;
        if (phase === "rise" && shot.k < 0) return;                                                                                             // the whole picture is seen first; rested() asks again
        if (a !== b) { if (b || want.k === 0 || shot.k > want.k || view(want).in) return travel(true); } else if (phase !== "travel" && beside(shot, want)) return travel(false); }
      dim(); };
    return {
      // the part above the text: 30 % of the screen, the story has the other 70 (his numbers, Dec 27, 22:58). A low screen (a small laptop, a phone on its side) gives it up to 240 px
      stage() { return Math.round(W < 700 ? H * (H < 520 ? .42 : .30) : Math.max(H * .30, Math.min(240, H * .40))); },
      // places of the camera on this screen, and the scroll position from which each close-up is the one being read
      fit(o, last) {
        const clip = (v, a, b) => Math.min(b, Math.max(a, v)); hs = lens.stage();
        // the oval lies, like the pictures: never as wide as the screen, nor wider than the story's lines. On a phone it starts where the switch ends, so nothing stands on the picture
        const top = H < 520 ? 4 : W < 700 ? 42 : 18, foot = hs - 2; ry = (foot - top) / 2; cy = (foot + top) / 2; rx = Math.min(W * .44, 300, ry * (W < 700 ? 1.62 : 1.8)); wp = rx * 2;
        const asp = rx / ry, air = asp / .81 * .76;
        scenes.forEach(s => { s.cams.forEach(c => { c.style.width = s.iw + "px"; c.style.height = s.ih + "px"; });
          const pose = v => { const z = wp / Math.min(1, asp * s.ih / s.iw, v.w * air) / s.iw; return [clip(W / 2 - v.x * s.iw * z, W / 2 + rx - s.iw * z, W / 2 - rx), clip(cy - (v.y == null ? .5 : v.y) * s.ih * z, cy + ry - s.ih * z, cy - ry), z]; };
          const z1 = Math.min(wp / s.iw, ry * 2 / s.ih);      // seen whole
          s.wide.f = pose(s.wide); s.shots.forEach(v => { v.f = v.dark ? null : v.all && !v.w ? [(W - s.iw * z1) / 2, cy - s.ih * z1 / 2, z1] : pose(v); }); });
        // when: the sentence stands in the middle of the story's section. Never closer together than two lines; "dense" in scenes.json (a short story with many views): on a wide
        // column, where a line holds twice the words, one line is enough
        const low = hs / H, two = conf.dense && W >= 700 ? 46 : 84, spot = w => H * (low + (1 - low) * .41 + (w - .70));
        let at = -1; scenes.forEach((s, n) => { s.enter = n ? Math.max(s.mark || s.when ? s.top - spot(s.when || .70) : s.top - H * (low + (1 - low) * .70), at + two) : -1; at = s.enter;
          s.shots.forEach((v, i) => { v.there = !i && s.near ? s.enter : Math.max(v.m.getBoundingClientRect().top - o - spot(v.when || (i ? .70 : .76)), at + (i ? two : n ? two * 2 / 3 : 13)); at = v.there; }); });
        let end = last - 2; for (const s of [...scenes].reverse()) { for (const v of [...s.shots].reverse()) { v.there = Math.min(v.there, end); end = v.there - 40; } s.enter = Math.min(s.enter, end + (s.near ? 40 : 0)); end = s.enter - 40; }
        scenes.forEach((s, n) => { s.leave = scenes[n + 1] ? scenes[n + 1].enter : Infinity; });
        if (w0 === W && h0 === hs) return; w0 = W; h0 = hs; stop();
        // the dark round the oval: drawn once, small, and stretched; its edge melts like the cover's in Reading, beyond it pure black
        const cw = 260, tall2 = 2.7, ch = Math.round(cw * hs * tall2 / (W * 2)), px = new ImageData(cw, ch);
        for (let j = 0, i = 3; j < ch; j++) for (let k = 0; k < cw; k++, i += 4) { const d = Math.hypot(((k + .5) / cw - .5) * W * 2 / rx, ((j + .5) / ch - .5) * hs * tall2 / ry), e = Math.min(1, Math.max(0, (d - .70) / .29)); px.data[i] = Math.round(255 * e * e * (3 - 2 * e)); }
        irises.forEach(c => { c.width = cw; c.height = ch; c.getContext("2d").putImageData(px, 0, 0); Object.assign(c.style, { width: W * 2 + "px", height: hs * tall2 + "px", left: -W / 2 + "px", top: cy - hs * tall2 / 2 + "px" }); });
        if (shot && !view(shot).dark) { const v = view(shot); set(shot.s.cams, "transform", T(v.f)); set(darks, "opacity", 0); set(irises, "transform", S(1)); phase = "rest"; } },
      aim(s, y) { let k = -1; if (s) { if (s.near) k = 0; s.shots.forEach((v, i) => { if (y >= v.there - (want && want.s === s && want.k >= i ? 30 : 0)) k = Math.max(k, i); }); reader.classList.add("lit"); }
        const q = s ? { s, k } : null; if (!same(q, want)) { want = q; next(); } },
      reset() { ++turnNo; stop(); shot = want = null; phase = "dark"; put(null); set(darks, "opacity", 1); set(irises, "transform", S(1)); },
      now: () => ({ pic: shot && shot.s.pic.file, k: shot && shot.k, phase }), table: () => scenes.map(s => [s.pic.file, Math.round(s.enter), s.shots.map(v => Math.round(v.there)), Math.round(s.leave), s.near ? 0 : -1]),
      geo: () => ({ W, hs, wp, rx, ry, cy, iris: irises[0], dark: darks[0] })
    };
  })();
  const led = film && camera ? camera({ lens: timed, scenes, load, drop, calm, reader, size: () => [W, H], slow: () => slow }) : null, lens = led || timed;

  let was = ""; const size = () => [reader.clientWidth, reader.clientHeight, body.offsetHeight].join();
  // the words under the reader's eyes stay there when the text size, the theme, the font or turning the phone changes the layout
  const eye = () => reader.getBoundingClientRect().top + reader.clientHeight * EYE;
  const note = () => { const y = eye(), p = all.find(p => p.getBoundingClientRect().bottom > y) || all[all.length - 1], r = p.getBoundingClientRect(); spot = scroll.scrollTop > 40 ? { p, part: (y - r.top) / Math.max(1, r.height) } : null; };
  const hold = () => { if (!spot || performance.now() - moved < 160) return; const r = spot.p.getBoundingClientRect(), d = r.top + spot.part * r.height - eye(); if (Math.abs(d) > 2) scroll.scrollTop += d; };
  const onScroll = () => { if (size() === was) moved = performance.now(); frameAsk = frameAsk || requestAnimationFrame(draw); clearTimeout(rest); rest = setTimeout(note, 180); };
  let held = false; const onHold = e => { held = e.type === "touchstart"; };
  const onDown = () => { popped = !!reader.querySelector(".rfpop.on"); };                                      // a tap that only closes the text size box leaves the controls alone
  const onTap = () => { if (on() && !popped && performance.now() - moved > 250) step(!away && scroll.scrollTop > H * (film ? .04 : .3), scroll.scrollTop); };
  const onMouse = e => { if (away && e.pointerType === "mouse" && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) step(false, scroll.scrollTop); };
  const ears = [["scroll", onScroll, { passive: true }], ["pointerdown", onDown, { passive: true, capture: true }], ["click", onTap], ["pointermove", onMouse, { passive: true }], ["touchstart", onHold, { passive: true }], ["touchend", onHold, { passive: true }], ["touchcancel", onHold, { passive: true }]];
  ears.forEach(a => scroll.addEventListener(...a));
  const relay = () => { const n = size(); if (n === was) return; const first = !was; was = n; pin = null; if (!on()) return; measure(); if (!first) { hold(); measure(); later(); } draw(); };
  const ro = new ResizeObserver(relay); ro.observe(reader); ro.observe(body); tall.addEventListener("change", relay); addEventListener("online", back2);
  const cover = reader.querySelector(".stcover"); if (cover && !cover.complete) cover.addEventListener("load", later, { once: true });      // the usual page's header has its height only now
  // put the page at y and keep it there for two frames: a page that was still gliding may not carry it on. On a very slow device two frames can be long: after 200 ms the reader's own scrolling is never undone
  const settle = y => { scroll.scrollTop = y; const put = turn = seen = scroll.scrollTop, t = performance.now(); let n = 0; const stay = () => { if (!alive || held || n++ > 1 || performance.now() - t > 200) return; if (Math.abs(scroll.scrollTop - put) > 2) scroll.scrollTop = put; requestAnimationFrame(stay); }; requestAnimationFrame(stay); note(); };

  const view = {
    shown: on, film: x => lens && (x ? lens.table() : lens.now()), led: () => led,
    // true = the scenes, false = the usual page, words only. Same words at the same height of the screen, whichever way
    dark(yes) { if (!alive || yes === on()) return; hush(() => { const y = scroll.scrollTop, both = [back, front]; clearTimeout(fade); away = false;
      if (yes) { plain = edges(); clearTimeout(tidy); scenes.forEach(s => s.layers.forEach(l => l.classList.remove("on", "under", "near"))); cur = old = null; W = 0;
        if (film) lens.reset(); reader.classList.add("scenes", "swap"); both.forEach(l => { l.classList.remove("out"); l.classList.add("live"); }); measure(); settle(swap(1, y)); was = size(); draw(); fade = setTimeout(() => reader.classList.remove("swap"), 900); }
      else { const to = swap(0, y); clearTimeout(soon); reader.classList.remove("scenes", "lit", "away"); reader.classList.add("swap"); both.forEach(l => l.classList.add("out")); settle(to); was = size();
        fade = setTimeout(() => { both.forEach(l => l.classList.remove("live", "out")); reader.classList.remove("swap"); }, 360); } }); },
    // the place as a part of the usual page (0 .. 1): what is saved and what the progress line shows; go() is the way back. The story is over only at the end of the scenes
    place: () => { const y = scroll.scrollTop; return Math.min(y < wide.max - 40 ? .98 : 1, Math.max(0, cross(0, y) / plain.max)); },
    // raw() = the same place as a part of the scenes: between two scenes a long way has the same place on the usual page, and a refresh should come back to the exact spot
    raw: () => +(scroll.scrollTop / wide.max).toFixed(5),
    go(part, raw) { const y = part * plain.max, own = raw * wide.max; settle(raw != null && Math.abs(cross(0, own) - y) < 90 ? own : cross(1, y)); draw(); },
    end() { if (!alive) return; alive = false; mo.disconnect(); ro.disconnect(); ears.forEach(a => scroll.removeEventListener(...a)); tall.removeEventListener("change", relay); removeEventListener("online", back2); [rest, soon, fade, tidy].forEach(clearTimeout); cancelAnimationFrame(frameAsk); if (film) lens.reset(); if (led) led.leave();
      back.remove(); front.remove(); if (film) reader.querySelector(".im-rule").remove(); reader.classList.remove("scenes", "lit", "away", "swap", "still", "film"); ["--H", "--cut", "--stage", "--gone", "--full", "--melt", "--k", "--rise"].forEach(v => reader.style.removeProperty(v)); if (ended) ended(); }
  };
  // closing the reader ends it and frees the pictures
  const mo = new MutationObserver(() => { if (!reader.classList.contains("on")) view.end(); }); mo.observe(reader, { attributes: true, attributeFilter: ["class"] });
  return view;
};

window.plumeScenes = { start, able };
})();
