// "Add your face": read a front photo (plus optional side photos) with MediaPipe's face tracker, keep only a cropped face
// picture and its 468 landmarks (saved on this phone in IndexedDB), and bend + paint the body's head to match.
// The tracker (about 18 MB) loads only when someone adds a photo. Putting a saved face on a body needs no tracker: each body's
// own head landmarks were found once, ahead of time, and ship as models/custom/head_<sex>.json.
const N = 468;
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const BROWS = [70, 63, 105, 66, 107, 336, 296, 334, 293, 300];
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const MP = new URL('../vendor/mediapipe/', import.meta.url).href;

// ---------------------------------------------------------------- the tracker (lazy)
let trk = null;
export function tracker() {
  return (trk ||= (async () => {
    if (!console.__gfjQuiet) { // the tracker writes routine start-up notes ("INFO: Created TensorFlow Lite ...") as errors: keep them out of the console
      const ce = console.error.bind(console); console.__gfjQuiet = true;
      console.error = (...a) => { if (typeof a[0] === 'string' && /^(INFO|I\d{4}|W\d{4}):?\s/.test(a[0])) return; ce(...a); };
    }
    const { FilesetResolver, FaceLandmarker } = await import(MP + 'vision_bundle.mjs');
    const fsr = await FilesetResolver.forVisionTasks(MP + 'wasm');
    const fl = await FaceLandmarker.createFromOptions(fsr, { baseOptions: { modelAssetPath: MP + 'face_landmarker.task' }, runningMode: 'IMAGE', numFaces: 1,
      minFaceDetectionConfidence: 0.1, minFacePresenceConfidence: 0.1 });
    // mirror partner of each point, for a picture the tracker only finds when flipped
    const obj = await (await fetch(MP + 'canonical_face_model.obj')).text();
    const CV = []; obj.split('\n').forEach((l) => { if (l.startsWith('v ')) CV.push(l.slice(2).trim().split(/\s+/).map(Number)); });
    const MIR = CV.map((p, i) => { let best = i, bd = 1e9; CV.forEach((q, j) => { const d = (q[0] + p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < bd) { bd = d; best = j; } }); return best; });
    const once = (im) => {
      let r = fl.detect(im); if (r.faceLandmarks[0]) return r.faceLandmarks[0].slice(0, N).map((p) => ({ x: p.x, y: p.y, z: p.z }));
      const w = im.width, h = im.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.translate(w, 0); x.scale(-1, 1); x.drawImage(im, 0, 0);
      r = fl.detect(c); const L = r.faceLandmarks[0]; if (!L) return null;
      const out = new Array(N); for (let i = 0; i < N; i++) { const p = L[i]; out[MIR[i]] = { x: 1 - p.x, y: p.y, z: p.z }; } return out;
    };
    // a face that's small in the picture (side photos, selfies held far away): try zoomed-in crops, then map the points back
    const CROPS = [[0.1, 0.1, 0.8, 0.8], [0.15, 0.05, 0.7, 0.6], [0.2, 0.15, 0.6, 0.6], [0, 0, 0.75, 0.75], [0.25, 0, 0.75, 0.75], [0.1, 0.2, 0.8, 0.7]];
    return (im) => {
      const L = once(im); if (L) return L;
      const W = im.width, H = im.height;
      for (const [cx, cy, cw, ch] of CROPS) {
        const k = document.createElement('canvas'); k.width = Math.round(cw * W); k.height = Math.round(ch * H);
        k.getContext('2d').drawImage(im, cx * W, cy * H, k.width, k.height, 0, 0, k.width, k.height);
        const Lc = once(k); if (!Lc) continue;
        return Lc.map((p) => ({ x: cx + p.x * cw, y: cy + p.y * ch, z: (p.z * k.width) / W }));
      }
      return null;
    };
  })().catch((e) => { trk = null; throw e; }));
}

// a picked file -> a canvas no bigger than 1600 px (phone photos are huge), turned the right way up
export async function fileToCanvas(file) {
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { bmp = await createImageBitmap(file); }
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close && bmp.close();
  return c;
}

