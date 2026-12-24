import assert from 'node:assert/strict';
import { duel, step, press, see, memory, learn, shadow } from './rules.js';
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
// un joueur : attend, saute, puis fonce quand il croit viser juste (erreur et retard selon le niveau)
function human(r, { err, lag, slow }) { let w = null, e = 0, buf = []; return (me, foe) => {
  buf.push({ ...foe }); if (buf.length > lag) buf.shift(); const f = buf[0];
  if (me.mode === 'ground') { if (me.rest > 0) return false; if (w === null) { w = slow * (.3 + r() * 1.4); e = (r() - .5) * err; } if ((w -= 1 / 60) <= 0) { w = null; return true; } return false; }
  if (me.mode !== 'air') return false; const fall = me.y - (f.y + 34); return fall > 0 && Math.abs(Math.abs(f.x - me.x) - 15 - fall + e) < 16; }; }
const rows = [];
for (const [name, o] of Object.entries({ 'débutant': { err: 150, lag: 18, slow: .5 }, moyen: { err: 80, lag: 13, slow: .35 }, bon: { err: 30, lag: 9, slow: .25 } })) {
  let win = 0, all = 0, time = 0, both = 0, runs = [], early = 0, lateW = 0, copied = 0;
  for (let s = 1; s <= 60; s++) {
    const r = rng(s), mem = memory(), sh = shadow(rng(s + 99)), h = human(r, o); let hearts = 3, won = 0, n = 0, fire = '';
    while (hearts > 0 && n < 80) {
      const d = duel(fire); n++; let last = null, from = null, g0 = 0;
      while (!d.over && d.t < 25) {
        const s0 = see(d.a, d.b), idle = d.a.idle; if (h(d.a, d.b)) { const act = press(d.a); if (act === 'jump') learn(mem, 'waits', { dx: s0.dx, foe: s0.foe, delay: Math.min(1.2, idle), n }); if (act === 'kick') last = { ...s0, n }; }
        const x = sh(d.b, d.a, mem, 1 / 60); if (x?.from) from = x.from; step(d, 1 / 60);
        if (last && d.a.mode === 'ground') last = null;
      }
      all++; time += d.t; fire = d.over?.head && d.over.win !== 'both' ? d.over.win : ''; if (!d.over || d.over.win === 'both') { both++; continue; }
      if (d.over.win === 'a') { won++; win++; learn(mem, 'kicks', last); } else { hearts--; if (from?.n) copied++; }
    }
    runs.push(won);
  }
  runs.sort((a, b) => a - b);
  rows.push({ joueur: name, 'gagne': Math.round(win / (all - both) * 100) + ' %', 'manche (s)': +(time / all).toFixed(1), 'nuls': Math.round(both / all * 100) + ' %', 'victoires par partie': runs[30], max: runs.at(-1), 'KO avec ton coup': Math.round(copied / (all - win - both) * 100) + ' %' });
}
console.table(rows);
assert(rows[0]['victoires par partie'] >= 2 && rows[0]['victoires par partie'] < rows[2]['victoires par partie']);
assert(rows.every(r => parseInt(r['KO avec ton coup']) >= 35 && r['manche (s)'] < 9), 'l’ombre doit vraiment copier');
{ const m = memory(); for (let i = 0; i < 90; i++) learn(m, 'kicks', { n: i }); assert(m.kicks.length === 40 && m.kicks[0].n === 50); }

// un joueur immobile finit toujours par être touché
let worst = 0; for (let s = 1; s <= 200; s++) { const d = duel(), sh = shadow(rng(s)), mem = memory(); while (!d.over && d.t < 60) { sh(d.b, d.a, mem, 1 / 60); step(d, 1 / 60); } assert.equal(d.over?.win, 'b'); worst = Math.max(worst, d.t); }
console.log('immobile : touché au plus tard à', worst.toFixed(1), 's'); assert(worst < 25);
