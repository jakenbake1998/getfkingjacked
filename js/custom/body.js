// Make-your-own body: load body_<sex>.glb, dress it, and drive the Muscle and Body-fat dials.
// The .glb is MakeHuman's CC0 base (see build_body.py): skinned with the same bone names as models/jake_v3.glb, with
// 8 shapes m<min|ave|max>_w<min|ave|max> (MakeHuman's muscle x weight; ave/ave is the base), a 'definition' shape
// (the lean muscular shape's surface detail, for low body fat), and real cloth layers (top, shorts, shoes) that follow every shape.

import { headMap, growHair, followShape, MAP_GLSL } from './hair.js';

// ---------- dials ----------
// Body fat is a real body-fat %; each sex has its own range. The table maps it to MakeHuman's weight value
// (0 = its thinnest, 0.5 = average, 1 = its heaviest; beyond 0..1 pushes the shapes further than MakeHuman goes).
export const FAT = {
  male: { min: 4, max: 40, start: 15, map: [[4, -0.05], [8, 0.15], [15, 0.5], [25, 0.85], [40, 1.2]], lean: [15, 6] },
  female: { min: 10, max: 45, start: 25, map: [[10, -0.05], [15, 0.15], [24, 0.5], [34, 0.85], [45, 1.2]], lean: [24, 13] },
};
const interp = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = [t[i - 1], t[i]]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return t[t.length - 1][1]; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Muscle dial 0..1: 0 = untrained, 50% = average, 75% = MakeHuman's most muscular; from 60% up, MakeHuman's regional muscle
// shapes (chest, lats, delts, arms, legs, neck, V-taper) build in, to a bodybuilder at 100%.
export function shapeFor(sex, muscle, bodyFat) {
  const F = FAT[sex] || FAT.male;
  const m = muscle <= 0.5 ? muscle : Math.min(1, 0.5 + (muscle - 0.5) * 2.0);
  const bulk = smooth(0.55, 1.0, muscle) * (sex === 'female' ? 1.5 : 2.0);
  const w = interp(F.map, bodyFat);
  const lean = smooth(F.lean[0], F.lean[1], bodyFat); // 0 at average body fat, 1 when very lean
  const def = lean * (0.35 + 0.65 * Math.min(1.5, Math.max(0, m))) * 1.0;
  // the face follows the dials too: fuller or hollower with body fat, a thicker neck and jaw with muscle
  const face = w > 0.5 ? (w - 0.5) / 0.7 : ((w - 0.5) / 0.55) * 0.5, thick = muscle > 0.5 ? smooth(0.5, 1, muscle) : (muscle - 0.5) * 0.9;
  return { face, thick, m, w, def, bulk };
}
// MakeHuman's macro rule: value v blends min -> average -> max (and keeps going past either end). Weight of shape = muscle[m] * fat[f].
const three = (v) => { const mn = Math.max(0, 1 - 2 * v), mx = Math.max(0, 2 * v - 1); return { min: mn, ave: 1 - mn - mx, max: mx }; };
export function applyShape(mesh, { m, w, def, bulk = 0, face = 0, thick = 0 }) {
  // Past MakeHuman's most muscular, the extra size is its muscular shape at average weight only: pushing the
  // muscular-and-heavy shape further turns lumpy.
  const extra = Math.max(0, m - 1), M = three(Math.min(1, m)), F = three(w), dict = mesh.morphTargetDictionary, inf = mesh.morphTargetInfluences;
  for (const name in dict) { const [, a, b] = name.match(/^m(\w{3})_w(\w{3})$/) || []; if (a) inf[dict[name]] = M[a] * F[b]; }
  if (dict.mmax_wave !== undefined) // no push past MakeHuman's own max (that made cloth flaps); the bulk shape does the top end
  void extra;
  if (dict.bulk !== undefined) inf[dict.bulk] = bulk;
  if (dict.definition !== undefined) inf[dict.definition] = def;
  if (dict.facefat !== undefined) { inf[dict.facefat] = face * (mesh.userData.photoFace ? 0.7 : 1); inf[dict.thickneck] = thick; } // a photo already shows some of the person's own fullness
  const LU = mesh.material.userData && mesh.material.userData.lookU; // how clearly the muscles read: more muscle and less fat, sharper lines
  if (LU) LU.uDef.value = (0.15 + 0.75 * smooth(0.8, 0.0, w)) * (0.3 + 0.7 * Math.min(1.1, m + 0.1 * bulk));
  for (const o of mesh.userData.linked || []) followShape(o, mesh); // the hair moves with the skin it grows from
}
// Age: a face built from the dials (no photo) picks up lines, a softer jaw, a little unevenness and grey hair. Up to 30 nothing changes.
export function ageLook(age) { const a = Math.min(90, Math.max(0, +age || 0)); return { lines: a ? smooth(30, 82, a) ** 0.8 : 0, grey: a ? smooth(36, 80, a) : 0 }; }
export function setAge(mesh, age) {
  const L = ageLook(age), U = mesh.material.userData && mesh.material.userData.lookU, i = mesh.morphTargetDictionary.aged;
  if (U) { U.uAge.value = L.lines * 1.15; U.uGrey.value = L.grey; }
  if (i !== undefined) mesh.morphTargetInfluences[i] = L.lines;
  for (const o of mesh.userData.linked || []) followShape(o, mesh);
}
export const applyDials = (mesh, sex, muscle, bodyFat) => applyShape(mesh, shapeFor(sex, muscle, bodyFat));

