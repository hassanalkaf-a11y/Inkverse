/* Plũme reading camera (the owner's briefs, Dec 28): in Visualize the camera belongs to the reader's hand, not to a clock.
   For everyone since Dec 28. index.html loads this file beside scenes.js (camOK), which then uses it instead of its own timed camera; if the file does not come, the timed one is still there.

   Three layers, each with one job:
     A  reading    where the reader is in the story and how fast he moves. The only source of truth
     B  camera     what the frame shows at that place: a plain function of it. Same place = same frame, whichever way he came; he stops = it stands; he goes back = it goes back
     C  stage      puts that on the screen: layers, light, dissolves, and which pictures are fetched ahead

   The direction itself is not here: scenes.json and shots.json say which sentence belongs to which part of which picture, scenes.js measures where these sentences lie.
   From them plan() makes rooms and doors:
     room   views the camera can go through in full light: whole picture -> its first close-up, a close-up -> the whole picture, or two that share most of what they show
     door   between two rooms. In the same picture («hidden»): the black closes on the first place and opens on the second, what lies between is never seen.
            Into another picture («picture»): the new one dissolves over the old one, no black. Into a view that is dark on purpose («black»): the light goes out and stays out.
   Inside a door the hand still leads: slow scrolling moves the dissolve itself. Only this may finish by itself, in about a quarter of a second, when he stops half-way: nobody
   should be left in front of a black frame or two pictures at once. The camera does not move meanwhile.
   Fast scrolling: views he would leave again within a quarter of a second are passed over; the frame goes straight to the place where he lands. */
