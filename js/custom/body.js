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
  return { m, w, def, bulk };
}
// MakeHuman's macro rule: value v blends min -> average -> max (and keeps going past either end). Weight of shape = muscle[m] * fat[f].
const three = (v) => { const mn = Math.max(0, 1 - 2 * v), mx = Math.max(0, 2 * v - 1); return { min: mn, ave: 1 - mn - mx, max: mx }; };
export function applyShape(mesh, { m, w, def, bulk = 0 }) {
  // Past MakeHuman's most muscular, the extra size is its muscular shape at average weight only: pushing the
  // muscular-and-heavy shape further turns lumpy.
  const extra = Math.max(0, m - 1), M = three(Math.min(1, m)), F = three(w), dict = mesh.morphTargetDictionary, inf = mesh.morphTargetInfluences;
  for (const name in dict) { const [, a, b] = name.match(/^m(\w{3})_w(\w{3})$/) || []; if (a) inf[dict[name]] = M[a] * F[b]; }
  if (dict.mmax_wave !== undefined) // no push past MakeHuman's own max (that made cloth flaps); the bulk shape does the top end
  void extra;
  if (dict.bulk !== undefined) inf[dict.bulk] = bulk;
  if (dict.definition !== undefined) inf[dict.definition] = def;
  for (const o of mesh.userData.linked || []) applyShape(o, { m, w, def, bulk }); // real hair follows the head shape
}
export const applyDials = (mesh, sex, muscle, bodyFat) => applyShape(mesh, shapeFor(sex, muscle, bodyFat));

// ---------- looks ----------
export const SKIN = [0xf3cfb3, 0xe0ac88, 0xc98d68, 0xa86b48, 0x7d4a2e, 0x4f2e1d];
export const HAIR = [0x16110e, 0x3b2416, 0x6b4428, 0xc49a5c, 0x8e3b1f, 0x9b9b9b];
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
  U.uHair = { value: look.style === 'bald' ? 0 : 1 };
  U.uCapLift = { value: look.style === 'short02' ? 0.04 : 0 }; // "Short": its fringe covers the hairline, so the painted cap's front edge tucks up under it
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRest;
uniform vec3 c_skin, c_hair, c_eye, c_top, c_shorts, c_shoe, c_sock;
uniform float uCapLift, uHair, uAnk, uNeck, uEye, uHeadZ, uShorts, uWaist, uShX, uShY, uClY, uTopBot;
bool inTop(vec3 p, float e) {
  float ax = abs(p.x), nd = (p.z > 0.0 ? 0.075 : 0.035) * max(0.0, 1.0 - pow(ax / 0.075, 2.0));
  float top = ax < uShX * 0.82 ? (ax < 0.075 ? uClY - nd : uClY + 0.08) : uShY - 0.085;
  return p.y > uTopBot + e && ax < uShX + 0.02 - e && p.y < top - e;
}
float above(float v, float t) { float w = max(fwidth(v), 1e-4); return smoothstep(t - w, t + w, v); }
vec3 paint(vec4 mk4, vec3 p) {
  vec3 mk = mk4.rgb;
  if (mk.r > 0.5 && mk.g < 0.5 && mk.b < 0.5) { if (uHair < 1.5) discard; return c_hair; }   // short-hair volume
  if (mk.r < 0.5 && mk.g < 0.5 && mk.b < 0.5) { if (mk4.a > 0.5 ? uHair != 3.0 : uHair != 4.0) discard; return c_hair; } // ponytail / bun
  if (mk.r > 0.5 && mk.g < 0.5 && mk.b > 0.5) { // body: skin, socks, hair cap; hidden well inside the clothes so it can't poke through
    if (inTop(p, 0.02) || (p.y > uShorts + 0.02 && p.y < uWaist - 0.02) || p.y < uAnk) discard;
    float y = p.y, back = uHeadZ - p.z;
    vec3 c = mix(c_skin, c_sock, 1.0 - above(y, uAnk + 0.075));
    float hair = step(0.5, uHair) * above(y, uNeck + 0.04) * max(above(y - uEye, 0.045 + uCapLift * (1.0 - smoothstep(0.028, 0.045, abs(p.x)))), max(above(back, 0.02) * above(y - uEye, -0.06), above(back, 0.06) * above(y, uNeck + 0.05)));
    return mix(c, c_hair, hair);
  }
  if (mk.r < 0.5 && mk.g > 0.5 && mk.b < 0.5) { if (!inTop(p, 0.0)) discard; return c_top; }
  if (mk.r < 0.5 && mk.g < 0.5 && mk.b > 0.5) { if (p.y < uShorts || p.y > uWaist) discard; return c_shorts; }
  if (mk.r > 0.5 && mk.g > 0.5 && mk.b < 0.5) return mix(c_shoe, vec3(0.92, 0.91, 0.88), 1.0 - above(p.y, 0.012)); // sole
  if (mk.r < 0.5 && mk.g > 0.5 && mk.b > 0.5) return c_eye;
  return vec3(0.89, 0.86, 0.82);
}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = paint(vec4(vColor), vRest);');
  };
  mat.customProgramCacheKey = () => 'gfj-body6';
  mesh.material = mat;
  return { setColor: (k, hex) => (k === 'style' ? ((U.uHair.value = hex === 'bald' ? 0 : 1), (U.uCapLift.value = hex === 'short02' ? 0.04 : 0)) : (U['c_' + k] && U['c_' + k].value.set(hex), k === 'hair' && (mesh.userData.hairMats || []).forEach((m) => m.color.set(hex)))), look };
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
