// 3D mannequin for exercise demos (three.js, loaded only when needed).
// Smooth lit body parts posed by the same key poses as figure.js. Muscles the exercise trains
// glow red on the body itself (painted into the mesh colours), helpers glow orange.
(function () {
  const F = window.Figure;
  // Any exercise gets a figure: its own poses, or a stand-in from its muscle group (for lifts imported from other apps)
  const FAMILY = { Chest: 'pushup', Back: 'bb_row', Shoulders: 'standing_db_press', Biceps: 'db_curl', Triceps: 'db_oh_ext', Quads: 'bw_squat', Hamstrings: 'db_rdl', Glutes: 'glute_bridge', Calves: 'db_calf_raise', Core: 'crunch', Other: 'bw_squat' };
  function exOf(id) { return (window.EXERCISES || []).find((e) => e.id === id) || (window.Engine && Engine.S && Engine.exInfo(id)) || null; }
  function getDef(id) {
    if (F && F.defs[id]) return F.defs[id];
    const ex = exOf(id);
    if (!ex || !F) return null;
    const base = F.defs[FAMILY[ex.group] || 'bw_squat'];
    if (!base) return null;
    const tgt = { Chest: { chest: 1 }, Back: { lats: 1 }, Shoulders: { shoulders: 1 }, Biceps: { biceps: 1 }, Triceps: { triceps: 1 }, Quads: { quadriceps: 1 }, Hamstrings: { hamstrings: 1 }, Glutes: { glutes: 1 }, Calves: { calves: 1 }, Core: { abdominals: 1 } }[ex.group] || { quadriceps: 1 };
    return (F.defs[id] = Object.assign({}, base, { target: tgt }));
  }
  const has = (id) => !!getDef(id);
  let T = null, loading = null, failed = false;
  const thumbs = {};
  try { localStorage.removeItem('gfj.figthumbs.v8'); localStorage.removeItem('gfj.figthumbs.v9'); Object.assign(thumbs, JSON.parse(localStorage.getItem('gfj.figthumbs.v10') || '{}')); } catch (e) {} // v10: v4.5 changed many poses and the 3D skin, so old saved pictures are redrawn
  // v4.7.2: exercises whose motion changed get their saved list pictures redrawn once; v4.7.4: and all of the make-your-own character's (new face, hair and dials)
  try { if (localStorage.getItem('gfj.thumbfix') !== '4.8.1') { const redo = ['bicycle_crunch', 'cable_fly', 'fb_burpee', 'fb_uprightrow', 'clamshell', 'fb_australianchinup', 'fb_trxrow', 'btb_cable_lateral', 'fb_deadlift', 'fb_sumodeadlift', 'trap_dl', 'incline_curl', 'woodchop', 'db_woodchop']; Object.keys(thumbs).forEach((k) => { if (redo.includes(k.split('|').pop()) || k.includes('custom')) delete thumbs[k]; }); localStorage.setItem('gfj.figthumbs.v10', JSON.stringify(thumbs)); localStorage.setItem('gfj.thumbfix', '4.8.1'); } } catch (e) {}

  // The real 3D Jake (models/jake_v3.glb, rigged), loaded only when that figure style is on. J3 = false if it failed.
  let J3 = null, j3loading = null;
  function loadJake3D() {
    if (J3 !== null) return Promise.resolve(J3);
    if (!j3loading) {
      j3loading = Promise.all([import('./vendor/GLTFLoader.js'), import('./vendor/SkeletonUtils.js')])
        .then(([G, SU]) => new Promise((res, rej) => new G.GLTFLoader().load('models/jake_v3.glb?v=1', (g) => res(g), undefined, rej)).then((g) => (J3 = prepJ3(g, SU))))
        .catch(() => { failAt = performance.now(); return (J3 = false); });
    }
    return j3loading;
  }
  // v4.6: "Make your own" character (js/custom/), loaded only when that figure style is on. CB = false if it failed.
  let CB = null, cbloading = null;
  function loadCustom() {
    if (CB !== null) return Promise.resolve(CB);
    if (!cbloading) {
      const mine = (cbloading = Promise.all([import('./vendor/GLTFLoader.js'), import('./vendor/SkeletonUtils.js'), import('./custom/char.js')])
        .then(([G, SU, C]) => C.loadChar(T, G.GLTFLoader).then((c) => { if (cbloading === mine) CB = prepJ3({ scene: c.scene }, SU, c); return CB; }))
        .catch((e) => { console.warn('custom figure', e); if (cbloading === mine) { CB = false; failAt = performance.now(); } }));
    }
    return cbloading;
  }
  // v4.8.1: a model that couldn't load (bad signal) is tried again later. Until then a stand-in is drawn, and its pictures are never saved as yours.
  let failAt = 0; const standIn = new Set();
  const usingStandIn = (st) => (st === 'custom' && CB === false) || (st === 'jake3d' && J3 === false);
  function retryModels() {
    if (!failAt) return;
    failAt = 0;
    if (J3 === false) { J3 = null; j3loading = null; }
    if (CB === false) { CB = null; cbloading = null; }
    Object.keys(scenes).forEach((k) => { if (/^(custom|jake3d)\|/.test(k)) dispose(k); });
    standIn.forEach((k) => delete thumbs[k]); standIn.clear();
    if (hero && !(hero.el && hero.el.isConnected)) { hero.id = null; hero.el = null; }
  }
  window.addEventListener('online', retryModels);
  const saveThumbs = () => { try { localStorage.setItem('gfj.figthumbs.v10', JSON.stringify(Object.fromEntries(Object.entries(thumbs).filter(([k]) => !standIn.has(k))))); } catch (e) {} };
  const modelOf = (st) => (st === 'jake3d' ? J3 : st === 'custom' ? CB : null);
  const keepSet = () => { const k = new Set(); [J3, CB].forEach((m) => m && m.keep && m.keep.forEach((x) => k.add(x))); return k; };
  const charN = () => { try { return (JSON.parse(localStorage.getItem('gfj.char') || '{}') || {}).n || 0; } catch (e) { return 0; } };
  const styleKey = (st) => (st === 'custom' ? 'custom#' + charN() : st); // picture caches: a changed character draws new pictures
  function load(style) {
    if (failAt && performance.now() - failAt > 15000) retryModels();
    const want3d = () => { const st = style || figStyle(); return st === 'jake3d' && J3 === null ? loadJake3D().then(() => T) : st === 'custom' && CB === null ? loadCustom().then(() => T) : T; };
    if (T) return Promise.resolve(want3d());
    if (!loading) loading = import('./vendor/three.module.min.js').then((m) => (T = m)).catch((e) => { failed = true; throw e; });
    return loading.then(want3d);
  }

  // ---------- body part shapes: radius along the bone, t = 0 at the near joint ----------
  const SHAPES = {
    torso: { len: 50, keys: [[0, 13], [0.2, 12.4], [0.45, 14.4], [0.72, 16.6], [0.9, 16.4], [1, 11.5]], capA: true, capB: true, front: 1 },
    ua: { len: 28, keys: [[0, 7.8], [0.3, 7.2], [0.55, 7.2], [0.85, 5.2], [1, 4.6]], front: -1, capA: true, capB: true },
    fa: { len: 25, keys: [[0, 4.8], [0.2, 5.8], [0.6, 4.2], [1, 3.2]], front: -1, capA: true, capB: true },
    th: { len: 40, keys: [[0, 9.8], [0.2, 9.6], [0.5, 8.4], [0.85, 6.2], [1, 5.4]], front: -1, capA: true, capB: true },
    sh: { len: 38, keys: [[0, 5.3], [0.22, 6.4], [0.5, 4.8], [0.85, 3.4], [1, 3.1]], front: -1, capA: true, capB: true },
    neck: { len: 8, keys: [[0, 5.6], [1, 5]], front: 1 },
  };
  // Muscle patches: [name, t0, t1, angle from front (deg) min, max]
  const PATCHES = {
    torso: [['chest', 0.6, 0.97, 0, 62], ['abs', 0.1, 0.6, 0, 34], ['obliques', 0.08, 0.62, 44, 104], ['lats', 0.4, 0.9, 100, 165], ['lowerback', 0, 0.42, 140, 181], ['traps', 0.84, 1.05, 115, 181]],
    ua: [['biceps', 0.2, 0.88, 0, 62], ['triceps', 0.1, 0.88, 108, 181]],
    fa: [['forearms', 0, 0.65, 0, 181]],
    th: [['quads', 0.08, 0.92, 0, 78], ['hams', 0.15, 0.88, 106, 181]],
    sh: [['calves', 0.04, 0.58, 100, 181]],
    neck: [],
  };
  const BASE = 0x8f969f, RED = 0xff2a1f, ORANGE = 0xff8a2a;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const band = (x, a, b, fe) => sstep(a - fe, a + fe, x) * (1 - sstep(b - fe, b + fe, x));

  // glow colours (emissive) for target (red) and helper (orange) muscles
  const GLOW_R = [1.0, 0.16, 0.08], GLOW_O = [1.0, 0.42, 0.08];
  function partGeom(kind, tg, widthFn, colorFn, tintK) {
    const S = SHAPES[kind], N = 22, pts = [];
    const r = (t) => {
      const k = S.keys;
      for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const u = (t - k[i][0]) / (k[i + 1][0] - k[i][0]); return k[i][1] + (k[i + 1][1] - k[i][1]) * (1 - Math.cos(u * Math.PI)) / 2; }
      return k[k.length - 1][1];
    };
    const r0 = r(0), r1 = r(1);
    if (S.capA) for (const a of [-90, -72, -54, -36, -18]) pts.push(new T.Vector2(Math.max(0.01, r0 * Math.cos((a * Math.PI) / 180)), r0 * 0.55 * Math.sin((a * Math.PI) / 180)));
    for (let i = 0; i <= N; i++) pts.push(new T.Vector2(r(i / N), (i / N) * S.len));
    if (S.capB) for (const a of [18, 36, 54, 72, 90]) pts.push(new T.Vector2(Math.max(0.01, r1 * Math.cos((a * Math.PI) / 180)), S.len + r1 * 0.55 * Math.sin((a * Math.PI) / 180)));
    const g = new T.LatheGeometry(pts, 40);
    const pos = g.attributes.position, nor = g.attributes.normal;
    const col = new Float32Array(pos.count * 3), glo = new Float32Array(pos.count * 3);
    const cBase = new T.Color(BASE), cR = new T.Color(RED), cO = new T.Color(ORANGE), c = new T.Color();
    const tk = tintK == null ? 0.95 : tintK;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const t = y / S.len;
      if (widthFn) {
        const [sx, sz] = widthFn(t, x * S.front > 0);
        x *= sx; z *= sz;
        let nx = nor.getX(i) / sx, ny = nor.getY(i), nz = nor.getZ(i) / sz;
        const l = Math.hypot(nx, ny, nz) || 1;
        nor.setXYZ(i, nx / l, ny / l, nz / l);
        pos.setXYZ(i, x, y, z);
      }
      const ang = Math.abs((Math.atan2(z, x * S.front) * 180) / Math.PI);
      let wR = 0, wO = 0;
      for (const [name, t0, t1, a0, a1] of PATCHES[kind]) {
        const lvl = tg[name];
        if (!lvl) continue;
        const w = band(t, t0, t1, 0.07) * band(ang, a0, a1, 16);
        if (lvl === 1) wR = Math.max(wR, w); else wO = Math.max(wO, w);
      }
      if (colorFn) cBase.setHex(colorFn(t, ang));
      c.copy(cBase).lerp(cO, wO * 0.9 * tk).lerp(cR, wR * tk);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      for (let k = 0; k < 3; k++) glo[i * 3 + k] = Math.max(wR * GLOW_R[k], wO * 0.75 * GLOW_O[k]);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('glowc', new T.BufferAttribute(glo, 3));
    return g;
  }
  // Sphere-like parts (joints, delts, pelvis, head, hands, feet), optionally tinted
  function blobGeom(rx, ry, rz, tint, region, colorFn, tintK) {
    const g = new T.SphereGeometry(1, 36, 26);
    g.scale(rx, ry, rz);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), glo = new Float32Array(pos.count * 3);
    const cBase = new T.Color(BASE), c = new T.Color();
    const tk = tintK == null ? 1 : tintK;
    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i) / rx, ny = pos.getY(i) / ry, nz = pos.getZ(i) / rz;
      if (colorFn) cBase.setHex(colorFn(nx, ny, nz));
      c.copy(cBase);
      let w = 0;
      if (tint) { w = region ? region(nx, ny, nz) : 1; c.lerp(new T.Color(tint), w * tk); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      const gc = tint === RED ? GLOW_R : tint === ORANGE ? GLOW_O : null;
      if (gc) for (let k = 0; k < 3; k++) glo[i * 3 + k] = w * gc[k] * (tint === RED ? 1 : 0.75);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('glowc', new T.BufferAttribute(glo, 3));
    return g;
  }

  // ---------- which muscles light up ----------
  const MUSCLE_MAP = { chest: 'chest', shoulders: 'delts', triceps: 'triceps', biceps: 'biceps', forearms: 'forearms', lats: 'lats', 'middle back': 'lats', 'lower back': 'lowerback',
    traps: 'traps', abdominals: 'abs', obliques: 'obliques', quadriceps: 'quads', hamstrings: 'hams', glutes: 'glutes', calves: 'calves', adductors: 'quads', abductors: 'glutes', neck: 'traps' };
  const GROUP_MAP = { Chest: ['chest'], Back: ['lats'], Shoulders: ['delts'], Biceps: ['biceps'], Triceps: ['triceps'], Quads: ['quads'], Hamstrings: ['hams'], Glutes: ['glutes'], Calves: ['calves'], Core: ['abs', 'obliques'] };
  function targetsFor(id, def) {
    const tg = {};
    if (def.target) { Object.keys(def.target).forEach((k) => (tg[MUSCLE_MAP[k] || k] = def.target[k])); return tg; }
    const inf = (window.EXINFO && EXINFO[id]) || null;
    if (inf && inf.m && inf.m.length) {
      (inf.s || []).forEach((m) => { if (MUSCLE_MAP[m]) tg[MUSCLE_MAP[m]] = 2; });
      inf.m.forEach((m) => { if (MUSCLE_MAP[m]) tg[MUSCLE_MAP[m]] = 1; });
    }
    const ex = exOf(id);
    if (ex && GROUP_MAP[ex.group]) GROUP_MAP[ex.group].forEach((m) => (tg[m] = 1));
    return tg;
  }

  // ---------- solving a pose: joint angles -> joint positions (svg-style coords: x forward, y down, z to the side) ----------
  const L = { torso: 50, neck: 6, head: 8.5, ua: 28, fa: 25, th: 40, sh: 38 };
  const SHO_Z = 21, HIP_Z = 8.5, FLOOR = 186;
  const R = (d) => (d * Math.PI) / 180;
  const v3 = (x, y, z) => ({ x, y, z: z || 0 });
  const add = (a, b, k) => v3(a.x + b.x * (k == null ? 1 : k), a.y + b.y * (k == null ? 1 : k), a.z + b.z * (k == null ? 1 : k));
  const sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z);
  const len3 = (a) => Math.hypot(a.x, a.y, a.z);
  const nrm = (a) => { const l = len3(a) || 1; return v3(a.x / l, a.y / l, a.z / l); };
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  function rotAxis(v, k, deg) { // Rodrigues
    if (!deg) return v;
    const c = Math.cos(R(deg)), s = Math.sin(R(deg));
    return add(add(v3(v.x * c, v.y * c, v.z * c), cross(k, v), s), k, dot(k, v) * (1 - c));
  }
  const FLAT_DROP = 1.7; // a flat hand's wrist sits this far below the hand joint (palm on the surface)
  const PAD = { ankle0: 5.5, ankle1: 5.5, knee0: 5.5, knee1: 5.5, hand0: 3.5, hand1: 3.5, mid: 3.5, elb0: 4.5, elb1: 4.5, hip: 12, sho: 13, head: 8.5, hipj0: 9, hipj1: 9 };
  const arr = (v, d) => (v == null ? [d, d] : Array.isArray(v) ? v : [v, v]);
  // v4.4: two-bone arm reach. Keeps the upper arm and forearm lengths and bends the elbow on the same side it already bends.
  function reach(sho, hand, elbWas) {
    let d = sub(hand, sho), dl = len3(d);
    const a = L.ua, b = L.fa, mx = a + b - 0.01;
    if (dl > mx) { hand = add(sho, nrm(d), mx); d = sub(hand, sho); dl = mx; }
    const u = nrm(d);
    const x = (a * a - b * b + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, a * a - x * x));
    let pole = sub(elbWas, add(sho, u, dot(sub(elbWas, sho), u)));
    if (len3(pole) < 1e-3) pole = v3(-u.y, u.x, 0);
    return { elb: add(add(sho, u, x), nrm(pole), h), hand };
  }
  // v4.4: hands and whatever they hold stay outside the body. The chest, belly and thighs are solid:
  // a bar, handle or hand that would pass through them is pushed out in front, and the arm re-reaches for it.
  // With the hands as the anchor (pull-up bar, inverted row) that same push moves the body back instead.
  const BODY = { chest: 12.5, back: 10.5, waist: 10.5, thigh: 9.5, clr: 4 };
  function clearBody(def, J, F, T, TF, lat) {
    const held = [0, 1].map((i) => !!(def.pullbar || def.straps || def.cable || def.band || (def.hold && !((def.hold === 'db1' || def.hold === 'kb1') && i === 1))));
    if ((!held[0] && !held[1]) || def.hold === 'backbar') return; // a bar resting across the upper back is meant to touch
    const both = held[0] && held[1] && !(def.hold === 'handle' && def.handsZ == null) && (def.pullbar || def.handsZ != null || ['bar', 'cbar', 'backbar', 'ezbar', 'rope', 'handle', 'ball', 'goblet', 'kbmid', 'landmine', 'wheel'].includes(def.hold));
    // how far a point must move forward (along the chest-facing direction) to clear the torso
    const torsoPush = (q, extra) => {
      const r = sub(q, J.hip), u = dot(r, T) / L.torso, f = dot(r, TF), sd = Math.abs(dot(r, lat));
      if (def.clearSide) { // v4.8.1: this move always keeps the bar on one side (1 front, -1 behind) and eases in and out at the body's edges, so nothing snaps across mid-rep
        const half = 11 + 7 * sstep(0.25, 0.85, u), k = sstep(-0.35, -0.15, u) * (1 - sstep(1.12, 1.32, u)) * (1 - sstep(half + extra, half + extra + 9, sd));
        return k * (def.clearSide > 0 ? Math.max(0, (u > 0.5 ? BODY.chest : BODY.waist) + extra - f) : -Math.max(0, BODY.back + extra + f));
      }
      if (u < -0.15 || u > 1.12) return 0;
      const half = 11 + 7 * sstep(0.25, 0.85, u); // hips narrower than the ribs
      if (sd > half + extra) return 0;
      const front = (u > 0.5 ? BODY.chest : BODY.waist) + extra;
      const back = BODY.back + extra;
      if (f >= front || f <= -back) return 0;
      return f >= -1 ? front - f : -(back + f); // in front of the middle: out the front; behind it: out the back (negative = move back)
    };
    const thighPush = (q, extra) => {
      let need = 0;
      for (const i of [0, 1]) {
        const a = J['hipj' + i], b = J['knee' + i], ab = sub(b, a), t0 = Math.max(0, Math.min(1, dot(sub(q, a), ab) / dot(ab, ab)));
        const c = add(a, ab, t0), off = sub(q, c), R = BODY.thigh + extra;
        if (len3(off) >= R) continue;
        // move along TF until outside this thigh's round section
        const along = dot(off, TF), perp2 = dot(off, off) - along * along;
        if (perp2 >= R * R) continue;
        need = Math.max(need, Math.sqrt(R * R - perp2) - along);
      }
      return need;
    };
    const push = (q, extra) => { const t = torsoPush(q, extra); return t < 0 ? t : Math.max(t, thighPush(q, extra)); };
    const moved = [0, 0];
    const big = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a);
    if (both) { const m = push(J.mid, BODY.clr); moved[0] = moved[1] = m; }
    for (const i of [0, 1]) if (held[i]) moved[i] = big(moved[i], push(add(J['hand' + i], TF, moved[i]), BODY.clr) + moved[i]);
    if (both) moved[0] = moved[1] = big(moved[0], moved[1]); // a shared bar moves as one piece
    if (!moved[0] && !moved[1]) return;
    for (const i of [0, 1]) {
      if (!moved[i]) continue;
      const r = reach(J['sho' + i], add(J['hand' + i], TF, moved[i]), J['elb' + i]);
      J['elb' + i] = r.elb; J['hand' + i] = r.hand;
    }
    J.mid = v3((J.hand0.x + J.hand1.x) / 2, (J.hand0.y + J.hand1.y) / 2, (J.hand0.z + J.hand1.z) / 2);
  }
  // v4.8.1: which way the biceps faces. The simple rule (front, below) turns over when the arm passes straight out to the side, which spun the
  // upper arm 180 degrees in one frame (cable fly). Moves where that happens use this instead: the shoulder swings the arm there without twisting it,
  // and a bent elbow says for certain, since the forearm folds toward the biceps.
  function armFront(sho, elb, hand, T, TF) {
    const u = nrm(sub(elb, sho)), dn = v3(-T.x, -T.y, -T.z), c = dot(dn, u);
    const h = add(dn, u), hh = dot(h, h);
    const sw = hh < 1e-4 ? TF : sub(TF, add(v3(0, 0, 0), h, (2 * dot(TF, h)) / hh)); // TF carried along the shortest swing from hanging to u (two reflections)
    const ref = c > -1 ? sub(sw, add(v3(0, 0, 0), u, dot(sw, u))) : TF;
    const f = nrm(sub(hand, elb)), flex = sub(f, add(v3(0, 0, 0), u, dot(f, u))), k = sstep(0.08, 0.32, len3(flex));
    const v = add(add(v3(0, 0, 0), nrm(ref), 1 - k), len3(flex) > 1e-3 ? nrm(flex) : ref, k);
    return len3(v) > 0.05 ? nrm(v) : nrm(ref);
  }
  // Flies: the elbows point back and a little down for the whole sweep, so the biceps faces forward when wide and inward when the hands meet.
  function flyFront(u, i) { const h = nrm(cross(v3(0, 1, 0), u)), up = sub(v3(0, -1, 0), add(v3(0, 0, 0), u, -u.y)); return nrm(add(add(v3(0, 0, 0), h, i === 0 ? 1 : -1), up, 0.6)); }
  // Does the simple rule turn an arm over somewhere in this move? Checked once per exercise.
  function armFlips(def) {
    if (def.armFix != null) return def.armFix;
    def.armFix = false;
    let was = null, bad = false;
    for (let n = 0; n < 100 && !bad; n++) {
      const { J, F } = solve3(def, poseAt(def, n / 100)), now = [0, 1].map((i) => ({ u: nrm(sub(J['elb' + i], J['sho' + i])), f: F['ua' + i] }));
      if (was) for (const i of [0, 1]) if (dot(was[i].f, now[i].f) < 0.5 && dot(was[i].u, now[i].u) > 0.9) bad = true;
      was = now;
    }
    return (def.armFix = bad);
  }
  function solve3(def, p) {
    const fix = armFlips(def);
    const J = {}, F = {};
    const t = p.t || 0, tw = p.tw || 0;
    const T = v3(Math.sin(R(t)), -Math.cos(R(t)), 0); // torso direction, hip -> shoulders
    const TF = rotAxis(v3(Math.cos(R(t)), Math.sin(R(t)), 0), T, tw); // chest-facing direction
    const lat = rotAxis(v3(0, 0, 1), T, tw); // shoulder line, twisted with the torso
    J.hip = v3(0, 0, 0);
    J.sho = add(J.hip, T, L.torso);
    const hd = p.hd || 0;
    const H = v3(Math.sin(R(t + hd)), -Math.cos(R(t + hd)), 0);
    J.neck = add(J.sho, H, L.neck);
    J.head = add(J.neck, H, L.head);
    F.torso = TF; F.head = v3(Math.cos(R(t + hd)), Math.sin(R(t + hd)), 0);
    let ua = arr(p.ua, 4), fa = arr(p.fa, 2);
    const abd = arr(p.abd, 0), fabd = p.fabd != null ? arr(p.fabd, 0) : abd;
    // armsRef: arm angles were written for this torso angle; when the torso curls, the arms ride along with it
    if (def.armsRef != null) { const d = t - def.armsRef; ua = ua.map((x) => x - d); fa = fa.map((x) => x - d); }
    const th = arr(p.th, 0), sh = arr(p.sh, 0), labd = arr(p.labd, 0), slabd = p.slabd != null ? arr(p.slabd, 0) : labd;
    // a limb direction from a sagittal angle (0 down, 90 forward, 180 up) tipped out to the side by `ab`
    const limb = (a, ab, side, twist) => {
      let v = v3(Math.sin(R(a)) * Math.cos(R(ab)), Math.cos(R(a)) * Math.cos(R(ab)), side * Math.sin(R(ab)));
      if (twist) v = rotAxis(v, T, tw);
      return v;
    };
    const front = (v, fallback) => { const f = v3(v.y, -v.x, 0); return len3(f) > 0.15 ? nrm(f) : fallback; };
    const handsZ = def.handsZ;
    for (let i = 0; i < 2; i++) {
      const sg = i === 0 ? 1 : -1;
      const sho = add(add(J.sho, lat, sg * SHO_Z), T, -5 + (p.shrug || 0));
      let du = limb(ua[i], abd[i], sg, true), df = limb(fa[i], fabd[i], sg, true);
      let elb = add(sho, du, L.ua), hand = add(elb, df, L.fa);
      if (handsZ != null && !p.abd) { // hands drawn in toward a shared grip
        const hz = sg * handsZ, ez = sho.z * 0.55 + hz * 0.45;
        elb = v3(elb.x, elb.y, ez); hand = v3(hand.x, hand.y, hz);
      }
      if (p.hp) { // rows under a bar: the hand's place is given from the shoulder (out from the chest, down the body), so the pull is one straight line and the elbow bends to suit
        const to = add(add(sho, TF, p.hp[0]), T, p.hp[1]); to.z = sg * (def.gripZ || 28);
        const r = reach(sho, to, def.hpUp ? add(sho, add(v3(0, 0, sg), T, def.hpUp), 20) : add(sho, add(add(v3(0, 0, sg * 0.9), T, -1), TF, -0.7), 20)); elb = r.elb; hand = r.hand;
      }
      if (p.hc) { // both hands on one thing (woodchop): where it is from the middle of the chest [forward, up, side], and both arms reach for it
        const r = reach(sho, v3(J.sho.x + p.hc[0], J.sho.y - p.hc[1], p.hc[2] + sg * (def.gripZ || 4)), add(sho, v3(0, 0.8, sg * 0.7), 20)); elb = r.elb; hand = r.hand;
      }
      J['sho' + i] = sho; J['elb' + i] = elb; J['hand' + i] = hand;
      F['ua' + i] = front(sub(elb, sho), TF); F['fa' + i] = front(sub(hand, elb), TF);
      const hj = v3(0, 0, sg * HIP_Z);
      const dt = limb(th[i], labd[i], sg), ds = limb(sh[i], slabd[i], sg);
      const knee = add(hj, dt, L.th), ank = add(knee, ds, L.sh);
      J['hipj' + i] = hj; J['knee' + i] = knee; J['ankle' + i] = ank;
      F['th' + i] = front(dt, v3(1, 0, 0)); F['sh' + i] = front(ds, v3(1, 0, 0));
      // foot points "forward" relative to the shin
      F['foot' + i] = nrm(v3(ds.y, -ds.x, 0));
    }
    J.mid = v3((J.hand0.x + J.hand1.x) / 2, (J.hand0.y + J.hand1.y) / 2, (J.hand0.z + J.hand1.z) / 2);
    // v4.4: hands locked to a bar at a fixed width (pull-ups): they stay put on the bar, the arms reach for them
    if (def.gripW) {
      for (let i = 0; i < 2; i++) { const r = reach(J['sho' + i], v3(J.mid.x, J.mid.y, (i === 0 ? 1 : -1) * def.gripW), J['elb' + i]); J['elb' + i] = r.elb; J['hand' + i] = r.hand; }
      J.mid = v3((J.hand0.x + J.hand1.x) / 2, (J.hand0.y + J.hand1.y) / 2, 0);
    }
    if (!def.noClear) clearBody(def, J, F, T, TF, lat);
    for (let i = 0; i < 2; i++) {
      F['ua' + i] = front(sub(J['elb' + i], J['sho' + i]), TF); F['fa' + i] = front(sub(J['hand' + i], J['elb' + i]), TF);
      if (fix) { const f = nrm(sub(J['hand' + i], J['elb' + i])), a = (F['ua' + i] = def.thumbUp ? flyFront(nrm(sub(J['elb' + i], J['sho' + i])), i) : armFront(J['sho' + i], J['elb' + i], J['hand' + i], T, TF)), tu = def.thumbUp ? v3(0, -1, 0) : a, b = sub(tu, add(v3(0, 0, 0), f, dot(tu, f))); if (len3(b) > 0.05) F['fa' + i] = nrm(b); }
    }
    const keys = Object.keys(J);
    const move = (dx, dy) => keys.forEach((k) => (J[k] = v3(J[k].x + dx, J[k].y + dy, J[k].z)));
    const rotZ = (c, deg) => { const co = Math.cos(R(deg)), si = Math.sin(R(deg)); keys.forEach((k) => { const q = J[k], x = q.x - c.x, y = q.y - c.y; J[k] = v3(c.x + x * co - y * si, c.y + x * si + y * co, q.z); }); Object.keys(F).forEach((k) => { const q = F[k]; F[k] = v3(q.x * co - q.y * si, q.x * si + q.y * co, q.z); }); };
    // roll the whole body onto its side (side plank, clamshell)
    if (def.roll) {
      const co = Math.cos(R(def.roll)), si = Math.sin(R(def.roll));
      const rx = (q) => v3(q.x, q.y * co - q.z * si, q.y * si + q.z * co);
      keys.forEach((k) => (J[k] = rx(J[k])));
      Object.keys(F).forEach((k) => (F[k] = rx(F[k])));
    }
    // place the root joint
    const rootK = def.root === 'ankle' ? 'ankle0' : def.root || 'hip';
    const at = p.at || def.at || [100, FLOOR - 5.5];
    move(at[0] - J[rootK].x, at[1] - J[rootK].y);
    // two-point fit: rotate about the first contact until the second reaches its surface
    const fit = p.fit || def.fit;
    if (fit) {
      const A = fit[0], B = fit[1];
      const pa = A.pad != null ? A.pad : PAD[A.j] || 0, pb = B.pad != null ? B.pad : PAD[B.j] || 0;
      move(0, A.y - pa - J[A.j].y);
      const c = J[A.j], q = J[B.j];
      const dx = q.x - c.x, dy = q.y - c.y, r = Math.hypot(dx, dy);
      const want = Math.max(-r, Math.min(r, B.y - pb - c.y));
      const a0 = Math.atan2(dy, dx);
      let a1 = Math.asin(want / r);
      if (dx < 0) a1 = Math.PI - a1;
      rotZ(c, ((a1 - a0) * 180) / Math.PI);
    }
    // stand on the floor
    if (def.ground && !fit) {
      let low = -1e9;
      for (const k of def.ground) low = Math.max(low, J[k].y + (PAD[k] || 0));
      move(0, FLOOR - low);
    }
    if (p.heel) move(0, -p.heel);
    return { J, F, heel: p.heel || 0 };
  }

  // Figure style: 'classic' grey mannequin or 'jake3d' (the real 3D Jake; the drawn cel-shaded Jake is only a fallback if the model can't load)
  let forceStyle = null; // set only while drawing a preview of the other style
  function figStyle() {
    if (forceStyle) return forceStyle;
    try { const v = localStorage.getItem('gfj.figstyle'); if (v) return v === 'jake' ? 'jake3d' : v; } catch (e) {} // the drawn Jake was retired; Jake is the 3D model now
    return window.Engine && Engine.S && Engine.S.profile && Engine.S.profile.name === 'Jake' ? 'jake3d' : 'classic';
  }

  // ---------- the real 3D Jake: a skinned model whose bones follow the solved joints ----------
  // Muscle regions painted onto the model, by the bone that moves each vertex and where it sits on the body (bind pose, metres)
  const REG = ['', 'chest', 'abs', 'obliques', 'lats', 'lowerback', 'traps', 'delts', 'biceps', 'triceps', 'forearms', 'glutes', 'quads', 'hams', 'calves'];
  const RI = {}; REG.forEach((r, i) => (RI[r] = i));
  const J3_G = 95, J3_GH = 88; // model metres -> figure units (body, head)
  function prepJ3(g, SU, custom) {
    const root = g.scene; root.updateMatrixWorld(true);
    let sm = null; root.traverse((o) => { if (o.isSkinnedMesh && !sm) sm = o; });
    if (!sm) return false;
    const sk = sm.skeleton, bw = {}, q = {};
    sk.bones.forEach((b, i) => { const m = sk.boneInverses[i].clone().invert(); bw[b.name] = m; q[b.name] = new T.Vector3().setFromMatrixPosition(m); });
    for (const n of ['Hips', 'Spine', 'neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot']) if (!q[n]) return false;
    const Z = new T.Vector3(0, 0, 1);
    const frame = (front, dir) => { const y = dir.clone().normalize(); const x = front.clone().addScaledVector(y, -front.dot(y)); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); return new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y)); };
    const fb = {}, len = {};
    [['Arm', 'ForeArm'], ['ForeArm', 'Hand'], ['UpLeg', 'Leg'], ['Leg', 'Foot']].forEach(([a, c]) => ['Left', 'Right'].forEach((S) => { const d = q[S + c].clone().sub(q[S + a]); len[S + a] = d.length(); fb[S + a] = frame(Z, d); }));
    fb.up = frame(Z, new T.Vector3(0, 1, 0));
    const geo = sm.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const n = pos.count, region = new Uint8Array(n), v = new T.Vector3();
    let soleY = 1e9;
    const armX = Math.abs(q.LeftArm.x), legZ = (q.LeftUpLeg.z + q.RightUpLeg.z) / 2;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(sm.bindMatrix);
      soleY = Math.min(soleY, v.y);
      let best = 0, bi = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > best) { best = w; bi = si.getComponent(i, k); } }
      const nm = sk.bones[bi] ? sk.bones[bi].name : '', ax = Math.abs(v.x), front = v.z > -0.01;
      let r = '';
      if (/Hand/.test(nm) || /Foot|Toe/.test(nm)) r = '';
      else if (/ForeArm/.test(nm)) r = 'forearms';
      else if (/Arm$/.test(nm)) r = ax - armX < 0.08 ? 'delts' : v.z > -0.03 ? 'biceps' : 'triceps';
      else if (/Shoulder/.test(nm)) r = v.z < -0.02 ? 'traps' : ax > 0.15 ? 'delts' : 'chest';
      else if (/neck|Head/.test(nm)) r = v.z < 0 && v.y < 1.5 ? 'traps' : '';
      else if (/UpLeg/.test(nm)) r = v.z < legZ ? (v.y > 0.74 ? 'glutes' : 'hams') : 'quads';
      else if (/Leg/.test(nm)) r = v.z < legZ - 0.01 ? 'calves' : '';
      else { // torso
        if (front) r = ax > 0.17 && v.y > 1.3 ? 'delts' : v.y > 1.2 ? 'chest' : ax > 0.12 && v.y > 0.95 ? 'obliques' : v.y > 0.92 ? 'abs' : '';
        else r = v.y > 1.33 ? 'traps' : v.y > 1.08 ? 'lats' : v.y > 0.97 ? 'lowerback' : v.y > 0.76 ? 'glutes' : '';
      }
      region[i] = RI[r] || 0;
    }
    { // v3.6: the scan's palms and inner forearms have dark red shading painted in; mark them so the shader can lift them to skin tone
      const nor = geo.attributes.normal, palm = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let w = 0; for (let k = 0; k < 4; k++) { const b = sk.bones[si.getComponent(i, k)]; if (b && /Hand|ForeArm/.test(b.name)) w += sw.getComponent(i, k); }
        if (w > 0) { const ny = nor.getY(i), t = Math.min(1, Math.max(0, (-ny - 0.05) / 0.6)); palm[i] = w * t * t * (3 - 2 * t); }
      }
      geo.setAttribute('palm', new T.BufferAttribute(palm, 1));
    }
    // v4.6: a custom body is scaled so its height matches the figure's (Jake's scan is 1.75 m); its head keeps the body's scale
    const gC = custom ? J3_G * 1.75 / Math.max(1.4, custom.height || 1.75) : J3_G;
    if (custom && custom.soleY != null) soleY = custom.soleY; // v4.8: an uploaded figure's shoes can be a part of their own
    return { skinTone: custom ? custom.skin : null, scene: root, SU, bw, q, fb, len, region, soleY, frame, fingers: custom && custom.file && !custom.fingers ? null : prepFingers(q), g: gC, gh: custom ? gC : J3_GH, custom: !!custom, keep: custom ? new Set() : undefined };
  }
  // v3.6: the model's own hands with finger bones (models/jake_fingers.glb): a fist round whatever is held, flat when planted, relaxed when empty
  const FIST = { Thumb: [0, 37, 75], roll: 100, add: 56, Index: [75, 95, 60], Middle: [75, 95, 60], Ring: [75, 95, 60], Pinky: [75, 95, 60] };
  const FLAT = { Thumb: [0, 0, 0], roll: 0, add: 0, Index: [0, 0, 0], Middle: [0, 0, 0], Ring: [0, 0, 0], Pinky: [0, 0, 0] };
  const RELAX = { Thumb: [0, 10, 10], roll: 25, add: 15, Index: [15, 22, 10], Middle: [18, 25, 12], Ring: [21, 28, 14], Pinky: [24, 30, 15] };
  const HAND_POSE = { fist: FIST, flat: FLAT, open: RELAX };
  const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
  // Each finger joint (bind pose, metres) with the axis it curls around: tips move toward the palm (the palm faces -y in the T-pose)
  // v4.4: dual-quaternion skinning for the 3D Jake. Plain (linear) skinning averages the bone matrices, and two bones turned
  // far apart average to a shrunken matrix: that is the thin, pinched shoulder when an arm goes overhead or twists.
  // Here each bone's matrix is split into a stretch (in bind pose, about its own joint) and a rigid turn; the stretches are
  // averaged as before and the turns are blended as unit dual quaternions, which keeps the skin's volume.
  let DQ_ON = true, DQ_CUR = null; // v4.4.1: on. The elbow/wrist warping was two typos in the matrix inverse below (now fixed)
  const DQ_GLSL = `
uniform highp sampler2D dqTex; uniform float dqOn;
vec4 dqT(int i, int k) { return texelFetch(dqTex, ivec2(i * 5 + k, 0), 0); }
void dqBone(int i, float w, vec3 sv, vec4 r0, inout vec4 R, inout vec4 D, inout vec3 X) {
  if (w <= 0.0) return;
  vec4 r = dqT(i, 0), d = dqT(i, 1); if (dot(r, r0) < 0.0) { r = -r; d = -d; }
  R += w * r; D += w * d;
  vec4 a = dqT(i, 2), b = dqT(i, 3), c = dqT(i, 4); vec3 p = vec3(a.w, b.w, c.w), u = sv - p;
  X += w * (p + vec3(dot(a.xyz, u), dot(b.xyz, u), dot(c.xyz, u)));
}
void dqBlend(vec3 sv, out vec4 R, out vec4 D, out vec3 X) {
  R = vec4(0.0); D = vec4(0.0); X = vec3(0.0);
  vec4 r0 = dqT(int(skinIndex.x), 0);
  dqBone(int(skinIndex.x), skinWeight.x, sv, r0, R, D, X); dqBone(int(skinIndex.y), skinWeight.y, sv, r0, R, D, X);
  dqBone(int(skinIndex.z), skinWeight.z, sv, r0, R, D, X); dqBone(int(skinIndex.w), skinWeight.w, sv, r0, R, D, X);
  float l = max(length(R), 1e-6); R /= l; D /= l;
}
vec3 dqRot(vec4 R, vec3 x) { return x + 2.0 * cross(R.xyz, cross(R.xyz, x) + R.w * x); }
vec3 dqMove(vec4 R, vec4 D, vec3 x) { return dqRot(R, x) + 2.0 * (R.w * D.xyz - D.w * R.xyz + cross(R.xyz, D.xyz)); }
`;
  function dqPatch(sh) {
    sh.uniforms.dqTex = { get value() { return DQ_CUR; } };
    sh.uniforms.dqOn = { get value() { return DQ_ON && DQ_CUR ? 1 : 0; } };
    sh.vertexShader = sh.vertexShader
      .replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n#ifdef USE_SKINNING\n' + DQ_GLSL + '#endif\n')
      .replace('#include <skinnormal_vertex>', `#ifdef USE_SKINNING
if (dqOn > 0.5) { vec4 nR, nD; vec3 nX; dqBlend((bindMatrix * vec4(position, 1.0)).xyz, nR, nD, nX);
  objectNormal = (bindMatrixInverse * vec4(dqRot(nR, (bindMatrix * vec4(objectNormal, 0.0)).xyz), 0.0)).xyz; } else {
#include <skinnormal_vertex>
}
#endif`)
      .replace('#include <skinning_vertex>', `#ifdef USE_SKINNING
if (dqOn > 0.5) { vec3 sv = (bindMatrix * vec4(transformed, 1.0)).xyz; vec4 qR, qD; vec3 qX; dqBlend(sv, qR, qD, qX);
  transformed = (bindMatrixInverse * vec4(dqMove(qR, qD, qX * ${J3_G.toFixed(1)}), 1.0)).xyz; } else {
#include <skinning_vertex>
}
#endif`);
  }
  // per mesh, before it is drawn: turn this frame's bone matrices into a stretch + a dual quaternion each
  let _dm, _dr, _dq, _dp, _dt; // made on first use (three.js loads later than this file)
  function dqRender() {
    const sk = this.skeleton; if (!sk) return;
    if (!_dm) { _dm = new T.Matrix4(); _dr = new T.Matrix4(); _dq = new T.Quaternion(); _dp = new T.Vector3(); _dt = new T.Vector3(); }
    sk.update();
    let D = this.userData.dq;
    if (!D) {
      const N = sk.bones.length, data = new Float32Array(N * 5 * 4), tex = new T.DataTexture(data, N * 5, 1, T.RGBAFormat, T.FloatType);
      tex.magFilter = tex.minFilter = T.NearestFilter;
      D = this.userData.dq = { data, tex, N, piv: sk.boneInverses.map((m) => new T.Vector3().setFromMatrixPosition(m.clone().invert())) };
    }
    const G = J3_G, bm = sk.boneMatrices, out = D.data;
    for (let i = 0; i < D.N; i++) {
      _dm.fromArray(bm, i * 16);
      const e = _dm.elements; // column-major
      let m = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]].map((x) => x / G); // M3 / G, columns
      // polar decomposition: R = the nearest rotation (Higham iteration R <- (R + R^-T) / 2)
      let r = m.slice();
      // v4.4.1: the inverse had two typos (one cofactor and the determinant), so non-uniformly stretched bones got a wrong turn:
      // that twisted the wrists and bulged the elbows. Also scaled, and run to convergence: the plain one needs dozens of steps when a bone is squashed or
      // stretched hard (a folded-away hand is 0.02 / 95), and an unfinished R made the turn and the stretch disagree.
      for (let it = 0; it < 40; it++) {
        const [a, b, c, d, f, g2, h, k, l] = r; // columns: (a,b,c) (d,f,g2) (h,k,l)
        const det = a * (f * l - g2 * k) - d * (b * l - c * k) + h * (b * g2 - c * f);
        if (!(Math.abs(det) > 1e-30)) { r = [1, 0, 0, 0, 1, 0, 0, 0, 1]; break; }
        // cofactor matrix in column order = det * R^-T
        const C = [(f * l - g2 * k), -(d * l - h * g2), (d * k - h * f), -(b * l - c * k), (a * l - h * c), -(a * k - h * b), (b * g2 - c * f), -(a * g2 - d * c), (a * f - d * b)];
        const n1 = Math.hypot(...r), n2 = Math.hypot(...C) / Math.abs(det), gm = Math.sqrt(n2 / n1);
        let ch = 0;
        r = r.map((x, j) => { const y = 0.5 * (gm * x + C[j] / (det * gm)); ch += Math.abs(y - x); return y; });
        if (ch < 1e-9) break;
      }
      _dr.set(r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0, 0, 0, 0, 1);
      _dq.setFromRotationMatrix(_dr).normalize();
      // stretch B = R^T (M3 / G), stored row by row with the joint position in w
      const p = D.piv[i], o = i * 20;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        // (R^T m)[row][col] = sum_k R[k][row] * m[k][col]; column-major index of [k][c] is c*3+k
        let v = 0; for (let k2 = 0; k2 < 3; k2++) v += r[row * 3 + k2] * m[col * 3 + k2];
        out[o + 8 + row * 4 + col] = v;
      }
      out[o + 11] = p.x; out[o + 15] = p.y; out[o + 19] = p.z;
      // rigid part: x -> R (G x) + t, with t = M(p) - G R p
      _dp.copy(p).applyMatrix4(_dm); _dt.copy(p).applyMatrix4(_dr).multiplyScalar(G); _dp.sub(_dt);
      const q = _dq, t = _dp;
      out[o] = q.x; out[o + 1] = q.y; out[o + 2] = q.z; out[o + 3] = q.w;
      out[o + 4] = 0.5 * (t.x * q.w + t.y * q.z - t.z * q.y);
      out[o + 5] = 0.5 * (-t.x * q.z + t.y * q.w + t.z * q.x);
      out[o + 6] = 0.5 * (t.x * q.y - t.y * q.x + t.z * q.w);
      out[o + 7] = -0.5 * (t.x * q.x + t.y * q.y + t.z * q.z);
    }
    D.tex.needsUpdate = true;
    DQ_CUR = D.tex;
  }
  function prepFingers(q) {
    if (!q.RightHandIndex1 || !q.LeftHandThumb3) return null;
    const out = {}, palm = new T.Vector3(0, -1, 0);
    for (const S of ['Right', 'Left']) {
      const hq = q[S + 'Hand'];
      const fing = q[S + 'HandMiddle1'].clone().sub(hq).setY(0).normalize();
      const thumb = new T.Vector3().crossVectors(palm, fing).multiplyScalar(S === 'Right' ? -1 : 1); // the thumb side is +z (forward) on both hands
      const chains = {};
      for (const f of FINGERS) chains[f] = [1, 2, 3].map((k) => {
        const nm = S + 'Hand' + f + k, j = q[nm];
        const d = (k < 3 ? q[S + 'Hand' + f + (k + 1)].clone().sub(j) : j.clone().sub(q[S + 'Hand' + f + (k - 1)])).normalize();
        const c = { nm, j, a: new T.Vector3().crossVectors(d, palm).normalize() };
        if (f === 'Thumb' && k === 1) { c.roll = new T.Vector3().crossVectors(fing, d).dot(palm) > 0 ? fing.clone() : fing.clone().negate(); c.add = new T.Vector3(0, S === 'Right' ? 1 : -1, 0); }
        return c;
      });
      // the grip centre: under the index/middle knuckles, a little toward the wrist, a handle's radius into the palm, centred across the four fingers
      const im = q[S + 'HandIndex1'].clone().add(q[S + 'HandMiddle1']).multiplyScalar(0.5);
      const grip = im.addScaledVector(fing, -0.02).addScaledVector(palm, 0.035);
      grip.z = ['Index', 'Middle', 'Ring', 'Pinky'].reduce((t, f) => t + q[S + 'Hand' + f + '1'].z, 0) / 4;
      out[S] = { palm, fing, thumb, chains, grip, along: grip.clone().sub(hq).dot(fing), palmDepth: 0.032 };
    }
    return out;
  }
  // Bend the fingers of one hand. Mh maps the bind-pose hand onto the figure; each joint adds its curl, in bind space.
  function poseFingers(bones, bw, Hf, Mh, ang) {
    const rad = (d) => (d * Math.PI) / 180;
    for (const f of FINGERS) {
      let D = Mh;
      Hf.chains[f].forEach((c, k) => {
        let Rj = new T.Matrix4().makeRotationAxis(c.a, rad(ang[f][k]));
        if (c.roll) Rj = new T.Matrix4().makeRotationAxis(c.add, rad(ang.add)).multiply(new T.Matrix4().makeRotationAxis(c.roll, rad(ang.roll))).multiply(Rj);
        D = D.clone().multiply(new T.Matrix4().makeTranslation(c.j.x, c.j.y, c.j.z)).multiply(Rj).multiply(new T.Matrix4().makeTranslation(-c.j.x, -c.j.y, -c.j.z));
        const b = bones[c.nm]; if (b) b.matrixWorld.multiplyMatrices(D, bw[c.nm]);
      });
    }
  }
  // Pose the model's bones from the solved joints J/F (svg-style coords). Each bone gets a world matrix that maps its
  // bind-pose slice of the body onto the figure: rotated to the limb, stretched along it to the limb's length.
  function poseJ3(s, J, F, heel) {
    const M3 = s.j3.M, { q, bw, fb, len, frame } = M3, bones = s.j3.bones;
    const V = (a) => new T.Vector3(a.x, -a.y, a.z);
    const xform = (p, Ft, Fb, gx, gy, piv) => new T.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(Ft).multiply(new T.Matrix4().makeScale(gx, gy, gx)).multiply(Fb.clone().transpose()).multiply(new T.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z));
    const set = (names, M) => names.forEach((nm) => { const b = bones[nm]; if (b) b.matrixWorld.multiplyMatrices(M, bw[nm]); });
    const g = M3.g;
    // torso: the model's hip-joint line sits on J.hip, the shoulder joints on the figure's shoulders
    const qP = q.LeftUpLeg.clone().add(q.RightUpLeg).multiplyScalar(0.5);
    const kT = (L.torso - 5) / (q.LeftArm.y - qP.y);
    const Mt = xform(V(J.hip), frame(V(F.torso), V(sub(J.sho, J.hip))), fb.up, g, kT, qP);
    set(['Hips', 'Spine02', 'Spine01', 'Spine', 'LeftShoulder', 'RightShoulder'], Mt);
    const Mh = xform(q.neck.clone().applyMatrix4(Mt), frame(V(F.head), V(sub(J.head, J.neck))), fb.up, M3.gh, M3.gh, q.neck);
    set(['neck', 'Head', 'head_end', 'headfront'], Mh);
    const HS = 1.65, gy = (s.P.grip === 'open' ? 3.4 : 4.9) * HS;
    const footH = (q.LeftFoot.y - M3.soleY) * g - PAD.ankle0;
    for (let i = 0; i < 2; i++) {
      const S = i ? 'Left' : 'Right'; // figure side 0 is +z, the body's right
      const sho = J['sho' + i], elb = J['elb' + i], hand = J['hand' + i];
      const fd = nrm(sub(hand, elb));
      let wristApp = s.P.flat && s.P.flat[i] ? add(hand, v3(0, FLAT_DROP, 0)) : add(hand, fd, -gy);
      const mode = s.P.real && M3.fingers ? s.P.real[i] : null, Hf = mode ? M3.fingers[S] : null;
      let Mreal = null;
      if (Hf) { // his own hand, turned to the same palm/finger/thumb frame the fingered primitive hand used
        const [hx, hy, hz] = s.hf[i];
        const Rm = new T.Matrix4().makeBasis(hx, hy, i === 0 ? hz.clone().negate() : hz).multiply(new T.Matrix4().makeBasis(Hf.palm, Hf.fing, Hf.thumb).transpose());
        // fist: the grip centre sits on the hand joint (where the bar or handle is); flat: palm on the surface; open: wrist where the forearm ends
        const at = mode === 'fist' ? hand : mode === 'flat' ? add(hand, v3(0, PAD.hand0 - Hf.palmDepth * g - (s.def.mat ? 1.2 : 0), 0)) : add(hand, fd, -3.4 * HS);
        const piv = mode === 'fist' ? Hf.grip : q[S + 'Hand'], w = V(at);
        Mreal = new T.Matrix4().makeTranslation(w.x, w.y, w.z).multiply(Rm).multiply(new T.Matrix4().makeScale(g, g, g)).multiply(new T.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z));
        const wq = q[S + 'Hand'].clone().applyMatrix4(Mreal); wristApp = v3(wq.x, -wq.y, wq.z); // the forearm runs to this hand's wrist
      }
      set([S + 'Arm'], xform(V(sho), frame(V(F['ua' + i]), V(sub(elb, sho))), fb[S + 'Arm'], g, len3(sub(elb, sho)) / len[S + 'Arm'], q[S + 'Arm']));
      // forearm ends at the wrist of the fingered hand (stretched along its length only, so it keeps its thickness)
      const kF = Math.max(0.3 * g, len3(sub(wristApp, elb)) / len[S + 'ForeArm']);
      let faFront = V(F['fa' + i]);
      if (Mreal) { // the forearm turns halfway with the hand, so the twist is shared by wrist and elbow instead of pinching the wrist
        const [, , hz] = s.hf[i], th = i === 0 ? hz.clone().negate() : hz.clone(), f0 = faFront.clone().normalize(), mixd = th.clone().add(f0);
        faFront = mixd.lengthSq() > 0.09 ? mixd : th;
      }
      const Ffa = frame(faFront, V(Mreal ? nrm(sub(wristApp, elb)) : fd));
      set([S + 'ForeArm'], xform(V(elb), Ffa, fb[S + 'ForeArm'], g, kF, q[S + 'ForeArm']));
      if (Mreal) {
        set([S + 'Hand'], Mreal);
        poseFingers(bones, bw, Hf, Mreal, HAND_POSE[mode]);
      } else {
        const Mh = xform(V(wristApp), Ffa, fb[S + 'ForeArm'], 0.02, 0.02, q[S + 'Hand']);
        set([S + 'Hand'], Mh); // the model's flat hand folds away; the fingered hand shows
        if (M3.fingers) FINGERS.forEach((f) => M3.fingers[S].chains[f].forEach((c) => set([c.nm], Mh))); // its finger bones fold away with it
      }
      const hj = J['hipj' + i], knee = J['knee' + i], ank = J['ankle' + i];
      set([S + 'UpLeg'], xform(V(hj), frame(V(F['th' + i]), V(sub(knee, hj))), fb[S + 'UpLeg'], g, len3(sub(knee, hj)) / len[S + 'UpLeg'], q[S + 'UpLeg']));
      const ankT = add(ank, nrm(sub(knee, ank)), footH); // the shoe's sole lands where the figure's foot is
      const Fsh = frame(V(F['sh' + i]), V(sub(ankT, knee)));
      set([S + 'Leg'], xform(V(knee), Fsh, fb[S + 'Leg'], g, len3(sub(ankT, knee)) / len[S + 'Leg'], q[S + 'Leg']));
      // calf raise: the foot tips forward over the ball of the foot so the toes stay planted while the heel comes up
      let Ffoot = Fsh;
      if (heel) {
        const xb = new T.Vector3().setFromMatrixColumn(fb[S + 'Leg'], 0), yb = new T.Vector3().setFromMatrixColumn(fb[S + 'Leg'], 1);
        const d = q[S + 'ToeBase'].clone().sub(q[S + 'Foot']);
        const fa = d.dot(xb) * g, fbd = d.dot(yb) * g, Rr = Math.hypot(fa, fbd), phi = Math.atan2(fbd, fa);
        const ph = Math.asin(Math.min(1, (heel + fbd) / Rr)) - phi;
        Ffoot = new T.Matrix4().makeRotationAxis(new T.Vector3().setFromMatrixColumn(Fsh, 2).normalize(), ph).multiply(Fsh);
      }
      const Mfoot = xform(V(ankT), Ffoot, fb[S + 'Leg'], g, g, q[S + 'Foot']);
      set([S + 'Foot'], Mfoot);
      set([S + 'ToeBase'], xform(q[S + 'ToeBase'].clone().applyMatrix4(Mfoot), Fsh, fb[S + 'Leg'], g, g, q[S + 'ToeBase'])); // toes stay flat
    }
  }
  const JAKE = { skin: 0xd59a6f, tank: 0x16a184, shorts: 0x15171b, shoe: 0xf1f1ee, hair: 0x22160f, sock: 0xe8e8e4 };
  // v4.4: two plain drawn figures anyone can pick. Same rig and moves as everyone else.
  const BASIC = {
    male: { skin: 0xc98d68, tank: 0x2f6fd6, shorts: 0x1e2228, shoe: 0x2a2e33, hair: 0x2a1c12, sock: 0xe8e8e4, eye: 0x2b1d14, clean: true },
    female: { skin: 0xe0ac88, tank: 0xd24d7a, shorts: 0x1b1d22, shoe: 0xf1f1ee, hair: 0x5a3720, sock: 0xe8e8e4, eye: 0x5b3a1e, clean: true, long: true, legs: true, slim: 0.8 },
  };
  const honestOn = () => { try { return localStorage.getItem('gfj.honest') === '1'; } catch (e) { return false; } };
  // ---------- hands: which way the palm faces for each exercise ----------
  // over = palms down/back (pronated), under = palms up/forward (supinated), neutral = palms facing each other, open = flat hand
  const GRIP = {
    db_curl: 'under', bb_curl: 'under', cable_curl: 'under', ez_curl: 'under', band_curl: 'under', band_row: 'neutral', incline_curl: 'under', conc_curl: 'under', chinup: 'under',
    hammer_curl: 'neutral', rope_hammer_curl: 'neutral', neutral_pullup: 'neutral', dip: 'neutral', db_row: 'neutral', cs_db_row: 'neutral',
    db_bo_row: 'neutral', kb_gorilla_row: 'neutral', sa_cable_row: 'neutral', seated_cable_row: 'neutral', db_kickback: 'neutral', cable_kickback: 'neutral',
    db_fly: 'neutral', floor_fly: 'neutral', rear_delt_fly: 'neutral', db_oh_ext: 'neutral', landmine_press: 'neutral', kb_press: 'neutral',
    db_bench: 'over', db_incline: 'over', db_floor_press: 'over', db_shoulder_press: 'over', standing_db_press: 'over', db_lateral: 'over', db_front_raise: 'over',
    reverse_curl: 'over', cable_lateral: 'neutral', face_pull: 'neutral', pallof: 'neutral', woodchop: 'neutral', db_thruster: 'neutral',
    fb_arnolddumbbellpress: 'under', fb_renegaderow: 'neutral', fb_australianchinup: 'over', fb_trxrow: 'neutral', fb_uprightrow: 'over', fb_barbellshrug: 'over',
    farmers_walk: 'neutral', kb_farmers_walk: 'neutral',
    standing_arnold: 'under', sa_db_press: 'over', seated_rear_delt: 'neutral', underhand_rear_delt: 'under', cable_rear_delt_fly: 'neutral', cable_front_raise: 'over', lat_to_front: 'over',
    btb_cable_lateral: 'neutral', kb_bottoms_up: 'neutral', prone_y: 'neutral', prone_t: 'over', prone_w: 'neutral', kb_row: 'neutral', kb_bo_row: 'neutral', rev_bb_row: 'under', pendlay_row: 'over',
    tbar_row: 'neutral', hk_cable_row: 'neutral', wide_pulldown: 'over', rev_pulldown: 'under', vbar_pulldown: 'neutral', wide_pullup: 'over', neg_pullup: 'over', dead_hang: 'over',
    db_shrug: 'neutral', cross_hammer: 'neutral', zottman_curl: 'under', db_squeeze_press: 'neutral', db_sldl: 'over', db_rdl_row: 'neutral', db_woodchop: 'neutral',
  };
  // Hands that rest on the floor, a bench or a box (push-ups, all fours, the bench hand on a dumbbell row): open and flat, palm down
  function plantedHands(def) {
    const out = [false, false];
    if (def.pullbar || def.dips) return out;
    const holds = (i) => !!def.hold && !((def.hold === 'db1' || def.hold === 'kb1') && i === 1);
    const ys = [[], []];
    for (const k of [0, 0.25, 0.5, 0.75, 1]) {
      const { J } = solve3(def, poseAt(def, k));
      for (const i of [0, 1]) {
        const h = J['hand' + i]; ys[i].push(h.y);
        if (holds(i)) continue;
        let on = FLOOR - h.y < 6.5;
        const b = def.bench, x = def.box;
        if (b && b.at === 'hand' + i) on = true;
        if (b && b.top != null && h.x >= b.x0 - 2 && h.x <= b.x1 + 2 && Math.abs(h.y + PAD.hand0 - b.top) < 3) on = true;
        if (x && x.top != null && h.x >= x.x0 - 2 && h.x <= x.x1 + 2 && Math.abs(h.y + PAD.hand0 - x.top) < 3) on = true;
        if (on) out[i] = true;
      }
    }
    // both hands on the same surface (incline push-up): the second hand is planted too
    for (const i of [0, 1]) if (out[1 - i] && !out[i] && !holds(i) && ys[i].every((y, n) => Math.abs(y - ys[1 - i][n]) < 2)) out[i] = true;
    return out;
  }
  function gripFor(id, def) {
    if (GRIP[id]) return GRIP[id];
    const h = def.hold;
    if (h === 'bar' || h === 'cbar' || h === 'backbar' || h === 'wheel' || def.pullbar) return 'over';
    if (h === 'db' || h === 'db1' || h === 'kb' || h === 'kb1' || h === 'goblet' || h === 'kbmid' || h === 'ball' || h === 'handle' || h === 'rope' || h === 'landmine' || h === 'hipdb' || h === 'hipbar') return 'neutral';
    return 'open';
  }
  // A hand built in its own frame: Y = along the fingers, X = out of the palm, Z = across the palm (thumb side +Z).
  function makeHand(m, closed) {
    const g = new T.Group();
    const palm = new T.Mesh(new T.SphereGeometry(1, 18, 14), m); palm.scale.set(1.05, 2.35, 2.0); palm.position.set(0, 2.4, 0); g.add(palm);
    const knuck = new T.Mesh(new T.CapsuleGeometry(0.95, 2.4, 4, 8), m); knuck.rotation.x = Math.PI / 2; knuck.position.set(0, 4.3, -0.25); g.add(knuck);
    const seg = (len, r) => new T.CapsuleGeometry(r, len, 4, 8).translate(0, len / 2, 0);
    [-1.35, -0.45, 0.45, 1.35].forEach((z, k) => {
      const L1 = k === 0 ? 1.7 : 2.1, L2 = k === 0 ? 1.4 : 1.8;
      const f1 = new T.Mesh(seg(L1, 0.52), m), f2 = new T.Mesh(seg(L2, 0.48), m);
      const b = new T.Group(); b.position.set(0, 4.4, z - 0.25); g.add(b);
      b.add(f1); const j = new T.Group(); j.position.y = L1 + 0.3; f1.add(j); j.add(f2);
      // curl toward the palm (+X) when gripping
      f1.rotation.z = closed ? -1.35 : -0.12; f2.rotation.z = closed ? -1.45 : -0.15;
    });
    const tb = new T.Group(); tb.position.set(0.5, 1.4, 1.9); g.add(tb);
    const t1 = new T.Mesh(seg(1.7, 0.62), m), t2 = new T.Mesh(seg(1.4, 0.55), m);
    tb.add(t1); const tj = new T.Group(); tj.position.y = 2.0; t1.add(tj); tj.add(t2);
    if (closed) { tb.rotation.set(0.5, 0, -0.95); tj.rotation.z = -0.8; } else { tb.rotation.set(0.9, 0, -0.35); tj.rotation.z = -0.2; }
    return g;
  }

  // ---------- one scene per exercise ----------
  const scenes = {};
  function tint(lvl) { return lvl === 1 ? RED : lvl === 2 ? ORANGE : null; }
  const lerp = (a, b, s) => (Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], s)) : typeof a === 'number' ? a + (b - a) * s : a);
  // Motion capture: one looping rep of real joint angles (window.MOCAP). Turn off with localStorage gfj.mocap = '0' to compare.
  const mocapOn = () => { try { return localStorage.getItem('gfj.mocap') !== '0'; } catch (e) { return true; } };
  const polishOn = () => { try { return localStorage.getItem('gfj.polish') !== '0'; } catch (e) { return true; } };
  const clipOf = (def) => (def.mocap && window.MOCAP && mocapOn() ? window.MOCAP[def.mocap] : null);
  function cr(arr, u) { // periodic Catmull-Rom through the clip's frames
    const n = arr.length, x = (((u % 1) + 1) % 1) * n, i = Math.floor(x), f = x - i;
    const at = (k) => arr[((i + k) % n + n) % n];
    const one = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
    const a = at(-1), b = at(0), c = at(1), d = at(2);
    return Array.isArray(b) ? b.map((_, j) => one(a[j], b[j], c[j], d[j])) : one(a, b, c, d);
  }
  function poseAt(def, s) {
    const clip = clipOf(def);
    if (clip && def.mocapFit) { // a clip borrowed from a similar move: this exercise's own a/b poses, plus how the real body strays from a straight blend
      const inv = def.mocapInv; // pose a is the bottom of the rep (deadlift, thruster): start the loop there
      const u = inv ? (s >= 1 ? 0 : s + clip.peak) : s >= 1 ? clip.peak : s;
      const w = Math.max(0, Math.min(1, cr(clip.depth, u))), o = poseAB(def, inv ? 1 - w : w);
      const base = def.mocapHands || def.mocapPin ? poseAB(def, inv ? 1 - w : w) : null;
      const m = def.mocapEnds ? Math.min(1, Math.min(w, 1 - w) / 0.12) : 1, ends = m * m * (3 - 2 * m); // settle exactly into the start and end poses (box, lockout)
      const ARM = { ua: 1, fa: 1, abd: 1, fabd: 1 }, side = (p, k, j) => arr(p && p[k] != null ? p[k] : p && k === 'fabd' ? p.abd : null, 0)[j];
      const moves = [0, 1].map((j) => Object.keys(ARM).some((k) => Math.abs(side(def.a, k, j) - side(def.b, k, j)) > 10)); // an arm at rest stays at rest
      const size = (k, c, j) => { if (!ARM[k]) return 1; if (!moves[j]) return 0; const r = Math.abs(cr(c, clip.peak)[j] - cr(c, 0)[j]); return r > 40 ? Math.min(1, Math.abs(side(def.b, k, j) - side(def.a, k, j)) / r) : 1; };
      const stray = (arr, j) => { const g = (x) => { const v = cr(arr, x); return j == null ? v : v[j]; }; return ends * (g(u) - lerp(g(0), g(clip.peak), w)); };
      (def.mocapFit === true ? ['t', 'hd', 'th', 'sh'] : def.mocapFit).forEach((k) => {
        const c = clip.keys[k]; if (!c) return;
        o[k] = Array.isArray(c[0]) ? (k === 'fabd' && o.fabd == null && (o.fabd = o.abd), [0, 1].map((j) => (o[k] ? arr(o[k], 0)[j] : 0) + (def.mocapPin && j ? 0 : size(k, c, j) * stray(c, j)))) : (o[k] || 0) + stray(c);
      });
      if (def.mocapPin) { // the back foot stays where it rests (on the bench): bend that leg to reach it
        const at = solve3(def, poseAB(def, 0)).J.ankle1, off = (p) => { const q = solve3(def, p).J.ankle1; return [q.x - at.x, q.y - at.y]; };
        const leg = (p, a, b) => Object.assign({}, p, { th: [p.th[0], p.th[1] + a], sh: [p.sh[0], p.sh[1] + b] });
        for (let n = 0; n < 8; n++) {
          const e = off(o), p = off(leg(o, 1, 0)), q = off(leg(o, 0, 1)), a = p[0] - e[0], b = q[0] - e[0], c = p[1] - e[1], d = q[1] - e[1], det = a * d - b * c;
          if (Math.abs(det) < 0.02 || Math.hypot(e[0], e[1]) < 0.05) break;
          Object.assign(o, leg(o, clampN((-e[0] * d + b * e[1]) / det, 15), clampN((-a * e[1] + c * e[0]) / det, 15)));
        }
      }
      if (def.mocapHands) { // hanging arms give way so the weight keeps its own path in front of the legs
        const gap = (p) => { const J = solve3(def, p).J; return J.mid.x - (J.knee0.x + J.knee1.x) / 2; };
        for (let n = 0; n < 3; n++) { const dx = gap(o) - gap(base), up = (d) => { const c2 = Object.assign({}, o, { ua: arr(o.ua, 4).map((x) => x + d), fa: arr(o.fa, 2).map((x) => x + d) }); return c2; };
          const k = gap(up(1)) - gap(o); if (Math.abs(k) < 0.2) break; Object.assign(o, up(clampN(-dx / k, 12))); }
      }
      return o;
    }
    if (clip) { // s is the raw phase of the rep; s >= 1 (still frames, thumbnails) shows the bottom of the rep
      const u = s >= 1 ? clip.peak : s;
      const o = poseAB(def, Math.max(0, Math.min(1, cr(clip.depth, u))));
      Object.keys(clip.keys).forEach((k) => (o[k] = cr(clip.keys[k], u)));
      return o;
    }
    return poseAB(def, s);
  }
  // ---------- v4.0 motion polish: smoother timing, joints that follow through, a body that reacts ----------
  // Minimum-jerk move (the speed curve real reaches follow) with a short hold at each end of the rep.
  function ease2(p) {
    p = ((p % 1) + 1) % 1;
    const HOLD = 0.08, MOVE = 0.5 - HOLD; // hold at a, move a->b, hold at b, move b->a
    const mj = (x) => x * x * x * (10 - 15 * x + 6 * x * x);
    if (p < HOLD / 2) return 0;
    if (p < HOLD / 2 + MOVE) return mj((p - HOLD / 2) / MOVE);
    if (p < 0.5 + HOLD / 2) return 1;
    if (p < 0.5 + HOLD / 2 + MOVE) return 1 - mj((p - 0.5 - HOLD / 2) / MOVE);
    return 0;
  }
  // How far each joint trails the one it hangs from (fraction of a rep): the torso leads, head, forearms and shins follow.
  const LAG = { hd: 0.035, fa: 0.03, fabd: 0.03, sh: 0.02, slabd: 0.02, tw: 0.015 };
  const avg = (v) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v || 0);
  const clampN = (x, m) => Math.max(-m, Math.min(m, x));
  // The live pose for phase ph (0..1) of the rep at time now (ms): what the animation loop plays.
  function poseLive(def, ph, now) {
    const clip = clipOf(def);
    const o = clip ? poseAt(def, ph) : poseAB(def, ease2(ph), (k) => ease2(ph - (LAG[k] || 0)));
    // hop: the body travels from pose a's spot to pose b's in an arc this high (box jump: up and over the box's edge)
    if (def.alt && def.b) { // v4.4: the arms take turns: the second arm runs half a rep behind the first
      // one arm does a whole rep while the other waits at the bottom, so the two weights never meet in the middle
      const q0 = ph < 0.5 ? ph * 2 : 0, q1 = ph >= 0.5 ? (ph - 0.5) * 2 : 0;
      const at = (q) => (clip ? poseAt(def, q) : poseAB(def, ease2(q), (k) => ease2(Math.max(0, q - (LAG[k] || 0)))));
      const o0 = at(q0), o1 = at(q1);
      Object.keys(o1).forEach((k) => { if (Array.isArray(o1[k]) && Array.isArray(o0[k])) o[k] = [o0[k][0], o1[k][1]]; });
    }
    if (def.hop && !clip && o.at) o.at = [o.at[0], o.at[1] - def.hop * Math.sin(Math.PI * ease2(ph))];
    const upright = (def.root === 'ankle' || (def.ground || []).some((g) => /ankle/.test(g))) && !def.mat && !def.roll && !def.fit;
    if (!clip && upright && def.b) {
      // lifting the arms out front or overhead tips the body back a touch to balance it (only when the move isn't a torso move)
      const ta = def.a.t || 0, tb = def.b.t != null ? def.b.t : ta;
      if (Math.abs(tb - ta) < 4) {
        const dua = avg(o.ua) - avg(def.a.ua != null ? def.a.ua : o.ua);
        o.t = (o.t || 0) - clampN(dua * 0.035, 3.5);
      }
      // the head stays level with the horizon: it gives back part of the torso's lean
      const lean = (o.t || 0) - ta;
      // fades out between 55 and 85 degrees of lean (a hard cut-off at 70 snapped the head 15 degrees in one frame)
      const al = Math.abs(lean), fz = al <= 55 ? 1 : al >= 85 ? 0 : ((x) => x * x * (3 - 2 * x))((85 - al) / 30);
      if (al > 2) o.hd = (o.hd || 0) - lean * 0.22 * fz;
    }
    // breathing: a slow rise and fall of the shoulders so a hold is never frozen
    if (!def.pullbar && !def.dips) o.shrug = (o.shrug || 0) + 0.45 * Math.sin(now / 620);
    return o;
  }
  function poseAB(def, s, sk) {
    const o = {};
    const keys = new Set(Object.keys(def.a).concat(Object.keys(def.b || {})));
    // a setting given in only one pose starts/ends at neutral (0) in the other, so the move actually happens
    const ZERO = { abd: 1, fabd: 1, labd: 1, slabd: 1, tw: 1, shrug: 1, heel: 1, hd: 1 };
    const neutral = (v) => (Array.isArray(v) ? v.map(() => 0) : 0);
    keys.forEach((k) => {
      if (k === 'fit') return;
      let a = def.a[k], b = def.b ? def.b[k] : undefined;
      if (a == null && b != null && ZERO[k]) a = neutral(b);
      if (b == null && a != null && ZERO[k] && def.b && Object.prototype.hasOwnProperty.call(def.b, k)) b = neutral(a);
      if (b == null) b = a;
      if (def.m && def.m[k] != null && a != null) { // a pose to pass through halfway (burpee: the crouch between standing and the plank)
        const q = sk ? Math.max(0, Math.min(1, sk(k))) : s, e = (x) => x * x * (3 - 2 * x);
        o[k] = q < 0.5 ? lerp(a, def.m[k], e(q * 2)) : lerp(def.m[k], b, e(q * 2 - 1)); return;
      }
      o[k] = a == null ? b : lerp(a, b, sk ? Math.max(0, Math.min(1, sk(k))) : s);
    });
    if (def.b && def.b.fit && s > 0.5) o.fit = def.b.fit; else if (def.a.fit) o.fit = def.a.fit;
    return o;
  }
  // Adds the per-vertex muscle glow (attribute glowc) as emissive light on any material
  function withGlow(m, k) {
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 glowc;\nvarying vec3 vGlow;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glowc;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vGlow * ' + k.toFixed(2) + ';');
    };
    return m;
  }
  let toonRamp = null;
  function rampTex() {
    if (toonRamp) return toonRamp;
    const d = new Uint8Array([52, 128, 200, 255]);
    toonRamp = new T.DataTexture(d, 4, 1, T.RedFormat); toonRamp.minFilter = toonRamp.magFilter = T.NearestFilter; toonRamp.needsUpdate = true;
    return toonRamp;
  }
  // Ink outline: a slightly inflated back-facing copy of each part, drawn dark
  let inkMat = null;
  function ink() {
    if (inkMat) return inkMat;
    inkMat = new T.MeshBasicMaterial({ color: 0x0e0b0a, side: T.BackSide });
    inkMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * 0.95;'); };
    return inkMat;
  }
  function build(id) {
    const style = figStyle();
    const skey = style + '|' + id;
    if (scenes[skey]) return scenes[skey];
    const def = getDef(id);
    const tg = {}; // v3.4: no muscle glow on the moving figure; the Target tab's front/back map shows what's worked
    const scene = new T.Scene();
    const M3 = modelOf(style), j3 = !!M3; // falls back to the drawn Jake (or Basic male) if the model didn't load
    const basic = BASIC[style] || (style === 'custom' && !j3 ? BASIC.male : null);
    const jake = style === 'jake' || style === 'jake3d' || !!basic; // the drawn look: toon shading and ink lines
    const PAL = basic || JAKE;
    const mat = withGlow(jake ? new T.MeshToonMaterial({ vertexColors: true, gradientMap: rampTex() }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.08 }), jake ? 0.55 : 0.75);
    const dark = new T.MeshStandardMaterial({ color: 0x2b3138, roughness: 0.55, metalness: 0.3 });
    const pad = new T.MeshStandardMaterial({ color: 0x23282e, roughness: 0.7, metalness: 0.1 });
    const steel = new T.MeshStandardMaterial({ color: 0xa3acb6, roughness: 0.28, metalness: 0.85 });
    const iron = new T.MeshStandardMaterial({ color: 0x1d2227, roughness: 0.45, metalness: 0.5 });
    // the 3D model gets neutral light (the blue sky/rim light suited the grey mannequin but tinted his clothes blue)
    // v3.4: brighter, more frontal light on the model (he read dim: black shorts on a dark background, mostly side-lit)
    if (j3) { // v3.5: one very soft, neutral top light; mostly even sky light so highlights and shadows sit close together
      scene.add(new T.HemisphereLight(0xffffff, 0xb0b0b0, 2.5));
      const top = new T.DirectionalLight(0xffffff, 0.8); top.position.set(20, 300, 50); scene.add(top);
      const front = new T.DirectionalLight(0xffffff, 0.35); front.position.set(80, 60, 200); scene.add(front);
    } else {
      scene.add(new T.HemisphereLight(0xdde7ff, 0x15181c, 1.1));
      const key = new T.DirectionalLight(0xffffff, 2.6); key.position.set(80, 160, 140); scene.add(key);
      const rim = new T.DirectionalLight(0x8fb0ff, 1.8); rim.position.set(-120, 60, -100); scene.add(rim);
      const fill = new T.DirectionalLight(0xffe2c8, 0.6); fill.position.set(60, -40, 120); scene.add(fill);
    }

    const torsoW = (t, front) => [0.66 * (front && t > 0.55 && t < 0.98 ? 1.14 : 1), 0.95 + 0.62 * sstep(0.22, 0.86, t)];
    // colours: grey everywhere (classic), or Jake's skin/clothes
    const C = jake ? {
      torso: (t) => (t > 0.965 ? PAL.skin : PAL.tank), skin: () => PAL.skin,
      th: (t) => (PAL.legs || t < 0.58 ? PAL.shorts : PAL.skin), shorts: () => PAL.shorts, shoe: () => PAL.shoe, sock: () => PAL.sock,
      sh: () => (PAL.legs ? PAL.shorts : PAL.skin),
      head: (x, y) => (y > (PAL.long ? 0.2 : 0.3) || (x < (PAL.long ? -0.1 : -0.25) && y > (PAL.long ? -0.7 : -0.35)) ? PAL.hair : PAL.skin),
    } : {};
    const DS = PAL.slim || 1; // shoulder size
    const TK = jake ? 0.55 : null; // on clothes/skin the red tints less; the glow does the work
    const G = {
      torso: partGeom('torso', tg, torsoW, C.torso, TK), neck: partGeom('neck', tg, null, C.skin, TK), ua: partGeom('ua', tg, null, C.skin, TK), fa: partGeom('fa', tg, null, C.skin, TK),
      th: partGeom('th', tg, null, C.th, TK), sh: partGeom('sh', tg, null, C.sh, TK),
      delt: blobGeom(9 * DS, 8.6 * DS, 8.8 * DS, tint(tg.delts), null, C.skin, TK), elbow: blobGeom(4.5, 4.5, 4.5, null, null, C.skin), knee: blobGeom(5.4, 5.4, 5.4, null, null, C.sh || C.skin),
      pelvis: blobGeom(11.5, 10, 15, tint(tg.glutes), (x, y) => sstep(0.05, -0.45, x) * sstep(0.5, -0.1, y), C.shorts, TK),
      head: blobGeom(7.4, 9, 7.2, null, null, C.head), chin: blobGeom(4.6, 4.2, 5.4, null, null, C.skin), hand: blobGeom(3.3, 4.8, 2.4, null, null, C.skin), thumb: blobGeom(1.4, 2.6, 1.4, null, null, C.skin),
      foot: blobGeom(3.2, 8.6, 4.1, null, null, C.shoe),
      hipj: blobGeom(9.6, 9.6, 9.6, tint(tg.glutes), (x) => sstep(0.1, -0.5, x) * 0.9, C.shorts, TK), ankle: blobGeom(3.3, 3.3, 3.3, null, null, C.sock),
    };
    const rig = new T.Group(); scene.add(rig);
    const M = (g, m, parent) => { const o = new T.Mesh(g, m || mat); (parent || rig).add(o); if (jake) o.add(new T.Mesh(g, ink())); return o; };
    const P = {
      torso: M(G.torso), pelvis: M(G.pelvis), neck: M(G.neck), head: M(G.head), chin: M(G.chin),
      ua: [M(G.ua), M(G.ua)], fa: [M(G.fa), M(G.fa)], th: [M(G.th), M(G.th)], sh: [M(G.sh), M(G.sh)],
      delt: [M(G.delt), M(G.delt)], elbow: [M(G.elbow), M(G.elbow)], knee: [M(G.knee), M(G.knee)],
      foot: [M(G.foot), M(G.foot)], hipj: [M(G.hipj), M(G.hipj)], ankle: [M(G.ankle), M(G.ankle)],
    };
    { // hands with fingers, closed around whatever is held
      const grip = gripFor(id, def);
      const hm = j3 ? new T.MeshStandardMaterial({ color: 0xc69a80, roughness: 0.9 }) : jake ? new T.MeshToonMaterial({ color: PAL.skin, gradientMap: rampTex() }) : new T.MeshStandardMaterial({ color: BASE, roughness: 0.36, metalness: 0.08 });
      const closed = grip !== 'open', flat = plantedHands(def);
      const hands = [makeHand(hm, closed && !flat[0]), makeHand(hm, closed && !flat[1])];
      P.flat = flat;
      const HS = 1.65; // real-hand size against the forearm
      // makeHand builds a LEFT hand (palm +X, fingers +Y, thumb +Z = X×Y). Side 0 is the body's right, so that one is mirrored.
      hands[0].scale.set(HS, HS, -HS); hands[1].scale.set(HS, HS, HS); // v3.5: was mirrored on the wrong side, so every thumb pointed backwards
      hands.forEach((hg) => { rig.add(hg); if (jake && !j3) { const ms = []; hg.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => o.add(new T.Mesh(o.geometry, ink()))); } });
      P.hand = hands; P.grip = grip;
    }
    let j3s = null;
    if (j3 && M3.custom) { // v4.6: "Make your own": its own dressed material (and face), with the same dual-quaternion skinning
      const root = M3.SU.clone(M3.scene); scene.add(root); root.updateMatrixWorld(true);
      let sm = null; root.traverse((o) => { if (o.isSkinnedMesh && !sm) sm = o; });
      root.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        o.frustumCulled = false; M3.keep.add(o.geometry); o.onBeforeRender = dqRender;
        [].concat(o.material).forEach((m) => {
        if (!m.userData.dq) {
          const b = m.onBeforeCompile, k = m.customProgramCacheKey;
          m.onBeforeCompile = function (sh, r) { if (b) b.call(this, sh, r); dqPatch(sh); };
          m.customProgramCacheKey = function () { return (k ? k.call(this) : '') + '-dq'; };
          m.userData.dq = 1; m.needsUpdate = true;
        }
        M3.keep.add(m); if (m.map) M3.keep.add(m.map); if (m.normalMap) M3.keep.add(m.normalMap);
        const fp = m.userData.faceU && m.userData.faceU.facePhoto.value; if (fp) M3.keep.add(fp); // the face pictures go when the character does
        });
      });
      const bones = {}; sm.skeleton.bones.forEach((b) => { b.matrixWorldAutoUpdate = false; bones[b.name] = b; });
      j3s = { root, sm, bones, M: M3 };
      Object.keys(P).forEach((k) => { if (k !== 'hand' && k !== 'grip') [].concat(P[k]).forEach((o) => { o.visible = false; }); });
      if (M3.fingers) {
        const one = def.hold === 'db1' || def.hold === 'kb1';
        P.real = [0, 1].map((i) => (P.flat[i] ? 'flat' : one && i === 1 && def.freeHand ? def.freeHand : P.grip === 'open' || (one && i === 1) ? 'open' : 'fist'));
        P.hand.forEach((o) => { o.visible = false; });
      } else if (M3.skinTone != null) { // v4.8: no fingers in the file: the app's own gripping hands, in the figure's skin tone
        P.hand.forEach((h) => h.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.color) o.material.color.set(M3.skinTone); } }));
      }
    } else if (j3) { // the real model: a skinned copy for this scene, clean (no glow)
      const root = J3.SU.clone(J3.scene); scene.add(root); root.updateMatrixWorld(true);
      let sm = null; root.traverse((o) => { if (o.isSkinnedMesh && !sm) sm = o; });
      sm.frustumCulled = false;
      // v4.1.1: every scene shares one set of skin materials, so his big textures go to the graphics chip once (they used to reload for every picture)
      if (!J3.mats) { J3.mats = {}; J3.keep = new Set(); }
      const mm = J3.mats[sm.name] || (J3.mats[sm.name] = new T.MeshStandardMaterial({ map: sm.material.map, roughness: 0.95, metalness: 0 }));
      mm.onBeforeCompile = (sh) => { // the texture has strong, reddish shading painted into the skin: flatten it (lift darks, soften reds)
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float palm;\nvarying float vPalm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPalm = palm;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPalm;').replace('#include <map_fragment>', '#include <map_fragment>\n  { vec3 c = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.78)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); float red = smoothstep(0.02, 0.18, c.r - c.b) * smoothstep(0.0, 0.1, c.r - c.g); c = mix(c, vec3(l) * vec3(1.18, 0.98, 0.84), 0.4 * red);'
          + ' vec3 skin = vec3(0.80, 0.60, 0.49) * (0.82 + 0.45 * smoothstep(0.08, 0.5, l)); c = mix(c, skin, 0.85 * vPalm * smoothstep(0.55, 0.3, l)); diffuseColor.rgb = c; }'); // v3.6: palms / inner forearms up to skin tone
      };
      { const base = mm.onBeforeCompile; mm.onBeforeCompile = function (sh) { base(sh); dqPatch(sh); }; }
      sm.material = mm;
      root.traverse((o) => { if (o.isSkinnedMesh && o !== sm) { let hm = J3.mats[o.name]; if (!hm) { hm = J3.mats[o.name] = mm.clone(); hm.map = o.material.map; hm.onBeforeCompile = mm.onBeforeCompile; } o.material = hm; o.frustumCulled = false; } }); // his head is its own part with its own texture
      root.traverse((o) => { if (o.isSkinnedMesh) { J3.keep.add(o.geometry); J3.keep.add(o.material); o.onBeforeRender = dqRender; } });
      const bones = {}; sm.skeleton.bones.forEach((b) => { b.matrixWorldAutoUpdate = false; bones[b.name] = b; });
      j3s = { root, sm, bones, M: J3 };
      Object.keys(P).forEach((k) => { if (k !== 'hand' && k !== 'grip') [].concat(P[k]).forEach((o) => { o.visible = false; }); });
      if (J3.fingers) { // v3.6: his own hands instead of the primitive ones
        const one = def.hold === 'db1' || def.hold === 'kb1'; // the free hand of a one-arm lift is empty
        P.real = [0, 1].map((i) => (P.flat[i] ? 'flat' : one && i === 1 && def.freeHand ? def.freeHand : P.grip === 'open' || (one && i === 1) ? 'open' : 'fist'));
        P.hand.forEach((o) => { o.visible = false; });
      }
    }
    if (jake && !j3) { // face: eyes, brows, nose, the mustache
      const fm = new T.MeshToonMaterial({ color: PAL.hair, gradientMap: rampTex() });
      const em = new T.MeshToonMaterial({ color: PAL.eye || PAL.hair, gradientMap: rampTex() });
      const nm = withGlow(new T.MeshToonMaterial({ color: PAL.skin, gradientMap: rampTex() }), 0);
      const sg = (r) => new T.SphereGeometry(r, 12, 10);
      P.face = {
        eye0: new T.Mesh(sg(1.05), em), eye1: new T.Mesh(sg(1.05), em),
        brow0: new T.Mesh(new T.CapsuleGeometry(0.55, 2.4, 4, 8), fm), brow1: new T.Mesh(new T.CapsuleGeometry(0.55, 2.4, 4, 8), fm),
        nose: new T.Mesh(sg(1.25), nm), stache: new T.Mesh(new T.CapsuleGeometry(1.05, 4.6, 4, 10), fm),
      };
      if (PAL.clean) { P.face.stache.visible = false; P.face.brow0.scale.set(0.8, 1, 0.8); P.face.brow1.scale.set(0.8, 1, 0.8); }
      if (PAL.long) { const pt = new T.Mesh(new T.CapsuleGeometry(2.6, 9, 6, 12), fm); pt.add(new T.Mesh(pt.geometry, ink())); P.face.tail = pt; }
      Object.values(P.face).forEach((m) => rig.add(m));
    }
    // ---- hidden "honest" mode: a small dangling part on a spring (hero view only) ----
    let honest = null;
    if (honestOn() && !basic) {
      const skin = j3 ? new T.MeshStandardMaterial({ color: 0xc4845e, roughness: 0.8 }) : jake ? new T.MeshToonMaterial({ color: PAL.skin, gradientMap: rampTex() }) : new T.MeshStandardMaterial({ color: BASE, roughness: 0.36, metalness: 0.08 });
      const shaft = new T.Mesh(new T.BufferGeometry(), skin);
      const tipM = new T.Mesh(new T.SphereGeometry(2.75, 18, 14), skin);
      const b0 = new T.Mesh(new T.SphereGeometry(2.9, 16, 12), skin), b1 = new T.Mesh(new T.SphereGeometry(2.9, 16, 12), skin);
      rig.add(shaft); rig.add(tipM); rig.add(b0); rig.add(b1);
      if (jake && !j3) [shaft, tipM, b0, b1].forEach((m) => m.add(new T.Mesh(m.geometry, ink())));
      honest = { shaft, tipM, b0, b1, pts: null, prev: null, all: [shaft, tipM, b0, b1] };
      if (id === 'hammer_curl') { // v3.7 joke: a full stream, and a puddle that keeps growing into a pond
        const pee = new T.MeshStandardMaterial({ color: 0xf0cf2e, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.82 });
        const stream = new T.Mesh(new T.BufferGeometry(), pee);
        const pond = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshStandardMaterial({ color: 0xe3c22a, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.7, depthWrite: false }));
        pond.rotation.x = -Math.PI / 2; pond.visible = false;
        scene.add(stream); scene.add(pond);
        Object.assign(honest, { stream, pond, t0: performance.now(), pc: null });
        honest.all.push(stream, pond);
      }
    }
    // ---- equipment ----
    const props = { hold: [], extents: [] };
    const box = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m || dark); o.position.set(x, -y, z || 0); scene.add(o); props.extents.push([x - w / 2, y - h / 2], [x + w / 2, y + h / 2]); return o; };
    const cyl = (r, l, m, seg) => new T.Mesh(new T.CylinderGeometry(r, r, l, seg || 16), m);
    const A = solve3(def, poseAt(def, 0)), B = solve3(def, poseAt(def, 1));
    const auto = (spec) => { // a surface placed under a joint at pose a or b
      const src = spec.pose === 'b' ? B : A, j = src.J[spec.at];
      return { x: j.x + (spec.dx || 0), top: spec.top != null ? spec.top : j.y + (PAD[spec.at] || 0) };
    };
    const flatBench = (x0, x1, top, zc = 0, depth = 26) => { box(x1 - x0, 7, depth, (x0 + x1) / 2, top + 3.5, zc, pad); const legH = FLOOR - top - 7; for (const x of [x0 + 10, x1 - 10]) box(5, legH, Math.min(20, depth - 6), x, top + 7 + legH / 2, zc, iron); };
    if (def.bench) {
      const b = def.bench.at ? (() => { const a = auto(def.bench); const w = def.bench.w || 90; const x0 = a.x - (def.bench.side === 'right' ? 10 : w - 10); return { x0, x1: x0 + w, top: a.top }; })() : def.bench;
      // v3.5: a hand resting on the bench is really on its pad (the pad used to sit at the centre line, so a side hand hung off it)
      let zc = 0, depth = 26; const at = def.bench.at;
      if (at && /^hand[01]$/.test(at)) { const h = A.J[at], o = A.J[at === 'hand0' ? 'hand1' : 'hand0']; if (Math.abs(o.y - h.y) < 2) depth = Math.max(26, 2 * Math.max(Math.abs(h.z), Math.abs(o.z)) + 14); else { zc = h.z; depth = 28; } }
      flatBench(b.x0, b.x1, b.top, zc, depth);
    }
    if (def.incline) { // seat plus a tilted back pad
      const c = def.incline, seatTop = c.seat || 152;
      flatBench(c.x - 10, c.x + 34, seatTop);
      const ang = c.angle, len = 74;
      const back = new T.Mesh(new T.BoxGeometry(len, 7, 26), pad);
      const cx = c.x - 6 - (Math.cos(R(ang)) * len) / 2 * (c.dir || 1), cy = seatTop - (Math.sin(R(ang)) * len) / 2;
      back.position.set(cx, -cy, 0); back.rotation.z = -(c.dir || 1) * R(ang); scene.add(back);
      props.extents.push([cx - len / 2, cy - 30], [cx + len / 2, cy + 30]);
    }
    if (def.chestPad) { // incline pad under the chest, parallel to the torso
      const j = A.J, fr = solve3(def, poseAt(def, 0)).F.torso;
      const mid = add(add(j.hip, sub(j.sho, j.hip), 0.55), fr, 16);
      const ang = Math.atan2(j.sho.y - j.hip.y, j.sho.x - j.hip.x);
      const padM = new T.Mesh(new T.BoxGeometry(62, 7, 26), pad); padM.position.copy(new T.Vector3(mid.x, -mid.y, 0)); padM.rotation.z = -ang; scene.add(padM);
      const leg = new T.Mesh(new T.BoxGeometry(5, FLOOR - mid.y, 18), iron); leg.position.set(mid.x + 6, -(mid.y + FLOOR) / 2, 0); scene.add(leg);
    }
    if (def.box) { const b = def.box.at ? (() => { const a = auto(def.box); return { x0: a.x - 22, x1: a.x + 22, top: a.top }; })() : def.box; box(b.x1 - b.x0, FLOOR - b.top, 30, (b.x0 + b.x1) / 2, (b.top + FLOOR) / 2, 0, pad); }
    if (def.pullbar) { // overhead bar with two posts
      const y = A.J.mid.y, x = A.J.mid.x; // v3.5: the bar runs through the fists (it sat 2 units above them, so the hands only touched it)
      const bar = cyl(1.8, 96, steel); bar.rotation.x = Math.PI / 2; bar.position.set(x, -y, 0); scene.add(bar);
      for (const z of [-46, 46]) box(5, FLOOR - y + 6, 5, x, (y + FLOOR) / 2 - 3, z, iron);
    }
    if (def.dips) { const y = def.dips.y, x = A.J.mid.x; for (const z of [-26, 26]) { const b = cyl(2, 60, steel); b.rotation.z = Math.PI / 2; b.position.set(x + 8, -y, z); scene.add(b); box(4, FLOOR - y, 4, x - 18, (y + FLOOR) / 2, z, iron); box(4, FLOOR - y, 4, x + 34, (y + FLOOR) / 2, z, iron); } }
    if (def.machine) { // v4.3: a real machine instead of a plain bench: back pad, weight stack, plus the moving part
      const m = def.machine, hip = A.J.hip, seatTop = def.bench ? def.bench.top : 152;
      const stackX = m === 'legpress' ? hip.x - 58 : hip.x - 40;
      box(16, FLOOR - 46, 22, stackX, (46 + FLOOR) / 2, 0, iron); // weight stack tower
      box(10, 30, 18, stackX, 60, 0, new T.MeshStandardMaterial({ color: 0x5a636c, roughness: 0.6, metalness: 0.4 })); // the plates
      box(34, 5, 24, stackX + 10, 46, 0, iron); // top beam
      if (m !== 'legpress') box(7, 64, 30, hip.x - 16, seatTop - 30, 0, pad); // upright back pad
      if (m === 'legext') { props.roller = cyl(3.6, 34, pad, 18); props.roller.rotation.x = Math.PI / 2; scene.add(props.roller); const ax = A.J.knee0; box(5, 5, 40, ax.x + 2, ax.y + 3, 0, iron); }
      if (m === 'chest' || m === 'pecdeck') for (const z of [-34, 34]) box(4, FLOOR - (A.J.sho.y - 6), 4, hip.x - 6, (A.J.sho.y - 6 + FLOOR) / 2, z, iron); // side uprights the arms swing on
      if (m === 'legpress') { // sled plate at the feet, riding on two rails
        props.plate = new T.Mesh(new T.BoxGeometry(4, 36, 40), iron); scene.add(props.plate);
        const a0 = A.J.ankle0, b0 = B.J.ankle0, d = nrm(sub(b0, a0));
        for (const z of [-24, 24]) { const r = cyl(1.6, len3(sub(b0, a0)) + 40, steel, 10); place(r, add(add(a0, d, -10), v3(0, 14, z)), add(add(b0, d, 30), v3(0, 14, z))); scene.add(r); }
      }
    }
    if (def.mat) { const m = new T.Mesh(new T.BoxGeometry(def.mat[1] - def.mat[0], 1.2, 46), new T.MeshStandardMaterial({ color: 0x2c3a42, roughness: 0.9 })); m.position.set((def.mat[0] + def.mat[1]) / 2, -FLOOR + 0.6, 0); scene.add(m); }
    // handles: hands together share one handle; hands apart get one each (both, if the arms move as a pair)
    const symArms = ['a', 'b'].every((k) => !def[k] || ((!def[k].ua || def[k].ua[0] === def[k].ua[1]) && (!def[k].abd || def[k].abd[0] === def[k].abd[1])));
    const sepHandles = def.hold === 'handle' && def.handsZ == null;
    const twoCables = sepHandles && symArms && def.cable && def.cable[2];
    const strand = (r, m) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), m); scene.add(o); return o; };
    if (def.cable) {
      const c = def.cable;
      for (const cz of twoCables ? [c[2], -c[2]] : [c[2] || 0]) {
        // colX: a machine whose column stands away from its pulley (seated pulldown: column past the knees, an arm reaches back over the head)
        const colX = def.colX != null ? def.colX : c[0] + (c[0] < 100 ? -8 : 8);
        box(12, FLOOR - 4, 16, cz ? c[0] : colX, FLOOR / 2 + 2, cz ? cz + Math.sign(cz) * 8 : 0);
        if (def.colX != null && !cz) box(Math.abs(colX - c[0]) + 6, 6, 10, (colX + c[0]) / 2, c[1] - 4, 0);
        const pul = cyl(3.6, 3, steel, 20); pul.rotation.x = Math.PI / 2; pul.position.set(c[0], -c[1], cz); scene.add(pul);
      }
      props.cable = strand(0.55, steel);
      if (twoCables) props.cable2 = strand(0.55, steel);
    }
    const dumbbell = (vertical) => { const g = new T.Group(); const h = cyl(1.5, 13, steel, 12); h.rotation.x = Math.PI / 2; g.add(h); for (const z of [-6.5, 6.5]) { const p = cyl(6.2, 3.6, iron, 24); p.rotation.x = Math.PI / 2; p.position.z = z; g.add(p); } if (vertical) g.rotation.x = Math.PI / 2; scene.add(g); return g; };
    const kettlebell = () => { const g = new T.Group(); const b = new T.Mesh(new T.SphereGeometry(6.5, 24, 18), iron); b.position.y = -8; g.add(b); const hnd = new T.Mesh(new T.TorusGeometry(3.6, 1.1, 10, 24, Math.PI), iron); hnd.position.y = -2.4; g.add(hnd); scene.add(g); return g; };
    const barbell = (len, plateR) => { const g = new T.Group(); const b = cyl(1.4, len, steel, 12); b.rotation.x = Math.PI / 2; g.add(b); for (const z of [-(len / 2 - 8), len / 2 - 8]) { const p = cyl(plateR, 4.5, iron, 28); p.rotation.x = Math.PI / 2; p.position.z = z; g.add(p); } scene.add(g); return g; };
    const h = def.hold;
    if (h === 'db') props.hold = [dumbbell(), dumbbell()];
    else if (h === 'db1') props.hold = [dumbbell(), null];
    else if (h === 'kb') props.hold = [kettlebell(), kettlebell()];
    else if (h === 'kb1') props.hold = [kettlebell(), null];
    else if (h === 'goblet') props.mid = dumbbell(true);
    else if (h === 'kbmid') props.mid = kettlebell();
    else if (h === 'ball') { props.mid = new T.Mesh(new T.SphereGeometry(8.5, 28, 20), new T.MeshStandardMaterial({ color: 0x8a2f24, roughness: 0.85 })); scene.add(props.mid); } // medicine ball
    else if (h === 'bar') props.mid = barbell(112, 17);
    else if (h === 'cbar') props.mid = barbell(36, 0.01);
    else if (h === 'backbar') props.back = barbell(112, 17);
    else if (h === 'hipbar') props.hipbar = barbell(112, 17);
    else if (h === 'hipdb') props.hipdb = dumbbell();
    else if (h === 'landmine') { props.land = cyl(1.4, 1, steel, 10).translateY(0); props.land.geometry.translate(0, 0.5, 0); scene.add(props.land); const pl = cyl(17, 4.5, iron, 28); props.landPlate = pl; scene.add(pl); }
    else if (h === 'wheel') { const w = cyl(9, 5, iron, 30); w.rotation.x = Math.PI / 2; props.mid = w; scene.add(w); }
    if (h === 'rope') { // a knot on the cable, two strands running through the fists, a bead on each end
      const rm = new T.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.8 });
      const ball = (r) => { const o = new T.Mesh(new T.SphereGeometry(r, 12, 10), rm); scene.add(o); return o; };
      props.rope = { strands: [strand(1.3, rm), strand(1.3, rm)], knot: ball(2.3), ends: [ball(2), ball(2)] };
    }
    if (h === 'handle' && !sepHandles) { props.handle = cyl(1.6, 12, iron, 12); props.handle.rotation.x = Math.PI / 2; scene.add(props.handle); }
    if (sepHandles) { const hd = () => { const o = cyl(1.6, 11, iron, 12); scene.add(o); return o; }; props.hand2 = [hd(), symArms ? hd() : null]; }
    if (def.straps) { // v4.4: suspension trainer: two straps from one anchor overhead, a handle in each hand
      const sm = new T.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.8 }), hm2 = new T.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.5 });
      props.straps = [strand(0.9, sm), strand(0.9, sm), strand(1.7, hm2), strand(1.7, hm2)];
    }
    if (def.band) { const bm = new T.MeshStandardMaterial({ color: 0x3f7fd0, roughness: 0.7 }); props.band = [strand(1.1, bm), strand(1.1, bm), strand(1.1, bm)]; }
    // soft contact shadow
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const cx2 = cv.getContext('2d'); const gr = cx2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx2.fillStyle = gr; cx2.fillRect(0, 0, 64, 64);
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
    // framing box over the whole movement
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const k of [0, 0.5, 1]) { const S = solve3(def, poseAt(def, k)); for (const j of Object.values(S.J)) { x0 = Math.min(x0, j.x - 10); x1 = Math.max(x1, j.x + 10); y0 = Math.min(y0, j.y - 12); y1 = Math.max(y1, j.y + 10); } }
    for (const e of props.extents) { x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0]); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1]); }
    if (def.cable) { x0 = Math.min(x0, def.cable[0] - 6); x1 = Math.max(x1, def.cable[0] + 6); y0 = Math.min(y0, def.cable[1] - 6); }
    y1 = Math.max(y1, FLOOR + 4);
    if (def.hop) y0 -= def.hop; // room for the top of the jump
    shadow.scale.set(Math.max(60, x1 - x0) * 0.9, 48, 1); shadow.position.set((x0 + x1) / 2, -FLOOR + 0.2, 0);
    const autoView = [x0, y0, x1 - x0, y1 - y0];
    const s = { id, key: skey, style, def, scene, P, props, honest, j3: j3s, view: def.view || autoView, mini: def.mini || autoView };
    scenes[skey] = s;
    return s;
  }

  // Place a bone-shaped part from A to B (svg-style coords). `fr` is the direction its front should face.
  const W3 = (q) => new T.Vector3(q.x, -q.y, q.z);
  function place(o, a, b, fr, sign) {
    const A = W3(a), B = W3(b);
    const y = new T.Vector3().subVectors(B, A);
    const L2 = y.length() || 1; y.divideScalar(L2);
    let x = fr ? new T.Vector3(fr.x, -fr.y, fr.z).multiplyScalar(sign || 1) : new T.Vector3(1, 0, 0);
    x.addScaledVector(y, -x.dot(y));
    if (x.lengthSq() < 1e-4) { x = new T.Vector3(0, 0, 1).cross(y); if (x.lengthSq() < 1e-4) x = new T.Vector3(1, 0, 0); }
    x.normalize();
    const z = new T.Vector3().crossVectors(x, y).normalize();
    o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
    o.position.copy(A);
    return y;
  }
  const blob = (o, at, dirFrom, dirTo, fr) => { if (dirFrom) place(o, dirFrom, dirTo, fr, 1); o.position.copy(W3(at)); };
  function pose(s, k) {
    const { def, P, props } = s;
    const { J, F, heel } = solve3(def, typeof k === 'object' ? k : poseAt(def, k));
    s.headAt = J.head; s.headTo = F.head; // where the zoom dial closes in
    const tdir = nrm(sub(J.sho, J.hip));
    place(P.torso, J.hip, J.sho, F.torso, 1);
    blob(P.pelvis, add(J.hip, tdir, 2), J.hip, J.sho, F.torso);
    place(P.neck, add(J.sho, tdir, -3), J.neck, F.head, 1);
    blob(P.head, J.head, J.neck, J.head, F.head);
    const hdir = nrm(sub(J.head, J.neck));
    blob(P.chin, add(add(J.head, hdir, -4.2), F.head, 2.6), J.neck, J.head, F.head);
    if (P.face) {
      const fw = nrm(F.head), sd = nrm(cross(hdir, fw));
      const at = (f, u, sdd) => W3(add(add(add(J.head, fw, f), hdir, u), sd, sdd));
      P.face.eye0.position.copy(at(6.7, 1.6, 2.6)); P.face.eye1.position.copy(at(6.7, 1.6, -2.6));
      [['brow0', 2.7], ['brow1', -2.7]].forEach(([k, z]) => { const m = P.face[k]; place(m, add(add(add(J.head, fw, 6.9), hdir, 3.4), sd, z - 1.4), add(add(add(J.head, fw, 6.9), hdir, 3.0), sd, z + 1.4)); m.position.copy(at(6.9, 3.2, z)); });
      P.face.nose.position.copy(at(7.6, -0.4, 0));
      place(P.face.stache, add(add(add(J.head, fw, 7.3), hdir, -2.7), sd, -2.4), add(add(add(J.head, fw, 7.3), hdir, -2.7), sd, 2.4));
      P.face.stache.position.copy(at(7.3, -2.7, 0));
      if (P.face.tail) { // ponytail: from the back of the head, hanging along the neck
        const a = add(add(J.head, fw, -6.6), hdir, 3.2), b = add(add(J.head, fw, -8.4), hdir, -9.5);
        place(P.face.tail, a, b); P.face.tail.position.copy(W3(add(add(J.head, fw, -7.5), hdir, -3.2)));
      }
    }
    for (let i = 0; i < 2; i++) {
      const sho = J['sho' + i], elb = J['elb' + i], hand = J['hand' + i];
      place(P.ua[i], sho, elb, F['ua' + i], -1);
      const ud = nrm(sub(elb, sho));
      blob(P.delt[i], add(sho, ud, 2.5), sho, elb, F['ua' + i]);
      blob(P.elbow[i], elb);
      place(P.fa[i], elb, hand, F['fa' + i], -1);
      const fd = nrm(sub(hand, elb));
      { // hand frame: Y along the forearm, X out of the palm (by grip), Z across (thumb side)
        const ff = F['fa' + i];
        const mid = nrm(cross(fd, ff)); // points toward the body's midline for the near hand
        let palm = P.grip === 'under' ? ff : P.grip === 'over' ? v3(-ff.x, -ff.y, -ff.z) : P.grip === 'neutral' ? (i === 0 ? mid : v3(-mid.x, -mid.y, -mid.z)) : v3(-ff.x, -ff.y, -ff.z);
        if (P.grip === 'open') palm = nrm(add(palm, fd, -0.2));
        const Yw = new T.Vector3(fd.x, -fd.y, fd.z).normalize();
        const Xw = new T.Vector3(palm.x, -palm.y, palm.z); Xw.addScaledVector(Yw, -Xw.dot(Yw)).normalize();
        let Zw = new T.Vector3().crossVectors(Xw, Yw).normalize();
        const hgp = P.hand[i];
        hgp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(Xw, Yw, Zw));
        // the fist (grip centre) sits on the hand joint, where the bar or handle is
        const HS = 1.65, gx = P.grip === 'open' ? 0.2 : 1.5, gy = P.grip === 'open' ? 3.4 : 4.9;
        hgp.position.copy(W3(add(add(hand, fd, -gy * HS), palm, -gx * HS)));
        if (P.flat && P.flat[i]) { // planted: palm flat on the surface, fingers pointing the way the head points, wrist where the forearm ends
          let fw = v3(tdir.x, 0, tdir.z); if (len3(fw) < 0.2) fw = v3(F.torso.x, 0, F.torso.z); fw = nrm(fw);
          const Yf = new T.Vector3(fw.x, 0, fw.z).normalize(), Xf = new T.Vector3(0, -1, 0), Zf = new T.Vector3().crossVectors(Xf, Yf).normalize();
          hgp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(Xf, Yf, Zf));
          hgp.position.copy(W3(add(hand, v3(0, FLAT_DROP, 0))));
          (s.hf || (s.hf = []))[i] = [Xf, Yf, Zf];
        } else (s.hf || (s.hf = []))[i] = [Xw, Yw, Zw];
        (s.gz || (s.gz = []))[i] = Zw.clone(); // grip axis: whatever the hand holds runs across the palm
        if (props.hand2 && props.hand2[i]) { props.hand2[i].quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), Zw); props.hand2[i].position.copy(W3(hand)); }
      }
      const hj = J['hipj' + i], knee = J['knee' + i], ank = J['ankle' + i];
      place(P.th[i], hj, knee, F['th' + i], -1);
      blob(P.hipj[i], add(hj, tdir, 1.5), J.hip, J.sho, F.torso);
      blob(P.knee[i], knee);
      place(P.sh[i], knee, ank, F['sh' + i], -1);
      blob(P.ankle[i], ank);
      let fdir = F['foot' + i];
      if (heel) { const ph = Math.asin(Math.min(1, heel / 8.5)); fdir = nrm(v3(fdir.x * Math.cos(ph), Math.sin(ph), fdir.z * Math.cos(ph))); } // heels lift, toes stay planted
      const toe = add(ank, fdir, 9);
      place(P.foot[i], ank, toe, v3(0, -1, 0), 1);
      P.foot[i].position.copy(W3(add(add(ank, fdir, 4.6), nrm(sub(ank, knee)), 2.2)));
      if (props.hold[i]) {
        const g = props.hold[i];
        g.position.copy(W3(hand));
        if (def.hold === 'kb' || def.hold === 'kb1') g.quaternion.identity(); else g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), s.gz[i]); // v3.4: dumbbell handle in line with the grip (was always side-to-side)
      }
    }
    if (s.honest) {
      // A chain of 8 points on springs (Verlet): gravity pulls each one, the base leads and the rest lags,
      // a little bending stiffness keeps it a curve rather than a rope. ~23 units ≈ 9 in at this scale.
      const H = s.honest, N = 8, SEG = 23 / (N - 1), G = 981 / 3600;
      const A = add(J.hip, F.torso, 9.5); const A2 = add(A, tdir, -7.5);
      const baseDir = nrm(add(add(F.torso, tdir, -0.6), v3(0, 0.5, 0)));
      if (!H.pts) {
        H.pts = []; for (let i = 0; i < N; i++) H.pts.push(add(A2, nrm(add(baseDir, v3(0, i * 0.35, 0))), i * SEG));
        H.prev = H.pts.map((q) => v3(q.x, q.y, q.z));
      }
      const P2 = H.pts, PV = H.prev;
      P2[0] = A2; PV[0] = A2;
      for (let i = 1; i < N; i++) {
        const q = P2[i], vel = v3((q.x - PV[i].x) * 0.965, (q.y - PV[i].y) * 0.965, (q.z - PV[i].z) * 0.965);
        PV[i] = v3(q.x, q.y, q.z);
        P2[i] = v3(q.x + vel.x, q.y + vel.y + G, q.z + vel.z);
      }
      for (let it = 0; it < 6; it++) {
        // the first link stays fairly firm at the base
        const t1 = add(P2[0], baseDir, SEG);
        P2[1] = add(P2[1], sub(t1, P2[1]), 0.45);
        for (let i = 1; i < N; i++) {
          const d = sub(P2[i], P2[i - 1]), l = len3(d) || 1;
          P2[i] = add(P2[i - 1], d, SEG / l);
          if (i >= 2) { // gentle bending stiffness
            const dir = nrm(sub(P2[i - 1], P2[i - 2]));
            const want = add(P2[i - 1], dir, SEG);
            P2[i] = add(P2[i], sub(want, P2[i]), 0.06);
          }
          // never swing back into the body
          const rel = dot(sub(P2[i], A), F.torso);
          if (rel < 1.5) P2[i] = add(P2[i], F.torso, 1.5 - rel);
        }
      }
      const curve = new T.CatmullRomCurve3(P2.map(W3));
      const g = new T.TubeGeometry(curve, 28, 2.4, 12, false);
      H.shaft.geometry.dispose(); H.shaft.geometry = g;
      H.shaft.children.forEach((c) => (c.geometry = g));
      H.tipM.position.copy(W3(P2[N - 1]));
      const d0 = nrm(sub(P2[2], P2[0]));
      const side = nrm(cross(d0, F.torso));
      const hang = add(add(A2, v3(0, 1, 0), 3.2), F.torso, -0.5);
      H.b0.position.copy(W3(add(hang, side, 2.4))); H.b1.position.copy(W3(add(hang, side, -2.4)));
      if (H.stream) {
        // ballistic arc from the tip (svg coords, y down): ~10 ft/s out, real gravity, lands on the floor
        const tip = P2[N - 1], sec = (performance.now() - H.t0) / 1000;
        const out = nrm(add(add(nrm(sub(tip, P2[N - 2])), F.torso, 1.6), v3(0, -0.35, 0)));
        const spd = 250 + 18 * Math.sin(sec * 7) + 10 * Math.sin(sec * 17), GR = 1000;
        const arc = [];
        for (let t = 0; t < 1.2; t += 0.02) {
          const q = v3(tip.x + out.x * spd * t, tip.y + out.y * spd * t + 0.5 * GR * t * t, tip.z + out.z * spd * t);
          if (q.y >= FLOOR) { const pr = arc[arc.length - 1] || tip, f = (FLOOR - pr.y) / ((q.y - pr.y) || 1); arc.push(v3(pr.x + (q.x - pr.x) * f, FLOOR, pr.z + (q.z - pr.z) * f)); break; }
          arc.push(q);
        }
        if (arc.length < 2) arc.push(v3(tip.x, FLOOR, tip.z));
        const sg2 = new T.TubeGeometry(new T.CatmullRomCurve3([tip, ...arc].map(W3)), 40, 1.15, 10, false);
        H.stream.geometry.dispose(); H.stream.geometry = sg2;
        const land = arc[arc.length - 1];
        if (!H.pc) H.pc = land;
        const r = Math.min(190, 2.5 + 9 * Math.sqrt(sec)); // ~70 after a minute, a pond after a few
        H.pond.visible = true; H.pond.scale.set(r * 1.25, r, 1);
        H.pond.position.set(H.pc.x + r * 0.15, -FLOOR + 0.35, H.pc.z);
      }
    }
    if (s.j3) poseJ3(s, J, F, heel);
    if (props.mid) props.mid.position.copy(W3(add(J.mid, nrm(sub(J.hand0, J.elb0)), def.hold === 'wheel' ? 4 : 0)));
    if (props.back) props.back.position.copy(W3(add(add(J.sho, nrm(sub(J.sho, J.hip)), 2), F.torso, -9)));
    if (props.hipbar) props.hipbar.position.copy(W3(add(J.hip, F.torso, 13)));
    if (props.hipdb) props.hipdb.position.copy(W3(add(J.hip, F.torso, 14)));
    if (props.handle) props.handle.position.copy(W3(J.mid));
    if (props.roller) { const lx = def.machine === 'legext'; props.roller.position.copy(W3(v3((J.ankle0.x + J.ankle1.x) / 2 + (lx ? 3 : -3), (J.ankle0.y + J.ankle1.y) / 2 + (lx ? -1 : 1), 0))); } // shin pad: in front for extensions, behind for curls
    if (props.plate) { const am = v3((J.ankle0.x + J.ankle1.x) / 2, (J.ankle0.y + J.ankle1.y) / 2, 0), d = nrm(sub(am, J.hip)), c = add(am, d, 5); props.plate.position.copy(W3(c)); props.plate.rotation.z = Math.atan2(-d.y, d.x); }
    if (props.land) { const piv = v3(def.landPivot ? def.landPivot[0] : 20, FLOOR - 2, 0); const tip = add(J.hand0, nrm(sub(J.hand0, J.elb0)), 2); place(props.land, piv, tip); props.land.scale.set(1, len3(sub(tip, piv)), 1); const d = nrm(sub(tip, piv)); props.landPlate.position.copy(W3(add(piv, d, 10))); place(props.landPlate, add(piv, d, 8), add(piv, d, 12)); props.landPlate.position.copy(W3(add(piv, d, 10))); }
    const seg = (o, a, b) => { place(o, a, b); o.scale.set(1, Math.max(0.01, len3(sub(b, a))), 1); };
    let knot = null;
    if (props.rope) { // the knot sits a little up the cable from the hands; each strand runs from it through a fist
      const R = props.rope, c = def.cable, A = c ? v3(c[0], c[1], c[2] || 0) : add(J.mid, v3(0, -20, 0));
      knot = add(J.mid, nrm(sub(A, J.mid)), 9 + 0.25 * len3(sub(J.hand0, J.hand1))); // hands spread wide → the rope opens into a V
      R.knot.position.copy(W3(knot));
      [J.hand0, J.hand1].forEach((hd, i) => { const end = add(hd, nrm(sub(hd, knot)), 4); seg(R.strands[i], knot, end); R.ends[i].position.copy(W3(end)); });
    }
    if (props.straps) {
      const A = v3(def.straps.x, def.straps.y, 0);
      [0, 1].forEach((i) => { const h = J['hand' + i], sg = i === 0 ? 1 : -1; seg(props.straps[i], A, add(h, v3(0, -2.5, 0))); seg(props.straps[2 + i], add(h, v3(0, 0, -5.5 * sg)), add(h, v3(0, 0, 5.5 * sg))); });
    }
    if (props.band) { // loop band: from one hand, around the upper back, to the other
      if (def.band === 'hands') { // held straight between the hands (pull-apart)
        const m0 = { x: J.hand0.x * 2 / 3 + J.hand1.x / 3, y: J.hand0.y * 2 / 3 + J.hand1.y / 3, z: J.hand0.z * 2 / 3 + J.hand1.z / 3 }, m1 = { x: J.hand0.x / 3 + J.hand1.x * 2 / 3, y: J.hand0.y / 3 + J.hand1.y * 2 / 3, z: J.hand0.z / 3 + J.hand1.z * 2 / 3 };
        seg(props.band[0], J.hand0, m0); seg(props.band[1], m0, m1); seg(props.band[2], m1, J.hand1);
      } else if (def.band === 'feet') { // v4.4: looped under the soles (standing curl) or round the feet (seated row), up to each hand
        const sole = (i) => add(J['ankle' + i], nrm(sub(J['ankle' + i], J['knee' + i])), 6.5);
        const f0 = sole(0), f1 = sole(1);
        seg(props.band[0], J.hand0, f0); seg(props.band[1], f0, f1); seg(props.band[2], f1, J.hand1);
      } else {
      const b0 = add(add(J.sho0, F.torso, -9), tdir, -4), b1 = add(add(J.sho1, F.torso, -9), tdir, -4);
      seg(props.band[0], J.hand0, b0); seg(props.band[1], b0, b1); seg(props.band[2], b1, J.hand1);
      }
    }
    if (props.cable) {
      const c = def.cable, A = v3(c[0], c[1], c[2] || 0);
      const to = def.cableTo || 'hand0';
      let Hh = knot || (to === 'kneeback' ? add(J.knee0, F.th0, -6) : J[to] || J.hand0); // kneeback: strap around the back of the knee
      seg(props.cable, A, Hh);
      if (props.cable2) seg(props.cable2, v3(c[0], c[1], -(c[2] || 0)), J.hand1);
    }
  }

  function frameCam(cam, view, aspect, camDir, yaw) {
    const [x, y, w, h] = view;
    const target = new T.Vector3(x + w / 2, -(y + h / 2), 0);
    const half = ((cam.fov / 2) * Math.PI) / 180;
    const needH = Math.max(h, w / aspect);
    const dist = (needH / 2) / Math.tan(half) * 1.06;
    const dir = new T.Vector3(...(camDir || [0.5, 0.16, 0.85])).normalize();
    if (yaw) dir.applyAxisAngle(new T.Vector3(0, 1, 0), yaw); // spin around the figure at the same height
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.lookAt(target);
  }

  // v4.8: the How-to zoom dial. zoom 0 = the whole exercise, 1 = a close-up that stays on the face
  const FACE_H = 39;
  function zoomCam(cam, s, aspect, yaw, zoom) {
    frameCam(cam, s.view, aspect, s.def.cam, yaw);
    if (zoom <= 0.001 || !s.headAt) return;
    const [x, y, w, h] = s.view, half = ((cam.fov / 2) * Math.PI) / 180, up = new T.Vector3(0, 1, 0);
    const wide = new T.Vector3(x + w / 2, -(y + h / 2), 0), at = W3(s.headAt), f = s.headTo;
    const d0 = (Math.max(h, w / aspect) / 2) / Math.tan(half) * 1.06, d1 = (Math.max(FACE_H, FACE_H / aspect) / 2) / Math.tan(half);
    const face = new T.Vector3(f.x, Math.min(0.6, Math.max(0.05, -f.y)), 0.5).normalize(); // in front of the face, a little to the side, never from under the floor
    const dir = new T.Vector3(...(s.def.cam || [0.5, 0.16, 0.85])).normalize().lerp(face, zoom).normalize();
    if (yaw) dir.applyAxisAngle(up, yaw);
    const near = d1 / d0, dist = d0 * Math.pow(near, zoom), pan = (1 - dist / d0) / (1 - near); // move over to the face as fast as it closes in
    cam.position.copy(wide.lerp(at, pan)).addScaledVector(dir, dist); cam.lookAt(wide);
  }
  // the dial itself: a slim upright track on the right edge; drag, tap or use the arrow keys
  function zoomDial(el, z) {
    const d = document.createElement('div'); d.className = 'zoomdial'; d.tabIndex = 0;
    d.setAttribute('role', 'slider'); d.setAttribute('aria-label', 'Zoom'); d.setAttribute('aria-orientation', 'vertical'); d.setAttribute('aria-valuemin', 0); d.setAttribute('aria-valuemax', 100);
    d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/></svg><div class="zd-track"><i></i><b></b></div>';
    const track = d.querySelector('.zd-track'), fill = d.querySelector('i'), knob = d.querySelector('b');
    const show = () => { const p = Math.round(z.to * 100); fill.style.height = p + '%'; knob.style.bottom = p + '%'; knob.textContent = p; d.setAttribute('aria-valuenow', p); d.setAttribute('aria-valuetext', p + '%'); };
    const set = (v) => { z.to = Math.min(1, Math.max(0, v)); show(); };
    const from = (e) => { const r = track.getBoundingClientRect(); set((r.bottom - e.clientY) / r.height); };
    let id = null; const end = (e) => { if (e.pointerId === id) { id = null; d.classList.remove('on'); } };
    d.addEventListener('pointerdown', (e) => { e.stopPropagation(); id = e.pointerId; d.classList.add('on'); try { d.setPointerCapture(id); } catch (er) {} from(e); });
    d.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; e.stopPropagation(); from(e); });
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
    d.addEventListener('keydown', (e) => { const k = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1 }[e.key]; if (k) { e.preventDefault(); set(z.to + k); } });
    show(); el.appendChild(d);
  }

  function dispose(id) {
    const k = scenes[id] ? id : figStyle() + '|' + id;
    const sc = scenes[k];
    if (!sc) return;
    id = k;
    const keep = keepSet(); // his body, head and their textures are shared by every scene
    sc.scene.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
      if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (keep.has(m)) return; if (m.map) m.map.dispose(); m.dispose(); });
    });
    delete scenes[id];
  }
  // ---------- hero (one shared renderer, moved into whichever element is showing) ----------
  let hero = null;
  function heroRenderer() {
    if (hero) return hero;
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.NeutralToneMapping; // v3.5: ACES pushed contrast and saturation (redder shadows)
    r.toneMappingExposure = 1.0;
    r.domElement.className = 'fig3d';
    hero = { r, cam: new T.PerspectiveCamera(28, 1, 1, 3000), el: null, id: null };
    return hero;
  }
  function mount(el, id) {
    if (!has(id) || !el || el._mounted) return;
    el._mounted = true;
    load().then(() => {
      const h = heroRenderer();
      if (h.id && h.id !== id) dispose(h.id);
      const s = build(id);
      h.el = el; h.id = id;
      el.appendChild(h.r.domElement);
      const t0 = performance.now();
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Swipe left/right to spin the camera 360° around the figure (How-to only). The dial on the right zooms in to the face.
      const spin = { yaw: 0, v: 0, drag: null }, zoom = { at: 0, to: 0 };
      if (el.dataset.orbit != null) {
        zoomDial(el, zoom);
        el.addEventListener('pointerdown', (e) => { spin.drag = { x: e.clientX, id: e.pointerId, t: performance.now() }; spin.v = 0; try { el.setPointerCapture(e.pointerId); } catch (er) {} });
        el.addEventListener('pointermove', (e) => {
          if (!spin.drag || e.pointerId !== spin.drag.id) return;
          const now = performance.now(), dx = e.clientX - spin.drag.x;
          const d = (-dx / Math.max(200, el.clientWidth)) * Math.PI * 1.6;
          spin.yaw += d; spin.v = d / Math.max(1, now - spin.drag.t) * 16;
          spin.drag.x = e.clientX; spin.drag.t = now;
        });
        const up = (e) => { if (spin.drag && e.pointerId === spin.drag.id) spin.drag = null; };
        el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      }
      const loop = (now) => {
        if (h.el !== el || !el.isConnected) return;
        const w = el.clientWidth || 300, hh = el.clientHeight || 220;
        if (h.r.domElement.width !== Math.round(w * h.r.getPixelRatio()) || h.r.domElement.height !== Math.round(hh * h.r.getPixelRatio())) h.r.setSize(w, hh, false);
        h.cam.aspect = w / hh; h.cam.updateProjectionMatrix();
        if (!spin.drag && Math.abs(spin.v) > 0.0004) { spin.yaw += spin.v; spin.v *= 0.94; }
        const clip = clipOf(s.def), ph = ((now - t0) / (clip ? clip.period : s.def.period || 2600)) % 1;
        pose(s, still ? 1 : polishOn() ? poseLive(s.def, ph, now) : clip ? ph : F.ease(ph));
        zoom.at = still || Math.abs(zoom.to - zoom.at) < 0.001 ? zoom.to : zoom.at + (zoom.to - zoom.at) * 0.18;
        zoomCam(h.cam, s, w / hh, spin.yaw, zoom.at);
        h.r.render(s.scene, h.cam);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }).catch(() => { el.classList.add('fig-failed'); });
  }

  // ---------- thumbnails: rendered on demand in small batches, cached as JPEGs ----------
  const want = new Set();
  let thumbR = null, thumbCam = null, thumbJob = 0, unsaved = 0, touchedAt = -1e9;
  // Pictures wait while you scroll or touch the screen, and while a moving figure is showing.
  ['scroll', 'touchstart', 'touchmove', 'pointerdown', 'wheel'].forEach((t) => document.addEventListener(t, () => { touchedAt = performance.now(); }, { capture: true, passive: true }));
  const busy = () => performance.now() - touchedAt < 300 || !!(hero && hero.el && hero.el.isConnected);
  // v4.4: a short turntable of one style (Setup page preview). Frames are JPEG data URLs.
  function turntable(style, id, n, size) {
    return load(style).then(() => {
      const out = [];
      forceStyle = style;
      try {
        for (let i = 0; i < n; i++) out.push(snap(id, 0.5 + 0.5 * Math.sin((i / n) * Math.PI * 4), size, (i / n) * Math.PI * 2));
      } finally { forceStyle = null; }
      return out;
    });
  }
  function snap(id, k, size, yaw) {
    if (!thumbR) {
      thumbR = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      thumbR.setClearColor(0x1f252c, 1);
      thumbR.outputColorSpace = T.SRGBColorSpace; thumbR.toneMapping = T.NeutralToneMapping; thumbR.toneMappingExposure = 1.0;
      thumbCam = new T.PerspectiveCamera(28, 1, 1, 3000);
    }
    thumbR.setPixelRatio(1); thumbR.setSize(size, size, false);
    const s = build(id);
    frameCam(thumbCam, size > 200 ? s.view : s.mini, 1, s.def.cam, yaw || 0);
    if (s.honest) s.honest.all.forEach((m) => (m.visible = false));
    pose(s, k == null ? 1 : k);
    if (s.honest) s.honest.all.forEach((m) => (m.visible = m !== s.honest.pond));
    thumbR.render(s.scene, thumbCam);
    return thumbR.domElement.toDataURL('image/jpeg', 0.82);
  }
  function runThumbs() {
    thumbJob = 0;
    if (!want.size) return;
    load().then(() => {
      if (thumbJob) return;
      if (busy()) { thumbJob = setTimeout(runThumbs, 200); return; }
      const id = want.values().next().value;
      if (id) { // one picture at a time, so a swipe never has to wait for a batch
        want.delete(id);
        const tk = styleKey(figStyle()) + '|' + id; thumbs[tk] = snap(id, 1, 128); unsaved++;
        if (usingStandIn(figStyle())) standIn.add(tk); else standIn.delete(tk);
        if (!hero || hero.id !== id) dispose(id);
        window.dispatchEvent(new CustomEvent('figthumbs', { detail: id }));
      }
      if (unsaved && (unsaved >= 12 || !want.size)) { unsaved = 0; saveThumbs(); }
      if (want.size) thumbJob = setTimeout(runThumbs, 40);
      else if (thumbR) { thumbR.dispose(); thumbR.forceContextLoss(); thumbR = null; } // all drawn: give its memory back
    }).catch(() => {});
  }
  function thumbURL(id) {
    const tk = styleKey(figStyle()) + '|' + id;
    if (thumbs[tk]) return thumbs[tk];
    if (has(id) && !failed) { want.add(id); if (!thumbJob) thumbJob = setTimeout(runThumbs, 120); }
    return null;
  }

  window.Figure3D = {
    has,
    get failed() { return failed; },
    thumbURL,
    mount,
    warm() {},
    _front: (id, k) => { const d = getDef(id), S = solve3(d, typeof k === 'object' ? k : poseAt(d, k)); return { fix: d.armFix, J: S.J, F: S.F }; }, // for checks
    _solve: (id, k) => { const d = getDef(id); return d ? solve3(d, poseAt(d, k)).J : null; },
    snap: (id, k, size, yaw) => load().then(() => snap(id, k, size || 300, yaw)), // debugging / previews
    turntable,
    live: (id, ph, now) => poseLive(getDef(id), ph, now || 0), // the polished pose at a phase (debugging / previews)
    style: figStyle,
    setStyle(v) { try { localStorage.setItem('gfj.figstyle', v); } catch (e) {} Object.keys(scenes).forEach((k) => { const sc = scenes[k], keep = keepSet(); sc.scene.traverse((o) => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); }); delete scenes[k]; }); if (hero) { hero.id = null; hero.el = null; } },
    // v4.6: the saved "Make your own" character changed: drop the old copy (and its pictures) so the next figure loads the new one
    reloadCustom() {
      Object.keys(scenes).forEach((k) => { if (k.startsWith('custom|')) dispose(k); });
      if (hero && hero.id) { hero.id = null; hero.el = null; }
      const old = CB; CB = null; cbloading = null;
      if (old && old.keep) old.keep.forEach((x) => x.dispose && x.dispose());
      Object.keys(thumbs).forEach((k) => { if (k.startsWith('custom#')) delete thumbs[k]; });
      saveThumbs();
    },
    setDQ(on) { DQ_ON = !!on; }, // v4.4: dual-quaternion skinning on/off (for before/after checks)
    setHonest(on) { try { localStorage.setItem('gfj.honest', on ? '1' : '0'); } catch (e) {} Object.keys(scenes).forEach((id) => { if (!hero || hero.id !== id) dispose(id); }); if (hero && hero.id) { const id = hero.id; dispose(id); hero.id = null; hero.el = null; } },
  };
})();
