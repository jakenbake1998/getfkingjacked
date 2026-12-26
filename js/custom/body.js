// Make-your-own body: load body_<sex>.glb, dress it, and drive the Muscle and Body-fat dials.
// The .glb is MakeHuman's CC0 base (see build_body.py): skinned with the same bone names as models/jake_v3.glb, with
// 8 shapes m<min|ave|max>_w<min|ave|max> (MakeHuman's muscle x weight; ave/ave is the base), a 'definition' shape
// (the lean muscular shape's surface detail, for low body fat), and real cloth layers (top, shorts, shoes) that follow every shape.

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
  for (const o of mesh.userData.linked || []) { o.userData.photoFace = mesh.userData.photoFace; applyShape(o, { m, w, def, bulk, face, thick }); } // real hair follows the head shape
}
export const applyDials = (mesh, sex, muscle, bodyFat) => applyShape(mesh, shapeFor(sex, muscle, bodyFat));

// ---------- looks ----------
export const SKIN = [0xf3cfb3, 0xe0ac88, 0xc98d68, 0xa86b48, 0x7d4a2e, 0x4f2e1d];
export const HAIR = [0x16110e, 0x3b2416, 0x6b4428, 0xc49a5c, 0x8e3b1f, 0x9b9b9b, 0xe6e3dc];
export const EYES = [0x3a2414, 0x6e5a2c, 0x4d7a4a, 0x3f6fa8, 0x6f7a85];
// Hair styles: Bald and Buzz are painted on the scalp; the rest are MakeHuman's system hair (CC0), one small GLB each.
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
  const key = (i) => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`, K = {}, isH = new Uint8Array(n); head.forEach((i) => { K[i] = key(i); isH[i] = 1; });
  const ix = geo.index.array, a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
  const normals = (D) => { const acc = {}; const at = (v, i) => { v.fromBufferAttribute(p, i); if (D) { v.x += D[3 * i]; v.y += D[3 * i + 1]; v.z += D[3 * i + 2]; } return v; };
    for (let t = 0; t < ix.length; t += 3) { if (!isH[ix[t]] || !isH[ix[t + 1]] || !isH[ix[t + 2]]) continue; at(a, ix[t]); at(b, ix[t + 1]).sub(a); at(d, ix[t + 2]).sub(a); b.cross(d); for (let e = 0; e < 3; e++) (acc[K[ix[t + e]]] ||= new T.Vector3()).add(b); }
    for (const k in acc) acc[k].normalize(); return acc; };
  const N0 = normals(null), mp = geo.morphAttributes.position, mn = geo.morphAttributes.normal; if (!mp || !geo.morphTargetsRelative) return;
  for (const [name, fn] of [['facefat', fat], ['thickneck', mus]]) {
    const D = new Float32Array(n * 3), DN = new Float32Array(n * 3);
    for (const i of head) { const o = fn(p.getX(i), p.getY(i) - eye, p.getZ(i) - z0); for (let e = 0; e < 3; e++) D[3 * i + e] = o[e]; }
    if (mn) { const N1 = normals(D); for (const i of head) { const u = N1[K[i]], v = N0[K[i]]; if (u && v) { DN[3 * i] = u.x - v.x; DN[3 * i + 1] = u.y - v.y; DN[3 * i + 2] = u.z - v.z; } } const q = new T.BufferAttribute(DN, 3); q.name = name; mn.push(q); }
    const q = new T.BufferAttribute(D, 3); q.name = name; mp.push(q);
    mesh.morphTargetDictionary[name] = mesh.morphTargetInfluences.length; mesh.morphTargetInfluences.push(0);
  }
}

const hairMode = (style) => (style === 'bald' ? 0 : style === 'buzz' ? 1 : 2);
// Where hair grows, per point of the rest-pose head: scalp.x = centimetres inside the hairline (negative = outside),
// scalp.y = 1 where the chosen hair style covers the skin (set by coverScalp).
function scalpMap(T, geo, P) {
  const p = geo.attributes.position, c = geo.attributes.color, out = new Float32Array(p.count * 2), eye = P.Head.y + 0.03;
  for (let i = 0; i < p.count; i++) {
    out[2 * i] = -9;
    if (!(c.getX(i) > 0.5 && c.getY(i) < 0.5 && c.getZ(i) > 0.5) || p.getY(i) < P.neck.y) continue;
    const x = Math.abs(p.getX(i)), y = p.getY(i) - eye, back = P.Head.z - p.getZ(i);
    if (y < 0.014 && y > -0.06 && x > Math.min(0.0735, 0.0735 + 0.12 * (y + 0.01)) && Math.abs(back) < 0.05) continue; // the ears
    const line = 0.052 + 0.014 * smooth(0.012, 0.042, x) - 0.03 * smooth(0.052, 0.072, x); // forehead: a little higher at the temples, then down the sides
    const front = y - line, side = Math.min(back - 0.004 + 0.35 * Math.max(0, y), y + 0.022), nape = Math.min(back - 0.05, y + 0.075);
    out[2 * i] = Math.max(front, side, nape) * 100;
  }
  geo.setAttribute('scalp', new T.BufferAttribute(out, 2));
  geo.userData.headC = new T.Vector3(0, eye + 0.035, P.Head.z + 0.01);
}
// Mark the skin a hair mesh sits over: look out from the middle of the head and see which directions have hair in them.
function coverScalp(T, mesh, h) {
  const sc = mesh.geometry.attributes.scalp, rest = mesh.geometry.attributes.rest, C = mesh.geometry.userData.headC; if (!sc) return;
  const NA = 72, NB = 36, bin = new Float32Array(NA * NB), v = new T.Vector3(), hp = h.geometry.attributes.position, ix = h.geometry.index;
  const at = (d) => { const r = d.length() || 1; return [Math.floor(((Math.atan2(d.x, d.z) / Math.PI + 1) / 2) * NA) % NA, Math.min(NB - 1, Math.floor((Math.acos(Math.max(-1, Math.min(1, d.y / r))) / Math.PI) * NB)), r]; };
  const V = []; for (let i = 0; i < hp.count; i++) V.push(new T.Vector3().fromBufferAttribute(hp, i).applyMatrix4(h.bindMatrix).sub(C));
  const nt = (ix ? ix.count : hp.count) / 3, g = (k) => (ix ? ix.getX(k) : k);
  for (let t = 0; t < nt; t++) { const a = V[g(3 * t)], b = V[g(3 * t + 1)], c = V[g(3 * t + 2)];
    for (let u = 0; u <= 4; u++) for (let w = 0; w <= 4 - u; w++) { v.set(0, 0, 0).addScaledVector(a, u / 4).addScaledVector(b, w / 4).addScaledVector(c, (4 - u - w) / 4); const [i, j, r] = at(v); bin[j * NA + i] = Math.max(bin[j * NA + i], r); } }
  for (let i = 0; i < sc.count; i++) { if (sc.getX(i) < -2) { sc.setY(i, 0); continue; }
    const [a, b, r] = at(v.fromBufferAttribute(rest, i).sub(C)); let n = 0, k = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const j = b + dj; if (j < 0 || j >= NB) continue; k++; if (bin[j * NA + ((a + di + NA) % NA)] > r - 0.004) n++; }
    sc.setY(i, n / k); }
  sc.needsUpdate = true;
}

// Colours come from the face marker the build writes (top, shorts, shoes, iris, eye white, body). On the body, socks and a
// short-hair cap are painted per pixel from the rest-pose position + skeleton landmarks, so their edges are smooth.
function dress(T, mesh, sex) {
  const geo = mesh.geometry;
  geo.setAttribute('rest', geo.attributes.position.clone());
  const sk = mesh.skeleton, P = {};
  sk.bones.forEach((b, i) => (P[b.name] = new T.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert())));
  const hip = P.LeftUpLeg.y, knee = P.LeftLeg.y, waist = P.Hips.y + 0.4 * (P.Spine02.y - P.Hips.y) + 0.01;
  // the same lines build_body.py cut the cloth by (rest pose, metres, y up, facing +z)
  const U = { uAnk: { value: P.LeftFoot.y }, uNeck: { value: P.neck.y }, uEye: { value: P.Head.y + 0.03 }, uHeadZ: { value: P.Head.z },
    uShorts: { value: knee + 0.42 * (hip - knee) }, uWaist: { value: waist + (sex === 'male' ? 0 : 0.02) }, uShX: { value: P.LeftArm.x }, uShY: { value: P.LeftArm.y },
    uClY: { value: P.LeftShoulder.y }, uTopBot: { value: sex === 'female' ? P.Spine01.y + 0.12 * (P.Spine.y - P.Spine01.y) : waist - 0.03 } };
  const look = Object.assign({}, LOOK[sex]);
  for (const k in look) if (k !== 'style') U['c_' + k] = { value: new T.Color(look[k]) };
  U.uHair = { value: hairMode(look.style) };
  scalpMap(T, geo, P); faceShapes(T, mesh, P);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 rest; attribute vec2 scalp; varying vec3 vRest; varying vec2 vScalp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest; vScalp = scalp;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRest; varying vec2 vScalp;
uniform vec3 c_skin, c_hair, c_eye, c_top, c_shorts, c_shoe, c_sock;
uniform float uHair, uAnk, uNeck, uEye, uHeadZ, uShorts, uWaist, uShX, uShY, uClY, uTopBot;
bool inTop(vec3 p, float e) {
  float ax = abs(p.x), nd = (p.z > 0.0 ? 0.075 : 0.035) * max(0.0, 1.0 - pow(ax / 0.075, 2.0));
  float top = ax < uShX * 0.82 ? (ax < 0.075 ? uClY - nd : uClY + 0.08) : uShY - 0.085;
  return p.y > uTopBot + e && ax < uShX + 0.02 - e && p.y < top - e;
}
float above(float v, float t) { float w = max(fwidth(v), 1e-4); return smoothstep(t - w, t + w, v); }
vec3 paint(vec4 mk4, vec3 p) {
  vec3 mk = mk4.rgb;
  if (mk.r > 0.5 && mk.g < 0.5 && mk.b < 0.5) { discard; }   // short-hair volume (not used)
  if (mk.r < 0.5 && mk.g < 0.5 && mk.b < 0.5) { discard; } // ponytail / bun (not used)
  if (mk.r > 0.5 && mk.g < 0.5 && mk.b > 0.5) { // body: skin, socks, hair cap; hidden well inside the clothes so it can't poke through
    if (inTop(p, 0.02) || (p.y > uShorts + 0.02 && p.y < uWaist - 0.02) || p.y < uAnk) discard;
    float y = p.y, back = uHeadZ - p.z;
    vec3 c = mix(c_skin, c_sock, 1.0 - above(y, uAnk + 0.075));
    // scalp under the hair: only where a hair style really covers it (so no painted band shows on the forehead), or the
    // shadow between a buzz cut's hairs, fading out over a soft, uneven hairline
    float hair = 0.0;
    if (uHair > 0.5) {
      float n = 0.35 * (sin(p.x * 410.0 + sin(p.y * 330.0) * 2.0) * sin(p.y * 370.0 + p.z * 290.0));
      hair = uHair < 1.5 ? 0.7 * smoothstep(-0.2, 1.5, vScalp.x + n) : smoothstep(0.9, 2.2, vScalp.x + n) * smoothstep(0.7, 1.0, vScalp.y);
    }
    return mix(c, uHair > 1.5 ? c_hair * 0.5 : c_hair, hair); // under a hair style it sits in the hair's shade
  }
  if (mk.r < 0.5 && mk.g > 0.5 && mk.b < 0.5) { if (!inTop(p, 0.0)) discard; return c_top; }
  if (mk.r < 0.5 && mk.g < 0.5 && mk.b > 0.5) { if (p.y < uShorts || p.y > uWaist) discard; return c_shorts; }
  if (mk.r > 0.5 && mk.g > 0.5 && mk.b < 0.5) return mix(c_shoe, vec3(0.92, 0.91, 0.88), 1.0 - above(p.y, 0.012)); // sole
  if (mk.r < 0.5 && mk.g > 0.5 && mk.b > 0.5) return c_eye;
  return vec3(0.89, 0.86, 0.82);
}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = paint(vec4(vColor), vRest);');
  };
  mat.customProgramCacheKey = () => 'gfj-body7';
  mesh.material = mat;
  return { setColor: (k, hex) => (k === 'style' ? (U.uHair.value = hairMode(hex)) : (U['c_' + k] && U['c_' + k].value.set(hex), k === 'hair' && (mesh.userData.hairMats || []).forEach((m) => m.color.set(hex)))), look };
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

// Real hair: load one style's GLB, give it the body's skeleton (same bone names and rest pose), tint it, keep it on the dials.
const hairCache = {};
export function setHair(T, GLTFLoader, body, styleId, url) {
  const mesh = body.mesh, old = mesh.userData.hairObj;
  if (old) { old.parent && old.parent.remove(old); mesh.userData.linked = []; mesh.userData.hairObj = null; }
  body.look.style = styleId;
  if (styleId === 'buzz') {
    const h = makeBuzz(T, mesh, body.look.hair); mesh.userData.hairMats = [h.material]; mesh.userData.linked = [h]; mesh.userData.hairObj = h; mesh.parent.add(h);
    return Promise.resolve(h);
  }
  if (!url) return Promise.resolve(null);
  const p = (hairCache[url] ||= new Promise((res, rej) => new GLTFLoader().load(url, res, undefined, rej)));
  return p.then((g) => {
    if (body.look.style !== styleId) return null;
    const h = makeHair(T, mesh, g, body.look.hair, styleId), mat = h.material;
    mesh.userData.hairMats = [mat]; mesh.userData.linked = [h]; mesh.userData.hairObj = h;
    mesh.parent.add(h);
    // copy the body's current shape onto the hair right away
    const d = mesh.morphTargetDictionary, hd = h.morphTargetDictionary;
    for (const k in hd) if (d[k] !== undefined) h.morphTargetInfluences[hd[k]] = mesh.morphTargetInfluences[d[k]];
    return h;
  });
}

// A hair mesh from a loaded hair GLB, bound to `mesh`'s skeleton by bone name, tinted `hex`.
export function makeHair(T, mesh, g, hex, styleId) {
  let h = null; g.scene.traverse((o) => { if (o.isSkinnedMesh && !h) h = o; });
  h = h.clone();
  const byName = {}; mesh.skeleton.bones.forEach((b) => (byName[b.name] = b));
  const skel = new T.Skeleton(h.skeleton.bones.map((b) => byName[b.name]), h.skeleton.boneInverses);
  h.bind(skel, h.bindMatrix);
  const src = h.material, mat = new T.MeshStandardMaterial({ map: src.map, color: new T.Color(hex), roughness: 0.55, metalness: 0,
    alphaTest: 0.45, transparent: false, side: T.DoubleSide });
  h.material = mat; h.frustumCulled = false; h.castShadow = true; h.name = 'hair';
  mat.customProgramCacheKey = () => 'gfj-hair1';
  if (styleId === 'short02') fringe(T, h, mat);
  coverScalp(T, mesh, h);
  const d = mesh.morphTargetDictionary, hd = h.morphTargetDictionary;
  for (const k in hd) if (d[k] !== undefined) h.morphTargetInfluences[hd[k]] = mesh.morphTargetInfluences[d[k]];
  return h;
}

// The "Short" style's fringe ends in one flat, straight cut across the forehead. Break that edge into tapered strand tips:
// near the bottom of the fringe (rest pose), cut away more of each strand the closer it is to the edge.
function fringe(T, h, mat) {
  const p = h.geometry.attributes.position, v = new T.Vector3();
  let y0 = 1e9, zf = -1e9;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(h.bindMatrix); if (Math.abs(v.x) < 0.07) zf = Math.max(zf, v.z); }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(h.bindMatrix); if (Math.abs(v.x) < 0.045 && v.z > zf - 0.05) y0 = Math.min(y0, v.y); } // the front edge
  if (y0 > 1e8) return;
  const U = { uFy: { value: y0 }, uFz: { value: zf } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\nvHP = (bindMatrix * vec4(position, 1.0)).xyz;\n#else\nvHP = position;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHP; uniform float uFy, uFz;')
      .replace('#include <alphatest_fragment>', `{ float front = smoothstep(uFz - 0.07, uFz - 0.035, vHP.z);
    float s = vHP.x * 480.0 + 2.2 * sin(vHP.x * 97.0);
    float tip = pow(0.5 + 0.5 * sin(s), 0.8) * (0.75 + 0.25 * sin(vHP.x * 37.0 + 1.3));
    float side = 1.0 - smoothstep(0.03, 0.05, abs(vHP.x));
    if (vHP.y - uFy < 0.022 * front * side * (1.0 - tip)) discard; }
  #include <alphatest_fragment>`);
  };
  mat.customProgramCacheKey = () => 'gfj-hair1-fringe';
}

