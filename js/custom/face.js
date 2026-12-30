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
    const fc = document.createElement('canvas'), kc = document.createElement('canvas'), free = () => { fc.width = fc.height = kc.width = kc.height = 1; }; // two shared work canvases: phones cap how much canvas memory a page may use
    const once = (im) => {
      let r = fl.detect(im); if (r.faceLandmarks[0]) return r.faceLandmarks[0].slice(0, N).map((p) => ({ x: p.x, y: p.y, z: p.z }));
      const w = im.width, h = im.height, c = fc; c.width = w; c.height = h; const x = c.getContext('2d'); x.translate(w, 0); x.scale(-1, 1); x.drawImage(im, 0, 0);
      r = fl.detect(c); const L = r.faceLandmarks[0]; if (!L) return null;
      const out = new Array(N); for (let i = 0; i < N; i++) { const p = L[i]; out[MIR[i]] = { x: 1 - p.x, y: p.y, z: p.z }; } return out;
    };
    // a face that's small in the picture (side photos, selfies held far away): try zoomed-in crops, then map the points back
    const CROPS = [[0.1, 0.1, 0.8, 0.8], [0.15, 0.05, 0.7, 0.6], [0.2, 0.15, 0.6, 0.6], [0, 0, 0.75, 0.75], [0.25, 0, 0.75, 0.75], [0.1, 0.2, 0.8, 0.7]];
    const find = (im) => { try { return seek(im); } finally { free(); } };
    const seek = (im) => {
      const L = once(im); if (L) return L;
      const W = im.width, H = im.height;
      for (const [cx, cy, cw, ch] of CROPS) {
        const k = kc; k.width = Math.round(cw * W); k.height = Math.round(ch * H);
        k.getContext('2d').drawImage(im, cx * W, cy * H, k.width, k.height, 0, 0, k.width, k.height);
        const Lc = once(k); if (!Lc) continue;
        return Lc.map((p) => ({ x: cx + p.x * cw, y: cy + p.y * ch, z: (p.z * k.width) / W }));
      }
      return null;
    };
    // A true side view (one eye showing) is only found when the front of the face fills the middle of the picture and is stretched a little wider.
    // Every reading is handed to `score` (lower is better, null = not this face) because the tracker also "sees" faces in hair and ears.
    // It takes a while on a phone, so it lets the screen breathe between tries; `alive` says whether anyone still wants the answer.
    find.side = async (im, score, alive = () => true) => {
      let best = null, bs = 1e9; const W = im.width, H = im.height, S = 512, tryIt = (L) => { const e = L && score(L); if (e != null && e < bs) { bs = e; best = L; } };
      tryIt(find(im)); if (bs < 0.045) return best; let tries = 0;
      const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
      search: for (const w of [0.6, 0.8, 0.45]) for (const cy of [0.55, 0.42]) for (const cx of [0.2, 0.35, 0.5, 0.65, 0.8]) for (const sx of [1.35, 1]) {
        const k = S / (w * W); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#888'; x.fillRect(0, 0, S, S); x.setTransform(k * sx, 0, 0, k, S / 2 - cx * W * k * sx, S / 2 - cy * H * k); x.drawImage(im, 0, 0);
        if (++tries % 2 === 0) { await new Promise((r) => setTimeout(r)); if (!alive()) break search; }
        const L = once(c); if (L) tryIt(L.map((p) => ({ x: cx + ((p.x - 0.5) * w) / sx, y: cy + ((p.y - 0.5) * S) / k / H, z: p.z * w })));
        if (bs < 0.045) break search;
      }
      free(); c.width = c.height = 1; return best;
    };
    find.mirror = MIR; return find;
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
// Indoor light turns a photo's skin pink, orange or green. Keep how light or dark it is, and move its hue most of the way to real skin's.
const SKIN_HUE = [[79, 0.58, 0.37], [125, 0.59, 0.37], [168, 0.64, 0.43], [201, 0.7, 0.52], [224, 0.77, 0.61], [243, 0.85, 0.74]];
function naturalSkin(c) {
  let i = 1; while (i < SKIN_HUE.length - 1 && c[0] > SKIN_HUE[i][0]) i++;
  const a = SKIN_HUE[i - 1], b = SKIN_HUE[i], t = Math.min(1, Math.max(0, (c[0] - a[0]) / (b[0] - a[0]))), l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const g = [1, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], w = g.map((v, k) => c[k] / c[0] + (v - c[k] / c[0]) * 0.4), k2 = l / (0.3 * w[0] + 0.59 * w[1] + 0.11 * w[2]);
  const up = Math.min(1.14, 250 / (Math.max(...w) * k2)); // photos taken indoors come out a little dark in the app's own light
  return w.map((v) => Math.min(255, v * k2 * up));
}
// one side photo, cropped to the head with room for the cheek and jaw behind the face, and its landmarks in that crop's pixels
async function sideRec(c, S3) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; S3.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const g = (y1 - y0) * 0.35; x0 = Math.max(0, Math.floor(x0 - g)); x1 = Math.min(c.width, Math.ceil(x1 + g)); y0 = Math.max(0, Math.floor(y0 - g * 0.5)); y1 = Math.min(c.height, Math.ceil(y1 + g * 0.6));
  const s = Math.min(1, 512 / Math.max(x1 - x0, y1 - y0)), k = document.createElement('canvas'); k.width = Math.round((x1 - x0) * s); k.height = Math.round((y1 - y0) * s);
  k.getContext('2d').drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, k.width, k.height);
  const lm = new Float32Array(N * 3); S3.forEach(([x, y, z], i) => { lm[3 * i] = (x - x0) * s; lm[3 * i + 1] = (y - y0) * s; lm[3 * i + 2] = z * s; });
  return { w: k.width, h: k.height, lm, blob: await new Promise((res) => k.toBlob(res, 'image/jpeg', 0.9)) };
}
// How badly a side reading matches the front photo's face (average miss, in face widths, over the half it shows); null when it can't be that face.
function misfit(T, S3, P3, xc, fwid) {
  const up = S3[152][1] - S3[10][1], len = Math.hypot(S3[152][0] - S3[10][0], up); if (!(up > 0.75 * len)) return null; // upside down or lying on its side
  let M = similarity(T, S3, P3); const c = new T.Vector3(0, 0, -1).transformDirection(M), sg = Math.sign(c.x) || 1; if (-c.z < -0.35) return null; // seen from behind
  const vis = P3.map((q) => sstep(-0.08, 0.12, (sg * (q[0] - xc)) / fwid) + 0.02); M = similarity(T, S3, P3, vis);
  const v = new T.Vector3(); let e = 0, w = 0; P3.forEach((q, i) => { v.set(...S3[i]).applyMatrix4(M); e += vis[i] * Math.hypot(v.x - q[0], v.y - q[1], 0.6 * (v.z - q[2])); w += vis[i]; });
  e /= w * fwid; return e < 0.055 ? e : null; // real side photos miss by 0.02 to 0.035, a wrong "face" in hair by 0.07 and up
}
export async function readPhotos(T, front, sides = [], alive = () => true) { // null when it was called off
  const detect = await tracker();
  const L = detect(front);
  if (!L) throw new Error('No face found. Try a clear, front-on photo in good light.');
  const PW = front.width, PH = front.height;
  let P3 = L.map((p) => [p.x * PW, p.y * PH, p.z * PW]);
  // side photos: line each one's 3D read up with the front's and average the depth (a side view sees the nose and chin best)
  let used = 0; const sideOk = [], sideRecs = [], xc = P3[1][0], fwid = Math.abs(P3[454][0] - P3[234][0]) || 1, dz = new Float64Array(N), dw = new Float64Array(N), MIR = detect.mirror;
  for (const [slot, sc] of sides.entries()) {
    if (!sc) { sideOk.push(null); continue; }
    const px = (Q) => Q.map((p) => [p.x * sc.width, p.y * sc.height, p.z * sc.width]);
    if (!sc.read || sc.read.front !== front) { const got = await detect.side(sc, (Q) => misfit(T, px(Q), P3, xc, fwid), alive); if (!alive()) return null; sc.read = { front, got }; } // each picture is searched once per front photo
    const Ls = sc.read.got; sideOk.push(!!Ls); if (!Ls) continue;
    const S3 = px(Ls);
    let M = similarity(T, S3, P3);
    const toCam = new T.Vector3(0, 0, -1).transformDirection(M), sg = Math.sign(toCam.x) || 1, turn = Math.atan2(Math.abs(toCam.x), Math.max(0.01, -toCam.z)); // which side of the face it shows, and how far the head is turned
    const vis = P3.map((q) => sstep(-0.08, 0.12, (sg * (q[0] - xc)) / fwid));
    M = similarity(T, S3, P3, vis.map((k) => k + 0.02)); // line it up by the half you can see
    used++; const v = new T.Vector3(), trust = sstep(0.25, 0.8, turn);
    P3.forEach((q, i) => { v.set(...S3[i]).applyMatrix4(M); const d = Math.max(-0.12, Math.min(0.12, (v.z - q[2]) / fwid)) * fwid, k = vis[i] * trust; dz[i] += k * d; dw[i] += k; dz[MIR[i]] += k * d; dw[MIR[i]] += k; }); // the same depth on both halves
    if (turn <= 0.3) sideOk[sideOk.length - 1] = 'front'; // looking at the camera: no side to show
    else { const r = await sideRec(sc, S3); r.sg = sg; r.turn = turn; r.slot = slot; const at = sideRecs.findIndex((q) => q.sg === sg); if (at < 0) sideRecs.push(r); else if (sideRecs[at].turn < turn) { sideOk[sideRecs[at].slot] = 'same'; sideRecs[at] = r; } else sideOk[slot] = 'same'; } // the better of the two is the one marked as used
  }
  P3 = P3.map((q, i) => [q[0], q[1], q[2] + (dw[i] > 0.05 ? (dz[i] / dw[i]) * 0.75 : 0)]);
  // colours, from the whole photo
  const px = front.getContext('2d', { willReadFrequently: true });
  const L2 = (i) => [L[i].x * PW, L[i].y * PH];
  const faceH = L2(152)[1] - L2(10)[1], faceW = Math.abs(L2(454)[0] - L2(234)[0]);
  const pix = (pts, r) => { const out = []; pts.forEach(([x, y]) => { const d = px.getImageData(Math.round(x - r), Math.round(y - r), r * 2, r * 2).data; for (let i = 0; i < d.length; i += 4) out.push([d[i], d[i + 1], d[i + 2]]); }); return out; };
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const band = (list, lo, hi) => { const s = list.slice().sort((a, b) => lum(a) - lum(b)), part = s.slice(Math.floor(s.length * lo), Math.ceil(s.length * hi)); return [0, 1, 2].map((k) => part.reduce((t, c) => t + c[k], 0) / Math.max(1, part.length)); };
  const NOSE = L2(4), RING = OVAL.map(L2).filter(([, y]) => y > L2(105)[1]).map(([x, y]) => [x + (NOSE[0] - x) * 0.14, y + (NOSE[1] - y) * 0.14]);
  const skinRGB = band(pix([...RING, ...[151, 108, 337, 69, 299].map(L2)], Math.max(1, Math.round(faceW * 0.02))), 0.55, 0.97);
  // hair: above the forehead and just outside the temples (thin or receding hair only shows there), leaving out anything skin-coloured
  const top = L2(10), up = [L2(10)[0] - L2(152)[0], L2(10)[1] - L2(152)[1]].map((v) => v / Math.hypot(L2(10)[0] - L2(152)[0], L2(10)[1] - L2(152)[1])), hairPts = [];
  for (let k = -2; k <= 2; k++) hairPts.push([top[0] + k * faceW * 0.12 + up[0] * faceH * 0.2, top[1] + up[1] * faceH * 0.2]);
  for (const i of [21, 251, 162, 389]) { const [x, y] = L2(i), o = Math.sign(x - top[0]) * faceW * 0.07; hairPts.push([x + o, y + up[1] * faceH * 0.03]); }
  const r0 = Math.max(1, Math.round(faceW * 0.03)), hs = pix(hairPts.filter(([x, y]) => y > r0 && x > r0 && x < PW - r0), r0);
  const chroma = (c) => { const t = c[0] + c[1] + c[2] + 1; return [c[0] / t, c[1] / t]; }, sc0 = chroma(skinRGB);
  const hh = hs.filter((c) => { const q = chroma(c); return Math.hypot(q[0] - sc0[0], q[1] - sc0[1]) > 0.035 || lum(c) < lum(skinRGB) * 0.45; });
  const hairRGB = hh.length > hs.length * 0.12 ? band(hh, 0.25, 0.75) : hs.length ? band(hs, 0.05, 0.5) : [40, 28, 20];
  const skinFix = naturalSkin(skinRGB);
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
  return { v: 1, w: cw, h: ch, lm, blob, skin: hex(skinFix), hair: hex(hairRGB), sides: used, sideRecs, sideOk, sideThumbs: sides.map((c) => (c ? thumbOf(c) : null)), sideBlobs };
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
  if (!geo.attributes.suv) geo.setAttribute('suv', new T.BufferAttribute(new Float32Array(n * 4), 4));
  else { geo.attributes.suv.array.fill(0); geo.attributes.suv.needsUpdate = true; }
  const mat = mesh.material;
  if (!mat.userData.faceU) { // wrap the body's shader once: mix the photo over the skin where fuv.z says
    const U = (mat.userData.faceU = { facePhoto: { value: null }, faceOn: { value: 0 }, faceSkin: { value: new T.Color(1, 1, 1) }, sideA: { value: null }, sideB: { value: null } }), orig = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    mat.onBeforeCompile = (sh, r) => {
      orig.call(mat, sh, r); Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fuv; attribute vec4 suv; varying vec3 vFuv; varying vec4 vSuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFuv = fuv; vSuv = suv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D facePhoto; uniform float faceOn; uniform vec3 faceSkin; uniform sampler2D sideA, sideB; varying vec3 vFuv; varying vec4 vSuv;')
        .replace('diffuseColor.rgb = paint(vec4(vColor), vRest);', 'diffuseColor.rgb = paint(vec4(vColor), vRest);\n  if (faceOn > 0.5 && vSuv.z > 0.001) { vec4 sp = vSuv.w > 0.5 ? texture2D(sideA, vSuv.xy) : texture2D(sideB, vSuv.xy); diffuseColor.rgb = mix(diffuseColor.rgb, sp.rgb * c_skin / faceSkin, clamp(vSuv.z, 0.0, 1.0) * sp.a); }\n  if (faceOn > 0.5 && vFuv.z > 0.001) { vec4 fp = texture2D(facePhoto, vFuv.xy); diffuseColor.rgb = mix(diffuseColor.rgb, fp.rgb * c_skin / faceSkin, clamp(vFuv.z, 0.0, 1.0) * fp.a); }');
    };
    mat.customProgramCacheKey = () => (key ? key.call(mat) : '') + '-face3';
    mat.needsUpdate = true;
  }
  mesh.userData.photoFace = !!rec;
  if (mat.userData.lookU) mat.userData.lookU.uBrow.value = rec ? 0 : 1; // the photo brings its own brows
  mat.userData.faceU.faceOn.value = rec ? 1 : 0; mat.userData.faceU.facePhoto.value = tex || null;
  if (!rec) { geo.computeBoundingSphere(); return; }
  mat.userData.faceU.faceSkin.value.set(rec.skin);
  const kind = marker(mesh), J = joints(T, mesh), base = ud.base, out = pos.array;
  const S = head.S, M = head.M, PW = rec.w, PHh = rec.h, lm = rec.lm;
  const Pp = []; for (let i = 0; i < N; i++) Pp.push([lm[3 * i], -lm[3 * i + 1], -lm[3 * i + 2]]);
  const Sim = similarity(T, Pp, M), Pa = Pp.map((p) => new T.Vector3(...p).applyMatrix4(Sim).toArray());
  const DZ = rec.sideRecs && rec.sideRecs.length ? 0.85 : 0.6, C = [], D = [];
  const near = (q) => { let b = -1, bd = 1e9; for (let i = 0; i < n; i++) { if (kind[i] !== 1 || base[3 * i + 2] < J.Head.z + 0.01) continue; const e = (base[3 * i] - q[0]) ** 2 + (base[3 * i + 1] - q[1]) ** 2 + 0.3 * (base[3 * i + 2] - q[2]) ** 2; if (e < bd) { bd = e; b = i; } } return [base[3 * b], base[3 * b + 1], base[3 * b + 2]]; };
  for (const i of OVAL) if (!S[i]) { const q = near(M[i]); C.push(q); D.push([Pa[i][0] - q[0], Pa[i][1] - q[1], 0]); } // jaw corners and cheeks that fell just off this head's edge: pull its edge out to them
  for (let i = 0; i < N; i++) if (S[i]) { C.push(S[i]); D.push([Pa[i][0] - M[i][0], Pa[i][1] - M[i][1], (Pa[i][2] - M[i][2]) * DZ]); }
  const sig = 0.018, lam = 0.02, m = C.length, K = new Float64Array(m * m), ker = (d2) => Math.exp(-d2 / (2 * sig * sig));
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const d2 = (C[i][0] - C[j][0]) ** 2 + (C[i][1] - C[j][1]) ** 2 + (C[i][2] - C[j][2]) ** 2; K[i * m + j] = ker(d2) + (i === j ? lam : 0); }
  const Wt = cholSolve(K, [0, 1, 2].map((k) => D.map((d) => d[k])));
  const warpAt = (x, y, z) => { const o = [0, 0, 0]; for (let i = 0; i < m; i++) { const d2 = (x - C[i][0]) ** 2 + (y - C[i][1]) ** 2 + (z - C[i][2]) ** 2; if (d2 > 25 * sig * sig) continue; const k = ker(d2); o[0] += Wt[0][i] * k; o[1] += Wt[1][i] * k; o[2] += Wt[2][i] * k; } return o; };
  const earZ = J.Head.z, chinY = S[152][1], browY = Math.max(...BROWS.map((i) => S[i][1]));
  const allow = (x, y, z) => sstep(earZ - 0.012, earZ + 0.03, z) * sstep(chinY - 0.05, chinY - 0.005, y) * (1 - sstep(browY + 0.02, browY + 0.07, y)) * (1 - sstep(0.074, 0.1, Math.abs(x)));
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
  // the rims of the lids and lips point every which way: always photo there, or they show as pale outlines
  const box = (ids, gx, gy) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; ids.forEach((i) => { x0 = Math.min(x0, Pa[i][0]); x1 = Math.max(x1, Pa[i][0]); y0 = Math.min(y0, Pa[i][1]); y1 = Math.max(y1, Pa[i][1]); });
    return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + gx, (y1 - y0) / 2 + gy]; };
  const full = [box([33, 133, 159, 145], 0.006, 0.006), box([263, 362, 386, 374], 0.006, 0.006), box([61, 291, 0, 17], 0.006, 0.006)];
  const sideMaps = fitSides(T, rec, tex, S, warpAt, mat.userData.faceU), SF = geo.attributes.suv.array, earX = earZ + 0.012;
  const F = geo.attributes.fuv.array, v = new T.Vector3(), nv = new T.Vector3();
  for (let i = 0; i < n; i++) {
    if (!isHead(i)) continue;
    v.fromBufferAttribute(pos, i); nv.fromBufferAttribute(nrm, i);
    if (sideMaps && kind[i] === 1) { // cheek, temple and jaw from the side photo on that side (one photo does both, flipped), stopping short of the ear
      const L = v.x > 0, q = sideMaps[L ? 0 : 1], x = q.flip ? -v.x : v.x, nx = q.flip ? -nv.x : nv.x;
      SF[4 * i] = (q.m[0][0] * x + q.m[0][1] * v.y + q.m[0][2] * v.z + q.m[0][3]) / q.w; SF[4 * i + 1] = (q.m[1][0] * x + q.m[1][1] * v.y + q.m[1][2] * v.z + q.m[1][3]) / q.h; SF[4 * i + 3] = q.tex;
      SF[4 * i + 2] = sstep(0.15, 0.5, nx * q.dir[0] + nv.y * q.dir[1] + nv.z * q.dir[2]) * sstep(earX, earX + 0.016, v.z) * sstep(chinY - 0.022, chinY - 0.002, v.y) * (1 - sstep(browY + 0.012, browY + 0.04, v.y)) * sstep(0.012, 0.03, Math.abs(v.x));
    }
    if (v.z < earZ) continue;
    const p = v.clone().applyMatrix4(Inv), inFull = full.some(([cx, cy, rx, ry]) => ((v.x - cx) / rx) ** 2 + ((v.y - cy) / ry) ** 2 < 1);
    const w = kind[i] >= 2 ? 0.45 : inFull ? 1 : sstep(0.003, 0.02, sd(v.x, v.y)) * (sideMaps ? sstep(0.35, 0.72, nv.dot(photoDir)) : sstep(0.1, 0.45, nv.dot(photoDir)));
    F[3 * i] = p.x / PW; F[3 * i + 1] = -p.y / PHh; F[3 * i + 2] = w;
  }
  geo.attributes.fuv.needsUpdate = geo.attributes.suv.needsUpdate = true;
}

