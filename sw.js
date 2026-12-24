// Hors ligne : on sert le cache tout de suite et on le rafraîchit derrière.
// Une mise à jour apparaît donc au lancement suivant.
const FILES = ['./', 'rules.js', 'font.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'stack/', 'stack/rules.js', 'stack/font.woff2', 'stack/manifest.webmanifest', 'stack/icon-192.png', 'stack/icon-512.png',
  'aimant/', 'aimant/rules.js', 'aimant/font.woff2', 'aimant/manifest.webmanifest', 'aimant/icon-192.png', 'aimant/icon-512.png',
  'commun.js', 'commun.css',
  'bulle/', 'bulle/rules.js', 'bulle/font.woff2', 'bulle/manifest.webmanifest', 'bulle/icon-192.png', 'bulle/icon-512.png',
  'range/', 'range/rules.js', 'range/font.woff2', 'range/manifest.webmanifest', 'range/icon-192.png', 'range/icon-512.png',
  'planque/', 'planque/rules.js', 'planque/font.woff2', 'planque/manifest.webmanifest', 'planque/icon-192.png', 'planque/icon-512.png',
  'canarde/', 'canarde/rules.js', 'canarde/font.woff2', 'canarde/manifest.webmanifest', 'canarde/icon-192.png', 'canarde/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open('switch').then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open('switch').then(async c => {
    const old = await c.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return old;
  }));
});
