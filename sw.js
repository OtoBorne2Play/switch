// Hors ligne : on sert le cache tout de suite et on le rafraîchit derrière.
// Une mise à jour apparaît donc au lancement suivant ; on contourne le cache du navigateur, qui la retarderait.
const GAMES = ['switch', 'stack', 'aimant', 'bulle', 'range', 'planque', 'canarde', 'ombre', 'boum'];
const FILES = ['', 'rules.js', 'font.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].flatMap(f => GAMES.map(g => `${g}/${f}`))
  .concat('./', 'maison.js', 'commun.js', 'commun.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png');
self.addEventListener('install', e => e.waitUntil(caches.open('switch').then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open('switch').then(async c => {
    const old = await c.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return old;
  }));
});