// How each side photo lands on the bent head: the best straight-line map from the head's own landmarks to the photo's, using the half it shows.
function fitSides(T, rec, tex, S, warpAt, U) {
  const R = rec.sideRecs || [], TX = (tex && tex.userData.sides) || [];
  U.sideA.value = TX[0] || null; U.sideB.value = TX[1] || TX[0] || null;
  if (!R.length || TX.length !== R.length) return null;
  const Q = S.map((p) => { if (!p) return null; const d = warpAt(...p); return [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; });
  const maps = R.map((r, k) => {
    const A = new Float64Array(16), bx = new Float64Array(4), by = new Float64Array(4), cz = 0.1;
    Q.forEach((q, i) => { if (!q) return; const w = sstep(-0.008, 0.02, r.sg * q[0]); if (w <= 0) return; const f = [q[0], q[1], q[2], cz];
      for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) A[a * 4 + b] += w * f[a] * f[b]; bx[a] += w * f[a] * r.lm[3 * i]; by[a] += w * f[a] * r.lm[3 * i + 1]; } });
    for (let a = 0; a < 4; a++) A[a * 5] += 1e-6;
    const [mx, my] = cholSolve(A, [bx, by]).map((m) => [m[0], m[1], m[2], m[3] * cz]);
    const d = new T.Vector3(...mx.slice(0, 3)).cross(new T.Vector3(...my.slice(0, 3))).normalize(); if (d.x * r.sg < 0) d.negate();
    return { m: [mx, my], w: r.w, h: r.h, dir: d.toArray(), sg: r.sg, tex: k === 0 ? 1 : 0 };
  });
  return [1, -1].map((g) => { const own = maps.find((q) => q.sg === g); return own ? { ...own, flip: false } : { ...maps[0], flip: true }; });
}

