/* ==========================================================================
   FilooX · install.js
   Real PWA install flow:
   - registers the service worker (makes the app installable)
   - captures beforeinstallprompt and offers a native one-tap install
   - injects a quiet install popup (bottom sheet on mobile, card on desktop)
   - powers install.html with live status and device-specific steps
   No build step, no dependencies.
   ========================================================================== */
(function () {
    'use strict';

    /* ------------------------------- setup -------------------------------- */
    function detectBase() {
        var all = document.getElementsByTagName('script');
        for (var i = all.length - 1; i >= 0; i--) {
            var s = all[i].getAttribute('src') || '';
            if (/js\/install\.js/.test(s)) return s.replace(/js\/install\.js(\?.*)?$/, '');
        }
        return './';
    }

    var BASE = detectBase();
    var VERSION = (window.FILOOX && window.FILOOX.VERSION) || '1.6.3';
    var DISMISS_KEY = 'filoox_install_dismissed';
    var SEEN_KEY = 'filoox_install_seen';
    var INSTALLED_KEY = 'filoox_installed';
    var DISMISS_DAYS = 30;
    var SEEN_DAYS = 7;

    var state = {
        deferred: null,
        installed: false,
        standalone: false,
        ios: false,
        android: false,
        popup: null,
        veil: null,
        lastFocus: null,
        autoTimer: null
    };

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

    function storeGet(key) {
        try { return window.localStorage.getItem(key); } catch (e) { return null; }
    }
    function storeSet(key, value) {
        try { window.localStorage.setItem(key, String(value)); } catch (e) { /* private mode */ }
    }
    function storeRemove(key) {
        try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
    }
    function withinDays(t, days) { return t > 0 && (Date.now() - t) < days * 864e5; }

    function detectPlatform() {
        var ua = navigator.userAgent || '';
        state.ios = /iphone|ipad|ipod/i.test(ua) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        state.android = !state.ios && /android/i.test(ua);
        state.standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
            navigator.standalone === true ||
            document.referrer.indexOf('android-app://') === 0;
        state.installed = state.standalone || storeGet(INSTALLED_KEY) === '1';
    }

    function isDismissed() {
        return withinDays(Number(storeGet(DISMISS_KEY) || 0), DISMISS_DAYS);
    }

    function markSeen() { storeSet(SEEN_KEY, Date.now()); }
    function seenRecently() {
        return withinDays(Number(storeGet(SEEN_KEY) || 0), SEEN_DAYS);
    }

    /* --------------------------- service worker --------------------------- */
    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
        navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE || './' }).catch(function (err) {
            console.warn('[FilooX] Service worker not registered — ' + (err && err.message));
        });
    }

    /* ------------------------------ popup -------------------------------- */
    function popupMarkup() {
        var icon = BASE + 'assets/icon-192.png?v=' + VERSION;
        return '' +
            '<div class="install-veil" id="filoox-install-veil" hidden></div>' +
            '<section class="install-popup" id="filoox-install-popup" role="dialog" aria-modal="true" ' +
            'aria-labelledby="filoox-install-title" aria-hidden="true">' +
                '<button class="install-popup-close" type="button" data-install-close aria-label="Close install prompt">' +
                    '<i class="fas fa-times"></i>' +
                '</button>' +
                '<div class="install-popup-head">' +
                    '<img class="install-popup-icon" src="' + icon + '" width="56" height="56" alt="">' +
                    '<div>' +
                        '<span class="install-popup-kicker"><i class="fas fa-download"></i> Install FilooX</span>' +
                        '<h2 id="filoox-install-title">Keep the cinema on your home screen</h2>' +
                    '</div>' +
                '</div>' +
                '<p class="install-popup-lead">FilooX opens like an app: one tap from your home screen, full screen, and your list stays on this device.</p>' +
                '<ul class="install-popup-list">' +
                    '<li><i class="fas fa-house"></i><span>Home-screen icon, without the browser chrome</span></li>' +
                    '<li><i class="fas fa-bolt"></i><span>Faster launch and a lighter player page</span></li>' +
                    '<li><i class="fas fa-wifi"></i><span>An offline shell when the network drops</span></li>' +
                '</ul>' +
                '<div class="install-popup-actions">' +
                    '<button class="btn btn-primary install-popup-primary" type="button" data-install-run>' +
                        '<i class="fas fa-download"></i> Install app' +
                    '</button>' +
                    '<button class="btn btn-ghost install-popup-quiet" type="button" data-install-close>Not now</button>' +
                '</div>' +
                '<p class="install-popup-note" data-install-note></p>' +
            '</section>';
    }

    function injectPopup() {
        if (state.popup) return;
        var host = document.createElement('div');
        host.id = 'filoox-install-host';
        host.innerHTML = popupMarkup();
        document.body.appendChild(host);
        state.popup = $('#filoox-install-popup');
        state.veil = $('#filoox-install-veil');

        state.popup.addEventListener('click', function (e) {
            if (e.target.closest('[data-install-close]')) { closePopup(true); return; }
            if (e.target.closest('[data-install-run]')) { runInstall(); return; }
        });
        state.veil.addEventListener('click', function () { closePopup(true); });

        document.addEventListener('keydown', function (e) {
            if (!state.popup || !state.popup.classList.contains('open')) return;
            if (e.key === 'Escape') { e.preventDefault(); closePopup(true); }
            if (e.key === 'Tab') trapFocus(e);
        });
    }

    function trapFocus(e) {
        var focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', state.popup)
            .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function closeDrawer() {
        var drawer = document.getElementById('drawer');
        var veil = document.getElementById('drawer-veil');
        var wasOpen = !!(drawer && drawer.classList.contains('open'));
        if (drawer) { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
        if (veil) veil.classList.remove('open');
        // The drawer locks body scroll with an inline style. Release it before
        // the install sheet takes over, or the page stays locked afterwards.
        if (wasOpen) document.body.style.overflow = '';
    }

    function setPopupNote() {
        var note = $('[data-install-note]', state.popup);
        if (!note) return;
        if (state.deferred) {
            note.textContent = 'Free · No account · Your list stays on this device.';
        } else if (state.ios) {
            note.textContent = 'On iPhone or iPad, tap Share, then Add to Home Screen.';
        } else if (document.querySelector('[data-install-page]')) {
            note.textContent = 'Choose your device below for the four-step guide.';
        } else {
            note.textContent = 'Your browser will show the steps on the next screen.';
        }
    }

    function openPopup(fromAuto) {
        if (!state.popup) injectPopup();
        if (!state.popup || state.popup.classList.contains('open')) return;
        closeDrawer();
        setPopupNote();
        state.lastFocus = document.activeElement;
        state.veil.hidden = false;
        state.popup.setAttribute('aria-hidden', 'false');
        document.body.classList.add('install-open');
        // Reveal on the next frame for the transition, with a timer fallback so
        // a throttled/background tab can never leave the sheet invisible.
        var revealed = false;
        function reveal() {
            if (revealed) return;
            revealed = true;
            state.veil.classList.add('open');
            state.popup.classList.add('open');
            var primary = $('[data-install-run]', state.popup);
            if (primary) primary.focus();
        }
        requestAnimationFrame(reveal);
        setTimeout(reveal, 60);
        if (fromAuto) markSeen();
    }

    function closePopup(remember) {
        if (!state.popup) return;
        state.veil.classList.remove('open');
        state.popup.classList.remove('open');
        state.popup.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('install-open');
        setTimeout(function () { if (state.veil) state.veil.hidden = true; }, 220);
        if (remember) storeSet(DISMISS_KEY, Date.now());
        if (state.lastFocus && state.lastFocus.focus) {
            try { state.lastFocus.focus(); } catch (e) { /* ignore */ }
        }
    }

    function goToInstallPage() {
        closePopup(false);
        location.href = BASE + 'install.html' + (state.ios ? '#ios' : state.android ? '#android' : '#desktop');
    }

    function runInstall() {
        if (state.deferred) {
            var prompt = state.deferred;
            state.deferred = null;
            prompt.prompt();
            prompt.userChoice.then(function (choice) {
                if (choice && choice.outcome === 'accepted') {
                    closePopup(false);
                    storeSet(INSTALLED_KEY, '1');
                    state.installed = true;
                    syncInstallPage();
                } else {
                    var note = $('[data-install-note]', state.popup);
                    if (note) note.textContent = 'No problem — you can install any time from the menu.';
                }
            }).catch(function () { goToInstallPage(); });
            return;
        }
        // Already on the install page: show the steps instead of reloading it.
        if (document.querySelector('[data-install-page]')) {
            closePopup(false);
            selectTab(state.ios ? 'ios' : state.android ? 'android' : 'desktop');
            var steps = $('.install-steps-card');
            if (steps) steps.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }
        goToInstallPage();
    }

    function autoShow() {
        if (state.installed || state.standalone) return;
        if (isDismissed() || seenRecently()) return;
        if (document.querySelector('[data-install-page]')) return;
        if (!(state.deferred || state.ios)) return;
        if (!(window.FILOOX && window.FILOOX.isHome)) return;
        clearTimeout(state.autoTimer);
        state.autoTimer = setTimeout(function () {
            if (!state.installed && !state.standalone && !isDismissed() && !seenRecently()) openPopup(true);
        }, 4500);
    }

    /* ---------------------------- install page --------------------------- */
    function selectTab(name) {
        $$('[data-install-tab]').forEach(function (t) {
            var on = t.getAttribute('data-install-tab') === name;
            t.classList.toggle('active', on);
            t.setAttribute('aria-selected', String(on));
        });
        $$('[data-install-panel]').forEach(function (p) {
            p.classList.toggle('active', p.getAttribute('data-install-panel') === name);
        });
    }

    function wireInstallPage() {
        var page = $('[data-install-page]');
        if (!page) return;

        $$('[data-install-tab]').forEach(function (t) {
            t.addEventListener('click', function () { selectTab(t.getAttribute('data-install-tab')); });
        });

        var hash = (location.hash || '').replace('#', '');
        selectTab(hash === 'ios' || hash === 'android' || hash === 'desktop' ? hash :
            state.ios ? 'ios' : state.android ? 'android' : 'desktop');

        window.addEventListener('hashchange', function () {
            var h = (location.hash || '').replace('#', '');
            if (h === 'ios' || h === 'android' || h === 'desktop') selectTab(h);
        });

        var run = $('[data-install-page-run]');
        if (run) {
            run.addEventListener('click', function () {
                if (state.installed || state.standalone) { location.href = BASE + 'index.html'; return; }
                if (state.deferred) { runInstall(); return; }
                selectTab(state.ios ? 'ios' : state.android ? 'android' : 'desktop');
                var steps = $('.install-steps-card');
                if (steps) steps.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    }

    function syncInstallPage() {
        var page = $('[data-install-page]');
        if (!page) return;
        var status = $('[data-install-status]');
        var label = $('[data-install-status-label]');
        var detail = $('[data-install-status-detail]');
        var note = $('[data-install-page-note]');
        var run = $('[data-install-page-run]');
        if (!status) return;

        status.setAttribute('data-state', (state.installed || state.standalone) ? 'installed' : state.deferred ? 'ready' : 'steps');

        if (state.installed || state.standalone) {
            if (label) label.textContent = 'Installed';
            if (detail) detail.textContent = 'FilooX is running as an app on this device.';
            if (note) note.textContent = 'Your list and history stay on this device.';
            if (run) run.innerHTML = '<i class="fas fa-arrow-right"></i> Open FilooX';
        } else if (state.deferred) {
            if (label) label.textContent = 'Ready to install';
            if (detail) detail.textContent = 'One tap adds FilooX to your home screen.';
            if (note) note.textContent = 'Free · No account · Your list stays on this device.';
            if (run) run.innerHTML = '<i class="fas fa-download"></i> Install app';
        } else if (state.ios) {
            if (label) label.textContent = 'Install from Safari';
            if (detail) detail.textContent = 'Tap Share, then Add to Home Screen.';
            if (note) note.textContent = 'iOS installs from the Share menu.';
            if (run) run.innerHTML = '<i class="fas fa-arrow-down"></i> Show me how';
        } else {
            if (label) label.textContent = 'Add from your browser menu';
            if (detail) detail.textContent = 'Choose Install app or Add to Home screen.';
            if (note) note.textContent = 'Works in Chrome, Edge, Samsung Internet and Safari.';
            if (run) run.innerHTML = '<i class="fas fa-arrow-down"></i> Show me how';
        }
    }

    /* ------------------------------- boot -------------------------------- */
    // Register this as early as possible: Chrome can fire the event before the
    // DOM-ready callback that injects the sheet.
    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        state.deferred = e;
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                syncInstallPage();
                autoShow();
            }, { once: true });
        } else {
            syncInstallPage();
            autoShow();
        }
    });

    function init() {
        detectPlatform();
        injectPopup();
        registerServiceWorker();
        wireInstallPage();
        syncInstallPage();

        window.addEventListener('appinstalled', function () {
            state.installed = true;
            state.standalone = true;
            state.deferred = null;
            storeSet(INSTALLED_KEY, '1');
            storeRemove(DISMISS_KEY);
            syncInstallPage();
            if (state.popup) closePopup(false);
        });

        // Manual triggers (drawer, footer, any future button).
        document.addEventListener('click', function (e) {
            var trigger = e.target.closest ? e.target.closest('[data-install-app]') : null;
            if (!trigger) return;
            e.preventDefault();
            if (state.installed || state.standalone) {
                location.href = BASE + 'install.html';
                return;
            }
            openPopup(false);
        });

        // If a page links to the popup directly, honour it.
        if (location.hash === '#install') openPopup(false);

        if (state.installed || state.standalone) storeSet(INSTALLED_KEY, '1');
        autoShow();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    // Small public API for the install page and future UI.
    window.FilooXInstall = {
        open: function () { openPopup(false); },
        close: function () { closePopup(false); },
        prompt: runInstall,
        isInstalled: function () { return state.installed || state.standalone; },
        deferred: function () { return !!state.deferred; },
        platform: function () { return state.ios ? 'ios' : state.android ? 'android' : 'desktop'; }
    };
})();
