/* ==========================================================================
   FilooX · notifications.js
   The 🔔 bell in the header opens a "New & Hot" notification centre.
   It is fed live by TMDB:
        · New Release   → movies now in cinemas
        · New Episode   → TV shows currently on the air
        · Coming Soon   → upcoming movies
        · Trending Now  → what everyone is watching today
   Tapping a notification plays that title:
        · on index.html  → opens the in-app player (Modals.openFull)
        · on a static page → deep-links to index.html?watch=<type>:<id>
   Works on every page — it only needs the shared header + js/config.js.
   ========================================================================== */
(function () {
    'use strict';

    /* --------------------------------------------------------------- setup */
    var FIL = window.FILOOX || {};
    var TMDB = FIL.TMDB || {};
    var API_KEY = TMDB.API_KEY || '';
    var BASE = TMDB.BASE || 'https://api.themoviedb.org/3';
    var W500 = TMDB.W500 || 'https://image.tmdb.org/t/p/w500';
    var VERSION = FIL.VERSION || '1.4.0';
    var TTL = FIL.NOTIF_TTL || 15 * 60 * 1000;

    var LS_READ = 'filoox_notif_read';
    var SS_FEED = 'filoox_notif_feed_v1';
    var SS_TS = 'filoox_notif_feed_ts_v1';

    var MAX_ITEMS = 24;
    var MAX_READ = 600;
    var MOBILE_MAX = 768;

    var CATS = {
        'New Release': { icon: 'fa-film', color: '#ff4d5a' },
        'New Episode': { icon: 'fa-tv', color: '#22d3ee' },
        'Coming Soon': { icon: 'fa-calendar-plus', color: '#ff7a3d' },
        'Trending Now': { icon: 'fa-fire', color: '#ffc531' }
    };

    /* -------------------------------------------------------------- state */
    var readIds = loadRead();
    var feed = [];
    var state = 'idle';          /* idle | loading | ready | error */
    var booted = false;
    var isOpen = false;
    var tries = 0;
    var dotSnapshot = null;      /* unread keys captured when the panel opened */
    var lastFocus = null;

    var btnEl, badgeEl, panel, listEl, veilEl, markAllBtn, refreshBtn, closeBtn, seeAllBtn, bodyEl;

    /* ------------------------------------------------------------ helpers */
    function $(s, r) { return (r || document).querySelector(s); }

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function keyOf(type, id) { return type + '-' + id; }

    function loadRead() {
        try { return new Set(JSON.parse(localStorage.getItem(LS_READ) || '[]')); }
        catch (e) { return new Set(); }
    }

    function saveRead() {
        try {
            var arr = [];
            readIds.forEach(function (v) { arr.push(v); });
            if (arr.length > MAX_READ) arr = arr.slice(arr.length - MAX_READ);
            localStorage.setItem(LS_READ, JSON.stringify(arr));
        } catch (e) { /* private mode / quota — ignore */ }
    }

    function timeAgo(iso) {
        if (!iso) return '';
        var d = new Date(String(iso).length <= 10 ? iso + 'T00:00:00' : iso);
        if (isNaN(d.getTime())) return '';
        var s = (Date.now() - d.getTime()) / 1000;
        var day = 86400;
        if (s < 0) return 'Coming soon';
        if (s < 90) return 'Just now';
        if (s < 3600) return Math.round(s / 60) + 'm ago';
        if (s < day) return Math.round(s / 3600) + 'h ago';
        if (s < 7 * day) return Math.round(s / day) + 'd ago';
        if (s < 30 * day) return Math.round(s / (7 * day)) + 'w ago';
        if (s < 365 * day) return Math.round(s / (30 * day)) + 'mo ago';
        return Math.round(s / (365 * day)) + 'y ago';
    }

    /* TV "on the air" shows report their PREMIERE date, so a long-running
       series would otherwise read "New Episode · 5y ago". Label those as
       currently airing instead. */
    function relativeLabel(it) {
        if (it.category === 'New Episode') {
            var d = new Date(String(it.date).length <= 10 ? it.date + 'T00:00:00' : it.date);
            if (!isNaN(d.getTime()) && Math.abs(Date.now() - d.getTime()) < 45 * 86400000) {
                return timeAgo(it.date);
            }
            return 'Airing now';
        }
        return timeAgo(it.date);
    }

    function api(path) {
        var join = path.indexOf('?') > -1 ? '&' : '?';
        return fetch(BASE + path + join + 'api_key=' + encodeURIComponent(API_KEY))
            .then(function (r) { return r.ok ? r.json() : null; })
            .catch(function () { return null; });
    }

    /* --------------------------------------------------------------- feed */
    function buildFeed() {
        if (!API_KEY) return Promise.resolve([]);
        return Promise.all([
            api('/movie/now_playing?page=1&region=IN'),
            api('/tv/on_the_air?page=1'),
            api('/movie/upcoming?page=1&region=IN'),
            api('/trending/all/day?page=1')
        ]).then(function (res) {
            var groups = [[], [], [], []];
            var seen = {};

            function collect(items, groupIdx, fallbackType, category, cap) {
                var list = (items || []).slice();
                if (category !== 'Trending Now') {
                    list.sort(function (a, b) {
                        var da = a.release_date || a.first_air_date || '';
                        var db = b.release_date || b.first_air_date || '';
                        return String(db).localeCompare(String(da));
                    });
                }
                for (var i = 0; i < list.length && groups[groupIdx].length < cap; i++) {
                    var it = list[i];
                    var t = it.media_type || fallbackType;
                    if (t !== 'movie' && t !== 'tv') continue;
                    if (!it.poster_path) continue;
                    var k = keyOf(t, it.id);
                    if (seen[k]) continue;
                    seen[k] = 1;
                    var date = it.release_date || it.first_air_date || '';
                    groups[groupIdx].push({
                        key: k,
                        id: it.id,
                        type: t,
                        title: it.title || it.name || 'Untitled',
                        poster: it.poster_path,
                        rating: it.vote_average || 0,
                        year: date ? String(date).split('-')[0] : '',
                        date: date,
                        category: category
                    });
                }
            }

            if (res[0]) collect(res[0].results, 0, 'movie', 'New Release', 10);
            if (res[1]) collect(res[1].results, 1, 'tv', 'New Episode', 10);
            if (res[3]) collect(res[3].results, 2, null, 'Trending Now', 10);
            if (res[2]) collect(res[2].results, 3, 'movie', 'Coming Soon', 8);

            /* Interleave the groups so every category is represented up top
               (a plain date sort would bury "New Episode" behind old dates). */
            var out = [];
            for (var round = 0; round < 12 && out.length < MAX_ITEMS; round++) {
                for (var g = 0; g < groups.length; g++) {
                    if (groups[g].length) {
                        out.push(groups[g].shift());
                        if (out.length >= MAX_ITEMS) break;
                    }
                }
            }
            return out;
        });
    }

    function readCache() {
        try {
            var ts = Number(sessionStorage.getItem(SS_TS) || 0);
            if (!ts || Date.now() - ts > TTL) return null;
            var items = JSON.parse(sessionStorage.getItem(SS_FEED) || 'null');
            return (items && items.length) ? items : null;
        } catch (e) { return null; }
    }

    function writeCache(items) {
        try {
            sessionStorage.setItem(SS_FEED, JSON.stringify(items));
            sessionStorage.setItem(SS_TS, String(Date.now()));
        } catch (e) { /* ignore */ }
    }

    function load(force) {
        if (!force) {
            var cached = readCache();
            if (cached) { feed = cached; state = 'ready'; return Promise.resolve(); }
        }
        state = feed.length ? state : 'loading';
        return buildFeed().then(function (items) {
            if (items && items.length) { feed = items; state = 'ready'; writeCache(items); }
            else if (!feed.length) { state = 'error'; }
            else { state = 'ready'; }
        });
    }

    /* ------------------------------------------------------------- badge */
    function unreadCount() {
        var n = 0;
        for (var i = 0; i < feed.length; i++) { if (!readIds.has(feed[i].key)) n++; }
        return n;
    }

    /* The set of keys that are NOT read yet (used to draw the NEW dots). */
    function unreadSet() {
        var s = new Set();
        feed.forEach(function (it) { if (!readIds.has(it.key)) s.add(it.key); });
        return s;
    }

    function updateBadge() {
        var n = unreadCount();
        var txt = n > 0 ? (n > 9 ? '9+' : String(n)) : '';

        if (badgeEl) {
            badgeEl.textContent = txt;
            badgeEl.classList.toggle('show', n > 0);
        }
        if (btnEl) btnEl.classList.toggle('has-unread', n > 0);

        /* keep the mobile-drawer entry in sync too */
        var dNum = document.getElementById('drawer-notif-num');
        if (dNum) dNum.textContent = txt;
        var dRow = document.getElementById('drawer-notif');
        if (dRow) dRow.classList.toggle('has-unread', n > 0);
    }

    function markRead(key) {
        if (!key || readIds.has(key)) return;
        readIds.add(key);
        saveRead();
        updateBadge();
    }

    function markAllRead() {
        var changed = false;
        feed.forEach(function (it) { if (!readIds.has(it.key)) { readIds.add(it.key); changed = true; } });
        if (changed) { saveRead(); updateBadge(); }
        return changed;
    }

    /* ------------------------------------------------------------ render */
    function skeletonHtml() {
        var row = '<div class="notif-skel"><span class="notif-skel-thumb"></span><span class="notif-skel-lines"><span></span><span></span><span></span></span></div>';
        return row + row + row + row + row;
    }

    function render() {
        if (!listEl) return;
        /* dotSnapshot = the unread keys captured when the panel opened;
           otherwise fall back to "everything not read right now". */
        var dotSet = dotSnapshot || unreadSet();

        if (state === 'loading' || state === 'idle') { listEl.innerHTML = skeletonHtml(); return; }

        if (state === 'error' && !feed.length) {
            listEl.innerHTML =
                '<div class="notif-empty">' +
                    '<div class="notif-empty-icon"><i class="fas fa-triangle-exclamation"></i></div>' +
                    '<div class="notif-empty-title">Couldn\u2019t load updates</div>' +
                    '<div class="notif-empty-sub">Check your connection and try again.</div>' +
                    '<button type="button" class="notif-retry" data-notif-retry><i class="fas fa-rotate-right"></i> Try again</button>' +
                '</div>';
            return;
        }

        if (!feed.length) {
            listEl.innerHTML =
                '<div class="notif-empty">' +
                    '<div class="notif-empty-icon"><i class="fas fa-bell-slash"></i></div>' +
                    '<div class="notif-empty-title">You\u2019re all caught up</div>' +
                    '<div class="notif-empty-sub">New movies and shows will appear here.</div>' +
                '</div>';
            return;
        }

        listEl.innerHTML = feed.map(function (it) {
            var cat = CATS[it.category] || CATS['Trending Now'];
            var isNew = dotSet.has(it.key);
            var bits = [];
            if (it.year) bits.push('<span>' + esc(it.year) + '</span>');
            if (it.rating) bits.push('<span><i class="fas fa-star"></i> ' + Number(it.rating).toFixed(1) + '</span>');
            var ago = relativeLabel(it);
            if (ago) bits.push('<span>' + esc(ago) + '</span>');

            return '<button type="button" class="notif-item' + (isNew ? ' unread' : '') + '"' +
                    ' title="Play ' + esc(it.title) + '"' +
                    ' aria-label="Play ' + esc(it.title) + ' \u2014 ' + esc(it.category) + '"' +
                    ' data-key="' + esc(it.key) + '" data-id="' + it.id + '" data-type="' + esc(it.type) + '">' +
                '<span class="notif-thumb">' +
                    '<img src="' + W500 + it.poster + '" alt="" loading="lazy" decoding="async">' +
                    '<span class="notif-thumb-play"><i class="fas fa-play"></i></span>' +
                '</span>' +
                '<span class="notif-main">' +
                    '<span class="notif-cat" style="color:' + cat.color + '"><i class="fas ' + cat.icon + '"></i> ' + esc(it.category) + '</span>' +
                    '<span class="notif-name">' + esc(it.title) + '</span>' +
                    '<span class="notif-sub">' + bits.join('<span class="notif-sep">\u00b7</span>') + '</span>' +
                '</span>' +
                '<span class="notif-state">' +
                    (isNew ? '<span class="notif-dot" title="New"></span>' : '<i class="fas fa-play notif-go"></i>') +
                '</span>' +
            '</button>';
        }).join('');
    }

    /* ------------------------------------------------------- open / close */
    function lockScroll(on) {
        try {
            if (on) {
                if (window.innerWidth <= MOBILE_MAX) document.body.style.overflow = 'hidden';
                return;
            }
            var mv = document.getElementById('modal-veil');
            var dr = document.getElementById('drawer');
            if ((mv && mv.classList.contains('open')) || (dr && dr.classList.contains('open'))) return;
            document.body.style.overflow = '';
        } catch (e) { /* ignore */ }
    }

    function openPanel() {
        if (!panel || isOpen) return;
        isOpen = true;
        lastFocus = document.activeElement;

        dotSnapshot = unreadSet();        /* the keys that are NEW right now */
        markAllRead();                    /* …but clear the badge immediately */

        panel.classList.add('open');
        panel.setAttribute('aria-hidden', 'false');
        if (btnEl) btnEl.setAttribute('aria-expanded', 'true');
        if (veilEl) veilEl.classList.add('open');

        var nav = document.getElementById('navbar');
        if (nav) nav.classList.remove('nav-hidden');

        if (state === 'idle') { state = 'loading'; }
        render();

        if (state === 'loading' || state === 'idle') {
            load(false).then(function () { if (isOpen) render(); updateBadge(); });
        }

        if (bodyEl) bodyEl.scrollTop = 0;
        lockScroll(true);
    }

    function closePanel(restoreFocus) {
        if (!panel || !isOpen) return;
        isOpen = false;
        panel.classList.remove('open');
        panel.setAttribute('aria-hidden', 'true');
        if (btnEl) btnEl.setAttribute('aria-expanded', 'false');
        if (veilEl) veilEl.classList.remove('open');
        dotSnapshot = null;
        render();
        lockScroll(false);
        if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') {
            try { lastFocus.focus(); } catch (e) { /* ignore */ }
        }
    }

    function togglePanel() { isOpen ? closePanel(true) : openPanel(); }

    /* ------------------------------------------------------------ play it */
    function goToWatch(it) {
        window.location.href = 'index.html?watch=' + it.type + ':' + it.id;
    }

    function play(it) {
        if (!it) return;
        markRead(it.key);
        closePanel();

        var canPlayInApp = false;
        try { canPlayInApp = (typeof Modals !== 'undefined' && Modals && typeof Modals.openFull === 'function'); }
        catch (e) { canPlayInApp = false; }

        if (canPlayInApp) {
            setTimeout(function () {
                try { Modals.openFull(it.id, it.type); }
                catch (e) { console.warn('[FilooX] Could not open player, deep-linking instead.', e); goToWatch(it); }
            }, 240);
        } else {
            goToWatch(it);
        }
    }

    /* ------------------------------------------------------------- events */
    function onListClick(e) {
        if (e.target.closest('[data-notif-retry]')) {
            state = 'loading'; render();
            load(true).then(function () { render(); updateBadge(); });
            return;
        }
        var el = e.target.closest('.notif-item');
        if (!el) return;
        var key = el.getAttribute('data-key');
        var it = null;
        for (var i = 0; i < feed.length; i++) { if (feed[i].key === key) { it = feed[i]; break; } }
        if (it) play(it);
    }

    function wire() {
        if (!btnEl) return;

        btnEl.addEventListener('click', function (e) { e.stopPropagation(); togglePanel(); });
        if (veilEl) veilEl.addEventListener('click', function () { closePanel(); });
        if (closeBtn) closeBtn.addEventListener('click', function () { closePanel(true); });
        if (listEl) listEl.addEventListener('click', onListClick);

        if (markAllBtn) markAllBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            dotSnapshot = null;
            markAllRead();
            render();
        });

        if (refreshBtn) refreshBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            var icon = refreshBtn.querySelector('i');
            if (icon) icon.classList.add('spin');
            state = 'loading'; render();
            load(true).then(function () {
                render(); updateBadge();
                if (icon) setTimeout(function () { icon.classList.remove('spin'); }, 400);
            });
        });

        if (seeAllBtn) seeAllBtn.addEventListener('click', function () {
            closePanel();
            var inApp = false;
            try { inApp = (typeof HomeRows !== 'undefined' && HomeRows && typeof HomeRows.seeAll === 'function'); }
            catch (e) { inApp = false; }
            if (inApp) setTimeout(function () { HomeRows.seeAll('new_releases', 'New Releases'); }, 200);
            else window.location.href = 'index.html?type=movie';
        });

        /* close when clicking anywhere outside the panel */
        document.addEventListener('click', function (e) {
            if (!isOpen) return;
            if (e.target.closest('#notif-panel') || e.target.closest('#notif-btn')) return;
            closePanel();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && isOpen) closePanel(true);
        });

        /* opening the mobile drawer closes the panel (and vice-versa) */
        var menuToggle = document.getElementById('menu-toggle');
        if (menuToggle) menuToggle.addEventListener('click', function () { closePanel(); });

        /* "Notifications" entry inside the mobile drawer */
        var drawerNotif = document.getElementById('drawer-notif');
        if (drawerNotif) drawerNotif.addEventListener('click', function () {
            var drawer = document.getElementById('drawer');
            var drawerVeil = document.getElementById('drawer-veil');
            if (drawer) drawer.classList.remove('open');
            if (drawer) drawer.setAttribute('aria-hidden', 'true');
            if (drawerVeil) drawerVeil.classList.remove('open');
            try { document.body.style.overflow = ''; } catch (e) { /* ignore */ }
            setTimeout(openPanel, 260);
        });
    }

    /* --------------------------------------------------------------- boot */
    function boot() {
        if (booted) return;
        btnEl = $('#notif-btn');
        if (!btnEl) {
            if (++tries > 40) return;             /* give up after ~8s */
            setTimeout(boot, 200);
            return;
        }
        booted = true;

        listEl = $('#notif-list');
        panel = $('#notif-panel');
        badgeEl = $('#notif-badge');
        veilEl = $('#notif-veil');
        bodyEl = $('#notif-body');
        markAllBtn = $('#notif-mark-all');
        refreshBtn = $('#notif-refresh');
        closeBtn = $('#notif-close');
        seeAllBtn = $('#notif-see-all');

        wire();

        state = 'loading';
        render();
        load(false).then(function () { render(); updateBadge(); });

        if (String(window.location.hash) === '#notifications') {
            setTimeout(openPanel, 500);
        }
    }

    /* ----------------------------------------------------------- exports */
    window.FilooXNotifications = {
        version: VERSION,
        open: openPanel,
        close: closePanel,
        toggle: togglePanel,
        refresh: function () { return load(true).then(function () { render(); updateBadge(); }); },
        unread: unreadCount,
        feed: function () { return feed.slice(); }
    };

    if (document.documentElement.getAttribute('data-site-ready') === 'true') boot();
    else {
        document.addEventListener('filoox:ready', boot, { once: true });
        setTimeout(boot, 2000);                  /* safety net, mirrors app.js */
    }
})();
