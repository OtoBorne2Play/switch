import assert from 'node:assert/strict';
import { duel, step, press, special, POWERS, see, memory, learn, shadow } from './rules.js';
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
// un joueur : attend, saute, puis fonce quand il croit viser juste (erreur et retard selon le niveau)
function human(r, { err, lag, slow }) { let w = null, e = 0, buf = []; return (me, foe, d) => {
  if (me.mode === 'ground' && me.rest <= 0 && d.shots.some(s => s.f !== me && Math.abs(s.x - me.x) < 110) && r() < .02 + 6 / err / lag * 4) return true;
  buf.push({ ...foe }); if (buf.length > lag) buf.shift(); const f = buf[0];
  if (me.mode === 'ground') { if (me.rest > 0) return false; if (w === null) { w = slow * (.3 + r() * 1.4); e = (r() - .5) * err; } if ((w -= 1 / 60) <= 0) { w = null; return true; } return false; }
  if (me.mode !== 'air') return false; const fall = me.y - (f.y + 34); return fall > 0 && Math.abs(Math.abs(f.x - me.x) - 15 - fall + e) < 16; }; }
const rows = [];
for (const [name, o] of Object.entries({ 'débutant': { err: 150, lag: 18, slow: .5 }, moyen: { err: 80, lag: 13, slow: .35 }, bon: { err: 30, lag: 9, slow: .25 } })) {
  let win = 0, all = 0, time = 0, both = 0, runs = [], early = 0, lateW = 0, copied = 0, feet = 0, by = {};
  for (let s = 1; s <= 60; s++) {
    const r = rng(s), mem = memory(), sh = shadow(rng(s + 99)), h = human(r, o); let hearts = 3, won = 0, n = 0, fire = '', pow = {};
    while (hearts > 0 && n < 80) {
      const d = duel(fire, pow, r), hold = 1 + r() * 1.5; n++; let last = null, from = null, g0 = 0;
      while (!d.over && d.t < 25) {
        const s0 = see(d.a, d.b), idle = d.a.idle; if (d.a.pow && d.t > hold && (d.a.pow !== 'bouclier' || d.b.mode === 'kick') && (d.a.pow !== 'meteore' || s0.dx < 95)) special(d, d.a); else if (h(d.a, d.b, d)) { const act = press(d.a); if (act === 'jump') learn(mem, 'waits', { dx: s0.dx, foe: s0.foe, delay: Math.min(1.2, idle), n }); if (act === 'kick') last = { ...s0, n }; }
        const x = sh(d.b, d.a, mem, 1 / 60); if (x?.cast) special(d, d.b); if (x?.from) from = x.from; step(d, 1 / 60);
        if (last && d.a.mode === 'ground') last = null;
      }
      all++; time += d.t; pow = { a: d.a.pow, b: d.b.pow }; if (d.over) { by[d.over.by] = (by[d.over.by] ?? 0) + 1; if (d.over.win === 'a' && d.over.by !== 'kick') pow.b = d.over.by; } fire = d.over?.head && d.over.win !== 'both' ? d.over.win : ''; if (!d.over || d.over.win === 'both') { both++; continue; }
      if (d.over.win === 'a') { won++; win++; if (d.over.by === 'kick' && last) learn(mem, 'kicks', last); } else { hearts--; if (d.over.by === 'kick') { feet++; if (from?.n) copied++; } }
    }
    runs.push(won);
  }
  runs.sort((a, b) => a - b);
  rows.push({ joueur: name, 'gagne': Math.round(win / (all - both) * 100) + ' %', 'manche (s)': +(time / all).toFixed(1), 'nuls': Math.round(both / all * 100) + ' %', 'victoires par partie': runs[30], max: runs.at(-1), 'KO avec ton coup': Math.round(copied / feet * 100) + ' %', ...Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v / all * 100) + ' %'])) });
}
console.table(rows);
assert(rows[0]['victoires par partie'] >= 2 && rows[0]['victoires par partie'] < rows[2]['victoires par partie']);
assert(rows.every(r => parseInt(r['KO avec ton coup']) >= 35 && r['manche (s)'] < 9), 'l’ombre doit vraiment copier');
{ const m = memory(); for (let i = 0; i < 90; i++) learn(m, 'kicks', { n: i }); assert(m.kicks.length === 40 && m.kicks[0].n === 50); }

// un joueur immobile finit toujours par être touché
let worst = 0; for (let s = 1; s <= 200; s++) { const d = duel(), sh = shadow(rng(s)), mem = memory(); while (!d.over && d.t < 60) { sh(d.b, d.a, mem, 1 / 60); step(d, 1 / 60); } assert.equal(d.over?.win, 'b'); worst = Math.max(worst, d.t); }
console.log('immobile : touché au plus tard à', worst.toFixed(1), 's'); assert(worst < 25);

// chaque spécial sert à quelque chose : il touche un joueur immobile, et une parade existe
const face = (pow, setup = () => {}) => { const d = duel('', { a: pow }, () => .5); d.orb.on = false; d.a.x = -40; d.b.x = 40; d.b.rest = 0; setup(d); return d; };
const play = (d, each = () => {}) => { special(d, d.a); for (let t = 0; t < 1.6 && !d.over; t += 1 / 60) { each(d); step(d, 1 / 60); } return d.over; };
assert.equal(play(face('clone', d => { d.a.x = -80; d.b.x = 100; }))?.by, 'clone', 'le clone va chercher loin');
for (const k of ['feu', 'clone', 'meteore']) {
  assert.deepEqual([play(face(k))?.win, play(face(k))?.by].join(), 'a,' + k);
  const d = face(k, d => { d.b.shield = 9; }); assert.equal(play(d), null, k); assert.equal(d.b.shield, 0);
}
{ const d = face('feu'); assert.equal(play(d, d => { if (d.b.mode === 'ground' && d.shots[0]?.x > -15) press(d.b); }), null, 'on saute par-dessus la boule'); }
{ const d = face('meteore'); assert.equal(play(d, d => { if (d.b.mode === 'ground' && d.a.mode === 'smash') press(d.b); }), null, 'on saute par-dessus l’onde'); }
{ const d = face('bouclier'); special(d, d.a); d.b.mode = 'kick'; d.b.y = 60; d.b.vx = -455; d.b.vy = -455; for (let i = 0; i < 20; i++) step(d, 1 / 60); assert(!d.over && d.ev.some(e => e[0] === 'pare')); }
{ const d = duel('', {}, () => .3); d.a.x = 0; for (let i = 0; i < 120; i++) step(d, 1 / 60); assert.equal(d.a.pow, POWERS[1]); assert(!d.orb.on); }
