/* ==========================================================================
   FilooX · components.js
   Loads the shared header & footer partials (includes/*.html) into every page,
   then wires up shared UI: mobile drawer, search redirect, back-to-top,
   footer year, FAQ accordion, and the contact form.
   Dispatches "filoox:ready" once the partials are in the DOM.
   ========================================================================== */
(function () {
    'use strict';

    /* ---- Resolve the site base path from this script's own <script src> ---- */
    function detectBase() {
        var all = document.getElementsByTagName('script');
        for (var i = all.length - 1; i >= 0; i--) {
            var s = all[i].getAttribute('src') || '';
            if (/js\/components\.js/.test(s)) {
                return s.replace(/js\/components\.js(\?.*)?$/, '');
            }
        }
        return './';
    }

    var BASE = detectBase();
    var PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var IS_HOME = (PAGE === 'index.html' || PAGE === '');

    /* Merge into the shared namespace (js/config.js may have set VERSION/TMDB). */
    window.FILOOX = Object.assign(window.FILOOX || {}, { base: BASE, page: PAGE, isHome: IS_HOME });

    /* ------------------------------- helpers ------------------------------- */
    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

    function inject(hostId, file) {
        var host = document.getElementById(hostId);
        if (!host) return Promise.resolve(false);
        return fetch(BASE + 'includes/' + file, { cache: 'no-cache' })
            .then(function (res) {
                if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
                return res.text();
            })
            .then(function (html) { host.innerHTML = html; return true; })
            .catch(function (err) {
                console.warn('[FilooX] Unable to load includes/' + file + ' — ' + err.message +
                    '. Serve the site over http:// (e.g. XAMPP) so partials can be fetched.');
                return false;
            });
    }

    /* ---------------------------- active nav state ------------------------- */
    function markActiveNav() {
        var params = new URLSearchParams(location.search);
        var type = params.get('type');
        var inList = params.get('mylist');
        var searching = params.get('q') || params.get('search');

        $$('[data-app-nav]').forEach(function (el) {
            var key = el.getAttribute('data-app-nav');
            var active = false;

            if (IS_HOME) {
                if (key === 'home' && !type && !inList && !searching) active = true;
                if (key === 'movie' && type === 'movie') active = true;
                if (key === 'tv' && type === 'tv') active = true;
                if (key === 'watchlist' && inList) active = true;
                if (key === 'search' && searching) active = true;
            } else if (key === 'home') {
                active = false; // content pages have no primary tab active
            }

            if (active) {
                el.classList.add('active');
                el.setAttribute('aria-current', 'page');
            }
        });
    }

    /* ------------------------------- the drawer ---------------------------- */
    function wireDrawer() {
        var toggle = $('#menu-toggle');
        var drawer = $('#drawer');
        var veil = $('#drawer-veil');
        var closeBtn = $('#drawer-close');
        if (!drawer || !toggle) return;

        function open() {
            drawer.classList.add('open');
            if (veil) veil.classList.add('open');
            drawer.setAttribute('aria-hidden', 'false');
            toggle.setAttribute('aria-expanded', 'true');
            document.body.style.overflow = 'hidden';
        }
        function shut() {
            drawer.classList.remove('open');
            if (veil) veil.classList.remove('open');
            drawer.setAttribute('aria-hidden', 'true');
            toggle.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
        }

        toggle.addEventListener('click', function () { drawer.classList.contains('open') ? shut() : open(); });
        if (closeBtn) closeBtn.addEventListener('click', shut);
        if (veil) veil.addEventListener('click', shut);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
        drawer.addEventListener('click', function (e) { if (e.target.closest('a')) shut(); });
    }

    /* --------------------------- mobile search toggle ---------------------- */
    function wireSearchToggle() {
        var btn = $('#mobile-search-toggle');
        var wrap = $('#main-search-wrap');
        if (!btn || !wrap) return;

        function setOpen(open) {
            wrap.classList.toggle('mobile-open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) {
                var i = $('#search-input');
                if (i) setTimeout(function () { i.focus(); }, 60);
            } else {
                var d = $('#search-dropdown');
                if (d) d.classList.remove('active');
            }
        }

        btn.addEventListener('click', function () {
            setOpen(!wrap.classList.contains('mobile-open'));
        });

        // A tap anywhere else closes the panel; Escape does the same.
        // Bottom-nav buttons are left to the app router: opening Search is
        // handled there, and the other tabs close the panel themselves.
        document.addEventListener('click', function (e) {
            if (!wrap.classList.contains('mobile-open')) return;
            if (wrap.contains(e.target) || btn.contains(e.target)) return;
            var navEl = e.target.closest ? e.target.closest('[data-app-nav]') : null;
            if (navEl && navEl.getAttribute('data-app-nav') === 'search') return;
            setOpen(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && wrap.classList.contains('mobile-open')) setOpen(false);
        });
    }

    /* ---------------------- search redirect on content pages --------------- */
    function wireSearchRedirect() {
        var input = $('#search-input');
        var goBtn = $('#search-go');
        if (!input) return;
        function go() {
            if (window.FILOOX_APP) return;        // the app handles search itself on index.html
            var q = input.value.trim();
            if (!q) return;
            location.href = 'index.html?q=' + encodeURIComponent(q);
        }
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        if (goBtn) {
            goBtn.addEventListener('click', go);
            goBtn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
        }
    }

    /* ------------------------------ back to top ---------------------------- */
    function wireBackToTop() {
        var btn = $('#back-to-top');
        if (!btn) return;
        var ticking = false;
        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(function () {
                btn.classList.toggle('show', window.scrollY > 520);
                ticking = false;
            });
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }

    /* ------------------------------ footer year ---------------------------- */
    function setYear() {
        var el = document.getElementById('footer-year');
        if (el) el.textContent = String(new Date().getFullYear());
    }

    /* ---------------------------- FAQ accordion ---------------------------- */
    function wireFaq() {
        $$('.faq-q').forEach(function (q) {
            q.addEventListener('click', function () {
                var item = q.closest('.faq-item');
                var answer = item.querySelector('.faq-a');
                var isOpen = item.classList.contains('open');
                // close siblings for a clean single-open accordion
                $$('.faq-item.open').forEach(function (o) {
                    if (o !== item) { o.classList.remove('open'); var a = o.querySelector('.faq-a'); if (a) a.style.maxHeight = null; }
                });
                item.classList.toggle('open', !isOpen);
                q.setAttribute('aria-expanded', String(!isOpen));
                if (answer) answer.style.maxHeight = isOpen ? null : (answer.scrollHeight + 'px');
            });
        });
        // open item targeted by the URL hash
        if (location.hash) {
            var target = document.querySelector(location.hash);
            if (target && target.classList.contains('faq-item')) {
                var b = target.querySelector('.faq-q');
                if (b) b.click();
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }

    /* ---------------------------- contact form ----------------------------- */
    /* There is no backend on a static host, so the form hands the message to
       the visitor's own mail app. Nothing is uploaded anywhere. */
    function wireContactForm() {
        var form = document.getElementById('contact-form');
        if (!form) return;
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var note = document.getElementById('form-status');
            var read = function (name) {
                var el = form.querySelector('[name="' + name + '"]');
                return el ? el.value.trim() : '';
            };
            var name = read('name');
            var email = read('email');
            var topic = read('topic') || 'General question';
            var message = read('message');

            if (!name || !email || !message) {
                if (note) {
                    note.style.display = 'block';
                    note.innerHTML = '<i class="fas fa-circle-exclamation"></i> Please add your name, email and a message.';
                }
                return;
            }

            var subject = '[FilooX] ' + topic + ' — ' + name;
            var body = 'Name: ' + name + '\nEmail: ' + email + '\nTopic: ' + topic + '\n\n' + message + '\n';
            var href = 'mailto:johirxofficial@gmail.com?subject=' + encodeURIComponent(subject) +
                '&body=' + encodeURIComponent(body);

            if (note) {
                note.style.display = 'block';
                note.innerHTML = '<i class="fas fa-envelope-open-text"></i> Opening your email app with the message ready to send. If nothing happens, write to <a href="mailto:johirxofficial@gmail.com">johirxofficial@gmail.com</a>.';
            }
            window.location.href = href;
        });
    }

    /* --------------------------------- boot -------------------------------- */
    Promise.all([
        inject('site-header', 'header.html'),
        inject('site-footer', 'footer.html')
    ]).then(function () {
        markActiveNav();
        wireDrawer();
        wireSearchToggle();
        wireSearchRedirect();
        wireBackToTop();
        wireFaq();
        wireContactForm();
        setYear();

        document.documentElement.setAttribute('data-site-ready', 'true');
        document.dispatchEvent(new CustomEvent('filoox:ready'));
    });
})();
