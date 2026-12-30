// Hair, grown in code on whatever head is loaded (so it follows the sex, the dials and a photo-shaped head; nothing to download).
// Three layers per style, blended so no edge ever ends in a line:
//   1. a soft shade painted on the scalp (a small map over the head, read by the skin shader),
//   2. "shells": thin stacked layers of tiny dots that read as very short hairs (buzz cut, fades, hairlines),
//   3. "locks": thousands of thin solid strips combed over the head, each narrowing to a point, shaded like strands.
const PI = Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const lerpT = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return mix(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };

// ---------- where hair grows ----------
// The hairline: turn round the head in degrees (0 = nose, 180 = back of the neck) -> height over the eye line, metres on the male head.
const LINE = [[0, .073], [14, .074], [28, .078], [38, .077], [46, .068], [53, .049], [59, .030], [65, .012], [70, -.012], [75, -.024], [81, -.023], [85, .002], [90, .020], [100, .026], [110, .021], [117, .004], [122, -.018], [130, -.042], [148, -.062], [163, -.071], [180, -.073]];
const MW = 128, MH = 96, Y0 = -0.12, YH = 0.26; // the head map: across = turn, up = height
// Landmarks + signed distance (metres) inside the hairline for any turn/height; kept on the geometry.
export function headMap(T, geo, P) {
  const p = geo.attributes.position, c = geo.attributes.color, n = p.count, E = P.Head.y + 0.03, zc = P.Head.z + 0.01, body = new Uint8Array(n);
  let top = 0, X0 = 0; for (let i = 0; i < n; i++) if (c.getX(i) > 0.5 && c.getY(i) < 0.5 && c.getZ(i) > 0.5) { body[i] = 1; top = Math.max(top, p.getY(i) - E); }
  const k = top / 0.1197;
  for (let i = 0; i < n; i++) if (body[i]) { const y = (p.getY(i) - E) / k; if (y > 0.036 && y < 0.06) X0 = Math.max(X0, Math.abs(p.getX(i))); }
  for (let i = 0; i < n; i++) if (body[i]) { const x = Math.abs(p.getX(i)), y = (p.getY(i) - E) / k, a = Math.atan2(x, p.getZ(i) - zc) * 180 / PI; if (y < 0.034 && y > -0.075 && a > 72 && a < 132 && x > X0 + 0.0015) body[i] = 2; } // the ears
  for (let i = 0; i < n; i++) if (body[i] === 1 && Math.hypot(p.getX(i), p.getZ(i) - zc) < 0.035 * k && (p.getY(i) - E) / k < 0.07 && (p.getY(i) - E) / k > -0.1) body[i] = 3; // the inside of the mouth
  const pts = LINE.map(([a, y]) => [a / 180 * PI * 0.085, y]), sd = new Float32Array(MW * MH);
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const x = (i / (MW - 1)) * PI * 0.085, y = Y0 + (j / (MH - 1)) * YH; let d = 1e9;
    for (let e = 1; e < pts.length; e++) { const [ax, ay] = pts[e - 1], [bx, by] = pts[e], ux = bx - ax, uy = by - ay, t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy), 0, 1); d = Math.min(d, Math.hypot(x - ax - ux * t, y - ay - uy * t)); }
    sd[j * MW + i] = y > lerpT(LINE, (i / (MW - 1)) * 180) ? d : -d;
  }
  const data = new Uint8Array(MW * MH * 4), tex = new T.DataTexture(data, MW, MH, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter;
  for (let i = 0; i < MW * MH; i++) data[4 * i] = clamp(Math.round((sd[i] / 0.08 + 0.5) * 255), 0, 255);
  tex.needsUpdate = true;
  return (geo.userData.hair = { E, zc, k, X0, body, sd, tex, frame: new T.Vector4(E, zc, k, 0) });
}
const samp = (H, a, y) => { const x = clamp(Math.abs(a) / PI, 0, 1) * (MW - 1), v = clamp((y - Y0) / YH, 0, 1) * (MH - 1), i = Math.min(MW - 2, x | 0), j = Math.min(MH - 2, v | 0), fx = x - i, fy = v - j, s = H.sd, o = j * MW + i; return mix(mix(s[o], s[o + 1], fx), mix(s[o + MW], s[o + MW + 1], fx), fy); };
// GLSL for the same map: R = distance inside the hairline, G = how dark the scalp is painted, B = how thick the short hairs grow
export const MAP_GLSL = `
uniform sampler2D uHMap; uniform vec4 uHFrame;
vec4 hairMap(vec3 p) { vec3 q = vec3(abs(p.x), p.y - uHFrame.x, p.z - uHFrame.y) / uHFrame.z; vec4 m = texture2D(uHMap, vec2(atan(q.x, q.z) / 3.14159265, (q.y + 0.12) / 0.26)); m.x = (m.x - 0.5) * 0.08; return m; }`;

