// Daily Kolam puzzle model, shared by the page and the server.
// Tiles hold line pieces joining ports 0 top, 1 right, 2 bottom, 3 left; a tap turns a tile clockwise.

// ---------- seeded randomness ----------
function xmur3(str) { let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; }; }
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const seeded = s => mulberry32(xmur3(s)());

// ---------- tile model ----------
// Ports: 0 = top, 1 = right, 2 = bottom, 3 = left. A tile is a list of line pieces, each joining two ports.
// Turning a tile clockwise moves every port p to p + 1.
const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
const PAIRINGS4 = [[[0, 2], [1, 3]], [[0, 1], [2, 3]], [[0, 3], [1, 2]]]; // crossing, two arcs, two arcs
const rotPairs = (pairs, k) => pairs.map(([a, b]) => [(a + k) % 4, (b + k) % 4]);
const maskOf = (pairs, k) => rotPairs(pairs, k).reduce((m, [a, b]) => m | 1 << a | 1 << b, 0);
const keyOf = (pairs, k) => rotPairs(pairs, k).map(([a, b]) => a < b ? `${a}${b}` : `${b}${a}`).sort().join();
function tapsToFit(pairs, rot) { // fewest clockwise taps from rotation rot back to the solved orientation
  const goal = keyOf(pairs, 0);
  for (let t = 0; t < 4; t++) if (keyOf(pairs, (rot + t) % 4) === goal) return t;
  return 0;
}
function edgeKey(r, c, p) {
  if (p === 0) return `v${r - 1},${c}`; if (p === 2) return `v${r},${c}`;
  if (p === 1) return `h${r},${c}`; return `h${r},${c - 1}`;
}
// Loose ends: ports that face the edge of the board or a neighbour with no matching port.
function looseEnds(P, rots) {
  const { R, C, tiles } = P, masks = tiles.map((t, i) => maskOf(t, ((rots[i] % 4) + 4) % 4)), out = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const m = masks[r * C + c];
    for (let p = 0; p < 4; p++) {
      if (!(m & 1 << p)) continue;
      const nr = r + DR[p], nc = c + DC[p];
      const ok = nr >= 0 && nr < R && nc >= 0 && nc < C && (masks[nr * C + nc] & 1 << ((p + 2) % 4));
      if (!ok) out.push({ r, c, p });
    }
  }
  return out;
}
function countLoops(P, rots) { // only meaningful when there are no loose ends
  const parent = new Map();
  const find = x => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  const add = x => { if (!parent.has(x)) parent.set(x, x); };
  P.tiles.forEach((t, i) => {
    const r = Math.floor(i / P.C), c = i % P.C;
    for (const [a, b] of rotPairs(t, ((rots[i] % 4) + 4) % 4)) {
      const x = edgeKey(r, c, a), y = edgeKey(r, c, b); add(x); add(y); parent.set(find(x), find(y));
    }
  });
  const roots = new Set(); for (const k of parent.keys()) roots.add(find(k));
  return roots.size;
}

