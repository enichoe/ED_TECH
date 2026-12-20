/**
 * ============================================================================
 * ED TECH — Service Worker (sw.js)
 * ============================================================================
 * Cachea los recursos estáticos para mejorar la velocidad de carga y dar
 * soporte PWA ligero. Nunca cachea llamadas dinámicas a /api/.
 * ============================================================================
 */
const CACHE_NAME = 'edtech-minimal-v7.0';
const SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './js/config.js',
  './js/analytics.js',
  './js/hero-fx.js',
  './js/chatbot.js',
  './js/main.js',
  './assets/ed-tech-logo.png',
  './assets/srv-web.jpg',
  './assets/srv-soporte.jpg',
  './assets/srv-redes.jpg',
  './assets/srv-diseno.jpg',
  './assets/about-studio.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
