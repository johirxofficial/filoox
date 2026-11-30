/* ==========================================================================
   FilooX · app.js
   Movie & TV discovery app (TMDB powered).
   v1.4.0 · redesigned, URL-routable, hardened.
   ========================================================================== */
'use strict';

/* ------------------------------------- SHARED CONFIG (js/config.js) */
const FILOOX_CFG = (window.FILOOX && window.FILOOX.TMDB) || {};

/* ------------------------------------------------------------------ CONFIG */
const CONFIG = {
    API_KEY: FILOOX_CFG.API_KEY || '05902896074695709d7763505bb88b4d',
    BASE: FILOOX_CFG.BASE || 'https://api.themoviedb.org/3',
    W500: FILOOX_CFG.W500 || 'https://image.tmdb.org/t/p/w500',
    W780: FILOOX_CFG.W780 || 'https://image.tmdb.org/t/p/w780',
    ORIG: FILOOX_CFG.ORIG || 'https://image.tmdb.org/t/p/original',
    VERSION: (window.FILOOX && window.FILOOX.VERSION) || '1.4.0',
    PLACEHOLDER: 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"><rect width="300" height="450" fill="#16161c"/><text x="50%" y="50%" fill="#4a4a5c" font-family="sans-serif" font-size="20" text-anchor="middle" dominant-baseline="middle">No Poster</text></svg>'),
    /* One entry per provider family — no mirrors, no dead hosts.
       Verified reachable on 2026-11-30. */
    SERVERS: [
        { name: 'VidLink',      icon: 'fa-play',              movie: id => `https://vidlink.pro/movie/${id}`, tv: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}` },
        { name: 'VidSrc',       icon: 'fa-server',            movie: id => `https://vidsrc.net/embed/movie/${id}`, tv: (id, s, e) => `https://vidsrc.net/embed/tv/${id}/${s}/${e}` },
        { name: '2Embed',       icon: 'fa-film',              movie: id => `https://www.2embed.cc/embed/${id}`, tv: (id, s, e) => `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}` },
        { name: 'SuperEmbed',   icon: 'fa-bolt',              movie: id => `https://multiembed.mov/?video_id=${id}&tmdb=1`, tv: (id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}` },
        { name: 'VidAPI',       icon: 'fa-tower-broadcast',   movie: id => `https://vidapi.xyz/embed/movie/${id}`, tv: (id, s, e) => `https://vidapi.xyz/embed/tv/${id}/${s}/${e}` },
        { name: 'SmashyStream', icon: 'fa-tv',                movie: id => `https://embed.smashystream.com/playere.php?tmdb=${id}`, tv: (id, s, e) => `https://embed.smashystream.com/playere.php?tmdb=${id}&sea=${s}&epi=${e}` }
    ],
    PLATFORMS: [
        { id: '',    name: 'All',       code: 'all',     region: 'IN' },
        { id: '8',   name: 'Netflix',   code: 'netflix', region: 'IN', logo: 'https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg' },
        { id: '119', name: 'Prime',     code: 'prime',   region: 'IN', logo: 'https://upload.wikimedia.org/wikipedia/commons/f/f1/Prime_Video.png' },
        { id: '337', name: 'Disney+',   code: 'disney',  region: 'IN', logo: 'https://upload.wikimedia.org/wikipedia/commons/3/3e/Disney%2B_logo.svg' },
        { id: '350', name: 'Apple TV+', code: 'apple',   region: 'US', logo: 'https://upload.wikimedia.org/wikipedia/commons/2/28/Apple_TV_Plus_Logo.svg', invert: true },
        { id: '531', name: 'Max',       code: 'max',     region: 'US', logo: 'https://upload.wikimedia.org/wikipedia/commons/c/ce/Max_logo.svg' },
        { id: '15',  name: 'Hulu',      code: 'hulu',    region: 'US', logo: 'https://www.svgrepo.com/download/354004/hulu.svg' },
        { id: '232', name: 'ZEE5',      code: 'zee5',    region: 'IN', color: '#9B30FF' },
        { id: '315', name: 'hoichoi',   code: 'hoichoi', region: 'IN', color: '#E91E63' },
        { id: '611', name: 'ULLU',      code: 'ullu',    region: 'IN', color: '#FF6B00' },
        { id: '300', name: 'ALTBalaji', code: 'alt',     region: 'IN', color: '#FF0055' }
    ],
    MOOD_GENRES: {
        action: '28', comedy: '35', romance: '10749', horror: '27',
        scifi: '878', thriller: '53', animation: '16', documentary: '99', family: '10751'
    }
};

/* ------------------------------------------------------------------- STATE */
const State = {
    type: 'movie', page: 1, lang: '', provider: '', region: 'IN',
    query: '', isSearch: false, view: 'grid',
    isWatchlistView: false, isHomeView: true, isBrowseView: false,
    filters: { genres: [], year: null, rating: null },
    activeId: null, activeType: null, activeData: null, activeServer: 0,
    watchlist: JSON.parse(localStorage.getItem('filoox_watchlist') || '[]'),
    history: JSON.parse(localStorage.getItem('filoox_history') || '[]'),
    searches: JSON.parse(localStorage.getItem('filoox_searches') || '[]'),
    continueWatch: JSON.parse(localStorage.getItem('filoox_continue') || '[]'),
    isLoading: false
};

/* ------------------------------------------------------------------- UTILS */
const Utils = {
    esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); },
    attr(s) { return String(s == null ? '' : s).replace(/'/g, "\\'").replace(/"/g, '&quot;'); },
    toast(msg, type = 'success') {
        const icon = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' }[type] || 'fa-info-circle';
        const t = document.getElementById('toast-text'); if (!t) return;
        t.textContent = msg;
        document.getElementById('toast-icon').className = `fas ${icon} toast-icon`;
        document.getElementById('toast-inner').className = `toast-inner ${type}`;
        const w = document.getElementById('toast-wrap');
        w.classList.add('show');
        clearTimeout(Utils._toastTimer);
        Utils._toastTimer = setTimeout(() => w.classList.remove('show'), 2800);
    },
    progress(on) {
        const outer = document.getElementById('progress-bar-outer');
        const bar = document.getElementById('progress-bar-inner');
        if (!outer || !bar) return;
        if (on) { outer.style.opacity = '1'; bar.style.width = '30%'; setTimeout(() => bar.style.width = '72%', 220); }
        else { bar.style.width = '100%'; setTimeout(() => { outer.style.opacity = '0'; setTimeout(() => bar.style.width = '0%', 320); }, 320); }
    },
    copyLink() {
        const url = window.location.href;
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => Utils.toast('Link copied', 'info')).catch(() => Utils.toast('Could not copy the link', 'error'));
        else Utils.toast('Link copied', 'info');
    },
    share(platform) {
        const d = State.activeData;
        const title = d ? (d.title || d.name) : 'FilooX';
        const url = encodeURIComponent(window.location.href);
        const text = encodeURIComponent(`Watch "${title}" on FilooX. `);
        let link;
        if (platform === 'twitter') link = `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
        else if (platform === 'facebook') link = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        else link = `https://api.whatsapp.com/send?text=${text}${url}`;
        window.open(link, '_blank', 'noopener');
    },
    year: d => d ? String(d).split('-')[0] : 'N/A',
    stars(r) {
        const n = Math.round(((r || 0) / 10) * 5);
        return Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'fas' : 'far'} fa-star ${i < n ? 'star-filled' : 'star-empty'}"></i>`).join('');
    },
    runtime(min) { return min ? `${Math.floor(min / 60)}h ${min % 60}m` : 'N/A'; },
    rating(v) { return v ? Number(v).toFixed(1) : 'NR'; }
};