// ---------------------------------------------------------------- small maths
function similarity(T, A, B, wts) { // best turn + size + shift taking points A onto B (Horn)
  const n = A.length, w = wts || A.map(() => 1), W = w.reduce((a, b) => a + b, 0);
  const ma = [0, 0, 0], mb = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { ma[k] += w[i] * A[i][k] / W; mb[k] += w[i] * B[i][k] / W; }
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let sa = 0;
  for (let i = 0; i < n; i++) { const a = [0, 1, 2].map((k) => A[i][k] - ma[k]), b = [0, 1, 2].map((k) => B[i][k] - mb[k]);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S[r][c] += w[i] * a[r] * b[c]; sa += w[i] * (a[0] ** 2 + a[1] ** 2 + a[2] ** 2); }
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S;
  const Nm = [[xx + yy + zz, yz - zy, zx - xz, xy - yx], [yz - zy, xx - yy - zz, xy + yx, zx + xz], [zx - xz, xy + yx, -xx + yy - zz, yz + zy], [xy - yx, zx + xz, yz + zy, -xx - yy + zz]];
  const q = topEigen(Nm), quat = new T.Quaternion(q[1], q[2], q[3], q[0]).normalize(), R = new T.Matrix4().makeRotationFromQuaternion(quat);
  let sb = 0; const v = new T.Vector3();
  for (let i = 0; i < n; i++) { v.set(A[i][0] - ma[0], A[i][1] - ma[1], A[i][2] - ma[2]).applyMatrix4(R); sb += w[i] * (v.x * (B[i][0] - mb[0]) + v.y * (B[i][1] - mb[1]) + v.z * (B[i][2] - mb[2])); }
  const s = sb / sa, m = new T.Vector3(...ma).applyMatrix4(R).multiplyScalar(s);
  return R.clone().premultiply(new T.Matrix4().makeScale(s, s, s)).setPosition(mb[0] - m.x, mb[1] - m.y, mb[2] - m.z);
}
function topEigen(A) { // Jacobi, 4x4 symmetric: eigenvector of the largest eigenvalue
  const a = A.map((r) => r.slice()), V = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  for (let sweep = 0; sweep < 50; sweep++) for (let p = 0; p < 3; p++) for (let q = p + 1; q < 4; q++) {
    if (Math.abs(a[p][q]) < 1e-14) continue;
    const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
    for (let k = 0; k < 4; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
    for (let k = 0; k < 4; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
    for (let k = 0; k < 4; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; } }
  let best = 0; for (let i = 1; i < 4; i++) if (a[i][i] > a[best][best]) best = i; return [0, 1, 2, 3].map((k) => V[k][best]);
}
function cholSolve(K, rhs) {
  const n = rhs[0].length, L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = K[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k]; L[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * n + j]; }
  return rhs.map((b) => { const y = new Float64Array(n), x = new Float64Array(n);
    for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
    for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; } return x; });
}

