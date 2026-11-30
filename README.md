# Photo Booth (PWA) — iPhone 14 Pro Max / Safari

Vanilla HTML/CSS/JS. No backend, no analytics, no external requests. Photos never leave the device.

## Structure
index.html · manifest.webmanifest · sw.js · css/style.css · icons/
js/app.js (UI/flow) · camera.js (getUserMedia) · compose.js (Canvas renderer) · layouts.js (pure layout math) · db.js (IndexedDB) · i18n.js (Arabic/English)

## Safari limitations (read this)
- **Camera needs a secure context** (HTTPS or localhost). Opening index.html from the Files app will NOT give camera access.
- Safari cannot be told the paper size or printer settings: `@page` size is mostly ignored on iOS. Choose **4×6 in / 10×15 cm** in the iPhone print dialog (AirPrint) or your printer app. For exact control, use **Save**, then print the PNG from the printer's own app.
- Output is 1772×1181 px (15×10 cm at 300 DPI). A true 4×6 in at 300 DPI is 1800×1200; the small difference is absorbed by Fit/Fill in the print dialog.
- iOS may clear site data after ~7 days of non-use in Safari; an app added to the Home Screen is exempt. Saved frames live in IndexedDB.
- Saving goes through the iOS share sheet (**Save Image** / **Save to Files**). Web apps cannot write to Photos silently.

## Run locally (desktop test)
`cd photobooth && python3 -m http.server 8080` → http://localhost:8080 (camera works on localhost).

## Install on the iPhone (safest practical way)
1. Host the folder on any static HTTPS host (GitHub Pages, Netlify, Cloudflare Pages). It only serves the app files; photos are never sent anywhere.
2. Open the https link in **Safari** → Share → **Add to Home Screen**.
3. Launch once online and let it load fully; the service worker then caches everything for offline use.
(Fully offline LAN-only use needs a local HTTPS server with a trusted certificate, or a native iOS wrapper.)

## Test checklist on the iPhone
Allow camera → switch front/rear → 3-second countdown → capture all photos → tap a thumbnail then shoot to retake → ✕ deletes → compose: tap a slot, zoom/move/contain → margins, orientation, background → Save (share sheet) → Print (set 4×6 in) → Custom frame: import PNG, drag slots, Save frame, reopen app and reuse it → airplane mode → relaunch offline.
