// node stack/test.mjs
import assert from 'node:assert/strict';
import { drop, speed, MAX } from './rules.js';
const top = { x: 10, w: 100 };
assert.equal(drop(top, { x: 110, w: 100 }), null, 'à côté');
assert.deepEqual(drop(top, { x: 14, w: 100 }), { x: 10, w: 100, cut: null, perfect: true }, 'aimanté');
assert.equal(drop(top, { x: 10, w: 100 }, { streak: 2 }).w, 114, 'le 3e parfait élargit');
assert.equal(drop({ x: 0, w: MAX }, { x: 0, w: MAX }, { streak: 9 }).w, MAX);
for (let x = -85; x <= 105; x++) {
  const m = { x, w: 100 }, r = drop(top, m);
  if (r.perfect) continue;
  const near = (a, b) => assert(Math.abs(a - b) < 1e-9, `${x}: ${a} ≠ ${b}`);
  near(r.w + r.cut.w, 100); // rien ne se perd à la découpe
  near(r.x - r.w / 2, Math.max(top.x, x) - 50); // = l'intersection
  near(r.x + r.w / 2, Math.min(top.x, x) + 50);
  near(r.cut.side > 0 ? r.cut.x + r.cut.w / 2 : r.cut.x - r.cut.w / 2, x + r.cut.side * 50);
}
assert(speed(500) <= 340);
console.log('ok');