/* --------------------------------------------------------------------- API */
const API = {
    async fetch(url) {
        try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return await r.json(); }
        catch (e) { console.warn('[FilooX] API error:', e.message); return null; }
    },
    discoverUrl() {
        let u = `${CONFIG.BASE}/discover/${State.type}?api_key=${CONFIG.API_KEY}&sort_by=popularity.desc&page=${State.page}`;
        if (State.lang) u += `&with_original_language=${State.lang}`;
        if (State.provider) u += `&with_watch_providers=${State.provider}&watch_region=${State.region}`;
        if (State.filters.genres.length) u += `&with_genres=${State.filters.genres.join(',')}`;
        if (State.filters.year) u += `&${State.type === 'movie' ? 'primary_release_year' : 'first_air_date_year'}=${State.filters.year}`;
        if (State.filters.rating) u += `&vote_average.gte=${State.filters.rating}`;
        return u;
    },
    searchUrl: () => `${CONFIG.BASE}/search/multi?api_key=${CONFIG.API_KEY}&query=${encodeURIComponent(State.query)}&page=${State.page}`
};

/* --------------------------------------------------------------- URL ROUTER */
const Url = {
    _silent: false,
    set(params, replace) {
        if (Url._silent) return;
        const url = new URL(window.location.href);
        ['type', 'q', 'mylist', 'search', 'lang', 'provider', 'watch'].forEach(k => url.searchParams.delete(k));
        Object.keys(params || {}).forEach(k => { if (params[k] !== '' && params[k] != null) url.searchParams.set(k, params[k]); });
        const next = url.pathname + (url.searchParams.toString() ? '?' + url.searchParams.toString() : '');
        try { replace ? history.replaceState(null, '', next) : history.pushState(null, '', next); } catch (e) { /* file:// */ }
    }
};

