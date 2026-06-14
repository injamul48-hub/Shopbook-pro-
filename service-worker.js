// ═══════════════════════════════════════
//  ShopBook Pro – Service Worker
//  Version: 1.0.0
// ═══════════════════════════════════════

const CACHE_NAME = 'shopbook-pro-v1';

// Cache karne wali files
const ASSETS_TO_CACHE = [
  './ShopBook_Pro.html',
  './manifest.json',
  './icon.png',
  // Google Fonts (online hon to cache karo, offline bhi kaam kare)
  'https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap',
  'https://fonts.googleapis.com/icon?family=Material+Icons+Round'
];

// ── INSTALL: Pehli baar install hone par cache karo ──
self.addEventListener('install', event => {
  console.log('[SW] Installing ShopBook Pro Service Worker...');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Caching app shell...');
      // Main files pakki cache karo
      return cache.addAll(['./ShopBook_Pro.html', './manifest.json', './icon.png'])
        .then(() => {
          // Fonts try karo (fail ho to bhi chalega)
          return Promise.allSettled(
            ASSETS_TO_CACHE.slice(3).map(url => cache.add(url))
          );
        });
    }).then(() => {
      console.log('[SW] Install complete!');
      return self.skipWaiting(); // Turant activate karo
    })
  );
});

// ── ACTIVATE: Purana cache delete karo ──
self.addEventListener('activate', event => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => {
      console.log('[SW] Activated!');
      return self.clients.claim(); // Sab tabs control karo
    })
  );
});

// ── FETCH: Network request intercept karo ──
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Sirf GET requests handle karo
  if (request.method !== 'GET') return;

  // Strategy: Cache First, Network Fallback
  event.respondWith(
    caches.match(request).then(cachedResponse => {
      if (cachedResponse) {
        // Cache mein mila! Return karo aur background mein update bhi karo
        const networkFetch = fetch(request).then(networkResponse => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, responseClone));
          }
          return networkResponse;
        }).catch(() => {}); // Offline ho to ignore karo

        return cachedResponse; // Cache se turant do
      }

      // Cache mein nahi mila, network se lo
      return fetch(request).then(networkResponse => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, responseClone));
        }
        return networkResponse;
      }).catch(() => {
        // Bilkul offline hai – fallback page do
        if (request.destination === 'document') {
          return caches.match('./ShopBook_Pro.html');
        }
        // Baaki resources ke liye empty response
        return new Response('', { status: 408, statusText: 'Offline' });
      });
    })
  );
});

// ── BACKGROUND SYNC (future use) ──
self.addEventListener('sync', event => {
  console.log('[SW] Background sync:', event.tag);
});

// ── PUSH NOTIFICATIONS (future use) ──
self.addEventListener('push', event => {
  if (!event.data) return;
  const data = event.data.json();
  self.registration.showNotification(data.title || 'ShopBook Pro', {
    body: data.body || '',
    icon: './icon.png',
    badge: './icon.png',
    vibrate: [200, 100, 200]
  });
});
