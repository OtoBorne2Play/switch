// Un seul bouton : au sol on saute (un peu en arrière), en l'air on fonce pied en avant. Un coup = une manche.
export const TALL = 62, WALL = 165;
const G = 1500, JUMP = 620, DRIFT = -52, DIVE = 455, REST = .15;
export const fighter = side => ({ side, x: -side * 85, y: 0, vx: 0, vy: 0, mode: 'ground', rest: .25, idle: 0, fire: false });
// fire : qui vient de toucher en pleine tête commence la manche suivante avec le pied de feu, plus rapide
export const duel = (fire = '') => ({ a: { ...fighter(1), fire: fire === 'a' }, b: { ...fighter(-1), fire: fire === 'b' }, t: 0, wall: WALL, over: null }); // a à gauche
export function press(f) {
  if (f.mode === 'ground' && f.rest <= 0) { f.mode = 'air'; f.vy = JUMP; f.vx = DRIFT * f.side; return 'jump'; }
  if (f.mode === 'air' && f.y > 18) { f.mode = 'kick'; const v = DIVE * (f.fire ? 1.35 : 1); f.vx = v * f.side; f.vy = -v; return 'kick'; }
  return null;
}
function touch(k, o) { // le pied de k touche-t-il o ?
  if (k.mode !== 'kick') return null;
  const x = k.x + k.side * 15, y = k.y + 4;
  return Math.abs(x - o.x) < 18 && y > o.y - 4 && y < o.y + TALL ? (y > o.y + 44 ? 'head' : 'body') : null;
}
export function step(d, dt) {
  if (d.over) return null;
  d.t += dt; d.wall = d.t < 2.5 ? WALL : Math.max(38, WALL - (d.t - 2.5) * 38); // au bout de 2,5 s, l'arène se referme
  for (const f of [d.a, d.b]) {
    if (f.mode === 'ground') { f.rest -= dt; f.idle += dt; }
    else { if (f.mode === 'air') f.vy -= G * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y <= 0) { f.y = 0; f.rest = f.mode === 'kick' ? REST : .02; f.mode = 'ground'; f.vx = f.vy = 0; f.idle = 0; } }
    f.x = Math.max(-d.wall, Math.min(d.wall, f.x));
  }
  const ha = touch(d.a, d.b), hb = touch(d.b, d.a);
  if (ha || hb) return d.over = { win: ha && hb ? 'both' : ha ? 'a' : 'b', head: ha === 'head' || hb === 'head' };
  if (d.a.x > d.b.x - 4) for (const f of [d.a, d.b]) f.side = f.x < (d.a.x + d.b.x) / 2 ? 1 : -1; // ils se sont croisés : demi-tour
  else { d.a.side = 1; d.b.side = -1; }
  return null;
}
export const see = (me, foe) => ({ dx: Math.abs(foe.x - me.x), dy: me.y - foe.y, vy: me.vy, foe: foe.mode });

// --- mémoire de l'ombre : tes sauts et tes coups, avec la manche d'où ils viennent
export const memory = () => ({
  waits: [.5, .3, .7, .2].map(delay => ({ dx: 190, foe: 'ground', delay, n: 0 })),
  kicks: [[150, 120, 60], [130, 90, -200], [110, 60, -330], [170, 110, 0]].map(([dx, dy, vy]) => ({ dx, dy, vy, foe: 'ground', n: 0 })),
});
export function learn(mem, kind, s) { const l = mem[kind]; l.push(s); if (l.length > (kind === 'kicks' ? 40 : 24)) l.shift(); }
// réflexes de près, qu'elle garde toujours : sans eux, un joueur immobile ne serait jamais touché
const CLOSE = [[76, 95, -250], [55, 75, -330], [35, 58, -400]].map(([dx, dy, vy]) => ({ dx, dy, vy, foe: 'ground', n: 0 }));
const gap = (a, b) => Math.hypot((a.dx - b.dx) / 24, (a.dy - b.dy) / 24, (a.vy - b.vy) / 190) + (a.foe === b.foe ? 0 : .35);
export function shadow(rng = Math.random) { // copie : même attente au sol, mêmes occasions en l'air
  let wait = null, plan = [], late = [];
  return (me, foe, mem, dt) => {
    late.push({ x: foe.x, y: foe.y, mode: foe.mode }); if (late.length > 9) late.shift(); // elle voit avec un léger retard, comme toi
    const s = see(me, late[0]);
    if (me.mode === 'ground') {
      if (me.rest > 0) return null;
      if (wait === null) { const near = [...mem.waits].sort((a, b) => Math.abs(a.dx - s.dx) + (a.foe !== s.foe) * 40 - Math.abs(b.dx - s.dx) - (b.foe !== s.foe) * 40).slice(0, 4); wait = near[Math.floor(rng() * near.length)].delay * (.85 + rng() * .3); plan = Array.from({ length: 9 }, () => mem.kicks[Math.floor(rng() * mem.kicks.length)]).concat(rng() < .5 ? CLOSE : []); }
      if ((wait -= dt) <= 0) { wait = null; return { act: press(me) }; }
    } else if (me.mode === 'air') { const k = plan.find(k => gap(k, s) < .8); if (k) { const act = press(me); return act && { act, from: k }; } }
    return null;
  };
}