// ---------------------------------------------------------------- reading photos
// front: a canvas; sides: canvases (optional). Returns the record that gets saved: a cropped face picture (JPEG blob, ~512 px),
// its landmarks in that picture's pixels (x right, y down, z toward the camera, same scale), and skin/hair colours from the photo.
const thumbOf = (c) => { const t = document.createElement('canvas'), k = 120 / Math.max(c.width, c.height); t.width = Math.round(c.width * k); t.height = Math.round(c.height * k); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', 0.75); };
export async function readPhotos(T, front, sides = []) {
  const detect = await tracker();
  const L = detect(front);
  if (!L) throw new Error('No face found. Try a clear, front-on photo in good light.');
  const PW = front.width, PH = front.height;
  let P3 = L.map((p) => [p.x * PW, p.y * PH, p.z * PW]);
  // side photos: line each one's 3D read up with the front's and average the depth (a side view sees the nose and chin best)
  let used = 0; const sideOk = [];
  for (const sc of sides) {
    if (!sc) { sideOk.push(null); continue; }
    const Ls = detect(sc); sideOk.push(!!Ls); if (!Ls) continue;
    const S3 = Ls.map((p) => [p.x * sc.width, p.y * sc.height, p.z * sc.width]);
    const M = similarity(T, S3, P3), v = new T.Vector3();
    used++;
    P3 = P3.map((p, i) => { v.set(...S3[i]).applyMatrix4(M); return [p[0], p[1], (p[2] * used + v.z) / (used + 1)]; });
  }
  // colours, from the whole photo
  const px = front.getContext('2d', { willReadFrequently: true });
  const L2 = (i) => [L[i].x * PW, L[i].y * PH];
  const faceH = L2(152)[1] - L2(10)[1], faceW = Math.abs(L2(454)[0] - L2(234)[0]);
  const pix = (pts, r) => { const out = []; pts.forEach(([x, y]) => { const d = px.getImageData(Math.round(x - r), Math.round(y - r), r * 2, r * 2).data; for (let i = 0; i < d.length; i += 4) out.push([d[i], d[i + 1], d[i + 2]]); }); return out; };
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const band = (list, lo, hi) => { const s = list.slice().sort((a, b) => lum(a) - lum(b)), part = s.slice(Math.floor(s.length * lo), Math.ceil(s.length * hi)); return [0, 1, 2].map((k) => part.reduce((t, c) => t + c[k], 0) / Math.max(1, part.length)); };
  const NOSE = L2(4), RING = OVAL.map(L2).filter(([, y]) => y > L2(105)[1]).map(([x, y]) => [x + (NOSE[0] - x) * 0.14, y + (NOSE[1] - y) * 0.14]);
  const skinRGB = band(pix([...RING, ...[151, 108, 337, 69, 299].map(L2)], Math.max(1, Math.round(faceW * 0.02))), 0.4, 0.95);
  const top = L2(10), hairPts = []; for (let k = -2; k <= 2; k++) hairPts.push([top[0] + k * faceW * 0.12, top[1] - faceH * 0.2]);
  const hp = hairPts.filter(([, y]) => y > 4);
  const hairRGB = hp.length ? band(pix(hp, Math.max(1, Math.round(faceW * 0.04))), 0.05, 0.5) : [40, 28, 20];
  const hex = (c) => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);
  // crop: the face with a margin, at most 512 px
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P3.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const mx = (x1 - x0) * 0.18, my = (y1 - y0) * 0.15;
  x0 = Math.max(0, Math.floor(x0 - mx)); y0 = Math.max(0, Math.floor(y0 - my)); x1 = Math.min(PW, Math.ceil(x1 + mx)); y1 = Math.min(PH, Math.ceil(y1 + my));
  const s = Math.min(1, 512 / Math.max(x1 - x0, y1 - y0)), cw = Math.round((x1 - x0) * s), ch = Math.round((y1 - y0) * s);
  const cc = document.createElement('canvas'); cc.width = cw; cc.height = ch; cc.getContext('2d').drawImage(front, x0, y0, x1 - x0, y1 - y0, 0, 0, cw, ch);
  const blob = await new Promise((res) => cc.toBlob(res, 'image/jpeg', 0.9));
  const lm = new Float32Array(N * 3); P3.forEach(([x, y, z], i) => { lm[3 * i] = (x - x0) * s; lm[3 * i + 1] = (y - y0) * s; lm[3 * i + 2] = z * s; });
  const sideBlobs = await Promise.all(sides.map((c) => { if (!c) return null; const k = Math.min(1, 900 / Math.max(c.width, c.height)), t = document.createElement('canvas'); t.width = Math.round(c.width * k); t.height = Math.round(c.height * k); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return new Promise((res) => t.toBlob(res, 'image/jpeg', 0.85)); }));
  return { v: 1, w: cw, h: ch, lm, blob, skin: hex(skinRGB), hair: hex(hairRGB), sides: used, sideOk, sideThumbs: sides.map((c) => (c ? thumbOf(c) : null)), sideBlobs };
}

