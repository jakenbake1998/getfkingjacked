// v4.8: "Upload a 3D figure": a rigged .glb from the user's phone, tidied up so the exercises can pose it.
// Bone names from Higgsfield/Meshy, Mixamo, VRM, Unreal and Blender are translated; the figure is turned to face forward,
// stood on the floor and scaled to 1.75 m. The file never leaves the phone.
export const MAX_MB = 60, MAX_TRI = 400000, MAX_TEX = 4096;
class FileProblem extends Error {}
const bad = (m) => { throw new FileProblem(m); };
export const problemText = (e) => (e instanceof FileProblem ? e.message : 'That file could not be read. Export it again as a .glb and try once more.');

const PARTS = [[/^(shoulder|clavicle|collar(bone)?)$/, 'Shoulder'], [/^(upperarm|arm)$/, 'Arm'], [/^(forearm|lowerarm)$/, 'ForeArm'], [/^(hand|wrist)$/, 'Hand'],
  [/^(upleg|upperleg|thigh)$/, 'UpLeg'], [/^(leg|lowerleg|calf|shin)$/, 'Leg'], [/^(foot|ankle)$/, 'Foot'], [/^(toebase|toes?|ball)$/, 'ToeBase']];
// 'mixamorigLeftArm', 'upperarm_l', 'J_Bip_L_UpperArm', 'upper_armL' ... -> 'LeftArm'; null if it isn't a bone we pose
export function boneName(raw) {
  let s = String(raw || '').replace(/^.*[:|]/, '').replace(/^mixamorig\d*/i, '').replace(/^(J_Bip_|DEF-?|ORG-?|Bip\d*[ _]?|CC_Base_)/i, '').replace(/^C_/, '');
  let side = '', m;
  if ((m = /^(left|right)/i.exec(s)) || (m = /(left|right)$/i.exec(s))) { side = m[1][0].toLowerCase(); s = s.replace(m[0], ''); }
  else if ((m = /^([lr])[ _.\-]/i.exec(s)) || (m = /[ _.\-]([lr])$/i.exec(s)) || (m = /[a-z0-9]([LR])$/.exec(s))) { side = m[1].toLowerCase(); s = m.index === 0 ? s.slice(m[0].length) : s.slice(0, -1); }
  s = s.toLowerCase().replace(/[ _.\-]/g, '');
  if (!side) return /^(hips?|pelvis)$/.test(s) ? 'Hips' : /^(spine\d*|(upper)?chest)$/.test(s) ? 'Spine' : /^neck\d*$/.test(s) ? 'neck' : s === 'head' ? 'Head' : null;
  const S = side === 'l' ? 'Left' : 'Right';
  for (const [re, n] of PARTS) if (re.test(s)) return S + n;
  if ((m = /^(?:hand)?(thumb|index|middle|ring|pinky|little)(?:finger)?0?([1-3])$/.exec(s))) return S + 'Hand' + { thumb: 'Thumb', index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Pinky', little: 'Pinky' }[m[1]] + m[2];
  return null;
}
const NEED = ['Hips', 'Spine', 'neck', 'Head'].concat(...['Left', 'Right'].map((S) => ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map((p) => S + p)));
const PLAIN = { Hips: 'hips', Spine: 'spine', neck: 'neck', Head: 'head', Arm: 'upper arm', ForeArm: 'forearm', Hand: 'hand', UpLeg: 'thigh', Leg: 'shin', Foot: 'foot' };
const plain = (n) => PLAIN[n] || n.replace(/^(Left|Right)(.*)$/, (_, s, p) => s.toLowerCase() + ' ' + PLAIN[p]);

export async function readModel(T, GLTFLoader, blob) {
  if (blob.size > MAX_MB * 1048576) bad(`That file is ${Math.round(blob.size / 1048576)} MB. The limit is ${MAX_MB} MB. Export it with smaller textures or fewer polygons.`);
  const buf = await blob.arrayBuffer();
  if (buf.byteLength < 20 || new DataView(buf).getUint32(0, true) !== 0x46546c67) bad('That isn’t a .glb file. Export your figure as GLB (one file) and try again.');
  const man = new T.LoadingManager(); man.setURLModifier((u) => (/^(blob:|data:)/.test(u) ? u : 'data:,')); // nothing in the file may reach the internet
  let g;
  try { g = await new GLTFLoader(man).parseAsync(buf, ''); } catch (e) { bad(/draco|meshopt|ktx/i.test(String(e && e.message)) ? 'That file is compressed in a way the app can’t open. Export it again with compression off.' : 'That file could not be read. Export it again as a .glb and try once more.'); }
  return normalise(T, g.scene);
}

export function normalise(T, src) {
  src.updateMatrixWorld(true);
  const skins = [], rigid = [];
  src.traverse((o) => { if (o.isSkinnedMesh) skins.push(o); else if (o.isMesh) rigid.push(o); });
  if (!skins.length && !rigid.length) bad('There is no figure in that file.');
  if (!skins.length) bad('That figure has no skeleton, so it can’t move. Rig it first (Mixamo does it free, or use Higgsfield’s rigging), then upload the rigged .glb.');
  let tri = 0; skins.concat(rigid).forEach((o) => { const G = o.geometry; tri += (G.index ? G.index.count : G.attributes.position.count) / 3; });
  if (tri > MAX_TRI) bad(`That figure has ${Math.round(tri / 1000)}k triangles, too heavy for a phone. Bring it under ${MAX_TRI / 1000}k and try again.`);

  // where every bone sits: the bind pose, unless the parts disagree about it, then the pose in the file
  let bind = new Map(), agree = true;
  skins.forEach((o) => o.skeleton.bones.forEach((b, i) => {
    const m = o.skeleton.boneInverses[i].clone().invert(), was = bind.get(b);
    if (!was) bind.set(b, m); else if (m.elements.some((x, k) => Math.abs(x - was.elements[k]) > 1e-3 * (1 + Math.abs(x)))) agree = false;
  }));
  if (rigid.length) agree = false; // loose parts (eyes, hair) only line up in the file's own pose
  if (!agree) bind = new Map([...bind.keys()].map((b) => [b, b.matrixWorld.clone()]));

  const named = {}; // our name -> their bone (the first one found from the top of the tree)
  src.traverse((o) => { if (bind.has(o)) { const n = boneName(o.name); if (n && !named[n]) named[n] = o; } });
  if (!named.neck && named.Head) { named.neck = named.Head; }
  const miss = NEED.filter((n) => !named[n]);
  if (miss.length) bad(miss.length > 8 ? 'The skeleton in that file isn’t one the app knows. Rig it as a person with Mixamo or Higgsfield and try again.' : `The skeleton is missing: ${miss.map(plain).join(', ')}. Rig it as a full person (Mixamo or Higgsfield) and try again.`);

  const P = (n) => new T.Vector3().setFromMatrixPosition(bind.get(named[n]));
  const snap = (v, not) => { const a = ['x', 'y', 'z'].filter((k) => k !== not).sort((p, q) => Math.abs(v[q]) - Math.abs(v[p]))[0]; const o = new T.Vector3(); o[a] = Math.sign(v[a]) || 1; return [o, a]; };
  const [up, ua] = snap(P('neck').sub(P('LeftUpLeg').add(P('RightUpLeg')).multiplyScalar(0.5)));
  let [left] = snap(P('LeftArm').sub(P('RightArm')), ua);
  let fwd = new T.Vector3().crossVectors(left, up);
  if (named.LeftToeBase && P('LeftToeBase').sub(P('LeftFoot')).dot(fwd) < 0) { // left and right are named the wrong way round
    Object.keys(named).filter((n) => /^Left/.test(n)).forEach((n) => { const r = n.replace('Left', 'Right'), t = named[n]; named[n] = named[r]; named[r] = t; if (!named[n]) delete named[n]; if (!named[r]) delete named[r]; });
    left = left.negate(); fwd = fwd.negate();
  }
  const N = new T.Matrix4().makeBasis(left, up, fwd).transpose(); // -> +x left, +y up, +z forward

  // our skeleton: one flat list of bones, in our names
  const names = Object.keys(named), at = new Map();
  names.forEach((n, i) => { if (!at.has(named[n])) at.set(named[n], i); });
  const owner = (o) => { for (; o; o = o.parent) if (at.has(o)) return at.get(o); return names.indexOf('Hips'); };

  // copy every part, its points moved to the bind pose and its weights moved to our bones
  const box = new T.Box3(), v = new T.Vector3(), nn = new T.Vector3(), t3 = new T.Vector3(), parts = [];
  for (const o of skins.concat(rigid)) {
    if (o.visible === false) continue;
    const G = o.geometry, n = G.attributes.position.count, pos = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const nor = G.attributes.normal ? new Float32Array(n * 3) : null;
    let mats, map;
    if (o.isSkinnedMesh) {
      mats = o.skeleton.bones.map((b, i) => N.clone().multiply(agree ? new T.Matrix4() : bind.get(b).clone().multiply(o.skeleton.boneInverses[i])).multiply(o.bindMatrix));
      map = o.skeleton.bones.map(owner);
    } else { mats = [N.clone().multiply(o.matrixWorld)]; map = [owner(o)]; }
    const A = G.attributes.skinIndex, W = G.attributes.skinWeight;
    for (let i = 0; i < n; i++) {
      let tw = 0; const idx = [0, 0, 0, 0], w = [1, 0, 0, 0];
      if (o.isSkinnedMesh) { for (let k = 0; k < 4; k++) { idx[k] = A.getComponent(i, k); w[k] = Math.max(0, W.getComponent(i, k)); if (!mats[idx[k]]) { idx[k] = 0; w[k] = 0; } tw += w[k]; } if (!(tw > 0)) { w[0] = tw = 1; } } else tw = 1;
      let x = 0, y = 0, z = 0; nn.set(0, 0, 0);
      for (let k = 0; k < 4; k++) if (w[k] > 0) {
        const a = w[k] / tw, M = mats[idx[k]]; v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(M); x += a * v.x; y += a * v.y; z += a * v.z;
        if (nor) nn.addScaledVector(t3.fromBufferAttribute(G.attributes.normal, i).transformDirection(M), a);
        si[i * 4 + k] = map[idx[k]]; sw[i * 4 + k] = a;
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; box.expandByPoint(v.set(x, y, z));
      if (nor) { nn.normalize(); nor[i * 3] = nn.x; nor[i * 3 + 1] = nn.y; nor[i * 3 + 2] = nn.z; }
    }
    const H = new T.BufferGeometry();
    H.setAttribute('position', new T.BufferAttribute(pos, 3)); H.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); H.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    ['uv', 'uv1', 'color'].forEach((k) => { if (G.attributes[k]) H.setAttribute(k, G.attributes[k].clone()); });
    if (G.index) H.setIndex(G.index.clone());
    if (nor) H.setAttribute('normal', new T.BufferAttribute(nor, 3)); else H.computeVertexNormals();
    parts.push([H, o.material, G.groups]);
  }
  if (!parts.length) bad('There is no figure in that file.');
  const tall = box.max.y - box.min.y; if (!(tall > 0) || !isFinite(tall)) bad('There is no figure in that file.');
  const k = 1.75 / tall, mid = P('Hips').applyMatrix4(N);
  const F = new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z));
  parts.forEach(([H]) => H.attributes.position.applyMatrix4(F));

  const root = new T.Group(), FN = F.clone().multiply(N), bones = [], inv = [];
  const add = (name, M) => { const b = new T.Bone(); b.name = name; root.add(b); bones.push(b); inv.push(M.clone().invert()); };
  names.forEach((n) => { // turned and scaled out: only the joint's place matters to the poses
    add(n, new T.Matrix4().makeTranslation(new T.Vector3().setFromMatrixPosition(FN.clone().multiply(bind.get(named[n])))));
  });
  const J = (n) => new T.Vector3().setFromMatrixPosition(inv[names.indexOf(n)].clone().invert());
  for (const S of ['Left', 'Right']) if (!named[S + 'ToeBase']) { const p = J(S + 'Foot'); add(S + 'ToeBase', new T.Matrix4().makeTranslation(p.x, 0.02, p.z + 0.13)); }
  // the fingers can only grip if all of them are there and the arms are straight out to the sides, palms down
  let grip = true;
  for (const S of ['Left', 'Right']) {
    for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i < 4; i++) if (!named[S + 'Hand' + f + i]) grip = false;
    const d = J(S + 'Hand').sub(J(S + 'Arm')).normalize(); if (Math.abs(d.x) < 0.93) grip = false;
    if (grip && J(S + 'HandIndex1').z - J(S + 'HandPinky1').z < 0.02) grip = false; // palm not facing down
  }
  if (!grip) bones.forEach((b) => { if (/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(b.name)) b.name = 'x' + b.name; });

  // hands without usable fingers fold away with the hand, so their skin follows the hand bone
  if (!grip) { const H = { Left: names.indexOf('LeftHand'), Right: names.indexOf('RightHand') };
    parts.forEach(([G]) => { const a = G.attributes.skinIndex.array; for (let i = 0; i < a.length; i++) { const m = /^x(Left|Right)/.exec(bones[a[i]].name); if (m) a[i] = H[m[1]]; } }); }

  const meshes = parts.map(([H, m, groups]) => {
    const list = [].concat(m).map((x) => plainMat(T, x, H)); let mat = list[0];
    if (list.length > 1) { mat = list; (groups || []).forEach((q) => H.addGroup(q.start, q.count, q.materialIndex)); }
    const o = new T.SkinnedMesh(H, mat); root.add(o); return o;
  });
  root.updateMatrixWorld(true);
  const sk = new T.Skeleton(bones, inv); meshes.forEach((o) => { o.bind(sk, new T.Matrix4()); o.frustumCulled = false; });
  bones.forEach((b, i) => { b.matrix.copy(inv[i]).invert(); b.matrix.decompose(b.position, b.quaternion, b.scale); });
  root.updateMatrixWorld(true);
  meshes.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count);
  return { scene: root, mesh: meshes[0], hair: null, height: 1.75, soleY: 0, fingers: grip, tris: Math.round(tri), skin: handColour(T, meshes, bones), file: true };
}

