// Règles pures de Stack Rush. x = centre d'un étage, w = largeur (360 unités = largeur d'écran).
export const MAX = 190, HEIGHT = 30;

// Pose `m` sur `top`. Renvoie l'étage posé, la chute éventuelle, ou null si c'est tombé à côté.
export function drop(top, m, { tol = 5, streak = 0, gift = false } = {}) {
  const d = m.x - top.x, over = (top.w + m.w) / 2 - Math.abs(d);
  if (over <= 0) return null;
  if (gift) return { x: m.x, w: Math.min(MAX, m.w + 30), cut: null, perfect: true };
  if (Math.abs(d) <= tol) return { x: top.x, w: streak >= 2 ? Math.min(MAX, top.w + 14) : top.w, cut: null, perfect: true };
  const w = Math.min(over, m.w), side = Math.sign(d);
  return { x: top.x + side * (top.w - w) / 2, w, perfect: false,
    cut: { x: top.x + side * (top.w + (m.w - w)) / 2, w: m.w - w, side } };
}

export const speed = (n, event, calm) => Math.min(340, 150 + n * 3.4) * (event === 'turbo' ? 1.45 : 1) * (calm ? .7 : 1);

// Une surprise tous les 10 étages : 3 étages de turbo ou de vapeur, ou 1 étage cadeau.
export const EVENTS = { turbo: ['Turbo !', 3], vapeur: ['De la vapeur !', 3], cadeau: ['Cadeau : rien n’est coupé !', 1] };
