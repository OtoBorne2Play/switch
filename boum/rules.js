// Des blocs tombent. Une ligne pleine ne part pas : elle charge la bombe. Au joueur de choisir quand tout faire sauter.
export const W = 8, H = 14;
export const SHAPES = [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [2, 1], [1, 1], [0, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[2, 0], [1, 0], [1, 1], [0, 1]], [[0, 0], [1, 0], [2, 0], [3, 0]]];
const VALUE = [0, 100, 300, 1000, 2500, 5000, 9000];
export const value = n => VALUE[n] ?? 9000 + (n - 6) * 6000;
export const speed = w => Math.max(.1, .75 * .985 ** w.placed); // secondes par case

export function world(rng = Math.random) { const w = { rng, grid: Array(W * H).fill(0), bag: [], score: 0, pot: 0, best: 0, placed: 0, t: 0, lock: 0, over: false, lost: 0 }; w.next = make(w); spawn(w); return w; }
function make(w) { if (!w.bag.length) { w.bag = SHAPES.map((s, i) => i); for (let i = w.bag.length; i--;) { const j = Math.floor(w.rng() * (i + 1)); [w.bag[i], w.bag[j]] = [w.bag[j], w.bag[i]]; } } const k = w.bag.pop(); return { k: k + 1, cells: SHAPES[k].map(c => [...c]) }; }
export const fits = (w, cells) => cells.every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !w.grid[y * W + x]));
const moved = (c, dx, dy) => c.map(([x, y]) => [x + dx, y + dy]);
function spawn(w) { const p = w.next, dx = Math.floor((W - 1 - Math.max(...p.cells.map(c => c[0]))) / 2); p.cells = moved(p.cells, dx, 0); w.piece = p; w.next = make(w); w.t = w.lock = 0; if (!fits(w, p.cells)) { w.over = true; w.lost = value(w.pot); } }
export const full = w => Array.from({ length: H }, (_, y) => y).filter(y => w.grid.slice(y * W, y * W + W).every(Boolean));
export function shift(w, dx, dy = 0) { const c = moved(w.piece.cells, dx, dy); if (w.over || !fits(w, c)) return false; w.piece.cells = c; if (dy) w.t = 0; if (dx) w.lock = 0; return true; }
export function turned(cells) { const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, ox = x0 + Math.floor((w - h) / 2), oy = y0 + Math.floor((h - w) / 2); return cells.map(([x, y]) => [ox + h - (y - y0), oy + x - x0]); }
export function rotate(w) { if (w.over) return false; const c = turned(w.piece.cells); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, 1], [-2, 0], [2, 0], [0, -1]]) if (fits(w, moved(c, dx, dy))) { w.piece.cells = moved(c, dx, dy); w.lock = 0; return true; } return false; }
export function landing(w) { let c = w.piece.cells; for (let d; fits(w, d = moved(c, 0, 1));) c = d; return c; }
export function drop(w) { if (w.over) return []; w.piece.cells = landing(w); return settle(w); }
function settle(w) {
  for (const [x, y] of w.piece.cells) if (y >= 0) w.grid[y * W + x] = w.piece.k;
  w.placed++; const n = full(w).length, out = [{ type: 'land' }]; if (n > w.pot) out.push({ type: 'charge', n }); w.pot = n; spawn(w); if (w.over) out.push({ type: 'over' }); return out;
}
export function boom(w) { // à partir de 3 lignes, le souffle emporte aussi les lignes voisines
  if (w.over || !w.pot) return null;
  const rows = full(w), gone = new Set(rows); if (rows.length >= 3) for (const y of rows) for (const q of [y - 1, y + 1]) if (q >= 0 && q < H) gone.add(q);
  const keep = []; for (let y = 0; y < H; y++) if (!gone.has(y)) keep.push(...w.grid.slice(y * W, y * W + W));
  w.grid = Array(W * H - keep.length).fill(0).concat(keep); const points = value(w.pot), n = w.pot; w.score += points; w.best = Math.max(w.best, n); w.pot = 0;
  while (!fits(w, w.piece.cells)) w.piece.cells = moved(w.piece.cells, 0, -1); // au cas où la pièce toucherait ce qui descend
  return { n, points, rows: [...gone] };
}
export function step(w, dt) { if (w.over) return []; w.t += dt; if (fits(w, moved(w.piece.cells, 0, 1))) { w.lock = 0; if (w.t >= speed(w)) { w.t = 0; w.piece.cells = moved(w.piece.cells, 0, 1); } } else if ((w.lock += dt) >= .45) return settle(w); return []; }
