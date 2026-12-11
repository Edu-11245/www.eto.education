const CACHE_NAME = 'ETO-v50';

const APP_SHELL = [
    './',
    './index.html',
    './css/dark.css?v=3',
    './manifest.json'
];

const EXTRA_SHELL = [
    './css/main.css?v=9',
    './css/courses.css?v=5',
    './css/home.css?v=3',
    './css/tailwind.css?v=1',
    './css/fontawesome.min.css',
    './courses/courses.js?v=8',
    './courses/summaries.js?v=4',
    './js/core/home-fx.js?v=3'
];
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL).then(() =>
                Promise.all(EXTRA_SHELL.map((url) => cache.add(url).catch(() => {})))
            ))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin) return;

    const isNavigation = event.request.mode === 'navigate' ||
        (event.request.destination === 'document');

    if (isNavigation) {
        const networkUpdate = fetch(event.request)
            .then((networkResponse) => {
                if (networkResponse && networkResponse.ok) {
                    const responseClone = networkResponse.clone();

                    return caches.open(CACHE_NAME).then((cache) => {
                        return cache.put('./index.html', responseClone)
                            .then(() => networkResponse);
                    });
                }

                return networkResponse;
            })
            .catch(() => null);

        event.waitUntil(networkUpdate.then(() => undefined));

        event.respondWith(
            caches.match('./index.html').then((cachedResponse) => {
                if (cachedResponse) {
                    return cachedResponse;
                }

                return networkUpdate.then((networkResponse) => {
                    return networkResponse || caches.match('./index.html');
                });
            })
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(event.request)
                .then((networkResponse) => {
                    if (
                        networkResponse &&
                        networkResponse.status === 200 &&
                        networkResponse.type !== 'opaque'
                    ) {
                        const responseClone = networkResponse.clone();

                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseClone);
                        });
                    }

                    return networkResponse;
                })
                .catch(() => {
                    return caches.match('./index.html');
                });
        })
    );
});
