# FilooX — a late-night film archive

A movie & TV **discovery** front-end: browse what's new and what's good, add to a list, and press play. Plain HTML, CSS and JavaScript — no build step, no framework. It also installs as a browser app (PWA) when you want a home-screen icon and an offline shell.

> **Version:** 1.6.3 · **Data:** The Movie Database (TMDB) · **Playback:** eighteen third-party embed providers

---

## The design

FilooX is built to look like a place, not a template. The brief:

- **Warm ink, not black.** Surfaces run from `#0e0d0b` to `#2b2621` — a paper-warm dark, never blue-black.
- **One accent.** A tungsten-amber `#e2a44e`, the colour of a projector lamp. It marks the one thing you should press and nothing else.
- **Serif for titles, sans for controls.** Fraunces for headlines, Inter Tight for everything you touch.
- **No gradient text, no glows, no uppercase banners.** Borders carry the structure; shadow appears only where a thing floats.
- **A signature detail.** A perforated film rule runs out of every section title — drawn in CSS, no image.
- **Nested radii.** 4 / 6 / 9 / 14 / 20 px, chosen by what contains what, instead of one radius everywhere.
- **Quiet motion.** 120–260 ms, short distances, nothing that bounces.

The full token set lives at the top of `css/style.css`; re-theming is a matter of editing `:root`.

---

## What's new in 1.6.3

- **The footer Search button works.** On mobile, tapping Search in the bottom nav now opens the header search panel, keeps the navbar visible while it is open, and focuses the field. The outside-click handler no longer closes the panel the router just opened, and `?search=1` opens it early instead of waiting for the hero and rails.
- **The suggestion list matches the field.** The dropdown is measured against the live search bar on every open, resize and scroll: same width, same left edge, inside the viewport, with a height that fits the space below (or flips above). Verified at 390 px and 320 px with no horizontal overflow.
- **Server buttons respond to the mouse again.** The horizontal rails used to add `rail-dragging` on `pointerdown`, which set `pointer-events: none` on every button inside the rail — so a click never reached a server tab. Drag mode now starts only after a deliberate 6 px move, and a simple click always reaches the button. Verified on the full player with 18 scrollable sources.
- **A real install system.** `install.html` is a dedicated install page with live status, Android / iPhone-iPad / desktop instructions, and a primary action that uses the browser's native prompt when it exists. A quiet install sheet is injected on every page: bottom sheet on phones, centered card on desktop, with a 30-day dismissal and a 7-day auto-show window (home page, after 4.5 s, when the browser offers a native prompt or on iOS where install is manual).
- **Service worker + offline shell.** `sw.js` precaches the app shell, includes, icons, manifest and `offline.html`; navigations are network-first with a cached-page/offline fallback; same-origin assets and partials use stale-while-revalidate; cross-origin TMDB images, fonts and CDNs are never intercepted. `worker-src 'self'` was added to both CSPs and `sw.js` is served `no-cache`.
- **Manifest polish.** Added a stable `id`, `start_url`, `scope`, `display_override`, `launch_handler`, `prefer_related_applications`, and a shortcut set for Movies, TV and My List.
- **Discoverability.** The mobile drawer and footer now carry an "Install app" entry, and any future element can opt in with `data-install-app`.

### 1.6.0

- **Every page works on every host.** The first Cloudflare Pages deploy looped forever on `/about`, `/contact` and the legal pages because `_redirects` rewrote a clean URL back to its `.html` file while Pages was already redirecting `.html` to the clean URL. `_redirects` now only maps aliases; Pages serves clean URLs natively, Apache gets them from `.htaccess`, and the `.html` links keep GitHub Pages working.
- **SEO pass.** Clean canonical URLs on `https://filoox.pages.dev/`, a real PNG social card (1200×630), Open Graph and Twitter tags on every page, JSON-LD for the site, about, contact, the full 10-question FAQ and the legal pages, plus a refreshed `sitemap.xml` and `robots.txt`.
- **Owner and design story on About.** A "Who runs FilooX" card with real contact details, and a "The design" section that explains the ink/paper/amber system, the type pairing, the perforation rule and the quiet motion.
- **New logo.** The F is drawn as a vertical film strip with three sprocket holes and a tungsten-amber crossbar. New SVG lockup, mark and favicon, plus PNG app icons and the social card.
- **Security.** Content-Security-Policy, HSTS, COOP, Permissions-Policy, `nosniff` and frame denial on both Apache and Cloudflare; config files blocked on Apache; the contact form now hands the message to the visitor's own mail app instead of pretending to submit it.
- **Footer.** The version number is gone, the placeholder social links are replaced with the real GitHub, personal site and email, and the copyright line credits the author.

