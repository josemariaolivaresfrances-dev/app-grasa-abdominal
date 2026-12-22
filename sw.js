// Core Fit: guarda la app para que funcione sin internet.
const VERSION = 'corefit-v13';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './img/bicicleta.webp', './img/bird-dog.webp', './img/cobra.webp', './img/dead-bug.webp', './img/dragon-flag.webp', './img/elevacion-piernas.webp', './img/encogimiento-inverso.webp', './img/flutter-kicks.webp', './img/gato-camello.webp', './img/giro-ruso.webp', './img/granjero-unilateral.webp', './img/hollow.webp', './img/l-sit.webp', './img/pallof.webp', './img/piernas-colgado.webp', './img/plancha-larga.webp', './img/plancha-lateral.webp', './img/plancha-rkc.webp', './img/plancha.webp', './img/postura-nino.webp', './img/ring-fallout.webp', './img/rodillas-colgado.webp', './img/rueda-extendida.webp', './img/rueda-rodillas.webp', './img/stir-pot.webp', './img/toque-hombros.webp'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('corefit') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero para la página (así recibes actualizaciones), caché si no hay conexión.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.includes('/panel/')) return; // el panel tiene su propio service worker
  if (new URL(req.url).pathname.includes('/en-forma/')) return; // "En forma en casa" tiene su propio service worker
  if (new URL(req.url).pathname.includes('/boxeo/')) return; // "Sombra de boxeo" tiene su propio service worker
  if (req.mode === 'navigate'){
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
