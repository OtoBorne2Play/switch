// node test.mjs
import assert from 'node:assert/strict';
import { makeRound, duration, TYPES, COLORS } from './rules.js';
const seen = new Set();
for (let seed = 0; seed < 500; seed++) {
  let prev;
  for (let n = 0; n < 60; n++) {
    const r = makeRound(n, seed, prev), ok = r.items.filter(i => i.ok).length;
    assert.deepEqual(r, makeRound(n, seed, prev), 'déterministe');
    assert.notEqual(r.type, prev, 'jamais deux fois la même règle de suite');
    if (r.mode === 'tap') assert.equal(ok, 1, `${r.type} : une seule bonne réponse`);
    if (r.mode === 'swipe') assert.equal(r.dir === r.arrow, r.type === 'glisse');
    if (r.type === 'piege') assert(r.items.every(i => i.label !== i.color) && new Set(r.items.map(i => i.color)).size === 4);
    assert(r.items.every(i => COLORS[i.color]));
    assert(duration(n, r) >= 700 && duration(n, r) < 6000);
    seen.add(prev = r.type);
  }
}
assert.equal(seen.size, Object.keys(TYPES).length, 'toutes les règles sortent');
console.log('ok', seen.size, 'règles');
