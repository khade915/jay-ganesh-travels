/* Jay Ganesh Travels — boot */
(function () {
  'use strict';
  if (window.JGT && typeof window.JGT.start === 'function') {
    window.JGT.start();
  }

  /* Cache the app for offline use. Service workers need HTTPS (any static host, e.g. Cloudflare Pages / GitHub Pages) or localhost. */
  const host = window.location.hostname;
  const canCache = window.location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if ('serviceWorker' in navigator && canCache) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* offline cache is optional */ });
    });
  }
})();
