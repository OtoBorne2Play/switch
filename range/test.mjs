// node range/test.mjs
import assert from 'node:assert/strict';
import { world, step, sort, MAX } from './rules.js';
const rng = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
function run(pace, miss, calm) {
  const T = [], P = [], L = [];
  for (let s = 1; s <= 100; s++) {
    const w = world(rng(s), calm), r = rng(s + 999); let t = 0, hand = pace;
    while (!w.over && t < 400) {
      step(w, 1 / 30); t += 1 / 30;
      if ((hand -= 1 / 30) > 0 || !w.items.length || w.over) continue;
      hand = pace * (.7 + r() * .6);
      const i = w.items[0], good = w.boxes.indexOf(i[w.by]);
      assert(good >= 0, 'chaque objet a son carton');
      sort(w, i, r() < miss ? (good + 1) % 3 : good);
      assert(w.items.length < MAX);
    }
    T.push(t); P.push(w.score); L.push(w.level);
  }
  const med = a => Math.round(a.sort((x, y) => x - y)[50]);
  return { secondes: med(T), points: med(P), cartons: med(L) };
}
const r = { absent: run(1e9, 0), lent: run(1.15, .1), moyen: run(.8, .06), rapide: run(.6, .04), 'mode calme': run(2, .1, true) };
console.table(r);
assert(r.absent.secondes < 20 && r.absent.points === 0);
assert(r.lent.points < r.moyen.points && r.moyen.points < r.rapide.points);
assert.equal(r['mode calme'].secondes, 400, 'le mode calme ne finit jamais');
