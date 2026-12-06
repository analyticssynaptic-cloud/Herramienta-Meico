/* Meico · service worker: la app abre y funciona sin señal.
   - Páginas (index): primero la red (para recibir actualizaciones), si no hay, la copia guardada.
   - Imágenes, tutorial y fuentes: primero la copia guardada (rápido y sin datos).
   - Los envíos a Google (Apps Script) NO pasan por aquí. */
const VERSION = 'meico-v10';
const BASICOS = ['./', './index.html', './aria.png', './sw.js', './banners/vinos-temporada.jpg'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){ return c.addAll(BASICOS); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k !== VERSION; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mismo = url.origin === self.location.origin;
  const fuentes = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!mismo && !fuentes) return;                       /* Apps Script, mapas, etc.: directo a la red */
  const esPagina = req.mode === 'navigate' || /\.html?$|\/$/.test(url.pathname);
  if (esPagina) {
    e.respondWith(fetch(req).then(function(r){ const cp = r.clone(); caches.open(VERSION).then(function(c){ c.put(req, cp); }); return r; })
      .catch(function(){ return caches.match(req).then(function(r){ return r || caches.match('./index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(req).then(function(hit){
    const red = fetch(req).then(function(r){ if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSION).then(function(c){ c.put(req, cp); }); } return r; });
    return hit || red;
  }));
});