/* -------------------------------------------------------------------- APP */
const App = {
    async init() {
        OTTTabs.render();
        NavScroll.init();
        Search.init();
        Search.renderRecent();
        Modals.init();
        Rails.init();
        InfiniteScroll.init();
        ContinueWatch.render();
        FilterPanel.initGenres();
        await Hero.init();
        await HomeRows.init();
        Stats.update();
        Nav.applyFromUrl();
    },

    goHome() {
        State.isHomeView = true; State.isBrowseView = false; State.isWatchlistView = false;
        State.query = ''; State.isSearch = false;
        const si = document.getElementById('search-input'); if (si) si.value = '';
        document.getElementById('home-rows').style.display = 'block';
        document.getElementById('browse-view').style.display = 'none';
        document.getElementById('hero-wrap').style.display = 'block';
        const ott = document.getElementById('ott-tabs'); if (ott) ott.closest('.ott-section').style.display = 'block';
        document.getElementById('stats-bar').style.display = 'flex';
        const cont = document.getElementById('continue-section');
        cont.style.display = State.continueWatch.length ? 'block' : 'none';
        document.getElementById('mood-bar').style.display = 'flex';
        State.type = 'movie'; State.provider = ''; State.lang = '';
        document.querySelectorAll('.ott-chip').forEach((c, i) => c.classList.toggle('active', i === 0));
        document.querySelectorAll('.lang-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
        Nav.syncActive('home');
        Url.set({}, false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    showBrowse(heading, icon = 'fa-fire') {
        State.isHomeView = false; State.isBrowseView = true;
        document.getElementById('home-rows').style.display = 'none';
        document.getElementById('browse-view').style.display = 'block';
        document.getElementById('hero-wrap').style.display = 'none';
        document.getElementById('stats-bar').style.display = 'none';
        document.getElementById('continue-section').style.display = 'none';
        document.getElementById('view-heading').innerHTML = `<i class="fas ${icon}"></i> ${Utils.esc(heading)}`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    setType(t) {
        State.type = t; State.isSearch = false; State.isWatchlistView = false;
        State.filters = { genres: [], year: null, rating: null };
        State.lang = ''; State.provider = '';
        document.querySelectorAll('.lang-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
        document.querySelectorAll('.ott-chip').forEach((c, i) => c.classList.toggle('active', i === 0));
        document.getElementById('filter-panel').classList.remove('open');
        document.getElementById('mood-bar').style.display = 'flex';
        document.getElementById('load-more-area').style.display = 'block';
        Nav.syncActive(t === 'movie' ? 'movie' : 'tv');
        this.showBrowse(`Trending ${t === 'movie' ? 'Movies' : 'TV Shows'}`, t === 'movie' ? 'fa-film' : 'fa-tv');
        Hero.init();
        this.loadContent(true);
        Url.set({ type: t }, false);
    },

    setLang(l, el) {
        State.lang = l; State.isSearch = false;
        document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
        if (el) el.classList.add('active');
        this.loadContent(true);
        const p = { type: State.type }; if (l) p.lang = l; Url.set(p, true);
    },

    setView(v) {
        State.view = v;
        document.getElementById('btn-grid-view').classList.toggle('active', v === 'grid');
        document.getElementById('btn-list-view').classList.toggle('active', v === 'list');
        document.getElementById('media-grid').className = `media-grid ${v === 'list' ? 'list-view' : ''}`;
    },

    async loadContent(reset = false) {
        if (State.isLoading) return;
        State.isLoading = true;
        if (reset) { State.page = 1; GridUI.showSkeletons(); }
        Utils.progress(true);
        const url = State.isSearch ? API.searchUrl() : API.discoverUrl();
        const data = await API.fetch(url);
        if (data) {
            const items = State.isSearch ? (data.results || []).filter(i => i.media_type === 'movie' || i.media_type === 'tv') : (data.results || []);
            GridUI.render(items, reset);
            const lma = document.getElementById('load-more-area');
            lma.style.display = (data.page >= data.total_pages || !items.length) ? 'none' : 'block';
        }
        Utils.progress(false);
        State.isLoading = false;
    },

    loadMore() { State.page++; this.loadContent(false); },

    showWatchlist() {
        State.isWatchlistView = true; State.isSearch = false;
        Nav.syncActive('watchlist');
        this.showBrowse('My List', 'fa-heart');
        document.getElementById('mood-bar').style.display = 'none';
        document.getElementById('load-more-area').style.display = 'none';
        const grid = document.getElementById('media-grid');
        if (!State.watchlist.length) {
            grid.innerHTML = `<div class="empty-state"><div class="empty-icon-wrap"><i class="fas fa-heart-crack"></i></div><div class="empty-title">Your List is Empty</div><div class="empty-subtitle">Tap the heart on any movie or show to save it here.</div></div>`;
        } else GridUI.render(State.watchlist, true);
        Url.set({ mylist: 1 }, false);
    }
};

/* ---------------------------------------------------------------- NAV / ROUTER */
const Nav = {
    route(key) {
        if (key === 'home') App.goHome();
        else if (key === 'movie') App.setType('movie');
        else if (key === 'tv') App.setType('tv');
        else if (key === 'watchlist') App.showWatchlist();
        else if (key === 'search') {
            const sw = document.getElementById('main-search-wrap');
            if (sw) sw.classList.add('mobile-open');
            setTimeout(() => { const i = document.getElementById('search-input'); if (i) i.focus(); }, 80);
        }
    },
    syncActive(key) {
        document.querySelectorAll('[data-app-nav]').forEach(el => {
            const on = el.getAttribute('data-app-nav') === key;
            el.classList.toggle('active', on);
            if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
        });
    },
    applyFromUrl() {
        const p = new URLSearchParams(location.search);
        // Deep link straight into the player, e.g. index.html?watch=movie:550
        // (used by the notification centre on the static pages).
        if (p.get('watch')) { this.openWatchParam(p.get('watch')); return; }
        const type = p.get('type'), q = p.get('q'), list = p.get('mylist'),
              search = p.get('search'), lang = p.get('lang'), provider = p.get('provider');
        if (!type && !q && !list && !search) return;
        Url._silent = true;
        if (q) { Search.commit(q, true); }
        else if (list) { App.showWatchlist(); }
        else if (search) { Nav.route('search'); }
        else if (type) {
            App.setType(type);
            if (lang) App.setLang(lang, Nav.langBtn(lang));
            if (provider) {
                const plat = CONFIG.PLATFORMS.find(x => x.id === provider);
                if (plat) {
                    State.provider = provider; State.region = plat.region;
                    document.querySelectorAll('.ott-chip').forEach(c => c.classList.toggle('active', (c.textContent || '').includes(plat.name)));
                    App.showBrowse(plat.name, 'fa-bolt');
                    App.loadContent(true);
                }
            }
        }
        Url._silent = false;
    },
    langBtn(lang) {
        const map = { en: 'English', hi: 'Hindi', bn: 'Bengali', ko: 'Korean' };
        const label = map[lang];
        if (!label) return null;
        return [...document.querySelectorAll('.lang-btn')].find(b => (b.textContent || '').trim() === label) || null;
    },

    /* index.html?watch=movie:550 → open the player for that title. */
    openWatchParam(v) {
        const m = /^(movie|tv):(\d+)$/.exec(String(v || ''));
        if (!m) return;
        const id = parseInt(m[2], 10);
        // Clean the URL so a refresh does not immediately reopen the player.
        try {
            const url = new URL(window.location.href);
            url.searchParams.delete('watch');
            const qs = url.searchParams.toString();
            history.replaceState(null, '', url.pathname + (qs ? '?' + qs : ''));
        } catch (e) { /* file:// */ }
        setTimeout(() => {
            try { Modals.openFull(id, m[1]); }
            catch (e) { console.warn('[FilooX] Could not open the requested title.', e); }
        }, 350);
    }
};

/* ------------------------------------------------------------- NAV SCROLL */
const NavScroll = {
    init() {
        const nav = document.getElementById('navbar');
        if (!nav) return;
        let last = 0;
        window.addEventListener('scroll', () => {
            const y = window.scrollY;
            nav.classList.toggle('scrolled', y > 60);
            if (y > last + 6 && y > 240) nav.classList.add('nav-hidden');
            else if (y < last - 6) nav.classList.remove('nav-hidden');
            last = y;
        }, { passive: true });
    }
};

/* --------------------------------------------------------------- OTT TABS */
const OTTTabs = {
    render() {
        const host = document.getElementById('ott-tabs'); if (!host) return;
        host.innerHTML = CONFIG.PLATFORMS.map((p, i) => {
            const inner = p.logo
                ? `<img src="${p.logo}" alt="${Utils.esc(p.name)}" class="ott-logo${p.invert ? ' invert' : ''}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"/><span class="ott-text" style="display:none;color:${p.color || 'white'}">${Utils.esc(p.name)}</span>`
                : `<span class="ott-text" style="color:${p.color || 'white'}">${Utils.esc(p.name)}</span>`;
            return `<button type="button" class="ott-chip${i === 0 ? ' active' : ''}" onclick="OTTTabs.select('${p.id}','${p.region}',this)" aria-label="${Utils.esc(p.name)}">${inner}</button>`;
        }).join('');
    },
    select(id, region, el) {
        State.provider = id; State.region = region; State.isSearch = false; State.isWatchlistView = false;
        document.querySelectorAll('.ott-chip').forEach(c => c.classList.remove('active'));
        el.classList.add('active');
        const name = el.querySelector('.ott-text')?.textContent || el.querySelector('.ott-logo')?.alt || 'Trending';
        App.showBrowse(id ? name : 'Trending Now', 'fa-bolt');
        Nav.syncActive(State.type === 'movie' ? 'movie' : 'tv');
        App.loadContent(true);
        Url.set(id ? { provider: id } : { type: State.type }, true);
    }
};

/* -------------------------------------------------------------------- HERO */
const Hero = {
    _timer: null, _idx: 0,
    async init() {
        const track = document.getElementById('hero-track'); if (!track) return;
        const data = await API.fetch(`${CONFIG.BASE}/trending/${State.type}/day?api_key=${CONFIG.API_KEY}`);
        if (!data || !data.results) return;
        const slides = data.results.filter(i => i.backdrop_path).slice(0, 6);
        const dots = document.getElementById('hero-dots');
        track.innerHTML = ''; if (dots) dots.innerHTML = '';
        slides.forEach((item, i) => {
            const type = item.media_type || State.type;
            const title = item.title || item.name;
            const yr = Utils.year(item.release_date || item.first_air_date);
            const isInWL = State.watchlist.some(w => w.id === item.id);
            const s = document.createElement('div');
            s.className = 'hero-slide';
            s.innerHTML = `
                <div class="hero-content">
                    <div class="hero-badges">
                        <span class="badge-rank">Trending · #${i + 1}</span>
                        <span class="badge-type">${type === 'movie' ? 'Film' : 'Series'} · ${yr}</span>
                    </div>
                    <h2 class="hero-title">${Utils.esc(title)}</h2>
                    <div class="hero-meta-row">
                        <div class="hero-rating"><div class="hero-stars">${Utils.stars(item.vote_average)}</div> ${Utils.rating(item.vote_average)}</div>
                        <span class="hero-dot-divider"></span>
                        <span>${item.vote_count ? Number(item.vote_count).toLocaleString('en-US') + ' votes' : 'Popular right now'}</span>
                    </div>
                    <p class="hero-desc">${Utils.esc(item.overview || 'No synopsis for this title yet.')}</p>
                    <div class="hero-actions">
                        <button type="button" class="btn-hero-play" onclick="Modals.openFull(${item.id},'${type}')"><i class="fas fa-play"></i> Play now</button>
                        <button type="button" class="btn-hero-info" onclick="Modals.openQuick(${item.id},'${type}')"><i class="fas fa-circle-info"></i> Details</button>
                        <button type="button" class="btn-hero-watchlist${isInWL ? ' in-list' : ''}" id="hero-wl-${item.id}" aria-label="${isInWL ? 'Remove from My List' : 'Add to My List'}" aria-pressed="${isInWL}"
                            onclick="event.stopPropagation();Watchlist.toggleById(${item.id},'${type}','${Utils.attr(title)}','${item.poster_path || ''}',${(item.vote_average || 0).toFixed(1)},'${yr}')">
                            <i class="fas ${isInWL ? 'fa-check' : 'fa-plus'}"></i>
                        </button>
                    </div>
                </div>
                <div class="hero-media"><img src="${CONFIG.ORIG + item.backdrop_path}" alt="" ${i === 0 ? '' : 'loading="lazy"'} decoding="async"></div>`;
            track.appendChild(s);
            if (dots) {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = `hero-dot${i === 0 ? ' active' : ''}`;
                dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
                dot.onclick = () => { Hero._idx = i; Hero.update(); };
                dots.appendChild(dot);
            }
        });
        const cbg = document.getElementById('collection-bg');
        if (slides[2] && cbg) cbg.style.backgroundImage = `url(${CONFIG.ORIG + slides[2].backdrop_path})`;
        Hero._idx = 0;
        clearInterval(Hero._timer);
        if (slides.length > 1) Hero._timer = setInterval(() => { Hero._idx = (Hero._idx + 1) % slides.length; Hero.update(); }, 7000);
    },
    update() {
        const track = document.getElementById('hero-track'); if (!track) return;
        track.style.transform = `translateX(-${Hero._idx * 100}%)`;
        document.querySelectorAll('.hero-dot').forEach((d, i) => d.classList.toggle('active', i === Hero._idx));
    }
};

/* ------------------------------------------------------------------ SEARCH */
const Search = {
    init() {
        const input = document.getElementById('search-input');
        const drop = document.getElementById('search-dropdown');
        if (!input || !drop) return;

        let debounce;
        input.addEventListener('input', e => {
            clearTimeout(debounce);
            const q = e.target.value.trim();
            if (!q) { drop.classList.remove('active'); return; }
            if (q.length < 2) return;
            debounce = setTimeout(async () => {
                const data = await API.fetch(`${CONFIG.BASE}/search/multi?api_key=${CONFIG.API_KEY}&query=${encodeURIComponent(q)}`);
                // Ignore a response that arrived after the field changed again.
                if (!data || !data.results) return;
                if (document.getElementById('search-input').value.trim() !== q) return;
                const items = data.results.filter(i => i.poster_path).slice(0, 6);
                document.getElementById('sdrop-results').innerHTML = items.length
                    ? items.map(i => {
                        const t = i.title || i.name || '';
                        return `<div class="sdrop-item" role="option" onclick="Search.commit('${Utils.attr(t)}')">
                            <img class="sdrop-img" src="${CONFIG.W500 + i.poster_path}" alt="" loading="lazy"/>
                            <div class="sdrop-info">
                                <div class="sdrop-title">${Utils.esc(t)}</div>
                                <div class="sdrop-meta">
                                    <span class="sdrop-type">${Utils.esc(i.media_type || 'movie')}</span>
                                    <span><i class="fas fa-star" style="color:var(--amber);font-size:11px"></i> ${Utils.rating(i.vote_average)}</span>
                                </div>
                            </div>
                        </div>`;
                    }).join('')
                    : '';
                Search.syncSections();
                Search.position();
                drop.classList.add('active');
            }, 280);
        });

        input.addEventListener('focus', () => {
            Search.renderRecent();
            Search.syncSections();
            Search.position();
            if (document.getElementById('sdrop-results').children.length || document.getElementById('sdrop-recent').children.length) {
                drop.classList.add('active');
            }
        });

        document.addEventListener('click', e => { if (!e.target.closest('.search-wrap')) drop.classList.remove('active'); });
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') { e.preventDefault(); Search.execute(); }
            if (e.key === 'Escape') { e.preventDefault(); drop.classList.remove('active'); input.blur(); }
        });
        const go = document.getElementById('search-go');
        if (go) { go.addEventListener('click', () => Search.execute()); go.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); Search.execute(); } }); }

        // The bar widens on focus; re-measure once that transition settles.
        const bar = document.querySelector('.search-bar');
        if (bar) bar.addEventListener('transitionend', () => { if (drop.classList.contains('active')) Search.position(); });
        window.addEventListener('resize', Search.reposition, { passive: true });
        window.addEventListener('scroll', Search.reposition, { passive: true });
        if (window.visualViewport) window.visualViewport.addEventListener('resize', Search.reposition, { passive: true });

        Search.initVoice();
    },

    /* Every open/close must leave the panel fully inside the viewport and
       below (or above) the input, never on top of it. */
    position() {
        const wrap = document.getElementById('main-search-wrap');
        const drop = document.getElementById('search-dropdown');
        if (!wrap || !drop) return;
        const bar = wrap.querySelector('.search-bar');
        if (!bar) return;

        const br = bar.getBoundingClientRect();
        if (!br.width || !br.height) return; // hidden (mobile panel closed)

        const wr = wrap.getBoundingClientRect();
        // visualViewport follows the on-screen keyboard and pinch-zoom; the
        // layout viewport does not. Fall back to it where unsupported.
        const vv = window.visualViewport;
        const vw = vv ? Math.round(vv.width) : document.documentElement.clientWidth;
        const vh = vv ? Math.round(vv.height) : window.innerHeight;
        const gap = 8;
        const edge = 12;

        const width = Math.min(420, Math.max(240, vw - edge * 2));
        let left = Math.round(br.right - wr.left - width);
        left = Math.max(Math.round(edge - wr.left), Math.min(left, Math.round(vw - edge - width - wr.left)));

        drop.style.width = width + 'px';
        drop.style.left = left + 'px';
        drop.style.right = 'auto';

        const spaceBelow = vh - br.bottom - gap - edge;
        const spaceAbove = br.top - gap - edge;
        const wanted = Math.min(460, Math.round(vh * 0.62));

        if (spaceBelow < 200 && spaceAbove > spaceBelow) {
            drop.style.top = 'auto';
            drop.style.bottom = Math.round(wr.height - (br.top - wr.top)) + gap + 'px';
            drop.style.maxHeight = Math.max(120, Math.min(wanted, spaceAbove)) + 'px';
        } else {
            drop.style.bottom = 'auto';
            drop.style.top = Math.round(br.bottom - wr.top) + gap + 'px';
            drop.style.maxHeight = Math.max(120, Math.min(wanted, spaceBelow)) + 'px';
        }
    },

    reposition() {
        const drop = document.getElementById('search-dropdown');
        if (drop && drop.classList.contains('active')) Search.position();
    },

    /* Hide section headings that have nothing under them; hide an empty panel. */
    syncSections() {
        const results = document.getElementById('sdrop-results');
        const recent = document.getElementById('sdrop-recent');
        const rw = document.getElementById('sdrop-results-wrap');
        const pw = document.getElementById('sdrop-recent-wrap');
        const hasResults = !!(results && results.children.length);
        const hasRecent = !!(recent && recent.children.length);
        if (rw) rw.hidden = !hasResults;
        if (pw) pw.hidden = !hasRecent;
        const drop = document.getElementById('search-dropdown');
        if (drop) drop.classList.toggle('is-empty', !hasResults && !hasRecent);
        return hasResults || hasRecent;
    },

    execute() { const q = document.getElementById('search-input').value.trim(); if (q) Search.commit(q); },
    commit(q, fromUrl = false) {
        State.isSearch = true; State.isWatchlistView = false; State.query = q;
        const si = document.getElementById('search-input'); if (si) si.value = q;
        const drop = document.getElementById('search-dropdown'); if (drop) drop.classList.remove('active');
        const sw = document.getElementById('main-search-wrap'); if (sw) sw.classList.remove('mobile-open');
        State.searches = [q, ...State.searches.filter(s => s !== q)].slice(0, 8);
        localStorage.setItem('filoox_searches', JSON.stringify(State.searches));
        Search.renderRecent();
        Nav.syncActive('search');
        document.getElementById('mood-bar').style.display = 'flex';
        document.getElementById('load-more-area').style.display = 'block';
        App.showBrowse(`Results for "${q}"`, 'fa-search');
        App.loadContent(true);
        if (!fromUrl) Url.set({ q: q }, false);
    },
    renderRecent() {
        const host = document.getElementById('sdrop-recent'); if (!host) return;
        host.innerHTML = State.searches.map(q => `<span class="sdrop-pill" onclick="Search.commit('${Utils.attr(q)}')"><i class="fas fa-history"></i> ${Utils.esc(q)}</span>`).join('');
        Search.syncSections();
    },
    initVoice() {
        const btn = document.getElementById('voice-btn');
        const input = document.getElementById('search-input');
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { if (btn) btn.style.display = 'none'; return; }
        const r = new SR(); r.continuous = false;
        if (btn) {
            btn.addEventListener('click', () => { try { r.start(); } catch (e) { } btn.classList.add('recording'); input.placeholder = 'Listening...'; });
            r.onresult = e => { const t = e.results[0][0].transcript; input.value = t; Search.commit(t); };
            r.onend = () => { btn.classList.remove('recording'); input.placeholder = 'Search movies, shows...'; };
            r.onerror = () => { btn.classList.remove('recording'); input.placeholder = 'Search movies, shows...'; Utils.toast('Voice search unavailable', 'error'); };
        }
    }
};

