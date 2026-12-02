/* ==========================================================================
   FilooX · service worker
   Makes the site installable and gives it a real offline shell.
   - navigations: network first, cached page, then offline.html
   - same-origin assets/partials: stale-while-revalidate
   - cross-origin (TMDB images, fonts, CDN, API): untouched
   Bump CACHE when shipping new HTML/CSS/JS.
   ========================================================================== */
'use strict';

const CACHE = 'filoox-shell-1.6.3';
const OFFLINE = 'offline.html';
const PRECACHE = [
    './',
    'index.html',
    'install.html',
    'offline.html',
    'about.html',
    'contact.html',
    'faq.html',
    'privacy-policy.html',
    'terms-of-service.html',
    'dmca.html',
    'disclaimer.html',
    'includes/header.html',
    'includes/footer.html',
    'manifest.webmanifest',
    'css/style.css?v=1.6.3',
    'js/config.js?v=1.6.3',
    'js/components.js?v=1.6.3',
    'js/notifications.js?v=1.6.3',
    'js/install.js?v=1.6.3',
    'js/app.js?v=1.6.3',
    'assets/logo-mark.svg?v=1.6.3',
    'assets/favicon.svg?v=1.6.3',
    'assets/icon-192.png?v=1.6.3',
    'assets/icon-512.png?v=1.6.3',
    'assets/apple-touch-icon.png?v=1.6.3'
];

function absolute(path) {
    return new URL(path, self.registration.scope).href;
}

self.addEventListener('install', function (event) {
    event.waitUntil((async function () {
        const cache = await caches.open(CACHE);
        // Fetch and put explicitly: one missing file must not break the shell,
        // and a failed URL is logged instead of vanishing inside cache.add().
        const results = await Promise.allSettled(PRECACHE.map(async function (path) {
            const url = absolute(path);
            const response = await fetch(new Request(url, { cache: 'reload' }));
            if (!response || !response.ok) throw new Error('HTTP ' + (response ? response.status : 'no response'));
            await cache.put(url, response.clone());
            return path;
        }));
        const failed = results.filter(function (r) { return r.status === 'rejected'; });
        if (failed.length) {
            console.warn('[FilooX] precache skipped ' + failed.length + ' file(s)', failed.map(function (r) { return String(r.reason); }));
        }
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', function (event) {
    event.waitUntil((async function () {
        const keys = await caches.keys();
        await Promise.all(keys.filter(function (key) {
            return key.indexOf('filoox-') === 0 && key !== CACHE;
        }).map(function (key) { return caches.delete(key); }));
        await self.clients.claim();
    })());
});

async function networkFirst(event) {
    const request = event.request;
    const cache = await caches.open(CACHE);
    const network = fetch(request).then(async function (response) {
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
    }).catch(function () { return null; });

    // Do not let a hanging connection keep the page blank forever. If the
    // network has not answered in 3.5 s, serve the cached page (or offline
    // page) and let the request finish in the background to warm the cache.
    let timer;
    const timeout = new Promise(function (resolve) {
        timer = setTimeout(function () { resolve(null); }, 3500);
    });
    const fresh = await Promise.race([network, timeout]);
    clearTimeout(timer);
    if (fresh) return fresh;

    event.waitUntil(network);
    const exact = await cache.match(request);
    if (exact) return exact;
    const relaxed = await cache.match(request, { ignoreSearch: true });
    if (relaxed) return relaxed;
    const offline = await cache.match(absolute(OFFLINE));
    if (offline) return offline;
    return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
}

async function staleWhileRevalidate(event) {
    const request = event.request;
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    const network = fetch(request).then(function (response) {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
    }).catch(function () { return null; });
    event.waitUntil(network);
    if (cached) return cached;
    const fresh = await network;
    return fresh || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
}

self.addEventListener('fetch', function (event) {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.endsWith('/sw.js')) return;
    if (/\/(_headers|_redirects|\.htaccess)$/.test(url.pathname)) return;

    if (request.mode === 'navigate') {
        event.respondWith(networkFirst(event));
        return;
    }
    event.respondWith(staleWhileRevalidate(event));
});