// Build a solved kolam. Joins between neighbouring tiles are laid down in 2 x 2 rings, copied to all four
// quarter-turns of the board on square grids, so the finished drawing has the rotational symmetry of a
// doorstep kolam. 4-way tiles then choose a crossing or a pair of curves so the whole drawing is one closed line.
// Many candidates are drawn and the most kolam-like one is kept: the line should curl around as many dots
// as possible and weave through plenty of 4-way tiles.
// Symmetries a kolam can be built with. Odd square boards can't carry four-way turning symmetry
// (the centre tile could never join the line), so they use half-turn symmetry instead.
function symmetryOf(R, C, kind) {
  const id = { cell: (r, c) => [r, c], block: (r, c) => [r, c], port: p => p };
  if (kind === "rot4") return [0, 1, 2, 3].map(k => ({
    cell: (r, c) => { for (let i = 0; i < k; i++) [r, c] = [c, R - 1 - r]; return [r, c]; },
    block: (r, c) => { for (let i = 0; i < k; i++) [r, c] = [c, R - 2 - r]; return [r, c]; },
    port: p => (p + k) % 4 }));
  if (kind === "rot2") return [id, { cell: (r, c) => [R - 1 - r, C - 1 - c], block: (r, c) => [R - 2 - r, C - 2 - c], port: p => (p + 2) % 4 }];
  if (kind === "mirror") return [id, { cell: (r, c) => [r, C - 1 - c], block: (r, c) => [r, C - 2 - c], port: p => [0, 3, 2, 1][p] }];
  return [id];
}
const mapPairs = (pairs, f) => pairs.map(([a, b]) => [f(a), f(b)]);
const pairsKey = pairs => pairs.map(([a, b]) => a < b ? `${a}${b}` : `${b}${a}`).sort().join();
function buildCandidate(rng, R, C, kind) {
  const TS = symmetryOf(R, C, kind);
  const E = new Set(), tog = k => E.has(k) ? E.delete(k) : E.add(k);
  const ports = (r, c) => [0, 1, 2, 3].filter(p => E.has(edgeKey(r, c, p)));
  const covered = () => { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (ports(r, c).length < 2) return false; return true; };
  const connected = () => {
    const seen = new Set([0]), stack = [0];
    while (stack.length) { const i = stack.pop(), r = Math.floor(i / C), c = i % C;
      for (const p of ports(r, c)) { const j = (r + DR[p]) * C + c + DC[p]; if (!seen.has(j)) { seen.add(j); stack.push(j); } } }
    return seen.size === R * C;
  };
  const ring = (r, c) => { tog(`h${r},${c}`); tog(`h${r + 1},${c}`); tog(`v${r},${c}`); tog(`v${r},${c + 1}`); };
  const minIt = R * C * (0.5 + rng() * 1.5);
  let ok = false;
  for (let it = 0; it < R * C * 25; it++) {
    const r = Math.floor(rng() * (R - 1)), c = Math.floor(rng() * (C - 1));
    const orbit = new Set(TS.map(t => { const [a, b] = t.block(r, c); return a * 100 + b; }));
    for (const k of orbit) ring(Math.floor(k / 100), k % 100);
    if (it >= minIt && covered() && connected()) { ok = true; break; }
  }
  if (!ok) return null;
  // Pairings for 4-way tiles are chosen once per symmetry group and copied, transformed, to the other members.
  // A tile that maps onto itself may only take pairings that look the same after that mapping.
  const groups = [], seen = new Set();
  for (let i = 0; i < R * C; i++) {
    if (seen.has(i)) continue;
    const r0 = Math.floor(i / C), c0 = i % C;
    if (ports(r0, c0).length !== 4) continue;
    const first = new Map(), dupes = [];
    for (const t of TS) { const [a, b] = t.cell(r0, c0), j = a * C + b; if (!first.has(j)) first.set(j, t); else dupes.push([j, t]); }
    for (const j of first.keys()) seen.add(j);
    const allowed = [0, 1, 2].filter(ch => dupes.every(([j, t]) => pairsKey(mapPairs(PAIRINGS4[ch], t.port)) === pairsKey(mapPairs(PAIRINGS4[ch], first.get(j).port))));
    groups.push({ members: [...first.entries()], allowed });
  }
  const tiles = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const ps = ports(r, c); tiles.push(ps.length === 2 ? [[ps[0], ps[1]]] : null); }
  const setGroup = (gi, choice) => {
    const g = groups[gi];
    if (!g.allowed.includes(choice)) choice = g.allowed[0];
    for (const [j, t] of g.members) tiles[j] = mapPairs(PAIRINGS4[choice], t.port);
    return choice;
  };
  const choices = groups.map((_, gi) => setGroup(gi, rng() < 0.3 ? 0 : 1 + Math.floor(rng() * 2)));
  const P = { R, C, tiles }, zero = new Array(R * C).fill(0);
  let loops = countLoops(P, zero);
  for (let it = 0; it < 2000 && loops > 1 && groups.length; it++) {
    const gi = Math.floor(rng() * groups.length), old = choices[gi];
    choices[gi] = setGroup(gi, Math.floor(rng() * 3));
    const l2 = countLoops(P, zero);
    if (l2 <= loops) loops = l2; else choices[gi] = setGroup(gi, old);
  }
  return loops === 1 ? P : null;
}
const CORNER_ARC = ["12", "23", "01", "03"]; // the arc in each tile around a dot: tile up-left, up-right, down-left, down-right
function kolamScore(P) {
  const { R, C, tiles } = P, keys = tiles.map(t => new Set(t.map(([a, b]) => a < b ? `${a}${b}` : `${b}${a}`)));
  let wrapped = 0, circles = 0;
  for (let r = 1; r < R; r++) for (let c = 1; c < C; c++) {
    const around = [(r - 1) * C + c - 1, (r - 1) * C + c, r * C + c - 1, r * C + c];
    const n = around.reduce((s, t, k) => s + (keys[t].has(CORNER_ARC[k]) ? 1 : 0), 0);
    if (n >= 1) wrapped++; if (n === 4) circles++;
  }
  const dots = (R - 1) * (C - 1), fours = tiles.filter(t => t.length === 2).length;
  return wrapped / dots + 0.35 * fours / (R * C) + 0.15 * circles / dots;
}
function genSolution(rng, R, C) {
  const found = [];
  for (let attempt = 0; attempt < 400 && (attempt < 36 || !found.length); attempt++) {
    const kind = attempt % 6 === 5 ? "none" : R !== C || R % 2 === 1 ? "rot2" : attempt % 3 === 2 ? "rot2" : "rot4";
    const P = buildCandidate(rng, R, C, kind);
    if (P) found.push([kolamScore(P) + (kind === "none" ? 0 : 0.25), P]);
  }
  if (!found.length) throw new Error("Could not draw a kolam");
  // Pick at random among the best designs so boards of the same size don't repeat.
  const best = Math.max(...found.map(f => f[0]));
  const good = found.filter(f => f[0] >= best - 0.08);
  return good[Math.floor(rng() * good.length)][1];
}
function generate(seedStr, R, C) {
  const rng = seeded(seedStr), P = genSolution(rng, R, C);
  for (let t = 0; t < 100; t++) {
    const rots = P.tiles.map(() => Math.floor(rng() * 4));
    const par = P.tiles.reduce((s, tile, i) => s + tapsToFit(tile, rots[i]), 0);
    if (looseEnds(P, rots).length >= 4 && par >= R * C * 0.6) return { P, start: rots, par };
  }
  const rots = P.tiles.map(() => 1);
  return { P, start: rots, par: P.tiles.reduce((s, tile, i) => s + tapsToFit(tile, 1), 0) };
}



