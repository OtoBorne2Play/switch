// En ligne : toujours la dernière version. Sans réseau, ou s'il traîne plus de 3 s : la copie gardée.
// Images et polices viennent de la copie d'abord, elles se rafraîchissent derrière.
const GAMES = ['switch', 'stack', 'aimant', 'bulle', 'range', 'planque', 'canarde', 'ombre', 'boum'];
const FILES = ['', 'rules.js', 'font.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].flatMap(f => GAMES.map(g => `${g}/${f}`))
  .concat('./', 'maison.js', 'commun.js', 'commun.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png');
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open('switch').then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open('switch').then(async c => {
    const old = await c.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return fresh;
    const safe = fresh.then(r => r.ok ? r : old, () => old); e.waitUntil(safe);
    return /\.(png|woff2)$/.test(e.request.url) ? old : Promise.race([safe, new Promise(r => setTimeout(r, 3000, old))]);
  }));
});
