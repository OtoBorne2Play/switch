import assert from 'node:assert/strict';
import { duel, step, press, special, HEROES, see, memory, learn, shadow } from './rules.js';
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
// un joueur : attend, saute, puis fonce quand il croit viser juste (erreur et retard selon le niveau)
function human(r, { err, lag, slow }) { let w = null, e = 0, buf = []; return (me, foe, d) => {
  if (me.mode === 'ground' && me.rest <= 0 && d.shots.some(s => s.f !== me && Math.abs(s.x - me.x) < 110) && r() < .02 + 6 / err / lag * 4) return true;
  buf.push({ ...foe }); if (buf.length > lag) buf.shift(); const f = buf[0];
  if (me.mode === 'ground') { if (me.rest > 0) return false; if (w === null) { w = slow * (.3 + r() * 1.4); e = (r() - .5) * err; } if ((w -= 1 / 60) <= 0) { w = null; return true; } return false; }
  if (me.mode !== 'air') return false; const fall = me.y - (f.y + 34); return fall > 0 && Math.abs(Math.abs(f.x - me.x) - 15 - fall + e) < 16; }; }
function run(o, hero, N) { // des parties entières contre l'ombre du même personnage
  let win = 0, all = 0, time = 0, both = 0, copied = 0, feet = 0; const by = {}, runs = [];
  for (let s = 1; s <= N; s++) {
    const r = rng(s), mem = memory(), sh = shadow(rng(s + 99)), h = human(r, o); let hearts = 3, won = 0, n = 0, fire = '', A = { hero, juice: 1 }, B = { hero };
    while (hearts > 0 && n < 80) {
      const d = duel(fire, A, B, r), hold = 1.2 + r() * 3; n++; let last = null, from = null, kind = HEROES[hero][Math.floor(r() * 3)];
      while (!d.over && d.t < 25) {
        const s0 = see(d.a, d.b), idle = d.a.idle, dx = s0.dx;
        if (d.a.juice && d.t > hold && ({ bouclier: d.b.mode === 'kick', meteore: dx < 95, dragon: dx < 55, teleport: dx > 50, aimant: dx > 60 }[kind] ?? true)) special(d, d.a, kind);
        else if (h(d.a, d.b, d)) { const act = press(d.a); if (act === 'jump') learn(mem, 'waits', { dx, foe: s0.foe, delay: Math.min(1.2, idle), n }); if (act === 'kick') last = { ...s0, n }; }
        const x = sh(d.b, d.a, mem, 1 / 60); if (x?.cast) special(d, d.b, x.cast); if (x?.from) from = x.from; step(d, 1 / 60);
      }
      const v = d.over; all++; time += d.t; A = { hero, juice: d.a.juice }; B = { hero, juice: d.b.juice, stolen: d.b.stolen }; fire = v?.head && v.win !== 'both' ? v.win : '';
      if (v) { by[v.used ?? 'pied'] = (by[v.used ?? 'pied'] ?? 0) + 1; } if (!v || v.win === 'both') { both++; continue; }
      if (v.win === 'a') { won++; win++; if (v.used) B.stolen = v.used; if (v.by === 'kick' && last) learn(mem, 'kicks', last); } else { hearts--; feet++; if (v.used ? d.b.loot === v.used : from?.n) copied++; }
    }
    runs.push(won);
  }
  runs.sort((a, b) => a - b);
  return { gagne: Math.round(win / (all - both) * 100), 'manche (s)': +(time / all).toFixed(1), nuls: Math.round(both / all * 100), 'par partie': runs[N >> 1], max: runs.at(-1), copie: Math.round(copied / feet * 100), ...Object.fromEntries(Object.entries(by).map(([k, v]) => [HEROES[hero].includes(k) ? 'pouvoir ' + (HEROES[hero].indexOf(k) + 1) : k, Math.round(v / all * 100)])) };
}
const rows = {};
for (const hero in HEROES) for (const [name, o] of Object.entries({ 'débutant': { err: 150, lag: 18, slow: .5 }, moyen: { err: 80, lag: 13, slow: .35 }, bon: { err: 30, lag: 9, slow: .25 } })) rows[`${hero} ${name}`] = run(o, hero, 40);
console.table(rows);
// un joueur immobile finit toujours par être touché
let worst = 0; for (let s = 1; s <= 200; s++) { const d = duel(), sh = shadow(rng(s)), mem = memory(); while (!d.over && d.t < 60) { sh(d.b, d.a, mem, 1 / 60); step(d, 1 / 60); } assert.equal(d.over?.win, 'b'); worst = Math.max(worst, d.t); }
console.log('immobile : touché au plus tard à', worst.toFixed(1), 's'); assert(worst < 25);