// ---------- daily puzzles ----------
// The day decides the board size; the puzzle itself comes from a seed, so every player gets the same one.
export const SIZES = { 1: 5, 2: 5, 3: 6, 4: 6, 5: 6, 6: 7, 0: 7 };
export function sizeForDay(day) {
  const [y, m, d] = day.split("-").map(Number);
  return SIZES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}
export function puzzleForDay(day) {
  const N = sizeForDay(day), z = generate("kolam3-" + day, N, N);
  return { day, N, tiles: z.P.tiles, start: z.start, par: parFor(z.P, z.start) };
}
// A puzzle is solved when every piece connects, with no loose ends. (It may then form more than one loop:
// players can't tell those apart from one line, so it shouldn't stop them winning.)
export function isSolved(P, rots) {
  return rots.length === P.tiles.length && looseEnds(P, rots).length === 0;
}
// Fewest clockwise taps until a tile's ends point the way the solution needs. A four-way tile always fits,
// whichever way it's turned, so it never needs a tap.
export function tapsToConnect(pairs, rot) {
  const goal = maskOf(pairs, 0);
  for (let t = 0; t < 4; t++) if (maskOf(pairs, (rot + t) % 4) === goal) return t;
  return 0;
}
// Par: the taps needed to connect everything from the scrambled start.
export function parFor(P, start) {
  return P.tiles.reduce((s, tile, i) => s + tapsToConnect(tile, ((start[i] % 4) + 4) % 4), 0);
}

export { seeded, generate, genSolution, looseEnds, countLoops, tapsToFit, rotPairs, kolamScore };
