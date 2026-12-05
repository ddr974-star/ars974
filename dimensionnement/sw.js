/* Mise en cache pour utiliser l'application sans réseau sur la parcelle. */
var CACHE = 'dimensionnement-v3';
var FICHIERS = ['./', 'index.html', 'calc.js', 'naandanjain.js', 'arroseurs.js', 'plan.js', 'app.js', 'icone.svg', 'icone-192.png', 'manifest.webmanifest', '../boutique/produits.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Réseau d'abord (pour avoir les mises à jour), cache si hors ligne. */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (rep) {
    if (rep.ok && new URL(e.request.url).origin === location.origin) {
      var copie = rep.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copie); });
    }
    return rep;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true });
  }));
});
