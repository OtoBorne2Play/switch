// node bulle/test.mjs : des robots lâchent à une part donnée de la limite, avec l'imprécision d'un humain
import assert from 'node:assert/strict';
import { world, step } from './rules.js';
const rng = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
function run(aim) {
  const P = [], T = []; let pops = 0;
  for (let s = 1; s <= 200; s++) {
    const r = rng(s), w = world(rng(s + 999)); let t = 0, goal = aim;
    while (!w.over && t < 120) {
      if (w.phase === 'idle') goal = aim + (r() + r() - 1) * .12;
      for (const e of step(w, 1 / 60, w.phase === 'idle' || (w.phase === 'blow' && w.size < w.limit * goal))) if (e.type === 'pop') pops++;
      t += 1 / 60;
    }
    P.push(w.score); T.push(t);
  }
  const med = a => Math.round(a.sort((x, y) => x - y)[100]);
  return { points: med(P), secondes: med(T), éclatées: pops / 200 };
}
const r = { timide: run(.4), prudent: run(.7), joueur: run(.88), limite: run(.94), aveugle: run(9) };
console.table(r);
assert(r.timide.points < r.prudent.points && r.prudent.points < r.joueur.points, 'plus gros paie plus');
assert.equal(r.aveugle.points, 0);
assert(r.limite.secondes < 40, 'ça reste court');