### 1.5.0

- **Eighteen sources, every one reachable.** The player now carries 18 providers instead of 6: VidLink, VidNest, VidFast, VixSrc, eight VidSrc network domains, 2Embed and its mirror, SuperEmbed, VidAPI and VidBinge. Each one answered with a real player page on 2026-12-01 and none of them blocks framing, so switching is a real fallback rather than a decorative list.
- **The sources you missed are back.** `vidsrc.to` and `vidsrc.me` both respond again and are restored. The hosts that are still gone (`vidsrc.icu`, `vidsrc.pro`, `vidsrc.xyz`, `vidsrc.in`, `vidsrc.vip`, `vidsrc.cc`, `moviesapi.club`, `embed.su`, `111movies`, `autoembed`, `hexa`, `rivestream`, `videasy`) are not in the list.
- **Collections.** 53 curated TMDB franchises — Harry Potter to John Wick, Ghibli-adjacent animation to the Universal monsters — on a new home shelf. Open one and you get every film in release order, each card playable.
- **Collection tab.** Any title that belongs to a franchise now shows a fourth tab in the player view with the rest of that series, read live from TMDB.
- **One-row source strip.** 18 chips stay on a single line you can wheel, drag or arrow through; the active source is scrolled into view, and the strip never wraps into the video.
- **Deep links.** `index.html?collection=1241` opens a franchise directly.

### 1.4.0 highlights

- **New design language** — the whole interface rebuilt on the ink/paper/amber system above, including a redrawn flat logo, favicon and Open Graph image.
- **Asymmetric hero** — copy on the left, the real backdrop framed on the right, instead of a full-bleed carousel. On phones it stacks art-behind-copy.
- **Source list rebuilt** — duplicate mirrors removed, dead hosts dropped, six working providers kept (see below).
- **Player hardened** — the iframe is blanked before every load (no double audio), a 12-second watchdog offers a way out, and there is a "Try another source" and "Open in a new tab" escape hatch under the player.
- **Everything stays on screen** — verified at 320 / 390 / 768 / 1200 / 1440 px on every page; server tabs wrap, episode inputs shrink, and no element crosses the viewport edge.
- **Cloudflare Pages ready** — `_headers` and `_redirects` included.

---

## Playback sources

Every host below returned a player page for both a movie and an episode on **2026-12-01** (HTTP 200, no `X-Frame-Options`, no `frame-ancestors`). Ordered by how quickly the streams start.

