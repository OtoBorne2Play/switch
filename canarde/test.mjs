// node canarde/test.mjs : 200 parties par robot
import assert from 'node:assert/strict';
import { world, step, shoot, matches, phrase, ROWS, START } from './rules.js';
const rng = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
assert.equal(phrase({ count: 1, animal: 'canard', color: 'rouge', extra: 'lunettes' }), '1 canard rouge à lunettes');
assert.equal(phrase({ count: 3, animal: 'lapin', color: 'bleu' }), '3 lapins bleus');
assert.equal(phrase({ count: 2, color: 'blanc' }), '2 cibles blanches');
assert.equal(phrase({ count: 2, not: true, key: 'animal', animal: 'canard' }), '2 cibles, mais pas de canard');
assert(matches({ not: true, key: 'color', color: 'rouge' }, { color: 'bleu' }) && !matches({ not: true, key: 'color', color: 'rouge' }, { color: 'rouge' }));
let worst = 0;
function run({ read, pace, wrong = 0, calm = false, random = false }) {
  const T = [], P = [], L = [];
  for (let s = 1; s <= 200; s++) {
    const w = world(rng(s), calm), r = rng(s + 999); let t = 0, hand = read, dry = 0;
    while (!w.over && t < 400) {
      step(w, 1 / 60); t += 1 / 60; hand -= 1 / 60;
      const seen = w.targets.filter(o => Math.abs(o.x) < 160);
      dry = seen.some(o => matches(w.order, o)) ? 0 : dry + 1 / 60; worst = Math.max(worst, dry);
      if (hand > 0 || !seen.length) continue;
      const good = seen.filter(o => matches(w.order, o)), t0 = random || r() < wrong ? seen[Math.floor(r() * seen.length)] : good[0];
      if (!t0) continue;
      hand = (shoot(w, t0.id).some(e => e.type === 'order') ? read : pace) * (.7 + r() * .6);
    }
    T.push(t); P.push(w.score); L.push(w.level);
  }
  const med = a => Math.round(a.sort((x, y) => x - y)[100]);
  return { secondes: med(T), points: med(P), commandes: med(L) };
}
const R = {
  absent: run({ read: 1e9, pace: 1 }), 'tire au hasard': run({ read: .4, pace: .3, random: true }),
  débutant: run({ read: 1.9, pace: 1, wrong: .12 }), moyen: run({ read: 1.35, pace: .75, wrong: .06 }), bon: run({ read: 1, pace: .55, wrong: .03 }), calme: run({ read: 1.9, pace: 1, wrong: .12, calm: true }),
};
console.table(R); console.log('plus longue attente sans bonne cible :', worst.toFixed(1), 's');
// les cibles d'une même rangée ne se chevauchent pas
{ const w = world(rng(5)); for (let i = 0; i < 900; i++) { step(w, 1 / 60); for (let r = 0; r < 3; r++) { const x = w.targets.filter(t => t.row === r && !t.gold).map(t => t.x).sort((a, b) => a - b); for (let k = 1; k < x.length; k++) assert(x[k] - x[k - 1] > 95); } if (w.over) break; } }
assert(R.absent.points === 0 && Math.abs(R.absent.secondes - START) <= 1);
assert(R['tire au hasard'].points < R.débutant.points && R.débutant.points < R.moyen.points && R.moyen.points < R.bon.points);
assert(R.bon.secondes < 180, 'une partie reste courte');
assert(worst < 6, 'une bonne cible finit toujours par passer');
