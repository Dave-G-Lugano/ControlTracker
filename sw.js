const CACHE_NAME = 'controltracker-v4';
const CORE_ASSETS = [
    './',
    './index.html',
    './qr-libs.js',
    './manifest.json',
    './control_tracker_icon.png'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => Promise.all(
                CORE_ASSETS.map((url) => cache.add(url).catch(() => { }))
            ))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    if (e.request.method !== 'GET') return;
    if (!e.request.url.startsWith('http')) return;

    // Network-First: online scarica sempre l'ultima versione e aggiorna la cache;
    // offline (treno/galleria) serve subito dalla cache locale.
    e.respondWith(
        fetch(e.request)
            .then((response) => {
                if (response && (response.status === 200 || response.type === 'opaque')) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy)).catch(() => { });
                }
                return response;
            })
            .catch(() =>
                caches.match(e.request).then((cached) => {
                    if (cached) return cached;
                    if (e.request.mode === 'navigate') {
                        return caches.match('./index.html').then((fallback) => fallback || caches.match('./'));
                    }
                })
            )
    );
});