| Provider | Movies | TV |
|---|---|---|
| VidLink | `vidlink.pro/movie/{id}` | `vidlink.pro/tv/{id}/{s}/{e}` |
| VidNest | `vidnest.fun/movie/{id}` | `vidnest.fun/tv/{id}/{s}/{e}` |
| VidFast | `vidfast.vc/movie/{id}` | `vidfast.vc/tv/{id}/{s}/{e}` |
| VixSrc | `vixsrc.to/movie/{id}` | `vixsrc.to/tv/{id}/{s}/{e}` |
| VidSrc | `vidsrc.net/embed/movie/{id}` | `vidsrc.net/embed/tv/{id}/{s}/{e}` |
| VidSrc To | `vidsrc.to/embed/movie/{id}` | `vidsrc.to/embed/tv/{id}/{s}/{e}` |
| VidSrc Win | `vidsrc.win/embed/movie/{id}` | `vidsrc.win/embed/tv/{id}/{s}/{e}` |
| VidSrc Rip | `vidsrc.rip/embed/movie/{id}` | `vidsrc.rip/embed/tv/{id}/{s}/{e}` |
| VidSrc NL | `vidsrc.nl/embed/movie/{id}` | `vidsrc.nl/embed/tv/{id}/{s}/{e}` |
| VidSrc Me | `vidsrc.me/embed/movie?tmdb={id}` | `vidsrc.me/embed/tv?tmdb={id}&season={s}&episode={e}` |
| VidSrc BZ | `vidsrc.bz/embed/movie/{id}` | `vidsrc.bz/embed/tv/{id}/{s}/{e}` |
| VidSrc PM | `vidsrc.pm/embed/movie/{id}` | `vidsrc.pm/embed/tv/{id}/{s}/{e}` |
| VidSrc Work | `vidsrc.work/embed/movie/{id}` | `vidsrc.work/embed/tv/{id}/{s}/{e}` |
| 2Embed | `2embed.cc/embed/{id}` | `2embed.cc/embedtv/{id}&s={s}&e={e}` |
| 2Embed Skin | `2embed.skin/embed/{id}` | `2embed.skin/embedtv/{id}&s={s}&e={e}` |
| SuperEmbed | `multiembed.mov/?video_id={id}&tmdb=1` | `…&s={s}&e={e}` |
| VidAPI | `vidapi.xyz/embed/movie/{id}` | `vidapi.xyz/embed/tv/{id}/{s}/{e}` |
| VidBinge | `vidbinge.com/embed/movie/{id}` | `vidbinge.com/embed/tv/{id}/{s}/{e}` |

The VidSrc network keeps several live domains on purpose: when a network or an ISP blocks one, the next usually still answers. These are third-party players and can be slow, geo-blocked or down for a day — that is why the switcher sits directly under the video, with a "Try another source" escape hatch. Edit `CONFIG.SERVERS` in `js/app.js` to add, remove or reorder.

---

## Collections

A curated shelf of **53 franchises**, rendered from static data so the home page makes no extra API calls. Each card opens the whole series in release order; every film is a normal playable card.

- **Home shelf** — `CONFIG.COLLECTIONS` in `js/app.js` (TMDB collection id, display name, film count, backdrop path).
- **Collection view** — fetches `/collection/{id}` live, sorts by release date, reuses the browse grid, and hides the filters, language tabs and infinite scroll that do not apply.
- **Collection tab** — `Modals.openFull()` checks `belongs_to_collection` and, when present, fills a fourth tab with the rest of the series.
- **Deep link** — `index.html?collection=1241`.

To add a franchise, search TMDB for the collection, copy its id, and append one line to `CONFIG.COLLECTIONS`.

---

## Notification centre

| Part | Detail |
|------|--------|
| Data sources | `movie/now_playing`, `tv/on_the_air`, `movie/upcoming`, `trending/all/day` |
| Desktop | Dropdown anchored under the bell (`392px`, scrollable list) |
| Mobile (≤768px) | Full-width bottom sheet with a drag handle and a dimmed backdrop |
| Play behaviour | On `index.html` → opens the in-app player; on static pages → deep-links to `index.html?watch=<type>:<id>` |
| Read state | `localStorage` key `filooox_notif_read` (per browser) |
| Feed cache | `sessionStorage`, 15-minute TTL |
| Extras | Unread badge (also in the mobile drawer), mark all read, refresh, skeletons, empty and error states, Escape / outside-click to close |

---

## Folder structure

```
filoox/
├── index.html                 # Home / app (browse, search, player, my list)
├── about.html
├── contact.html
├── faq.html
├── install.html                # PWA install page + device instructions
├── privacy-policy.html
├── terms-of-service.html
├── dmca.html
├── disclaimer.html
├── 404.html
├── offline.html                # Offline fallback served by the service worker
├── robots.txt
├── sitemap.xml
├── manifest.webmanifest
├── sw.js                       # Service worker: precache, offline, asset cache
├── .htaccess                  # Apache: clean URLs, 404, security headers, cache
├── _headers                   # Cloudflare Pages: security + cache headers
├── _redirects                 # Cloudflare Pages: aliases only, no .html rewrites
│
├── includes/
│   ├── header.html            # Header, mobile drawer, notification panel
│   └── footer.html            # Footer, bottom nav, back-to-top
│
├── css/
│   └── style.css              # The whole design system in one file
│
├── js/
│   ├── config.js              # App version + TMDB credentials
│   ├── components.js          # Partial loader, drawer, FAQ, contact form
│   ├── notifications.js       # Notification feed, badge, panel, play
│   ├── install.js             # PWA prompt, install sheet, SW registration
│   └── app.js                 # Search, rows, collections, player, watchlist
│
├── assets/
│   ├── filoox-logo.svg        # Full lockup (mark + wordmark)
│   ├── logo-mark.svg          # Square mark used in the chrome
│   ├── favicon.svg
│   ├── icon-192.png           # PWA icon
│   ├── icon-512.png           # PWA icon + JSON-LD logo
│   ├── apple-touch-icon.png   # 180×180
│   ├── og-image.svg           # Source of the social card
│   └── og-image.png           # 1200×630 social card
│
└── README.md
```

