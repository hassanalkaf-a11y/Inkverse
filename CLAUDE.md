# Inkverse

A private Arabic short-story library (PWA) written by the repo owner and shared with friends.
Live: https://hassanalkaf-a11y.github.io/Inkverse/ — GitHub Pages, branch `main`, root folder.
Every push to `main` is the release; friends get it at the same link automatically.
**Commit and push straight to `main`** (no PRs or feature branches) unless the owner asks otherwise — he can't merge PRs from his phone.

## Talking to the owner
- Reply in Arabic (Gulf dialect), short and clear. He uses an iPhone; give copy-paste values in separate code blocks.
- He has no admin panel by choice: he asks, Claude changes the repo and pushes.
- When proofreading his stories: fix punctuation/spelling only, never change wording unless asked.
- Story titles: two words, understated (e.g. «توقيت سيئ»), never lifted from the story text.

## Files
- `index.html` — the whole app (HTML + CSS + JS, no build step). RTL, black/gold, fonts Amiri, IBM Plex Sans Arabic, Cormorant Garamond.
- `books.json` — catalog, newest first:
  `{"id","title","genre","tag","year","minutes","cover":"stories/<id>.jpg","file":"stories/<id>.txt","new":true?,"coverInvert":true?}`
  `genre` is an English key mapped by `GENRES` in index.html (Horror, Mystery, Thriller, Detective, Science Fiction, …).
  `draft: true` hides the story from everyone except the owner account (alkafabuali@gmail.com), shown with a dashed «مسودة» badge. Remove `draft` to publish. Files are still publicly fetchable on GitHub.
  Private drafts: `"file":"stories/<id>.enc"` = text encrypted (PBKDF2-SHA256 200k + AES-GCM, JSON {s,i,c} base64); the app asks the owner for the passphrase once (`decryptStory`). Never store the passphrase in the repo.
  `new: true` shows the gold «جديد» badge until the reader opens it — move it to the newest story.
- `stories/<id>.txt` — story text. Blank line = paragraph, `# ` = heading, `***` = scene break. Short Latin-only lines render as gold centered clues.
- `stories/<id>.jpg` — cover, resized to max 900px.
- `sw.js` — service worker, network-first. **Bump `CACHE` (`inkverse-vNN`) on every change.**
- `push/OneSignalSDKWorker.js` — OneSignal worker (scope `/Inkverse/push/`).
- `manifest.webmanifest`, icons, `og.png` (link preview).

## Adding a story
1. Put text in `stories/<id>.txt` and cover in `stories/<id>.jpg`.
2. Add the entry at the top of `books.json`, move `"new": true` to it.
3. Bump the cache in `sw.js`, commit, push.
4. Give the owner the deep link `https://hassanalkaf-a11y.github.io/Inkverse/?story=<id>` (opens the story directly; use it as OneSignal Launch URL).

## Services
- **Accounts + sync: Firebase** project `inkverse-9fdc5`, email/password only, via REST (no SDK, for instant load).
  Firestore doc `users/{uid}`: `state` (JSON of per-story state), plus readable `email, lastSeen, device, lastStory, notes, ratings, finished`.
  Rules allow read/write only when `request.auth.uid == uid`. Per-story entries carry `t` (ms); newest wins on merge.
  Ratings, notes, shelves, favorites and bookmarks require sign-in (`needLogin()`).
- **Reader notes → owner: Formspree** `https://formspree.io/f/mljbkgjo` (story, rating, note, account email, device).
- **Push: OneSignal** app `71dc64cd-88e5-4f88-b6c0-6095817b4430`, Custom Code integration. Device linked to account via `OneSignal.login(email)` + tag `email`.
  iPhone needs the app added to the Home Screen; Android works in Chrome. In-app browsers get an «افتح في Chrome / Safari» card.
- **Analytics: Umami** website `c84b775f-79b1-4920-9d93-89564b696856`; each opened story is event `قصة: <title>`.

## Checks before pushing
- `node -e` parse every inline `<script>` (no build step catches syntax errors).
- Screenshot at 390×844 with Playwright when UI changes.
