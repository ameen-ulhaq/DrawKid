# CLAUDE.md – Drawkid

Guide for Claude Code working in this repo.

## What this is
Drawkid is a drawing web app for toddlers. One start screen, one drawing screen. Tapping the start button (or pressing Enter / Space) goes fullscreen and calls the Keyboard Lock API. Kids draw by moving the mouse (no click needed); every key does something visual. Grown-ups leave by holding the corner lock for 3 s and answering a sum.

It is a static, installable PWA: plain HTML, CSS and ES modules. **No build step, no framework, no npm dependencies at runtime.** Hosted on GitHub Pages or any static host (cPanel shared hosting via `.htaccess`).

## Run locally
```bash
python3 -m http.server 8080      # or: npx serve .
# open http://localhost:8080
```
Service workers and keyboard lock need `http://localhost` or HTTPS; opening `index.html` as a file will not work fully.

## Layout
```
index.html             SEO head, start screen, drawing screen, gate and info dialogs
css/app.css            all styles (design tokens at the top in :root)
js/app.js              entry: state, screens, pointer + keyboard mapping, UI wiring
js/config.js           palette, sizes, timings, defaults – change settings here
js/tools.js            TOOLS list (id, name, inline SVG icon) + Brush engine
js/shapes.js           stamp shapes (digits 1–9 map to SHAPES order)
js/paper.js            HiDPI drawing canvas, resize-preserve, flood fill, PNG export
js/fx.js               overlay canvas: cursor, confetti, ripples, sparkles
js/lock.js             fullscreen + keyboard lock + browser guards
js/gate.js             hold-to-exit and the grown-up question/menu
js/sound.js            Web Audio blips (no audio files)
sw.js                  service worker – precache list + VERSION
manifest.webmanifest   PWA manifest
icons/, fonts/         self-hosted assets (fonts from @fontsource, OFL)
robots.txt, sitemap.xml, og-image.png, 404.html, .htaccess
.github/workflows/pages.yml   deploys main to GitHub Pages
scripts/set-domain.sh  swaps the site URL in SEO tags, robots and sitemap
```

## Rules
- Keep it dependency-free and buildless. Vanilla JS modules only.
- **Whenever you add, rename or change a file the app loads, update `SHELL` in `sw.js` and bump `VERSION`.** Otherwise installed users get stale files.
- All relative paths (`./`, `css/…`) so the app also works under a GitHub Pages sub-path. Only `404.html` uses root paths.
- Input mapping lives in the `keydown` handler in `js/app.js`. Keep the "no dead keys" rule: every key must give visual feedback.
- Tool switching from keys goes through `setTool()` which enforces `TOOL_SWITCH_DEBOUNCE_MS`.
- New tool: add it to `TOOLS` in `js/tools.js`, handle it in `Brush.move()` and `Brush.tap()`, and (if needed) `toolWidth()`. The rail builds itself from `TOOLS`.
- The grown-up gate must stay mouse/touch only; keyboard events are swallowed while it is open.
- Child-friendly UI: no text the kid must read, touch targets ≥ 44 px, text contrast ≥ 4.5:1.
- No analytics, ads, trackers or third-party requests (kids' privacy; it must work offline).
- Use British/US spelling consistently with existing copy ("colour" in UI text).

## Lockdown limits (don't promise more)
A web page cannot block OS-reserved keys (Ctrl+Alt+Del, Win+L, Cmd+Option+Esc) and the browser always keeps an exit (hold Esc). Keyboard Lock works only in Chromium browsers and only in JS-started fullscreen. Full lockdown = OS kiosk features, documented in the in-app "Grown-ups" dialog.

## SEO
Title, description, keywords, canonical, Open Graph, Twitter card and `WebApplication` JSON-LD are in `index.html`. The site URL `https://drawkid.ameenulhaq.com` appears in `index.html`, `robots.txt` and `sitemap.xml`; change it with `./scripts/set-domain.sh https://new-domain`. Update `<lastmod>` in `sitemap.xml` on releases.

## Testing checklist
1. Start with the button, Enter and Space.
2. Each of the 12 tools draws on mouse move and on click.
3. A–Z changes colour, 1–9 stamps shapes, Space cycles tools, arrows/wheel change size, Enter bursts, other keys sparkle.
4. Hold the corner lock 3 s → question → menu: Keep drawing, New page, Save picture, Sound, Exit.
5. Resize the window: the drawing is kept.
6. Lighthouse: PWA installable, SEO 100, no console errors. Test offline after one load.

## Deploy
- GitHub Pages: push to `main`; Settings → Pages → Source: GitHub Actions. For the custom subdomain add it in Pages settings (and a `CNAME` DNS record to `<user>.github.io`).
- Shared hosting: upload everything except `.github/`, `scripts/`, `CLAUDE.md`, `README.md` into the subdomain's document root; turn on SSL (AutoSSL / Let's Encrypt).