The header and footer are injected from `includes/` with `fetch()`, so the site must be served over **http://** — opening `index.html` from disk will leave the page without chrome. The service worker also needs `http://localhost` or HTTPS; it will not register from `file://`.

---

## Running locally

**XAMPP**

1. Put the folder at `C:\xampp\htdocs\filoox`.
2. Start Apache.
3. Open `http://localhost/filoox/`.

**Any static server**

```bash
python -m http.server 8080
# or
npx serve .
```

Then open `http://localhost:8080`.

---

## Deploying to Cloudflare Pages

1. Push this repository to GitHub.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Pick the repository. Framework preset: **None**. Build command: *(empty)*. Output directory: `/`.
4. Deploy.

`_headers` sets the security policy (CSP, HSTS, COOP, Permissions-Policy, `nosniff`), a one-year immutable cache for CSS/JS/images, and `no-store` for HTML so a deploy is visible immediately. `_redirects` only maps aliases — `/privacy` → `/privacy-policy`, `/movies` → `/?type=movie`, trailing slashes. It deliberately never rewrites a clean URL back to its `.html` file: Cloudflare Pages already serves `/about` from `about.html` and 308-redirects `about.html` to `/about`, so doing both creates an infinite loop.

`.htaccess` provides the same clean URLs, custom 404 page and security headers on Apache, and is ignored by Pages and GitHub Pages. GitHub Pages ignores both `_redirects` and `_headers`; because every internal link keeps its `.html` extension, the pages still resolve there and `404.html` is served automatically.

---

## Configuration

| What | Where |
|------|-------|
| App version | `js/config.js` → `FIL.VERSION` (used by the notification store; not shown in the footer) |
| TMDB API key | `js/config.js` → `FIL.TMDB.API_KEY` (used by `app.js` and `notifications.js`) |
| Notification refresh interval | `js/config.js` → `FIL.NOTIF_TTL` |
| Embed providers | `js/app.js` → `CONFIG.SERVERS` |
| Curated collections | `js/app.js` → `CONFIG.COLLECTIONS` |
| Platform chips | `js/app.js` → `CONFIG.PLATFORMS` |
| Colour, type, spacing | `css/style.css` → `:root` |
| Install sheet timing / dismissal | `js/install.js` → `DISMISS_DAYS`, `SEEN_DAYS`, the 4.5 s auto-show |
| Service-worker cache version | `sw.js` → `CACHE` (bump with the asset version) |
| PWA metadata | `manifest.webmanifest` |
| Canonical domain, OG image | `<head>` of each page, `sitemap.xml`, `robots.txt` |
| Contact address | `contact.html`, `dmca.html`, `js/components.js`, `includes/footer.html` |

**Cache busting:** assets are referenced as `css/style.css?v=1.6.3` and `js/*.js?v=1.6.3`. Bump that query in every HTML file (and `FIL.VERSION`) whenever you edit CSS or JS — both Apache and the Cloudflare `_headers` file cache them for a year. Also bump `CACHE` in `sw.js` so the previous precache is replaced, and keep `manifest.webmanifest` icon URLs on the same version.

### Before going live

- [ ] If you move to a custom domain, update the canonical URLs in every `<head>`, plus `sitemap.xml` and `robots.txt`.
- [ ] Keep `_headers` and `_redirects` at the repository root — Cloudflare only reads them there.
- [ ] Move the TMDB key behind a small proxy; keys shipped in front-end JavaScript are public.

