# Inkverse

A private Arabic short-story library (PWA) written by the repo owner and shared with friends.
Live: https://plumestories.pages.dev/ — Cloudflare Pages project `plumestories`. Its build command clones THIS repo (`hassanalkaf-a11y/Inkverse`) into `out/`; `.github/workflows/deploy.yml` here calls the Cloudflare deploy hook on every push, so a push goes live in ~1 min. (The Pages project is still linked to `plume-stories/plume-stories.github.io`, whose old mirror workflow is no longer needed.) Old URLs https://hassanalkaf-a11y.github.io/Inkverse/ and https://plume-stories.github.io/ redirect to the new one (script at top of `<head>`).
Every push to `main` is the release; friends get it at the same link automatically.
**Commit and push straight to `main`** (no PRs or feature branches) unless the owner asks otherwise — he can't merge PRs from his phone.

## Talking to the owner
- Reply in Arabic (Gulf dialect), short and clear. He uses an iPhone; give copy-paste values in separate code blocks.
- He has no admin panel by choice: he asks, Claude changes the repo and pushes.
- When proofreading his stories: fix punctuation/spelling only, never change wording unless asked.
- Story titles: two words, understated (e.g. «توقيت سيئ»), never lifted from the story text.

## Files
- App display name is **Plũme** (header, capital P) / plũme elsewhere; repo/URL stay `Inkverse`. Name font: Italiana.
- `index.html` — the whole app (HTML + CSS + JS, no build step). RTL, dark purple theme with silver glow (`<style id="purpletheme">`), fonts Amiri, IBM Plex Sans Arabic, Cormorant Garamond, Italiana. Library = classic featured banner + square tiles (`#feat`, `#grid`). The 3D ring (`window.RING_ON=false`, switched off by the owner; set true to bring it back) is a floating ring of covers (`#ring`, drag to rotate, follows the finger; tap the front cover to open; story card pops out in the middle via `body.ringon`). The old featured banner/tiles (`#feat`, `#grid`) are hidden while the ring shows (search still uses the grid). Reader notes are written in «Thoughts», a full-screen typewriter overlay (`#tw`: carriage + warm light beam, synthesized key/ding sounds, Special Elite + Reem Kufi with an ink filter), opened from the Thoughts button in the story card. Guidance/instruction cards (welcome, account, add-to-home, notifications) are in simple English.
- `thoughts.js` — the Thoughts overlay (its CSS, markup and JS), split out of index.html and loaded on demand (prefetched when idle). index.html keeps a stub `openThoughts`. **Bump `?v=` in the loader when you edit it.** Typewriter fonts (Special Elite, Reem Kufi) load non-blocking; Italiana loads only the letters of «Plũme».
- `ring.js` — the whole 3D ring (its CSS + JS: DOM ring, Cover Flow, WebGL). Fetched only when `window.RING_ON` is true (zero requests while off). render() still builds the ring markup when on. **Bump `?v=` in the loader when you edit it.**
- The reader is text-only (all stories are `.txt`); the old PDF reader (pdf.js, page nav, zoom, page bookmarks, PDF cover generation) was removed in Phase 2. Reopening a story restores the saved scroll position (`R.type` stays null until the position is restored, so load-time scroll events can't overwrite it).
- The ring pauses (`#ring.off`) while off screen or covered by the reader/Thoughts. The WebGL ring renderer (`GL` in the ring code) is on for everyone (`?gl=0` forces the old DOM ring; falls back automatically if WebGL is unavailable).
- `books.json` — catalog, newest first:
  `{"id","title","genre","tag","year","minutes","cover":"stories/<id>.jpg","file":"stories/<id>.txt","new":true?,"coverInvert":true?}`
  `genre` is an English key mapped by `GENRES` in index.html (Horror, Mystery, Thriller, Detective, Science Fiction, …).
  `draft: true` hides the story from everyone except the owner account (alkafabuali@gmail.com), shown with a dashed «مسودة» badge. Remove `draft` to publish. Files are still publicly fetchable on GitHub.
  `only: ["email",…]` shows the story only to those accounts (plus the owner); with `draft: true` they see it as a draft too. Owner sees a «خاصة» badge on non-draft `only` stories.
  `fill: true` makes the cover fill its square tile (default shows the whole cover).
  `new: true` shows the gold «جديد» badge until the reader opens it — move it to the newest story.
- `stories/<id>.txt` — story text. Blank line = paragraph, `# ` = heading, `***` = scene break. Short Latin-only lines render as gold centered clues.
- `stories/<id>.jpg` — cover, resized to max 900px. Also make `stories/t/<id>.jpg` (352×500, centre-cropped to 176:250, q80): the small thumbnail the ring uses so rotation stays smooth on iPhone (falls back to the full cover if missing). Library tiles use square crops `stories/sq/<id>-360.jpg` and `-720.jpg` (centre-cropped square, q82, via srcset; falls back to the full cover). **Make both for every new story.** Story card and reader keep the full cover.
- `sw.js` — service worker, network-first. **Bump `CACHE` (`inkverse-vNN`) on every change.** Story texts, covers and fonts go to the separate `inkverse-stories` cache (kept across updates) so stories open offline; the app prefetches all visible stories after load.
- Writer dashboard (`openDash`, owner only, button in the account card): lists every `users/*` doc; needs the Firestore rule that lets the owner email read all user docs.
- `push/OneSignalSDKWorker.js` — OneSignal worker (scope `/Inkverse/push/`).
- `manifest.webmanifest`, icons, `og.png` (link preview).

## Adding a story
1. Put text in `stories/<id>.txt` and cover in `stories/<id>.jpg`.
2. Add the entry at the top of `books.json`. **Never set `"new": true` on any story unless the owner explicitly asks** (he decides what is featured as NEW).
3. Bump the cache in `sw.js`, commit, push.
4. Give the owner the deep link `https://plumestories.pages.dev/?story=<id>` (opens the story directly; use it as OneSignal Launch URL).

## Services
- **Accounts + sync: Firebase** project `inkverse-9fdc5`, email/password only, via REST (no SDK, for instant load).
  Firestore doc `users/{uid}`: `state` (JSON of per-story state), plus readable `email, lastSeen, device, lastStory, notes, ratings, finished`.
  Rules allow read/write only when `request.auth.uid == uid`. Per-story entries carry `t` (ms); newest wins on merge.
  Ratings, notes, shelves, favorites and bookmarks require sign-in (`needLogin()`).
- **Reader notes → owner: Formspree** `https://formspree.io/f/mljbkgjo` (story, rating, note, account email, device).
- **Push: OneSignal** app `71dc64cd-88e5-4f88-b6c0-6095817b4430`, Custom Code integration. Device linked to account via `OneSignal.login(email)` + tag `email`.
  iPhone needs the app added to the Home Screen; Android works in Chrome. In-app browsers get an «افتح في Chrome / Safari» card.
- **Analytics: Umami** website `c84b775f-79b1-4920-9d93-89564b696856`; each opened story is event `قصة: <title>`.

## Performance rules (Phase 1, Dec 2026)
- Hidden overlays (`#welcome`, `#moved`, toast, reader pop-ups, tabbar behind reader/card) get `visibility:hidden` when off, so their backdrop blur stops running. Keep that pattern for any new blurred overlay.
- Don't put a second backdrop-filter on things that sit on the card's glass (`.modal .btn`, `.modal .iconbtn`).
- Splash leaves when the word has bloomed (≥2.2s) AND the library is ready (`window.__libReady`): layout rendered and the first-screen tile covers decoded (bounded 4s after the catalog loads; overall cap 6s). Tiles have a quiet purple placeholder; covers still loading at render get `.lz` and fade in on load (`.ld`), covers already available show instantly (no fade on re-render).
- **Owner-only preview of the new startup (`window.__NS`, `html.ns`)**: set in `<head>` from the stored session email (or `?ns=1`). For the owner the word «plũme» is written in letter by letter (`spWrite`, ~0.7s) and the splash stays 1.5s (owner's request) then fades; the library is already built underneath (no image wait), and the grid updates by key (cards and their <img> survive re-renders). Everyone else still gets the old path (≥2.2s + first-screen covers decoded) until the owner approves.
- Don't add class names to `#grid` that already exist in the app CSS (e.g. `.intro` is `display:none!important`); the tile intro class is `tilesin`.
- The owner tile intro runs only at the reveal moment (`__pvIntro(true)` from the splash), never on later re-renders.
- OneSignal SDK is injected ~3s after load (`window.__loadOS`); tapping enable-notifications loads it at once. Use `OneSignalDeferred` for anything that needs it.
- Reader scroll handler is passive + one rAF per frame.
- Checkpoint before Phase 1: git tag `pre-phase1`.

## CSS (Phase 2.5 cleanup, Dec 2026)
- Three style layers remain in order: base, `#ios27` (glass), `#purpletheme` (identity). Later layers deliberately restyle earlier ones; don't merge them blindly.
- Obsolete selectors (old admin bar, old featured banner, form fields, PDF bookmark) were removed; `!important` went 154 → 62. The remaining ones are needed: they beat inline styles, keep base borders over `:hover`/`:focus` rules, or sit on states not covered by tests (splash, `.btn.on`, `#a2hs .go`).
- **Not tested in Phase 2.5:** the writer dashboard (`openDash`) — it needs a live Firebase connection that the test environment can't reach. None of the selectors changed in the cleanup target the dashboard, but check it by eye after future CSS work. Rollback reference for this cleanup: commit `3a64485`.
- Before removing any `!important`, check the element in hover/focus/active too (a base `!important` can be what keeps a `:hover` rule from applying).

## Motion (Phase 3)
- Motion tokens live at the top of `<style id="purpletheme">` (`:root`): `--ease-standard`, `--ease-emphasized`, `--ease-exit`, `--dur-press/.12s`, `--dur-quick/.25s`, `--dur-base/.35s`, `--dur-sheet/.46s`, `--dur-panel/.5s`. Use them for new motion; small deliberate differences (font pop-over .3s, tile fade .45s) are kept on purpose.
- Reduced motion (`prefers-reduced-motion`) collapses animations/transitions to 1ms — owner-only (`html.ns`) while Phase 3 is being tested.
- **A1 card closing (owner preview):** `closeModal()` adds `.closing` to `#scrim`; the card runs `sheetDown` (the exact reverse of `sheetUp`, `--dur-sheet-out` .38s, `--ease-emphasized-out`) while the backdrop fades with it, then `on` is removed on `animationend` (900ms fallback). While closing, the card ignores taps; reopening cancels the close; background sync must treat a `.closing` card as closed. Guests and ring mode still close instantly.
- **A2 card backdrop (owner preview, phones <700px only):** `#scrim` has no backdrop-filter; instead `main.wrap` and `body>header` get `filter:blur(8px)` while `#scrim.on` (via `:has`). Opening: blur on at once, dim fades in. Closing: blur stays until the card has gone, then sharpens in .2s. The card's own glass is untouched. Desktop keeps the old backdrop blur (measured no clear win there: the card's wide glass dominates).
- **A3 swipe-to-dismiss (owner preview):** the gesture starts only in the top 44px of the card (the handle strip), never on buttons; content scrolling is untouched. The card follows the finger (inline transform, `.dragged` turns the opening animation off) and `#scrim` opacity follows it. Dismiss if dragged > min(150px, 28% of the card) or flicked > .55px/ms (and > 28px); otherwise it glides back (.34s). A dismiss hands off to `closeModal()` with `--drag-y`/`--drag-o` so `sheetDown`/`scrOut` continue from the finger's position. Touch on iPhone, mouse on desktop. `window.__sheetReset(fresh)` clears drag state; in-place re-renders (rating, shelf, favorite) keep the opening animation off.
- **Group B card → reader (owner preview, phones <700px only; desktop keeps the instant switch):** `openReaderB` prepares the reader invisibly (`.prep`, card stays visible, taps swallowed) while the text loads; at text-ready (or after 250ms with a header + `.stskel` placeholder) it reveals: the background fades on its own `::before` layer (`--rbg`, opacity only — never animate `background-color`), chrome/text fade, and the card cover is handed over by a transform-only clone `.rbfly` (movement on the emphasized curve, fade on its own linear timeline) that lands inside the reader cover's box and dissolves into it. No hand-off for inverted covers, when resuming mid-story, or if the reader cover isn't loaded within 120ms. While the reader enters/leaves, the card's own glass pauses (`body:has(#reader.enter,#reader.leave) .modal`). Back = `closeReaderB` (reader dissolves into the refreshed card). `R.viaB` marks which path opened the reader. Checkpoint before B: `d418905`.
- **Reading position (owner preview):** opening a story from its card (`openReader(id)`) starts at 0% (resets `scroll`/`progress`; a finished story keeps `done` until the reader moves on, via `s.reread`). Only «أكمل القراءة» resumes (`openReader(id,{resume:true})`). That section shows the most recently read (`s.lr`) story that is started (≥1%) and unfinished (<99%, not `done`). Guests unchanged (every open resumes). Checkpoint before this change: `8638f1a`.
- **Group C reader → library (owner preview, phones only, same path as B):** `closeReaderB` reverses the cover hand-off: if the reader cover is on screen (not inverted, reader not still preparing), a transform-only `.rbfly` clone sits at the destination (the open card's cover, else the «أكمل القراءة» cover for that story), starts from the reader cover's box and settles in .44s while the reader dissolves; the destination cover is hidden until it lands (800ms fallback). Otherwise a plain dissolve. Checkpoint before C: `0f3f314`.
- **Group D microinteractions (owner preview):** rating / favorite / «أنهيتها» confirm with a short pop on the control that changed (`mPop()` after `openBook` re-renders; stars fill in sequence), a repeated tap on the same toggle within 320ms is ignored (no accidental undo), stars press-shrink, «أكمل القراءة» press-shrinks, the owner tile press replaces the old dimming, a toast whose message changes while visible settles (`.tick`), and interactive elements get `touch-action:manipulation`. Checkpoint before D: `9c098fd`.
- Phase 3 rollback reference: `72ba1c5` (production before Phase 3).

## Checks before pushing
- `node -e` parse every inline `<script>` (no build step catches syntax errors).
- Screenshot at 390×844 with Playwright when UI changes.

## Thoughts redesign (Dec 2026, owner preview, `html.ns`)
Recreating a typewriter reference (carriage + lamp cone + living wisps) in Plũme colours, group by group, all in `thoughts.js`. The light-settings row from the reference is intentionally left out (owner's decision).
- **T1 palette + cone:** extra `<style id="twcss-t1">` with `html.ns #tw…` rules: plum-charcoal paper (dark), pearl-lilac paper (bright), silver-lavender light, graphite carriage with silver trim and violet/silver LEDs. The beam is a 144° cone (conic mask) tilted toward the writing direction via `--tilt` (−22° RTL, +22° LTR, set in `upd()`). Guests unchanged. Checkpoint before T1: `672032c`.
- **T2 keystroke:** `<style id="twcss-t2">` + `strikeNS()` in the input handler (owner only). Carriage and light glide together (.12s emphasized ease, CSS transitions retarget from the current position on fast typing, no overshoot). Each typed character (not deletes) plays WAAPI animations: hammer presses down 4px (120ms), a silver-violet vertical spark `.spk` flashes on the carriage's writing side (110ms; left edge RTL, right edge LTR via `.car.ltr`), the violet LED and the light hotspot blink (hotspot skipped in bright mode). Reduced motion skips them. Checkpoint before T2: `7df9c85`.
- **T3 mode switch:** `modeFx()` from `setMode` (only when the overlay is visible and the mode really changes). To dark: paper dims (.6s), then at ~0.45s the hotspot flashes (lamp ignites), the LED flickers on and the cone opens from scale(.5,.12) to 1 (1.05s total). To bright: cone collapses and fades (.28s), then the paper brightens (.5s, .18s delay). Scale is composed after the inline translate in the keyframes (the individual `scale` property would also scale the translate). Beam/hotspot opacity has no CSS transition for the owner (WAAPI drives it).
- **T4 living cobwebs (REMOVED at the owner's request, Dec 22; the creation block is `if(false)`; old static `.gzs` stays hidden for him, so the owner sees no cobwebs at all):** the old static `.gzs` is hidden for the owner; four wisps (`.wsp .w`, two per rod end) and a strand trailing behind the carriage (`.ctr` > `.ctm` idle sway > `.cti` drag) are separate composited layers: the SVG filter is rasterised once and only `transform` animates (CSS sway 5.6–9s; `dragNS()` stretches the trailing strand on each keystroke, more on a new line). Mirrored for LTR via `.car.ltr`.
- **T5 new line:** `feedNS()` - when a new line starts, the textarea glides up by the height/scroll it just gained (.34s, paper feed) instead of jumping; `#tw.cret` makes the light return with the carriage (.4s). The bell sound is unchanged.
- **T6 (last letter settling like ink) was not done:** wrapping the last letter in its own element breaks Arabic letter joining on Safari.
- Checkpoint before T3–T5: `610f5e8`. Thoughts redesign rollback reference: `672032c`.

## Phase 4 — Visual identity (Dec 2026, owner preview, `html.ns`)
Direction: "Dark Editorial × Purple Glass". Reader is strictly out of scope. Owner decisions: restore the hidden library heading + filters (Section 2, editorial design); keep the name «Thoughts» but make its supporting text, the account card, instructions and interface labels Arabic.
- **Section 1 responsive layout:** phones (<700px) unchanged (pixel-identical). ≥700px: 3 tile columns; ≥1100px: 4 columns in a 1180px column (header too). ≥1024px: the story card is a centred 600px dialog (`max-height: 100vh − 80px`, scrolls inside). It keeps the A1/A3 sheet motion via `sheetUpC`/`sheetDownC` (same easing/duration, travel from/to the bottom edge of the viewport: `calc(50vh + 50%)`); `closeModal`'s `animationend` check accepts any `sheetDown*` name. Tile covers stay sharp: the 720px square source covers every layout (largest need 632 device px at 1024@2x). Checkpoint before Section 1: `f1dbd23`.
- **Device tiers for Phase 3 (Dec 23, owner preview):** a `<head>` script sets `window.__tier` = `phone` (<700px), `tablet` (≥700px with touch: iPad, also a phone in landscape; adds `html.tab`) or `desktop` (mouse), updated on resize. Before this, B/C were gated by `innerWidth<700`, so the iPad (≥744px) was treated as desktop and had no cover hand-off. Now **B/C run on every tier** (still owner-only, not in ring mode). Phones are unchanged (pixel-identical). On ≥700px, while the reader is open or a cover is in flight, the card backdrop's live blur is swapped for a static 8px blur of the library (same look) and the card's own glass pauses through the flight; the swap back happens after everything settles. **A2 stays phones-only**: on iPad sizes it made closing heavier (~15% → ~43% dropped frames at 4× CPU), and the look is the same either way. A1/A3/D were never width-gated. Checkpoint before this: `7b6a6c7`.
