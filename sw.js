/* Jay Ganesh Travels — offline cache (works after the first online visit) */
const CACHE = 'jgt-app-v4';
/* iOS launch screens (splash-*.png) are shown by iOS itself before the app or its service worker starts,
   so they are kept out of the offline precache to keep installs light. */
const ASSETS = [
  'index.html',
  'manifest.webmanifest',
  'assets/css/styles.css',
  'assets/css/views.css',
  'assets/fonts/caveat-latin.woff2',
  'assets/fonts/caveat-latin-ext.woff2',
  'assets/fonts/dm-sans-latin.woff2',
  'assets/fonts/dm-sans-latin-ext.woff2',
  'assets/fonts/fraunces-latin.woff2',
  'assets/fonts/fraunces-latin-ext.woff2',
  'assets/img/apple-touch-icon.png',
  'assets/img/favicon.png',
  'assets/img/icon-192.png',
  'assets/img/icon-512.png',
  'assets/img/icon-maskable-512.png',
  'assets/img/logo.png',
  'assets/img/signature.png',
  'assets/js/boot.js',
  'assets/js/core.js',
  'assets/js/data.js',
  'assets/js/form-helpers.js',
  'assets/js/forms-bill.js',
  'assets/js/forms-booking.js',
  'assets/js/forms-car.js',
  'assets/js/invoice.js',
  'assets/js/pages-bills.js',
  'assets/js/pages-bookings.js',
  'assets/js/pages-fleet.js',
  'assets/js/pages-history.js',
  'assets/js/pages-overview.js',
  'assets/js/pdf-assets.js',
  'assets/vendor/html-to-image.min.js',
  'assets/vendor/jspdf.umd.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* Pages: try the network first, fall back to the cached app shell. */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('index.html', copy));
          return res;
        })
        .catch(() => caches.match('index.html').then((cached) => cached || caches.match(req)))
    );
    return;
  }

  /* Files: serve from cache, then network, and remember new responses. */
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
