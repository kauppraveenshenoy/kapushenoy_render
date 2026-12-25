/* ============================================================================
 * kapushenoy.com — Chrome Web App (PWA) Service Worker
 * Network-first for HTML pages (fresh updates online, instant offline labs)
 * Stale-while-revalidate for local JS/CSS/icons + offline font cache
 * ============================================================================ */

const CACHE_VERSION = 'ks-app-v10';
const FONT_CACHE = 'ks-fonts-v1';

const CRITICAL_SHELL = [
  '/',
  '/index.html',
  '/offline.html',
  '/contact/',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/assets/theme.css',
  '/assets/theme.js',
  '/assets/studio-kit.js',
  '/assets/fonts/geist-latin-400-700.woff2',
  '/assets/fonts/geist-mono-latin-500-600.woff2',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png'
];

const STUDIO_ASSETS = [
  '/assets/hero-aerospace-art.jpg',
  '/praveen-shenoy.jpg',
  '/math/',
  '/math/math-data.js',
  '/math/math-data-extra.js',
  '/math/math-curiosity.js',
  '/math/math-curiosity-extra.js',
  '/math/math-fx.js',
  '/math/math-drawers-extra.js',
  '/math/math-engine.js',
  '/fem/',
  '/fem/fem-solver.js',
  '/fem/fem-solver-3d.js',
  '/fem/fem-mesh-theory.js',
  '/fem/fem-modules-extra.js',
  '/fem/fem-studio.js',
  '/fem/fem-cad-workbench.js',
  '/fem/fem-3d-workbench.js',
  '/fem/fem-element-library.js',
  '/arduino/',
  '/arduino/index.html',
  '/arduino/arduino-studio.css',
  '/arduino/arduino-catalog.js',
  '/arduino/arduino-circuit.js',
  '/arduino/arduino-engine.js',
  '/arduino/arduino-experiments.js',
  '/arduino/arduino-encyclopedia.js',
  '/arduino/arduino-sim.js',
  '/sensors/',
  '/sensors/sensors-studio.css',
  '/sensors/sensors-data-analog.js',
  '/sensors/sensors-data-digital.js',
  '/sensors/motors-data.js',
  '/sensors/sensors-canvas.js',
  '/sensors/sensors-engine.js',
  '/learn/',
  '/learn/core/core-aero.js',
  '/learn/core/core-elec.js',
  '/learn/core/core-elec-basic.js',
  '/learn/core/core-mech.js',
  '/learn/core/core-engine.js',
  '/tools/',
  '/play/',
  '/research/',
  '/mentor/',
  '/beyond/'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await cache.addAll(CRITICAL_SHELL);
      // Warm all interactive studios in the background without blocking install if one misses
      await Promise.allSettled(
        STUDIO_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_VERSION && k !== FONT_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // 1. Google Fonts: Cache-first so Geist & Geist Mono stay crisp offline
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) cache.put(req, fresh.clone());
          return fresh;
        } catch (_) {
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  // Only intercept same-origin requests beyond fonts
  if (url.origin !== self.location.origin) return;

  // 2. HTML Navigations: Network-first, fall back to cached page (ignoring ?source=pwa), then /offline.html
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_VERSION);
          const exact = await cache.match(req, { ignoreSearch: true });
          if (exact) return exact;
          if (url.pathname.endsWith('/')) {
            const idx = await cache.match(url.pathname + 'index.html', { ignoreSearch: true });
            if (idx) return idx;
          }
          const fallback = await cache.match('/offline.html');
          return fallback || new Response('Offline — reconnect to load this page.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
    return;
  }

  // 3. Same-origin JS & CSS: Network-First so new deploys never mix fresh HTML with stale JS
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_VERSION);
          const hit = await cache.match(req, { ignoreSearch: true });
          return hit || new Response('', { status: 504 });
        })
    );
    return;
  }

  // 4. Other same-origin static media (SVG, PNG, JPG, WOFF2): Stale-While-Revalidate
  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const networkPromise = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);

      return cached || (await networkPromise) || new Response('', { status: 504 });
    })
  );
});
