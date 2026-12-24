// node aimant/test.mjs : des robots jouent 200 parties chacun
import assert from 'node:assert/strict';
import { world, step } from './rules.js';
const rng = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const mine = w => Math.min(999, ...w.items.filter(i => i.kind === 'mine').map(i => Math.hypot(i.x, i.y)));
function run(policy) {
  const T = [], P = []; let booms = 0;
  for (let s = 1; s <= 200; s++) {
    const w = world(rng(s)), lag = Array(13).fill(false); // ~210 ms de réflexes humains
    while (!w.over && w.t < 400) {
      lag.push(policy(w));
      for (const e of step(w, 1 / 60, lag.shift())) if (e.type === 'boom') booms++;
      assert(w.battery <= 100 && w.score >= 0 && w.items.every(i => Number.isFinite(i.x + i.y)));
    }
    T.push(w.t); P.push(w.score);
  }
  const med = a => Math.round(a.sort((x, y) => x - y)[100]);
  return { secondes: med(T), points: med(P), mines: booms / 200 };
}
const r = {
  'ne touche pas': run(() => false),
  'tient toujours': run(() => true),
  prudent: run(w => w.held ? mine(w) > 190 : mine(w) > 260),
  normal: run(w => w.held ? mine(w) > 155 : mine(w) > 185),
  audacieux: run(w => w.held ? mine(w) > 125 : mine(w) > 150),
  'trop gourmand': run(w => w.held ? mine(w) > 70 : mine(w) > 110),
};
console.table(r);
assert.equal(r['ne touche pas'].points, 0);
assert(r['ne touche pas'].secondes < 25);
assert(r['tient toujours'].points < r.prudent.points, 'lâcher doit payer');
assert(r.prudent.points < r.normal.points && r.normal.points < r.audacieux.points, 'l’audace paie');
assert(r['trop gourmand'].points < r.audacieux.points, 'mais pas trop');
assert(r.audacieux.secondes < 150, 'une partie reste courte');
