# FilooX — a late-night film archive

A movie & TV **discovery** front-end: browse what's new and what's good, add to a list, and press play. Plain HTML, CSS and JavaScript — no build step, no framework, nothing to install.

> **Version:** 1.4.4 · **Data:** The Movie Database (TMDB) · **Playback:** six third-party embed providers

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

## What's new in 1.4.0

- **New design language** — the whole interface rebuilt on the ink/paper/amber system above, including a redrawn flat logo, favicon and Open Graph image.
- **Asymmetric hero** — copy on the left, the real backdrop framed on the right, instead of a full-bleed carousel. On phones it stacks art-behind-copy.
- **Source list rebuilt** — duplicate mirrors removed, dead hosts dropped, six working providers kept (see below).
- **Player hardened** — the iframe is blanked before every load (no double audio), a 12-second watchdog offers a way out, and there is a "Try another source" and "Open in a new tab" escape hatch under the player.
- **Everything stays on screen** — verified at 320 / 390 / 768 / 1200 / 1440 px on every page; server tabs wrap, episode inputs shrink, and no element crosses the viewport edge.
- **Cloudflare Pages ready** — `_headers` and `_redirects` included.

---

## Playback sources

One entry per provider family. No mirrors of the same host, no dead domains.

| Provider | Movies | TV |
|---|---|---|
| VidLink | `vidlink.pro/movie/{id}` | `vidlink.pro/tv/{id}/{season}/{episode}` |
| VidSrc | `vidsrc.net/embed/movie/{id}` | `vidsrc.net/embed/tv/{id}/{season}/{episode}` |
| 2Embed | `2embed.cc/embed/{id}` | `2embed.cc/embedtv/{id}&s={season}&e={episode}` |
| SuperEmbed | `multiembed.mov/?video_id={id}&tmdb=1` | `…&s={season}&e={episode}` |
| VidAPI | `vidapi.xyz/embed/movie/{id}` | `vidapi.xyz/embed/tv/{id}/{season}/{episode}` |
| SmashyStream | `embed.smashystream.com/playere.php?tmdb={id}` | `…&sea={season}&epi={episode}` |

These are third-party players. They can be slow, geo-blocked or temporarily down — that is why the interface ships six of them and puts the switcher directly under the video. Edit `CONFIG.SERVERS` in `js/app.js` to add, remove or reorder.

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
├── privacy-policy.html
├── terms-of-service.html
├── dmca.html
├── disclaimer.html
├── 404.html
├── robots.txt
├── sitemap.xml
├── manifest.webmanifest
├── .htaccess                  # Apache: caching, gzip, clean URLs, 404
├── _headers                   # Cloudflare Pages: security + cache headers
├── _redirects                 # Cloudflare Pages: clean-URL rewrites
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
│   └── app.js                 # Search, rows, player, watchlist
│
├── assets/
│   ├── logo.svg               # Full lockup
│   ├── logo-mark.svg          # Square mark
│   ├── favicon.svg
│   └── og-image.svg           # 1200×630 social card
│
└── README.md
```

The header and footer are injected from `includes/` with `fetch()`, so the site must be served over **http://** — opening `index.html` from disk will leave the page without chrome.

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

`_headers` sets a strict referrer policy, security headers, a one-year immutable cache for CSS/JS/SVG, and `no-store` for HTML so a deploy is visible immediately. `_redirects` maps `/about` → `/about.html` (and the rest) with a `200` rewrite, so URLs stay clean without `.htaccess`.

`.htaccess` still works on Apache hosts and is ignored everywhere else.

---

## Configuration

| What | Where |
|------|-------|
| App version | `js/config.js` → `FIL.VERSION` (also rendered in the footer) |
| TMDB API key | `js/config.js` → `FIL.TMDB.API_KEY` (used by `app.js` and `notifications.js`) |
| Notification refresh interval | `js/config.js` → `FIL.NOTIF_TTL` |
| Embed providers | `js/app.js` → `CONFIG.SERVERS` |
| Platform chips | `js/app.js` → `CONFIG.PLATFORMS` |
| Colour, type, spacing | `css/style.css` → `:root` |
| Canonical domain, OG image | `<head>` of each page |

**Cache busting:** assets are referenced as `css/style.css?v=1.4.4` and `js/*.js?v=1.4.4`. Bump that query in every HTML file (and `FIL.VERSION`) whenever you edit CSS or JS — both Apache and the Cloudflare `_headers` file cache them for a year.

### Before going live

- [ ] Replace `https://johirxofficial.github.io/filoox/` with your real domain in every page's `<link rel="canonical">`, Open Graph / Twitter tags, `sitemap.xml` and `robots.txt`.
- [ ] Replace the example addresses `support@filoox.example` and `dmca@filoox.example`.
- [ ] Add real social URLs in `includes/footer.html`.
- [ ] Export `assets/og-image.svg` to a 1200×630 JPG/PNG — some platforms refuse SVG previews.
- [ ] Move the TMDB key behind a small proxy; keys shipped in front-end JavaScript are public.

---

## Responsive behaviour

| Width | Behaviour |
|-------|-----------|
| ≥ 1024px | Full desktop layout, inline nav |
| ≤ 1024px | Drawer menu appears |
| ≤ 860px | Hero stacks: art behind, copy in front |
| ≤ 768px | Bottom navigation, collapsible search, notification bottom sheet |
| ≤ 480px | Compact cards, stacked hero actions |

Server tabs, episode inputs, language tabs and notification rows all use `min-width: 0` plus wrapping, so nothing can push the page sideways.

---

## Changelog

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

© FilooX.