// ---------- styles ----------
// Heights/lengths in metres on the male head (scaled for the female one). q = place on the head: x to its left, y over the eyes, z forward.
// r = the root: a = turn (degrees, 0 nose .. 180 back), y, d = distance inside the hairline, x, s = side (+1 left / -1 right), u,v,w = random.
const whorl = (q, wx = -0.012, wy = 0.1, wz = -0.066) => { const x = q[0] - wx, y = q[1] - wy, z = q[2] - wz; const a = x - 0.45 * z, c = z + 0.45 * x, l = Math.hypot(a, y, c) || 1; return [a / l, y / l, c / l]; }; // hair grows out of the crown in a loose spiral
const topOf = (r) => ss(0.052, 0.088, r.y), frontOf = (r) => ss(62, 40, r.a) * ss(0.05, 0.07, r.y);
const fade = (d, lo = 0.001, hi = 0.0055) => mix(lo, hi, ss(0.002, 0.034, d));
const crown = (q) => { const x = q[0], y = q[1] - 0.1, z = q[2] + 0.03, l = Math.hypot(x, y, z) || 1; return [x / l, y / l - 0.15, z / l]; }; // straight hair falls away from the crown on every side
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const soft = (a) => mix(0.012, 0.030, ss(45, 72, a)); // the fade: short at the forehead, long at the sideburns, round the ears and at the nape
const paintS = (d, a) => 0.7 * ss(-0.004, soft(a), d) + 0.25 * ss(0.01, 0.035, d), thinS = (d, a) => ss(-0.002, soft(a), d), edge = (a) => mix(0.011, 0.024, ss(45, 72, a)), paintL = (d, a) => 0.95 * ss(-0.003, edge(a), d), thinL = (d, a) => ss(-0.002, edge(a), d);
const paintT = (d, a) => 0.95 * ss(-0.003, mix(0.010, 0.013, ss(45, 72, a)), d); // combed-back styles: the roots show, so the scalp is shaded right up to the hairline
const wisp = (d) => mix(0.001, 0.0035, ss(0, 0.012, d)); // baby hairs along the hairline of the long styles
export const STYLES = {
  buzz: { paint: (d, a) => 0.8 * ss(-0.004, 0.8 * soft(a), d), thin: (d, a) => ss(-0.002, 0.7 * soft(a), d), shell: (d) => mix(0.001, 0.0042, ss(0, 0.016, d)), locks: null },
  short02: { // textured crop: short, faded sides; choppy top pushed forward
    paint: paintS, thin: thinS, shell: (d) => fade(d),
    locks: { n: 6400, w: 0.0026, rows: 5, clump: [420, 0.55],
      len: (r) => { const t = Math.max(topOf(r), frontOf(r)); return mix(mix(0.004, 0.017, ss(0.012, 0.045, r.d)), mix(0.032, 0.046, r.u), t); },
      keep: (r) => Math.max(ss(0.010, 0.034, r.d), frontOf(r) * ss(0, 0.006, r.d)), h: (r) => mix(0.0035, 0.013, Math.max(topOf(r), 0.6 * frontOf(r))),
      dir: (q, r) => { const w = whorl(q), t = topOf(r); return [w[0] + 0.2 * t, w[1] - 0.5 * (1 - t), w[2] + 0.35 * t]; }, wild: 0.35 } },
  short04: { // slicked back, close to the head
    paint: paintS, thin: thinS, shell: (d) => fade(d, 0.001, 0.005), shine: 1.5,
    locks: { n: 6000, w: 0.0026, rows: 6, clump: [380, 0.35], stiff: 0.6,
      len: (r) => mix(mix(0.006, 0.026, ss(0.008, 0.04, r.d)), 0.06, Math.max(topOf(r), frontOf(r))), keep: (r) => Math.max(ss(0.008, 0.028, r.d), Math.max(frontOf(r), ss(75, 55, r.a)) * ss(0, 0.006, r.d)),
      h: (r) => mix(0.003, 0.008, topOf(r)),
      dir: (q, r) => blend(blend([-0.4 * q[0], 0.1, -1], [0, -0.55, -1], ss(0.085, 0.02, q[1])), [-1.5 * q[0], -1, -0.15], ss(-0.03, -0.1, q[2])), wild: 0.1, deep: 0.62, vary: 0.45 } },
  short01: { // side part, combed over, tapered sides
    paint: paintS, thin: thinS, shell: (d) => fade(d), shine: 1.2,
    locks: { n: 6400, w: 0.0026, rows: 6, clump: [380, 0.45], part: 0.032, stiff: 0.65,
      len: (r) => mix(mix(0.005, 0.02, ss(0.01, 0.045, r.d)), r.x > 0.032 ? 0.036 : 0.062, Math.max(topOf(r), frontOf(r))),
      keep: (r) => Math.max(ss(0.010, 0.032, r.d), frontOf(r) * ss(0, 0.006, r.d)), h: (r) => mix(0.0035, r.x > 0.032 ? 0.006 : 0.016, Math.max(topOf(r), 0.9 * frontOf(r))),
      dir: (q, r) => { const c = ss(-0.03, -0.07, q[2]), over = r.x > 0.032 ? [1, -0.4, -0.35] : [-1, 0.1, -0.35], w = whorl(q); return blend(blend([0, -1, -0.35], over, Math.max(topOf(r), frontOf(r)) * ss(0.03, 0.06, q[1])), [w[0], w[1] - 0.3, w[2]], c); }, wild: 0.13, vary: 0.65 } },
  short03: { // long fringe swept over from a side part, ears half covered
    paint: paintL, thin: thinL, shell: wisp, layers: 4, shine: 1.3,
    locks: { n: 4600, w: 0.0036, rows: 7, clump: [330, 0.5], part: 0.034, stiff: 0.5,
      len: (r) => mix(mix(0.022, 0.034, r.u), r.x > 0.034 ? 0.062 : 0.118, Math.max(topOf(r), frontOf(r))) * ss(-0.02, 0.03, r.d + 0.01), keep: (r) => ss(0, 0.012, r.d),
      h: (r) => mix(0.006, r.x > 0.034 ? 0.009 : 0.02, Math.max(topOf(r), frontOf(r))),
      dir: (q, r) => { const side = r.x > 0.034 ? [0.7, -0.8, -0.3] : blend([-1, -0.12, 0.35], [-0.2, -1, -0.45], ss(-0.045, -0.078, q[0])), w = whorl(q); return blend(blend([0, -1, -0.12], side, Math.max(topOf(r), frontOf(r))), [w[0], w[1] - 0.5, w[2]], ss(-0.03, -0.07, r.z)); }, wild: 0.12 } },
  bob02: { // chin-length bob from a side part
    paint: paintL, thin: thinL, shell: wisp, layers: 4, shine: 1.3,
    locks: { n: 4200, w: 0.0044, rows: 8, clump: [260, 0.35], part: 0.03, ears: true, fall: true, low: 0.2, max: 0.27, stiff: 0.45,
      cut: (r) => -0.088 - 0.012 * ss(120, 40, r.a) + 0.012 * r.u * r.u, keep: (r) => ss(0, 0.01, r.d), h: () => 0.02, tuck: 0.35, hug: 0.6,
      dir: (q, r) => { const g = r.x > 0.03 ? 1 : -1, b = ss(-0.03, -0.055, r.z); return blend(blend([g, -0.25, 0.12], crown(q), b), [0, -1, -0.04], Math.max(ss(0.035, 0.07, q[0] * g), ss(-0.05, -0.09, q[2]))); }, wild: 0.06 } },
  bob01: { // swoop: long at the front, stacked short at the neck
    paint: paintL, thin: thinL, shell: wisp, layers: 4, shine: 1.4,
    locks: { n: 4200, w: 0.0044, rows: 8, clump: [260, 0.4], part: 0.038, ears: true, fall: true, low: 0.2, max: 0.27, stiff: 0.42,
      cut: (r) => mix(-0.098, -0.05, ss(45, 165, r.a)) + (r.x > 0.038 ? 0.012 : 0) + 0.014 * r.u * r.u, keep: (r) => ss(0, 0.01, r.d), h: (r) => mix(0.017, 0.026, topOf(r)), tuck: 0.6, hug: 0.65,
      dir: (q, r) => { const g = r.x > 0.038 ? 1 : -1, b = ss(-0.03, -0.055, r.z), f = g < 0 ? 0.5 : 0.05; return blend(blend([g, -0.2, f], crown(q), b), [0, -1, g < 0 ? 0.08 : 0], Math.max(ss(0.045, 0.078, q[0] * g), ss(-0.05, -0.09, q[2]))); }, wild: 0.06 } },
  long01: { // centre part, falling behind the shoulders
    paint: paintL, thin: thinL, shell: wisp, layers: 4, shine: 1.3,
    locks: { n: 3500, w: 0.0058, rows: 10, clump: [240, 0.45], part: 1e-6, ears: true, fall: true, low: 0.46, max: 0.5, stiff: 0.42,
      cut: (r) => -0.31 + 0.05 * r.u * r.u, keep: (r) => ss(0, 0.01, r.d), h: () => 0.017,
      dir: (q, r) => { const g = r.x > 0 ? 1 : -1, b = ss(-0.03, -0.055, r.z), back = q[1] > -0.09 ? 0.66 * ss(-0.05, 0.03, q[2]) : 1.5 * ss(-0.1, -0.03, q[2]); return blend(blend([g, -0.3, -0.25], crown(q), b), [0, -1, -back], Math.max(ss(0.03, 0.072, q[0] * g), ss(-0.05, -0.09, q[2]))); }, wild: 0.07 } },
  ponytail01: { // pulled back to a high tie
    paint: paintT, thin: thinL, shell: wisp, layers: 4, shine: 1.6, tie: [0, 0.052, -0.116],
    locks: { n: 3000, w: 0.0036, rows: 8, clump: [260, 0.3], ears: false, low: 0.4, stiff: 0.6, max: 0.26, end: 0.013, keep: (r) => ss(-0.001, 0.003, r.d) * (r.a < 96 ? ss(0.012, 0.03, r.y) : 1), h: () => 0.006, wild: 0.05, deep: 0.7 },
    tail: { n: 560, w: 0.0056, rows: 9, len: 0.29, r: [[0, 0.010], [0.12, 0.017], [0.4, 0.029], [0.8, 0.022], [1, 0.006]], out: [0, 0.3, -1], sag: 0.2 } },
  braid01: { // brushed back into a braid down the back
    paint: paintT, thin: thinL, shell: wisp, layers: 4, shine: 1.5, tie: [0, -0.036, -0.104],
    locks: { n: 3400, w: 0.004, rows: 9, clump: [240, 0.4], part: 0.03, low: 0.46, stiff: 0.5, max: 0.32, end: 0.013, keep: (r) => ss(-0.001, 0.003, r.d) * (r.a < 96 ? ss(0.012, 0.03, r.y) : 1), h: () => 0.010, wild: 0.06, deep: 0.65,
      dir: (q, r, v, T) => { const g = r.x > 0.03 ? 1 : -1, t = Math.max(ss(0.02, 0.07, q[0] * g), ss(-0.02, -0.06, q[2])); const e = q[1] > -0.02 ? ss(-0.045, 0.0, q[2]) : 0, W = [mix(T[0], g * 0.066, e), mix(T[1], 0.04, e), mix(T[2], -0.04, e)], l = Math.hypot(W[0] - q[0], W[1] - q[1], W[2] - q[2]) || 1; return blend([g, -0.25, -0.45], [(W[0] - q[0]) / l, (W[1] - q[1]) / l, (W[2] - q[2]) / l], t); } },
    tail: { braid: 3, n: 640, w: 0.0042, rows: 16, len: 0.3, r: [[0, 0.011], [0.15, 0.0125], [0.8, 0.0095], [0.86, 0.006], [0.93, 0.010], [1, 0.002]], out: [0, -0.4, -0.8], sag: 0.5 } },
  afro01: { // short natural curls
    paint: paintL, thin: thinL, shell: (d) => fade(d, 0.0012, 0.006), shine: 0.9,
    locks: { n: 3900, w: 0.0026, rows: 9, clump: [500, 0.25], coil: [0.0036, 1.7], out: 1.5, stiff: 0.8, len: (r) => mix(0.009, 0.03, ss(0.0, 0.035, r.d)), keep: (r) => ss(0.003, 0.018, r.d) * (r.a < 90 ? ss(-0.01, 0.02, r.y) : 1), h: () => 0.03, dir: (q, r) => [r.u - 0.5, r.v - 0.6, r.w - 0.5], wild: 0.6 } },
};
for (const id of ['ponytail01']) STYLES[id].locks.dir = (q, r, v, T) => [T[0] - q[0], T[1] - q[1], T[2] - q[2]];