// ---------------------------------------------------------------- the body's own head landmarks (made once, ahead of time)
function marker(mesh) {
  const c = mesh.geometry.attributes.color, n = c.count, k = new Uint8Array(n); // 0 other, 1 skin, 2 iris, 3 eye white
  for (let i = 0; i < n; i++) { const r = c.getX(i) > 0.5, g = c.getY(i) > 0.5, b = c.getZ(i) > 0.5; k[i] = r && !g && b ? 1 : !r && g && b ? 2 : r && g && b ? 3 : 0; }
  return k;
}
const joints = (T, mesh) => { const J = {}; mesh.skeleton.bones.forEach((b, i) => (J[b.name] = new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert()))); return J; };
// Render the bare head front-on and run the tracker on it: where each landmark sits on this head (S) and the tracker's 3D read (M).
export async function headData(T, mesh) {
  const detect = await tracker();
  const geo = mesh.geometry, pos = geo.attributes.position, n = pos.count, kind = marker(mesh), J = joints(T, mesh);
  const g2 = new T.BufferGeometry(); g2.setAttribute('position', pos); g2.setIndex(geo.index);
  const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set(kind[i] === 2 ? [0.12, 0.08, 0.06] : kind[i] === 3 ? [0.92, 0.9, 0.87] : kind[i] === 1 ? [0.78, 0.56, 0.44] : [0.3, 0.3, 0.32], i * 3);
  g2.setAttribute('color', new T.BufferAttribute(col, 3)); g2.computeVertexNormals();
  const plain = new T.Mesh(g2, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  const hcy = J.Head.y + 0.08, span = 0.3, RS = 640;
  const sc = new T.Scene(); sc.add(plain); sc.add(new T.HemisphereLight(0xffffff, 0x404040, 1.6)); const kl = new T.DirectionalLight(0xffffff, 1.6); kl.position.set(0.3, 0.6, 1); sc.add(kl);
  const oc = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.01, 5); oc.position.set(0, hcy, 2); oc.lookAt(0, hcy, 0);
  const rr = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rr.setSize(RS, RS); rr.setClearColor(0x6a7078); rr.render(sc, oc);
  const ML = detect(rr.domElement); rr.dispose(); rr.forceContextLoss();
  if (!ML) throw new Error('Tracker found no face on the body head');
  const ray = new T.Raycaster(), S = [], M = [], toW = (p) => [(p.x - 0.5) * span, hcy + (0.5 - p.y) * span, -p.z * span];
  for (let i = 0; i < N; i++) { const w = toW(ML[i]); ray.set(new T.Vector3(w[0], w[1], 2), new T.Vector3(0, 0, -1)); const h = ray.intersectObject(plain)[0]; S.push(h ? h.point.toArray() : null); M.push(w); }
  let zs = 0, zc = 0; for (let i = 0; i < N; i++) if (S[i]) { zs += S[i][2] - M[i][2]; zc++; }
  M.forEach((m) => (m[2] += zs / zc));
  const r5 = (a) => (a ? a.map((v) => Math.round(v * 1e5) / 1e5) : null);
  return { S: S.map(r5), M: M.map(r5) };
}

