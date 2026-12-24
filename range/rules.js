// Moteur pur de Range-moi ça : trois cartons, un critère qui change, et un sol qui ne doit pas déborder.
export const OBJECTS = ['chaussette', 'tasse', 'livre', 'ballon', 'crayon', 'voiture'];
export const COLORS = { rouge: '#ff6251', bleu: '#2f7de1', jaune: '#ffc62e', vert: '#1f9d68' };
const TRIOS = [['rouge', 'bleu', 'jaune'], ['vert', 'bleu', 'jaune']]; // jamais rouge et vert ensemble (daltonisme)
export const MAX = 14;

const pick = (w, a) => a[Math.floor(w.rng() * a.length)];
function trio(w, a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(w.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 3); }

export function world(rng = Math.random, calm = false) {
  const w = { rng, calm, id: 0, level: -1, score: 0, combo: 0, items: [], over: false };
  room(w);
  return w;
}
function room(w) { // nouveau carton, nouveau critère
  w.level++; w.done = 0; w.goal = Math.min(24, 10 + w.level * 2);
  w.by = w.level % 2 ? 'object' : 'color';
  w.objects = trio(w, OBJECTS); w.colors = trio(w, TRIOS[Math.floor(w.level / 2) % 2]);
  w.boxes = w.by === 'color' ? w.colors : w.objects;
  w.items = []; w.wait = w.level ? 1.1 : .3; w.burst = 4;
}
const spawn = w => { const i = { id: w.id++, object: pick(w, w.objects), color: pick(w, w.colors) }; w.items.push(i); return i; };

export function step(w, dt) {
  const out = [];
  if (w.over || (w.calm && w.items.length >= 8)) return out; // mode calme : ça ne déborde jamais
  if ((w.wait -= dt) > 0) return out;
  out.push({ type: 'fall', item: spawn(w) });
  w.wait = w.burst-- > 0 ? .12 : Math.max(.42, 1.15 * .92 ** w.level) * (w.calm ? 1.5 : 1);
  if (w.items.length >= MAX) { w.over = true; out.push({ type: 'over' }); }
  return out;
}
export function sort(w, item, box) {
  if (item[w.by] !== w.boxes[box]) { w.combo = 0; return [{ type: 'wrong', item }]; }
  w.items = w.items.filter(i => i !== item);
  const points = 10 + Math.min(20, w.combo++);
  w.score += points;
  const out = [{ type: 'right', item, box, points }];
  if (++w.done >= w.goal) { // carton plein : ce qui traîne encore se range tout seul
    const left = w.items, bonus = 50 + left.length * 5;
    w.score += bonus; room(w);
    out.push({ type: 'room', left, bonus });
  }
  return out;
}