// ---------- the head as a smooth surface ----------
// Distance and direction out of the skin at any point near it, blended from the nearest points of the mesh and remembered on a grid.
function surface(geo, H, ears, yLow) {
  const p = geo.attributes.position, nr = geo.attributes.normal, seen = new Set(), V = [], h = 0.008;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < yLow || H.body[i] === 3 || (H.body[i] === 2 && !ears) || (!H.body[i] && y > H.E - 0.13)) continue; if (Math.abs(p.getX(i)) > 0.26) continue;
    const key = Math.round(p.getX(i) * 2000) * 4e6 + Math.round(y * 2000) * 2000 + Math.round(p.getZ(i) * 2000); if (seen.has(key)) continue; seen.add(key);
    V.push(p.getX(i), y, p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i)); }
  const x0 = -0.27, z0 = -0.3, NX = 69, NZ = 76, NY = Math.ceil((H.E + 0.21 - yLow) / h) + 2, G = new Float32Array(NX * NY * NZ * 4), done = new Uint8Array(NX * NY * NZ);
  // buckets of points, 3 cm wide
  const b = 0.03, B = new Map(), bk = (x, y, z) => (Math.floor(x / b) + 64) * 65536 + (Math.floor(y / b) + 64) * 256 + Math.floor(z / b) + 64;
  for (let i = 0; i < V.length; i += 6) { const k = bk(V[i], V[i + 1], V[i + 2]); let a = B.get(k); if (!a) B.set(k, (a = [])); a.push(i); }
  const node = (i, j, l) => { const o = (j * NZ + l) * NX + i; if (done[o]) return o * 4; done[o] = 1;
    const x = x0 + i * h, y = yLow + j * h, z = z0 + l * h, c = []; let bd = 1e9;
    for (let R = 1; R < 5 && !(bd < (R - 1) * b); R++) { c.length = 0; bd = 1e9; for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) { const a = B.get(bk(x + dx * b, y + dy * b, z + dz * b)); if (a) for (const e of a) { const d = (V[e] - x) ** 2 + (V[e + 1] - y) ** 2 + (V[e + 2] - z) ** 2; c.push(e, d); if (d < bd) bd = d; } } bd = Math.sqrt(bd); }
    const s = 0.006 + 0.45 * bd, k = -0.5 / (s * s); let W = 0, D = 0, nx = 0, ny = 0, nz = 0, m = bd * bd;
    for (let e = 0; e < c.length; e += 2) { const g = Math.exp(k * (c[e + 1] - m)); if (g < 1e-3) continue; const v = c[e]; W += g; nx += g * V[v + 3]; ny += g * V[v + 4]; nz += g * V[v + 5]; D += g * ((x - V[v]) * V[v + 3] + (y - V[v + 1]) * V[v + 4] + (z - V[v + 2]) * V[v + 5]); }
    const L = Math.hypot(nx, ny, nz) || 1; G[4 * o] = nx / L; G[4 * o + 1] = ny / L; G[4 * o + 2] = nz / L; G[4 * o + 3] = W ? D / W : 0.2; return o * 4; };
  return (x, y, z, out) => { const fx = clamp((x - x0) / h, 0, NX - 1.001), fy = clamp((y - yLow) / h, 0, NY - 1.001), fz = clamp((z - z0) / h, 0, NZ - 1.001), i = fx | 0, j = fy | 0, l = fz | 0, u = fx - i, v = fy - j, w = fz - l;
    out[0] = out[1] = out[2] = out[3] = 0;
    for (let e = 0; e < 8; e++) { const a = e & 1, bb = (e >> 1) & 1, c = e >> 2, g = (a ? u : 1 - u) * (bb ? v : 1 - v) * (c ? w : 1 - w), o = node(i + a, j + bb, l + c); out[0] += g * G[o]; out[1] += g * G[o + 1]; out[2] += g * G[o + 2]; out[3] += g * G[o + 3]; }
    const L = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= L; out[1] /= L; out[2] /= L; return out; };
}