// ---------------------------------------------------------------- put a saved face on a body
// Bends the head of `mesh` (its shared geometry, so every copy made after this has the face) and adds the photo to its material.
// head = head_<sex>.json, rec = the saved record, tex = a texture of rec.blob. Pass rec = null to take a face off again.
export function fitFace(T, mesh, head, rec, tex) {
  const geo = mesh.geometry, pos = geo.attributes.position, nrm = geo.attributes.normal, n = pos.count;
  const ud = geo.userData;
  if (!ud.base) { ud.base = pos.array.slice(); ud.baseN = nrm.array.slice(); }
  pos.array.set(ud.base); nrm.array.set(ud.baseN); pos.needsUpdate = nrm.needsUpdate = true;
  const fuv = new Float32Array(n * 3);
  if (!geo.attributes.fuv) geo.setAttribute('fuv', new T.BufferAttribute(fuv, 3));
  else { geo.attributes.fuv.array.fill(0); geo.attributes.fuv.needsUpdate = true; }
  const mat = mesh.material;
  if (!mat.userData.faceU) { // wrap the body's shader once: mix the photo over the skin where fuv.z says
    const U = (mat.userData.faceU = { facePhoto: { value: null }, faceOn: { value: 0 } }), orig = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    mat.onBeforeCompile = (sh, r) => {
      orig.call(mat, sh, r); Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fuv; varying vec3 vFuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFuv = fuv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D facePhoto; uniform float faceOn; varying vec3 vFuv;')
        .replace('diffuseColor.rgb = paint(vec4(vColor), vRest);', 'diffuseColor.rgb = paint(vec4(vColor), vRest);\n  if (faceOn > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(facePhoto, vFuv.xy).rgb, clamp(vFuv.z, 0.0, 1.0));');
    };
    mat.customProgramCacheKey = () => (key ? key.call(mat) : '') + '-face1';
    mat.needsUpdate = true;
  }
  mat.userData.faceU.faceOn.value = rec ? 1 : 0; mat.userData.faceU.facePhoto.value = tex || null;
  if (!rec) { geo.computeBoundingSphere(); return; }
  const kind = marker(mesh), J = joints(T, mesh), base = ud.base, out = pos.array;
  const S = head.S, M = head.M, PW = rec.w, PHh = rec.h, lm = rec.lm;
  const Pp = []; for (let i = 0; i < N; i++) Pp.push([lm[3 * i], -lm[3 * i + 1], -lm[3 * i + 2]]);
  const Sim = similarity(T, Pp, M), Pa = Pp.map((p) => new T.Vector3(...p).applyMatrix4(Sim).toArray());
  const DZ = 0.6, C = [], D = [];
  for (let i = 0; i < N; i++) if (S[i]) { C.push(S[i]); D.push([Pa[i][0] - M[i][0], Pa[i][1] - M[i][1], (Pa[i][2] - M[i][2]) * DZ]); }
  const sig = 0.018, lam = 0.02, m = C.length, K = new Float64Array(m * m), ker = (d2) => Math.exp(-d2 / (2 * sig * sig));
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const d2 = (C[i][0] - C[j][0]) ** 2 + (C[i][1] - C[j][1]) ** 2 + (C[i][2] - C[j][2]) ** 2; K[i * m + j] = ker(d2) + (i === j ? lam : 0); }
  const Wt = cholSolve(K, [0, 1, 2].map((k) => D.map((d) => d[k])));
  const warpAt = (x, y, z) => { const o = [0, 0, 0]; for (let i = 0; i < m; i++) { const d2 = (x - C[i][0]) ** 2 + (y - C[i][1]) ** 2 + (z - C[i][2]) ** 2; if (d2 > 25 * sig * sig) continue; const k = ker(d2); o[0] += Wt[0][i] * k; o[1] += Wt[1][i] * k; o[2] += Wt[2][i] * k; } return o; };
  const earZ = J.Head.z, chinY = S[152][1], browY = Math.max(...BROWS.map((i) => S[i][1]));
  const allow = (x, y, z) => sstep(earZ, earZ + 0.045, z) * sstep(chinY - 0.05, chinY - 0.005, y) * (1 - sstep(browY + 0.02, browY + 0.07, y)) * (1 - sstep(0.07, 0.095, Math.abs(x)));
  const isHead = (i) => (kind[i] === 1 || kind[i] >= 2) && base[3 * i + 1] > J.neck.y - 0.02;
  const eyeC = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] };
  for (let i = 0; i < n; i++) if (kind[i] >= 2) { const e = base[3 * i] > 0 ? eyeC.L : eyeC.R; e[0] += base[3 * i]; e[1] += base[3 * i + 1]; e[2] += base[3 * i + 2]; e[3]++; }
  for (const e of [eyeC.L, eyeC.R]) { e[0] /= e[3] || 1; e[1] /= e[3] || 1; e[2] /= e[3] || 1; e.d = warpAt(e[0], e[1], e[2] + 0.012); }
  for (let i = 0; i < n; i++) {
    if (!isHead(i)) continue;
    const x = base[3 * i], y = base[3 * i + 1], z = base[3 * i + 2];
    let d;
    if (kind[i] >= 2) d = (x > 0 ? eyeC.L : eyeC.R).d;
    else { const a = allow(x, y, z); if (a <= 0) continue; d = warpAt(x, y, z).map((v) => v * a); }
    out[3 * i] = x + d[0]; out[3 * i + 1] = y + d[1]; out[3 * i + 2] = z + d[2];
  }
  { // new normals for the bent part (welded by position, so the skin stays smooth)
    const idx = geo.index.array, key = (i) => `${Math.round(base[3 * i] * 1e5)},${Math.round(base[3 * i + 1] * 1e5)},${Math.round(base[3 * i + 2] * 1e5)}`;
    const acc = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    const hs = new Uint8Array(n); for (let i = 0; i < n; i++) hs[i] = isHead(i) && base[3 * i + 1] > J.neck.y ? 1 : 0;
    for (let t = 0; t < idx.length; t += 3) { const i0 = idx[t], i1 = idx[t + 1], i2 = idx[t + 2]; if (!(hs[i0] || hs[i1] || hs[i2])) continue;
      a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2); const f = b.sub(a).cross(c.sub(a));
      for (const i of [i0, i1, i2]) { const k = key(i), v = acc.get(k) || [0, 0, 0]; v[0] += f.x; v[1] += f.y; v[2] += f.z; acc.set(k, v); } }
    for (let i = 0; i < n; i++) if (hs[i] && kind[i] === 1 && base[3 * i + 1] > chinY - 0.03) { const v = acc.get(key(i)); if (!v) continue; const l = Math.hypot(...v) || 1; nrm.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  }
  pos.needsUpdate = nrm.needsUpdate = true; geo.computeBoundingSphere();
  // where the photo shows: inside the face outline, below the brows, facing the camera
  const Inv = Sim.clone().invert(), photoDir = new T.Vector3(0, 0, 1).transformDirection(Sim).normalize(), oval = OVAL.map((i) => Pa[i]);
  const sd = (x, y) => { let inside = false, best = 1e9; for (let i = 0, j = oval.length - 1; i < oval.length; j = i++) { const [xi, yi] = oval[i], [xj, yj] = oval[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      const dx = xj - xi, dy = yj - yi, t = Math.max(0, Math.min(1, ((x - xi) * dx + (y - yi) * dy) / (dx * dx + dy * dy))); best = Math.min(best, Math.hypot(xi + dx * t - x, yi + dy * t - y)); }
    return inside ? best : -best; };
  const browTop = Math.max(...BROWS.map((i) => Pa[i][1])), F = geo.attributes.fuv.array, v = new T.Vector3(), nv = new T.Vector3();
  for (let i = 0; i < n; i++) {
    if (!isHead(i)) continue;
    v.fromBufferAttribute(pos, i); nv.fromBufferAttribute(nrm, i);
    const p = v.clone().applyMatrix4(Inv), facing = sstep(0.3, 0.65, nv.dot(photoDir));
    const w = kind[i] >= 2 ? facing : sstep(0.004, 0.02, sd(v.x, v.y)) * (1 - sstep(browTop + 0.004, browTop + 0.016, v.y)) * facing;
    F[3 * i] = p.x / PW; F[3 * i + 1] = -p.y / PHh; F[3 * i + 2] = w;
  }
  geo.attributes.fuv.needsUpdate = true;
}

export async function photoTexture(T, blob) {
  const bmp = await createImageBitmap(blob);
  const t = new T.Texture(bmp); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- saved on this phone only (IndexedDB)
const DB = 'gfj-char', ST = 'face';
const open = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = (mode, fn) => open().then((db) => new Promise((res, rej) => { const t = db.transaction(ST, mode), r = fn(t.objectStore(ST)); t.oncomplete = () => { db.close(); res(r && r.result); }; t.onerror = () => { db.close(); rej(t.error); }; }));
// one face per character slot; slot 1 keeps the v4.6 key so an existing face carries over
const fk = (slot) => (slot ? 'front' + slot : 'front');
export const loadFace = (slot = 0) => tx('readonly', (s) => s.get(fk(slot))).catch(() => null);
export const saveFace = (rec, slot = 0) => tx('readwrite', (s) => s.put(rec, fk(slot)));
export const deleteFace = (slot = 0) => tx('readwrite', (s) => s.delete(fk(slot))).catch(() => {});
