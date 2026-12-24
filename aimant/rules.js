// Moteur pur d'Aimant. L'aimant est en (0, 0), y vers le bas, 360 unités = largeur d'écran.
// step() fait avancer le monde et renvoie ce qui s'est passé (sons, éclats et textes sont gérés ailleurs).
export const ITEMS = { // lourd = lent à démarrer, comme les mines : c'est ce qui rend la couronne tentante
  boulon:   { mass: 1,   value: 1, charge: 3, odds: 40 },
  piece:    { mass: 1.1, value: 2, charge: 3, odds: 28 },
  cle:      { mass: 1.3, value: 3, charge: 4, odds: 18 },
  couronne: { mass: 1.9, value: 8, charge: 8, odds: 7 },
  canard:   { mass: 1.4, value: 1, charge: 25, odds: 4 },
  mine:     { mass: 2 },
};
export const EVENTS = { pluie: ['Pluie de trésors !', 4], courant: ['Courant fort !', 5], super: ['Super aimant !', 5] };
export const LANES = [140, 215, 290, 365], EDGE = 215;
export const GRAB = 34, BLAST = 40, CLOSE = 110; // rayons : prise, explosion, « frôlé »
const LOOT = Object.keys(ITEMS).filter(k => k !== 'mine');
const ODDS = LOOT.reduce((s, k) => s + ITEMS[k].odds, 0);

export const world = (rng = Math.random, calm = false) => ({
  rng, calm, t: 0, battery: 100, score: 0, pot: 0, chain: 0, held: false, stun: 0,
  items: [], wait: 0, lane: 0, event: null, eventLeft: 0, nextEvent: 15, over: false,
});

function spawn(w) {
  w.lane = (w.lane + 1 + Math.floor(w.rng() * 3)) % 4;
  let kind = 'mine';
  if (w.event === 'pluie' || w.t < 2 || w.rng() > Math.min(.36, .17 + w.t * .002)) {
    let r = w.rng() * ODDS;
    kind = LOOT.find(k => (r -= ITEMS[k].odds) < 0) ?? 'boulon';
  }
  const dir = w.lane % 2 ? -1 : 1;
  w.items.push({ kind, dir, lane: LANES[w.lane] + (w.rng() - .5) * 30, x: -dir * EDGE, y: LANES[w.lane], vx: 0, vy: 0 });
}

export function step(w, dt, held) {
  const out = [];
  if (w.over) return out;
  if (w.calm) dt *= .75;
  w.t += dt; w.stun -= dt;
  if (w.stun > 0) held = false;

  if (w.held && !held && w.pot) { // on lâche : le butin est à l'abri, doublé si une mine était tout près
    const close = w.items.some(i => i.kind === 'mine' && Math.hypot(i.x, i.y) < CLOSE);
    const points = w.pot * (close ? 2 : 1);
    w.score += points; w.pot = 0;
    out.push({ type: 'bank', points, close });
  }
  if (!held) w.chain = 0;
  w.held = held;

  if (w.event && (w.eventLeft -= dt) <= 0) w.event = null;
  if (w.t > w.nextEvent) {
    w.event = Object.keys(EVENTS)[Math.floor(w.rng() * 3)];
    w.eventLeft = EVENTS[w.event][1]; w.nextEvent = w.t + 16;
    out.push({ type: 'event', name: EVENTS[w.event][0] });
  }
  if ((w.wait -= dt) <= 0) {
    spawn(w);
    w.wait = (w.event === 'pluie' ? .16 : Math.max(.3, .46 - w.t * .0015));
  }

  const drift = (55 + Math.min(50, w.t * .5)) * (w.event === 'courant' ? 2 : 1);
  const pull = 330 * (w.event === 'super' ? 1.6 : 1);
  w.items = w.items.filter(i => {
    const { mass, value, charge } = ITEMS[i.kind], d = Math.hypot(i.x, i.y) || 1;
    // tenu : droit vers l'aimant. Lâché : freinage, puis retour dans son courant
    const tx = held ? -i.x / d * pull / mass : i.dir * drift;
    const ty = held ? -i.y / d * pull / mass : Math.max(-140, Math.min(140, (i.lane - i.y) * 1.5));
    const k = 1 - Math.exp(-dt * 6 / (held ? mass : 1));
    i.vx += (tx - i.vx) * k; i.vy += (ty - i.vy) * k;
    i.x += i.vx * dt; i.y += i.vy * dt;
    const near = Math.hypot(i.x, i.y);
    if (i.kind === 'mine') {
      if (near > BLAST || w.stun > 0) return Math.abs(i.x) < EDGE + 10;
      out.push({ type: 'boom', lost: w.pot, x: i.x, y: i.y });
      w.battery -= 30; w.pot = 0; w.chain = 0; w.stun = .7; w.held = false;
      return false;
    }
    if (held && near < GRAB && !(w.stun > 0)) {
      w.pot += value + Math.min(10, w.chain++); // plus on tient longtemps, plus chaque prise vaut cher
      w.battery = Math.min(100, w.battery + charge);
      out.push({ type: 'loot', kind: i.kind, x: i.x, y: i.y });
      return false;
    }
    return Math.abs(i.x) < EDGE + 10;
  });

  w.battery -= dt * Math.min(14, 5 + w.t * .06);
  if (w.battery <= 0) { w.battery = 0; w.score += w.pot; w.pot = 0; w.over = true; out.push({ type: 'over' }); }
  return out;
}
