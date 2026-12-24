// Hors ligne : on sert le cache tout de suite et on le rafraîchit derrière.
// Une mise à jour apparaît donc au lancement suivant.
const FILES = ['./', 'rules.js', 'font.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'stack/', 'stack/rules.js', 'stack/font.woff2', 'stack/manifest.webmanifest', 'stack/icon-192.png', 'stack/icon-512.png',
  'aimant/', 'aimant/rules.js', 'aimant/font.woff2', 'aimant/manifest.webmanifest', 'aimant/icon-192.png', 'aimant/icon-512.png'];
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
