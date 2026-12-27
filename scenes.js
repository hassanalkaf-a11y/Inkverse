/* Plũme picture scenes: the picture is the page and the story moves through it.
   Loaded by index.html only for a story that has "scenes": <version> in books.json, and only for whoever may see it (sceneOK).

   Order from back to front inside .reader: picture, story text (#rStage), the upper part of the same picture, dark foot, bar and dock.
   Lines rise out of the dark foot and dissolve into the photograph, so nothing has to be animated to show or hide them.

   stories/scenes/<id>/scenes.json
     pics:   {name: {file, w, h, sizes, alt}}          files are <file>-<size>.webp in the same folder
     scenes: [{pic, from, to, x, stops: [{at, x}]}]    from / to = words from the first and last paragraph of the scene
             x = the point of the picture (0 left .. 1 right) in the middle of a tall phone screen. The picture stays still while it is read;
             when the sentence that starts with "at" comes up, it glides to the next x with the reader's own scrolling, never by itself.
             {at, x, "cut": true} changes the view with a dissolve instead of a glide: for a jump to the other end of the picture.
             {at, "all": true} pulls the view back instead until the whole picture is on the screen, its foot where the lines dissolve.
   The controls (text size, light, dock arrow) step back while reading on and return on scrolling back, a tap, or at either end.
   The words are never changed or moved; a scene's paragraphs only get a <section> around them. Paragraphs outside every scene stay on the plain dark page. If a sentence is missing
   or a picture cannot load, that scene is plain text. Everything is scoped to .reader.scenes: without that class the reader is the usual one.

   Two ways to read, one place: dark(true) = the scenes, dark(false) = the usual page with words only. Both have the same column of text, so
   every line keeps its words. For each paragraph edge the module knows where it stands in both layouts (knots); switching, saving and coming
   back all go through them, and the saved place and progress are always those of the usual page.
   Cost while scrolling: one passive listener, one frame callback, two transforms. No filters. */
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
.im-front{z-index:2;bottom:auto;height:var(--full);-webkit-mask-image:linear-gradient(to bottom,#000 80.8%,transparent);mask-image:linear-gradient(to bottom,#000 80.8%,transparent)}
.im-pic{position:absolute;inset:0;background:rgb(var(--ground));opacity:0;visibility:hidden;transition:opacity 1.3s cubic-bezier(.4,0,.2,1),visibility 0s 1.3s}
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
.im-edge.foot{background:linear-gradient(to top,rgb(var(--ground)) 3px,rgba(var(--ground),.62) 36%,rgba(var(--ground),0))}
.im-pic.on .im-edge,.im-pic.under .im-edge{will-change:transform,opacity}
.reader.scenes .im-scene.wide{padding-bottom:calc(var(--H,100svh)*.62)}      /* a quiet moment with the whole picture before the next scene */

.reader.scenes .rstage{position:absolute;inset:0;z-index:1;padding:0;overflow-x:hidden;overscroll-behavior:contain;outline:0}
.reader.scenes.txt .rtext{max-width:668px;padding:0 36px 204px}   /* the usual page's column exactly: 14 + 22 at each side, 596 at most, and 190 + 14 under the last line */
.reader.scenes .sthead{margin:0;padding:calc(var(--H,100svh)*.60) 0 calc(var(--H,100svh)*.14);border:0}
.reader.scenes .stcover,.reader.scenes .stmeta{display:none}
.reader.scenes .sthead h1{margin:0;font:400 clamp(46px,12.4vw,84px)/1.25 var(--display);color:#efe9f8;text-shadow:0 2px 3px rgba(0,0,0,.55),0 0 34px rgba(5,3,10,.7)}
/* a scene: room for the picture alone first, then its paragraphs */
.reader.scenes .im-scene{color:#f1ebdf;text-shadow:0 1px 2px rgba(0,0,0,.6),0 0 16px rgba(5,3,10,.55);padding-top:calc(var(--H,100svh)*.74);padding-bottom:calc(var(--H,100svh)*.40);transition:opacity .9s}
.reader.scenes .im-scene+.im-scene{padding-top:calc(var(--H,100svh)*.04)}
.reader.scenes .im-scene.first{padding-top:0}
.reader.scenes .im-scene.last{padding-bottom:0}
.reader.scenes .im-scene.past{opacity:0}                       /* its lines already dissolved into the picture, so they don't come back when it goes */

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
html.ns .reader.leave .im-back,html.ns .reader.leave .im-front{animation:rbFadeOut .2s var(--ease-exit) both}

/* tablets on their side and laptops: the whole photograph, text a little lower */
@media (orientation:landscape){
  .reader{--gone:49%;--full:58%}
  .im-front{-webkit-mask-image:linear-gradient(to bottom,#000 84.4%,transparent);mask-image:linear-gradient(to bottom,#000 84.4%,transparent)}
  .im-pic::after{background:linear-gradient(to bottom,rgba(var(--ground),.5),rgba(var(--ground),0) 14%),radial-gradient(58% 62% at 50% 100%,rgba(var(--ground),.84) 30%,rgba(var(--ground),0)),linear-gradient(to top,rgba(var(--ground),.90),rgba(var(--plum),.52) 34%,rgba(var(--plum),0) 62%)}
  .reader.scenes .sthead{padding:calc(var(--H,100svh)*.62) 0 calc(var(--H,100svh)*.08)}
}
@media (orientation:landscape) and (max-height:520px){
  .reader{--gone:24%;--full:38%}
  .im-front{-webkit-mask-image:linear-gradient(to bottom,#000 63%,transparent);mask-image:linear-gradient(to bottom,#000 63%,transparent)}
  .reader.scenes .sthead{padding-top:calc(var(--H,100svh)*.42)}
  .im-pic::after{background:linear-gradient(to top,rgba(var(--ground),.95) 8%,rgba(var(--ground),.80) 40%,rgba(var(--plum),.66) 60%,rgba(var(--plum),0) 92%)}
}
@media (prefers-reduced-motion:reduce){.im-pic,.im-pic.on{transition-duration:.25s,0s}.im-pic.under{transition-delay:.25s}}`;
document.head.append(style);

const calm = matchMedia("(prefers-reduced-motion:reduce)"), tall = matchMedia("(orientation:portrait)");
const box = cls => { const e = document.createElement("div"); e.className = cls; return e; };
// size of a picture on this screen: 80% of the height on a tall one (its foot is dark anyway), the whole screen on a wide one
const fit = (p, W, H) => { const fh = tall.matches ? H * .80 : H, k = p.w / p.h, w = Math.max(W, fh * k) * (tall.matches ? 1 : 1.05); return { iw: w, ih: w / k, fh }; };
const photo = (p, at, w) => { const i = new Image(); i.decoding = "async"; i.sizes = Math.round(w) + "px"; i.srcset = p.sizes.map(n => `${at(`${p.file}-${n}.webp`)} ${n}w`).join(", "); i.src = at(`${p.file}-${p.sizes[0]}.webp`); return i; };

// reader = .reader, scroll = #rStage, body = the element that holds the paragraphs, at(file) = address of a scene file, ended() = called once when it is over
const start = ({ reader, scroll, body, conf, at, ended }) => {
  const back = box("im-back"), front = box("im-front");
  reader.prepend(back); scroll.after(front);

  // a scene's paragraphs go into one section, in their own order, with everything that stands between them
  const all = [...body.querySelectorAll("p")], end = body.querySelector(".stend");
  const scenes = conf.scenes.flatMap(c => {
    const a = all.findIndex(p => p.textContent.includes(c.from)), b = all.findIndex((p, i) => i >= a && p.textContent.includes(c.to));
    if (a < 0 || b < 0 || !conf.pics[c.pic]) return [];
    const own = all.slice(a, b + 1), run = [], part = document.createElement("section"); part.className = "im-scene";
    for (let e = own[0]; e; e = e.nextElementSibling) { run.push(e); if (e === all[b]) break; }
    own[0].before(part); part.append(...run);
    if (!part.previousElementSibling) part.classList.add("first");
    if (part.nextElementSibling === end) { part.classList.add("last"); if (end) part.append(end); }
    // where the sentences that turn the view begin (a range over their first letter; the paragraphs themselves stay untouched)
    const marks = (c.stops || []).map(k => { for (const p of own) for (const n of p.childNodes) { const i = n.nodeType === 3 ? n.data.indexOf(k.at) : -1; if (i < 0) continue;
      const m = document.createRange(); m.setStart(n, i); m.setEnd(n, i + 1); return { m, all: !!k.all, cut: !!k.cut, x: k.all ? .5 : k.x }; } return null; }).filter(Boolean);
    // a scene has one view of its picture, and one more for every cut
    const views = [{ x: c.x, marks: [] }]; marks.forEach(k => { if (k.cut) views.push({ x: k.x, cut: k, marks: [] }); else views[views.length - 1].marks.push(k); });
    return views.map((v, i) => {
      const layers = [back, front].map(h => { const l = box(v.cut ? "im-pic cut" : "im-pic"); h.append(l); return l; }), wide = v.marks.some(k => k.all), edges = [];
      if (wide) { part.classList.add("wide"); layers.forEach(l => { const a = box("im-edge"), b = box("im-edge foot"); l.append(a, b); edges.push([a, b]); }); }
      return { ...v, part, pic: conf.pics[c.pic], layers, wide, edges, end: i === views.length - 1, imgs: [], keys: [], ready: false }; });
  });

  let W = 0, H = 0, cur = null, old = null, frame = 0, gone = .42, alive = true, spot = null, moved = 0, rest = 0, turn = 0, seen = 0, away = false, popped = false;
  let plain = null, wide = null, knots = [[0, 0]], pin = null, soon = 0, fade = 0; const EYE = .64;                          // EYE = the height of the screen where the eyes read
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
  const measure = () => {
    const w = reader.clientWidth, h = reader.clientHeight; if (!alive || !w || !h || !on()) return;
    if (w !== W || Math.abs(h - H) > 90) { W = w; H = h; reader.style.setProperty("--H", H + "px"); }
    gone = parseFloat(getComputedStyle(reader).getPropertyValue("--gone")) / 100; reader.style.setProperty("--cut", Math.round(H * (gone - .01)) + "px");
    const o = reader.getBoundingClientRect().top - scroll.scrollTop;                                          // where the text would start with nothing scrolled
    scenes.forEach(s => {
      const r = s.part.getBoundingClientRect(), next = s.part.nextElementSibling; s.top = r.top - o; s.bottom = r.bottom - o;
      // the picture comes in once the paragraph before has left the middle of the screen, and goes when its own last line has dissolved
      s.enter = s.cut ? s.cut.m.getBoundingClientRect().top - o - H * .72 : s.part.classList.contains("first") ? -1 : s.top - H * (joined(s.part.previousElementSibling) ? .90 : .26);
      s.leave = joined(next) ? s.bottom - H * .90 : next ? s.bottom - H * (gone + .38) : Infinity;
      Object.assign(s, fit(s.pic, W, H)); const k = s.pic.w / s.pic.h;
      s.imgs.forEach(i => { i.style.width = s.iw + "px"; i.style.height = s.ih + "px"; });
      // the view arrives when its sentence is in the middle of the reading area
      let was = s.enter, x = s.x, z = 0; s.keys = []; s.eye = null;
      s.marks.forEach(k => { const there = k.m.getBoundingClientRect().top - o - H * (gone + (k.all ? .08 : .12)), from = Math.max(was, there - H * (k.all ? .50 : .36)); if (there > from) { s.keys.push([from, there, x, k.x, z, +k.all]); was = there; x = k.x; z = +k.all; } });
      // seen whole: as wide as the screen, its foot where the lines dissolve
      if (s.wide) { s.aw = W; s.ah = W / k; s.at = Math.max(0, H * gone - s.ah); const hs = [Math.round(s.ah * .20), Math.round(s.ah * .13)]; s.edges.forEach(e => e.forEach((g, i) => { g.style.height = hs[i] + "px"; })); s.hs = hs; }
    });
    scenes.forEach((s, i) => { if (!s.end) s.leave = scenes[i + 1].enter; });
    wide = edges(); knit();
  };
  const load = s => { if (s.asked) return; s.asked = true;
    s.imgs = s.layers.map((l, k) => { const i = photo(s.pic, at, s.iw); i.alt = k || s.cut ? "" : s.pic.alt || ""; i.style.width = s.iw + "px"; i.style.height = s.ih + "px"; l.prepend(i); return i; });
    const done = i => new Promise((ok, no) => { const dec = () => i.decode ? i.decode().then(ok, () => i.naturalWidth ? ok() : no()) : ok(); if (i.complete && i.naturalWidth) dec(); else { i.onload = dec; i.onerror = no; } });
    Promise.all(s.imgs.map(done)).then(() => { s.ready = true; if (alive) draw(); }).catch(() => { s.asked = false; s.imgs.forEach(i => i.remove()); s.imgs = []; s.fails = (s.fails || 0) + 1; }); };
  const glide = (s, y, now) => { if (!s || !s.imgs.length) return;
    let c = s.x, z = 0; for (const [a, b, m, n, p, q] of s.keys) { if (y <= a) break; const t = Math.min(1, (y - a) / (b - a)), u = calm.matches ? +(t > .5) : t * t * (3 - 2 * t);
      if (p === q) { c = m + (n - m) * u; z = p; } else { c = q ? m : n; z = p + (q - p) * u; } }
    const spare = s.iw - W, x = Math.min(spare, Math.max(0, tall.matches ? c * s.iw - W / 2 : spare * c)), v = (s.ih - s.fh) * .3;
    if (!s.wide) { s.imgs.forEach(i => { i.style.transform = `translate3d(${-x.toFixed(2)}px,${-v.toFixed(1)}px,0)`; }); return; }
    // a scene that pulls back: the view follows the scrolling softly (about a tenth of a second behind), so uneven finger steps never show in the zoom
    const e = s.eye, f = e && now && s === cur && !calm.matches ? 1 - Math.exp(-Math.min(50, now - e.now) / 90) : 1; s.eye = { x: e ? e.x + (x - e.x) * f : x, z: e ? e.z + (z - e.z) * f : z, now };
    if (Math.abs(s.eye.x - x) > .3 || Math.abs(s.eye.z - z) > .0006) frame = frame || requestAnimationFrame(draw); else { s.eye.x = x; s.eye.z = z; }
    // like a camera stepping back: the part of the picture in view grows evenly, from the close view to all of it
    const g = s.eye.z, w = 1 / ((1 - g) / s.iw + g / s.aw), h = w * s.ih / s.iw, left = -(1 - g) * s.eye.x / s.iw * w, top = -((1 - g) * v / s.ih - g * s.at / s.ah) * h;
    s.imgs.forEach(i => { i.style.transform = `translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0) scale(${(w / s.iw).toFixed(5)})`; });
    s.edges.forEach(([a, b]) => { a.style.opacity = Math.min(1, Math.max(0, top / 10)).toFixed(3); b.style.opacity = Math.min(1, g * 30).toFixed(3); a.style.transform = `translate3d(0,${(top - 1.5).toFixed(2)}px,0)`; b.style.transform = `translate3d(0,${(top + h - s.hs[1] + 1.5).toFixed(2)}px,0)`; }); };
  const show = s => { if (s === cur) return; old = cur; cur = s; if (s) s.eye = null; reader.classList.toggle("lit", !!s);
    scenes.forEach(e => e.layers.forEach(l => { l.classList.toggle("on", e === s); l.classList.toggle("under", e === old && !!s); })); };
  const draw = time => { frame = 0; if (!alive || !on() || !H) return; const y = scroll.scrollTop; let now = null;
    let before = null; for (const s of scenes) { if (y > s.enter - H * 2.5 && y < s.leave + H * 2 && !(s.fails > 2)) load(s);
      if (y >= s.enter && y < s.leave) now = s.ready ? s : before && before.part === s.part && before.ready ? before : now;      // a new view that is still loading: the one before it stays
      if (s.end) s.part.classList.toggle("past", s.ready && y >= s.leave); before = s; }
    show(now); glide(cur, y, time); glide(old, y, time);
    // controls: gone after 40px of reading on, back after 24px of scrolling back, always there at both ends and while the text size is open
    const max = scroll.scrollHeight - scroll.clientHeight; if (Math.abs(y - seen) > H * .8) turn = y; seen = y; turn = away ? Math.max(turn, y) : Math.min(turn, y);
    if (!away && y > turn + 40 && y > H * .3 && y < max - 40 && !reader.querySelector(".rfpop.on")) step(true, y); else if (away && (y < turn - 24 || y > max - 24 || y < 40)) step(false, y); };
  const step = (yes, y) => { away = yes; turn = y; reader.classList.toggle("away", yes); };

  let was = ""; const size = () => [reader.clientWidth, reader.clientHeight, body.offsetHeight].join();
  // the words under the reader's eyes stay there when the text size, the theme, the font or turning the phone changes the layout
  const eye = () => reader.getBoundingClientRect().top + reader.clientHeight * EYE;
  const note = () => { const y = eye(), p = all.find(p => p.getBoundingClientRect().bottom > y) || all[all.length - 1], r = p.getBoundingClientRect(); spot = scroll.scrollTop > 40 ? { p, part: (y - r.top) / Math.max(1, r.height) } : null; };
  const hold = () => { if (!spot || performance.now() - moved < 160) return; const r = spot.p.getBoundingClientRect(), d = r.top + spot.part * r.height - eye(); if (Math.abs(d) > 2) scroll.scrollTop += d; };
  const onScroll = () => { if (size() === was) moved = performance.now(); frame = frame || requestAnimationFrame(draw); clearTimeout(rest); rest = setTimeout(note, 180); };
  let held = false; const onHold = e => { held = e.type === "touchstart"; };
  const onDown = () => { popped = !!reader.querySelector(".rfpop.on"); };                                      // a tap that only closes the text size box leaves the controls alone
  const onTap = () => { if (on() && !popped && performance.now() - moved > 250) step(!away && scroll.scrollTop > H * .3, scroll.scrollTop); };
  const onMouse = e => { if (away && e.pointerType === "mouse" && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) step(false, scroll.scrollTop); };
  const ears = [["scroll", onScroll, { passive: true }], ["pointerdown", onDown, { passive: true, capture: true }], ["click", onTap], ["pointermove", onMouse, { passive: true }], ["touchstart", onHold, { passive: true }], ["touchend", onHold, { passive: true }], ["touchcancel", onHold, { passive: true }]];
  ears.forEach(a => scroll.addEventListener(...a));
  const relay = () => { const n = size(); if (n === was) return; const first = !was; was = n; pin = null; if (!on()) return; measure(); if (!first) { hold(); measure(); later(); } draw(); };
  const ro = new ResizeObserver(relay); ro.observe(reader); ro.observe(body); tall.addEventListener("change", relay);
  const cover = reader.querySelector(".stcover"); if (cover && !cover.complete) cover.addEventListener("load", later, { once: true });      // the usual page's header has its height only now
  // put the page at y and keep it there: a page that was still gliding may not carry it on
  const settle = y => { scroll.scrollTop = y; const put = turn = seen = scroll.scrollTop; let n = 0; const stay = () => { if (!alive || held || n++ > 1) return; if (Math.abs(scroll.scrollTop - put) > 2) scroll.scrollTop = put; requestAnimationFrame(stay); }; requestAnimationFrame(stay); note(); };

  const view = {
    shown: on,
    // true = the scenes, false = the usual page, words only. Same words at the same height of the screen, whichever way
    dark(yes) { if (!alive || yes === on()) return; const y = scroll.scrollTop, both = [back, front]; clearTimeout(fade); away = false;
      if (yes) { plain = edges(); scenes.forEach(s => s.layers.forEach(l => l.classList.remove("on", "under"))); cur = old = null; W = 0;
        reader.classList.add("scenes", "swap"); both.forEach(l => { l.classList.remove("out"); l.classList.add("live"); }); measure(); settle(swap(1, y)); was = size(); draw(); fade = setTimeout(() => reader.classList.remove("swap"), 900); }
      else { const to = swap(0, y); clearTimeout(soon); reader.classList.remove("scenes", "lit", "away"); reader.classList.add("swap"); both.forEach(l => l.classList.add("out")); settle(to); was = size();
        fade = setTimeout(() => { both.forEach(l => l.classList.remove("live", "out")); reader.classList.remove("swap"); }, 360); } },
    // the place as a part of the usual page (0 .. 1): what is saved and what the progress line shows; go() is the way back
    place: () => Math.min(1, Math.max(0, cross(0, scroll.scrollTop) / plain.max)),
    go(part) { settle(cross(1, part * plain.max)); draw(); },
    end() { if (!alive) return; alive = false; mo.disconnect(); ro.disconnect(); ears.forEach(a => scroll.removeEventListener(...a)); tall.removeEventListener("change", relay); [rest, soon, fade].forEach(clearTimeout); cancelAnimationFrame(frame);
      back.remove(); front.remove(); reader.classList.remove("scenes", "lit", "away", "swap", "still"); ["--H", "--cut"].forEach(v => reader.style.removeProperty(v)); if (ended) ended(); }
  };
  // closing the reader ends it and frees the pictures
  const mo = new MutationObserver(() => { if (!reader.classList.contains("on")) view.end(); }); mo.observe(reader, { attributes: true, attributeFilter: ["class"] });
  return view;
};

// the first picture starts loading while the story card is still open
let kept; const warm = ({ conf, at }) => { const c = conf.scenes[0], p = c && conf.pics[c.pic]; if (p) kept = photo(p, at, fit(p, innerWidth, innerHeight).iw); };
window.plumeScenes = { start, warm };
})();
