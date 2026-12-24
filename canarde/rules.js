// Moteur pur de Canarde ! : trois rangées défilent, une commande dit quoi abattre.
export const ANIMALS = ['canard', 'lapin', 'cochon'];
export const COLORS = { rouge: ['#ee3b33', 'rouge'], bleu: ['#3f8cff', 'bleue'], jaune: ['#ffc928', 'jaune'], blanc: ['#ffffff', 'blanche'] };
export const EXTRAS = ['chapeau', 'lunettes'];
export const ROWS = [{ dir: 1, v: 62 }, { dir: -1, v: 74 }, { dir: 1, v: 86 }], EDGE = 225, GAP = 104;
export const START = 30, CAP = 40, PENALTY = 3;
const NAMES = Object.keys(COLORS);
const pick = (w, a) => a[Math.floor(w.rng() * a.length)];
export const multiplier = combo => Math.min(5, 1 + Math.floor(combo / 5));

// Une commande est un portrait partiel { animal, color, extra }, une quantité, et parfois une interdiction
export const matches = (o, t) => t.gold || (o.not
  ? t[o.key] !== o[o.key]
  : ['animal', 'color', 'extra'].every(k => !o[k] || o[k] === t[k]));

export function phrase(o) {
  const n = o.count, s = n > 1 ? 's' : '';
  if (o.not) return `${n} cible${s}, mais ${o.key === 'animal' ? `pas de ${o.animal}` : `pas de ${o.color}`}`;
  const color = o.color ? ` ${o.animal ? o.color : COLORS[o.color][1]}${s}` : '';
  return `${n} ${o.animal ?? 'cible'}${s}${color}${o.extra ? ` à ${o.extra}` : ''}`;
}
const FORMS = [ // niveau d'arrivée, critères
  [0, ['color']], [0, ['animal']], [3, ['animal', 'color']], [5, ['extra']], [7, ['animal', 'extra']], [9, 'not'], [11, ['color', 'extra']], [14, ['animal', 'color', 'extra']],
];
function order(w) {
  const fresh = FORMS.find(f => f[0] === w.level && w.level), open = FORMS.filter(f => f[0] <= w.level);
  let o, text;
  do {
    const form = (fresh ?? pick(w, open))[1];
    o = { count: 1 + Math.floor(w.rng() * Math.min(3, 1 + w.level / 4)) };
    const all = { animal: pick(w, ANIMALS), color: pick(w, NAMES), extra: pick(w, EXTRAS) };
    if (form === 'not') { o.not = true; o.key = w.rng() < .5 ? 'animal' : 'color'; o[o.key] = all[o.key]; o.count++; }
    else for (const k of form) o[k] = all[k];
    text = phrase(o);
  } while (text === w.order?.text);
  o.text = text; o.done = 0; w.order = o;
}

export function world(rng = Math.random, calm = false) {
  const w = { rng, calm, t: 0, time: START, level: 0, score: 0, combo: 0, id: 0, targets: [], next: [84, 59, 34], golden: 12, over: false };
  order(w);
  // rangées déjà pleines au départ ; next tient compte de la dernière posée
  for (let r = 0; r < 3; r++) for (let x = -EDGE + 20 + r * 25; x < EDGE; x += GAP) add(w, r, ROWS[r].dir * x);
  return w;
}
function add(w, row, x) {
  const t = { id: w.id++, row, x, animal: pick(w, ANIMALS), color: pick(w, NAMES), extra: w.level < 3 || w.rng() < .45 ? null : pick(w, EXTRAS) };
  const o = w.order, ready = w.targets.filter(q => matches(o, q) && q.x * ROWS[q.row].dir < 60).length;
  // la commande doit toujours être faisable : on glisse une bonne cible s'il en manque
  if (!o.not && !matches(o, t) && (ready < o.count - o.done || w.rng() < .12)) for (const k of ['animal', 'color', 'extra']) if (o[k]) t[k] = o[k];
  w.targets.push(t);
}
export const speed = w => Math.min(1.9, 1 + w.level * .035) * (w.calm ? .7 : 1);

export function step(w, dt) {
  const out = [];
  if (w.over) return out;
  w.t += dt;
  const k = speed(w);
  for (const t of w.targets) t.x += ROWS[t.row].dir * ROWS[t.row].v * k * (t.gold ? 2.1 : 1) * dt;
  w.targets = w.targets.filter(t => t.x * ROWS[t.row].dir < EDGE);
  ROWS.forEach((r, i) => { if ((w.next[i] -= r.v * k * dt) <= 0) { w.next[i] += GAP; add(w, i, -r.dir * EDGE); } });
  if ((w.golden -= dt) <= 0) { // le canard doré : toujours bon à prendre
    w.golden = 14 + w.rng() * 8;
    w.targets.push({ id: w.id++, row: 0, x: -EDGE, animal: 'canard', color: 'jaune', extra: null, gold: true }); out.push({ type: 'gold' });
  }
  w.time -= dt * (w.calm ? .5 : 1);
  if (w.time <= 0) { w.time = 0; w.over = true; out.push({ type: 'over' }); }
  return out;
}

export function shoot(w, id = null) {
  if (w.over) return [];
  const t = w.targets.find(t => t.id === id), out = [{ type: 'shot' }];
  if (!t) { w.combo = 0; out.push({ type: 'miss' }); return out; }
  w.targets = w.targets.filter(o => o !== t);
  if (t.gold) { w.time = Math.min(CAP, w.time + 4); w.score += 500; out.push({ type: 'golden', target: t }); return out; }
  if (!matches(w.order, t)) {
    w.combo = 0; w.time = Math.max(0, w.time - PENALTY); out.push({ type: 'wrong', target: t });
    return out;
  }
  const points = 100 * multiplier(w.combo++);
  w.score += points; out.push({ type: 'hit', target: t, points });
  if (++w.order.done >= w.order.count) {
    const bonus = Math.max(.6, 2.9 - w.level * .08) + (w.order.count - 1) * .5;
    w.time = Math.min(CAP, w.time + bonus); w.level++; w.score += 100;
    order(w); out.push({ type: 'order', bonus });
  }
  return out;
}