// ---------- looks ----------
export const SKIN = [0xf3cfb3, 0xe0ac88, 0xc98d68, 0xa86b48, 0x7d4a2e, 0x4f2e1d];
export const HAIR = [0x16110e, 0x3b2416, 0x6b4428, 0xc49a5c, 0x8e3b1f, 0x9b9b9b, 0xe6e3dc];
export const EYES = [0x3a2414, 0x6e5a2c, 0x4d7a4a, 0x3f6fa8, 0x6f7a85];
// Hair styles: all grown in code (hair.js).
export const HAIRSTYLE = [
  { id: 'bald', label: 'Bald' }, { id: 'buzz', label: 'Buzz' },
  { id: 'short02', label: 'Short' }, { id: 'short04', label: 'Crop' }, { id: 'short01', label: 'Side part' }, { id: 'short03', label: 'Swept' },
  { id: 'bob02', label: 'Bob' }, { id: 'bob01', label: 'Swoop' }, { id: 'ponytail01', label: 'Ponytail' },
  { id: 'braid01', label: 'Braid' }, { id: 'long01', label: 'Long' }, { id: 'afro01', label: 'Curly' },
];
export const LOOK = {
  male: { style: 'short02', skin: 0xc98d68, hair: 0x16110e, eye: 0x3a2414, top: 0x2f6fd6, shorts: 0x1e2228, shoe: 0x2a2e33, sock: 0xe8e8e4 },
  female: { style: 'ponytail01', skin: 0xe0ac88, hair: 0x6b4428, eye: 0x6e5a2c, top: 0xd24d7a, shorts: 0x1b1d22, shoe: 0xf1f1ee, sock: 0xe8e8e4 },
};

