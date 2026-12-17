/* Service worker: caches ONLY the static app shell of this wrapper page.
   It never touches the Google Apps Script app, API calls, or any private data. */
var CACHE = 'medstock-shell-v1';          // change the number to publish a new shell version
var SHELL = ['./', './index.html', './manifest.webmanifest',
             './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // anything not on this site (Google, scanner library) is left alone
  // Network first, so updates arrive; fall back to the cached shell when offline.
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && SHELL.some(function (p) { return new URL(p, self.location).href === url.href.split('?')[0]; })) {
        var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req.url.split('?')[0], copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('./index.html'); });
    })
  );
});