/* ------------------------------------------------------------ FILTER PANEL */
const FilterPanel = {
    async initGenres() {
        const [m, t] = await Promise.all([
            API.fetch(`${CONFIG.BASE}/genre/movie/list?api_key=${CONFIG.API_KEY}`),
            API.fetch(`${CONFIG.BASE}/genre/tv/list?api_key=${CONFIG.API_KEY}`)
        ]);
        const host = document.getElementById('genre-cloud'); if (!host) return;
        if (m && t) {
            const all = [...m.genres, ...t.genres];
            const uniq = Array.from(new Set(all.map(a => a.id))).map(id => all.find(a => a.id === id));
            host.innerHTML = uniq.map(g => `<button type="button" class="genre-tag" data-id="${g.id}" onclick="this.classList.toggle('active')">${Utils.esc(g.name)}</button>`).join('');
        }
    },
    toggle() {
        const p = document.getElementById('filter-panel');
        const btn = document.getElementById('filter-toggle-btn');
        p.classList.toggle('open');
        btn.classList.toggle('active', p.classList.contains('open'));
    },
    apply() {
        State.filters.genres = [...document.querySelectorAll('.genre-tag.active')].map(c => c.dataset.id);
        State.filters.year = document.getElementById('filter-year').value;
        State.filters.rating = document.getElementById('filter-rating').value;
        State.isSearch = false;
        document.getElementById('filter-panel').classList.remove('open');
        document.getElementById('filter-toggle-btn').classList.remove('active');
        App.showBrowse('Filtered Results', 'fa-sliders-h');
        App.loadContent(true);
        Url.set({ type: State.type }, true);
    },
    reset() {
        document.querySelectorAll('.genre-tag').forEach(c => c.classList.remove('active'));
        document.getElementById('filter-year').value = 2024; document.getElementById('yr-val').textContent = '2024';
        document.getElementById('filter-rating').value = 5; document.getElementById('rt-val').textContent = '5.0';
        State.filters = { genres: [], year: null, rating: null };
        Utils.toast('Filters reset', 'info');
    }
};