// ---------- combing ----------
function comb(geo, H, st, S) {
  const L = st.locks; let tie = st.tie; if (tie) { const t = [0, 0, 0, 0], p = [tie[0] * H.k, tie[1] * H.k + H.E, tie[2] * H.k + H.zc]; S(...p, t); tie = [0, tie[1] + t[1] * (0.008 - t[3] / H.k), tie[2] + t[2] * (0.008 - t[3] / H.k)]; } // sit the hair tie right on this head
  const rand = rng(11), pos = geo.attributes.position, rs = geo.attributes.rest, idx = geo.index.array, k = H.k, tris = [], area = []; let sum = 0;
  const Y = (i) => (rs.getY(i) - H.E) / k, A = (i) => Math.atan2(rs.getX(i), rs.getZ(i) - H.zc);
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (H.body[a] !== 1 || H.body[b] !== 1 || H.body[c] !== 1 || Y(a) < -0.09) continue;
    if (Math.max(samp(H, A(a), Y(a)), samp(H, A(b), Y(b)), samp(H, A(c), Y(c))) < 0) continue;
    const ux = pos.getX(b) - pos.getX(a), uy = pos.getY(b) - pos.getY(a), uz = pos.getZ(b) - pos.getZ(a), vx = pos.getX(c) - pos.getX(a), vy = pos.getY(c) - pos.getY(a), vz = pos.getZ(c) - pos.getZ(a);
    sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); tris.push(a, b, c); area.push(sum); }
  const pick = (t) => { let lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < t) lo = m + 1; else hi = m; } return lo; };
  const s4 = [0, 0, 0, 0], R = L.rows, strands = [];
  const root = (jit) => { const t = pick(((jit + rand()) / L.n) % 1 * sum) * 3; let u = rand(), v = rand(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, a = tris[t], b = tris[t + 1], c = tris[t + 2], g = (A3, i) => A3.getComponent(a, i) * w + A3.getComponent(b, i) * u + A3.getComponent(c, i) * v;
    const p = [g(pos, 0), g(pos, 1), g(pos, 2)]; if (L.part && Math.abs(p[0] / k - L.part) < 0.006 && p[2] > H.zc - 0.045 * k) p[0] = (L.part + (p[0] / k > L.part ? 0.0004 : -0.0004)) * k; // both sides of a parting start on one clean line
    const q = [L.part ? p[0] / k : g(rs, 0) / k, (g(rs, 1) - H.E) / k, (g(rs, 2) - H.zc) / k], an = Math.atan2(q[0], q[2]);
    return { p, q, a: Math.abs(an) * 180 / PI, x: q[0], y: q[1], z: q[2], s: q[0] < 0 ? -1 : 1, d: samp(H, an, q[1]), u: rand(), v: rand(), w: rand(), src: [a, b, c], wt: [w, u, v] }; };
  const N = L.max ? 26 : R; // long styles take small steps, then keep only the part up to the cut
  const walk = (r) => { // one strand, root to tip: follow the comb, settle at its own height, fall if long, never enter the head
    const len = L.max ? L.max * k : L.len(r) * k * mix(L.vary || 0.82, 1.1, r.v), ds = len / N, hT = (L.h(r) * k) * mix(0.25, 1, Math.sqrt(r.w)), P = [], wd = L.wild || 0, cut = L.cut ? L.cut(r) : -9;
    let [x, y, z] = r.p, dx = 0, dy = 0, dz = 0, run = N; const c0 = r.cx || 0, c1 = r.cy || 0, c2 = r.cz || 0;
    S(x, y, z, s4); x += s4[0] * (0.0004 - s4[3]); y += s4[1] * (0.0004 - s4[3]); z += s4[2] * (0.0004 - s4[3]); P.push(x, y, z);
    for (let i = 1; i <= N; i++) {
      S(x, y, z, s4); const nx = s4[0], ny = s4[1], nz = s4[2], d = s4[3], q = [x / k, (y - H.E) / k, (z - H.zc) / k], g0 = L.fall ? 1 - ss(0.045, 0.018, d) : 0, t = g0 ? blend(L.dir(q, r, i / N, tie), [0, -1, 0], g0) : L.dir(q, r, i / N, tie);
      if (tie && Math.hypot(tie[0] - q[0], tie[1] - q[1], tie[2] - q[2]) < L.end) { run = i - 1; break; }
      const near = L.fall ? ss(0.05, 0.012, d) * ss(-0.01, 0.045, q[1]) : 1;
      let l = Math.hypot(t[0], t[1], t[2]) || 1, tx = t[0] / l + wd * c0, ty = t[1] / l + wd * c1, tz = t[2] / l + wd * c2;
      const dt = tx * nx + ty * ny + tz * nz; tx -= nx * dt * near; ty -= ny * dt * near; tz -= nz * dt * near; l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const e = L.max ? Math.min(1, i / N * 3.5) : i / N; let lift = clamp((hT * Math.sin(Math.min(1, e * 1.6) * PI / 2) - d) / ds, L.fall ? -0.25 : -0.9, 1.1) * near; if (L.fall) lift -= (L.hug || 0.22) * ss(hT, hT + 0.02, d) * (1 - near); if (L.out) lift = L.out;
      if (L.tuck && q[1] < -0.045) lift -= L.tuck * ss(-0.045, -0.09, q[1]) * ss(0.004, 0.02, d);
      tx += nx * lift; ty += ny * lift; tz += nz * lift; l = Math.hypot(tx, ty, tz) || 1;
      const m = i === 1 ? 1 : L.stiff || 0.75; dx = mix(dx, tx / l, m); dy = mix(dy, ty / l, m); dz = mix(dz, tz / l, m); l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      x += dx * ds; y += dy * ds; z += dz * ds;
      S(x, y, z, s4); const mn = 0.0008 + (L.fall ? 0.005 : 0.0022) * r.w + (L.low > 0.3 ? 0.013 * ss(0.15, 0.19, (H.E - y) / k) : 0); if (s4[3] < mn) { const f = mn - s4[3]; x += s4[0] * f; y += s4[1] * f; z += s4[2] * f; }
      P.push(x, y, z);
      if ((y - H.E) / k < cut) { run = i - 1 + clamp((P[3 * i - 2] - H.E - cut * k) / Math.max(1e-5, P[3 * i - 2] - y), 0, 1); break; }
    }
    const O = new Float32Array((R + 1) * 3); for (let j = 0; j <= R; j++) { const a = Math.min(run, P.length / 3 - 1) * (L.max ? Math.pow(j / R, 1.45) : j / R), b = Math.min(P.length / 3 - 1, Math.floor(a)), c = Math.min(P.length / 3 - 1, b + 1), f = a - b; for (let e = 0; e < 3; e++) O[3 * j + e] = mix(P[3 * b + e], P[3 * c + e], f); }
    r.P = O; r.len = run * ds; return r; };
  const curl = (r) => { const [cr, ct] = L.coil, Q = r.P, ph = r.u * 6.283, sg = r.v > 0.5 ? 1 : -1; let ax = Q[3 * R] - Q[0], ay = Q[3 * R + 1] - Q[1], az = Q[3 * R + 2] - Q[2], l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
    let ux = ay, uy = -ax, uz = 0; l = Math.hypot(ux, uy); if (l < 0.2) { ux = 0; uy = az; uz = -ay; l = Math.hypot(uy, uz); } ux /= l; uy /= l; uz /= l; const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
    for (let j = 1; j <= R; j++) { const v = j / R, a = ph + sg * v * 6.283 * ct, g = cr * k * Math.min(1, v * 2.5) * mix(0.7, 1.25, r.w) * Math.min(1, r.len / (0.022 * k)), c = Math.cos(a) * g, s = Math.sin(a) * g; Q[3 * j] += ux * c + vx * s; Q[3 * j + 1] += uy * c + vy * s; Q[3 * j + 2] += uz * c + vz * s; } };
  const [nc, conv] = L.clump, C = [], cell = 0.014, CM = new Map(), ck = (p) => (Math.floor(p[0] / cell) + 99) * 1e6 + (Math.floor(p[1] / cell) + 999) * 1000 + Math.floor(p[2] / cell) + 99;
  for (let i = 0; i < nc; i++) { let r = root(i * L.n / nc); for (let t = 0; t < 9 && r.d < 0.002; t++) r = root(i * L.n / nc); r.w = 0.7; r.cx = rand() * 2 - 1; r.cy = rand() * 2 - 1; r.cz = rand() * 2 - 1; r.tone = rand(); walk(r); C.push(r); const key = ck(r.p); (CM.get(key) || CM.set(key, []).get(key)).push(r); }
  for (let i = 0; i < L.n; i++) {
    const r = root(i); if (r.d < 0 || (L.keep && rand() > L.keep(r))) continue;
    let c = null, bd = 1e9; for (let R2 = 1; R2 < 3 && !c; R2++) for (let e = -R2; e <= R2; e++) for (let f = -R2; f <= R2; f++) for (let g = -R2; g <= R2; g++) { const a = CM.get(ck([r.p[0] + e * cell, r.p[1] + f * cell, r.p[2] + g * cell])); if (a) for (const o of a) { const d = (o.p[0] - r.p[0]) ** 2 + (o.p[1] - r.p[1]) ** 2 + (o.p[2] - r.p[2]) ** 2; if (d < bd && (!L.part || r.z < -0.055 || (o.x > L.part) === (r.x > L.part))) { bd = d; c = o; } } }
    if (c) { r.cx = mix(rand() * 2 - 1, c.cx, 0.75); r.cy = mix(rand() * 2 - 1, c.cy, 0.75); r.cz = mix(rand() * 2 - 1, c.cz, 0.75); } r.tone = c ? c.tone : 0.5; walk(r);
    const E3 = 3 * R; if (c && conv && (r.P[E3] - r.p[0]) * (c.P[E3] - c.p[0]) + (r.P[E3 + 1] - r.p[1]) * (c.P[E3 + 1] - c.p[1]) + (r.P[E3 + 2] - r.p[2]) * (c.P[E3 + 2] - c.p[2]) > 0.55 * Math.hypot(r.P[E3] - r.p[0], r.P[E3 + 1] - r.p[1], r.P[E3 + 2] - r.p[2]) * Math.hypot(c.P[E3] - c.p[0], c.P[E3 + 1] - c.p[1], c.P[E3 + 2] - c.p[2])) for (let j = 1; j <= R; j++) { const m = conv * Math.pow(j / R, 1.3); for (let e = 0; e < 3; e++) r.P[3 * j + e] = mix(r.P[3 * j + e], c.P[3 * j + e] + (r.p[e] - c.p[e]) * 0.25, m * ss(0.016, 0.006, Math.sqrt(bd))); }
    if (L.fall) { let out = 0; for (let j = 0; j <= R; j++) { const y = (r.P[3 * j + 1] - H.E) / k, z = (r.P[3 * j + 2] - H.zc) / k; if ((y < -0.12 && z > 0.02 && L.low > 0.3) || (y < 0 && z > 0.07 && Math.abs(r.P[3 * j]) / k < 0.052) || (z > 0 && L.part && r.z > -0.05 && ((r.P[3 * j] / k - L.part) * (r.x - L.part) < 0) && Math.abs(r.P[3 * j] / k - L.part) > 0.004) || (L.low > 0.3 && y > 0.045 && z > 0.03 && samp(H, Math.atan2(r.P[3 * j] / k, z), y) < -0.004)) out = 1; } if (out) continue; } // no lone strands in front of the face or chest
    if (L.coil) curl(r);
    if (r.len > 0.002) strands.push(r);
  }
  // gathered hair below the tie: a ponytail, or a braid of three ropes
  const tl = st.tail; if (tl) {
    const t0 = [tie[0] * k, tie[1] * k + H.E, tie[2] * k + H.zc], M = 40, cen = [], ds = tl.len * k / M; let [x, y, z] = t0, [dx, dy, dz] = tl.out, near = 0, nb = 1e9;
    for (let i = 0; i < pos.count; i++) { const e = (pos.getX(i) - t0[0]) ** 2 + (pos.getY(i) - t0[1]) ** 2 + (pos.getZ(i) - t0[2]) ** 2; if (H.body[i] === 1 && e < nb) { nb = e; near = i; } }
    for (let i = 0; i <= M; i++) { cen.push([x, y, z]); const g = 1 - Math.pow(1 - tl.sag, 6 / M * 3); dx = mix(dx, 0, g); dy = mix(dy, -1, g); dz = mix(dz, 0, g); const l = Math.hypot(dx, dy, dz); x += dx / l * ds; y += dy / l * ds; z += dz / l * ds; S(x, y, z, s4); const mn = (tl.braid ? 0.016 : 0.019) * k; if (s4[3] < mn && i > 2) { const f = (mn - s4[3]) * 0.6; x += s4[0] * f; y += s4[1] * f * 0.3; z += s4[2] * f; } }
    const C3 = (v) => { const a = clamp(v, 0, 1) * M, i = Math.min(M - 1, a | 0), f = a - i; return [0, 1, 2].map((e) => mix(cen[i][e], cen[i + 1][e], f)); };
    const RR = tl.rows, put = (r, Q, tone, dark) => strands.push(Object.assign(r, { P: Q, rows: Q.length / 3 - 1, src: [near, near, near], wt: [1, 0, 0], tone, dark, W: tl.w, low: 1, len: 1 }));
    for (let i = 0; i < tl.n; i++) { const r = { u: rand(), v: rand(), w: rand() }, Q = new Float32Array((RR + 1) * 3), th = rand() * 6.283, rho = Math.sqrt(mix(0.25, 1, rand())), rope = i % 3, v0 = tl.braid ? rand() * 0.72 : 0, v1 = tl.braid ? v0 + 0.3 : mix(0.8, 1, rand()), tone = tl.braid ? r.w : Math.floor(th * 2.2) * 0.37 % 1;
      for (let j = 0; j <= RR; j++) { const v = mix(v0, v1, j / RR), c = C3(v), rr = lerpT(tl.r, v) * k; const c0 = C3(v - 0.04), c1 = C3(v + 0.04), ay = c1[1] - c0[1], az = c1[2] - c0[2], al = Math.hypot(ay, az) || 1; let ox, oz; // across, and out from the back, square to the tail's own line
        if (tl.braid) { const a = v * 6.283 * 3.6 + rope * 2.0944, tw = th + v * 5, tight = ss(0.86, 0.8, v); ox = Math.sin(a) * rr * 0.95 * tight + Math.cos(tw) * rr * 0.72 * rho; oz = Math.sin(2 * a) * rr * 0.62 * tight + Math.sin(tw) * rr * 0.72 * rho; }
        else { ox = Math.cos(th) * rr * rho + 0.003 * Math.sin(v * 9 + r.u * 9) * v; oz = Math.sin(th) * rr * rho * mix(1, 0.8, v); }
        Q[3 * j] = c[0] + ox; Q[3 * j + 1] = c[1] + oz * az / al; Q[3 * j + 2] = c[2] - oz * ay / al; }
      r.axis = C3; r.v0 = v0; r.v1 = v1; put(r, Q, tone, mix(0.55, 1, ss(0.4, 1, rho))); }
    const band = (v, rad, wd) => { const c = C3(v), a = C3(v - 0.03), b = C3(v + 0.03), ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...ax), u = [1, 0, 0], w = [0, ax[2] / l, -ax[1] / l]; // the hair tie
      for (let i = 0; i < 5; i++) { const n = 14, Q = new Float32Array((n + 1) * 3), o = (i - 2) * 0.0016 * k; for (let j = 0; j <= n; j++) { const t = j / n * 6.9; for (let e = 0; e < 3; e++) Q[3 * j + e] = c[e] + (u[e] * Math.cos(t) + w[e] * Math.sin(t)) * rad * k + ax[e] / l * o; } const r = { u: 0.5, v: 0.5, w: 1, axis: () => c, v0: 0, v1: 0, band: 1 }; put(r, Q, 0.5, 0.16); r.W = wd; } };
    band(0.03, 0.0125, 0.0035); if (tl.braid) band(0.86, 0.0085, 0.003);
  }
  return strands;
}