window.plumeCamera = ({ lens, scenes, load, drop, calm, size, slow, reader }) => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => t * t * (3 - 2 * t), silk = t => t * t * t * (t * (6 * t - 15) + 10);
  const style = document.createElement("style"); style.textContent = ".reader.led .im-cam{will-change:transform,opacity}.reader.led .im-cam .im-edge,.reader.led .im-cam::before,.reader.led .im-cam::after{transition-duration:.2s}"; document.head.append(style); reader.classList.add("led");

  /* ---------------- A. reading ---------------- */
  const reading = {
    raw: 0, y: null, last: 0, v: 0, moved: -1e4, pace: 16.7,                 // raw = the scroller, y = the same place with the unevenness of finger and wheel taken out (two frames behind at the most; when he stops it stands at once)
    move(to, now) { if (this.y == null) { this.raw = this.y = this.last = to; this.v = 0; this.moved = -1e4; return; }
      if (to === this.raw) return; const dt = now - this.moved, w = (to - this.raw) / (dt > 100 || dt < 4 ? 16.7 : dt); this.v = dt > 100 ? w : this.v * .4 + w * .6; this.raw = to; this.moved = now; },
    step(now, dt) { this.last = this.y; this.pace = dt; const gap = this.raw - this.y; this.y = Math.abs(gap) < .06 || Math.abs(gap) > size()[1] * 1.5 ? this.raw : this.y + gap * (1 - Math.exp(-dt / (this.fast() ? 14 : now - this.moved > 22 ? 16 : 30))); if (this.idle(now)) this.v = 0; },
    idle(now) { return now - this.moved > Math.max(80, this.pace * 2.2); },      // also on a phone that is slow at the moment
    fast() { return Math.abs(this.v) > 1; },
    // how long (ms) he will be in this room at his present speed
    stay(room) { const v = this.v; return Math.abs(v) < .03 || !room ? Infinity : Math.max(0, (v > 0 ? room.out - this.raw : this.raw - room.in) / Math.abs(v)); }
  };

  /* ---------------- B. camera ---------------- */
  let rooms = [], doors = [], geo = null;
  // the way from one frame to another: the point it is about goes straight to its new place while the picture grows evenly round it
  const way = (a, b, fx, fy, p) => { const z = a[2] * (b[2] / a[2]) ** p, x = a[0] + fx * a[2], y = a[1] + fy * a[2]; return [x + (b[0] + fx * b[2] - x) * p - fx * z, y + (b[1] + fy * b[2] - y) * p - fy * z, z]; };
  // on its way the frame never slips over the border of the picture
  const inside = (s, f) => { const w = s.iw * f[2], h = s.ih * f[2], l = geo.W / 2 - geo.rx, t = geo.cy - geo.ry; return [w > geo.rx * 2 ? clamp(f[0], l + geo.rx * 2 - w, l) : f[0], h > geo.ry * 2 ? clamp(f[1], t + geo.ry * 2 - h, t) : f[1], f[2]]; };
  const closer = (f, g) => [geo.W / 2 - (geo.W / 2 - f[0]) * g, geo.cy - (geo.cy - f[1]) * g, f[2] * g];
  // two close-ups that share most of what they show: going over from one to the other uncovers nothing new
  const shares = (a, b) => { const z = b.f[2]; return Math.hypot((a.v.x - b.v.x) * a.s.iw * z, (a.v.y - b.v.y) * a.s.ih * z) < geo.wp * .42; };
  const plan = last => {
    geo = lens.geo(); rooms = []; doors = []; const views = [];
    scenes.forEach((s, n) => { const own = s.shots.map((v, k) => ({ s, k, v, a: v.there, f: v.f, all: !!v.all, dark: !!v.dark })); if (!s.near) own.unshift({ s, k: -1, v: s.wide, a: n ? s.enter : 0, f: s.wide.f, all: true }); views.push(...own); });
    views.forEach((q, i) => { const p = views[i - 1], room = rooms[rooms.length - 1];
      const joined = p && !calm.matches && p.s === q.s && !p.dark && !q.dark && (p.all !== q.all || !q.all && shares(p, q));
      if (joined) room.views.push(q); else { if (p) doors.push({ kind: q.dark ? "black" : p.s !== q.s ? "picture" : "hidden", at: q.a, i: rooms.length - 1, gap: q.a - p.a, next: (views[i + 1] ? views[i + 1].a : last) - q.a }); rooms.push({ s: q.s, dark: q.dark && q, views: [q] }); } });
    // where the doors stand: the place of the new sentence is open when the sentence is being read. The black that is meant begins and ends with its own sentences
    doors.forEach(d => { d.half = clamp(Math.min(d.gap * .30, d.next * .42), 9, d.kind === "hidden" ? 23 : d.kind === "black" ? 14 : 32); d.b = d.at + (d.kind === "hidden" ? -12 : d.kind === "black" || rooms[d.i].dark ? d.half - 3 : 0); });
    rooms.forEach((r, i) => { r.in = i ? doors[i - 1].b : -1e6; r.out = doors[i] ? doors[i].b : 1e6; const from = i ? r.in + doors[i - 1].half * .5 : 0, to = doors[i] ? r.out : last;
      // inside a room: when the camera sets off for each view (c) and when it has arrived (e); the sentence reaches the eyes in between, near the end of the way
      r.views.forEach((q, j) => { if (!j) { q.e = from; return; } const p = r.views[j - 1], after = r.views[j + 1] ? r.views[j + 1].a : to; q.e = Math.min(last - 1, q.a + Math.min(58, Math.max(0, after - q.a) * .5)); q.c = Math.max(p.e + 3, q.a - Math.min(150, Math.max(24, (q.a - p.a) * .8))); if (q.e - q.c < 20) q.c = q.e - 20; });
      // while a view is being read the camera goes on towards its subject, very slowly: up to 8 % in the whole time it is read
      r.views.forEach((q, j) => { q.t = r.views[j + 1] ? r.views[j + 1].c : to; q.push = calm.matches || q.dark ? 0 : Math.min(.08, Math.max(0, q.t - q.e) * .0005); }); });
    rooms.forEach((r, i) => { if (r.dark) { const p = rooms[i - 1]; r.views = p && p.s === r.s ? p.views : r.views; } });
    // the side on which the other place of the same picture lies: the camera leans that way while the black closes, and comes from there when it opens
    doors.forEach(d => { d.lean = [0, 0]; if (d.kind !== "hidden" || calm.matches) return; const A = rooms[d.i].views, a = A[A.length - 1], b = rooms[d.i + 1].views[0], z = Math.min(a.f[2], b.f[2]), x = (b.v.x - a.v.x) * a.s.iw * z, y = (b.v.y - a.v.y) * a.s.ih * z, l = Math.hypot(x, y) || 1, m = Math.min(l * .12, geo.wp * .11) / l; d.lean = [x * m, y * m]; });
  };
  const held = (q, y) => q.push ? closer(q.f, 1 + q.push * clamp((y - q.e) / Math.max(1, q.t - q.e))) : q.f;
  // the frame of a room at a place of the story, and the view it belongs to
  const frame = (r, y) => { const V = r.views; let j = 0; while (j < V.length - 1 && y >= V[j + 1].c) j++; const q = V[j]; if (!j || y >= q.e) return [held(q, y), q];
    const p = V[j - 1], u = silk(clamp((y - q.c) / (q.e - q.c))), about = q.all ? p.v : q.v; return [inside(q.s, way(held(p, q.c), held(q, q.e), about.x * q.s.iw, (about.y == null ? .5 : about.y) * q.s.ih, u)), u > .5 ? q : p]; };

  /* ---------------- C. stage ---------------- */
  const put = (e, k, v) => { if (e["_" + k] !== v) { e["_" + k] = v; e.style[k] = v; } };
  const T = f => `translate3d(${f[0].toFixed(2)}px,${f[1].toFixed(2)}px,0) scale(${f[2].toFixed(5)})`;
  let at = -1, to = null, q = 0, goal = 0, loop = 0, then = 0, asleep = true, flown = 0, bare = 0, bottom = 1e6, on = [], shown = null;     // at = the room on the screen (-1 = none, black), to = the room the frame is on its way to, q = how far (0 .. 1)
  const roomAt = y => { let i = 0; while (i < doors.length && y >= doors[i].b) i++; return i; }, doorAt = y => doors.find(d => Math.abs(y - d.b) < d.half);
  const ready = i => i >= 0 && (rooms[i].dark || rooms[i].s.ready), same = (i, j) => i >= 0 && j >= 0 && rooms[i].s === rooms[j].s;
  const layers = list => { const want = list.map(e => e.s); if (want.length === on.length && want.every((s, i) => s === on[i])) return; on = want;
    scenes.forEach(s => { const i = want.indexOf(s); s.layers.forEach(l => { l.classList.toggle("near", i >= 0); l.classList.toggle("on", i >= 0); put(l, "zIndex", i < 0 ? "" : String(2 + i)); if (i < 0) put(l, "opacity", ""); }); }); };
  const paint = y => {
    const list = []; let iris = 1; const door = to != null && at >= 0 && Math.abs(at - to) === 1 ? doors[Math.min(at, to)] : null, ahead = to != null && to > at ? 1 : -1;
    if (to != null && (same(at, to) || at < 0 && rooms[to].dark)) {                                     // two places of one picture: only one of them at a time, with the black between them
      const first = q < .5, i = first ? at : to, r = rooms[i < 0 ? to : i], into = rooms[to].dark, outof = at < 0 || rooms[at].dark;
      let [f, v] = frame(r, y), light = into ? 1 - soft(q) : outof ? soft(q) : 1 - Math.min(1, 1 - Math.abs(1 - 2 * q)) ** 1.8;      // the black itself lasts only a moment
      if (into && outof) light = 0; if (into) { [f, v] = frame(rooms[at < 0 ? to : at], y); } else if (outof) [f, v] = frame(rooms[to], y);
      if (!into && !outof && !calm.matches) { const u = first ? soft(q * 2) : 1 - soft(q * 2 - 1); iris = 1 - .36 * u; if (door) { const m = first ? -u : u, w = d => d * ahead * m; f = closer(f, first ? 1 + .02 * u : 1 - .035 * u); f = [f[0] + w(door.lean[0]), f[1] + w(door.lean[1]), f[2]]; } }
      list.push({ s: r.s, f, v, light, op: 1 }); shown = into && q >= .5 ? rooms[to].dark : v;
    } else {
      if (at >= 0) { const [f, v] = frame(rooms[at], y); list.push({ s: rooms[at].s, f, v, light: rooms[at].dark ? 0 : 1, op: 1 }); shown = rooms[at].dark || v; }
      if (to != null) { let [f, v] = frame(rooms[to], y); if (!calm.matches) f = closer(f, 1 - .025 * (1 - soft(q))); list.push({ s: rooms[to].s, f, v, light: rooms[to].dark ? 0 : 1, op: soft(q) }); if (q >= .5) shown = rooms[to].dark || v; }
    }
    layers(list); list.forEach(e => { e.s.layers.forEach(l => put(l, "opacity", e.op > .996 ? "1" : e.op.toFixed(3))); e.s.cams.forEach(c => { put(c, "transform", T(e.f)); put(c, "opacity", e.light > .996 ? "1" : e.light.toFixed(3)); const w = e.v.k >= 0 && e.v.all; if (c._w !== w) { c._w = w; c.classList.toggle("whole", w); } }); });
    put(geo.iris, "transform", `scale(${iris.toFixed(4)})`); put(geo.dark, "opacity", "0"); state.light = list.length ? 1 - list.reduce((d, e) => d * (1 - e.op * e.light), 1) : 0; state.iris = iris; state.layers = list.length;
  };
  const state = { light: 0, iris: 1, layers: 0 };
  // which pictures are here: the one of this place first, then the two that come next the way he reads, then the one behind. What he only flies over is not asked for
  const supply = (want, flying) => { const n = scenes.indexOf(rooms[want].s), here = scenes[n], y = reading.raw, H = size()[1]; if (flying && !here.asked) return;
    const way = reading.v < -.05 ? -1 : 1, list = [n, n + way, n + 2 * way, n - way]; for (const i of list) { const s = scenes[i]; if (!s) continue; if (i !== n && (flying || i === n + 2 * way && slow() || y < s.enter - H * 3 || y > s.leave + H * 2.5)) continue; load(s); if (!s.ready && !s.fails) break; }
    scenes.forEach((s, i) => { if (on.includes(s) || s === here) return; if (s.asked && !s.ready && Math.abs(i - n) > 2 || s.ready && (y < s.enter - H * 5 || y > s.leave + H * 4)) drop(s); }); };

  const step = now => { loop = 0; if (!rooms.length || reading.y == null) return; if (now <= then) now = then + .01; const fresh = asleep, dt = fresh ? 16.7 : Math.min(160, now - then); then = now; asleep = false;
    reading.step(now, dt); const y = reading.y, idle = reading.idle(now), want = roomAt(y), door = doorAt(y), dy = y - reading.last;
    // fast: would he leave this room again at once? then it is passed over. In a long flight a picture is shown now and then, so the frame never falls far behind
    if (want === at || fresh) flown = now; const next = door && at >= 0 && (door.i === at || door.i + 1 === at) && !calm.matches ? (door.i === at ? at + 1 : at - 1) : want !== at ? want : null;
    const over = i => !idle && reading.stay(rooms[i]) < 230 && now - flown < 480;
    supply(want, want !== at && over(want));
    if (to == null && next != null && !over(next)) {
      if (ready(next)) { to = next; q = goal = 0; if (want !== at) flown = now; }
      else if (want !== at && at >= 0 && !ready(want)) { bare = bare || now; if (now - bare > (rooms[want].s.fails ? 200 : 900)) { to = null; at = -1; bare = 0; layers([]); shown = null; } }      // the picture does not come: words alone rather than the wrong picture
    }
    if (want === at || to != null) bare = 0;
    if (to != null) {
      const hand = door && Math.min(at, to) === door.i && Math.abs(at - to) === 1 && at >= 0 && !calm.matches; let time = 240;
      if (hand) { const s = (to > at ? 1 : -1) * dy, far = to > at ? door.b + door.half : door.b - door.half, near = to > at ? door.b - door.half : door.b + door.half;
        if (door.kind === "black") goal = clamp((y - near) / (far - near));                             // the light that goes out on purpose: only the place counts, nothing finishes by itself
        else if (s > 0) goal += (1 - goal) * Math.min(1, s / Math.max(.01, Math.abs(far - reading.last))); else if (s < 0) goal -= goal * Math.min(1, -s / Math.max(.01, Math.abs(reading.last - near)));
        if (idle && door.kind !== "black") goal = want === to ? 1 : 0; time = 200; }                    // he stopped in the doorway
      else if (want === to || want === at) goal = want === to ? 1 : 0;
      else { goal = q < .5 ? 0 : 1; time = 110; }                                                     // he is already elsewhere: this one is given up
      if (goal > .998) goal = 1; if (goal < .002 || !ready(to)) goal = 0;
      q += clamp(goal - q, -dt / time, dt / time); if (Math.abs(goal - q) < .002) q = goal;
      if (goal >= 1 && q >= 1) { at = to; to = null; q = 0; } else if (goal <= 0 && q <= 0 && !hand) { to = null; q = 0; }
      if (to == null && want !== at) flown = now;
    }
    paint(y);
    if (!idle || y !== reading.raw || to != null && Math.abs(goal - q) > .001 || to == null && want !== at && (ready(want) || bare)) loop = requestAnimationFrame(step); else asleep = true; };

  return {
    stage: lens.stage, geo: lens.geo, table: lens.table,
    fit(o, last) { lens.fit(o, last); bottom = last + 2; plan(last); if (at >= rooms.length) at = -1; to = null; q = 0; if (reading.y != null) { cancelAnimationFrame(loop); at = ready(roomAt(reading.raw)) ? roomAt(reading.raw) : -1; if (at < 0) layers([]); loop = requestAnimationFrame(step); } },
    read(y, now) { reader.classList.add("lit"); reading.move(clamp(y, 0, bottom), now); cancelAnimationFrame(loop); if (now > then) step(now); else loop = requestAnimationFrame(step); },
    reset() { cancelAnimationFrame(loop); loop = 0; asleep = true; reading.y = null; at = -1; to = null; q = 0; bare = 0; shown = null; layers([]); if (geo) { put(geo.dark, "opacity", "1"); } },
    leave() { style.remove(); reader.classList.remove("led"); },
    now: () => ({ pic: shown && shown.s.pic.file, k: shown && shown.k, phase: to != null && q > 0 ? "door" : Math.abs(reading.raw - (reading.y || 0)) > .1 ? "move" : "rest", room: at, to, q: +q.toFixed(3), y: reading.y, v: +reading.v.toFixed(3), ...state, rooms: rooms.length }),
    rooms: () => rooms.map(r => ({ pic: r.s.pic.file, dark: !!r.dark, in: Math.round(r.in), out: Math.round(r.out), views: r.views.map(v => [v.k, Math.round(v.a), v.c == null ? null : Math.round(v.c), Math.round(v.e), +v.push.toFixed(3)]) })), doors: () => doors.map(d => [d.kind, Math.round(d.b), +d.half.toFixed(1)])
  };
};
