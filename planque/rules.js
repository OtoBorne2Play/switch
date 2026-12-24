// Moteur pur de Planque ! : des bandits visent, des civils passent, on est planqué d'office.
// Tirer fait sortir un instant : c'est là qu'on peut être touché. Rester planqué recharge, mais le chrono tourne.
export const SLOTS = 8, BULLETS = 6, LIVES = 3, RELOAD = .4, EXPOSED = .75, START = 30, CAP = 40;
export const BANDITS = { // points de vie, vitesse de visée, première vague
  bandit:  { hp: 1, aim: 1,   from: 1 },
  rapide:  { hp: 1, aim: .65, from: 3 },
  costaud: { hp: 2, aim: 1.2, from: 4 },
  boss:    { hp: 9, aim: .95, from: Infinity },
};
export const CIVILS = ['mamie', 'cuisinier', 'cowboy', 'vache'];
const pick = (w, a) => a[Math.floor(w.rng() * a.length)];
export const isBandit = a => a.kind !== 'civil';
export const aimTime = (w, kind) => Math.max(.95, 2.5 * .94 ** (w.wave - 1)) * BANDITS[kind].aim * (w.calm ? 1.6 : 1);
export const multiplier = combo => Math.min(5, 1 + Math.floor(combo / 5));

export function world(rng = Math.random, calm = false) {
  const w = { rng, calm, time: START, lives: LIVES, ammo: BULLETS, score: 0, combo: 0, wave: 0, id: 0,
    covered: true, out: 0, reload: 0, safe: 0, pause: 0, wait: 0, queue: [], actors: [], over: null };
  nextWave(w);
  return w;
}
function nextWave(w) {
  w.wave++; w.pause = 1.3; w.actors = []; w.queue = [];
  const boss = w.wave % 5 === 0, kinds = Object.keys(BANDITS).filter(k => BANDITS[k].from <= w.wave);
  if (boss) w.queue.push('boss');
  for (let i = 0; i < (boss ? 3 : Math.min(12, 3 + w.wave)); i++) w.queue.push(i && w.rng() < .45 ? pick(w, kinds) : 'bandit');
  w.max = Math.min(4, 2 + Math.floor(w.wave / 3));
}
// Le boss est large : il n'apparaît qu'aux cachettes du bas (3 à 7). Au départ de la vague, il y en a toujours une de libre.
const hideout = (w, kind) => pick(w, [...Array(SLOTS).keys()].filter(s => !w.actors.some(a => a.slot === s) && (kind !== 'boss' || s > 2)));
function spawn(w) {
  // un civil de temps en temps, jamais plus de deux à la fois
  const civil = w.actors.filter(a => a.kind === 'civil').length < 2 && w.rng() < .34;
  if (!civil && !w.queue.length) return;
  const kind = civil ? 'civil' : w.queue.shift(), id = w.id++;
  w.actors.push({ id, kind, slot: hideout(w, kind), look: civil ? pick(w, CIVILS) : kind, t: 0,
    hp: civil ? 1 : BANDITS[kind].hp, aim: civil ? 1.5 + w.rng() : aimTime(w, kind) });
}

export function step(w, dt) {
  const out = [];
  if (w.over) return out;
  const covered = (w.out -= dt) <= 0;
  if (covered && !w.covered) w.reload = RELOAD;
  w.covered = covered; w.safe -= dt;
  if (covered && w.reload > 0 && (w.reload -= dt) <= 0 && w.ammo < BULLETS) { w.ammo = BULLETS; out.push({ type: 'reload' }); }
  if (w.pause > 0) { w.pause -= dt; return out; }

  if ((w.wait -= dt) <= 0 && w.actors.length < w.max + 1 && (w.queue.length || w.actors.some(isBandit))) {
    spawn(w); w.wait = Math.max(.35, .8 - w.wave * .04);
  }
  for (const a of [...w.actors]) {
    a.t += dt;
    if (a.t < a.aim) continue;
    if (a.kind === 'civil') { w.actors = w.actors.filter(o => o !== a); out.push({ type: 'leave', actor: a }); continue; }
    if (covered || w.safe > 0) out.push({ type: 'dodge', actor: a, covered });
    else {
      w.lives--; w.combo = 0; w.safe = 1.2; out.push({ type: 'hurt', actor: a });
      for (const o of w.actors) if (isBandit(o)) o.t = Math.min(o.t, o.aim - 1.1); // un répit avant le tir suivant
    }
    if (a.kind === 'boss') move(w, a); // il change de cachette et vise à nouveau
    else { w.actors = w.actors.filter(o => o !== a); w.queue.push(a.kind); } // raté : il reviendra
  }
  if (!w.calm) w.time -= dt;
  if (w.lives <= 0) w.over = 'touché'; else if (w.time <= 0) { w.time = 0; w.over = 'temps'; }
  if (w.over) out.push({ type: 'over' });
  return out;
}
function move(w, a) {
  a.slot = hideout(w, a.kind) ?? a.slot; // tout est pris : il reste où il est
  a.t = 0; a.id = w.id++;
}

export function shoot(w, id = null, hat = false) {
  if (w.over) return [];
  if (w.ammo <= 0) return [{ type: 'empty' }]; // sans balle, on ne sort pas
  w.ammo--; w.covered = false;
  w.out = w.ammo ? EXPOSED * (w.calm ? .6 : 1) : .35; // chargeur vide : on se replanque vite
  const out = [{ type: 'shot' }], a = w.pause > 0 ? null : w.actors.find(a => a.id === id);
  if (!a) { w.combo = 0; out.push({ type: 'miss' }); return out; }
  if (a.kind === 'civil') {
    w.actors = w.actors.filter(o => o !== a); w.lives--; w.combo = 0;
    out.push({ type: 'civil', actor: a });
    if (w.lives <= 0) { w.over = 'civil'; out.push({ type: 'over' }); }
    return out;
  }
  if (--a.hp > 0) {
    w.score += 50; out.push({ type: 'clang', actor: { ...a } });
    if (a.kind === 'boss' && a.hp % 3 === 0) move(w, a);
    else if (a.kind !== 'boss') a.t = Math.max(0, a.t - .35);
    return out;
  }
  const quick = Math.round(100 * (1 - a.t / a.aim));
  const points = ((a.kind === 'boss' ? 1000 : 100) + quick + (hat ? 50 : 0)) * multiplier(w.combo++);
  w.score += points; w.actors = w.actors.filter(o => o !== a);
  out.push({ type: 'kill', actor: a, points, hat });
  if (!w.queue.length && !w.actors.some(isBandit)) {
    const left = w.actors; w.time = Math.min(CAP, w.time + 9); w.score += 200;
    out.push({ type: 'wave', cleared: w.wave, left }); nextWave(w);
  }
  return out;
}