// MakeHuman's weight and muscle shapes stop at the neck, so the face never changed. Two more shapes, worked out from where each
// point sits on the head: 'facefat' (cheeks, jowls, double chin, neck; run backwards it hollows them) and 'thickneck' (neck and jaw muscle).
function faceShapes(T, mesh, P) {
  const geo = mesh.geometry, p = geo.attributes.position, nr = geo.attributes.normal, c = geo.attributes.color, n = p.count, eye = P.Head.y + 0.03, head = [];
  let zf = -1; for (let i = 0; i < n; i++) if (c.getX(i) > 0.5 && c.getY(i) < 0.5 && c.getZ(i) > 0.5 && p.getY(i) > P.neck.y - 0.05) { head.push(i); if (Math.abs(p.getY(i) - eye + 0.043) < 0.008 && Math.abs(p.getX(i)) > 0.034 && Math.abs(p.getX(i)) < 0.042) zf = Math.max(zf, p.getZ(i)); }
  const z0 = zf - 0.14, G = (x, y, z, a, b) => Math.exp(-(((x - a[0]) / b[0]) ** 2 + ((y - a[1]) / b[1]) ** 2 + ((z - a[2]) / b[2]) ** 2) / 2);
  const fat = (x, y, z) => { const X = Math.abs(x), sx = Math.sign(x), o = [0, 0, 0], add = (g, dx, dy, dz) => { o[0] += g * dx * sx; o[1] += g * dy; o[2] += g * dz; };
    const side = smooth(0.012, 0.032, X), ring = smooth(-0.215, -0.165, y) * (1 - smooth(-0.135, -0.1, y)), r = Math.hypot(x, z - 0.03) || 1;
    add(side * G(X, y, z, [0.052, -0.052, 0.1], [0.024, 0.028, 0.036]), 0.0095, -0.001, 0.0045);
    add(side * G(X, y, z, [0.05, -0.095, 0.08], [0.026, 0.022, 0.036]), 0.009, -0.007, 0.004);
    add(G(X, y, z, [0, -0.125, 0.09], [0.042, 0.017, 0.034]), 0.002, -0.0125, 0.005);
    add(G(X, y, z, [0, -0.15, 0.06], [0.045, 0.022, 0.035]), 0.002, -0.003, 0.0125);
    o[0] += ring * 0.0095 * x / r; o[2] += ring * 0.0095 * (z - 0.03) / r; return o; };
  const mus = (x, y, z) => { const X = Math.abs(x), ring = smooth(-0.215, -0.165, y) * (1 - smooth(-0.13, -0.09, y)), r = Math.hypot(x, z - 0.03) || 1, g = G(X, y, z, [0.062, -0.075, 0.065], [0.018, 0.02, 0.022]);
    return [ring * 0.011 * x / r + g * 0.005 * Math.sign(x), 0, ring * 0.007 * (z - 0.03) / r]; };
  // years: jowls and the skin under the chin drop, cheeks and temples hollow a little, brows and eye corners sink, the nose tip dips
  const old = (x, y, z) => { const X = Math.abs(x), sx = Math.sign(x), o = [0, 0, 0], add = (g, dx, dy, dz) => { o[0] += g * dx * sx; o[1] += g * dy; o[2] += g * dz; }, side = smooth(0.012, 0.032, X);
    add(side * G(X, y, z, [0.044, -0.092, 0.085], [0.016, 0.015, 0.03]), 0.0035, -0.0065, 0.001);
    add(G(X, y, z, [0, -0.128, 0.075], [0.03, 0.014, 0.03]), 0, -0.007, 0.002);
    add(side * G(X, y, z, [0.05, -0.056, 0.095], [0.016, 0.018, 0.03]), -0.0045, -0.002, -0.003);
    add(side * G(X, y, z, [0.064, 0.022, 0.075], [0.014, 0.018, 0.022]), -0.0035, 0, -0.001);
    add(smooth(0.02, 0.036, X) * G(X, y, z, [0.042, 0.017, 0.115], [0.012, 0.008, 0.02]), 0, -0.0028, 0);
    add(G(X, y, z, [0, -0.042, 0.15], [0.012, 0.012, 0.02]), 0, -0.0028, 0); return o; };
  const key = (i) => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`, K = {}, isH = new Uint8Array(n); head.forEach((i) => { K[i] = key(i); isH[i] = 1; });
  const ix = geo.index.array, a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
  const normals = (D) => { const acc = {}; const at = (v, i) => { v.fromBufferAttribute(p, i); if (D) { v.x += D[3 * i]; v.y += D[3 * i + 1]; v.z += D[3 * i + 2]; } return v; };
    for (let t = 0; t < ix.length; t += 3) { if (!isH[ix[t]] || !isH[ix[t + 1]] || !isH[ix[t + 2]]) continue; at(a, ix[t]); at(b, ix[t + 1]).sub(a); at(d, ix[t + 2]).sub(a); b.cross(d); for (let e = 0; e < 3; e++) (acc[K[ix[t + e]]] ||= new T.Vector3()).add(b); }
    for (const k in acc) acc[k].normalize(); return acc; };
  const N0 = normals(null), mp = geo.morphAttributes.position, mn = geo.morphAttributes.normal; if (!mp || !geo.morphTargetsRelative) return;
  for (const [name, fn] of [['facefat', fat], ['thickneck', mus], ['aged', old]]) {
    const D = new Float32Array(n * 3), DN = new Float32Array(n * 3);
    for (const i of head) { const o = fn(p.getX(i), p.getY(i) - eye, p.getZ(i) - z0); for (let e = 0; e < 3; e++) D[3 * i + e] = o[e]; }
    if (mn) { const N1 = normals(D); for (const i of head) { const u = N1[K[i]], v = N0[K[i]]; if (u && v) { DN[3 * i] = u.x - v.x; DN[3 * i + 1] = u.y - v.y; DN[3 * i + 2] = u.z - v.z; } } const q = new T.BufferAttribute(DN, 3); q.name = name; mn.push(q); }
    const q = new T.BufferAttribute(D, 3); q.name = name; mp.push(q);
    mesh.morphTargetDictionary[name] = mesh.morphTargetInfluences.length; mesh.morphTargetInfluences.push(0);
  }
}

// ---------- surface detail made in code (no downloads) ----------
// One small repeating tile: knitted fabric (normal in RG, thread shade in B) and skin pores (A = pore height, used as shade).
// A second tile holds soft cloth folds (normal in RG, depth in B). Both are drawn once per page and shared.
let tiles = null;
function makeTiles(T) {
  if (tiles) return tiles;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const wrapNoise = (n) => { const g = Float32Array.from({ length: n * n }, rnd); return (x, y) => { x *= n; y *= n; const xi = Math.floor(x), yi = Math.floor(y), s = (t) => t * t * t * (t * (t * 6 - 15) + 10), fx = s(x - xi), fy = s(y - yi), at = (i, j) => g[(((j % n) + n) % n) * n + (((i % n) + n) % n)]; return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy; }; };
  const tile = (S, H, k, B, A) => { const d = new Uint8Array(S * S * 4), q = (v) => Math.max(0, Math.min(255, Math.round(v))); const at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y - 1) - at(x, y + 1)) * k, l = Math.hypot(dx, dy, 1); d[4 * i] = q(127.5 + 127.5 * dx / l); d[4 * i + 1] = q(127.5 + 127.5 * dy / l); d[4 * i + 2] = q(255 * B[i]); d[4 * i + 3] = q(255 * A[i]); }
    const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const S = 256, knit = new Float32Array(S * S), shade = new Float32Array(S * S), pore = new Float32Array(S * S), n1 = wrapNoise(64), n2 = wrapNoise(16);
  const W = 16, R = 16; // stitches across and down one tile
  const pts = []; for (let i = 0; i < 900; i++) pts.push([rnd() * S, rnd() * S, 2 + rnd() * 3.2, 0.5 + rnd() * 0.5]);
  for (const [px, py, r, a] of pts) for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const X = Math.floor(px) + x, Y = Math.floor(py) + y, e = Math.hypot(X - px, Y - py) / r; if (e < 1) { const i = ((Y + S) % S) * S + ((X + S) % S); pore[i] = Math.max(pore[i], a * (1 - e * e) ** 2); } }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, u = (x / S) * W, fu = u - Math.floor(u), side = fu < 0.5 ? -1 : 1, a = Math.abs(fu - 0.5) * 2; // one V-shaped stitch column
    const v = (y / S) * R + a * 0.55, fv = v - Math.floor(v), yarn = Math.sqrt(Math.max(0, 1 - ((fv - 0.5) / 0.47) ** 2)), col = Math.sqrt(Math.max(0, 1 - ((a - 0.5) / 0.52) ** 2));
    const fuzz = n1(x / S, y / S); void side;
    knit[i] = yarn * 0.6 + col * 0.8 + fuzz * 0.18; shade[i] = 0.5 + 0.42 * (0.55 * yarn * col + 0.25 * fuzz + 0.2 * n2(x / S, y / S)); pore[i] = 1 - 0.75 * pore[i] - 0.12 * fuzz;
  }
  // folds: long soft ridges running up the tile, bent by a slow warp, thinning out here and there
  const F = new Float32Array(S * S), w1 = wrapNoise(3), w2 = wrapNoise(4), a1 = wrapNoise(4), b1 = wrapNoise(8), b2 = wrapNoise(4), one = new Float32Array(S * S).fill(1);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S, Y = y / S, wx = X + 0.16 * (w1(X, Y) - 0.5) + 0.07 * (w2(X, Y + 0.3) - 0.5);
    const hump = (n) => Math.exp(-(((n - 0.5) / 0.13) ** 2)); F[y * S + x] = 0.3 * hump(b1(wx, Y / 4)) * a1(X, Y) + 0.95 * hump(b2(wx + 0.37, Y / 2)) * a1(X + 0.5, Y + 0.21); }
  // (the noises are stretched along Y, so blend the tile's ends to keep it seamless)
  for (let y = 0; y < 48; y++) for (let x = 0; x < S; x++) { const t = 0.5 + y / 96, i = y * S + x, j = (S - 1 - y) * S + x, a = F[i], b = F[j]; F[i] = a * t + b * (1 - t); F[j] = b * t + a * (1 - t); }
  const one2 = Float32Array.from(F, (v) => Math.min(1, v));
  return (tiles = { fine: tile(S, knit, 2.2, shade, pore), folds: tile(S, F, 16, one2, one) });
}
// The map baked into the .glb (build_detail.py): R = muscle and crease height, G = skin tone (0.5 = plain, more = redder, less = paler), B = brows and lash lines.
// Height becomes a normal here, once, so the shader needs a single look-up.
function detailTex(T, map) {
  if (!map || !map.image) return null;
  if (map.userData.detail) return map.userData.detail;
  const im = map.image, S = im.width, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, S, S);
  const s = x.getImageData(0, 0, S, S).data, d = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = 4 * (j * S + i), l = o - 4 * Math.min(i, 2), r = o + 4 * Math.min(S - 1 - i, 2), u = o - 4 * S * Math.min(j, 2), v = o + 4 * S * Math.min(S - 1 - j, 2);
    const dx = (s[l] - s[r]) / 44, dy = (s[u] - s[v]) / 44, n = 1 / Math.hypot(dx, dy, 1); d[o] = 127.5 + 127.5 * dx * n; d[o + 1] = 127.5 + 127.5 * dy * n; d[o + 2] = s[o + 1]; d[o + 3] = s[o + 2]; }
  const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (map.userData.detail = t);
}

// Colours come from the face marker the build writes (top, shorts, shoes, socks, iris, eye white, body). The skin is whole under the
// clothes and the clothes are closed garments of their own, so nothing is cut away here and nothing can be seen through.
function dress(T, mesh, sex) {
  const geo = mesh.geometry;
  geo.setAttribute('rest', geo.attributes.position.clone());
  const sk = mesh.skeleton, P = {};
  sk.bones.forEach((b, i) => (P[b.name] = new T.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert())));
  const hip = P.LeftUpLeg.y, knee = P.LeftLeg.y, waist = P.Hips.y + 0.4 * (P.Spine02.y - P.Hips.y) + 0.01;
  { // per point: skin = its place on the detail map; cloth = metres to the nearest hem, 1 on the fold. Then how open it is to the sky, and (skin) metres clear of the nearest hem
    const a = geo.attributes.uv, b = geo.attributes.uv1, n = geo.attributes.position.count, L = new Float32Array(n * 4); for (let i = 0; i < n; i++) { L[4 * i] = a ? a.getX(i) : 0; L[4 * i + 1] = a ? a.getY(i) : 0; L[4 * i + 2] = b ? b.getX(i) : 1; L[4 * i + 3] = b ? b.getY(i) * 0.12 - 0.06 : 0.06; }
    geo.setAttribute('look', new T.BufferAttribute(L, 4)); geo.deleteAttribute('uv'); geo.deleteAttribute('uv1');
  }
  const eyeC = new T.Vector3(); { const c = geo.attributes.color, p = geo.attributes.position; let k = 0; for (let i = 0; i < p.count; i++) if (c.getX(i) < 0.5 && c.getY(i) > 0.5 && c.getZ(i) > 0.5 && p.getX(i) > 0) { eyeC.x += p.getX(i); eyeC.y += p.getY(i); eyeC.z = Math.max(eyeC.z, p.getZ(i)); k++; } eyeC.x /= k || 1; eyeC.y /= k || 1; }
  const tl = makeTiles(T), det = detailTex(T, mesh.material.map);
  const U = { uAnk: { value: P.LeftFoot.y }, uHeadZ: { value: P.Head.z }, uWaist: { value: waist }, uHip: { value: new T.Vector3(P.LeftUpLeg.x, hip, P.LeftUpLeg.z) }, uKnee: { value: knee }, uArm: { value: P.LeftArm.clone() }, uChest: { value: P.Spine.y },
    uEyeC: { value: eyeC }, uFine: { value: tl.fine }, uFolds: { value: tl.folds }, uDetail: { value: det }, uHasDet: { value: det ? 1 : 0 }, uDef: { value: 0.4 }, uBrow: { value: 1 }, uAge: { value: 0 }, uGrey: { value: 0 }, uForm: { value: 0 }, uLoose: { value: sex === 'male' ? 1 : 0.3 } };
  const look = Object.assign({}, LOOK[sex]);
  for (const k in look) if (k !== 'style') U['c_' + k] = { value: new T.Color(look[k]) };
  { const H = headMap(T, geo, P); U.uHMap = { value: H.tex }; U.uHFrame = { value: H.frame }; } faceShapes(T, mesh, P);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: T.DoubleSide });
  mat.userData.lookU = U;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 rest; attribute vec4 look; varying vec3 vRest; varying vec4 vLook;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest; vLook = look;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRest; varying vec4 vLook;
uniform vec3 c_skin, c_hair, c_eye, c_top, c_shorts, c_shoe, c_sock, uHip, uArm, uEyeC;
uniform float uAnk, uHeadZ, uWaist, uKnee, uChest, uDef, uBrow, uAge, uGrey, uLoose, uHasDet, uForm;
uniform sampler2D uFine, uFolds, uDetail;
${MAP_GLSL}
vec4 gDet, gFine, gFold; int gKind; float gRough, gH, gStitch, gFoldK, gWeaveK; vec2 gUv, gFuv; // filled by lookUp() before paint()
float above(float v, float t) { float w = max(fwidth(v), 1e-4); return smoothstep(t - w, t + w, v); }
// what this pixel is: 1 skin, 2 top, 3 shorts, 4 shoe, 5 eye, 6 sock
int kindOf(vec3 mk) { bvec3 b = greaterThan(mk, vec3(0.5)); return b.x && !b.y && b.z ? 1 : !b.x && b.y && !b.z ? 2 : !b.x && !b.y && b.z ? 3 : b.x && b.y && !b.z ? 4 : b.y && b.z ? 5 : 6; }
void lookUp(vec3 mk, vec3 p) {
  gKind = kindOf(mk); float ax = abs(p.x);
  // cloth is measured round the body (or round each leg) and up it, in metres, so the knit runs the way real fabric does
  vec2 cyl = gKind == 3 && p.y < uHip.y ? vec2(atan(ax - uHip.x, p.z - uHip.z) * 0.085, p.y) : vec2(atan(p.x, p.z) * 0.16, p.y);
  gUv = gKind == 1 ? vLook.xy * 34.0 : gKind == 3 ? cyl.yx * 56.0 : gKind == 6 ? vec2(atan(ax - 0.19, p.z) * 1.2, p.y * 34.0) : cyl * 42.0;
  gFine = texture2D(uFine, gUv); gDet = texture2D(uDetail, vLook.xy); if (uHasDet < 0.5) gDet = vec4(0.5, 0.5, 0.5, 0.0);
  // folds: hanging ones low on loose cloth, sideways crumples at the waist, pulled ones fanning out from the armpit
  gFoldK = 0.0; vec2 fu = vec2(0.0);
  if (gKind == 2) {
    vec2 a = vec2(ax - uArm.x + 0.012, p.y - uArm.y + 0.115); float r = length(a);
    float pull = smoothstep(0.17, 0.05, r) * smoothstep(0.0, 0.03, r) * smoothstep(0.03, -0.03, a.y), low = smoothstep(uChest - 0.02, uWaist, p.y);
    fu = mix(cyl * vec2(3.0, 1.1), vec2(atan(a.x, -a.y) * 0.62, r * 2.0), step(low * uLoose, pull * mix(0.35, 0.75, uLoose))); gFoldK = abs(pull * mix(0.35, 0.75, uLoose) - low * uLoose);
  } else if (gKind == 3) { float d = smoothstep(uHip.y + 0.06, uHip.y - 0.12, p.y), g = smoothstep(0.1, 0.02, length(vec2(ax - 0.03, p.y - uHip.y + 0.03)));
    fu = cyl * vec2(3.6, 1.4) + vec2(0.31 * sign(p.x), 0.0); gFoldK = max(d * uLoose, g * 0.6) * smoothstep(0.0, 0.05, uHip.y - p.y) * smoothstep(0.0, 0.02, ax); }  // starts below the line where the measuring changes from body to leg, so no seam shows
  gFold = texture2D(uFolds, fu); gFuv = fu;
}
// lines of an older face, as grooves in metres. q = side (always positive) and height from the middle of the eye.
float seg(vec2 q, vec2 a, vec2 b, float w) { vec2 u = b - a; float t = clamp(dot(q - a, u) / dot(u, u), 0.0, 1.0); return exp(-pow(length(q - a - u * t) / w, 2.0)) * smoothstep(0.0, 0.25, t) * smoothstep(1.0, 0.7, t); }
float ageLines(vec3 p) {
  if (p.y < uEyeC.y - 0.20 || p.z < uHeadZ - 0.02) return 0.0;
  vec2 q = vec2(abs(p.x), p.y - uEyeC.y); float s = 0.0, wob = 0.0016 * sin(p.x * 95.0 + 1.0) + 0.0009 * sin(p.x * 210.0);
  float fh = smoothstep(0.050, 0.030, q.x) * smoothstep(0.033, 0.040, q.y) * smoothstep(0.076, 0.066, q.y), fy = (q.y + wob - 0.0425) / 0.0105; // forehead
  s += fh * exp(-pow((fract(fy) - 0.5) * 0.0105 / 0.0017, 2.0)) * 0.75 * (0.6 + 0.4 * sin(floor(fy) * 2.4 + p.x * 40.0));
  s += 0.45 * seg(q, vec2(0.0065, 0.013), vec2(0.0078, 0.029), 0.0016); // between the brows
  vec2 c = q - vec2(uEyeC.x + 0.014, -0.001); float r = length(c), a = atan(c.y, c.x); // crow's feet
  s += 0.42 * smoothstep(0.003, 0.010, r) * smoothstep(0.024, 0.011, r) * smoothstep(1.0, 0.7, abs(a + 0.1)) * pow(0.5 + 0.5 * cos((a + 0.1) * 13.0), 5.0);
  vec2 e = (q - vec2(uEyeC.x, 0.002)) / vec2(1.0, 0.86); float er = length(e); // bags under the eyes
  s += 0.6 * exp(-pow((er - 0.0185) / 0.0021, 2.0)) * smoothstep(-0.004, -0.010, e.y) ;
  s += 0.95 * seg(q, vec2(0.0165, -0.036), vec2(0.0310, -0.068), 0.0026); // nose to mouth
  s += 0.55 * seg(q, vec2(0.0285, -0.074), vec2(0.0310, -0.094), 0.0024); // mouth to jaw
  float ny = p.y - uEyeC.y; s += 0.4 * (exp(-pow((ny + 0.150 - 5.0 * q.x * q.x) / 0.0024, 2.0)) + exp(-pow((ny + 0.172 - 4.0 * q.x * q.x) / 0.0024, 2.0))) * smoothstep(0.055, 0.03, q.x); // neck
  return clamp(s, 0.0, 1.4) * uAge;
}
vec3 paint(vec4 mk4, vec3 p) {
  float ed = vLook.x; gRough = 0.9; gH = 0.0; gStitch = 0.0; gWeaveK = 0.0;
  if (gKind == 1) { // body: skin and hair cap
    float y = p.y, back = uHeadZ - p.z;
    vec3 c = c_skin; float lum = dot(c, vec3(0.3, 0.59, 0.11));
    // blood under the skin (elbows, knees, knuckles, ears, nose, cheeks, lips) and the paler palms, soles and nails
    float t = gDet.z * 2.0 - 1.0; t = abs(t) < 0.03 ? 0.0 : t;
    c *= mix(vec3(1.0), vec3(1.06, 0.79, 0.73), clamp(t, 0.0, 1.0) * mix(0.8, 1.0, lum));
    c = mix(c, mix(c, vec3(0.72, 0.42, 0.32), 0.5), clamp(-t, 0.0, 1.0) * mix(0.75, 0.35, smoothstep(0.05, 0.4, lum)));
    // slow, uneven colour: no real skin is one flat tone
    float m = sin(p.x * 31.0 + 2.1 * sin(p.y * 23.0)) * sin(p.y * 27.0 + 1.7 * sin(p.z * 37.0)) + 0.6 * sin(p.x * 83.0 + p.z * 61.0) * sin(p.y * 71.0 + 1.3 * sin(p.x * 47.0));
    c *= 1.0 + m * vec3(0.018, 0.034, 0.036); c *= mix(0.95, 1.01, gFine.a);
    vec3 hc = mix(c_hair, vec3(0.42, 0.41, 0.39), uGrey * 0.9);
    if (uAge > 0.0) { float ln = ageLines(p); gH -= 0.0010 * ln; c *= mix(vec3(1.0), vec3(0.86, 0.77, 0.73), min(1.0, ln * 0.8));
      float sp = sin(p.x * 390.0 + 3.0 * sin(p.y * 170.0)) * sin(p.y * 350.0 + 2.0 * sin(p.z * 210.0)) * sin(p.z * 310.0 + p.x * 110.0); c *= 1.0 - vec3(0.05, 0.09, 0.12) * smoothstep(0.45, 0.95, sp) * smoothstep(0.45, 1.0, uAge); // age spots
      c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))), 0.12 * uAge); }
    c = mix(c, hc * 0.55, gDet.w * 0.85 * uBrow * (1.0 - 0.25 * uGrey));
    gRough = mix(0.54, 0.47, smoothstep(uHeadZ, uHeadZ + 0.12, p.z) * step(uArm.y + 0.12, y)) + 0.04 * (1.0 - gFine.a);
    // scalp under the hair: the shade a style's hair leaves on the skin (hair.js paints the map), fading out over a soft, uneven hairline
    float hair = p.y > uHFrame.x - 0.12 ? hairMap(p).y : 0.0; hair *= 1.0 + 0.18 * sin(p.x * 410.0 + sin(p.y * 330.0) * 2.0) * sin(p.y * 370.0 + p.z * 290.0);
    return mix(c, hc * 0.88, clamp(hair, 0.0, 1.0));
  }
  if (gKind == 5) { // the eye: white, iris with a dark rim and streaks, pupil
    float r = length(vec2(abs(p.x) - uEyeC.x, p.y - uEyeC.y)), a = atan(p.y - uEyeC.y, abs(p.x) - uEyeC.x); gRough = 0.12;
    vec3 w = vec3(0.80, 0.76, 0.72) * mix(1.0, 0.82, smoothstep(0.008, 0.014, r)), i = c_eye * (0.75 + 0.45 * sin(a * 23.0 + 3.0 * sin(a * 7.0)) * smoothstep(0.002, 0.005, r)) * mix(1.5, 0.35, smoothstep(0.0038, 0.0062, r));
    float px = max(fwidth(r), 1e-4); return mix(mix(w, i, smoothstep(0.0062 + px, 0.0062 - px, r)), vec3(0.008), smoothstep(0.0026 + px, 0.0026 - px, r));
  }
  if (gKind == 4) { // shoe: midsole, sole line, a darker heel and toe panel
    float h = p.y, s = above(h, 0.026); gRough = mix(0.75, 0.62, s); gH = 0.0012 * smoothstep(0.028, 0.024, h) - 0.0008 * smoothstep(0.002, 0.0, abs(h - 0.014)); gWeaveK = 0.5 * s;
    float panel = smoothstep(0.0, 0.004, p.z - (uHip.z + 0.115) + 0.35 * (h - 0.03)) + smoothstep(0.004, 0.0, p.z - uHip.z + 0.035 - 0.5 * (h - 0.05)); gH += 0.0008 * clamp(panel, 0.0, 1.0) * s;
    return mix(vec3(0.80, 0.79, 0.76) * (h < 0.006 ? 0.35 : 1.0), c_shoe * mix(1.0, 0.72, clamp(panel, 0.0, 1.0)), s);
  }
  if (gKind == 6) { float ra = p.x * 700.0 + p.z * 260.0; gH = 0.0005 * sin(ra) * smoothstep(0.04, 0.03, ed) * smoothstep(1.6, 0.6, fwidth(ra)); gWeaveK = 0.6; return c_sock * mix(0.88, 1.04, gFine.z) * (ed > 0.008 && ed < 0.013 ? 0.6 : 1.0); }
  // top and shorts: a turned hem (raised band, row of stitches), knit, shade down in the folds
  bool top = gKind == 2; float bw = top ? mix(0.009, 0.013, uLoose) : p.y > uHip.y ? 0.034 : 0.02;
  float band = 1.0 - smoothstep(bw - 0.0016, bw + 0.0016, ed), along = (gUv.x * (top ? 1.0 : 0.0) + (top ? p.y * 42.0 : gUv.y));
  gStitch = smoothstep(0.0011, 0.0004, abs(ed - bw + 0.0035)) * smoothstep(0.25, 0.45, abs(fract(along * 4.5) - 0.5)) * smoothstep(0.0022, 0.0009, fwidth(ed));
  band *= 1.0 - clamp(vLook.y, 0.0, 1.0); gStitch *= 1.0 - step(0.02, vLook.y); gH = band * 0.0011; gWeaveK = top ? 1.0 : 0.55; gFoldK *= 1.0 - 0.6 * band;
  vec3 c = (top ? c_top : c_shorts) + 0.009; // a little lint-grey, so black cloth still shows its folds
  c *= mix(0.86, 1.10, gFine.z) * (1.0 - 0.10 * band); c = mix(c, c * 1.7 + 0.02, gStitch * 0.6);
  c *= mix(1.0, mix(0.86, 1.06, smoothstep(0.0, 0.5, gFold.z)), gFoldK);
  gRough = top ? 0.93 : 0.82; return c;
}
// bend the normal by a height in metres (screen derivatives, like three.js's bump map), scaled by how big the figure is drawn
vec3 bumpBy(vec3 N, float h, float f) {
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = dFdx(vRest), ry = dFdy(vRest); float k = sqrt(length(cross(sx, sy)) / max(length(cross(rx, ry)), 1e-12));
  vec3 a = cross(sy, N), b = cross(N, sx); float d = dot(sx, a) * f; vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b) * k; return normalize(abs(d) * N - g);
}
// bend it by a tile's normal, using how the tile's coordinates run across the surface
vec3 tileBy(vec3 N, vec2 n, vec2 uv, float f) {
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, N), b = cross(N, q0), t = a * s0.x + b * s1.x, u = a * s0.y + b * s1.y;
  float d = max(dot(t, t), dot(u, u)), sc = d == 0.0 ? 0.0 : f * inversesqrt(d); return normalize(t * (n.x * sc) + u * (n.y * sc) + N);
}`)
      .replace('#include <color_fragment>', 'lookUp(vec3(vColor), vRest);\ndiffuseColor.rgb = paint(vec4(vColor), vRest);\nif (!gl_FrontFacing && gKind != 1) diffuseColor.rgb *= 0.3;') // the inside of a garment sits in shade
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float f = gl_FrontFacing ? 1.0 : -1.0;
  if (gKind == 1) normal = tileBy(tileBy(normal, (gDet.xy * 2.0 - 1.0) * uDef, vLook.xy, f), vec2(0.0), gUv, f);
  if (gFoldK > 0.01) normal = tileBy(normal, (gFold.xy * 2.0 - 1.0) * gFoldK * 0.75, gFuv, f);
  if (gWeaveK > 0.0) normal = tileBy(normal, (gFine.xy * 2.0 - 1.0) * gWeaveK * 0.45, gUv, f);
  normal = bumpBy(normal, gH, f); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float open = clamp(vLook.z / 0.92, 0.0, 1.0), amb = mix(0.3, 1.0, open * open * (3.0 - 2.0 * open)); if (gKind == 1) amb *= mix(0.45, 1.0, smoothstep(-0.006, 0.011, vLook.w)); vec3 V = normalize(vViewPosition), alb = material.diffuseColor;
  float shade = mix(1.0, amb, 0.6), rimK = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 3.0);
  reflectedLight.indirectDiffuse *= gKind == 1 ? mix(vec3(amb), pow(vec3(amb), vec3(0.75, 1.1, 1.15)), 0.8) : vec3(amb); // skin's own shade glows a little red
  reflectedLight.directDiffuse *= shade; reflectedLight.directSpecular *= shade * shade;
  #if NUM_DIR_LIGHTS > 0
  if (gKind == 1) for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float nl = dot(normal, directionalLights[i].direction), wr = max(0.0, (nl + 0.4) / 1.4); reflectedLight.directDiffuse += (wr * wr - max(0.0, nl) * wr) * vec3(0.95, 0.34, 0.2) * alb * directionalLights[i].color * RECIPROCAL_PI * shade; } // light bleeding round the turn of the body
  #endif
  if (uForm > 0.0) { vec3 kd = normalize(vec3(-0.45, 0.62, 0.64)); float k = 0.5 + 0.5 * dot(normal, kd); reflectedLight.indirectDiffuse *= mix(1.0, mix(0.42, 1.22, k * k * (3.0 - 2.0 * k)), uForm); } // the exercise views are lit very evenly: give the figure some shape of its own
  if (gKind != 1 && gKind != 5) reflectedLight.indirectDiffuse *= 1.0 + 0.5 * rimK; // cloth fuzz catches light at the edges
}`);
  };
  mat.customProgramCacheKey = () => 'gfj-body9';
  mesh.material = mat;
  return { setColor: (k, hex) => (k === 'style' ? 0 : (U['c_' + k] && U['c_' + k].value.set(hex), k === 'hair' && (mesh.userData.hairMats || []).forEach((m) => m.color.set(hex)))), look };
}

export function loadBody(T, GLTFLoader, url, sex) {
  return new Promise((res, rej) => new GLTFLoader().load(url, (g) => {
    let mesh = null;
    g.scene.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
    mesh.frustumCulled = false;
    const d = dress(T, mesh, sex);
    res({ root: g.scene, mesh, sex, setColor: d.setColor, look: d.look });
  }, undefined, rej));
}

// Put a hair style on a loaded body (instantly: it is grown in code), replacing the one it wears. Also call it again after the head changes shape.
export function setHair(T, body, styleId) {
  const mesh = body.mesh, old = mesh.userData.hairObj;
  if (old) { old.parent && old.parent.remove(old); old.geometry.dispose(); old.material.forEach((m) => m.dispose()); }
  body.look.style = styleId;
  const h = growHair(T, mesh, body.look.hair, styleId);
  for (const [k, v] of [['hairObj', h], ['linked', h ? [h] : []], ['hairMats', h ? h.material : []]]) Object.defineProperty(mesh.userData, k, { value: v, enumerable: false, writable: true, configurable: true }); // hidden from three.js, which writes userData out as text for every copy of the figure (0.1 s each)
  if (h) mesh.parent.add(h);
  return h;
}