---

## Responsive behaviour

| Width | Behaviour |
|-------|-----------|
| ≥ 1024px | Full desktop layout, inline nav |
| ≤ 1024px | Drawer menu appears |
| ≤ 860px | Hero stacks: art behind, copy in front |
| ≤ 768px | Bottom navigation, collapsible search, notification bottom sheet |
| ≤ 600px | Install sheet becomes a full-width bottom sheet |
| ≤ 480px | Compact cards, stacked hero actions |

Server tabs are a single scrollable row (wheel, drag, arrow keys) so 18 providers never wrap into the video; episode inputs, language tabs and notification rows all use `min-width: 0` so nothing can push the page sideways. On the install page, the hero, step list and good-to-know grid collapse to one column at ≤ 768 px.

---

## Changelog

### 1.6.3
- **Mobile search:** the bottom-nav Search button opens the header panel and keeps the navbar visible; the outside-click handler ignores the search trigger; `?search=1` opens before the hero/rails load. The suggestion panel now uses the live search bar's width and left edge at 390 px and 320 px, stays inside the viewport, and never causes horizontal overflow.
- **Player:** server-tab clicks work with a real mouse again. The rail only enters drag mode after a 6 px move, so `pointerdown` no longer applies `pointer-events: none` to the buttons before the click lands.
- **PWA install:** new `install.html` with live status and Android / iPhone-iPad / desktop steps; a quiet install sheet (bottom sheet ≤ 600 px, centered card above) driven by `beforeinstallprompt`; `appinstalled` handling; 30-day dismissal and 7-day auto-show; drawer and footer entry points; manifest `id`, `start_url`, `scope`, `display_override`, `launch_handler` and `prefer_related_applications`.
- **Offline shell:** new `sw.js` precaches the shell, includes, icons, manifest and `offline.html`; network-first navigations with a cached-page/offline fallback; stale-while-revalidate same-origin assets; cross-origin requests untouched. Added `worker-src 'self'` to both CSPs and `sw.js` is served `no-cache`.
- **Docs and assets:** version 1.6.3 across HTML, CSS, JS, manifest and SW cache; `/install` added to `sitemap.xml`; README updated with the install and offline notes.

### 1.6.1
- **Hulu logo:** the platform chip pointed at a `svgrepo.com` download that now returns 404; it uses the Wikimedia Commons logo instead, so all six platform marks load.

### 1.6.0
- **Hosting:** removed the `_redirects` clean-URL rewrites that caused an infinite loop on Cloudflare Pages; the file now maps aliases only. `.htaccess` keeps clean URLs, a trailing-slash redirect, `/index.html` → `/`, the custom 404 page and the same security headers on Apache.
- **SEO:** canonical and Open Graph URLs moved to `https://filoox.pages.dev/` with clean paths, a 1200×630 PNG social card, image dimensions and alt text, JSON-LD for the site, about, contact, FAQ (all 10 questions) and legal pages, and an updated sitemap and robots file.
- **About:** added the "Who runs FilooX" card and a "The design" section describing the ink/paper/amber system, the type pairing, the perforation rule and the quiet motion; stats corrected to 18 sources and 53 collections.
- **Logo:** new F film-strip mark with sprocket holes and an amber crossbar; new lockup, mark, favicon, PNG icons and social card.
- **Security:** CSP, HSTS, COOP, Permissions-Policy and `nosniff` on both hosts; `.htaccess` blocks `_redirects`, `_headers`, `.htaccess` and the README; external links use `noopener`; the contact form now opens the visitor's mail app with a prefilled message.
- **Footer:** version removed, real GitHub/site/email links, and a built-by credit.

