// node planque/test.mjs : 200 parties par robot
import assert from 'node:assert/strict';
import { world, step, shoot, isBandit, LIVES, EXPOSED } from './rules.js';
const rng = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
function run({ pace, miss = .1, blind = .03, careful = false, calm = false }) {
  const T = [], P = [], V = [], why = {};
  for (let s = 1; s <= 200; s++) {
    const w = world(rng(s), calm), r = rng(s + 999); let t = 0, hand = pace;
    while (!w.over && t < 600) {
      step(w, 1 / 60); t += 1 / 60; hand -= 1 / 60;
      assert(w.ammo >= 0 && w.ammo <= 6 && w.lives <= LIVES && new Set(w.actors.map(a => a.slot)).size === w.actors.length && w.actors.every(a => a.slot >= (a.kind === 'boss' ? 3 : 0)));
      if (hand > 0 || w.pause > 0 || !w.ammo) continue;
      const foes = w.actors.filter(a => isBandit(a) && a.t > .25).sort((a, b) => (a.aim - a.t) - (b.aim - b.t)), foe = foes[0], civ = w.actors.find(a => !isBandit(a));
      // le malin ne sort pas s'il n'a pas le temps d'abattre celui qui va tirer
      if (careful && foes.some(f => f.aim - f.t < EXPOSED && (f !== foe || f.hp > 1))) continue;
      if (!foe && !civ) continue;
      hand = pace * (.7 + r() * .6);
      if (civ && r() < blind) shoot(w, civ.id); else if (foe) shoot(w, r() < miss ? null : foe.id);
    }
    T.push(t); P.push(w.score); V.push(w.wave); why[w.over] = (why[w.over] ?? 0) + 1;
  }
  const med = a => Math.round(a.sort((x, y) => x - y)[100]);
  return { secondes: med(T), points: med(P), vague: med(V), fin: Object.entries(why).map(([k, v]) => `${k} ${v / 2}%`).join(', ') };
}
const r = {
  absent: run({ pace: 1e9 }), 'débutant fonceur': run({ pace: .85, miss: .2, blind: .06 }), 'débutant malin': run({ pace: .85, miss: .2, blind: .06, careful: true }),
  'moyen fonceur': run({ pace: .6 }), 'moyen malin': run({ pace: .6, careful: true }), 'bon malin': run({ pace: .42, miss: .06, blind: .01, careful: true }), calme: run({ pace: .85, miss: .2, blind: .06, careful: true, calm: true }),
};
console.table(r);
assert(r.absent.points === 0 && r.absent.secondes <= 40, 'rester planqué ne rapporte rien');
assert(r['débutant malin'].points > r['débutant fonceur'].points && r['moyen malin'].points > r['moyen fonceur'].points, 'choisir quand sortir doit payer');
assert(r['débutant malin'].points < r['moyen malin'].points && r['moyen malin'].points < r['bon malin'].points);
assert(r['bon malin'].vague > 5, 'le boss doit pouvoir être battu');
// une balle perdue coûte une balle, un civil coûte une vie
const w = world(rng(1)); w.pause = 0; w.actors = [{ id: 99, kind: 'civil', look: 'mamie', slot: 0, t: 0, aim: 2, hp: 1 }];
shoot(w); assert.equal(w.ammo, 5); shoot(w, 99); assert.equal(w.lives, LIVES - 1);
assert(!w.covered, 'tirer fait sortir'); step(w, .5); assert(!w.covered); step(w, .5); assert(w.covered); step(w, .5); assert.equal(w.ammo, 6, 'planqué, on recharge');