// ---------- shading ----------
const STRAND = `
#if NUM_DIR_LIGHTS > 0
{ vec3 V = normalize(vViewPosition), Tn = normalize(vHT); float sh = vHI.x * 0.22 - 0.11, sp1 = 0.0, sp2 = 0.0; vec3 s1 = vec3(0.0), s2 = vec3(0.0), wrap = vec3(0.0);
  vec3 T1 = normalize(Tn + normal * (sh - 0.10)), T2 = normalize(Tn + normal * (sh + 0.14));
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) { vec3 Lg = directionalLights[i].direction, Hv = normalize(Lg + V); float nl = dot(normal, Lg), vis = smoothstep(-0.15, 0.5, nl);
    float a = dot(T1, Hv), b = dot(T2, Hv); s1 += directionalLights[i].color * vis * pow(max(0.0, 1.0 - a * a), 90.0); s2 += directionalLights[i].color * vis * pow(max(0.0, 1.0 - b * b), 22.0);
    wrap += directionalLights[i].color * (max(0.0, (nl + 0.35) / 1.35) - max(0.0, nl)) * 0.4; }
  vec3 hc = material.diffuseColor; float ao = vHI.z;
  reflectedLight.directDiffuse += wrap * hc * RECIPROCAL_PI * ao; reflectedLight.directSpecular = (s1 * uShine * (0.014 + 0.09 * hc) + s2 * uShine * (0.002 + 0.13 * hc)) * ao * ao; }
#endif
`;
// uGrey 0..1: how much of the hair has gone grey. Single locks turn first (temples ahead of the rest), so half way looks salt-and-pepper.
function lockMat(T, hex, shine, grey, H) {
  const m = new T.MeshStandardMaterial({ color: new T.Color(hex), roughness: 1, metalness: 0, side: T.DoubleSide }), U = { uShine: { value: shine }, uGrey: grey, uHead: { value: H.frame } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 htan; attribute vec4 hinfo; attribute float hu; varying vec3 vHT, vHR; varying vec4 vHI; varying float vHu;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHI = hinfo; vHu = hu; vHR = position;')
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
{ vec3 keepN = objectNormal; objectNormal = htan;
#ifdef USE_SKINNING
  mat4 hm = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; objectNormal = (bindMatrixInverse * hm * bindMatrix * vec4(objectNormal, 0.0)).xyz;
#endif
  vHT = normalMatrix * objectNormal; objectNormal = keepN; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHT, vHR; varying vec4 vHI; varying float vHu; uniform float uShine, uGrey; uniform vec4 uHead;')
      .replace('#include <color_fragment>', `{ // vHI: x random, y root..tip, z depth shade, w lock tone
    float px = max(length(dFdx(vHR)), length(dFdy(vHR))), fine = smoothstep(0.0012, 0.0004, px); // strand lines fade out before they could flicker
    float a = vHu * 5.0 + vHI.x * 40.0, line = 0.5 + 0.5 * sin(a * 3.1 + 2.0 * sin(a * 1.3)); 
    float tone = (vHI.x - 0.5) * 0.34 * mix(0.45, 1.0, fine) + (vHI.w - 0.5) * 0.26 + (line - 0.5) * 0.3 * fine;
    if (uGrey > 0.0) { float low = smoothstep(0.075, 0.02, vHR.y - uHead.x), g = smoothstep(0.0, 0.75, uGrey * (1.75 + 0.35 * low) - fract(vHI.x * 17.31 + vHI.w * 5.7)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.37, 0.355, 0.335), g * 0.9); }
    diffuseColor.rgb *= (1.0 + tone) * mix(0.72, 1.08, smoothstep(0.0, 0.6, vHI.y)) * vHI.z; }`)
      .replace('#include <normal_fragment_begin>', `float faceDirection = 1.0; vec3 normal = normalize(vNormal);
  normal = normalize(normal + 0.35 * vHu * normalize(cross(normal, vHT)) * smoothstep(0.0020, 0.0006, max(length(dFdx(vHR)), length(dFdy(vHR))))); vec3 nonPerturbedNormal = normal;`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + STRAND + '\nreflectedLight.indirectDiffuse *= vHI.z;');
  };
  m.customProgramCacheKey = () => 'gfj-lock2';
  return m;
}
function shellMat(T, hex, H, grey) {
  const m = new T.MeshStandardMaterial({ color: new T.Color(hex), roughness: 0.8, metalness: 0, alphaToCoverage: true });
  m.onBeforeCompile = (sh) => { sh.uniforms.uGrey = grey; sh.uniforms.uHMap = { value: H.tex }; sh.uniforms.uHFrame = { value: H.frame };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 hinfo; attribute vec3 htan; varying vec3 vHR; varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHR = htan; vS = hinfo.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vHR; varying float vS; uniform float uGrey; ${MAP_GLSL}
vec2 h22(vec2 p) { vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }`)
      .replace('#include <color_fragment>', `{ vec4 mp = hairMap(vHR); vec3 d = vHR - vec3(0.0, uHFrame.x + 0.035 * uHFrame.z, uHFrame.y); float r = length(d);
    vec2 uv = vec2(atan(d.z, d.y), asin(clamp(d.x / r, -1.0, 1.0))) * 0.1 / 0.00085; uv.x *= max(0.25, sqrt(1.0 - pow(d.x / r, 2.0))); // a grid of hairs, 0.85 mm apart
    vec2 id = floor(uv), rnd = h22(id), off = fract(uv) - 0.5 - (rnd - 0.5) * 0.5;
    float px = min(length(dFdx(d)), length(dFdy(d))) / 0.00085, far = smoothstep(0.6, 1.2, px), s = vS;
    float grow = mp.z + 0.12 * (sin(vHR.x * 310.0 + 2.0 * sin(vHR.y * 190.0)) * sin(vHR.y * 270.0 + vHR.z * 230.0)) * mp.z * (1.0 - mp.z) * 4.0; // sparse at the hairline, full further in
    if (grow < 0.02) discard;
    float len = 0.55 + 0.45 * rnd.y, R = mix(0.55, 0.28, s / len) * mix(0.6, 1.0, grow), dotA = s > len ? 0.0 : smoothstep(R + 0.12, R - 0.12, length(off)) * smoothstep(rnd.x * 0.9 - 0.05, rnd.x * 0.9 + 0.15, grow); // near: single hairs
    float mass = s > 0.5 ? 0.0 : grow * mix(1.0, 0.6, smoothstep(0.1, 0.6, dot(diffuse, vec3(0.3, 0.6, 0.1)))) * (0.75 + 0.5 * (rnd.x - 0.5)); diffuseColor.a = clamp(mix(dotA, mass, far), 0.0, 1.0); if (diffuseColor.a < 0.06) discard; // far: just the soft shade they add up to
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.345, 0.33), mix(step(fract(rnd.x * 7.7 + rnd.y * 3.1), uGrey), uGrey, far) * 0.9);
    diffuseColor.rgb *= mix(mix(0.85, 1.35, s) * (0.8 + 0.4 * rnd.y), 1.05, far); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.15;');
  };
  m.customProgramCacheKey = () => 'gfj-shell2';
  return m;
}