### 1.5.0
- **Sources:** expanded from 6 to 18 providers — VidLink, VidNest, VidFast, VixSrc, VidSrc (net, to, win, rip, nl, me, bz, pm, work), 2Embed, 2Embed Skin, SuperEmbed, VidAPI, VidBinge. Every host was fetched on 2026-12-01 and returned a real player page for both a movie and an episode with no frame-blocking headers.
- **Restored** `vidsrc.to` and `vidsrc.me`; removed `AnyEmbed`/SmashyStream, whose new domain is behind a legal block and no longer serves an embed.
- **Source strip:** 18 chips on one horizontal row with wheel, drag and arrow-key scrolling, the active chip scrolled into view, and no wrapping into the player.
- **Collections:** 53 curated TMDB franchises on the home page, a collection view in release order that reuses the browse grid, a `?collection=` deep link, and a Collection tab in the player for any title with `belongs_to_collection`.
- **Polish:** the browse chrome (filters, language tabs, infinite scroll) is restored automatically when leaving a collection view.

### 1.4.4
- **Search panel:** the suggestion list is now measured in JavaScript against the real viewport, so it can never sit on top of the input. It opens directly under the bar with an 8 px gap, right-aligns to it, clamps to the screen edges, shrinks its height to the space available, and flips above the bar when there is no room below. On phones the whole search field slides out under the navbar as its own panel, and a tap outside or Escape closes it.
- **Search details:** empty "Quick results" / "Recent searches" headings are hidden, an empty panel no longer opens, stale responses from an earlier keystroke are discarded, and the list re-measures when the bar finishes its focus animation.
- **Full view toolbar:** the player view now has a sticky topbar with Back, the title and year, copy-link and a 40 px close button — always visible, never underneath the video. The floating close button is hidden there.
- **Cast / Similar:** fixed the grid track that let the rails grow to their content width. The rails now keep the column width and scroll horizontally by wheel, drag, arrow keys, or the thin trackpad-style scrollbar shown on desktop. Switching tabs brings the pane into view and resets the row to its first card.
- **Modals:** real scroll locking with scrollbar compensation, Escape to close, backdrop click to close, re-entrancy guard for fast title switches, and the trailer now uses the same toolbar.
- **Player:** the source loads on a timer instead of `requestAnimationFrame`, so a background tab still starts playback.
- **Polish:** `[hidden]` now always wins, buttons use `touch-action: manipulation`, the player pane contains its own overscroll.

### 1.4.0
- **Redesign.** New ink/paper/amber token system, Fraunces + Inter Tight, nested radii, flat logo suite, film-perforation signature rule.
- **Hero** rebuilt as an asymmetric split (copy / backdrop) with a mobile stack.
- **Sources:** removed `movieapi.club`, `vidsrc.buzz`, `vidsrc.to`, `vidsrc.me`, `vidsrc.xyz`, `vidsrc.in`, `vidsrc.pro`, `vidsrc.cc`, `embed.su`, `2embed.to`, `moviesapi.club`; kept six distinct working providers and corrected every TV URL shape.
- **Player:** `about:blank` before each load, 12s buffering watchdog, next-source and open-in-new-tab actions, per-title season/episode reset, season cap from `number_of_seasons`, server switch without a reload.
- **Layout:** overflow safety net, `min-width: 0` on every flex row, verified at 320–1440 px across all nine pages.
- **Content:** hero no longer claims "4K HDR"; emoji removed from controls; sentence-case action labels.
- **Deployment:** `_headers` + `_redirects` for Cloudflare Pages; folder renamed from `filoox movies` to `filoox`.

### 1.3.7
- Notification centre: bell with unread badge, live feed (new release / new episode / coming soon / trending), click-to-play, mark all read, refresh, skeletons, empty and error states.
- `js/config.js` as the single source of truth for version and credentials.
- `index.html?watch=<type>:<id>` deep link.
- Fixes: unread dots inverted after mark-all-read; read state never persisted; new-episode entries sorted off the bottom; `components.js` clobbering `window.FILOOX`; `.htaccess` caching HTML for an hour.

---

## Legal

FilooX is a **discovery interface only** — it does not host, upload or store video files. All playback is supplied by non-affiliated third parties. See `disclaimer.html` and `dmca.html`.

---

## Notes

- "My List", watch history and recent searches live only in the visitor's browser.
- No analytics, no tracking scripts, no cookies of our own.
- The TMDB key is public by design in this build — proxy it before you care about the quota.

© FilooX. Built by [johirxofficial](https://github.com/johirxofficial).