const mats = new WeakMap();
function plainMat(T, m, H) {
  if (mats.has(m)) return mats.get(m);
  const o = new T.MeshStandardMaterial({ map: small(m.map), color: m.color ? m.color.clone() : 0xffffff, roughness: 0.92, metalness: 0, vertexColors: !!H.attributes.color, side: m.side, transparent: !!m.transparent && m.opacity < 1, opacity: m.opacity == null ? 1 : m.opacity, alphaTest: m.alphaTest || (m.transparent && m.map ? 0.4 : 0) });
  if (m.normalMap) { o.normalMap = small(m.normalMap); if (m.normalScale) o.normalScale.copy(m.normalScale); }
  if (!o.map && m.emissiveMap) { o.map = small(m.emissiveMap); o.color.set(0xffffff); }
  mats.set(m, o); return o;
}
function small(t) {
  if (!t || !t.image) return null;
  const w = t.image.width, h = t.image.height, k = MAX_TEX / Math.max(w, h);
  if (k < 1) { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; }
  return t;
}
// the skin tone of the hands, for the app's own gripping hands when the file has no fingers
function handColour(T, meshes, bones) {
  try {
    const px = [];
    for (const o of meshes) {
      const m = [].concat(o.material)[0], uv = o.geometry.attributes.uv, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      let D = null; const S = 256;
      if (m.map && uv) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m.map.image, 0, 0, S, S); D = x.getImageData(0, 0, S, S).data; }
      const step = Math.max(1, Math.floor(si.count / 60000));
      for (let i = 0; i < si.count; i += step) {
        if (sw.getX(i) < 0.6 || !/^(Left|Right)Hand$/.test(bones[si.getX(i)].name)) continue;
        if (D) { const w = (q) => Math.min(S - 1, Math.floor((q - Math.floor(q)) * S)), v = m.map.flipY ? 1 - uv.getY(i) : uv.getY(i), j = (w(v) * S + w(uv.getX(i))) * 4; px.push([D[j], D[j + 1], D[j + 2]]); }
        else { const c = m.color.getHex(T.SRGBColorSpace); px.push([c >> 16, (c >> 8) & 255, c & 255]); }
      }
    }
    if (px.length < 5) return null;
    const med = (k) => px.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(px.length * 0.8)];
    return (med(0) << 16) | (med(1) << 8) | med(2);
  } catch (e) { return null; }
}

// a picture of the figure as it stands in the file (for the card and the "does this look right?" step)
export function portrait(T, model, w = 300, h = 400) {
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.setClearColor(0x1f252c, 1);
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping;
  const s = new T.Scene(); s.add(model.scene, new T.HemisphereLight(0xffffff, 0x6b7480, 2.1)); const d = new T.DirectionalLight(0xffffff, 1.8); d.position.set(1.2, 2.5, 2.5); s.add(d);
  const c = new T.PerspectiveCamera(26, w / h, 0.1, 20); c.position.set(0.9, 1.15, 4.1); c.lookAt(0, 0.89, 0); r.render(s, c);
  const url = r.domElement.toDataURL('image/webp', 0.85); s.remove(model.scene); r.dispose(); r.forceContextLoss(); return url;
}
