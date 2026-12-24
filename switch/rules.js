// Les mini-défis. Fonctions pures : même graine + même tour = même défi (utile au défi du jour).
// Pour en ajouter un : une fonction de plus dans TYPES. Rien d'autre à toucher.
export const COLORS = {
  rouge: { hex: '#e0302a', f: 'rouge' },
  bleu: { hex: '#1f49d6', f: 'bleue' },
  jaune: { hex: '#ffd21f', f: 'jaune' },
  blanc: { hex: '#ffffff', f: 'blanche' },
};
const NAMES = Object.keys(COLORS);
const SHAPES = ['rond', 'carré', 'triangle', 'losange'];
const DIRS = ['haut', 'droite', 'bas', 'gauche'];
const TOWARD = { haut: 'vers le haut', droite: 'à droite', bas: 'vers le bas', gauche: 'à gauche' };

function rand(a) { // mulberry32
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const int = (r, n) => Math.floor(r() * n);
const pick = (r, a) => a[int(r, a.length)];
function shuffle(r, a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = int(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Ordre = ordre d'apparition dans une partie.
export const TYPES = {
  couleur(r) {
    const c = pick(r, NAMES), s = pick(r, SHAPES);
    return { ask: `Tape le ${c}`, items: shuffle(r, NAMES).map(color => ({ color, shape: s, ok: color === c })) };
  },
  glisse(r) {
    const d = pick(r, DIRS);
    return { mode: 'swipe', ask: `Glisse ${TOWARD[d]}`, arrow: d, dir: d };
  },
  taille(r) {
    const c = pick(r, NAMES), s = pick(r, SHAPES), big = r() < .5, sizes = [.45, .62, .8, 1];
    return { ask: big ? 'Tape le plus grand' : 'Tape le plus petit',
      items: shuffle(r, sizes).map(size => ({ color: c, shape: s, size, ok: size === (big ? 1 : .45) })) };
  },
  forme(r) {
    const s = pick(r, SHAPES), cs = shuffle(r, NAMES);
    return { ask: `Tape le ${s}`, items: shuffle(r, SHAPES).map((shape, i) => ({ color: cs[i], shape, ok: shape === s })) };
  },
  rien(r) {
    return { mode: 'wait', time: .6, ask: 'Ne touche à rien', items: [{ color: pick(r, NAMES), shape: 'rond', label: pick(r, ['Tape !', 'Ici !', 'Vite !']) }] };
  },
  sauf(r) {
    const c = pick(r, NAMES), other = shuffle(r, NAMES.filter(x => x !== c));
    return { ask: `Tape, mais pas le ${c}`,
      items: shuffle(r, [c, c, c, other[0]]).map(color => ({ color, shape: pick(r, SHAPES), ok: color !== c })) };
  },
  compte(r) {
    const need = 2 + int(r, 4);
    return { mode: 'count', time: 1.3, need, ask: `Tape ${need} fois`, items: [{ color: pick(r, NAMES), shape: 'rond', label: '' }] };
  },
  oppose(r) {
    const i = int(r, 4);
    return { mode: 'swipe', time: 1.1, ask: 'Glisse à l’opposé', arrow: DIRS[i], dir: DIRS[(i + 2) % 4] };
  },
  intrus(r) {
    const [a, b] = shuffle(r, NAMES), [s, t] = shuffle(r, SHAPES), at = int(r, 9), byColor = r() < .5;
    return { time: 1.2, ask: 'Trouve l’intrus', items: Array.from({ length: 9 }, (_, i) => ({
      color: i === at && byColor ? b : a, shape: i === at && !byColor ? t : s, ok: i === at })) };
  },
  nombre(r) {
    const big = r() < .5, ns = new Set();
    while (ns.size < 4) ns.add(1 + int(r, 99));
    const best = Math[big ? 'max' : 'min'](...ns);
    return { time: 1.2, ask: big ? 'Le plus grand nombre' : 'Le plus petit nombre',
      items: [...ns].map(v => ({ color: pick(r, NAMES), shape: 'carré', label: String(v), ok: v === best })) };
  },
  suite(r) {
    return { mode: 'seq', time: 1.6, ask: 'Tape 1, 2, 3, 4',
      items: shuffle(r, [1, 2, 3, 4]).map(v => ({ color: pick(r, NAMES), shape: 'rond', label: String(v), order: v })) };
  },
  piege(r) { // effet Stroop : chaque mot est peint dans une autre couleur
    const words = shuffle(r, NAMES), k = 1 + int(r, 3), c = pick(r, NAMES), byWord = r() < .5;
    return { time: 1.35, ask: byWord ? `Le mot « ${c} »` : `La couleur ${COLORS[c].f}`,
      items: words.map((label, i) => {
        const color = words[(i + k) % 4];
        return { color, label, shape: 'carré', ok: (byWord ? label : color) === c };
      }) };
  },
};
const ORDER = Object.keys(TYPES);

// Les twists se posent par-dessus une règle déjà connue : { à partir du tour, défis compatibles }
export const TWISTS = {
  noir: { from: 6, fits: r => r.mode === 'tap' },                       // la lumière s'éteint
  oubli: { from: 11, fits: () => true },                                // la consigne s'efface
  bouge: { from: 15, fits: r => r.mode === 'tap' || r.mode === 'seq' }, // les boutons tournent
};
const BONUS_EVERY = 15; // tours 10, 25, 40… : jamais sur l'arrivée d'une nouvelle règle

export function makeRound(n, seed, prev) {
  const r = rand((seed + Math.imul(n + 1, 0x9e3779b1)) | 0);
  if (n % BONUS_EVERY === 10) return { type: 'bonus', mode: 'bonus', items: [], ask: 'Tape partout !' };
  const open = 4 + Math.floor(n / 3); // une nouvelle règle tous les 3 tours, jouée tout de suite
  const isNew = n > 0 && n % 3 === 0 && open <= ORDER.length;
  const type = isNew
    ? ORDER[open - 1]
    : pick(r, ORDER.slice(0, open).filter(t => t !== prev));
  const round = { type, mode: 'tap', time: 1, items: [], ...TYPES[type](r) };
  const fits = Object.keys(TWISTS).filter(t => n >= TWISTS[t].from && TWISTS[t].fits(round));
  if (!isNew && fits.length && r() < (n < 24 ? .4 : .6)) round.twist = pick(r, fits);
  return round;
}

export const duration = (n, round, calm) => round.mode === 'bonus' ? 3000 :
  Math.max(1200, 3400 * .97 ** n) * round.time * (calm && round.mode !== 'wait' ? 1.6 : 1);
export const multiplier = combo => Math.min(5, 1 + Math.floor(combo / 5));
