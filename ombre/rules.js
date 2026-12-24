// Un seul bouton : au sol on saute (un peu en arrière), en l'air on fonce pied en avant. Un coup = une manche.
export const TALL = 62, WALL = 165;
const G = 1500, JUMP = 620, DRIFT = -52, DIVE = 455, REST = .15;
export const fighter = side => ({ side, x: -side * 85, y: 0, vx: 0, vy: 0, mode: 'ground', rest: .25, idle: 0, fire: false, pow: null, cast: null, shield: 0 });
// fire : qui vient de toucher en pleine tête commence la manche suivante avec le pied de feu, plus rapide
// pow : le spécial en réserve de chacun, gardé d'une manche à l'autre. L'orbe en donne un autre à qui le touche.
export const POWERS = ['feu', 'bouclier', 'clone', 'meteore'];
export const duel = (fire = '', pow = {}, rng = Math.random) => ({ // a à gauche
  a: { ...fighter(1), fire: fire === 'a', pow: pow.a ?? null }, b: { ...fighter(-1), fire: fire === 'b', pow: pow.b ?? null }, t: 0, wall: WALL, over: null,
  orb: { kind: POWERS[Math.floor(rng() * 4)], x: (rng() - .5) * 50, y: 200, on: true }, shots: [], clones: [], waves: [], ev: [],
});
export function special(d, f) { // part après un court élan : le temps pour l'autre de réagir
  if (d.over || !f.pow || !['ground', 'air', 'kick'].includes(f.mode)) return null;
  const kind = f.pow; f.pow = null;
  if (kind === 'bouclier') { f.shield = 4; d.ev.push(['bouclier', f]); return kind; }
  f.mode = 'cast'; f.vx = 0; f.vy = 0; f.cast = { kind, t: kind === 'meteore' ? .34 : .26 }; d.ev.push(['elan', f]); return kind;
}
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
function release(d, f) {
  const { kind } = f.cast; f.cast = null; d.ev.push([kind, f]);
  if (kind === 'meteore') { f.mode = 'smash'; f.vy = -900; return; }
  f.mode = f.y > 0 ? 'air' : 'ground'; f.rest = REST;
  if (kind === 'feu') d.shots.push({ f, x: f.x + f.side * 18, y: f.y + 28, vx: f.side * 330 });
  if (kind === 'clone') d.clones.push({ ...fighter(f.side), f, x: f.x, y: f.y, mode: 'air', vx: DRIFT * f.side, vy: JUMP });
}
const inside = (o, x, y, m = 0) => Math.abs(x - o.x) < 18 + m && y > o.y - 4 - m && y < o.y + TALL + m;
export function step(d, dt) {
  if (d.over) return null;
  d.t += dt; d.wall = d.t < 2.5 ? WALL : Math.max(38, WALL - (d.t - 2.5) * 38); // au bout de 2,5 s, l'arène se referme
  const { a, b, orb } = d, foe = f => f === a ? b : a, blows = [];
  for (const f of [a, b]) {
    f.shield = Math.max(0, f.shield - dt);
    if (f.mode === 'ground') { f.rest -= dt; f.idle += dt; }
    else if (f.mode === 'cast') { if (f.cast.kind === 'meteore') f.y += (135 - f.y) * Math.min(1, dt * 14); if ((f.cast.t -= dt) <= 0) release(d, f); }
    else {
      if (f.mode === 'air' || f.mode === 'stun') f.vy -= G * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.y <= 0) { if (f.mode === 'smash') { d.waves.push({ f, x: f.x, r: 0 }); d.ev.push(['onde', f]); } f.y = 0; f.rest = f.mode === 'kick' ? REST : f.mode === 'smash' ? .4 : f.mode === 'stun' ? .3 : .02; f.mode = 'ground'; f.vx = f.vy = 0; f.idle = 0; }
    }
    f.x = Math.max(-d.wall, Math.min(d.wall, f.x));
  }
  // l'orbe descend au centre, le premier qui le touche l'emporte
  if (orb.on && d.t > .6) { orb.y = Math.max(62, orb.y - 150 * dt); for (const f of [a, b]) if (orb.on && inside(f, orb.x, orb.y, 10)) { orb.on = false; f.pow = orb.kind; d.ev.push(['orbe', f]); } }
  for (const f of [a, b]) {
    const hit = touch(f, foe(f)); if (hit) blows.push({ f, by: 'kick', head: hit === 'head' });
    if (f.mode === 'smash' && Math.abs(f.x - foe(f).x) < 28 && f.y < foe(f).y + TALL && f.y > foe(f).y - 10) blows.push({ f, by: 'meteore' });
  }
  d.shots = d.shots.filter(s => { s.x += s.vx * dt; if (inside(foe(s.f), s.x, s.y, 7)) { blows.push({ f: s.f, by: 'feu' }); return false; } return Math.abs(s.x) < d.wall + 25; });
  d.waves = d.waves.filter(w => { w.r += 420 * dt; const o = foe(w.f); if (o.y < 16 && Math.abs(o.x - w.x) < w.r && !w.done) { w.done = true; blows.push({ f: w.f, by: 'meteore' }); } return w.r < 115; });
  d.clones = d.clones.filter(c => {
    const o = foe(c.f), dy = c.y - o.y - 34;
    if (c.mode === 'air') { c.side = o.x > c.x ? 1 : -1; c.vy -= G * dt; if (c.vy < 200 && (Math.abs(Math.abs(o.x - c.x) - 15 - dy) < 14 || c.vy < 0 && Math.abs(o.x - c.x) - 15 > dy || c.vy < -300)) { c.mode = 'kick'; c.vx = c.side * Math.min(DIVE * 1.7, Math.max(0, Math.abs(o.x - c.x) - 15) * DIVE / Math.max(20, dy)); c.vy = -DIVE; d.ev.push(['kick', c]); } }
    c.x = Math.max(-d.wall, Math.min(d.wall, c.x + c.vx * dt)); c.y += c.vy * dt;
    if (touch(c, o)) { blows.push({ f: c.f, by: 'clone' }); return false; } return c.y > 0;
  });
  // un bouclier annule le coup et repousse celui qui frappe au contact
  const real = blows.filter(({ f, by }) => { const o = foe(f); if (!o.shield) return true; o.shield = .0001; d.ev.push(['pare', o]); if (by === 'kick' || by === 'meteore' && f.mode === 'smash') { f.mode = 'stun'; f.vx = -f.side * 170; f.vy = 300; } return false; });
  if (real.length) { const w = f => real.some(x => x.f === f), h = real[0]; return d.over = { win: w(a) && w(b) ? 'both' : w(a) ? 'a' : 'b', head: real.some(x => x.head), by: h.by }; }
  if (a.x > b.x - 4) for (const f of [a, b]) f.side = f.x < (a.x + b.x) / 2 ? 1 : -1; // ils se sont croisés : demi-tour
  else { a.side = 1; b.side = -1; }
  return null;
}
export const see = (me, foe) => ({ dx: Math.abs(foe.x - me.x), dy: me.y - foe.y, vy: me.vy, foe: foe.mode });

