// Ce que Bulle et Range-moi ça partagent : réglages, son, partage, dessin.
export const $ = id => document.getElementById(id);
export const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export const rnd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

export function storage(prefix) {
  return {
    get(k, d) { try { return JSON.parse(localStorage.getItem(prefix + ':' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(prefix + ':' + k, JSON.stringify(v)); } catch { /* stockage bloqué : on joue sans record */ } },
  };
}
export function options(store, onChange) {
  $('sound').checked = store.get('sound', true);
  $('calm').checked = store.get('calm', matchMedia('(prefers-reduced-motion:reduce)').matches);
  $('opts').addEventListener('change', e => {
    if (e.target.id === 'calm' && e.target.checked) $('sound').checked = false;
    store.set('sound', $('sound').checked); store.set('calm', $('calm').checked);
    onChange();
  });
}
// Enregistre le score (record et dernier) et renvoie { best, record }
export function record(store, score) {
  const key = 'best' + ($('calm').checked ? ':calme' : ''), best = store.get(key, 0);
  if (score > best) store.set(key, score);
  if (score) store.set('last', score);
  return { best, record: score > best };
}
export const best = store => store.get('best' + ($('calm').checked ? ':calme' : ''), 0);

let ac;
export function audio() { try { ac ??= new AudioContext(); ac.resume(); } catch { ac = null; /* pas de son */ } return ac; }
export const audible = () => ac && $('sound').checked;
export function tone(freq, to = freq, len = .12, type = 'triangle', vol = .2) {
  if (!audible()) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
let noise;
export function bang(len = .16, vol = .4, cut = 2600) { // un vrai « pan » : du bruit filtré
  if (!audible()) return;
  if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  n.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(200, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  n.connect(f).connect(g).connect(ac.destination); n.start(t); n.stop(t + len);
}
export const buzz = p => { if (!$('calm').checked) navigator.vibrate?.(p); };

export function sharing(text) {
  const b = $('share');
  b.hidden = false; b.textContent = 'Partager';
  b.onclick = async () => {
    const url = location.origin + location.pathname;
    try { if (navigator.share) return await navigator.share({ text, url }); }
    catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Copié !'; }
    catch { b.textContent = 'Partage bloqué'; }
  };
}

// Dessin : toutes les fonctions prennent le contexte du canvas #c
export const ctx = $('c').getContext('2d');
export const view = { W: 0, H: 0, s: 1 };
export function size() {
  const d = Math.min(devicePixelRatio, 2), W = innerWidth, H = innerHeight;
  Object.assign(view, { W, H, s: Math.min(W / 360, H / 640) });
  $('c').width = W * d; $('c').height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', size); size();
export const disc = (x, y, r, ry = r) => { ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, 7); ctx.fill(); };
export const poly = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); };
export const box = (x, y, w, h, r = 0) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };

// Éclats et textes flottants, en pixels
let bits = [], texts = [];
export function burst(x, y, colors, n, v) {
  if ($('calm').checked) n = Math.min(n, 5);
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, k = v * (.4 + Math.random()) * view.s; bits.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, r: (3 + Math.random() * 5) * view.s, c: colors[i % colors.length], t: 0 }); }
}
export const float = (text, x, y, color, px, life = 1.1) => texts.push({ text, x, y, color, px, life, t: 0 });
export const clearTexts = () => { texts = []; };
export function effects(dt, font, outline) {
  bits = bits.filter(b => { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; ctx.globalAlpha = Math.max(0, 1 - b.t * 1.6); ctx.fillStyle = b.c; disc(b.x, b.y, b.r); return b.t < .6; });
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = outline;
  texts = texts.filter(o => {
    o.t += dt; o.y -= 30 * view.s * dt; ctx.globalAlpha = Math.max(0, Math.min(1, (o.life - o.t) * 4));
    ctx.font = `${o.px * view.s}px ${font}`; ctx.lineWidth = 7 * view.s; ctx.fillStyle = o.color;
    ctx.strokeText(o.text, o.x, o.y); ctx.fillText(o.text, o.x, o.y);
    return o.t < o.life;
  });
  ctx.globalAlpha = 1;
}
