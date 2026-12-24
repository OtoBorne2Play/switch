// Moteur pur de Bulle : 10 secondes, on gonfle, on lâche avant que ça éclate.
export const ANIMALS = { // vitesse de gonflage, limites possibles (1 = grosse bulle)
  lapin:      { rate: 1.1, limit: [.5, .85] },
  chat:       { rate: .75, limit: [.65, 1] },
  ours:       { rate: .95, limit: [.95, 1.3] },
  grenouille: { rate: .85, limit: [.4, 1.3] }, // l'imprévisible : il faut regarder sa tête
};
const NAMES = Object.keys(ANIMALS);
export const TELL = .6, PERFECT = .88; // part de la limite où l'animal commence à paniquer, puis « pile poil »

export function next(w) {
  w.animal = NAMES.filter(n => n !== w.animal)[Math.floor(w.rng() * (w.animal ? 3 : 4))];
  const [a, b] = ANIMALS[w.animal].limit;
  w.limit = a + w.rng() * (b - a);
  w.size = 0; w.phase = 'idle';
}
export function world(rng = Math.random, calm = false) {
  const w = { rng, calm, left: 10, score: 0, armed: true, swap: 0, over: false };
  next(w);
  return w;
}
export const stress = w => w.phase === 'blow' ? Math.max(0, (w.size / w.limit - TELL) / (1 - TELL)) : 0;

export function step(w, dt, held) {
  const out = [];
  if (w.over) return out;
  if (w.calm) dt *= .75;
  if (!held) w.armed = true;
  if (w.phase === 'swap') { if ((w.swap -= dt) <= 0) { next(w); out.push({ type: 'next' }); } }
  else if (w.phase === 'idle' && held && w.armed) { w.phase = 'blow'; w.armed = false; }
  else if (w.phase === 'blow') {
    if (held) w.size += ANIMALS[w.animal].rate * dt;
    if (w.size >= w.limit) {
      out.push({ type: 'pop', size: w.size }); w.phase = 'swap'; w.swap = .7;
    } else if (!held || w.left <= dt) {
      const perfect = w.size >= w.limit * PERFECT, points = Math.round(w.size ** 2 * 100) * (perfect ? 2 : 1);
      w.score += points;
      if (perfect) w.left += 1;
      out.push({ type: 'bank', points, perfect, size: w.size }); w.phase = 'swap'; w.swap = .28;
    }
  }
  if ((w.left -= dt) <= 0) { w.left = 0; w.over = true; out.push({ type: 'over' }); }
  return out;
}