// ---------- one mesh ----------
const live = new WeakMap(); // hair mesh -> what it needs to follow the dials (kept off userData, which three.js copies as text)
// Paint the scalp map for a style and grow its hair on `mesh` (the body). Returns a SkinnedMesh on the body's own bones.
export function growHair(T, mesh, hex, styleId) {
  const geo = mesh.geometry, H = geo.userData.hair, st = STYLES[styleId]; if (!H) return null;
  { const d = H.tex.image.data; for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const o = j * MW + i; d[4 * o + 1] = st ? clamp(255 * st.paint(H.sd[o], (i / (MW - 1)) * 180, Y0 + (j / (MH - 1)) * YH), 0, 255) : 0; d[4 * o + 2] = st ? clamp(255 * st.thin(H.sd[o], (i / (MW - 1)) * 180), 0, 255) : 0; d[4 * o + 3] = 255; } H.tex.needsUpdate = true; }
  if (!st) return null;
  const pos = geo.attributes.position, nrm = geo.attributes.normal, rs = geo.attributes.rest, k = H.k, L = st.locks;
  const S = L ? surface(geo, H, !!L.ears, L.low ? H.E - L.low * k : H.E - 0.2 * k) : null, strands = L ? comb(geo, H, st, S) : [];
  // shells: which skin, how long
  const LAY = st.layers || 8, map = new Map(), src = [], tri = [], idx = geo.index.array, at = (i) => samp(H, Math.atan2(rs.getX(i), rs.getZ(i) - H.zc), (rs.getY(i) - H.E) / k);
  if (st.shell) for (let t = 0; t < idx.length; t += 3) { const a = [idx[t], idx[t + 1], idx[t + 2]]; if (a.some((i) => H.body[i] !== 1 || rs.getY(i) < H.E - 0.1 * k) || !a.some((i) => at(i) > -0.006)) continue; for (const i of a) { if (!map.has(i)) { map.set(i, src.length); src.push(i); } tri.push(map.get(i)); } }
  const weld = {}, wk = (i) => `${Math.round(rs.getX(i) * 1e4)},${Math.round(rs.getY(i) * 1e4)},${Math.round(rs.getZ(i) * 1e4)}`; // points that share a spot lean the same way, so no parting opens between them
  for (const i of src) { const v = (weld[wk(i)] ||= new T.Vector3()); v.x += nrm.getX(i); v.y += nrm.getY(i); v.z += nrm.getZ(i); } for (const e in weld) weld[e].normalize();
  const R0 = L ? L.rows : 0, NL = strands.reduce((a, r) => a + 2 * (r.rows || R0) + 1, 0), NS = src.length * LAY, N = NL + NS;
  const P = new Float32Array(N * 3), Nn = new Int8Array(N * 3), Tn = new Float32Array(N * 3), I4 = new Uint8Array(N * 4), Hu = new Int8Array(N), SI = new Uint16Array(N * 4), SW = new Float32Array(N * 4), si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const near = new Uint32Array(N), clear = new Float32Array(N), ref = new Uint32Array(N * 3), rw = new Float32Array(N * 3), index = [], q = (v) => clamp(Math.round(v * 255), 0, 255), n8 = (v) => Math.round(clamp(v, -1, 1) * 127);
  let o = 0; const s4 = [0, 0, 0, 0];
  const nk = mesh.skeleton.bones.findIndex((b) => b.name === 'neck'), sp = mesh.skeleton.bones.findIndex((b) => b.name === 'Spine'), neckY = nk < 0 ? -9 : new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[nk].clone().invert()).y;
  const torso = [], ty0 = []; if (L && L.low > 0.3) for (let i = 0; i < pos.count; i += 2) if (pos.getY(i) < neckY + 0.07 && pos.getY(i) > neckY - 0.35 && Math.abs(pos.getX(i)) < 0.25) torso.push(i); torso.sort((a, b) => pos.getY(a) - pos.getY(b)); for (const i of torso) ty0.push(pos.getY(i));
  strands.forEach((r) => { const R = r.rows || R0, base = o, Q = r.P, big = r.wt[0] > r.wt[1] ? (r.wt[0] > r.wt[2] ? 0 : 2) : r.wt[1] > r.wt[2] ? 1 : 2, vi = r.src[big], W = (r.W || L.w) * k * mix(0.7, 1.3, r.u) * (r.axis || L.coil ? 1 : mix(0.3, 1, ss(0.004, 0.024, r.len / k))), roll = r.band ? 0 : (r.v - 0.5) * 1.1, hMax = r.axis ? 1 : L.h(r) * k + 0.001;
    for (let j = 0; j <= R; j++) { const a = Math.max(0, j - 1) * 3, b = Math.min(R, j + 1) * 3; let tx = Q[b] - Q[a], ty = Q[b + 1] - Q[a + 1], tz = Q[b + 2] - Q[a + 2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const x = Q[3 * j], y = Q[3 * j + 1], z = Q[3 * j + 2]; S(x, y, z, s4); if (r.axis) { const c = r.axis(mix(r.v0, r.v1, j / R)); s4[0] = x - c[0]; s4[1] = y - c[1]; s4[2] = z - c[2]; const m = Math.hypot(s4[0], s4[1], s4[2]) || 1; s4[0] /= m; s4[1] /= m; s4[2] /= m; } let nx = s4[0], ny = s4[1], nz = s4[2], dt = nx * tx + ny * ty + nz * tz; let mx = nx - tx * dt, my = ny - ty * dt, mz = nz - tz * dt; l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
      let bx = ty * mz - tz * my, by = tz * mx - tx * mz, bz = tx * my - ty * mx; const cr = Math.cos(roll), sr = Math.sin(roll); bx = bx * cr + mx * sr; by = by * cr + my * sr; bz = bz * cr + mz * sr;
      const v = j / R, wd = r.band ? 0.5 * W : 0.5 * W * (st.tie && !r.axis ? Math.min(1, 0.08 + 0.4 * j) : Math.min(1, 0.45 + 2.2 * v)) * Math.pow(Math.max(0, 1 - Math.pow(v, L.max ? 5 : 2.4)), 0.8), depth = r.dark || mix(L.deep || 0.42, 1, ss(-0.1, 0.85, s4[3] / hMax)) * mix(1, 0.92, 1 - v), n = j === R ? 1 : 2;
      mx = mix(nx, mx, 0.5); my = mix(ny, my, 0.5); mz = mix(nz, mz, 0.5); l = Math.hypot(mx, my, mz) || 1;
      let below = 0, nearB = vi; if (L.low > 0.3 && y < neckY + 0.06) { below = clamp((neckY + 0.05 - y) / 0.12, 0, 1); let bd = 1e9, lo = 0, hi = ty0.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ty0[m] < y) lo = m + 1; else hi = m; } // nearest point of the shirt or neck, searched up and down from this height
        for (const st1 of [-1, 1]) for (let m = st1 < 0 ? lo - 1 : lo; m >= 0 && m < ty0.length; m += st1) { const dy = ty0[m] - y; if (dy * dy > bd) break; const i = torso[m], e = (pos.getX(i) - x) ** 2 + dy * dy + (pos.getZ(i) - z) ** 2; if (e < bd) { bd = e; nearB = i; } } }
      for (let e = 0; e < n; e++, o++) { const sd = n === 1 ? 0 : e ? 1 : -1; P[3 * o] = x + bx * wd * sd; P[3 * o + 1] = y + by * wd * sd; P[3 * o + 2] = z + bz * wd * sd; Nn[3 * o] = n8(mx / l); Nn[3 * o + 1] = n8(my / l); Nn[3 * o + 2] = n8(mz / l); Tn[3 * o] = tx; Tn[3 * o + 1] = ty; Tn[3 * o + 2] = tz;
        I4[4 * o] = q(r.u); I4[4 * o + 1] = q(v); I4[4 * o + 2] = q(depth); I4[4 * o + 3] = q(r.tone); Hu[o] = sd * 127; for (let c = 0; c < 4; c++) { SI[4 * o + c] = si.getComponent(vi, c); SW[4 * o + c] = sw.getComponent(vi, c); } for (let c = 0; c < 3; c++) { ref[3 * o + c] = r.src[c]; rw[3 * o + c] = r.wt[c]; }
        if (nearB !== vi) { near[o] = nearB + 1; clear[o] = Math.min(0.012, (x - pos.getX(nearB)) * nrm.getX(nearB) + (y - pos.getY(nearB)) * nrm.getY(nearB) + (z - pos.getZ(nearB)) * nrm.getZ(nearB)); }
        if (below > 0) { const b2 = 1 - below; SI[4 * o] = si.getComponent(vi, 0); SW[4 * o] = b2; SI[4 * o + 1] = sp; SW[4 * o + 1] = below; SW[4 * o + 2] = SW[4 * o + 3] = 0; ref[3 * o] = vi; rw[3 * o] = b2; ref[3 * o + 1] = nearB; rw[3 * o + 1] = below; rw[3 * o + 2] = 0; } }
      if (j) { const p0 = base + 2 * (j - 1); if (j === R) index.push(p0, p0 + 1, p0 + 2); else index.push(p0, p0 + 1, p0 + 2, p0 + 2, p0 + 1, p0 + 3); } } });
  const nLock = index.length;
  for (let l = 0; l < LAY; l++) { const s = (l + 0.6) / LAY; for (const i of src) { const w = weld[wk(i)], len = st.shell(Math.max(0, at(i)), 0, (rs.getY(i) - H.E) / k) * k * s; P[3 * o] = pos.getX(i) + w.x * len; P[3 * o + 1] = pos.getY(i) + (w.y - 0.25) * len; P[3 * o + 2] = pos.getZ(i) + w.z * len; Nn[3 * o] = n8(w.x); Nn[3 * o + 1] = n8(w.y); Nn[3 * o + 2] = n8(w.z);
    Tn[3 * o] = rs.getX(i); Tn[3 * o + 1] = rs.getY(i); Tn[3 * o + 2] = rs.getZ(i); I4[4 * o + 1] = q(s); for (let c = 0; c < 4; c++) { SI[4 * o + c] = si.getComponent(i, c); SW[4 * o + c] = sw.getComponent(i, c); } ref[3 * o] = i; rw[3 * o] = 1; o++; } for (const t of tri) index.push(NL + l * src.length + t); }
  const g = new T.BufferGeometry(), A = (n, a, c, nm) => g.setAttribute(n, new T.BufferAttribute(a, c, nm));
  A('position', P, 3); A('normal', Nn, 3, true); A('htan', Tn, 3); A('hinfo', I4, 4, true); A('hu', Hu, 1, true); A('skinIndex', SI, 4); A('skinWeight', SW, 4); g.setIndex(new T.BufferAttribute(new Uint32Array(index), 1));
  const grey = (mesh.material.userData.lookU || {}).uGrey || { value: 0 }, mats = []; if (nLock) { g.addGroup(0, nLock, mats.length); mats.push(lockMat(T, hex, st.shine || 1, grey, H)); } if (index.length > nLock) { g.addGroup(nLock, index.length - nLock, mats.length); mats.push(shellMat(T, hex, H, grey)); }
  const h = new T.SkinnedMesh(g, mats); h.position.copy(mesh.position); h.quaternion.copy(mesh.quaternion); h.scale.copy(mesh.scale); h.bind(mesh.skeleton, mesh.bindMatrix); h.frustumCulled = false; h.castShadow = true; h.name = 'hair';
  live.set(h, { P0: P.slice(), ref, rw, near, clear, last: '' });
  followShape(h, mesh);
  return h;
}
// Move the hair with the skin it grows from when the Muscle / Body fat dials change the head. Done once per change, not per frame.
export function followShape(h, mesh) {
  const D = live.get(h); if (!D) return; const inf = mesh.morphTargetInfluences || [], mp = mesh.geometry.morphAttributes.position || [], key = inf.map((v) => v.toFixed(4)).join(); if (key === D.last) return; D.last = key;
  const n = mesh.geometry.attributes.position.count, off = new Float32Array(n * 3), used = new Set(D.ref); for (const b of D.near) if (b) used.add(b - 1); const bp = mesh.geometry.attributes.position, bn = mesh.geometry.attributes.normal, a = h.geometry.attributes.position, out = a.array;
  mp.forEach((m, j) => { const w = inf[j]; if (!w) return; for (const i of used) { off[3 * i] += w * m.getX(i); off[3 * i + 1] += w * m.getY(i); off[3 * i + 2] += w * m.getZ(i); } });
  for (let i = 0; i < a.count; i++) for (let e = 0; e < 3; e++) { let v = D.P0[3 * i + e]; for (let c = 0; c < 3; c++) v += D.rw[3 * i + c] * off[3 * D.ref[3 * i + c] + e]; out[3 * i + e] = v; }
  for (let i = 0; i < a.count; i++) if (D.near[i]) { const b = D.near[i] - 1; let d = 0; for (let e = 0; e < 3; e++) d += (out[3 * i + e] - bp.getComponent(b, e) - off[3 * b + e]) * bn.getComponent(b, e); if (d < D.clear[i]) for (let e = 0; e < 3; e++) out[3 * i + e] += (D.clear[i] - d) * bn.getComponent(b, e); } // long hair stays on top of the neck, shoulders and shirt
  a.needsUpdate = true;
}