// The face picture as a texture, with the side photos (if any) prepared the same way and carried along on it. The photo's own light and shadow are evened out first (the app lights the figure itself, so they
// would count twice), which also makes its edges meet the body's skin. Alpha fades out hair or a hat hanging over the forehead.
export async function photoTexture(T, rec) {
  const t = await flatPhoto(T, rec, 0), R = rec.sideRecs || [];
  if (R.length) { const fw = Math.abs(rec.lm[3 * 454] - rec.lm[3 * 234]) / Math.hypot(rec.lm[3 * 152] - rec.lm[30], rec.lm[3 * 152 + 1] - rec.lm[31]);
    t.userData.sides = await Promise.all(R.map((r) => flatPhoto(T, { ...r, skin: rec.skin }, fw * Math.hypot(r.lm[3 * 152] - r.lm[30], r.lm[3 * 152 + 1] - r.lm[31]))));
    t.addEventListener('dispose', () => t.userData.sides.forEach((q) => q.dispose())); }
  return t;
}
async function flatPhoto(T, rec, sideW) { // sideW: a side photo's face width (its own outline is squashed)
  const bmp = await createImageBitmap(rec.blob), W = bmp.width, H = bmp.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0); bmp.close && bmp.close();
  const im = x.getImageData(0, 0, W, H), d = im.data, lin = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; lin[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }
  const L = (i) => [rec.lm[3 * i], rec.lm[3 * i + 1]], fw = sideW || Math.abs(L(454)[0] - L(234)[0]);
  // face outline, minus eyes, brows, mouth and nostrils: the plain skin whose brightness we follow
  const mk = document.createElement('canvas'); mk.width = W; mk.height = H; const m = mk.getContext('2d', { willReadFrequently: true });
  m.fillStyle = '#fff'; m.beginPath(); OVAL.forEach((i, k) => m[k ? 'lineTo' : 'moveTo'](...L(i))); m.fill(); if (sideW) { m.closePath(); m.strokeStyle = '#fff'; m.lineWidth = fw * 0.3; m.lineJoin = 'round'; m.stroke(); } m.fillStyle = '#000';
  const hole = (ids, gx, gy) => { const X = ids.map((i) => L(i)[0]), Y = ids.map((i) => L(i)[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); m.beginPath(); m.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + gx * fw, (y1 - y0) / 2 + gy * fw, 0, 0, 7); m.fill(); };
  hole([33, 133, 159, 145], 0.02, 0.03); hole([263, 362, 386, 374], 0.02, 0.03); hole([61, 291, 0, 17], 0.01, 0.01); hole(BROWS.slice(0, 5), 0.01, 0.01); hole(BROWS.slice(5), 0.01, 0.01); hole([98, 327, 2], 0.01, 0.02);
  const mask = m.getImageData(0, 0, W, H).data;
  // typical skin in this photo
  const ls = []; for (let i = 0; i < d.length; i += 4 * 7) if (mask[i] > 128) ls.push(i); ls.sort((a, b) => d[a] + d[a + 1] + d[a + 2] - d[b] - d[b + 1] - d[b + 2]);
  const mid = ls.slice(ls.length * 0.35 | 0, (ls.length * 0.75 | 0) + 1), avg = [0, 1, 2].map((k) => mid.reduce((t, i) => t + lin[d[i + k]], 0) / (mid.length || 1)), as = avg[0] + avg[1] + avg[2] || 1;
  const like = (i) => { const r = lin[d[i]], g = lin[d[i + 1]], b = lin[d[i + 2]], t = r + g + b + 1e-4, dc = Math.hypot(r / t - avg[0] / as, g / t - avg[1] / as, b / t - avg[2] / as); return (1 - sstep(0.09, 0.2, dc)) * sstep(0.12, 0.3, t / as); };
  // low-resolution, blurred skin brightness (box blur three times is close to a round one)
  const G = 48, gw = G, gh = Math.max(8, Math.round((G * H) / W)), A = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(gw * gh));
  for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) { const i = 4 * (y * W + xx), g = Math.min(gh - 1, (y * gh / H) | 0) * gw + ((xx * gw / W) | 0), lk = like(i);
    A[4][g] += lk; A[5][g]++; if (mask[i] > 128) { const w = lk + 1e-4; for (let k = 0; k < 3; k++) A[k][g] += w * lin[d[i + k]]; A[3][g] += w; } }
  const blur = (a, r) => { for (let pass = 0; pass < 3; pass++) { for (const [n1, n2, s1, s2] of [[gh, gw, gw, 1], [gw, gh, 1, gw]]) { const t = new Float32Array(n2); for (let u = 0; u < n1; u++) { for (let q = 0; q < n2; q++) { let s = 0, n = 0; for (let e = -r; e <= r; e++) if (q + e >= 0 && q + e < n2) { s += a[u * s1 + (q + e) * s2]; n++; } t[q] = s / n; } for (let q = 0; q < n2; q++) a[u * s1 + q * s2] = t[q]; } } } };
  for (let k = 0; k < 4; k++) blur(A[k], Math.max(1, Math.round((fw / W) * gw * 0.05))); blur(A[4], 1); blur(A[5], 1);
  const samp = (a, u, v) => { u = Math.min(gw - 1.001, Math.max(0, u - 0.5)); v = Math.min(gh - 1.001, Math.max(0, v - 0.5)); const i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * gw + i; return (a[o] * (1 - f) + a[o + 1] * f) * (1 - g) + (a[o + gw] * (1 - f) + a[o + gw + 1] * f) * g; };
  const sk = new T.Color(rec.skin), target = [sk.r, sk.g, sk.b], browY = Math.min(...BROWS.map((i) => L(i)[1])), out = new Uint8Array(W * H * 4), K = 0.8, enc = (v) => { v = Math.min(1, v); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); };
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = 4 * (y * W + xx), u = (xx * gw) / W, v = (y * gh) / H, ws = samp(A[3], u, v) + 1e-6;
    for (let k = 0; k < 3; k++) { const lo = samp(A[k], u, v) / ws, g = (target[k] / avg[k]) * Math.min(2.4, Math.max(0.5, (avg[k] / Math.max(lo, 1e-3)) ** K)); out[i + k] = enc(lin[d[i + k]] * g); }
    const up = sstep(0, fw * 0.08, browY - y), lk = samp(A[4], u, v) / (samp(A[5], u, v) + 1e-6); out[i + 3] = 255 * (sideW ? sstep(0.6, 0.92, lk) * sstep(0.02, 0.1, samp(A[3], u, v)) : 1 - up * (1 - sstep(0.3, 0.7, lk))); }
  const t = new T.DataTexture(out, W, H, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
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
// v4.8: an uploaded 3D figure (.glb) per character slot, kept as it came
export const loadModel = (slot = 0) => tx('readonly', (s) => s.get('model' + slot)).catch(() => null);
export const saveModel = (blob, slot = 0) => tx('readwrite', (s) => s.put(blob, 'model' + slot));
export const deleteModel = (slot = 0) => tx('readwrite', (s) => s.delete('model' + slot)).catch(() => {});
export const deleteFace = (slot = 0) => tx('readwrite', (s) => s.delete(fk(slot))).catch(() => {});