// --- mémoire de l'ombre : tes sauts et tes coups, avec la manche d'où ils viennent
export const memory = () => ({
  waits: [.5, .3, .7, .2].map(delay => ({ dx: 190, foe: 'ground', delay, n: 0 })),
  kicks: [[150, 120, 60], [130, 90, -200], [110, 60, -330], [170, 110, 0]].map(([dx, dy, vy]) => ({ dx, dy, vy, foe: 'ground', n: 0 })),
});
export function learn(mem, kind, s) { const l = mem[kind]; if (kind === 'kicks') { const i = l.findIndex(k => !k.n); if (i >= 0) l.splice(i, 1); } l.push(s); if (l.length > (kind === 'kicks' ? 40 : 24)) l.shift(); }
// réflexes de près, qu'elle garde toujours : sans eux, un joueur immobile ne serait jamais touché
const CLOSE = [[76, 95, -250], [55, 75, -330], [35, 58, -400]].map(([dx, dy, vy]) => ({ dx, dy, vy, foe: 'ground', n: 0 }));
const gap = (a, b) => Math.hypot((a.dx - b.dx) / 24, (a.dy - b.dy) / 24, (a.vy - b.vy) / 190) + (a.foe === b.foe ? 0 : .35);
export function shadow(rng = Math.random) { // copie : même attente au sol, mêmes occasions en l'air
  let wait = null, plan = [], late = [], hold = .5 + rng() * 1.6;
  const ready = (me, foe) => { // un spécial, elle le garde un peu puis attend le bon moment
    const dx = Math.abs(foe.x - me.x), low = foe.y < 40;
    return { feu: me.y < 40 && low, bouclier: foe.mode === 'kick' && dx < 130, clone: me.mode === 'ground', meteore: dx < 95 && low }[me.pow];
  };
  return (me, foe, mem, dt) => {
    late.push({ x: foe.x, y: foe.y, mode: foe.mode }); if (late.length > 9) late.shift(); // elle voit avec un léger retard, comme toi
    if (me.pow && (hold -= dt) <= 0 && ready(me, late[0])) { hold = .8 + rng(); return { cast: true }; }
    const s = see(me, late[0]);
    if (me.mode === 'ground') {
      if (me.rest > 0) return null;
      if (wait === null) { const near = [...mem.waits].sort((a, b) => Math.abs(a.dx - s.dx) + (a.foe !== s.foe) * 40 - Math.abs(b.dx - s.dx) - (b.foe !== s.foe) * 40).slice(0, 4); wait = near[Math.floor(rng() * near.length)].delay * (.85 + rng() * .3); plan = Array.from({ length: 9 }, () => mem.kicks[Math.floor(rng() * mem.kicks.length)]).concat(rng() < .35 ? CLOSE : []); }
      if ((wait -= dt) <= 0) { wait = null; return { act: press(me) }; }
    } else if (me.mode === 'air') { const k = plan.find(k => gap(k, s) < .8); if (k) { const act = press(me); return act && { act, from: k }; } }
    return null;
  };
}