// Buzz cut: real short hairs. The scalp's triangles are stacked in thin see-through layers up to ~4 mm off the skin, and each
// layer keeps only small dots, which line up into thousands of separate hairs. One mesh, bound and shaped like the body.
export function makeBuzz(T, mesh, hex) {
  const geo = mesh.geometry, pos = geo.attributes.position, nrm = geo.attributes.normal, sc = geo.attributes.scalp, idx = geo.index.array, LAYERS = 9, LEN = 0.0042;
  const map = new Map(), src = [], tri = [];
  for (let t = 0; t < idx.length; t += 3) { const a = [idx[t], idx[t + 1], idx[t + 2]]; if (!a.some((i) => sc.getX(i) > -0.6) || a.some((i) => sc.getX(i) < -5)) continue;
    for (const i of a) { if (!map.has(i)) { map.set(i, src.length); src.push(i); } tri.push(map.get(i)); } }
  const n = src.length, N = n * LAYERS, g = new T.BufferGeometry(), P = new Float32Array(N * 3), rootP = new Float32Array(N * 3), info = new Float32Array(N * 2), I = new Uint32Array(tri.length * LAYERS);
  const rs = geo.attributes.rest, wk = src.map((i) => `${Math.round(rs.getX(i) * 1e4)},${Math.round(rs.getY(i) * 1e4)},${Math.round(rs.getZ(i) * 1e4)}`), sum = {}; // points that share a spot lean the same way, so no parting opens between them
  src.forEach((i, k) => { const v = (sum[wk[k]] ||= new T.Vector3()); v.x += nrm.getX(i); v.y += nrm.getY(i); v.z += nrm.getZ(i); }); Object.values(sum).forEach((v) => v.normalize());
  for (let l = 0; l < LAYERS; l++) { const s = (l + 0.6) / LAYERS;
    for (let k = 0; k < n; k++) { const i = src[k], o = l * n + k, len = LEN * s * smooth(-0.5, 1.6, sc.getX(i));
      P[3 * o] = pos.getX(i) + sum[wk[k]].x * len; P[3 * o + 1] = pos.getY(i) + sum[wk[k]].y * len - len * 0.25; P[3 * o + 2] = pos.getZ(i) + sum[wk[k]].z * len;
      rootP[3 * o] = geo.attributes.rest.getX(i); rootP[3 * o + 1] = geo.attributes.rest.getY(i); rootP[3 * o + 2] = geo.attributes.rest.getZ(i);
      info[2 * o] = s; info[2 * o + 1] = sc.getX(i); }
    for (let k = 0; k < tri.length; k++) I[l * tri.length + k] = tri[k] + l * n; }
  const copy = (a) => { const z = a.itemSize, A = new a.array.constructor(N * z), get = [(i) => a.getX(i), (i) => a.getY(i), (i) => a.getZ(i), (i) => a.getW(i)], b = new T.BufferAttribute(A, z, a.normalized);
    const set = ['setX', 'setY', 'setZ', 'setW']; for (let k = 0; k < n; k++) for (let c = 0; c < z; c++) { const v = get[c](src[k]); for (let l = 0; l < LAYERS; l++) b[set[c]](l * n + k, v); } return b; };
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', copy(nrm)); g.setAttribute('skinIndex', copy(geo.attributes.skinIndex)); g.setAttribute('skinWeight', copy(geo.attributes.skinWeight));
  g.setAttribute('hroot', new T.BufferAttribute(rootP, 3)); g.setAttribute('hinfo', new T.BufferAttribute(info, 2)); g.setIndex(new T.BufferAttribute(I, 1));
  for (const k in geo.morphAttributes) if (k === 'position') g.morphAttributes[k] = geo.morphAttributes[k].map((a) => { const b = copy(a); b.name = a.name; return b; });
  g.morphTargetsRelative = geo.morphTargetsRelative;
  const mat = new T.MeshStandardMaterial({ color: new T.Color(hex), roughness: 0.75, metalness: 0 }), C = geo.userData.headC;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uHC = { value: C };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 hroot; attribute vec2 hinfo; varying vec3 vHR; varying vec2 vHI;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHR = hroot; vHI = hinfo;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vHR; varying vec2 vHI; uniform vec3 uHC;
vec2 h22(vec2 p) { vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }`)
      .replace('#include <color_fragment>', `{
    vec3 d = vHR - uHC; float r = length(d);
    vec2 uv = vec2(atan(d.z, d.y), asin(clamp(d.x / r, -1.0, 1.0))) * 0.1 / 0.00085; // a grid of hairs, 0.85 mm apart
    uv.x *= max(0.25, sqrt(1.0 - pow(d.x / r, 2.0)));
    vec2 id = floor(uv), rnd = h22(id), off = fract(uv) - 0.5 - (rnd - 0.5) * 0.5;
    float px = min(length(dFdx(d)), length(dFdy(d))) / 0.00085, far = smoothstep(0.6, 1.2, px), s = vHI.x;
    float grow = smoothstep(-0.3, 1.6, vHI.y);                       // sparse at the hairline, full further in
    if (rnd.x > grow * 1.05) discard;
    float len = 0.55 + 0.45 * rnd.y;
    if (far < 0.99) { if (s > len || length(off) > mix(0.5, 0.2, s / len) + 0.3 * far) discard; }
    else if (s > 0.5) discard;
    diffuseColor.rgb *= mix(mix(0.5, 1.18, s) * (0.75 + 0.5 * rnd.y), 0.85, far);
  }`);
  };
  mat.customProgramCacheKey = () => 'gfj-buzz1';
  const h = new T.SkinnedMesh(g, mat); h.morphTargetDictionary = Object.assign({}, mesh.morphTargetDictionary); h.morphTargetInfluences = mesh.morphTargetInfluences.slice();
  h.position.copy(mesh.position); h.quaternion.copy(mesh.quaternion); h.scale.copy(mesh.scale);
  h.bind(mesh.skeleton, mesh.bindMatrix); h.frustumCulled = false; h.name = 'hair';
  return h;
}