/* ---------------------------------------------------------- MOOD / VIBE */
const Mood = {
    set(el, mood) {
        document.querySelectorAll('.mood-chip').forEach(c => c.classList.remove('active'));
        el.classList.add('active');
        State.filters.genres = (mood && CONFIG.MOOD_GENRES[mood]) ? [CONFIG.MOOD_GENRES[mood]] : [];
        State.isSearch = false;
        App.showBrowse(el.textContent.trim() + ' Titles', 'fa-masks-theater');
        App.loadContent(true);
        Url.set({ type: State.type }, true);
    }
};

/* ------------------------------------------------------------------- GRID */
const GridUI = {
    showSkeletons() {
        document.getElementById('media-grid').innerHTML = Array(16).fill('<div class="card-skel"></div>').join('');
    },
    render(items, reset) {
        const grid = document.getElementById('media-grid');
        if (reset) grid.innerHTML = '';
        if (!items.length && reset) {
            grid.innerHTML = `<div class="empty-state"><div class="empty-icon-wrap"><i class="fas fa-ghost"></i></div><div class="empty-title">No Results Found</div><div class="empty-subtitle">Try different filters or another search term.</div></div>`;
            return;
        }
        const frag = document.createDocumentFragment();
        items.forEach((item, idx) => {
            if (!item.poster_path) return;
            const type = item.media_type || State.type;
            const title = item.title || item.name || 'Untitled';
            const year = Utils.year(item.release_date || item.first_air_date);
            const rating = Utils.rating(item.vote_average);
            const isWL = State.watchlist.some(w => w.id === item.id);
            const safe = Utils.attr(title);
            const args = `${item.id},'${type}','${safe}','${item.poster_path}',${(item.vote_average || 0).toFixed(1)},'${year}'`;
            const isNew = item.release_date && (Date.now() - new Date(item.release_date)) < 30 * 24 * 60 * 60 * 1000;
            const card = document.createElement('div');
            card.className = 'media-card';
            card.innerHTML = `
                <div class="card-img-wrap">
                    <img class="card-img" src="${CONFIG.W500 + item.poster_path}" loading="lazy" alt="${Utils.esc(title)} poster"/>
                    ${idx < 3 ? `<span class="card-rank">#${idx + 1}</span>` : ''}
                    ${isNew ? `<span class="card-new-badge">NEW</span>` : ''}
                    <div class="card-overlay">
                        <div class="card-top-row">
                            <button type="button" class="card-wl-btn ${isWL ? 'in-list' : ''}" id="cwl-${item.id}" aria-label="Add to My List" onclick="event.stopPropagation();Watchlist.toggleById(${args})">
                                <i class="fas ${isWL ? 'fa-check' : 'fa-heart'}"></i>
                            </button>
                            <span class="card-star"><i class="fas fa-star"></i> ${rating}</span>
                        </div>
                        <div class="card-center"><div class="card-play-btn"><i class="fas fa-play"></i></div></div>
                        <div class="card-bottom card-bottom-info">
                            <div class="card-title">${Utils.esc(title)}</div>
                            <div class="card-meta">${year} · ${type.toUpperCase()}</div>
                        </div>
                    </div>
                </div>
                <div class="card-list-info">
                    <div class="card-list-title">${Utils.esc(title)}</div>
                    <div class="card-list-meta"><span>${year}</span><span style="text-transform:uppercase">${type}</span><span><i class="fas fa-star" style="color:#FFC531"></i> ${rating}</span></div>
                    <div class="card-list-desc">${Utils.esc(item.overview || 'No description available.')}</div>
                    <div class="card-list-actions">
                        <button type="button" class="card-list-btn play" onclick="event.stopPropagation();Modals.openFull(${item.id},'${type}')"><i class="fas fa-play"></i> Watch</button>
                        <button type="button" class="card-list-btn info" onclick="event.stopPropagation();Modals.openQuick(${item.id},'${type}')"><i class="fas fa-info-circle"></i> Details</button>
                    </div>
                </div>`;
            card.onclick = () => Modals.openQuick(item.id, type);
            frag.appendChild(card);
        });
        grid.appendChild(frag);
    }
};

/* --------------------------------------------------------------- WATCHLIST */
const Watchlist = {
    toggleById(id, type, title, poster, rating, year) {
        const idx = State.watchlist.findIndex(w => w.id === id);
        const cardBtn = document.getElementById(`cwl-${id}`);
        const fvBtn = document.getElementById('fv-wl-btn');
        const qvBtn = document.getElementById('qv-wl-btn');
        const heroBtn = document.getElementById(`hero-wl-${id}`);
        if (idx > -1) {
            State.watchlist.splice(idx, 1); Utils.toast('Removed from My List', 'info');
            if (cardBtn) { cardBtn.classList.remove('in-list'); cardBtn.innerHTML = '<i class="fas fa-heart"></i>'; }
            if (fvBtn && State.activeId === id) { fvBtn.classList.remove('in-list'); fvBtn.innerHTML = '<i class="fas fa-plus"></i>'; }
            if (qvBtn && State.activeId === id) { qvBtn.classList.remove('in-list'); qvBtn.innerHTML = '<i class="fas fa-plus"></i>'; }
            if (heroBtn) { heroBtn.classList.remove('in-list'); heroBtn.innerHTML = '<i class="fas fa-plus"></i>'; }
        } else {
            State.watchlist.unshift({ id, type, title, poster_path: poster, vote_average: parseFloat(rating) || 0, year });
            Utils.toast('Added to My List', 'success');
            if (cardBtn) { cardBtn.classList.add('in-list'); cardBtn.innerHTML = '<i class="fas fa-check"></i>'; }
            if (fvBtn && State.activeId === id) { fvBtn.classList.add('in-list'); fvBtn.innerHTML = '<i class="fas fa-check"></i>'; }
            if (qvBtn && State.activeId === id) { qvBtn.classList.add('in-list'); qvBtn.innerHTML = '<i class="fas fa-check"></i>'; }
            if (heroBtn) { heroBtn.classList.add('in-list'); heroBtn.innerHTML = '<i class="fas fa-check"></i>'; }
        }
        localStorage.setItem('filoox_watchlist', JSON.stringify(State.watchlist));
        if (State.isWatchlistView) App.showWatchlist();
    },
    toggleCurrent() {
        const d = State.activeData; if (!d) return;
        Watchlist.toggleById(d.id, State.activeType, d.title || d.name, d.poster_path, d.vote_average, Utils.year(d.release_date || d.first_air_date));
    }
};

/* ------------------------------------------------------- CONTINUE WATCHING */
const ContinueWatch = {
    add(id, type, title, poster, progress = 10) {
        State.continueWatch = State.continueWatch.filter(c => c.id !== id);
        State.continueWatch.unshift({ id, type, title, poster, progress });
        State.continueWatch = State.continueWatch.slice(0, 12);
        localStorage.setItem('filoox_continue', JSON.stringify(State.continueWatch));
    },
    remove(id) {
        State.continueWatch = State.continueWatch.filter(c => c.id !== id);
        localStorage.setItem('filoox_continue', JSON.stringify(State.continueWatch));
        ContinueWatch.render();
        if (!State.continueWatch.length) document.getElementById('continue-section').style.display = 'none';
    },
    clearAll() {
        State.continueWatch = []; localStorage.removeItem('filoox_continue');
        document.getElementById('continue-section').style.display = 'none';
        Utils.toast('Continue watching cleared', 'info');
    },
    render() {
        const sec = document.getElementById('continue-section');
        if (!State.continueWatch.length) { if (sec) sec.style.display = 'none'; return; }
        const row = document.getElementById('continue-row');
        row.innerHTML = State.continueWatch.map(c => `
            <div class="continue-card" onclick="Modals.openFull(${c.id},'${c.type}')">
                <div class="continue-img-wrap">
                    <img class="continue-img" src="${c.poster ? CONFIG.W500 + c.poster : CONFIG.PLACEHOLDER}" alt="${Utils.esc(c.title)}" loading="lazy"/>
                    <div class="continue-overlay"><div class="continue-play"><i class="fas fa-play" style="margin-left:2px"></i></div></div>
                    <button type="button" class="continue-remove" aria-label="Remove" onclick="event.stopPropagation();ContinueWatch.remove(${c.id})"><i class="fas fa-times"></i></button>
                </div>
                <div class="continue-progress"><div class="continue-progress-bar" style="width:${c.progress}%"></div></div>
                <div class="continue-info">
                    <div class="continue-title">${Utils.esc(c.title)}</div>
                    <div class="continue-sub">${c.type === 'tv' ? 'Continue watching' : 'Continue'} · ${c.progress}% watched</div>
                </div>
            </div>`).join('');
        if (sec) sec.style.display = 'block';
    }
};

/* -------------------------------------------------------------- HOME ROWS */
const HomeRows = {
    async init() {
        const ids = ['row-new', 'row-top', 'row-bengali', 'row-hindi', 'row-korean', 'row-action', 'row-web'];
        ids.forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = Array(10).fill('<div class="row-skel"></div>').join(''); });
        await Promise.all([
            HomeRows.load('row-new', `${CONFIG.BASE}/movie/now_playing?api_key=${CONFIG.API_KEY}`, 'movie'),
            HomeRows.load('row-top', `${CONFIG.BASE}/movie/top_rated?api_key=${CONFIG.API_KEY}`, 'movie'),
            HomeRows.load('row-bengali', `${CONFIG.BASE}/discover/movie?api_key=${CONFIG.API_KEY}&with_original_language=bn&sort_by=popularity.desc`, 'movie'),
            HomeRows.load('row-hindi', `${CONFIG.BASE}/discover/movie?api_key=${CONFIG.API_KEY}&with_original_language=hi&sort_by=popularity.desc`, 'movie'),
            HomeRows.load('row-korean', `${CONFIG.BASE}/discover/tv?api_key=${CONFIG.API_KEY}&with_original_language=ko&sort_by=popularity.desc`, 'tv'),
            HomeRows.load('row-action', `${CONFIG.BASE}/discover/movie?api_key=${CONFIG.API_KEY}&with_genres=28,53&sort_by=popularity.desc`, 'movie'),
            HomeRows.load('row-web', `${CONFIG.BASE}/tv/popular?api_key=${CONFIG.API_KEY}`, 'tv')
        ]);
    },
    async load(rowId, url, type) {
        const el = document.getElementById(rowId); if (!el) return;
        const data = await API.fetch(url);
        if (data && data.results) {
            el.innerHTML = data.results.filter(i => i.poster_path).slice(0, 20).map((item, idx) => {
                const title = item.title || item.name || 'Untitled';
                const year = Utils.year(item.release_date || item.first_air_date);
                return `<div class="row-card" onclick="Modals.openQuick(${item.id},'${type}')">
                    <div class="row-card-img-wrap">
                        <img src="${CONFIG.W500 + item.poster_path}" loading="lazy" alt="${Utils.esc(title)} poster"/>
                        ${idx < 3 ? `<span class="rank-badge">#${idx + 1}</span>` : ''}
                        <div class="row-card-overlay">
                            <div class="row-card-play"><i class="fas fa-play" style="margin-left:2px"></i></div>
                            <div class="row-card-title">${Utils.esc(title)}</div>
                            <div class="row-card-meta">${year} · <i class="fas fa-star" style="color:var(--amber)"></i> ${Utils.rating(item.vote_average)}</div>
                        </div>
                    </div>
                </div>`;
            }).join('');
        }
    },
    seeAll(key, label) {
        const map = {
            new_releases: () => { State.type = 'movie'; State.isSearch = false; State.filters = { genres: [], year: null, rating: null }; State.lang = ''; State.provider = ''; },
            top_rated: () => { State.type = 'movie'; State.isSearch = false; State.filters = { genres: [], year: null, rating: null }; State.lang = ''; State.provider = ''; },
            bengali: () => { State.type = 'movie'; State.lang = 'bn'; State.isSearch = false; State.provider = ''; State.filters = { genres: [], year: null, rating: null }; },
            hindi: () => { State.type = 'movie'; State.lang = 'hi'; State.isSearch = false; State.provider = ''; State.filters = { genres: [], year: null, rating: null }; },
            korean: () => { State.type = 'tv'; State.lang = 'ko'; State.isSearch = false; State.provider = ''; State.filters = { genres: [], year: null, rating: null }; },
            action: () => { State.type = 'movie'; State.filters = { genres: ['28', '53'], year: null, rating: null }; State.isSearch = false; State.provider = ''; State.lang = ''; },
            webseries: () => { State.type = 'tv'; State.lang = ''; State.isSearch = false; State.provider = ''; State.filters = { genres: [], year: null, rating: null }; }
        };
        if (map[key]) map[key]();
        document.querySelectorAll('.mood-chip').forEach(c => c.classList.remove('active'));
        const allChip = document.querySelector('[data-mood=""]'); if (allChip) allChip.classList.add('active');
        document.getElementById('mood-bar').style.display = 'flex';
        document.getElementById('load-more-area').style.display = 'block';
        Nav.syncActive(State.type === 'movie' ? 'movie' : 'tv');
        App.showBrowse(label, 'fa-th-large');
        App.loadContent(true);
        const p = { type: State.type }; if (State.lang) p.lang = State.lang; Url.set(p, false);
    }
};

/* ----------------------------------------------------------------- MODALS */
const Modals = {
    _token: 0,

    /* Scroll locking that does not make the page jump when the scrollbar goes. */
    _lockScroll() {
        const sbw = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (sbw > 0) {
            document.body.style.paddingRight = sbw + 'px';
            const nav = document.getElementById('navbar');
            if (nav) nav.style.paddingRight = `calc(var(--page-pad) + ${sbw}px)`;
        }
    },
    _unlockScroll() {
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        const nav = document.getElementById('navbar');
        if (nav) nav.style.paddingRight = '';
    },

    init() {
        const veil = document.getElementById('modal-veil');
        if (veil) veil.addEventListener('click', e => { if (e.target === veil) Modals.closeAll(); });
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape') return;
            const v = document.getElementById('modal-veil');
            if (v && v.classList.contains('open')) { e.preventDefault(); Modals.closeAll(); }
        });
    },

    closeAll() {
        clearTimeout(Player._timer);
        Modals._token++;
        const veil = document.getElementById('modal-veil');
        const qv = document.getElementById('qv-box');
        const fv = document.getElementById('fv-box');
        const frame = document.getElementById('main-player');
        if (veil) veil.classList.remove('open', 'fv-open');
        if (qv) qv.style.display = 'none';
        if (fv) { fv.style.display = 'none'; fv.scrollTop = 0; }
        if (frame) frame.src = 'about:blank';
        State.activeUrl = '';
        Modals._unlockScroll();
    },
    async openQuick(id, type) {
        Utils.progress(true);
        const data = await API.fetch(`${CONFIG.BASE}/${type}/${id}?api_key=${CONFIG.API_KEY}`);
        if (data) {
            document.getElementById('qv-img').src = data.poster_path ? CONFIG.W500 + data.poster_path : CONFIG.PLACEHOLDER;
            document.getElementById('qv-title').textContent = data.title || data.name;
            document.getElementById('qv-year').textContent = Utils.year(data.release_date || data.first_air_date);
            document.getElementById('qv-rating').textContent = Utils.rating(data.vote_average);
            document.getElementById('qv-desc').textContent = data.overview || 'No description available.';
            document.getElementById('qv-genres').innerHTML = (data.genres || []).map(g => `<span class="qv-genre-tag">${Utils.esc(g.name)}</span>`).join('');
            const isWL = State.watchlist.some(w => w.id === id);
            const wlBtn = document.getElementById('qv-wl-btn');
            wlBtn.className = `btn-qv-wl${isWL ? ' in-list' : ''}`;
            wlBtn.innerHTML = `<i class="fas ${isWL ? 'fa-check' : 'fa-plus'}"></i>`;
            wlBtn.onclick = () => Watchlist.toggleById(id, type, data.title || data.name, data.poster_path, data.vote_average, Utils.year(data.release_date || data.first_air_date));
            document.getElementById('qv-play-btn').onclick = () => Modals.openFull(id, type);
            document.getElementById('qv-trailer-btn').onclick = () => Player.playTrailer(id, type);
            State.activeId = id; State.activeType = type; State.activeData = data;
            document.getElementById('fv-box').style.display = 'none';
            document.getElementById('qv-box').style.display = 'flex';
            const veil = document.getElementById('modal-veil');
            veil.classList.remove('fv-open');
            veil.classList.add('open');
            Modals._lockScroll();
        } else Utils.toast('Could not load details', 'error');
        Utils.progress(false);
    },
    async openFull(id, type) {
        Utils.progress(true);
        const token = ++Modals._token;
        State.activeId = id; State.activeType = type; State.activeServer = 0;
        const data = await API.fetch(`${CONFIG.BASE}/${type}/${id}?api_key=${CONFIG.API_KEY}&append_to_response=credits,similar`);
        if (token !== Modals._token) return; // a newer request superseded this one
        if (data) {
            State.activeData = data;
            document.getElementById('fv-poster').src = data.poster_path ? CONFIG.W500 + data.poster_path : CONFIG.PLACEHOLDER;
            document.getElementById('fv-title').textContent = data.title || data.name;
            document.getElementById('fv-year').textContent = Utils.year(data.release_date || data.first_air_date);
            document.getElementById('fv-runtime').textContent = type === 'movie'
                ? Utils.runtime(data.runtime)
                : `${data.number_of_seasons || 1} Season${data.number_of_seasons !== 1 ? 's' : ''}`;
            document.getElementById('fv-rating').textContent = Utils.rating(data.vote_average);
            document.getElementById('fv-desc').textContent = data.overview || 'No description available.';
            document.getElementById('fv-ambient').style.backgroundImage = data.backdrop_path ? `url(${CONFIG.ORIG + data.backdrop_path})` : 'none';

            document.getElementById('fv-cast').innerHTML = (data.credits?.cast || []).slice(0, 14).map(c => `
                <div class="person-card">
                    <img class="person-avatar" src="${c.profile_path ? CONFIG.W500 + c.profile_path : CONFIG.PLACEHOLDER}" alt="${Utils.esc(c.name)}" loading="lazy"/>
                    <div class="person-name">${Utils.esc(c.name)}</div>
                    <div class="person-role">${Utils.esc(c.character || 'Actor')}</div>
                </div>`).join('') || '<p style="color:var(--text-tertiary)">Cast information unavailable.</p>';

            document.getElementById('fv-related').innerHTML = (data.similar?.results || []).filter(r => r.poster_path).slice(0, 14).map(r => `
                <div class="related-card" onclick="Modals.openFull(${r.id},'${type}')">
                    <img src="${CONFIG.W500 + r.poster_path}" alt="${Utils.esc(r.title || r.name)}" loading="lazy"/>
                    <div class="related-title">${Utils.esc(r.title || r.name)}</div>
                </div>`).join('') || '<p style="color:var(--text-tertiary)">No similar titles found.</p>';

            const isWL = State.watchlist.some(w => w.id === id);
            const wlBtn = document.getElementById('fv-wl-btn');
            wlBtn.className = `social-btn wl${isWL ? ' in-list' : ''}`;
            wlBtn.innerHTML = `<i class="fas ${isWL ? 'fa-check' : 'fa-plus'}"></i>`;
            wlBtn.onclick = Watchlist.toggleCurrent;

            FVTabs.show('overview', document.querySelector('[data-tab="overview"]'));
            ContinueWatch.add(id, type, data.title || data.name, data.poster_path, Math.floor(Math.random() * 55) + 15);
            ContinueWatch.render();

            // Every title starts at season 1, episode 1, top of the page.
            const epS = document.getElementById('ep-season');
            const epE = document.getElementById('ep-episode');
            if (epS) epS.value = '1';
            if (epE) epE.value = '1';

            document.getElementById('qv-box').style.display = 'none';
            const fvBox = document.getElementById('fv-box');
            fvBox.style.display = 'block';
            fvBox.scrollTop = 0;
            const title = data.title || data.name || '';
            const year = Utils.year(data.release_date || data.first_air_date);
            const tbTitle = document.getElementById('fv-topbar-title');
            if (tbTitle) tbTitle.textContent = year ? `${title} · ${year}` : title;
            const veil = document.getElementById('modal-veil');
            veil.classList.add('open', 'fv-open');
            Modals._lockScroll();

            Player.initControls();
            Player.loadVideo();
        } else Utils.toast('Could not load this title', 'error');
        Utils.progress(false);
    }
};

/* ------------------------------------------------------------- FULL TABS */
const FVTabs = {
    show(tab, el) {
        document.querySelectorAll('.fv-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.fv-tab-pane').forEach(p => p.classList.remove('active'));
        if (el) el.classList.add('active');
        const pane = document.getElementById(`tab-${tab}`);
        if (pane) pane.classList.add('active');

        const box = document.getElementById('fv-box');
        if (!box || !pane) return;

        // A new pane always starts at its first card.
        pane.querySelectorAll('.hz-people, .hz-related, .hz-row').forEach(r => { r.scrollLeft = 0; });

        // If the pane cannot be seen from where the tabs are, bring it into view.
        const tabs = el && el.closest ? el.closest('.fv-tabs') : null;
        if (!tabs) return;
        const bb = box.getBoundingClientRect();
        const pb = pane.getBoundingClientRect();
        const bar = document.querySelector('.fv-topbar');
        const pad = (bar ? bar.offsetHeight : 0) + 12;
        if (pb.bottom > bb.bottom - 16 || pb.top < bb.top + pad) {
            const target = box.scrollTop + (tabs.getBoundingClientRect().top - bb.top) - pad;
            box.scrollTop = Math.max(0, target);
        }
    }
};

/* ------------------------------------------------------------------ RAILS */
/* Horizontal rows must scroll with a mouse wheel, a drag, or arrow keys —
   not only with a trackpad swipe. */
const Rails = {
    selector: '.hz-row, .hz-people, .hz-related, .ott-scroll, .mood-bar, .continue-row',

    init() {
        Rails.wireAll();
        if (typeof MutationObserver === 'undefined') return;
        let queued = false;
        const obs = new MutationObserver(() => {
            if (queued) return;
            queued = true;
            setTimeout(() => { queued = false; Rails.wireAll(); }, 150);
        });
        obs.observe(document.body, { childList: true, subtree: true });
    },

    wireAll() {
        document.querySelectorAll(Rails.selector).forEach(el => Rails.wire(el));
    },

    wire(el) {
        if (el.dataset.railWired) return;
        el.dataset.railWired = '1';
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');

        el.addEventListener('wheel', e => {
            if (el.scrollWidth <= el.clientWidth + 2) return;
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // real horizontal gesture
            e.preventDefault();
            el.scrollLeft += e.deltaY;
        }, { passive: false });

        let down = false, startX = 0, startLeft = 0, moved = false;

        el.addEventListener('pointerdown', e => {
            if (e.pointerType === 'touch' || e.button !== 0) return;
            if (el.scrollWidth <= el.clientWidth + 2) return;
            down = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft;
            el.classList.add('rail-dragging');
        });

        el.addEventListener('pointermove', e => {
            if (!down) return;
            const dx = e.clientX - startX;
            if (Math.abs(dx) > 4) moved = true;
            el.scrollLeft = startLeft - dx;
        });

        const release = () => {
            if (!down) return;
            down = false;
            el.classList.remove('rail-dragging');
            if (!moved) return;
            // Swallow the click that follows a drag so cards do not open by accident.
            const kill = ev => { ev.preventDefault(); ev.stopPropagation(); el.removeEventListener('click', kill, true); };
            el.addEventListener('click', kill, true);
            setTimeout(() => el.removeEventListener('click', kill, true), 0);
        };
        el.addEventListener('pointerup', release);
        el.addEventListener('pointercancel', release);
        el.addEventListener('pointerleave', release);

        el.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            if (el.scrollWidth <= el.clientWidth + 2) return;
            e.preventDefault();
            const step = Math.max(160, Math.round(el.clientWidth * 0.8));
            el.scrollLeft += e.key === 'ArrowRight' ? step : -step;
        });
    }
};

/* ----------------------------------------------------------------- PLAYER */
const Player = {
    _timer: null,
    initControls() {
        const tabs = document.getElementById('server-tabs');
        if (tabs) {
            tabs.innerHTML = CONFIG.SERVERS.map((s, i) => `
                <button type="button" class="server-tab${i === State.activeServer ? ' active' : ''}" role="tab" aria-selected="${i === State.activeServer}" onclick="Player.changeServer(${i})">
                    <i class="fas ${s.icon}"></i> ${s.name}
                </button>`).join('');
        }
        const ep = document.getElementById('ep-row');
        if (State.activeType === 'tv') {
            if (ep) ep.style.display = 'flex';
            const go = document.getElementById('btn-ep-go');
            const se = document.getElementById('ep-season');
            const ee = document.getElementById('ep-episode');
            if (go) go.onclick = () => Player.loadVideo();
            if (se) { const n = parseInt(se.value, 10); if (!n || n < 1) se.value = '1'; }
            if (ee) { const n = parseInt(ee.value, 10); if (!n || n < 1) ee.value = '1'; }
            const seasons = (State.activeData && State.activeData.number_of_seasons) || 1;
            if (se) se.max = String(seasons);
        } else if (ep) {
            ep.style.display = 'none';
        }
    },
    changeServer(idx) {
        if (idx === State.activeServer && State.activeUrl) return;
        State.activeServer = idx;
        document.querySelectorAll('.server-tab').forEach((b, i) => {
            const on = i === idx;
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', String(on));
        });
        Player.loadVideo();
    },
    sourceUrl() {
        const s = CONFIG.SERVERS[State.activeServer];
        if (!s) return '';
        if (State.activeType === 'movie') return s.movie(State.activeId);
        const se = document.getElementById('ep-season');
        const ee = document.getElementById('ep-episode');
        const season = Math.max(1, parseInt(se && se.value, 10) || 1);
        const episode = Math.max(1, parseInt(ee && ee.value, 10) || 1);
        return s.tv(State.activeId, season, episode);
    },
    setFrame(url) {
        const frame = document.getElementById('main-player');
        if (!frame || !url) return;
        State.activeUrl = url;
        // Blank first: unmounts the previous provider page (and its audio) at once.
        try { frame.src = 'about:blank'; } catch (e) { /* noop */ }
        // A timeout rather than rAF: a background/offscreen tab must still load.
        setTimeout(() => { try { frame.src = url; } catch (e) { /* noop */ } }, 16);
        const open = document.getElementById('player-open');
        if (open) open.dataset.url = url;
        Player.armWatchdog();
    },
    loadVideo() {
        const url = Player.sourceUrl();
        if (url) Player.setFrame(url);
    },
    armWatchdog() {
        clearTimeout(Player._timer);
        const note = document.getElementById('player-slow');
        const frame = document.getElementById('main-player');
        if (note) note.hidden = true;
        if (!frame) return;
        frame.onload = () => {
            const src = frame.getAttribute('src') || '';
            if (!src || src === 'about:blank') return;
            clearTimeout(Player._timer);
            if (note) note.hidden = true;
        };
        Player._timer = setTimeout(() => { if (note) note.hidden = false; }, 12000);
    },
    openExternal() {
        const url = State.activeUrl || Player.sourceUrl();
        if (url) window.open(url, '_blank', 'noopener');
    },
    nextServer() {
        const n = CONFIG.SERVERS.length;
        if (!n) return;
        Player.changeServer((Number(State.activeServer || 0) + 1) % n);
    },
    async playTrailer(id, type) {
        const data = await API.fetch(`${CONFIG.BASE}/${type}/${id}/videos?api_key=${CONFIG.API_KEY}`);
        if (data && data.results) {
            const tr = data.results.find(v => v.type === 'Trailer' && v.site === 'YouTube') || data.results.find(v => v.site === 'YouTube');
            if (tr) {
                Player.setFrame(`https://www.youtube.com/embed/${tr.key}?autoplay=1&rel=0`);
                document.getElementById('qv-box').style.display = 'none';
                const fv = document.getElementById('fv-box');
                fv.style.display = 'block';
                fv.scrollTop = 0;
                const tt = document.getElementById('fv-topbar-title');
                if (tt) tt.textContent = ((State.activeData && (State.activeData.title || State.activeData.name)) || 'Trailer') + ' · Trailer';
                const veil = document.getElementById('modal-veil');
                veil.classList.add('open', 'fv-open');
                Modals._lockScroll();
            } else Utils.toast('No trailer available', 'error');
        } else Utils.toast('No trailer available', 'error');
    }
};

