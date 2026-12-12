# Drawkid

A free, safe drawing app for toddlers and young kids. Tap to start (or press **Enter**): it goes fullscreen, locks the keyboard, and every mouse move or key press makes something colourful.

![Drawkid](screenshots/draw-wide.png)

## Features
- Draw by moving the mouse, no clicking needed; touch and pen work too
- 12 tools: pencil, crayon, marker, paintbrush, spray, rainbow, sparkle, stamps, shapes, fill bucket, mirror, eraser
- Keys: **A–Z** colour · **1–9** shape stamps · **Space** next tool · **arrows/wheel** size · **Enter** rainbow burst · any other key sparkles
- Fullscreen + Keyboard Lock (Chrome / Edge), right-click, zoom and drag blocked
- Grown-up exit: hold the corner lock 3 seconds, answer a sum → Keep drawing / New page / Save picture / Sound / Exit
- Installable PWA that works offline; no tracking, no third-party requests
- SEO: meta tags, Open Graph, Twitter card, JSON-LD, robots.txt, sitemap.xml

## Run locally
```bash
python3 -m http.server 8080
```
Open http://localhost:8080.

## Deploy

### GitHub Pages
1. Push to `main`.
2. Repo **Settings → Pages → Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` publishes the site.
3. Custom subdomain: add it under Settings → Pages → Custom domain, and point a `CNAME` DNS record at `<your-user>.github.io`.

### Shared hosting (cPanel)
Upload everything except `.github/`, `scripts/`, `CLAUDE.md` and `README.md` to the subdomain's folder, and turn on SSL. `.htaccess` handles HTTPS, MIME types, caching and the 404 page.

### Site URL
SEO tags use `https://drawkid.ameenulhaq.com`. To change it:
```bash
./scripts/set-domain.sh https://your-domain.com
```

## Lockdown limits
Browsers never let a page block OS keys like Ctrl+Alt+Delete, and holding Esc always exits fullscreen. For full lockdown use Chrome kiosk mode, iPad Guided Access or Android app pinning (explained in the app's Grown-ups dialog).

## Working with Claude Code
`CLAUDE.md` describes the structure and rules. Most important: when you change any cached file, update `SHELL` and bump `VERSION` in `sw.js`.

## Credits
Fonts: Fredoka and Nunito (SIL Open Font License), self-hosted from @fontsource.
