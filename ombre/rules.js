// Un seul bouton : au sol on saute (un peu en arrière), en l'air on fonce pied en avant. Un coup = une manche.
export const TALL = 62, WALL = 165;
const G = 1500, JUMP = 620, DRIFT = -52, DIVE = 455, REST = .15;
export const fighter = side => ({ side, x: -side * 85, y: 0, vx: 0, vy: 0, mode: 'ground', rest: .25, idle: 0, fire: false, kit: [], juice: 0, stolen: null, cast: null, shield: 0, turbo: 0, ice: 0, last: null });
// fire : qui vient de toucher en pleine tête commence la manche suivante avec le pied de feu, plus rapide
// Quatre combattants, trois pouvoirs chacun. Un pouvoir coûte une énergie ; l'orbe en rend une.
export const HEROES = { kenji: ['feu', 'dragon', 'meteore'], yuki: ['gel', 'bouclier', 'grele'], kage: ['clone', 'teleport', 'shuriken'], volta: ['eclair', 'turbo', 'aimant'] };
export const MAX = 3;
const side = (s, o = {}) => ({ ...fighter(s), kit: HEROES[o.hero ?? 'kenji'], juice: o.juice ?? 0, stolen: o.stolen ?? null });
export const duel = (fire = '', a, b, rng = Math.random) => ({ // a à gauche
  a: { ...side(1, a), fire: fire === 'a' }, b: { ...side(-1, b), fire: fire === 'b' }, t: 0, wall: WALL, over: null,
  orb: { x: (rng() - .5) * 50, y: 200, on: true }, shots: [], clones: [], waves: [], bolts: [], ev: [],
});
const CAST = { meteore: .34, feu: .34, clone: .26, gel: .22, dragon: .14, shuriken: .3, teleport: .14, grele: .2, eclair: .2, aimant: .2 };
export const has = (f, kind) => f.stolen === kind || f.juice > 0 && f.kit.includes(kind);
export function special(d, f, kind) { // part après un court élan : le temps pour l'autre de réagir
  if (d.over || !has(f, kind) || !['ground', 'air', 'kick'].includes(f.mode)) return null;
  f.loot = f.stolen === kind ? kind : null; if (f.loot) f.stolen = null; else f.juice--; // loot : pouvoir volé en cours d'usage
  f.last = { kind, t: d.t };
  if (kind === 'bouclier') { f.shield = 4; d.ev.push([kind, f]); return kind; }
  if (kind === 'turbo') { f.turbo = 4; d.ev.push([kind, f]); return kind; }
  f.mode = 'cast'; f.vx = 0; f.vy = 0; f.cast = { kind, t: CAST[kind] }; d.ev.push(['elan', f]); return kind;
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
  const { kind } = f.cast, o = f === d.a ? d.b : d.a, s = f.side; f.cast = null; d.ev.push([kind, f]);
  if (kind === 'meteore') { f.mode = 'smash'; f.vy = -900; return; }
  if (kind === 'dragon') { f.mode = 'rise'; f.vy = 720; f.vx = s * 120; return; }
  f.mode = f.y > 0 ? 'air' : 'ground'; f.rest = REST;
  const shot = (vx, vy = 0) => d.shots.push({ f, kind, x: f.x + s * 18, y: f.y + 30, vx: s * vx, vy });
  if (kind === 'feu') shot(300); if (kind === 'gel') shot(400);
  if (kind === 'shuriken') for (const vy of [0, 210]) shot(330, vy);
  if (kind === 'clone') d.clones.push({ ...fighter(s), f, x: f.x, y: f.y, mode: 'air', vx: DRIFT * s, vy: JUMP });
  if (kind === 'teleport') { const x = o.x + s * 72; f.x = Math.abs(x) < d.wall ? x : o.x - s * 72; f.y = 118; f.mode = 'air'; f.vy = 60; f.vx = 0; }
  if (kind === 'eclair') d.bolts.push({ f, kind, x: o.x, t: .6 });
  if (kind === 'grele') for (const [i, dx] of [0, -62, 62].entries()) d.bolts.push({ f, kind, x: o.x + dx, t: .5 + i * .16 });
  if (kind === 'aimant') d.pull = f;
}
const inside = (o, x, y, m = 0) => Math.abs(x - o.x) < 18 + m && y > o.y - 4 - m && y < o.y + TALL + m;
export function step(d, dt) {
  if (d.over) return null;
  d.t += dt; d.wall = d.t < 2.5 ? WALL : Math.max(38, WALL - (d.t - 2.5) * 38); // au bout de 2,5 s, l'arène se referme
  const { a, b, orb } = d, foe = f => f === a ? b : a, blows = [];
  for (const f of [a, b]) {
    f.shield = Math.max(0, f.shield - dt); f.turbo = Math.max(0, f.turbo - dt); const q = f.turbo ? dt * 1.45 : dt;
    if (f.mode === 'ice') { f.y = Math.max(0, f.y - 400 * dt); if ((f.ice -= dt) <= 0) { f.mode = f.y > 0 ? 'air' : 'ground'; f.vy = 0; f.rest = 0; } }
    else if (f.mode === 'ground') { f.rest -= q; f.idle += dt; }
    else if (f.mode === 'cast') { if (f.cast.kind === 'meteore') f.y += (135 - f.y) * Math.min(1, dt * 14); if ((f.cast.t -= dt) <= 0) release(d, f); }
    else {
      if (f.mode !== 'kick' && f.mode !== 'smash') f.vy -= G * q; if (f.mode === 'rise' && f.vy < 120) f.mode = 'air'; f.x += f.vx * q; f.y += f.vy * q;
      if (f.y <= 0) { if (f.mode === 'smash') { d.waves.push({ f, x: f.x, r: 0 }); d.ev.push(['onde', f]); } f.y = 0; f.rest = f.mode === 'kick' ? REST : f.mode === 'smash' ? .4 : f.mode === 'stun' ? .3 : .02; f.mode = 'ground'; f.vx = f.vy = 0; f.idle = 0; }
    }
    f.x = Math.max(-d.wall, Math.min(d.wall, f.x));
  }
  // l'orbe d'énergie descend au centre, le premier qui le touche l'emporte
  if (orb.on && d.t > .6) { orb.y = Math.max(62, orb.y - 150 * dt); for (const f of [a, b]) if (orb.on && inside(f, orb.x, orb.y, 10)) { orb.on = false; f.juice = Math.min(MAX, f.juice + 1); d.ev.push(['orbe', f]); } }
  for (const f of [a, b]) {
    const hit = touch(f, foe(f)); if (hit) blows.push({ f, by: 'kick', head: hit === 'head' });
    if (f.mode === 'smash' && Math.abs(f.x - foe(f).x) < 28 && f.y < foe(f).y + TALL && f.y > foe(f).y - 10) blows.push({ f, by: 'meteore' });
    if (f.mode === 'rise' && Math.abs(f.x - foe(f).x) < 34 && f.y + TALL > foe(f).y - 8 && f.y < foe(f).y + TALL) blows.push({ f, by: 'dragon' });
  }
  if (d.pull) { blows.push({ f: d.pull, by: 'aimant' }); d.pull = null; }
  d.shots = d.shots.filter(s => { s.x += s.vx * dt; s.y += s.vy * dt; if (inside(foe(s.f), s.x, s.y, s.kind === 'shuriken' ? 3 : 7)) { blows.push({ f: s.f, by: s.kind }); return false; } return Math.abs(s.x) < d.wall + 25; });
  // éclair et grêle : une marque au sol, puis ça tombe
  d.bolts = d.bolts.filter(q => { const t = q.t; if ((q.t -= dt) <= 0) { if (t > 0) { d.ev.push(['impact', q.f, q]); if (Math.abs(foe(q.f).x - q.x) < (q.kind === 'grele' ? 15 : 17)) blows.push({ f: q.f, by: q.kind }); } } return q.t > -.18; });
  d.waves = d.waves.filter(w => { w.r += 420 * dt; const o = foe(w.f); if (o.y < 16 && Math.abs(o.x - w.x) < w.r && !w.done) { w.done = true; blows.push({ f: w.f, by: 'meteore' }); } return w.r < 115; });
  d.clones = d.clones.filter(c => {
    const o = foe(c.f), dy = c.y - o.y - 34;
    if (c.mode === 'air') { c.side = o.x > c.x ? 1 : -1; c.vy -= G * dt; if (c.vy < 200 && (Math.abs(Math.abs(o.x - c.x) - 15 - dy) < 14 || c.vy < 0 && Math.abs(o.x - c.x) - 15 > dy || c.vy < -300)) { c.mode = 'kick'; c.vx = c.side * Math.min(DIVE * 1.7, Math.max(0, Math.abs(o.x - c.x) - 15) * DIVE / Math.max(20, dy)); c.vy = -DIVE; d.ev.push(['kick', c]); } }
    c.x = Math.max(-d.wall, Math.min(d.wall, c.x + c.vx * dt)); c.y += c.vy * dt;
    if (touch(c, o)) { blows.push({ f: c.f, by: 'clone' }); return false; } return c.y > 0;
  });
  // un bouclier annule le coup et repousse celui qui frappe au contact
  const real = blows.filter(({ f, by }) => { const o = foe(f); if (!o.shield) return true; o.shield = .0001; d.ev.push(['pare', o]); if (['kick', 'smash', 'rise'].includes(f.mode) && ['kick', 'meteore', 'dragon'].includes(by)) { f.mode = 'stun'; f.vx = -f.side * 170; f.vy = 300; } return false; });
  for (const { f, by } of real) { // ceux qui ne mettent pas KO, mais ouvrent la porte
    const o = foe(f); if (by === 'gel') { o.mode = 'ice'; o.ice = 1.15; o.cast = null; o.vx = o.vy = 0; d.ev.push(['glace', o]); }
    if (by === 'aimant') { o.mode = 'stun'; o.cast = null; o.vx = (f.x + f.side * 62 - o.x) / .36; o.vy = 270; }
  }
  const ko = real.filter(x => x.by !== 'gel' && x.by !== 'aimant');
  if (ko.length) {
    const w = f => ko.some(x => x.f === f), { f, by } = ko[0], used = by !== 'kick' ? by : f.last && d.t - f.last.t < 2.2 ? f.last.kind : null; // used : le pouvoir qui a fait gagner, même s'il a seulement préparé le coup
    return d.over = { win: w(a) && w(b) ? 'both' : w(a) ? 'a' : 'b', head: ko.some(x => x.head), by, used };
  }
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
  let wait = null, plan = [], late = [], hold = 1.2 + rng() * 2.2;
  const ready = (k, me, foe) => { // une énergie, elle la garde un peu puis attend le bon moment
    const dx = Math.abs(foe.x - me.x), low = foe.y < 40, flat = me.y < 40;
    return { feu: flat && low, gel: flat && low, shuriken: flat && dx > 50, bouclier: foe.mode === 'kick' && dx < 130, clone: flat, meteore: dx < 95 && low, dragon: dx < 55 && foe.y > me.y - 20, grele: low, eclair: low, teleport: flat && dx > 50, turbo: flat, aimant: flat && dx > 60 }[k];
  };
  let hunt = 0, age = 0;
  return (me, foe, mem, dt) => {
    age += dt; late.push({ x: foe.x, y: foe.y, mode: foe.mode }); if (late.length > 9) late.shift(); // elle voit avec un léger retard, comme toi
    if ((me.stolen || me.juice) && (hold -= dt) <= 0) { const k = [me.stolen, ...me.kit].filter(k => k && has(me, k) && ready(k, me, late[0])); if (k.length) { hold = 1.8 + rng() * 2; const kind = me.stolen && k[0] === me.stolen ? k[0] : k[Math.floor(rng() * k.length)]; if (['gel', 'aimant', 'teleport'].includes(kind)) hunt = 1.7; return { cast: kind }; } }
    if ((hunt -= dt) > 0) { // après un gel, un aimant ou une téléportation : elle enchaîne
      if (me.mode === 'ground' && me.rest <= 0 && (foe.mode === 'ice' || foe.mode === 'stun')) return { act: press(me) };
      if (me.mode === 'air' && me.vy < 150 && Math.abs(Math.abs(foe.x - me.x) - 15 - (me.y - foe.y - 34)) < 14) return { act: press(me) };
    }
    const s = see(me, late[0]);
    if (me.mode === 'ground') {
      if (me.rest > 0) return null;
      if (wait === null) { const near = [...mem.waits].sort((a, b) => Math.abs(a.dx - s.dx) + (a.foe !== s.foe) * 40 - Math.abs(b.dx - s.dx) - (b.foe !== s.foe) * 40).slice(0, 4); wait = near[Math.floor(rng() * near.length)].delay * (.85 + rng() * .3); plan = Array.from({ length: 9 }, () => mem.kicks[Math.floor(rng() * mem.kicks.length)]).concat(rng() < (age > 8 ? 1 : .35) ? CLOSE : []); }
      if ((wait -= dt) <= 0) { wait = null; return { act: press(me) }; }
    } else if (me.mode === 'air') { const k = plan.find(k => gap(k, s) < .8); if (k) { const act = press(me); return act && { act, from: k }; } }
    return null;
  };
}