/* --------------------------------------------------------- INFINITE SCROLL */
const InfiniteScroll = {
    init() {
        const sentinel = document.getElementById('scroll-sentinel');
        if (!sentinel || !('IntersectionObserver' in window)) return;
        const observer = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && State.isBrowseView && !State.isLoading) App.loadMore();
        }, { rootMargin: '300px' });
        observer.observe(sentinel);
    }
};

/* ------------------------------------------------------------------ STATS */
const Stats = {
    async update() {
        const [m, t] = await Promise.all([
            API.fetch(`${CONFIG.BASE}/discover/movie?api_key=${CONFIG.API_KEY}&page=1`),
            API.fetch(`${CONFIG.BASE}/discover/tv?api_key=${CONFIG.API_KEY}&page=1`)
        ]);
        const fmt = n => n > 9999 ? `${Math.round(n / 1000)}K+` : String(n);
        if (m && m.total_results) document.getElementById('stat-movies').textContent = fmt(m.total_results);
        if (t && t.total_results) document.getElementById('stat-shows').textContent = fmt(t.total_results);
    }
};

/* ------------------------------------------------------------- UI WIRING */
document.addEventListener('click', e => {
    const link = e.target.closest('[data-app-nav]');
    if (!link) return;
    e.preventDefault();
    Nav.route(link.getAttribute('data-app-nav'));
});

window.addEventListener('popstate', () => {
    Url._silent = true;
    const p = new URLSearchParams(location.search);
    if (!p.toString()) { App.goHome(); }
    else Nav.applyFromUrl();
    Url._silent = false;
});

/* ------------------------------------------------------------------- BOOT */
function bootFilooX() {
    if (window.__filooxBooted) return;
    window.__filooxBooted = true;
    window.FILOOX_APP = true;
    try { App.init(); }
    catch (err) { console.error('[FilooX] init failed:', err); }
}

if (document.documentElement.getAttribute('data-site-ready') === 'true') bootFilooX();
else {
    document.addEventListener('filoox:ready', bootFilooX, { once: true });
    // Safety net: if the include loader fails (e.g. opened via file://), still try to run.
    setTimeout(bootFilooX, 1800);
}
