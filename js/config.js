/* ==========================================================================
   FilooX · config.js
   Single source of truth for shared, site-wide settings.
   Loaded on EVERY page, before components.js / notifications.js / app.js.

   ▸ Bump FIL.VERSION when you ship a change (used by the notification store).
   ▸ Replace FIL.TMDB.API_KEY with your own key before going live.
   ========================================================================== */
(function () {
    'use strict';

    var FIL = window.FILOOX = window.FILOOX || {};

    /* App version ---------------------------------------------------------- */
    FIL.VERSION = '1.6.1';

    /* TMDB credentials + image CDN ---------------------------------------- */
    FIL.TMDB = {
        API_KEY: '05902896074695709d7763505bb88b4d',
        BASE: 'https://api.themoviedb.org/3',
        IMG: 'https://image.tmdb.org/t/p',
        W500: 'https://image.tmdb.org/t/p/w500',
        W780: 'https://image.tmdb.org/t/p/w780',
        ORIG: 'https://image.tmdb.org/t/p/original'
    };

    /* How often the notification feed is refreshed (ms) -------------------- */
    FIL.NOTIF_TTL = 15 * 60 * 1000;
})();