// chaque pouvoir sert à quelque chose sur un joueur immobile, et une parade existe
const face = (kind, setup = () => {}) => { const hero = Object.keys(HEROES).find(h => HEROES[h].includes(kind)), d = duel('', { hero, juice: 1 }, { hero }, () => .5); d.kind = kind; d.orb.on = false; d.a.x = -40; d.b.x = 40; d.b.rest = 0; setup(d); return d; };
const play = (d, each = () => {}) => { special(d, d.a, d.kind); for (let t = 0; t < 1.8 && !d.over; t += 1 / 60) { each(d); step(d, 1 / 60); } return d.over; };
const jump = when => d => { if (d.b.mode === 'ground' && when(d)) press(d.b); };
for (const k of ['feu', 'clone', 'meteore', 'dragon', 'grele', 'shuriken', 'eclair']) {
  const set = d => { if (k === 'dragon') d.b.x = -8; };
  assert.equal(play(face(k, set))?.used, k, k + ' doit toucher');
  const d = face(k, d => { set(d); d.b.shield = 9; }); play(d); assert(!d.over || k === 'grele', k + ' : le bouclier pare');
}
assert.equal(play(face('clone', d => { d.a.x = -80; d.b.x = 100; }))?.by, 'clone', 'le clone va chercher loin');
for (const [k, when] of [['feu', d => d.shots[0]?.x > -15], ['gel', d => d.shots[0]?.x > -20], ['meteore', d => d.a.mode === 'smash'], ['eclair', d => d.bolts[0]?.t < .4], ['grele', d => d.bolts[0]?.t < .4]]) { const d = face(k); assert.equal(play(d, jump(when)), null, 'on évite ' + k + ' en sautant'); assert.notEqual(d.b.mode, 'ice'); }
{ const d = face('gel'); special(d, d.a, 'gel'); for (let i = 0; i < 40; i++) step(d, 1 / 60); assert.equal(d.b.mode, 'ice'); assert.equal(press(d.b), null); for (let i = 0; i < 80; i++) step(d, 1 / 60); assert.equal(d.b.mode, 'ground'); }
{ const d = face('aimant', d => { d.a.x = -80; d.b.x = 100; }); special(d, d.a, 'aimant'); for (let i = 0; i < 50; i++) step(d, 1 / 60); assert(d.b.x < 0, 'attiré ' + d.b.x); }
{ const d = face('teleport'); special(d, d.a, 'teleport'); for (let i = 0; i < 12; i++) step(d, 1 / 60); assert(d.a.x > d.b.x && d.a.side === -1 && d.a.mode === 'air'); }
{ const d = face('turbo'); special(d, d.a, 'turbo'); d.a.rest = d.b.rest = 0; press(d.a); press(d.b); for (let i = 0; i < 40; i++) step(d, 1 / 60); assert(d.a.mode === 'ground' && d.b.mode === 'air', 'il retombe plus vite'); }
{ const d = face('bouclier'); special(d, d.a, 'bouclier'); d.b.mode = 'kick'; d.b.y = 60; d.b.vx = -455; d.b.vy = -455; for (let i = 0; i < 20; i++) step(d, 1 / 60); assert(!d.over && d.ev.some(e => e[0] === 'pare')); }
{ const d = face('feu', d => { d.a.juice = 0; }); assert.equal(special(d, d.a, 'feu'), null); assert.equal(special(face('feu'), face('feu').a, 'gel'), null); d.a.stolen = 'gel'; assert.equal(special(d, d.a, 'gel'), 'gel'); }
{ const d = duel('', {}, {}, () => .5); d.a.x = 0; for (let i = 0; i < 120; i++) step(d, 1 / 60); assert.equal(d.a.juice, 1); assert(!d.orb.on); }
for (const [k, r] of Object.entries(rows)) { assert(r.gagne >= 45 && r.gagne <= 85 && r['manche (s)'] < 9, k); if (!k.includes('débutant')) assert(r.copie >= 33, 'l’ombre doit vraiment copier : ' + k); }
