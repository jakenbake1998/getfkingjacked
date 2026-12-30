// 3D mannequin for exercise demos (three.js, loaded only when needed).
// Smooth lit body parts posed by the same key poses as figure.js. Muscles the exercise trains
// glow red on the body itself (painted into the mesh colours), helpers glow orange.
(function () {
  const F = window.Figure;
  // Any exercise gets a figure: its own poses, or a stand-in from its muscle group (for lifts imported from other apps)
  const FAMILY = { Chest: 'pushup', Back: 'bb_row', Shoulders: 'standing_db_press', Biceps: 'db_curl', Triceps: 'db_oh_ext', Quads: 'bw_squat', Hamstrings: 'db_rdl', Glutes: 'glute_bridge', Calves: 'db_calf_raise', Core: 'crunch', Other: 'bw_squat' };
  function exOf(id) { return (window.EXERCISES || []).find((e) => e.id === id) || (window.Engine && Engine.S && Engine.exInfo(id)) || null; }
  // v4.9: what the shoulders and the back do in each move, beyond what the arms' height already gives. Degrees, [start pose, end pose].
  // gp: shoulders reach forward (+) or squeeze back (-). ge: shoulders lift (+) or press down (-). cv: the back rounds (+) or arches (-).
  const each = (ids, o) => Object.fromEntries(ids.split(' ').map((id) => [id, o]));
  const BODYWORK = Object.assign({},
    each('db_row cs_db_row bb_row db_bo_row kb_row kb_bo_row rev_bb_row pendlay_row tbar_row db_rdl_row kb_gorilla_row fb_australianchinup fb_trxrow', { gp: [8, -12] }),
    each('seated_cable_row sa_cable_row hk_cable_row band_row', { gp: [9, -12], cv: [8, -5] }),
    each('face_pull rear_delt_fly seated_rear_delt underhand_rear_delt cable_rear_delt_fly band_pull_apart', { gp: [5, -12] }),
    each('prone_y prone_t prone_w', { gp: [-8, -14], ge: [-5, -8], cv: [-6, -10] }),
    each('db_bench bb_bench close_grip_bench smith_bench db_incline fb_barbellinclinebenchpress smith_incline db_floor_press bb_floor_press db_squeeze_press db_fly floor_fly machine_chest_press', { gp: [-9, -6], ge: [-3, -3], cv: [-6, -6] }),
    each('pec_deck cable_fly low_high_fly', { gp: [-8, 7] }),
    each('cable_press fb_loopbandstandingchestpress landmine_press', { gp: [-6, 9] }),
    each('pushup knee_pushup incline_pushup fb_declinepushup fb_diamondpushup fb_triceppushup', { gp: [8, -8] }),
    each('pullup neutral_pullup chinup wide_pullup', { ge: [5, -6], gp: [0, -8], cv: [0, -10] }), { neg_pullup: { ge: [-6, 5], gp: [-8, 0], cv: [-10, 0] } },
    each('wide_pulldown rev_pulldown vbar_pulldown kneel_pulldown', { ge: [5, -6], gp: [0, -9], cv: [0, -8] }), { dead_hang: { ge: [6, 6] } },
    each('bb_ohp db_shoulder_press standing_db_press sa_db_press kb_press kb_bottoms_up fb_arnolddumbbellpress standing_arnold db_thruster', { ge: [-2, 4] }),
    { crunch: { cv: [6, 32] }, fb_situp: { cv: [8, 30] }, cable_crunch: { cv: [6, 42] }, bicycle_crunch: { cv: [24, 28] }, back_ext: { cv: [14, -8] }, superman: { cv: [-6, -20] }, hollow_hold: { cv: [16, 16] },
      russian_twist: { cv: [14, 14] }, mb_russian_twist: { cv: [14, 14] }, ab_wheel: { cv: [18, 4] }, mb_slam: { cv: [-8, 20] }, fb_legpullin: { cv: [16, 22] }, leg_raise: { cv: [4, 10] }, hanging_knee_raise: { cv: [0, 18] }, captains_knee_raise: { cv: [0, 16] }, dead_bug: { cv: [4, 4] } });
  function addBodywork(id, d) {
    d.bw = true; const o = BODYWORK[id]; if (!o || !d.a) return d;
    ['a', 'b'].forEach((k, n) => { if (!d[k]) return; const x = {}; Object.keys(o).forEach((q) => { if (d[k][q] == null) x[q] = o[q][n]; }); d[k] = Object.assign(x, d[k]); });
    return d;
  }
  function getDef(id) {
    if (F && F.defs[id]) return F.defs[id].bw ? F.defs[id] : addBodywork(id, F.defs[id]);
    const ex = exOf(id);
    if (!ex || !F) return null;
    const base = F.defs[FAMILY[ex.group] || 'bw_squat'];
    if (!base) return null;
    const tgt = { Chest: { chest: 1 }, Back: { lats: 1 }, Shoulders: { shoulders: 1 }, Biceps: { biceps: 1 }, Triceps: { triceps: 1 }, Quads: { quadriceps: 1 }, Hamstrings: { hamstrings: 1 }, Glutes: { glutes: 1 }, Calves: { calves: 1 }, Core: { abdominals: 1 } }[ex.group] || {}; // an imported exercise nobody knows the muscles of lights nothing
    return (F.defs[id] = Object.assign({}, base, { target: tgt }));
  }
  const has = (id) => !!getDef(id);
  let T = null, loading = null, failed = false;
  const thumbs = {};
  try { localStorage.removeItem('gfj.figthumbs.v8'); localStorage.removeItem('gfj.figthumbs.v9'); localStorage.removeItem('gfj.figthumbs.v10'); Object.assign(thumbs, JSON.parse(localStorage.getItem('gfj.figthumbs.v11') || '{}')); } catch (e) {} // v11: v4.9 changed every body, pose and machine, so old saved pictures are redrawn
  // v4.7.2: exercises whose motion changed get their saved list pictures redrawn once; v4.7.4: and all of the make-your-own character's (new face, hair and dials); v4.12: and the slimmer basic male and female's
  try { const was = localStorage.getItem('gfj.thumbfix'); if (was !== '4.12') { const redo = was === '4.8.1' ? [] : ['bicycle_crunch', 'cable_fly', 'fb_burpee', 'fb_uprightrow', 'clamshell', 'fb_australianchinup', 'fb_trxrow', 'btb_cable_lateral', 'fb_deadlift', 'fb_sumodeadlift', 'trap_dl', 'incline_curl', 'woodchop', 'db_woodchop']; Object.keys(thumbs).forEach((k) => { if (redo.includes(k.split('|').pop()) || (was !== '4.8.1' && k.includes('custom')) || /^(fe)?male\|/.test(k)) delete thumbs[k]; }); localStorage.setItem('gfj.figthumbs.v11', JSON.stringify(thumbs)); localStorage.setItem('gfj.thumbfix', '4.12'); } } catch (e) {}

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
        .then(([G, SU, C]) => C.loadChar(T, G.GLTFLoader).then((c) => { if (cbloading !== mine) return loadCustom(); /* the character changed while this one loaded: wait for the new one */ CB = prepJ3({ scene: c.scene }, SU, c); return CB; }))
        .catch((e) => { console.warn('custom figure', e); if (cbloading !== mine) return loadCustom(); CB = false; failAt = performance.now(); return CB; }));
    }
    return cbloading;
  }
  // v4.8.1: a model that couldn't load (bad signal) is tried again later. Until then a stand-in is drawn, and its pictures are never saved as yours.
  let failAt = 0; const standIn = new Set();
  const usingStandIn = (st) => (st === 'custom' && !CB) || (st === 'jake3d' && !J3);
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
  const saveThumbs = () => { try { localStorage.setItem('gfj.figthumbs.v11', JSON.stringify(Object.fromEntries(Object.entries(thumbs).filter(([k]) => !standIn.has(k))))); } catch (e) {} };
  const modelOf = (st) => (st === 'jake3d' ? J3 : st === 'custom' ? CB : null);
  const keepSet = () => { const k = new Set(); [J3, CB].forEach((m) => m && m.keep && m.keep.forEach((x) => k.add(x))); return k; };
  // a character without a face photo follows your age, so its pictures are redrawn when that changes
  const charN = () => { try { const c = JSON.parse(localStorage.getItem('gfj.char') || '{}') || {}, a = c.face || c.kind === 'file' ? 0 : +((JSON.parse(localStorage.getItem('spotter.v1') || '{}').profile || {}).age) || 0; return (c.n || 0) + (a > 30 ? 'a' + a : ''); } catch (e) { return 0; } };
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
    sh: [['calves', 0.04, 0.58, 100, 181], ['shins', 0.08, 0.7, 0, 66]],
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
    traps: 'traps', abdominals: 'abs', obliques: 'obliques', quadriceps: 'quads', hamstrings: 'hams', glutes: 'glutes', calves: 'calves', shins: 'shins', adductors: 'quads', abductors: 'glutes', neck: 'traps' };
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
  function reach(sho, hand, elbWas, la, lb) {
    let d = sub(hand, sho), dl = len3(d);
    const a = la || L.ua, b = lb || L.fa, mx = a + b - 0.01;
    if (dl > mx) { hand = add(sho, nrm(d), mx); d = sub(hand, sho); dl = mx; }
    const u = nrm(d);
    const x = (a * a - b * b + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, a * a - x * x));
    let pole = sub(elbWas, add(sho, u, dot(sub(elbWas, sho), u)));
    if (len3(pole) < 1e-3) pole = v3(-u.y, u.x, 0);
    return { elb: add(add(sho, u, x), nrm(pole), h), hand };
  }
  // v4.9: how big the body being drawn is, so nothing it holds passes through it. The 3D models are measured from their own mesh (bodyOf);
  // these are the drawn figures. f, b, h: the torso's depth in front and behind and half its width, every 5% of the way from 25% below the hips to 120% (past the shoulders).
  const BN = 30, bu = (k) => -0.25 + k * 0.05;
  const mk = (fn) => Array.from({ length: BN }, (_, k) => fn(bu(k)));
  const BODY0 = { f: mk((u) => (u < -0.1 ? 60 * (u + 0.25) : u < 0.95 ? (u > 0.5 ? 12.5 : 10.5) : Math.max(0, 12.5 - 40 * (u - 0.95)))), b: mk((u) => (u < -0.1 ? 60 * (u + 0.25) : u < 0.95 ? 10.5 : Math.max(0, 10.5 - 20 * (u - 0.95)))),
    h: mk((u) => (u < -0.1 ? 70 * (u + 0.25) : u < 0.95 ? 12 + 6 * Math.max(0, Math.min(1, (u - 0.25) / 0.6)) : Math.max(4, 18 - 50 * (u - 0.95)))), th: [9.6, 9.6, 9, 8.4, 7.4, 6], thF: [9.6, 9.6, 9, 8.4, 7.4, 6], thO: [9.6, 9.6, 9, 8.4, 7.4, 6], ua: 5.5, fa: 4.2, stance: 0 };
  let BD = BODY0;
  const bAt = (a, u) => { const x = Math.max(0, Math.min(BN - 1.001, (u + 0.25) / 0.05)), i = Math.floor(x); return a[i] + (a[i + 1] - a[i]) * (x - i); };
  const thAt = (t) => { const x = Math.max(0, Math.min(4.999, t * 5)), i = Math.floor(x); return BD.th[i] + (BD.th[i + 1] - BD.th[i]) * (x - i); };
  const lerpAt = (a, t) => { const x = Math.max(0, Math.min(4.999, t * 5)), i = Math.floor(x); return a[i] + (a[i + 1] - a[i]) * (x - i); };
  // Where a weight's outside is, from the middle of the fist: [how fat it is, how far it runs to each side along the grip]
  const HELD = { db: [6.2, 8.3], db1: [6.2, 8.3], goblet: [6.2, 0], kb: [6.5, 0], kb1: [6.5, 0], kbmid: [6.5, 0], ball: [8.5, 0], bar: [1.6, 0], cbar: [1.6, 0], rope: [2, 0], landmine: [1.6, 0], wheel: [2, 0], handle: [2, 4] };
  // v4.4: hands and whatever they hold stay outside the body. The chest, belly and thighs are solid:
  // a bar, handle or hand that would pass through them is pushed out in front, and the arm re-reaches for it.
  // With the hands as the anchor (pull-up bar, inverted row) that same push moves the body back instead.
  // v4.9: sizes come from the body itself; the weight's own size counts; weights carried at the sides and empty hands move out to the side; elbows and forearms go round the ribs.
  // v4.9: how far to move each arm is worked out for the whole rep once, spread out a little and smoothed, so a hand glides round the body instead of jumping when it first meets it.
  // Per phase: [forward 0, 1, outward 0, 1, second outward 0, 1, elbow turn 0, 1].
  const CLR_N = 120;
  let clrRec = null; // while a table is being made: the raw numbers of the pose being solved
  function clearTable(def) {
    const key = BD; let m = def._clr; if (!m) Object.defineProperty(def, '_clr', { value: (m = new Map()), configurable: true });
    let t = m.get(key); if (t) return t;
    const raw = []; m.set(key, (t = { busy: true }));
    for (let n = 0; n < CLR_N; n++) { clrRec = Array(8).fill(0); const o = poseLive(def, n / CLR_N, 0); delete o.ph; solve3(def, o); raw.push(clrRec); }
    clrRec = null;
    const at = (a, i) => a[(i + 2 * CLR_N) % CLR_N], cols = [];
    for (let c = 0; c < 8; c++) {
      let a = raw.map((r) => r[c]); if (a.every((x) => Math.abs(x) < 0.01)) { cols.push(null); continue; }
      a = a.map((_, i) => { let b = at(a, i); for (let k = -5; k <= 5; k++) { const x = at(a, i + k); if (Math.abs(x) > Math.abs(b)) b = x; } return b; });
      for (let r = 0; r < 3; r++) a = a.map((_, i) => { let q = 0; for (let k = -4; k <= 4; k++) q += at(a, i + k); return q / 9; });
      cols.push(a);
    }
    t.cols = cols; t.busy = false; return t;
  }
  const clearAt = (t, ph) => { const x = (((ph % 1) + 1) % 1) * CLR_N, i = Math.floor(x), k = x - i; return t.cols.map((a) => (a ? a[i % CLR_N] * (1 - k) + a[(i + 1) % CLR_N] * k : 0)); };
  function clearBody(def, J, F, T, TF, lat, ph) {
    const tb = ph != null && !clrRec ? clearTable(def) : null, set = tb && !tb.busy ? clearAt(tb, ph) : null;
    const one = def.hold === 'db1' || def.hold === 'kb1';
    const held = [0, 1].map((i) => !!(def.pullbar || def.straps || (def.cable && !/ankle|knee/.test(def.cableTo || '')) || def.band || (def.hold && !(one && i === 1))));
    const fixedEnds = [def.root].concat((def.fit || []).map((x) => x.j), def.ground || []).join(' '), planted = [0, 1].map((i) => new RegExp('elb' + i).test(fixedEnds) || (!held[i] && new RegExp('hand' + i).test(fixedEnds)) || (!held[i] && !!def.bench && def.bench.at === 'hand' + i));
    const both = held[0] && held[1] && !/^(db|kb)$/.test(def.hold || '') && !(def.hold === 'handle' && def.handsZ == null) && (def.pullbar || def.handsZ != null || ['bar', 'cbar', 'backbar', 'ezbar', 'rope', 'handle', 'ball', 'goblet', 'kbmid', 'landmine', 'wheel'].includes(def.hold));
    const [fat] = def.pullbar ? [1.8] : HELD[def.hold] || [0], heldR = Math.max(4, fat + 0.8);
    // the torso's round outline at a point: how far out in front (or behind) it is there
    const at = (q) => { const r = sub(q, J.hip); return { u: dot(r, T) / L.torso, f: dot(r, TF), sd: Math.abs(dot(r, lat)) }; };
    const edge = (depth, half, sd) => (sd >= half ? 0 : depth * Math.pow(1 - Math.pow(sd / half, 3), 1 / 3));
    const torsoPush = (q, extra) => {
      const { u, f, sd } = at(q), ends = sstep(-0.25, -0.1, u) * (1 - sstep(1.08, 1.2, u)); if (!ends) return 0;
      const H = bAt(BD.h, u) + extra;
      if (def.clearSide) { // v4.8.1: this move always keeps the bar on one side (1 front, -1 behind) and eases in and out at the body's edges, so nothing snaps across mid-rep
        const k = ends * (1 - sstep(H, H + 9, sd));
        return k * (def.clearSide > 0 ? Math.max(0, bAt(BD.f, u) + extra - f) : -Math.max(0, bAt(BD.b, u) + extra + f));
      }
      const front = edge(bAt(BD.f, u) + extra, H, sd) * ends, back = edge(bAt(BD.b, u) + extra, H, sd) * ends;
      if (f >= front || f <= -back) return 0;
      return f >= -3 ? front - f : -(back + f); // in front of the middle: out the front; behind it: out the back
    };
    const isBar = def.pullbar || /^(bar|cbar)$/.test(def.hold || '');
    const thighGap = (q, extra, i) => { // the thigh is fuller in front than at the sides: its reach in the direction of q
      const a = J['hipj' + i], ab = sub(J['knee' + i], a), t0 = Math.max(0, Math.min(1, dot(sub(q, a), ab) / dot(ab, ab))), off = sub(q, add(a, ab, t0)), l = len3(off) || 1, c = Math.max(0, dot(off, F['th' + i]) / l), rF = lerpAt(BD.thF, t0), rO = lerpAt(BD.thO, t0);
      return { off, R: rO + (rF - rO) * c * c + extra };
    };
    const pushAlong = (q, extra, D) => { // out of the thighs along D
      let need = 0;
      for (const i of [0, 1]) {
        let { off, R } = thighGap(q, extra, i); if (isBar) off = sub(off, add(v3(0, 0, 0), lat, dot(off, lat))); // a bar runs across both thighs
        if (len3(off) >= R) continue;
        const along = dot(off, D), perp2 = dot(off, off) - along * along; if (perp2 >= R * R) continue;
        need = Math.max(need, Math.sqrt(R * R - perp2) - along);
      }
      return need;
    };
    const push = (q, extra) => { const t = torsoPush(q, extra); if (def.clearSide < 0) return Math.min(t, -pushAlong(q, extra, sub(v3(0, 0, 0), TF))); return t < 0 ? t : Math.max(t, pushAlong(q, extra, TF)); };
    const moved = [0, 0], out = [0, 0], SD = [lat, sub(v3(0, 0, 0), lat)];
    const big = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a);
    if (set) { moved[0] = set[0]; moved[1] = set[1]; out[0] = set[2]; out[1] = set[3]; }
    else if (def.hold !== 'backbar') {
      if (both) { const m = push(J.mid, heldR); moved[0] = moved[1] = m; }
      for (const i of [0, 1]) {
        if (planted[i] || (!held[i] && def.noSide)) continue;
        if (!both && (sideHeld(def, i) || !held[i])) { // carried at the side, or an empty hand: it moves out sideways
          const q = J['hand' + i], w = held[i] ? heldR : 6.5, { u, f, sd } = at(q), ends = sstep(-0.25, -0.1, u) * (1 - sstep(1.0, 1.15, u)), hf = f > 0 ? bAt(BD.f, u) + w : bAt(BD.b, u) + w, H = bAt(BD.h, u) + w;
          const t = Math.abs(f) < hf ? H * Math.pow(1 - Math.pow(Math.abs(f) / hf, 3), 1 / 3) * ends - dot(sub(q, J.hip), SD[i]) : 0;
          if (dot(sub(q, J.hip), SD[i]) > 6) out[i] = Math.max(0, t, pushAlong(q, w, SD[i])); else moved[i] = Math.max(0, push(q, w));
          if (out[i] > 14) { out[i] = 14; }
        } else if (held[i]) moved[i] = big(moved[i], push(add(J['hand' + i], TF, moved[i]), heldR) + moved[i]);
        if (held[i] && !both && /^db1?$/.test(def.hold) && /^(under|over)$/.test(def.grip3 || '')) { // a dumbbell lying across: its inner end sticks out past the fist
          const h0 = add(add(J['hand' + i], TF, moved[i]), SD[i], out[i]), hang = def.grip3 === 'under' ? sstep(0.45, 0.9, nrm(sub(J['hand' + i], J['elb' + i])).y) : 0;
          moved[i] = Math.max(moved[i], moved[i] + push(add(h0, SD[i], -7), 5) * (1 - hang));
        }
      }
      if (both) moved[0] = moved[1] = big(moved[0], moved[1]); // a shared bar moves as one piece
    }
    // the forearm needs room too, not just the fist: deep in a squat it lies along the thigh
    if (!set && def.hold !== 'backbar' && !def.pullbar && !def.straps && !def.noFore) {
      const more = [0, 0], w = BD.fa * 0.85, side = (i) => !both && (sideHeld(def, i) || !held[i]);
      for (const i of [0, 1]) if (!planted[i] && !(!held[i] && def.noSide)) {
        const s0 = J['sho' + i], D = side(i) ? SD[i] : TF, h1 = reach(s0, slideUp(s0, add(add(J['hand' + i], TF, moved[i]), SD[i], out[i])), J['elb' + i]), v = sub(h1.hand, h1.elb);
        for (const t of [0.15, 0.4, 0.65]) { const q = add(h1.elb, v, t); for (const j of [0, 1]) { const g = thighGap(q, w, j), d = g.R - len3(g.off); if (d > 1) more[i] = Math.max(more[i], Math.min(10, ((d - 1) * 1.2) / Math.max(0.45, t + 0.25))); } }
      }
      if (both) more[0] = more[1] = Math.max(more[0], more[1]);
      for (const i of [0, 1]) if (side(i)) out[i] += more[i]; else moved[i] += (def.clearSide < 0 ? -1 : 1) * more[i];
    }
    for (const i of [0, 1]) {
      if (planted[i]) continue;
      // v4.9: the elbow is found with the arm's own lengths, so it doesn't pop as the push starts (curls)
      const s0 = J['sho' + i], e0 = J['elb' + i], h0 = J['hand' + i], la = len3(sub(e0, s0)), lb = len3(sub(h0, e0));
      let to = h0, e1 = e0, k = 1, xo = set ? set[4 + i] : 0;
      if (moved[i] || out[i]) { const want = add(add(h0, TF, moved[i]), SD[i], out[i]); to = reach(s0, slideUp(s0, want, la + lb), e0, la, lb).hand; if (/^(db|db1|kb|kb1|handle|rope)$/.test(def.hold || '') && held[i]) { const more = (xo = set ? xo : Math.min(9, pushAlong(to, heldR, SD[i])) * sstep(4, 8, dot(sub(to, J.hip), SD[i]))); if (more > 0) to = reach(s0, slideUp(s0, add(to, SD[i], more), la + lb), e0, la, lb).hand; } k = len3(sub(to, s0)) / (len3(sub(want, s0)) || 1); e1 = reach(s0, to, e0, k * la, k * lb).elb; }
      const rb = roundRibs(def, i, s0, e1, to, at, lat, TF, set ? set[6 + i] : null); e1 = rb.e;
      if (clrRec) { clrRec[i] = moved[i]; clrRec[2 + i] = out[i]; clrRec[4 + i] = xo; clrRec[6 + i] = rb.g; }
      J['elb' + i] = e1; J['hand' + i] = to;
    }
    J.mid = v3((J.hand0.x + J.hand1.x) / 2, (J.hand0.y + J.hand1.y) / 2, (J.hand0.z + J.hand1.z) / 2);
  }
  // A straight arm pushed out in front can't get longer: the hand keeps its distance from the body and slides up a little instead.
  function slideUp(s0, want, len) {
    const d = sub(want, s0), l = len3(d), mx = (len || L.ua + L.fa) - 0.02, h2 = d.x * d.x + d.z * d.z; if (l <= mx || h2 >= mx * mx) return want;
    const k = sstep(0.5, 0.75, Math.abs(d.y) / l); return add(want, v3(0, 1, 0), (Math.sign(d.y) * Math.sqrt(mx * mx - h2) - d.y) * k);
  }
  // does this arm's weight hang out beside the leg (moves outward) or in front of the body (moves forward)? Settled once per exercise, so it never switches mid-rep
  function sideHeld(def, i) { const h = def.hold; return /^(db|kb)$/.test(h || '') && def.handsZ >= 18 && def.grip3 !== 'over' && !def.chestPad; }
  // Elbows and forearms pass round the ribs, not through them: the elbow swings out about the line from shoulder to hand by as little as clears.
  function roundRibs(def, i, s0, e0, h0, at, lat, TF, given) {
    const ax = nrm(sub(h0, s0)), c = add(s0, ax, dot(sub(e0, s0), ax)), r = sub(e0, c), rl = len3(r); if (rl < 2) return { e: e0, g: 0 };
    const side = i === 0 ? 1 : -1, sgn = dot(cross(ax, r), lat) * side >= 0 ? 1 : -1;
    const deep = (e) => { let m = -9; for (const [a, b, t, w] of [[s0, e, 0.75, BD.ua], [s0, e, 1, BD.fa + 0.6], [e, h0, 0.2, BD.fa], [e, h0, 0.42, BD.fa], [e, h0, 0.62, BD.fa * 0.85], [e, h0, 0.8, BD.fa * 0.7]]) {
      const q = at(add(a, sub(b, a), t)), ends = sstep(-0.25, -0.12, q.u) * (1 - sstep(0.92, 1.08, q.u)); if (!ends) continue;
      const H = bAt(BD.h, q.u) + w, D = (q.f > 0 ? bAt(BD.f, q.u) : bAt(BD.b, q.u)) + w, n = Math.pow(Math.pow(Math.abs(q.sd) / H, 3) + Math.pow(Math.abs(q.f) / D, 3), 1 / 3);
      m = Math.max(m, (1 - n) * Math.min(H, D) * ends); } return m; };
    const GIVE = 1.2, turn = (g) => add(c, rotAxis(r, ax, sgn * g)), done = (g) => ({ e: turn(g), g: sgn * g }); // soft flesh gives about this much
    if (given != null) return { e: add(c, rotAxis(r, ax, given * sstep(1.5, 7, rl))), g: given };
    if (deep(e0) <= GIVE) return { e: e0, g: 0 };
    let lo = 0, hi = 0, best = 0, bd = deep(e0);
    for (let g = 6; g <= 36; g += 6) { const d = deep(turn(g)); if (d < bd - 0.05) { bd = d; best = g; } if (d <= GIVE) { hi = g; lo = g - 6; break; } }
    if (!hi) return done(best);
    for (let n = 0; n < 5; n++) { const m = (lo + hi) / 2; if (deep(turn(m)) <= GIVE) hi = m; else lo = m; }
    return done(hi);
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
      const now = solve3(def, poseAt(def, n / 100)).pre;
      if (was) for (const i of [0, 1]) if (dot(was[i].f, now[i].f) < 0.5 && dot(was[i].u, now[i].u) > 0.9) bad = true;
      was = now;
    }
    return (def.armFix = bad);
  }
  // ---------- feet: flat when they carry you, up on the toes when the shin lies far over, hanging loose in the air ----------
  // Pitch p: 0 = sole flat, 90 = toes straight down. s: the shin's lean in degrees (0 upright, below 0 the ankle is behind the knee).
  const DORSI = 30, FOOT0 = { a: 9, tb: 2.5 }; // the ankle bends about this far before the heel has to come up; ball of the foot: how far ahead of the ankle, how high
  let FT = FOOT0; // the figure being drawn; the 3D models are measured (bodyOf)
  const shinLean = (J, i) => { const d = sub(J['ankle' + i], J['knee' + i]); return (Math.atan2(d.x, d.y) * 180) / Math.PI; };
  const toePitch = (sl) => { const x = -sl - DORSI, p = x < -8 ? 0 : x > 8 ? x : ((x + 8) * (x + 8)) / 32; return Math.min(75, p); };
  const footPad = (p) => FT.tb + FT.a * Math.sin(R(p)) + (PAD.ankle0 - FT.tb) * Math.cos(R(p)); // ankle joint's height with the foot at that pitch
  const heelPitch = (h) => { if (!h) return 0; const b = PAD.ankle0 - FT.tb, r = Math.hypot(FT.a, b); return ((Math.asin(Math.min(1, (b + h) / r)) - Math.atan2(b, FT.a)) * 180) / Math.PI; }; // calf raise
  function legReach(hip, ank, kneeWas) {
    let d = sub(ank, hip), dl = len3(d); const a = L.th, b = L.sh, mx = a + b - 0.05;
    if (dl > mx) { ank = add(hip, nrm(d), mx); d = sub(ank, hip); dl = mx; }
    const u = nrm(d), x = (a * a - b * b + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, a * a - x * x));
    let pole = sub(kneeWas, add(hip, u, dot(sub(kneeWas, hip), u))); if (len3(pole) < 1e-3) pole = v3(u.y, -u.x, 0);
    return { knee: add(add(hip, u, x), nrm(pole), h), ank };
  }
  // the surface under a foot: the floor, or the top of a box or bench it stands on (eased in over the edge)
  function underFoot(def, q) {
    let y = FLOOR; const o = def.box && def.box.top != null && !(def.box.z != null && Math.abs(q.z - def.box.z) > def.box.wide / 2) ? def.box : def.bench && /^ankle/.test(def.bench.at || '') ? Object.assign({ x0: -1e9, x1: 1e9 }, def.bench) : null;
    if (o) { const e = sstep(o.x0 - 16, o.x0 + 2, q.x) * (1 - sstep(o.x1 - 2, o.x1 + 8, q.x)); if (e > 0 && q.y < o.top + 2) y = FLOOR + (o.top - FLOOR) * e; }
    return y;
  }
  // where a bar rests across the upper back: on the shelf behind the shoulders
  const backBar = (J, F) => add(add(J.sho, nrm(sub(J.sho, J.hip)), -1), F.torso, -(bAt(BD.b, 0.97) + 0.9));
  // where a weight sits in the lap: the crease between belly and thighs, clear of both
  function lapSpot(J, F, r) {
    const n = nrm(add(add(F.torso, F.th0, 0.5), F.th1, 0.5)), up = Math.max((bAt(BD.f, 0.02) + r) / Math.max(0.5, dot(n, F.torso)), (thAt(0.1) + r) / Math.max(0.5, Math.min(dot(n, F.th0), dot(n, F.th1)))); return add(J.hip, n, up - 1);
  }
  // Lying or leaning on something: the body rests on its skin, not on a line drawn through the middle of it. Lifts it until the lowest point of the back (or belly) just touches.
  function restOn(def, J, F, top) {
    const side = def.rest, n = side === 'f' ? F.torso : sub(v3(0, 0, 0), F.torso), t = nrm(sub(J.sho, J.hip)); let low = -1e9;
    for (let u = def.restFrom || (side === 'b' ? -0.18 : 0); u <= (side === 'b' ? 1.03 : 0.96); u += 0.06) low = Math.max(low, J.hip.y + t.y * u * L.torso + n.y * (bAt(BD[side], u) - 1.6));
    if (def.rest === 'f') for (const i of [0, 1]) low = Math.max(low, J['hipj' + i].y + (J['knee' + i].y - J['hipj' + i].y) * 0.5 + BD.th[2] - 1.6);
    const lean = Math.abs(t.y); low += BD.stance * 0.35 + (def.lift || 0) + (def.sag || 0) * Math.min(1, lean / 0.35); // the curled spine bows below the straight line
    const up = Math.max(0, low - top);
    if (up >= 0.01) for (const k of Object.keys(J)) J[k] = v3(J[k].x, J[k].y - up, J[k].z);
    const headUp = PAD.hand0 > 4 ? 14 * sstep(0.2, 0.6, t.y) : 0; // hips above shoulders: the neck bends so the back of the head stays on top
    if (side === 'b') { const y0 = J.head.y - J.neck.y; J.neck = v3(J.neck.x, Math.min(J.neck.y, top - 6.5), J.neck.z); J.head = v3(J.head.x, Math.min(J.neck.y + y0, top - 9.5 - headUp), J.head.z); } // the head lies on the surface, not in it
    if (up < 0.01) return;
    if (side === 'b') for (const i of [0, 1]) { // feet that were on the floor stay there
      const A = J['ankle' + i], k = 1 - sstep(1, 6, underFoot(def, A) - footPad(0) - (A.y + up)); if (!k || shinLean(J, i) > 55) continue; const r = legReach(J['hipj' + i], v3(A.x, A.y + up * k, A.z), J['knee' + i]); J['knee' + i] = r.knee; J['ankle' + i] = r.ank; }
  }
  // Floor press and fly: the back of the arm stops at the floor
  function armsOnFloor(def, J) {
    const top = FLOOR - 1.2; for (const i of [0, 1]) { const e = J['elb' + i], up = e.y + BD.ua * (1 + BD.stance * 0.04) - 0.2 - top; if (up <= 0) continue; const s0 = J['sho' + i], l = len3(sub(e, s0)), e1 = add(s0, nrm(sub(v3(e.x, e.y - up, e.z), s0)), l), h = J['hand' + i]; J['elb' + i] = e1; J['hand' + i] = v3(h.x + e1.x - e.x, h.y + e1.y - e.y, h.z + e1.z - e.z); }
    J.mid = v3((J.hand0.x + J.hand1.x) / 2, (J.hand0.y + J.hand1.y) / 2, (J.hand0.z + J.hand1.z) / 2);
  }
  function setFeet(def, J, F, heel, fp) { // fp: the feet's tilt in this pose, below 0 = toes up
    for (const i of [0, 1]) {
      let p, k = 1; const point = def.feet === 'point' || (Array.isArray(def.feet) && def.feet[i] === 'point'), fixed = def.footPitch != null ? arr(def.footPitch, 0)[i] : fp != null ? arr(fp, 0)[i] : null; if (fp != null && fixed < 0) k = 0;
      if (fixed != null) p = fixed;
      else if (def.roll) { const up = nrm(sub(J['knee' + i], J['ankle' + i])), fw = F['foot' + i]; F['sole' + i] = up; F['foot' + i] = F['toe' + i] = nrm(sub(fw, add(v3(0, 0, 0), up, dot(fw, up)))); continue; } // lying on the side: square to the shin
      else {
        for (let n = 0; n < 4; n++) { // a foot that would sink is lifted until its toes (or sole) rest on the surface; the knee bends to suit
          const sl = shinLean(J, i), A = J['ankle' + i], need = underFoot(def, A) - footPad(toePitch(sl)), dy = A.y - need, K = J['knee' + i];
          if (dy < 0.05 || sl > 60 || point) break;
          if (FLOOR - K.y < 9) { // kneeling: only the shin turns about the knee
            const h = Math.min(L.sh - 1, K.y - need), w = Math.sqrt(L.sh * L.sh - h * h), f = nrm(v3(A.x - K.x, 0, A.z - K.z)); J['ankle' + i] = v3(K.x + f.x * w, K.y - h, K.z + f.z * w);
          } else { const r = legReach(J['hipj' + i], v3(A.x, need, A.z), K); J['knee' + i] = r.knee; J['ankle' + i] = r.ank; }
        }
        const sl = shinLean(J, i), pl = Math.max(toePitch(sl), heelPitch(heel)), A = J['ankle' + i];
        k = (1 - sstep(3, 24, underFoot(def, A) - footPad(pl) - A.y)) * (1 - sstep(42, 68, sl)) * (1 - sstep(105, 130, -sl));
        if (point) k = 0;
        p = pl * k + (-sl + (point ? 52 : 10)) * (1 - k); // in the air: relaxed, toes a little down; 'point': lying face down, tops of the feet to the floor
        if (point && def.box) p = Math.min(p, 146); // back foot on a box: the laces stay down on it as the knee drops
      }
      const f3 = (q) => v3(Math.cos(R(q)), Math.sin(R(q)), 0);
      F['foot' + i] = f3(p); F['sole' + i] = f3(p - 90); F['toe' + i] = f3(p * (1 - k)); // sole: the way up through the foot
    }
    for (const i of [0, 1]) { const a = sub(J['knee' + i], J['hipj' + i]), b = sub(J['ankle' + i], J['knee' + i]), fr = (v, was) => { const f = v3(v.y, -v.x, 0); return len3(f) > 0.15 * len3(v) ? nrm(f) : was; }; if (!def.roll) { F['th' + i] = fr(a, F['th' + i]); F['sh' + i] = fr(b, F['sh' + i]); } }
  }
  // ---------- v4.9: a shoulder that moves ----------
  // The collarbone and shoulder blade carry the shoulder joint: up and in as the arm goes overhead, forward on a reach, back on a pull.
  // Joint offsets from where the model was built (arms out to the side), in collarbone lengths, by arm elevation 0, 30 ... 180 degrees.
  // Shape from bone-pin studies (Ludewig 2009, to 120 degrees); above that, and the sizes, judged by eye.
  const GIR = { up: [-0.1, -0.06, 0.02, 0.1, 0.18, 0.24, 0.27], out: [0, 0, 0, 0, -0.03, -0.08, -0.13], fwd: [0.04, 0.03, 0.02, 0, -0.05, -0.1, -0.12] };
  const THOR = 6;
  const SCAP_IN = 0.28; // how far that skin draws in, in collarbone lengths
  const CLAV = 16; // collarbone length in figure units
  const tab = (a, e) => { const x = Math.max(0, Math.min(5.9999, e / 30)), i = Math.floor(x), k = x - i; return a[i] + (a[i + 1] - a[i]) * k; };
  const elevOf = (u, T) => Math.acos(Math.max(-1, Math.min(1, -dot(u, T)))) * 180 / Math.PI; // 0 = hanging along the body, 180 = straight overhead
  function girdle(def, p, J, T, TF, lat) {
    const eFix = [def.root].concat((p.fit || def.fit || []).map((x) => x.j)).some((j) => /^elb/.test(j || '')); // resting on the elbows: they stay put too
    const own = [[0, 0], [0, 0]], ge = arr(p.ge, 0), gp = arr(p.gp, 0); // an exercise's own extra lift / reach of the shoulders, degrees
    for (let i = 0; i < 2; i++) {
      const out = add(v3(0, 0, 0), lat, i === 0 ? 1 : -1), s0 = J['sho' + i], e0 = J['elb' + i], h0 = J['hand' + i], u = nrm(sub(e0, s0));
      const e = elevOf(u, T), f = dot(u, TF), behind = Math.max(0, -f) * sstep(110, 70, e);
      const up = tab(GIR.up, e) * (1 - behind) + Math.sin(R(ge[i])), fw = tab(GIR.fwd, e) + 0.1 * Math.max(0, f) - 0.14 * behind + Math.sin(R(gp[i]));
      let s1 = add(add(add(s0, T, up * CLAV), out, tab(GIR.out, e) * CLAV), TF, fw * CLAV);
      if (eFix) { J['sho' + i] = s1; continue; }
      if (def.bladesOnly) { const d = sub(s1, s0); J['sho' + i] = s1; J['elb' + i] = add(e0, d, 1); J['hand' + i] = add(h0, d, 1); continue; } // straight arms: the shoulder blades carry arm and hand along, so against a bar or the floor it is the body that moves
      // the hand stays exactly where it is. The elbow keeps its bend if the arm can take up the change (the drawn upper arm is
      // longer than a real one, 28 against 24, so there is room), otherwise it bends or straightens to suit.
      const a0 = len3(sub(e0, s0)), b0 = len3(sub(h0, e0)), cosE = Math.max(-1, Math.min(1, dot(sub(s0, e0), sub(h0, e0)) / (a0 * b0 || 1)));
      const aLo = Math.min(a0, 23), aHi = a0 * 1.02, aBent = Math.min(a0, 26);
      let d = len3(sub(h0, s1));
      if (d > aHi + b0 - 0.02) { d = aHi + b0 - 0.02; s1 = add(h0, nrm(sub(s1, h0)), d); } // out of reach: the shoulder gives way toward the hand
      const q = d * d - b0 * b0 * (1 - cosE * cosE), keep = Math.max(aLo, Math.min(aHi, q > 0 ? b0 * cosE + Math.sqrt(q) : aHi)), a = Math.max(Math.abs(d - b0) + 0.02, aBent + (keep - aBent) * sstep(0.2, -0.5, cosE));
      const v = nrm(sub(h0, s1)), x = (a * a - b0 * b0 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)), w0 = nrm(sub(h0, s0));
      let pole = sub(sub(e0, s0), add(v3(0, 0, 0), w0, dot(sub(e0, s0), w0))); pole = sub(pole, add(v3(0, 0, 0), v, dot(pole, v)));
      // A nearly straight arm has no real elbow side: whatever it had was rounding, and could bend the elbow backwards. It opens the way a
      // relaxed arm would, handing over to its own side as the bend grows.
      const fr = rollFrame(v, out, T, TF), pl = len3(pole), nat = restRoll(def, v, fr, T, i), mine = pl < 1e-3 ? nat : Math.atan2(-dot(pole, fr[1]), -dot(pole, fr[0])) * 180 / Math.PI;
      own[i] = [mine, pl];
      const r = R(mine + turnTo(mine, nat) * (1 - sstep(2.5, 9, pl)));
      pole = add(add(v3(0, 0, 0), fr[0], -Math.cos(r)), fr[1], -Math.sin(r));
      J['sho' + i] = s1; J['elb' + i] = add(add(s1, v, x), pole, h);
    }
    return own;
  }
  // Which way the biceps faces, for every exercise. The elbow is a hinge: a bent forearm folds toward the biceps, so a bent elbow
  // settles it. A straight arm takes the roll it has when nearly straight, or a relaxed arm's.
  // The roll is measured from the arm swung straight out of the side-raised pose, which has no jump anywhere an arm can really go.
  function rollFrame(u, out, T, TF) {
    const h = add(out, u), hh = Math.max(dot(h, h), 1e-4), sw = (a) => { const v = sub(a, add(v3(0, 0, 0), h, (2 * dot(a, h)) / hh)); return nrm(sub(v, add(v3(0, 0, 0), u, dot(v, u)))); };
    return [sw(TF), sw(T)]; // the biceps side and the top side of an arm that has not rolled
  }
  // the roll of a relaxed arm: biceps forward when hanging, turning up and in as it rises (flies keep their own rule)
  const restRoll = (def, u, fr, T, i) => { if (!def.thumbUp) { const n = 62 * sstep(10, 170, elevOf(u, T)), ref = rollRef(def)[i]; return n + turnTo(n, ref[0]) * ref[1]; } const f = flyFront(u, i); return Math.atan2(dot(f, fr[1]), dot(f, fr[0])) * 180 / Math.PI; };
  const turnTo = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
  function hinge(J, T, TF, lat, i) {
    const s = J['sho' + i], e = J['elb' + i], u = nrm(sub(e, s)), f = nrm(sub(J['hand' + i], e)), fr = rollFrame(u, add(v3(0, 0, 0), lat, i === 0 ? 1 : -1), T, TF), fx = sub(f, add(v3(0, 0, 0), u, dot(f, u)));
    const b = dot(f, u) < 0 ? 1 : len3(fx);
    return { u, f, fr, b, k: sstep(0.1, 0.5, b), roll: Math.atan2(dot(fx, fr[1]), dot(fx, fr[0])) * 180 / Math.PI };
  }
  // Where an arm goes straight in an exercise that also bends it, it keeps the roll it had just before: [degrees, how sure 0..1] for each arm.
  function rollRef(def) {
    if (def.rollRef) return def.rollRef;
    def.rollRef = [[0, 0], [0, 0]];
    const S = [[0, 0, 0], [0, 0, 0]];
    for (let n = 0; n <= 48; n++) solve3(def, poseAt(def, n / 48)).own.forEach(([r, pl], i) => { const k = sstep(3, 7, pl), w = k / (pl ** 6 + 1); // the least bent of the bent samples counts most
      S[i][0] += w * Math.cos(R(r)); S[i][1] += w * Math.sin(R(r)); S[i][2] = Math.max(S[i][2], k); });
    return (def.rollRef = S.map((s) => [Math.atan2(s[1], s[0]) * 180 / Math.PI, s[2]]));
  }
  function bicepsDirs(def, J, F, T, TF, lat) {
    return [0, 1].map((i) => {
      const H = hinge(J, T, TF, lat, i);
      let r = restRoll(def, H.u, H.fr, T, i); r += turnTo(r, H.roll) * H.k;
      const b = add(add(v3(0, 0, 0), H.fr[0], Math.cos(R(r))), H.fr[1], Math.sin(R(r)));
      const fe = cross(cross(H.u, b), H.f); // the forearm just below the elbow: the biceps side carried round the hinge
      F['ua' + i] = b; const n = 25 * Math.tanh(r / 60) + Math.sign(r) * 0.5 * Math.max(0, Math.abs(r) - 90), side = (x) => add(add(v3(0, 0, 0), H.fr[0], Math.cos(R(x))), H.fr[1], Math.sin(R(x))); F['us' + i] = side(n); F['um' + i] = side((n + r) / 2); // the deltoid end hardly rolls: the skin over the shoulder stays put while the elbow end turns
      F['fe' + i] = len3(fe) > 0.05 ? nrm(fe) : F['fa' + i];
      return H;
    });
  }
  // Smith squat: the bar can only go straight up and down, so the torso leans by just enough to keep it over one spot of the floor
  // Where the feet stand for the whole rep: taken once (per body) from pose a or b (def.plant)
  function plantOf(def, still) {
    if (def.plantAt && def.plantAt.BD === BD) return def.plantAt.q;
    const S = solve3(def, Object.assign({}, poseAB(def, def.plant === 'b' ? 1 : 0), { unplanted: 1 }), still), q = [S.J.ankle0, S.J.ankle1]; def.plantAt = { BD, q }; return q;
  }
  function smithLean(def, p, still) {
    const q = Object.assign({}, p, { held: 1 }), off = (t) => { q.t = t; const S = solve3(def, q, still); return backBar(S.J, S.F).x - S.J.ankle0.x - def.smith.ahead; };
    let t = p.t || 0, e = off(t); for (let n = 0; n < 4 && Math.abs(e) > 0.05; n++) { const d = off(t + 1) - e; if (Math.abs(d) < 0.1) break; t += clampN(-e / d, 12); e = off(t); } q.t = t; return q;
  }
  function solve3(def, p, still) { // still: the drawn figures have no collarbones, so their shoulders stay on the torso
    if (def.smith && def.smith.ahead != null && !p.held) p = smithLean(def, p, still);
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
    if (p.hb) { J.neck = add(J.neck, TF, -p.hb); J.head = add(J.head, TF, -p.hb); } // the head glides straight back (chin tuck)
    F.torso = TF; F.head = v3(Math.cos(R(t + hd)), Math.sin(R(t + hd)), 0);
    let ua = arr(p.ua, 4), fa = arr(p.fa, 2);
    const abd = arr(p.abd, 0), fabd = p.fabd != null ? arr(p.fabd, 0) : abd;
    // armsRef: arm angles were written for this torso angle; when the torso curls, the arms ride along with it
    if (def.armsRef != null) { const d = t - def.armsRef; ua = ua.map((x) => x - d); fa = fa.map((x) => x - d); }
    const th = arr(p.th, 0), sh = arr(p.sh, 0), labd = arr(p.labd, 0), slabd = p.slabd != null ? arr(p.slabd, 0) : labd;
    if (!def.roll) for (const i of [0, 1]) { const d = th[i] - sh[i]; if (d < 8 && d > -60) { const n = (Math.log(Math.exp(0.6 * d) + Math.exp(0.6)) / 0.6 - d) / 2; th[i] += n; sh[i] -= n; } } // v5: a knee never bends backwards: it stops just short of straight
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
      if (p.hp && !(def.hpOne && i)) { // rows under a bar: the hand's place is given from the shoulder (out from the chest, down the body), so the pull is one straight line and the elbow bends to suit
        const to = add(add(sho, TF, p.hp[0]), T, p.hp[1]); to.z = sg * (p.gz != null ? p.gz : def.gripZ || 28); // v4.9: p.gz = grip width in this pose; p.el = where the elbow points [forward, up the body, out]
        const r = reach(sho, to, p.el ? add(sho, add(add(v3(0, 0, sg * p.el[2]), T, p.el[1]), TF, p.el[0]), 20) : def.hpUp ? add(sho, add(v3(0, 0, sg), T, def.hpUp), 20) : add(sho, add(add(v3(0, 0, sg * 0.9), T, -1), TF, -0.7), 20)); elb = r.elb; hand = r.hand;
      }
      if (p.gr) { const g = p.gr[i], r = reach(sho, v3(g[0], g[1], g[2]), add(sho, v3(p.el[0], p.el[1], sg * p.el[2]), 20)); elb = r.elb; hand = r.hand; } // holding on to a wall: where each hand is from the hips
      if (p.hh) { const r = reach(sho, add(add(add(J.head, F.head, p.hh[0]), H, p.hh[1]), lat, sg * p.hh[2]), add(sho, add(TF, lat, sg * 1.2), 20)); elb = r.elb; hand = r.hand; } // fingertips beside the head, elbows out: they ride with the head
      if (def.vert != null) { const r = reach(sho, v3(def.vert, hand.y, hand.z), elb); elb = r.elb; hand = r.hand; } // a machine bar on upright rods: straight up and down, whatever the arms do
      if (p.hc) { // both hands on one thing (woodchop): where it is from the middle of the chest [forward, up, side], and both arms reach for it
        const r = reach(sho, v3(J.sho.x + p.hc[0], J.sho.y - p.hc[1], p.hc[2] + sg * (def.gripZ || 4)), add(sho, v3(0, 0.8, sg * 0.7), 20)); elb = r.elb; hand = r.hand;
      }
      if (def.elbowsIn) { // elbows turned in toward each other, hands where they are (goblet hold: elbows pass inside the knees)
        const ax = nrm(sub(hand, sho)), c = add(sho, ax, dot(sub(elb, sho), ax)), r = sub(elb, c), z = (q) => Math.abs(add(c, rotAxis(r, ax, q)).z); let g = 0; const d = z(4) < z(-4) ? 1 : -1; while (g < 60 && z(d * g) > def.elbowsIn) g += 2; elb = add(c, rotAxis(r, ax, d * g)); }
      J['sho' + i] = sho; J['elb' + i] = elb; J['hand' + i] = hand;
      F['ua' + i] = front(sub(elb, sho), TF); F['fa' + i] = front(sub(hand, elb), TF);
      const hj = v3(0, 0, sg * HIP_Z);
      const wide = def.roll ? 0 : BD.stance * Math.max(0, Math.min(1, 1 - labd[i] / 25));
      const dt = limb(th[i], labd[i] + wide, sg), ds = limb(sh[i], slabd[i] + wide * 0.3, sg);
      let knee = add(hj, dt, L.th), ank = add(knee, ds, L.sh);
      if (p.lp) { const r = legReach(hj, v3(p.lp[0], p.lp[1], sg * (11 + BD.stance * 0.7)), add(hj, v3(-0.4, -1, sg * (0.25 + BD.stance * 0.05)), 30)); knee = r.knee; ank = r.ank; } // leg press: where the foot is from the hip
      if (p.ft) { const g = p.ft[i], r = legReach(hj, v3(g[0], g[1], g[2]), add(hj, v3(p.kn[0], p.kn[1], sg * p.kn[2]), 30)); knee = r.knee; ank = r.ank; }
      if (def.kneesOut) { // the knees open round the line from hip to foot; hips and feet stay where they are
        const ax = nrm(sub(ank, hj)), c = add(hj, ax, dot(sub(knee, hj), ax)), r = sub(knee, c); if (len3(r) > 2) knee = add(c, rotAxis(r, ax, -sg * def.kneesOut * sstep(4, 18, len3(r)))); }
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
    if (!def.noClear && !p.raw) clearBody(def, J, F, T, TF, lat, p.ph);
    for (let i = 0; i < 2; i++) {
      F['ua' + i] = front(sub(J['elb' + i], J['sho' + i]), TF); F['fa' + i] = front(sub(J['hand' + i], J['elb' + i]), TF);
      if (fix) { const f = nrm(sub(J['hand' + i], J['elb' + i])), a = (F['ua' + i] = def.thumbUp ? flyFront(nrm(sub(J['elb' + i], J['sho' + i])), i) : armFront(J['sho' + i], J['elb' + i], J['hand' + i], T, TF)), tu = def.thumbUp ? v3(0, -1, 0) : a, b = sub(tu, add(v3(0, 0, 0), f, dot(tu, f))); if (len3(b) > 0.05) F['fa' + i] = nrm(b); }
    }
    if (def.hold === 'backbar') for (const i of [0, 1]) { // both hands on the bar behind the neck, elbows down
      const sg = i === 0 ? 1 : -1, s0 = J['sho' + i], b = backBar(J, F), r = reach(s0, v3(b.x, b.y, sg * (def.backGrip || 42)), add(add(s0, T, -20), add(TF, lat, -sg * 0.9), -9)); J['elb' + i] = r.elb; J['hand' + i] = r.hand; F['ua' + i] = front(sub(r.elb, s0), TF); F['fa' + i] = front(sub(r.hand, r.elb), TF);
    }
    { const u = 0.76; J.blade = add(add(J.hip, T, u * L.torso), TF, -(bAt(BD.b, u) - 1.4)); } // the skin over the lower shoulder blades: what a hip thrust turns on
    const pre = [0, 1].map((i) => ({ u: nrm(sub(J['elb' + i], J['sho' + i])), f: F['ua' + i] })); // for armFlips: the simple rule, before the shoulders move
    const own = still ? [[0, 0], [0, 0]] : girdle(def, p, J, T, TF, lat);
    const over = [0, 1].map((i) => sstep(60, 170, elevOf(nrm(sub(J['elb' + i], J['sho' + i])), T))); // arms overhead: the upper back arches a little (6 degrees an arm)
    const hinges = bicepsDirs(def, J, F, T, TF, lat);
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
      for (let it = 0; it < 3; it++) { // the toes' height depends on how the shin ends up, so fit, look, fit again
      const padOf = (o) => (o.pad != null ? o.pad : /^ankle/.test(o.j) && !def.roll ? footPad(toePitch(shinLean(J, +o.j[5]))) : PAD[o.j] || 0), pa = padOf(A), pb = padOf(B);
      move(0, A.y - pa - J[A.j].y);
      const c = J[A.j], q = J[B.j];
      const dx = q.x - c.x, dy = q.y - c.y, r = Math.hypot(dx, dy);
      const want = Math.max(-r, Math.min(r, B.y - pb - c.y));
      const a0 = Math.atan2(dy, dx);
      let a1 = Math.asin(want / r);
      if (dx < 0) a1 = Math.PI - a1;
      rotZ(c, ((a1 - a0) * 180) / Math.PI);
      if (!/^ankle/.test(A.j + '') && !/^ankle/.test(B.j)) break; }
    }
    // stand on the floor
    if (def.ground && !fit) {
      let low = -1e9;
      for (const k of def.ground) low = Math.max(low, J[k].y + (/^ankle/.test(k) && !def.roll ? footPad(toePitch(shinLean(J, +k[5]))) : PAD[k] || 0));
      move(0, FLOOR - low);
    }
    if (def.rest) restOn(def, J, F, def.mat ? FLOOR - 1.2 : def.bench ? def.bench.top : FLOOR);
    if (def.mat && def.rest === 'b' && def.hold) armsOnFloor(def, J);
    if (def.plant && !p.unplanted) { const q = plantOf(def, still); if (def.roll) { const e = J.elb0, h = J.hand0; move(q[0].x - J.ankle0.x, 0); J.elb0 = e; J.hand0 = h; } else for (const i of def.plantFeet || [0, 1]) { const r = legReach(J['hipj' + i], q[i], J['knee' + i]); J['knee' + i] = r.knee; J['ankle' + i] = r.ank; } } // v5: feet that stay where they stand
    if (p.heel) move(0, -p.heel);
    setFeet(def, J, F, p.heel || p.hl || 0, p.fp); // hl: heels up while the body stays put (seated)
    return { J, F, heel: p.heel || 0, hinge: hinges, own, pre, trunk: { tw, hb: p.hb || 0, cv: (p.cv || 0) - THOR * (over[0] + over[1]) } };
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
  const REG = ['', 'chest', 'abs', 'obliques', 'lats', 'lowerback', 'traps', 'delts', 'biceps', 'triceps', 'forearms', 'glutes', 'quads', 'hams', 'calves', 'shins'];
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
      else if (/Leg/.test(nm)) r = v.z < legZ - 0.01 ? 'calves' : v.z > legZ + 0.01 ? 'shins' : '';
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
    splitRig(root, q, bw);
    return { skinTone: custom ? custom.skin : null, scene: root, SU, bw, q, fb, len, region, soleY, frame, fingers: custom && custom.file && !custom.fingers ? null : prepFingers(q), g: gC, gh: custom ? gC : J3_GH, custom: !!custom, keep: custom ? new Set() : undefined };
  }
  // v4.9: extra bones, made here so any model with a plain skeleton gets them. An arm's skin is shared along its length between three
  // bones that swing together but roll by different amounts (near end, middle, far end), so a roll spreads along the arm instead of wringing the shoulder
  // or the wrist. Points can now follow up to 8 bones: the second four travel in skin2I / skin2W.
  const TWISTS = [['Arm', 'ForeArm', ['ArmUp', 'ArmMid', 'Arm']], ['ForeArm', 'Hand', ['ForeArm', 'ForeArmMid', 'ForeArmTw']]]; // bone, next joint, its near / middle / far bones
  function splitRig(root, q, bw) {
    const add = {}; // new bone name -> bind matrix
    for (const S of ['Left', 'Right']) for (const [a, , set] of TWISTS) for (const nb of set) if (nb !== a) add[S + nb] = bw[S + a];
    for (const S of ['Left', 'Right']) if (bw[S + 'Shoulder']) add[S + 'Scap'] = bw[S + 'Arm']; // shoulder blade: carries the side of the chest and upper back, below the collarbone
    // a back that bends: every model gets the three spine bones, and its trunk skin follows them by height
    const yh = q.Hips.y, yn = q.neck.y; if (!q.Spine01 || !q.Spine02 || !(q.Spine02.y < q.Spine01.y && q.Spine01.y < q.Spine.y)) {
      [['Spine02', 0.27], ['Spine01', 0.45], ['Spine', 0.66]].forEach(([n, f]) => { q[n] = new T.Vector3().lerpVectors(q.Hips, q.neck, f); const m = new T.Matrix4().makeTranslation(q[n].x, q[n].y, q[n].z); if (bw[n]) q[n].setFromMatrixPosition(bw[n]).setY(yh + f * (yn - yh)); else add[n] = m; });
    }
    const mids = [(q.Spine02.y + q.Spine01.y) / 2, (q.Spine01.y + q.Spine.y) / 2, (q.Spine.y + yn) / 2];
    const names = Object.keys(add), made = {}, meshes = [];
    root.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
    names.forEach((n) => { const b = new T.Bone(); b.name = n; b.applyMatrix4(add[n]); root.add(b); made[n] = b; bw[n] = add[n]; });
    const v = new T.Vector3(), ax = {}, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (const S of ['Left', 'Right']) for (const [a, c] of TWISTS) { const d = q[S + c].clone().sub(q[S + a]); ax[S + a] = [q[S + a], d.clone().divideScalar(d.lengthSq())]; }
    const done = new Set();
    for (const o of meshes) {
      const old = o.skeleton, at = {}, bones = old.bones.concat(names.map((n) => made[n])), inv = old.boneInverses.concat(names.map((n) => add[n].clone().invert()));
      bones.forEach((b, i) => { if (at[b.name] == null) at[b.name] = i; });
      o.bind(new T.Skeleton(bones, inv), o.bindMatrix.clone());
      const g = o.geometry; if (done.has(g)) continue; done.add(g);
      const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = p.count;
      const I0 = new Uint8Array(n * 4), W0 = new Uint16Array(n * 4), I1 = new Uint8Array(n * 4), W1 = new Uint16Array(n * 4);
      for (let i = 0; i < n; i++) {
        const w = {}; let tot = 0;
        for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > 0.002) { const nm = old.bones[si.getComponent(i, k)].name; w[nm] = (w[nm] || 0) + x; tot += x; } }
        if (tot > 0) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.bindMatrix);
          const tr = (w.Spine02 || 0) + (w.Spine01 || 0) + (w.Spine || 0);
          if (tr) { const a = sm(mids[0], mids[1], v.y), b = sm(mids[1], mids[2], v.y); w.Spine02 = tr * (1 - a); w.Spine01 = tr * (a - b); w.Spine = tr * b; }
          for (const S of ['Left', 'Right']) if (bw[S + 'Shoulder'] && (w[S + 'Shoulder'] || w[S + 'Arm'])) {
            const j = q[S + 'Arm'], cl = Math.abs(j.x - q[S + 'Shoulder'].x) || 0.16, low = (j.y - v.y) / cl, out = (v.x - j.x) * Math.sign(j.x) / cl, sh = w[S + 'Shoulder'] || 0, ar = w[S + 'Arm'] || 0;
            const d = sm(0, 0.75, low), m = sh * d, k = ar * d * (1 - sm(-0.35, 0.2, out)); // only the top of the chest turns with the collarbone; the ribs under the armpit don't swing out with the arm
            w[S + 'Shoulder'] = sh - m; w[S + 'Arm'] = ar - k; w[S + 'Scap'] = m + k;
          }
          for (const S of ['Left', 'Right']) for (const [a, , set] of TWISTS) {
            const x = w[S + a]; if (!x) continue;
            const A = ax[S + a], t = (v.x - A[0].x) * A[1].x + (v.y - A[0].y) * A[1].y + (v.z - A[0].z) * A[1].z, far = 0.5 * sm(0, 1, t) + 0.5 * Math.max(0, Math.min(1, t));
            w[S + a] = 0; w[S + set[0]] = x * Math.max(0, 1 - 2 * far); w[S + set[1]] = x * (1 - Math.abs(1 - 2 * far)); w[S + set[2]] = x * Math.max(0, 2 * far - 1);
          }
        }
        const L8 = Object.entries(w).filter((e) => e[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 8), sum = L8.reduce((t, e) => t + e[1], 0) || 1;
        L8.forEach(([nm, x], k) => { const I = k < 4 ? I0 : I1, W = k < 4 ? W0 : W1, j = i * 4 + (k & 3); I[j] = at[nm]; W[j] = Math.round(x / sum * 65535); });
      }
      g.setAttribute('skinIndex', new T.BufferAttribute(I0, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W0, 4, true));
      g.setAttribute('skin2I', new T.BufferAttribute(I1, 4)); g.setAttribute('skin2W', new T.BufferAttribute(W1, 4, true));
    }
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
  let DQ_LIN = 0.6; // v4.9: dual quaternions swell a sharp bend outward and plain blending thins it; a part of each keeps the shoulder and elbow their real size
  let DQ_ON = true, DQ_CUR = null; // v4.4.1: on. The elbow/wrist warping was two typos in the matrix inverse below (now fixed)
  const DQ_GLSL = `
uniform highp sampler2D dqTex; uniform float dqOn, dqLin;
#define DQ_G ${J3_G.toFixed(1)}
attribute vec4 skin2I, skin2W;
vec4 dqT(int i, int k) { return texelFetch(dqTex, ivec2(i * 5 + k, 0), 0); }
vec3 dqRot(vec4 R, vec3 x) { return x + 2.0 * cross(R.xyz, cross(R.xyz, x) + R.w * x); }
vec3 dqMove(vec4 R, vec4 D, vec3 x) { return dqRot(R, x) + 2.0 * (R.w * D.xyz - D.w * R.xyz + cross(R.xyz, D.xyz)); }
void dqBone(int i, float w, vec3 sv, vec4 r0, inout vec4 R, inout vec4 D, inout vec3 X, inout vec3 Lb) {
  if (w <= 0.0) return;
  vec4 r = dqT(i, 0), d = dqT(i, 1); if (dot(r, r0) < 0.0) { r = -r; d = -d; }
  R += w * r; D += w * d;
  vec4 a = dqT(i, 2), b = dqT(i, 3), c = dqT(i, 4); vec3 p = vec3(a.w, b.w, c.w), u = sv - p;
  vec3 q = p + vec3(dot(a.xyz, u), dot(b.xyz, u), dot(c.xyz, u));
  X += w * q; Lb += w * dqMove(r, d, q * DQ_G);
}
void dqBlend(vec3 sv, out vec4 R, out vec4 D, out vec3 X, out vec3 Lb) {
  Lb = vec3(0.0);
  R = vec4(0.0); D = vec4(0.0); X = vec3(0.0);
  vec4 r0 = dqT(int(skinIndex.x), 0);
  dqBone(int(skinIndex.x), skinWeight.x, sv, r0, R, D, X, Lb); dqBone(int(skinIndex.y), skinWeight.y, sv, r0, R, D, X, Lb);
  dqBone(int(skinIndex.z), skinWeight.z, sv, r0, R, D, X, Lb); dqBone(int(skinIndex.w), skinWeight.w, sv, r0, R, D, X, Lb);
  if (skin2W.x > 0.0) {
    dqBone(int(skin2I.x), skin2W.x, sv, r0, R, D, X, Lb); dqBone(int(skin2I.y), skin2W.y, sv, r0, R, D, X, Lb);
    dqBone(int(skin2I.z), skin2W.z, sv, r0, R, D, X, Lb); dqBone(int(skin2I.w), skin2W.w, sv, r0, R, D, X, Lb);
  }
  float l = max(length(R), 1e-6); R /= l; D /= l;
}
`;
  function dqPatch(sh) {
    sh.uniforms.dqTex = { get value() { return DQ_CUR; } };
    sh.uniforms.dqLin = { get value() { return DQ_LIN; } };
    sh.uniforms.dqOn = { get value() { return DQ_ON && DQ_CUR ? 1 : 0; } };
    sh.vertexShader = sh.vertexShader
      .replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n#ifdef USE_SKINNING\n' + DQ_GLSL + '#endif\n')
      .replace('#include <skinnormal_vertex>', `#ifdef USE_SKINNING
if (dqOn > 0.5) { vec4 nR, nD; vec3 nX, nL; dqBlend((bindMatrix * vec4(position, 1.0)).xyz, nR, nD, nX, nL);
  objectNormal = (bindMatrixInverse * vec4(dqRot(nR, (bindMatrix * vec4(objectNormal, 0.0)).xyz), 0.0)).xyz; } else {
#include <skinnormal_vertex>
}
#endif`)
      .replace('#include <skinning_vertex>', `#ifdef USE_SKINNING
if (dqOn > 0.5) { vec3 sv = (bindMatrix * vec4(transformed, 1.0)).xyz; vec4 qR, qD; vec3 qX, qL; dqBlend(sv, qR, qD, qX, qL);
  transformed = (bindMatrixInverse * vec4(mix(dqMove(qR, qD, qX * DQ_G), qL, dqLin), 1.0)).xyz; } else {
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
  function poseJ3(s, J, F) {
    const M3 = s.j3.M, { q, bw, fb, len, frame } = M3, bones = s.j3.bones;
    const V = (a) => new T.Vector3(a.x, -a.y, a.z);
    const xform = (p, Ft, Fb, gx, gy, piv) => new T.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(Ft).multiply(new T.Matrix4().makeScale(gx, gy, gx)).multiply(Fb.clone().transpose()).multiply(new T.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z));
    const set = (names, M) => names.forEach((nm) => { const b = bones[nm]; if (b) b.matrixWorld.multiplyMatrices(M, bw[nm]); });
    const g = M3.g;
    // torso: the model's hip-joint line sits on J.hip, the shoulder joints on the figure's shoulders
    const qP = q.LeftUpLeg.clone().add(q.RightUpLeg).multiplyScalar(0.5);
    const kT = (L.torso - 5) / (q.LeftArm.y - qP.y);
    const Mt = xform(V(J.hip), frame(V(F.torso), V(sub(J.sho, J.hip))), fb.up, g, kT, qP);
    // the back: each bone up the spine takes its share of the twist and of the curl or arch. The hips stay with the legs, the shoulders where the pose put them.
    const { tw = 0, cv = 0 } = s.trunk || {}, deg = Math.PI / 180, qS = new T.Vector3(qP.x, q.LeftArm.y, qP.z), chain = [[qP, 0, 0], [q.Spine02, 0.1, 0.2], [q.Spine01, 0.45, 0.6], [q.Spine, 1, 1]]; // [joint, share of twist, share of curl]
    const spine = (c0) => { let D = null; return chain.map(([j, st, sc]) => {
      const at = D ? j.clone().applyMatrix4(D) : j, Rj = new T.Matrix4().makeRotationX((cv * sc + c0) * deg).multiply(new T.Matrix4().makeRotationY(tw * (1 - st) * deg));
      return (D = new T.Matrix4().makeTranslation(at.x, at.y, at.z).multiply(Rj).multiply(new T.Matrix4().makeTranslation(-j.x, -j.y, -j.z))); }); };
    let Sp = spine(0);
    if (cv) { const e = qS.clone().applyMatrix4(Sp[3]).sub(qP); Sp = spine(-Math.atan2(e.z, e.y) / deg); }
    const Ms = Sp.map((D) => Mt.clone().multiply(D)), Mc = Ms[3]; // Mc: the chest
    ['Hips', 'Spine02', 'Spine01', 'Spine'].forEach((n, i) => set([n], Ms[i]));
    const Mti = Mc.clone().invert();
    // the figure's shoulders are wider than some bodies': that fixed gap is not movement, so the ribs ignore it and the collarbone takes half
    const tdir = nrm(sub(J.sho, J.hip)), sideways = cross(tdir, F.torso), rest = {};
    ['Right', 'Left'].forEach((S, i) => { const o = dot(sideways, sub(J.sho0, J.sho1)) * (i ? -1 : 1) > 0 ? 1 : -1; rest[S] = V(add(add(J.sho, tdir, -5), nrm(sideways), o * SHO_Z)).applyMatrix4(Mti).sub(q[S + 'Arm']); });
    // the collarbone turns (and gives a little) about its inner end so its outer end always meets the arm
    const clav = (S, sho) => {
      const p0 = q[S + 'Shoulder'], v0 = q[S + 'Arm'].clone().sub(p0), v1 = V(sho).applyMatrix4(Mti).addScaledVector(rest[S], -0.5).sub(p0), l0 = v0.length(), k = v1.length() / l0;
      v0.divideScalar(l0); v1.normalize();
      const { x, y, z } = v0, c = k - 1, St = new T.Matrix4().set(1 + c * x * x, c * x * y, c * x * z, 0, c * x * y, 1 + c * y * y, c * y * z, 0, c * x * z, c * y * z, 1 + c * z * z, 0, 0, 0, 0, 1);
      return Mc.clone().multiply(new T.Matrix4().makeTranslation(p0.x, p0.y, p0.z)).multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(v0, v1))).multiply(St).multiply(new T.Matrix4().makeTranslation(-p0.x, -p0.y, -p0.z));
    };
    // the neck takes half of a nod, the head the rest
    const Fh = frame(V(F.head), V(sub(J.head, J.neck))), qa = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(Mc).multiply(fb.up)), qb = new T.Quaternion().setFromRotationMatrix(Fh);
    const Mn = xform(q.neck.clone().applyMatrix4(Mc), new T.Matrix4().makeRotationFromQuaternion(s.trunk && s.trunk.hb ? qa.slerp(qb, 0.5).premultiply(new T.Quaternion().setFromAxisAngle(V(cross(F.torso, tdir)).normalize(), -Math.asin(Math.max(-0.5, Math.min(0.5, s.trunk.hb / 10))))) : qa.slerp(qb, 0.5)), fb.up, (g + M3.gh) / 2, (g + M3.gh) / 2, q.neck);
    set(['neck'], Mn);
    set(['Head', 'head_end', 'headfront'], xform(q.Head.clone().applyMatrix4(Mn), Fh, fb.up, M3.gh, M3.gh, q.Head));
    const HS = 1.65, gy = (s.P.grip === 'open' ? 3.4 : 4.9) * HS;
    const footH = (q.LeftFoot.y - M3.soleY) * g - PAD.ankle0;
    for (let i = 0; i < 2; i++) {
      const S = i ? 'Left' : 'Right'; // figure side 0 is +z, the body's right
      const sho = J['sho' + i], elb = J['elb' + i], hand = J['hand' + i];
      const fd = nrm(sub(hand, elb));
      let wristApp = s.P.flat && s.P.flat[i] ? add(hand, v3(0, FLAT_DROP, 0)) : s.wrist && s.wrist[i] ? s.wrist[i] : add(hand, fd, -gy);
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
      if (q[S + 'Shoulder']) {
        set([S + 'Shoulder'], clav(S, sho));
        const d = V(sho).applyMatrix4(Mti).sub(q[S + 'Arm']).sub(rest[S]).multiplyScalar(0.7);
        const lift = V(sub(elb, sho)).transformDirection(Mti).y; // arm overhead: the skin between chest and arm is pulled up and narrows
        d.x -= Math.sign(q[S + 'Arm'].x) * SCAP_IN * Math.abs(q[S + 'Arm'].x - q[S + 'Shoulder'].x) * sstep(0, 0.9, lift); d.y += 0.1 * Math.abs(q[S + 'Arm'].x - q[S + 'Shoulder'].x) * sstep(0, 0.9, lift);
        set([S + 'Scap'], Mc.clone().multiply(new T.Matrix4().makeTranslation(d.x, d.y, d.z)));
      }
      const curl = sstep(0.5, -0.7, dot(nrm(sub(elb, sho)), nrm(sub(hand, elb)))); // a bent arm swells a little in the middle
      for (const [n, fr] of [['Arm', F['ua' + i]], ['ArmMid', F['um' + i]], ['ArmUp', F['us' + i]]]) set([S + n], xform(V(sho), frame(V(fr), V(sub(elb, sho))), fb[S + 'Arm'], n === 'ArmMid' ? g * (1 + 0.1 * curl) : g, len3(sub(elb, sho)) / len[S + 'Arm'], q[S + 'Arm']));
      // forearm ends at the wrist of the fingered hand (stretched along its length only, so it keeps its thickness)
      const kF = Math.max(0.3 * g, len3(sub(wristApp, elb)) / len[S + 'ForeArm']);
      const fdir = V(Mreal ? nrm(sub(wristApp, elb)) : fd), hz = s.hf[i][2];
      const Ffa = frame(i === 0 ? hz.clone().negate() : hz.clone(), fdir); // the wrist end turns with the hand, the elbow end with the elbow
      set([S + 'ForeArm'], xform(V(elb), frame(V(F['fe' + i]), fdir), fb[S + 'ForeArm'], g, kF, q[S + 'ForeArm']));
      { const a = V(F['fe' + i]).normalize(), b = (i === 0 ? hz.clone().negate() : hz.clone()).normalize(), m = a.clone().add(b); // halfway between the two ends (square to both if they face opposite ways)
        set([S + 'ForeArmMid'], xform(V(elb), frame(m.lengthSq() > 0.02 ? m : a.cross(fdir), fdir), fb[S + 'ForeArm'], g, kF, q[S + 'ForeArm'])); }
      set([S + 'ForeArmTw'], xform(V(elb), Ffa, fb[S + 'ForeArm'], g, kF, q[S + 'ForeArm']));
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
      const ankT = add(ank, F['sole' + i], footH); // the shoe's sole lands where the figure's foot is
      const Fsh = frame(V(F['sh' + i]), V(sub(ankT, knee)));
      set([S + 'Leg'], xform(V(knee), Fsh, fb[S + 'Leg'], g, len3(sub(ankT, knee)) / len[S + 'Leg'], q[S + 'Leg']));
      // the foot turns on its own (solve3 says which way: flat, up on the toes, or hanging), the toes stay flat while they carry weight
      const Mfoot = xform(V(ankT), frame(V(F['foot' + i]), V(F['sole' + i])), fb.up, g, g, q[S + 'Foot']), tn = F['toe' + i];
      set([S + 'Foot'], Mfoot);
      set([S + 'ToeBase'], xform(q[S + 'ToeBase'].clone().applyMatrix4(Mfoot), frame(V(tn), V(v3(tn.y, -tn.x, 0))), fb.up, g, g, q[S + 'ToeBase']));
    }
  }
  // v4.9: the model's own size, measured once from its mesh (dials included), in figure units about the hip joint: see BODY0
  function bodyOf(M) {
    if (M.bd) return M.bd;
    const q = M.q, g = M.g, py = q.LeftUpLeg.y, pz = (q.LeftUpLeg.z + q.RightUpLeg.z) / 2, kT = (L.torso - 5) / (q.LeftArm.y - py), v = new T.Vector3(), d = new T.Vector3();
    const f = Array(BN).fill(0), b = Array(BN).fill(0), h = Array(BN).fill(0), thF = [0, 0, 0, 0, 0, 0], thO = [0, 0, 0, 0, 0, 0], th = [[], [], [], [], [], []], ua = [], fa = [], hip = q.LeftUpLeg, kn = q.LeftLeg, lt = hip.distanceTo(kn), ax = kn.clone().sub(hip).normalize();
    let main = null; M.scene.traverse((o) => { if (o.isSkinnedMesh && !main) main = o; });
    const along = (A, B, out, t0, t1) => { const l = A.distanceTo(B), u = B.clone().sub(A).divideScalar(l); d.copy(v).sub(A); const t = d.dot(u) / l; if (t > t0 && t < t1) out.push(d.addScaledVector(u, -d.dot(u)).length() * g); };
    const pos = main.geometry.attributes.position, si = main.geometry.attributes.skinIndex, sw = main.geometry.attributes.skinWeight, mp = main.geometry.morphAttributes.position, inf = main.morphTargetInfluences, names = main.skeleton.bones.map((x) => x.name);
    const st = Math.max(1, Math.floor(pos.count / 30000));
    for (let i = 0; i < pos.count; i += st) {
      v.fromBufferAttribute(pos, i);
      if (mp && inf) mp.forEach((a, k) => { if (inf[k]) { d.fromBufferAttribute(a, i); v.addScaledVector(d, inf[k]); } });
      v.applyMatrix4(main.bindMatrix);
      let bw = 0, nm = ''; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; nm = names[si.getComponent(i, k)] || ''; } }
      if (/^LeftUpLeg/.test(nm)) { d.copy(v).sub(hip); const t = d.dot(ax) / lt; if (t >= 0 && t < 1.1) { const k = Math.min(5, Math.round(t * 5)); th[k].push(d.addScaledVector(ax, -d.dot(ax)).length() * g); if (Math.abs(d.x) < 0.7 * d.z) thF[k] = Math.max(thF[k], d.z * g); if (Math.abs(d.z) < 0.7 * d.x * Math.sign(hip.x)) thO[k] = Math.max(thO[k], Math.abs(d.x) * g); } }
      if (/^LeftForeArm/.test(nm)) along(q.LeftForeArm, q.LeftHand, fa, 0.1, 0.5);
      else if (/^LeftArm/.test(nm)) along(q.LeftArm, q.LeftForeArm, ua, 0.5, 0.9);
      else if (/^(Hips|Spine|LeftShoulder|RightShoulder|LeftScap|RightScap|neck)/.test(nm) || (/UpLeg/.test(nm) && v.y > py - 0.02)) {
        const u = ((v.y - py) * kT) / L.torso, k0 = Math.round((u + 0.25) / 0.05);
        for (const k of [k0 - 1, k0, k0 + 1]) if (k >= 0 && k < BN) { const x = Math.abs(v.x) * g, z = (v.z - pz) * g; if (z > 0) f[k] = Math.max(f[k], z); else b[k] = Math.max(b[k], -z); h[k] = Math.max(h[k], x); }
      }
    }
    const mean = (a, e) => (a.length ? a.reduce((x, y) => x + y) / a.length : e);
    for (let k = 0; k < BN; k++) { const u = bu(k), e = sstep(-0.25, -0.12, u); f[k] = (f[k] || 12) * e; b[k] = (b[k] || 10) * e; h[k] = Math.min(h[k] || 16, u > 0.75 ? SHO_Z - 2 : 99) * e; }
    const T5 = th.map((a, k) => mean(a, BODY0.th[k])), fat = Math.max(T5[1], T5[2], T5[3]);
    // thick thighs stand a little wider, so the legs lie side by side instead of inside each other
    return (M.bd = { f, b, h, th: T5, thF: thF.map((x, k) => Math.max(x, T5[k] * 0.9)), thO: thO.map((x, k) => Math.max(x, T5[k] * 0.9)), ua: mean(ua, 5.5), fa: mean(fa, 4.2), stance: Math.min(11, Math.max(0, (Math.asin(Math.min(0.3, Math.max(0, (fat * 0.9 - HIP_Z) / 24))) * 180) / Math.PI)) });
  }
  // The model's own foot, measured once: the ball's distance ahead of the ankle and its height
  function footOf(M) { const q = M.q, A = q.RightFoot, B = q.RightToeBase; return M.ft || (M.ft = B ? { a: Math.max(6, Math.min(14, Math.hypot(B.x - A.x, B.z - A.z) * M.g)), tb: Math.max(1.5, Math.min(5, (B.y - M.soleY) * M.g)) } : FOOT0); }
  const JAKE = { skin: 0xd59a6f, tank: 0x16a184, shorts: 0x15171b, shoe: 0xf1f1ee, hair: 0x22160f, sock: 0xe8e8e4 };
  // v4.4: two plain drawn figures anyone can pick. Same rig and moves as everyone else.
  const BASIC = {
    male: { skin: 0xc98d68, tank: 0x2f6fd6, shorts: 0x1e2228, shoe: 0x2a2e33, hair: 0x2a1c12, sock: 0xe8e8e4, eye: 0x2b1d14, clean: true,
      fit: { torso: [0.88, 0.42], ua: 0.84, fa: 0.86, th: 0.9, sh: 0.92, hip: 0.92, delt: 0.8 }, ghost: { torso: [0.86, 0.12], deep: 0.88, ua: 0.6, fa: 0.68, th: 0.84, sh: 0.9, hip: 0.86, delt: 0.58 } },
    female: { skin: 0xe0ac88, tank: 0xd24d7a, shorts: 0x1b1d22, shoe: 0xf1f1ee, hair: 0x5a3720, sock: 0xe8e8e4, eye: 0x5b3a1e, clean: true, long: true, legs: true,
      fit: { torso: [0.8, 0.32], ua: 0.7, fa: 0.76, th: 0.86, sh: 0.86, hip: 0.92, delt: 0.68 }, ghost: { torso: [0.78, 0.12], deep: 0.84, ua: 0.55, fa: 0.64, th: 0.82, sh: 0.86, hip: 0.86, delt: 0.53 } },
  };
  const honestOn = () => { try { return localStorage.getItem('gfj.honest') === '1'; } catch (e) { return false; } };
  // ---------- hands: which way the palm faces for each exercise ----------
  // over = palms down/back (pronated), under = palms up/forward (supinated), neutral = palms facing each other, open = flat hand
  const GRIP = {
    band_pushdown: 'over',     db_curl: 'under', bb_curl: 'under', cable_curl: 'under', ez_curl: 'under', band_curl: 'under', band_row: 'neutral', incline_curl: 'under', conc_curl: 'under', chinup: 'under',
    hammer_curl: 'neutral', rope_hammer_curl: 'neutral', neutral_pullup: 'neutral', dip: 'neutral', db_row: 'neutral', cs_db_row: 'neutral',
    db_bo_row: 'neutral', kb_gorilla_row: 'neutral', sa_cable_row: 'neutral', seated_cable_row: 'neutral', db_kickback: 'neutral', cable_kickback: 'neutral',
    db_fly: 'neutral', floor_fly: 'neutral', rear_delt_fly: 'neutral', db_oh_ext: 'neutral', landmine_press: 'neutral', kb_press: 'neutral',
    db_bench: 'over', db_incline: 'over', db_floor_press: 'over', db_shoulder_press: 'over', standing_db_press: 'over', db_lateral: 'over', db_front_raise: 'over',
    reverse_curl: 'over', cable_lateral: 'neutral', face_pull: 'neutral', pallof: 'neutral', woodchop: 'neutral', db_thruster: 'neutral',
    fb_arnolddumbbellpress: 'under', fb_renegaderow: 'neutral', fb_australianchinup: 'over', fb_trxrow: 'neutral', fb_uprightrow: 'over', fb_barbellshrug: 'over',
    farmers_walk: 'neutral', kb_farmers_walk: 'neutral',
    standing_arnold: 'under', sa_db_press: 'over', seated_rear_delt: 'neutral', underhand_rear_delt: 'under', cable_rear_delt_fly: 'neutral', cable_front_raise: 'over', lat_to_front: 'over',
    btb_cable_lateral: 'neutral', kb_bottoms_up: 'neutral', prone_y: 'neutral', prone_t: 'over', prone_w: 'neutral', kb_row: 'neutral', kb_bo_row: 'neutral', rev_bb_row: 'under', pendlay_row: 'over',
    tbar_row: 'neutral', hk_cable_row: 'neutral', wide_pulldown: 'over', rev_pulldown: 'under', vbar_pulldown: 'neutral', wide_pullup: 'over', neg_pullup: 'over', dead_hang: 'over', boulder_climb: 'over', finger_hang: 'over',
    db_rolling_ext: 'neutral', db_handle_pushup: 'neutral', cross_cable_ext: 'neutral', sa_kb_floor_press: 'over', hk_sa_pulldown: 'neutral', db_wrist_curl: 'under', db_rev_wrist_curl: 'over', band_pullup: 'over', scap_pullup: 'over', seated_db_calf_raise: 'neutral', side_er: 'neutral', band_er: 'neutral', db_scaption: 'neutral', suitcase_carry: 'neutral',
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
    if (def.grips) return 'neutral';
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
    if (def.cycle) return def.cycle(s); // v4.16: climbing: a loop that never turns back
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
        const gap = (p) => { const J = solve3(def, Object.assign({}, p, { raw: 1 })).J; return J.mid.x - (J.knee0.x + J.knee1.x) / 2; };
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
  // v4.9: real lifting tempo. A def's `tempo` is seconds for [the effort, squeeze at its end, the lowering, reset at the bottom]; `down` = pose a to b is the lowering.
  // The effort is slowest a little before halfway (the sticking point: speed on a heavy press peaks early, dips near 45% and peaks again near 90%,
  // PMC8139344; a working set gets a milder dip). The lowering is an even, controlled speed. Moves with their own `period` keep the plain timing.
  const TEMPO = [1.15, 0.3, 1.65, 0.25];
  const timed = (def) => (def.period || (clipOf(def) && !(def.mocapFit && def.tempo)) ? null : def.tempo || TEMPO);
  const curve = (v) => { const N = 240, a = [0]; for (let i = 0; i < N; i++) a.push(a[i] + 1 / v((i + 0.5) / N)); // speed at each point of the way -> place at each moment
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; const w = x * a[N]; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= w) lo = m; else hi = m; } return (lo + (w - a[lo]) / (a[hi] - a[lo])) / N; }; };
  const ends = (x, p, q) => Math.pow(Math.min(1, x / p), 0.6) * Math.pow(Math.min(1, (1 - x) / q), 0.6);
  const LIFT = curve((x) => ends(x, 0.16, 0.2) * (1 - 0.38 * Math.exp(-(((x - 0.45) / 0.17) ** 2)))), LOWER = curve((x) => ends(x, 0.22, 0.26));
  const periodOf = (def) => { const c = clipOf(def), t = timed(def); return t ? Math.round((t[0] + t[1] + t[2] + t[3]) * 1000) * (def.alt ? 2 : 1) : c ? c.period : def.period || 2600; };
  // Where the rep is at phase ph: s = 0 at pose a, 1 at pose b; dir = which way it is going; eff = seconds since the effort ended (for the settle), lung = how full the chest is
  function repAt(def, ph) {
    const t = timed(def); ph = ((ph % 1) + 1) % 1;
    if (!t) return null;
    const [up, top, low, bot] = t, sum = up + top + low + bot, T1 = def.down ? low : up, H1 = def.down ? bot : top, T2 = def.down ? up : low, H0 = def.down ? top : bot;
    let x = ph * sum - H0 / 2, s, dir = 0;
    const f1 = def.down ? LOWER : LIFT, f2 = def.down ? LIFT : LOWER;
    if (x < 0) s = 0; else if (x < T1) { s = f1(x / T1); dir = 1; } else if (x < T1 + H1) s = 1; else if (x < T1 + H1 + T2) { s = 1 - f2((x - T1 - H1) / T2); dir = -1; } else s = 0;
    // breath: in on the way down, held through the hard part, out past it; and the settle after the effort stops
    const e0 = def.down ? T1 + H1 : 0, q = ((((ph * sum - H0 / 2 - e0) % sum) + sum) % sum); // seconds since the effort began
    const lung = 1 - sstep(0.55 * up, up + 0.5 * top + 0.15, q) + sstep(up + top + 0.1 * low, sum - 0.15 * bot, q);
    const w = q - up * 0.97, settle = w > 0 ? (w / 0.16) * Math.exp(1 - w / 0.16) * (1 - sstep(0.7, 1.1, w)) : 0;
    const over = x < T1 + H1 + T2 ? sstep(T1 - 0.1, T1 + H1, x) : 0; // palms turned over at the top (def.turnOver)
    return { s, dir, lung, settle, over };
  }
  // A borrowed clip played at that tempo: the moment of the clip where the body is this far through the move, on its way out or back.
  function clipPhase(clip, s, dir) {
    if (!clip.inv) { const n = 240, up = [], dn = []; for (let i = 0; i <= n; i++) { up.push(clamp01(cr(clip.depth, clip.peak * i / n))); dn.push(clamp01(cr(clip.depth, 1 - (1 - clip.peak) * i / n - 1e-6))); } for (const a of [up, dn]) for (let i = 1; i <= n; i++) a[i] = Math.max(a[i], a[i - 1] + 1e-5); clip.inv = [up, dn]; }
    const a = clip.inv[dir < 0 ? 1 : 0], n = a.length - 1; let lo = 0, hi = n; const w = a[0] + (a[n] - a[0]) * s;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= w) lo = m; else hi = m; }
    const k = (lo + clamp01((w - a[lo]) / (a[hi] - a[lo]))) / n; return dir < 0 ? 1 - (1 - clip.peak) * k - 1e-6 : clip.peak * k;
  }
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  // How far each joint trails the one it hangs from (fraction of a rep): the torso leads, head, forearms and shins follow.
  const LAG = { hd: 0.035, fa: 0.03, fabd: 0.03, sh: 0.02, slabd: 0.02, tw: 0.015 };
  const avg = (v) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v || 0);
  const clampN = (x, m) => Math.max(-m, Math.min(m, x));
  // The live pose for phase ph (0..1) of the rep at time now (ms): what the animation loop plays.
  function poseLive(def, ph, now) {
    if (def.cycle) return def.cycle(ph);
    const clip = clipOf(def), rep = repAt(def, def.alt ? ph * 2 : ph), lagK = 2600 / periodOf(def); // joints trail by a time, not by a share of a longer rep
    const at = (q) => { const r = repAt(def, q); if (!r) return clip ? poseAt(def, q) : poseAB(def, ease2(q), (k) => ease2(q - (LAG[k] || 0)));
      if (clip) return poseAt(def, Math.min(0.999999, clipPhase(clip, r.s, r.s >= 1 ? 1 : r.dir)));
      return poseAB(def, r.s, (k) => repAt(def, q - (LAG[k] || 0) * lagK).s, r.dir); };
    const o = at(ph);
    // hop: the body travels from pose a's spot to pose b's in an arc this high (box jump: up and over the box's edge)
    if (def.alt && def.b) { // v4.4: the arms take turns: the second arm runs half a rep behind the first
      // one arm does a whole rep while the other waits at the bottom, so the two weights never meet in the middle
      const q0 = ph < 0.5 ? ph * 2 : 0, q1 = ph >= 0.5 ? (ph - 0.5) * 2 : 0;
      const o0 = at(q0), o1 = at(q1);
      Object.keys(o1).forEach((k) => { if (Array.isArray(o1[k]) && Array.isArray(o0[k])) o[k] = [o0[k][0], o1[k][1]]; });
    }
    if (def.hop && !clip && o.at) o.at = [o.at[0], o.at[1] - def.hop * Math.sin(Math.PI * ease2(ph))];
    const upright = (def.root === 'ankle' || (def.ground || []).some((g) => /ankle/.test(g))) && !def.mat && !def.roll && !def.fit;
    if (!clip && upright && def.b && !def.path) {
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
    // v4.9: breath and settle belong to the rep: chest full through the hard part, out as it eases, and a small sink when the weight stops
    const lift = rep ? 0.7 * (rep.lung - 0.5) - 0.5 * rep.settle : def.pullbar || def.dips ? 0 : 0.45 * Math.sin(now / 620);
    if (!def.pullbar && !def.dips) { o.shrug = (o.shrug || 0) + lift; if (o.hp) o.hp = [o.hp[0], o.hp[1] - lift]; } // hands on a set path keep it while the chest moves
    else if (rep) o.sh = arr(o.sh, 0).map((x) => x - 1.2 * rep.settle);
    if (rep && !def.path && upright) o.t = (o.t || 0) - 0.5 * rep.settle;
    if (def.turnOver && rep) o.turn = rep.over;
    o.ph = ph; // where in the rep this is (clearTable)
    return o;
  }
  function poseAB(def, s, sk, dir) { // dir: +1 on the way from a to b, -1 on the way back (only while playing)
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
    if (def.path) Object.assign(o, def.path(s, o, dir || 0)); // v4.9: a lift with a worked-out path: body and hands placed together, so the weight goes where it should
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
    const dark = new T.MeshStandardMaterial({ color: 0xb9b6b0, roughness: 0.6, metalness: 0.1 });
    const pad = new T.MeshStandardMaterial({ color: 0x4d4844, roughness: 0.85, metalness: 0 });
    const steel = new T.MeshStandardMaterial({ color: 0xd5d3cf, roughness: 0.32, metalness: 0.55 });
    const iron = new T.MeshStandardMaterial({ color: 0x7d7a77, roughness: 0.6, metalness: 0.1 });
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

    // v4.12: the two basic figures are slimmer than the classic one: fit = in exercises, ghost = on the Body page, where they line up with the muscle body
    const FIT = (basic && (id === 'body_ghost' ? basic.ghost : basic.fit)) || { torso: [0.95, 0.62], ua: 1, fa: 1, th: 1, sh: 1, hip: 1, delt: 1 };
    const thin = (k) => (FIT[k] === 1 ? null : () => [FIT[k], FIT[k]]);
    const torsoW = (t, front) => [0.66 * (FIT.deep || 1) * (front && t > 0.55 && t < 0.98 ? 1.14 : 1), FIT.torso[0] + FIT.torso[1] * sstep(0.22, 0.86, t)];
    // colours: grey everywhere (classic), or Jake's skin/clothes
    const C = jake ? {
      torso: (t) => (t > 0.965 ? PAL.skin : PAL.tank), skin: () => PAL.skin,
      th: (t) => (PAL.legs || t < 0.58 ? PAL.shorts : PAL.skin), shorts: () => PAL.shorts, shoe: () => PAL.shoe, sock: () => PAL.sock,
      sh: () => (PAL.legs ? PAL.shorts : PAL.skin),
      head: (x, y) => (y > (PAL.long ? 0.2 : 0.3) || (x < (PAL.long ? -0.1 : -0.25) && y > (PAL.long ? -0.7 : -0.35)) ? PAL.hair : PAL.skin),
    } : {};
    const DS = FIT.delt; // shoulder size
    const TK = jake ? 0.55 : null; // on clothes/skin the red tints less; the glow does the work
    const G = {
      torso: partGeom('torso', tg, torsoW, C.torso, TK), neck: partGeom('neck', tg, null, C.skin, TK), ua: partGeom('ua', tg, thin('ua'), C.skin, TK), fa: partGeom('fa', tg, thin('fa'), C.skin, TK),
      th: partGeom('th', tg, thin('th'), C.th, TK), sh: partGeom('sh', tg, thin('sh'), C.sh, TK),
      delt: blobGeom(9 * DS, 8.6 * DS, 8.8 * DS, tint(tg.delts), null, C.skin, TK), elbow: blobGeom(4.5 * FIT.fa, 4.5 * FIT.fa, 4.5 * FIT.fa, null, null, C.skin), knee: blobGeom(5.4 * FIT.sh, 5.4 * FIT.sh, 5.4 * FIT.sh, null, null, C.sh || C.skin),
      pelvis: blobGeom(11.5 * (FIT.deep || 1), 10, 15 * FIT.hip, tint(tg.glutes), (x, y) => sstep(0.05, -0.45, x) * sstep(0.5, -0.1, y), C.shorts, TK),
      head: blobGeom(7.4, 9, 7.2, null, null, C.head), chin: blobGeom(4.6, 4.2, 5.4, null, null, C.skin), hand: blobGeom(3.3, 4.8, 2.4, null, null, C.skin), thumb: blobGeom(1.4, 2.6, 1.4, null, null, C.skin),
      foot: blobGeom(3.2, 8.6, 4.1, null, null, C.shoe),
      hipj: blobGeom(9.6 * FIT.hip, 9.6 * FIT.hip, 9.6 * FIT.hip, tint(tg.glutes), (x) => sstep(0.1, -0.5, x) * 0.9, C.shorts, TK), ankle: blobGeom(3.3, 3.3, 3.3, null, null, C.sock),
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
        if (m.userData.lookU) m.userData.lookU.uForm.value = 1; // these views are lit flat; the body's own shader adds the form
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
      // v4.9: the body's muscle shading is painted dark red (inner arms, thighs): bring those spots back to his own skin tone. His head keeps its paint.
      const calm = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n  diffuseColor *= texture2D(map, vMapUv, -1.2);\n#endif') // sharper copy of the texture, so skin does not bleed into the black shorts in small pictures
        .replace('diffuseColor.rgb = c; }', 'float sk = smoothstep(0.05, 0.16, c.r - c.b) * smoothstep(0.03, 0.09, c.r - c.g) * smoothstep(0.12, 0.24, c.r); c.g = max(c.g, mix(c.g, c.r * 0.72, sk * 0.8)); c.b = max(c.b, mix(c.b, c.r * 0.58, sk * 0.8)); c *= 1.0 + 0.3 * sk * smoothstep(0.62, 0.3, c.r); diffuseColor.rgb = c; }'); };
      { const base = mm.onBeforeCompile; mm.onBeforeCompile = function (sh) { base(sh); if (this !== mm) { dqPatch(sh); return; } calm(sh); dqPatch(sh); }; mm.customProgramCacheKey = () => 'j3body'; }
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
    // ---- equipment ---- (v4.9: real sizes, 1 unit = 1.05 cm; pads sit where this body's own back, chest and thighs are)
    const props = { hold: [], extents: [], mini: [] };
    const ext = (x0, y0, x1, y1) => props.extents.push([x0, y0], [x1, y1]);
    const tag = (o, kind) => { if (kind) o.userData.prop = kind; return o; };
    const box = (w, h, d, x, y, z, m, kind) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m || dark); o.position.set(x, -y, z || 0); scene.add(o); ext(x - w / 2, y - h / 2, x + w / 2, y + h / 2); return tag(o, kind); };
    const cyl = (r, l, m, seg) => new T.Mesh(new T.CylinderGeometry(r, r, l, seg || 16), m);
    const zbar = (r, l, x, y, z, m, kind, seg) => { const o = cyl(r, l, m, seg); o.rotation.x = Math.PI / 2; o.position.set(x, -y, z || 0); scene.add(o); return tag(o, kind); }; // a round bar or roller running side to side
    const strand = (r, m, kind) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), m); scene.add(o); return tag(o, kind); };
    const stretch = (o, a, b) => { place(o, a, b); o.scale.set(1, Math.max(0.01, len3(sub(b, a))), 1); return o; };
    const pipe = (a, b, r, m, kind) => stretch(strand(r, m || iron, kind), a, b);
    const slab = (a, b, thick, wide, m, kind) => { const l = len3(sub(b, a)), o = new T.Mesh(new T.BoxGeometry(thick, l, wide).translate(0, l / 2, 0), m || pad); place(o, a, b); scene.add(o); ext(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)); return tag(o, kind); }; // a flat pad or beam from a to b
    const plates = new T.MeshStandardMaterial({ color: 0x8a8783, roughness: 0.6, metalness: 0.15 });
    // an open weight-stack tower: two slim uprights with the stack low between them, so the body shows through
    const tower = (x, z, top, across) => { // across: the uprights stand side by side along z (default) or along x
      const w = 9; for (const s of [-w, w]) box(4, FLOOR - top, 4, x + (across ? s : 0), (top + FLOOR) / 2, z + (across ? 0 : s), iron);
      box(across ? 24 : 7, 5, across ? 7 : 24, x, top, z, iron); box(across ? 26 : 16, 3, across ? 16 : 26, x, FLOOR - 1.5, z, iron);
      for (let n = 0; n < 7; n++) box(across ? 13 : 9, 5.2, across ? 9 : 13, x, FLOOR - 8 - n * 6.2, z, plates);
      for (const s of [-3.5, 3.5]) pipe(v3(x + (across ? s : 0), top, z + (across ? 0 : s)), v3(x + (across ? s : 0), FLOOR - 4, z + (across ? 0 : s)), 0.7, steel);
    };
    FT = j3 ? footOf(M3) : FOOT0; BD = j3 ? bodyOf(M3) : BODY0; PAD.hand0 = PAD.hand1 = j3 && M3.custom ? 5.5 : 3.5;
    def.grip3 = gripFor(id, def);
    const A = solve3(def, poseAt(def, 0)), B = solve3(def, poseAt(def, 1));
    const auto = (spec) => { // a surface placed under a joint at pose a or b
      const src = spec.pose === 'b' ? B : A, j = src.J[spec.at];
      return { x: j.x + (spec.dx || 0), top: spec.top != null ? spec.top : j.y + (PAD[spec.at] || 0) };
    };
    const deepest = (side, u0, u1) => { let m = 0; for (let u = u0; u <= u1; u += 0.05) m = Math.max(m, bAt(side, u)); return m; };
    // a pad lying along the torso, touching the back (or the chest): u0..u1 = from where to where on the torso, 0 the hips and 1 the shoulders
    const torsoPad = (S, side, u0, u1, wide, thick = 6) => {
      const J = S.J, t = nrm(sub(J.sho, J.hip)), n = side === 'b' ? sub(v3(0, 0, 0), S.F.torso) : S.F.torso, off = deepest(BD[side], Math.max(u0, side === 'b' ? 0.1 : 0.3), Math.min(u1, 0.95)) - 0.6 + thick / 2;
      const at = (u) => add(add(J.hip, t, u * L.torso), n, off); return { a: at(u0), b: at(u1), o: slab(at(u0), at(u1), thick, wide, pad, 'pad') };
    };
    const flatBench = (x0, x1, top, zc = 0, depth = 28) => { // pad on a spine, with a cross foot at each end
      box(x1 - x0, 6, depth, (x0 + x1) / 2, top + 3, zc, pad, 'pad'); const legH = FLOOR - top - 6, l = Math.min(12, (x1 - x0) / 4);
      for (const x of [x0 + l, x1 - l]) { box(5, legH, 6, x, top + 6 + legH / 2, zc, iron); box(5, 3, depth, x, FLOOR - 1.5, zc, iron); }
      box(x1 - x0 - 2 * l, 4, 5, (x0 + x1) / 2, top + 8, zc, iron);
    };
    if (def.bench) {
      const b = def.bench.at ? (() => { const a = auto(def.bench); const w = def.bench.w || 90, e = def.bench.edge != null ? def.bench.edge : 10; const x0 = def.bench.side === 'right' ? a.x - e : a.x - (w - e); return { x0, x1: x0 + w, top: a.top }; })() : def.bench;
      // v3.5: a hand resting on the bench is really on its pad (the pad used to sit at the centre line, so a side hand hung off it)
      let zc = 0, depth = 28; const at = def.bench.at;
      if (at && /^hand[01]$/.test(at)) { const h = A.J[at], o = A.J[at === 'hand0' ? 'hand1' : 'hand0']; if (Math.abs(o.y - h.y) < 2) depth = Math.max(26, 2 * Math.max(Math.abs(h.z), Math.abs(o.z)) + 14); else { zc = h.z; depth = 28; } }
      flatBench(b.x0, b.x1, b.top, zc, depth);
    }
    if (def.incline) { // seat plus a tilted back pad, lying along the back
      const c = def.incline, seatTop = c.seat || 152;
      flatBench(c.x - 4, c.x + 26, seatTop);
      const P0 = torsoPad(A, 'b', 0.06, 1.32, 28), m = add(P0.a, sub(P0.b, P0.a), 0.55);
      if (def.machine !== 'legpress') pipe(add(m, A.F.torso, -3), v3(m.x + 4, FLOOR - 2, 0), 2.2);
      else pipe(add(m, A.F.torso, -3), v3(m.x - 6, FLOOR - 2, 0), 2.6);
      box(5, 3, 34, m.x - 1, FLOOR - 1.5, 0, iron);
    }
    if (def.chestPad) { // incline pad under the chest, parallel to the torso
      const P0 = torsoPad(A, 'f', 0.42, 1.0, 24), m = add(P0.a, sub(P0.b, P0.a), 0.35);
      pipe(add(m, A.F.torso, 3), v3(m.x + 6, FLOOR - 2, 0), 2.4); box(44, 3, 6, m.x + 10, FLOOR - 1.5, 0, iron); box(5, 3, 34, m.x + 30, FLOOR - 1.5, 0, iron);
    }
    if (def.box) { const b = def.box.at ? (() => { const a = auto(def.box), f = def.box.front != null ? def.box.front : 22; return { x0: a.x + f - 40, x1: a.x + f, top: a.top }; })() : def.box; box(b.x1 - b.x0, FLOOR - b.top, b.wide || 34, (b.x0 + b.x1) / 2, (b.top + FLOOR) / 2, b.z || 0, pad, 'pad'); }
    if (def.wall) { // a wall behind the back, or in front of the forearms
      const wm = new T.MeshStandardMaterial({ color: 0x59626b, roughness: 0.95 }), h = def.wall === 'back' ? 178 : 206, x = def.wall === 'back' ? Math.min(A.J.hip.x - deepest(BD.b, -0.15, 0.3), A.J.sho.x - deepest(BD.b, 0.5, 0.95)) - 1 : Math.max(A.J.hand0.x, A.J.elb0.x, B.J.hand0.x, B.J.elb0.x) + BD.fa * 0.85 + 1.8;
      box(3, h, 84, x + (def.wall === 'back' ? -1.5 : 1.5), FLOOR - h / 2, 0, wm);
    }
    const wallMat = (lit, flat) => (j3 ? lit : new T.MeshBasicMaterial({ color: flat })); // the drawn figures' blue back light would turn a big wall bright blue
    if (def.climb) { // v4.16: an indoor bouldering wall. The panel stays; its seams, bolt holes and holds slide down past him and repeat every two cycles
      const C = def.climb, g = new T.Group(), rnd = ((n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; })(77), span = 2 * C.H, m = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r || 0.8 });
      const panel = new T.Mesh(new T.BoxGeometry(4, 900, 900), wallMat(m(0x6b7680, 0.95), 0x46505a)); panel.position.set(C.wall + 2, -C.hip[1], 0); scene.add(panel);
      const blob = (seed) => { const o = new T.SphereGeometry(1, 20, 14), q = o.attributes.position, v = new T.Vector3(); for (let k = 0; k < q.count; k++) { v.fromBufferAttribute(q, k); const f = 1 + 0.13 * Math.sin(3 * v.y + seed) + 0.11 * Math.sin(4 * v.z + 2 * seed) + 0.08 * Math.sin(5 * v.x - seed); q.setXYZ(k, v.x * f, v.y * f, v.z * f); } o.computeVertexNormals(); return o; };
      const geo = [1, 2.3, 4.1, 5.7].map(blob), route = m(0xf2b61c, 0.6), other = [0x3f8fd0, 0xd8506a, 0x47b07a, 0x8a62c9].map((c) => m(c, 0.7));
      const put = (ge, ma, y, z, h, w, d) => { const o = new T.Mesh(ge, ma); o.scale.set(d, h, w); o.position.set(C.wall, y - C.hip[1], z); g.add(o); return o; };
      const dots = [], seam = m(0x434c55, 1), bolt = new T.InstancedMesh(new T.CylinderGeometry(0.9, 0.9, 0.5, 8).rotateZ(Math.PI / 2), m(0x2d343b, 1), 9 * 4 * 15);
      const extra = Array.from({ length: 12 }, (_, k) => ({ y: ((Math.floor(k / 2) + 0.2 + 0.6 * rnd()) / 6) * span, z: (k % 2 ? 1 : -1) * (42 + ((k >> 1) * 29) % 72 + rnd() * 8), s: 3.2 + rnd() * 4, g: Math.floor(rnd() * 4), c: Math.floor(rnd() * 4) }));
      for (let r = -4; r < 5; r++) {
        const y0 = r * span;
        for (const l of C.limbs) for (const n of [0, 1]) { const h = C.hold(l, n + 2 * r); if (l.hand != null) put(geo[(n + l.hand * 2) % 4], route, h.y - 3.4, h.z, 4.2, 6.8, 6.4); else put(geo[(n + 1) % 4], route, h.y - 7.6, h.z, 2.6, 4.6, 5.4); }
        for (const e of extra) put(geo[e.g], other[e.c], y0 + e.y, e.z, e.s * 0.8, e.s * 1.25, e.s);
        const sm = new T.Mesh(new T.BoxGeometry(0.4, 0.9, 900), seam); sm.position.set(C.wall - 0.1, y0 - C.hip[1], 0); g.add(sm);
        for (let a = 0; a < 4; a++) for (let b = 0; b < 15; b++) dots.push([y0 + (a + 0.5) * span / 4, (b - 7) * 22]);
      }
      const M = new T.Matrix4(); dots.forEach(([y, z], n) => bolt.setMatrixAt(n, M.makeTranslation(C.wall - 0.1, y - C.hip[1], z))); bolt.frustumCulled = false; g.add(bolt);
      scene.add(g); props.climb = g;
    }
    if (def.board) { // a wooden finger board on the wall
      const b = def.board, wood = new T.MeshStandardMaterial({ color: 0xc89a5f, roughness: 0.75 }), slot = new T.MeshStandardMaterial({ color: 0x6d4c29, roughness: 0.9 });
      box(3, 260, 190, b.x + 5.5, 60, 0, wallMat(new T.MeshStandardMaterial({ color: 0x59626b, roughness: 0.95 }), 0x3a434c)); box(5, 20, 66, b.x + 1.5, b.y - 6, 0, wood);
      box(4, 3, 66, b.x - 2, b.y, 0, wood); for (const z of [-19, 0, 19]) box(0.6, 5, 13, b.x - 1.1, b.y - 9, z, slot); // the big edge he holds, and smaller pockets above it
    }
    if (def.pullbar) { // overhead bar with two posts
      const y = A.J.mid.y, x = A.J.mid.x, zp = 58; // v3.5: the bar runs through the fists; v4.9: rack width, so the widest grip clears the posts
      zbar(1.6, 2 * zp, x, y, 0, steel, 'grip');
      for (const z of [-zp, zp]) { box(5, FLOOR - y + 6, 5, x, (y + FLOOR) / 2 - 3, z, iron); box(40, 3, 6, x, FLOOR - 1.5, z, iron); }
    }
    if (def.dips) { // two parallel bars, on posts behind the hands and past the knees
      const x = A.J.mid.x, y = A.J.mid.y, z1 = Math.abs(A.J.hand0.z);
      for (const z of [-z1, z1]) { tag(pipe(v3(x - 26, y, z), v3(x + 20, y, z), 1.9, steel), 'grip'); box(4, FLOOR - y, 4, x - 26, (y + FLOOR) / 2, z, iron); box(56, 3, 6, x - 14, FLOOR - 1.5, z, iron); }
      box(4, 4, 2 * z1, x - 28, y + 40, 0, iron); if (def.backPad) torsoPad(A, 'b', 0.42, 1.02, 24);
    }
    if (def.rack) { // two uprights with hooks: beside a bench at the head end, or in front of a standing lifter
      const R0 = def.rack, M0 = (R0.atA ? A : B).J.mid, y = M0.y + 3, x = R0.x != null ? R0.x : M0.x + R0.dx, top = R0.top || y - 8;
      for (const z of [-R0.z, R0.z]) { box(5, FLOOR - top, 5, x, (top + FLOOR) / 2, z, iron); box(8, 2.5, 4, x + (R0.hook || 5), y, z, steel); box(36, 3, 6, x + (R0.foot || 0), FLOOR - 1.5, z, iron); }
      box(4, 4, 2 * R0.z, x, FLOOR - 6, 0, iron);
    }
    if (def.smith) { // the bar rides on two upright guide rods
      const x = def.smith.x != null ? def.smith.x : A.J.mid.x, zs = 57, top = -21; props.smith = { x, z: zs, cars: [] };
      for (const z of [-zs, zs]) { pipe(v3(x, FLOOR - 3, z), v3(x, top + 4, z), 1.5, steel); box(5, FLOOR - top, 5, x - 9, (top + FLOOR) / 2, z, iron); box(56, 4, 7, x - 2, FLOOR - 2, z, iron); box(14, 4, 6, x - 4, top + 2, z, iron); const c = new T.Mesh(new T.BoxGeometry(6, 9, 6), plates); scene.add(c); props.smith.cars.push(c); }
      box(5, 5, 2 * zs, x - 9, top + 2, 0, iron);
    }
    if (def.roman) { // back-extension bench: hip pad that ends at the hip crease, rollers over the ankles, a plate behind the feet
      const J = A.J, top = J.hip.y + thAt(0.35) - 1, x1 = J.hip.x - 6, x0 = x1 - 30, an = J.ankle0;
      box(x1 - x0, 7, 32, (x0 + x1) / 2, top + 3.5, 0, pad, 'pad'); pipe(v3(x0 + 14, top + 7, 0), v3(x0 + 14, FLOOR - 2, 0), 3);
      const up = v3(an.x + 7, an.y - 9.2, 0); zbar(4, 40, up.x, up.y, 0, pad, 'roller', 18); zbar(4, 40, an.x + 11, an.y + 9.6, 0, pad, 'roller', 18);
      box(3, 28, 40, an.x - 7.4, an.y + 9, 0, iron, 'plate'); pipe(v3(an.x - 4, an.y + 22, 0), v3(x0 + 14, FLOOR - 8, 0), 2.4); for (const z of [-22, 22]) pipe(v3(up.x, up.y, z), v3(an.x + 11, an.y + 24, z), 1.5); box(4, 4, 46, an.x + 11, an.y + 24, 0, iron);
      box(x1 - an.x + 30, 3, 7, (x1 + an.x) / 2, FLOOR - 1.5, 0, iron); box(6, 3, 44, x1 + 6, FLOOR - 1.5, 0, iron); box(6, 3, 44, an.x - 8, FLOOR - 1.5, 0, iron);
    }
    if (def.grips) for (const i of [0, 1]) { // the handles beside a machine's seat
      const h = A.J['hand' + i], sg = i ? -1 : 1; tag(pipe(v3(h.x - 6, h.y, h.z), v3(h.x + 6, h.y, h.z), 1.5, iron), 'grip'); pipe(v3(h.x - 6, h.y, h.z), v3(h.x - 8, h.y + 16, sg * 12), 1.3, iron, 'grip');
    }
    if (def.machine) { // v4.3: a real machine instead of a plain bench: back pad, weight stack, plus the moving part
      const m = def.machine, hip = A.J.hip;
      if (m !== 'legpress') { const P0 = torsoPad(A, 'b', 0.02, m === 'pecdeck' ? 1.05 : 0.98, 26), mid = add(P0.a, sub(P0.b, P0.a), 0.5); tower(hip.x - 52, 0, 14); pipe(add(mid, A.F.torso, -3), v3(hip.x - 50, mid.y, 0), 2.2); }
      if (m === 'legext' || m === 'legcurl') { // the lever turns about the knees, outside them, and carries the shin roller
        const k = A.J.knee0, zo = Math.max(Math.abs(k.z), Math.abs(B.J.knee0.z)) + BD.th[4] + 5; props.lever = { z: zo, arms: [strand(2, iron), strand(2, iron)], from: k };
        for (const z of [-zo, zo]) { zbar(5, 4, k.x, k.y, z, plates); pipe(v3(k.x, k.y, z), v3(hip.x + 14, (def.bench ? def.bench.top : 152) + 9, z), 2); }
        box(5, 4, 2 * zo, hip.x + 14, (def.bench ? def.bench.top : 152) + 9, 0, iron);
        props.roller = tag(cyl(4, 2 * zo - 2, pad, 18), 'roller'); props.roller.rotation.x = Math.PI / 2; scene.add(props.roller);
        if (m === 'legcurl') { const h0 = A.J.hipj0, q = add(h0, sub(k, h0), 0.74), up = A.F.th0, c = add(q, up, thAt(0.74) + 3.2); zbar(4.2, 2 * zo - 2, c.x, c.y, 0, pad, 'roller', 18); for (const z of [-zo, zo]) pipe(v3(c.x, c.y, z), v3(k.x, k.y, z), 1.5); }
      }
      if (m === 'chest') { props.press = { z: 42, base: v3(hip.x + 40, FLOOR - 8, 0), arms: [strand(2, iron), strand(2, iron)], cross: [strand(1.6, iron), strand(1.6, iron)] }; box(6, 5, 90, hip.x + 40, FLOOR - 7, 0, iron); box(hip.x + 40 - (hip.x - 52), 3, 6, hip.x - 6, FLOOR - 1.5, 0, iron); }
      if (m === 'pecdeck') { const y = A.J.head.y - 20; props.deck = { x: A.J.sho.x, y, arms: [strand(2, iron), strand(2, iron)], drops: [strand(1.6, iron), strand(1.6, iron)] }; box(A.J.sho.x - hip.x + 56, 5, 8, (A.J.sho.x + hip.x - 52) / 2, y - 3, 0, iron); box(8, 5, 46, A.J.sho.x, y - 3, 0, iron); }
      if (m === 'legpress') { // sled plate at the feet, riding up two rails, loaded with plates
        const a0 = v3(A.J.ankle0.x, A.J.ankle0.y, 0), b0 = v3(B.J.ankle0.x, B.J.ankle0.y, 0), d = nrm(sub(b0, a0)), n = v3(-d.y, d.x, 0), zr = 33, up = v3(d.y, -d.x, 0);
        props.sled = { d, g: new T.Group() }; const g = props.sled.g; scene.add(g); // built round the sole: x = the way it is pushed, y = toward the toes
        const put = (o, x, y, z, k) => { o.position.set(x, y, z); g.add(o); return tag(o, k); };
        put(new T.Mesh(new T.BoxGeometry(4, 42, 60), iron), 2, 3, 0, 'plate'); put(new T.Mesh(new T.BoxGeometry(6, 5, 72), iron), 5, -20, 0);
        for (const z of [-1, 1]) { const w = cyl(1.8, 16, steel); w.rotation.x = Math.PI / 2; put(w, 12, -6, z * 38); const w0 = cyl(1.8, 60, iron); if (z > 0) { w0.rotation.x = Math.PI / 2; put(w0, 12, -6, 0); } for (const k of [0, 1]) { const p = cyl(21.4, 4, plates, 30); p.rotation.x = Math.PI / 2; put(p, 12, -6, z * (39 + k * 4.6)); } }
        const lo = add(add(a0, d, -8), n, 24), hi = add(add(b0, d, 34), n, 24);
        for (const z of [-zr, zr]) { pipe(v3(lo.x, lo.y, z), v3(hi.x, hi.y, z), 2, steel); pipe(v3(hi.x - 3, hi.y + 2, z), v3(hi.x - 3, FLOOR - 2, z), 2.2); pipe(v3(lo.x, lo.y, z), v3(lo.x - 4, FLOOR - 2, z), 2.2); }
        box(hi.x - lo.x + 24, 3, 6, (hi.x + lo.x) / 2, FLOOR - 1.5, zr, iron); box(hi.x - lo.x + 24, 3, 6, (hi.x + lo.x) / 2, FLOOR - 1.5, -zr, iron); box(5, 3, 2 * zr, hi.x - 3, FLOOR - 1.5, 0, iron); ext(hi.x - 20, hi.y - 40, hi.x + 6, FLOOR);
      }
    }
    if (def.mat) { const m = new T.Mesh(new T.BoxGeometry(def.mat[1] - def.mat[0], 1.2, 46), new T.MeshStandardMaterial({ color: 0x2c3a42, roughness: 0.9 })); m.position.set((def.mat[0] + def.mat[1]) / 2, -FLOOR + 0.6, 0); scene.add(m); }
    // handles: hands together share one handle; hands apart get one each (both, if the arms move as a pair)
    const symArms = ['a', 'b'].every((k) => !def[k] || ((!def[k].ua || def[k].ua[0] === def[k].ua[1]) && (!def[k].abd || def[k].abd[0] === def[k].abd[1])));
    const sepHandles = def.hold === 'handle' && def.handsZ == null;
    const twoCables = sepHandles && symArms && def.cable && def.cable[2];
    if (def.cable) {
      const c = def.cable;
      for (const cz of twoCables ? [c[2], -c[2]] : [c[2] || 0]) {
        // colX: a machine whose column stands away from its pulley (seated pulldown: column past the knees, an arm reaches back over the head)
        const away = c[0] < 100 ? -1 : 1, colX = def.colX != null ? def.colX : c[0] + away * 9, out = cz ? Math.sign(cz) * 9 : 0, top = -8;
        if (cz) tower(c[0], cz + out, top, true); else tower(colX, 0, top);
        if (def.colX != null && !cz) box(Math.abs(colX - c[0]) + 6, 6, 8, (colX + c[0]) / 2, c[1] > 90 ? c[1] : Math.min(c[1] - 6, 2), 0, iron);
        if (cz) box(6, 6, 9, c[0], c[1], cz + out * 0.6, iron); else if (def.colX == null) box(8, 6, 20, c[0] + away * 6, c[1], 0, iron); // the pulley's own carriage
        zbar(3.4, 2.6, c[0], c[1], cz, steel, null, 20);
      }
      props.cable = strand(0.55, steel); if (twoCables) props.cable2 = strand(0.55, steel);
    }
    if (def.kneePad) { // seated pulldown: a roller across the thighs keeps you down
      const h0 = A.J.hipj0, q = add(h0, sub(A.J.knee0, h0), 0.72), c = add(q, A.F.th0, thAt(0.72) + 3.6); zbar(4.5, 44, c.x, c.y, 0, pad, 'roller', 18);
      pipe(v3(c.x, c.y, 0), v3(def.colX - 2, c.y, 0), 2.2); box(def.colX - 96, 4, 8, (def.colX + 96) / 2, FLOOR - 2, 0, iron);
    }
    if (def.footPlates) { // cable row: a slanted plate for each foot, on the rail that joins seat and column
      const R0 = def.footPlates; for (const i of [0, 1]) { const an = A.J['ankle' + i], up = A.F['sole' + i], fw = A.F['foot' + i], c = add(add(an, up, -5.5 - 1.6), fw, 5); slab(add(c, fw, -14), add(c, fw, 15), 3, 13, iron, 'plate').position.z = an.z; }
      box(R0[1] - R0[0], 5, 6, (R0[0] + R0[1]) / 2, FLOOR - 7, 0, iron); const c = A.J.ankle0; box(5, FLOOR - 10 - c.y, 30, c.x + 9, (c.y + FLOOR - 10) / 2 + 4, 0, iron); box(6, 3, 34, R0[0] + 14, FLOOR - 1.5, 0, iron);
    }
    const dumbbell = (vertical) => { const g = new T.Group(); const h = cyl(1.5, 13, steel, 12); h.rotation.x = Math.PI / 2; g.add(h); for (const z of [-6.5, 6.5]) { const p = cyl(6.2, 3.6, iron, 24); p.rotation.x = Math.PI / 2; p.position.z = z; g.add(p); } if (vertical) g.rotation.x = Math.PI / 2; scene.add(g); return g; };
    const kettlebell = () => { const g = new T.Group(); const b = new T.Mesh(new T.SphereGeometry(7.4, 24, 18), iron); b.position.y = -12; g.add(b); const hnd = new T.Mesh(new T.TorusGeometry(4.4, 1.2, 10, 24, Math.PI), iron); hnd.position.y = -4.4; for (const x of [-4.4, 4.4]) { const l = cyl(1.2, 4, iron, 10); l.position.set(x, -6, 0); g.add(l); } g.add(hnd); scene.add(g); return g; };
    // a full-size bar: 2.2 m long, 45 cm plates just outside the 1.31 m between the collars
    const barbell = (r0, len = 209, z0 = 65, thick = 5) => { const g = new T.Group(); const b = cyl(1.4, len, steel, 12); b.rotation.x = Math.PI / 2; g.add(b); for (const s of [-1, 1]) { const zi = z0 - thick / 2 - 0.5, sl = cyl(2.3, len / 2 - zi, steel, 14); sl.rotation.x = Math.PI / 2; sl.position.z = s * (zi + (len / 2 - zi) / 2); g.add(sl); const p = cyl(r0, thick, iron, 32); p.rotation.x = Math.PI / 2; p.position.z = s * z0; g.add(p); const rim = cyl(r0 * 0.52, thick + 0.6, dark, 28); rim.rotation.x = Math.PI / 2; rim.position.z = s * z0; g.add(rim); } g.userData.half = len / 2; scene.add(g); return g; };
    const grips = (z) => { const g = new T.Group(), len = 2 * z + 14, b = cyl(1.4, len, steel, 12); b.rotation.x = Math.PI / 2; g.add(b); g.userData.half = len / 2; scene.add(g); return g; }; // a cable attachment, a little longer than the grip
    // hex bar: he stands inside the frame, a handle at each side
    const hexbar = () => { const g = new T.Group(), zh = Math.abs(A.J.hand0.z), W = 34, H = 34; const rod = (x0, z0, x1, z1, r, m, k) => { const a = v3(x0, 0, z0), b = v3(x1, 0, z1), o = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), m); stretch(o, a, b); g.add(o); tag(o, k); };
      for (const s of [-1, 1]) { rod(-18, s * zh, 18, s * zh, 1.6, steel, 'hold'); rod(-H, s * 14, -18, s * zh, 1.4, steel); rod(H, s * 14, 18, s * zh, 1.4, steel); const sl = cyl(2.3, 40, steel, 14); sl.rotation.x = Math.PI / 2; sl.position.z = s * (zh + 20); g.add(sl); const p = cyl(21.4, 5, iron, 32); p.rotation.x = Math.PI / 2; p.position.z = s * 65; g.add(p); const rim = cyl(11, 5.6, dark, 28); rim.rotation.x = Math.PI / 2; rim.position.z = s * 65; g.add(rim); const e = cyl(2.3, 14, steel, 14); e.rotation.x = Math.PI / 2; e.position.z = s * 74; g.add(e); }
      rod(-H, -14, -H, 14, 1.4, steel); rod(H, -14, H, 14, 1.4, steel); g.userData.half = 81; scene.add(g); return g; };
    const h = def.hold;
    if (h === 'db') props.hold = [dumbbell(), dumbbell()];
    else if (h === 'db1') props.hold = [dumbbell(), null];
    else if (h === 'kb') props.hold = [kettlebell(), kettlebell()];
    else if (h === 'kb1') props.hold = [kettlebell(), null];
    else if (h === 'goblet') props.mid = dumbbell(true);
    else if (h === 'kbmid') props.mid = kettlebell();
    else if (h === 'ball') { props.mid = new T.Mesh(new T.SphereGeometry(8.5, 28, 20), new T.MeshStandardMaterial({ color: 0x8a2f24, roughness: 0.85 })); scene.add(props.mid); } // medicine ball
    else if (h === 'bar') props.mid = def.trap ? hexbar() : barbell(21.4);
    else if (h === 'cbar') props.mid = def.cable ? grips(def.handsZ || 14) : barbell(11, 114, 46, 4); // on a cable: a plain attachment; free: an EZ-curl bar with small plates
    else if (h === 'backbar') props.back = barbell(21.4);
    else if (h === 'hipbar') { props.hipbar = barbell(21.4); const r = cyl(3.4, 40, pad, 18); r.rotation.x = Math.PI / 2; props.hipbar.add(r); }
    else if (h === 'hipdb') props.hipdb = dumbbell();
    else if (h === 'landmine') { props.land = strand(1.4, steel, 'hold'); props.landPlate = tag(cyl(17, 4.5, iron, 28), 'hold'); scene.add(props.landPlate); const p = def.landPivot ? def.landPivot[0] : 20; box(12, 4, 14, p, FLOOR - 2, 0, iron); }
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
    if (def.band) { const bm = new T.MeshStandardMaterial({ color: 0x3f7fd0, roughness: 0.7 }); props.band = Array.from({ length: def.band === 'foot' ? 9 : def.band === true || def.band === 'knees' ? 5 : 3 }, () => strand(1.1, bm)); 
      if (def.bandAt) { const [bx, by, bz = 0] = def.bandAt, top = FLOOR - by + 14, post = new T.Mesh(new T.BoxGeometry(5, top, 5), dark), hook = new T.Mesh(new T.BoxGeometry(7, 1.6, 9), dark); post.position.set(bx + (bz ? 0 : 3), -FLOOR + top / 2, bz + Math.sign(bz) * 3); hook.position.set(bx - (bz ? 0 : 1.5), -by - 1, bz); scene.add(post, hook); } }
    // soft contact shadow
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const cx2 = cv.getContext('2d'); const gr = cx2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx2.fillStyle = gr; cx2.fillRect(0, 0, 64, 64);
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow); shadow.visible = !def.climb;
    // framing box over the whole movement
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const k of [0, 0.5, 1]) { const S = solve3(def, poseAt(def, k)); for (const j of Object.values(S.J)) { x0 = Math.min(x0, j.x - 10); x1 = Math.max(x1, j.x + 10); y0 = Math.min(y0, j.y - 12); y1 = Math.max(y1, j.y + 10); } }
    if (def.path && def.hold === 'bar') for (const k of [0, 0.5, 1]) { const h = solve3(def, poseAt(def, k)).J.mid; x0 = Math.min(x0, h.x - 19); x1 = Math.max(x1, h.x + 19); y0 = Math.min(y0, h.y - 21); } // the plates too
    for (const e of props.extents) { x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0]); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1]); }
    if (def.bandAt) { x0 = Math.min(x0, def.bandAt[0] - 6); x1 = Math.max(x1, def.bandAt[0] + 8); y0 = Math.min(y0, def.bandAt[1] - 14); }
    if (def.cable) { x0 = Math.min(x0, def.cable[0] - 6); x1 = Math.max(x1, def.cable[0] + 6); y0 = Math.min(y0, def.cable[1] - 6); }
    y1 = Math.max(y1, FLOOR + 4);
    if (props.land) for (const S of [A, B]) if ((def.landPivot ? def.landPivot[0] : 20) < S.J.hip.x) x1 = Math.max(x1, S.J.mid.x + 44); // the T-bar's loaded end
    if (def.hop) y0 -= def.hop; // room for the top of the jump
    shadow.scale.set(Math.max(60, x1 - x0) * 0.9, 48, 1); shadow.position.set((x0 + x1) / 2, -FLOOR + 0.2, 0);
    const low = def.hold === 'bar' && [A, B].some((S) => S.J.mid.y > FLOOR - 32) ? 16 : 0; // a bar on the floor: room for the near plate
    const miniView = [x0 - low, y0, x1 - x0 + low * 1.4, y1 - y0 + low]; // list pictures stay close on the body; the big view makes room for a full-length bar
    const wideBar = props.mid || props.back || props.hipbar, half = wideBar && wideBar.userData.half;
    if (half) { const c = def.cam || [0.5, 0.16, 0.85], n = Math.hypot(c[0], c[2]), sp = Math.min(1.08 * half * Math.abs(c[0]) / n, 106); for (const S of [A, B]) { const x = props.back ? S.J.sho.x : props.hipbar ? S.J.hip.x : S.J.mid.x; x0 = Math.min(x0, x - sp); x1 = Math.max(x1, x + sp); if (!props.hipbar) y0 = Math.min(y0, (props.back ? S.J.sho.y : S.J.mid.y) - 24); } }
    const autoView = [x0, y0, x1 - x0, y1 - y0];
    const s = { id, key: skey, style, def, scene, P, props, honest, j3: j3s, view: def.view || autoView, mini: def.mini || miniView };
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
  // which way a kettlebell's ball lies from the hand: hanging, on the back of the forearm (pressing), upside down, or flung out in line with the arm (swing)
  function bellDir(g, def, hf, hand, elb) {
    const k = def.bell; if (!k) { g.quaternion.identity(); return; }
    const f = nrm(sub(hand, elb)), F3 = new T.Vector3(f.x, -f.y, f.z), D = k === 'up' ? F3 : k === 'swing' ? F3.multiplyScalar(1).add(new T.Vector3(0, -0.35, 0)) : hf[0].clone().multiplyScalar(-1).addScaledVector(F3, -0.45);
    g.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), D.normalize());
  }
  const blob = (o, at, dirFrom, dirTo, fr) => { if (dirFrom) place(o, dirFrom, dirTo, fr, 1); o.position.copy(W3(at)); };
  // v4.10: the Body page. The selected character standing in the muscle body's exact pose, drawn flat onto a canvas laid over it,
  // so it can fade as one picture (a see-through model would show its own insides).
  // The muscle body's joints in metres: x = its left, y = up, z = forward. A figure faces +x here, its left is -z.
  const GS = 97, GJ = { hip: [0, 0.915, 0], sho: [0, 1.43, -0.005], neck: [0, 1.492, 0], head: [0, 1.58, 0.012], arm: [0.168, 1.385, -0.012], elb: [0.243, 1.09, -0.008], hand: [0.287, 0.843, 0.05], hipj: [0.087, 0.915, 0], knee: [0.076, 0.478, 0], ankle: [0.078, 5.5 / 97, -0.018] };
  function ghostJoints(J, drawn) { // the drawn figures' chest is wider than a real one: their arms start further out
    const out = (n) => (drawn ? ({ arm: 0.046, elb: 0.03, hand: 0.012 }[n] || 0) * drawn : 0), at = (p, side, n) => v3(p[2] * GS, -p[1] * GS, -(p[0] + out(n)) * side * GS);
    ['hip', 'sho', 'neck', 'head'].forEach((n) => { J[n] = at(GJ[n], 1); });
    [-1, 1].forEach((side, i) => { J['sho' + i] = at(GJ.arm, side, 'arm'); ['elb', 'hand', 'hipj', 'knee', 'ankle'].forEach((n) => { J[n + i] = at(GJ[n], side, n); }); });
  }
  function ghost() {
    return load().then(() => {
      const s = build('body_ghost'), cam = new T.PerspectiveCamera(28, 1, 10, 3000);
      s.scene.children.forEach((o) => { if (o.isMesh) o.visible = false; }); // no floor shadow
      if (s.honest) s.honest.all.forEach((m) => (m.visible = false));
      pose(s, 0);
      return {
        // from, to: where the muscle view's camera is and looks (metres)
        draw(cv, w, h, fov, from, to) {
          const H = heroRenderer(); if (H.el && H.el.isConnected) return false; // an exercise is playing on it
          H.el = null; H.r.setSize(w, h, false);
          cam.fov = fov; cam.aspect = w / h; cam.position.set(from.z * GS, from.y * GS, -from.x * GS); cam.lookAt(to.z * GS, to.y * GS, -to.x * GS); cam.updateProjectionMatrix();
          H.r.render(s.scene, cam);
          const c = H.r.domElement; if (cv.width !== c.width || cv.height !== c.height) { cv.width = c.width; cv.height = c.height; }
          const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(c, 0, 0); return true;
        },
      };
    });
  }
  function pose(s, k) {
    const { def, P, props } = s;
    FT = s.j3 ? footOf(s.j3.M) : FOOT0; BD = s.j3 ? bodyOf(s.j3.M) : BODY0; PAD.hand0 = PAD.hand1 = s.j3 && s.j3.M.custom ? 5.5 : 3.5; // the make-your-own hand is thicker
    const pk = typeof k === 'object' ? k : poseAt(def, k), { J, F, heel, trunk } = solve3(def, pk, !s.j3); s.wrist = null;
    if (def.joints) ghostJoints(J, s.j3 ? 0 : s.style === 'male' || s.style === 'female' ? -0.3 : 1);
    s.trunk = trunk; s.headAt = J.head; s.headTo = F.head; // where the zoom dial closes in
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
      const sho = J['sho' + i], elb = J['elb' + i]; let hand = J['hand' + i];
      place(P.ua[i], sho, elb, F['ua' + i], -1);
      { const d = sub(elb, sho); P.ua[i].scale.y = Math.hypot(d.x, d.y, d.z) / L.ua; } // the upper arm is as long as the moved shoulder leaves it
      const ud = nrm(sub(elb, sho));
      blob(P.delt[i], add(sho, ud, 2.5), sho, elb, F['ua' + i]);
      blob(P.elbow[i], elb);
      place(P.fa[i], elb, hand, F['fa' + i], -1);
      const fd = nrm(sub(hand, elb));
      { // hand frame: Y along the forearm, X out of the palm (by grip), Z across (thumb side)
        const ff0 = F['fa' + i];
        const mid = nrm(cross(fd, ff0)); // points toward the body's midline for the near hand
        const tu = typeof k === 'object' && k.turn ? Math.PI * k.turn : 0, md = i === 0 ? mid : v3(-mid.x, -mid.y, -mid.z), ff = tu ? add(add(v3(0, 0, 0), ff0, Math.cos(tu)), md, Math.sin(tu)) : ff0;
        let palm = P.grip === 'under' && /^db1?$/.test(def.hold || '') ? nrm(add(add(v3(0, 0, 0), ff, 1 - sstep(0.45, 0.9, fd.y)), i === 0 ? mid : v3(-mid.x, -mid.y, -mid.z), sstep(0.45, 0.9, fd.y))) : P.grip === 'under' ? ff : P.grip === 'over' ? v3(-ff.x, -ff.y, -ff.z) : P.grip === 'neutral' ? (i === 0 ? mid : v3(-mid.x, -mid.y, -mid.z)) : v3(-ff.x, -ff.y, -ff.z);
        if ((P.grip === 'open' || (P.real && P.real[i] === 'open')) && !(P.flat && P.flat[i])) { const hangs = sstep(0.55, 0.92, fd.y); if (hangs) palm = nrm(add(add(v3(0, 0, 0), palm, 1 - hangs), i === 0 ? mid : v3(-mid.x, -mid.y, -mid.z), hangs)); } // v4.9: an empty hand at the side turns its palm to the thigh
        if (P.grip === 'open') palm = nrm(add(palm, fd, -0.2));
        const Yw = new T.Vector3(fd.x, -fd.y, fd.z).normalize();
        const Xw = new T.Vector3(palm.x, -palm.y, palm.z); Xw.addScaledVector(Yw, -Xw.dot(Yw)).normalize();
        let Zw = new T.Vector3().crossVectors(Xw, Yw).normalize();
        const hgp = P.hand[i];
        hgp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(Xw, Yw, Zw));
        // the fist (grip centre) sits on the hand joint, where the bar or handle is
        const HS = 1.65, gx = P.grip === 'open' ? 0.2 : 1.5, gy = P.grip === 'open' ? 3.4 : 4.9;
        hgp.position.copy(W3(add(add(hand, fd, -gy * HS), palm, -gx * HS)));
        if (pk.wf != null && !(P.flat && P.flat[i])) { // the wrist bends (degrees, + toward the palm): the forearm stays, the hand and what it holds turn about the wrist
          const W = hgp.position.clone(), a = R(arr(pk.wf, 0)[i]), Y0 = Yw.clone(), X0 = Xw.clone();
          Yw.copy(Y0).multiplyScalar(Math.cos(a)).addScaledVector(X0, Math.sin(a)); Xw.copy(X0).multiplyScalar(Math.cos(a)).addScaledVector(Y0, -Math.sin(a)); Zw = new T.Vector3().crossVectors(Xw, Yw).normalize();
          hgp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(Xw, Yw, Zw));
          const h2 = W.clone().addScaledVector(Yw, gy * HS).addScaledVector(Xw, gx * HS); hand = J['hand' + i] = v3(h2.x, -h2.y, h2.z); (s.wrist || (s.wrist = []))[i] = v3(W.x, -W.y, W.z);
        }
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
      const fdir = F['foot' + i];
      const toe = add(ank, fdir, 9);
      place(P.foot[i], ank, toe, F['sole' + i], 1);
      P.foot[i].position.copy(W3(add(add(ank, fdir, 4.6), F['sole' + i], -2.2)));
      if (props.hold[i]) {
        const g = props.hold[i];
        g.position.copy(W3(hand));
        if (def.hold === 'kb' || def.hold === 'kb1') bellDir(g, def, s.hf[i], hand, elb); else g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), s.gz[i]); // v3.4: dumbbell handle in line with the grip (was always side-to-side)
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
    if (s.j3) poseJ3(s, J, F);
    if (props.climb && pk.wall) props.climb.position.set(0, -pk.wall[0], -pk.wall[1]);
    if (props.landPlate && def.smallPlate) props.landPlate.scale.set(0.65, 1.7, 0.65);
    if (props.mid) props.mid.position.copy(W3(add(J.mid, nrm(sub(J.hand0, J.elb0)), def.hold === 'wheel' ? 4 : 0)));
    if (def.hold === 'kbmid') bellDir(props.mid, def, s.hf[0], J.hand0, J.elb0);
    if (props.back) props.back.position.copy(W3(backBar(J, F)));
    if (props.hipbar) props.hipbar.position.copy(W3(lapSpot(J, F, 2.6)));
    if (props.hipdb) props.hipdb.position.copy(W3(lapSpot(J, F, 5.6)));
    if (props.handle) props.handle.position.copy(W3(J.mid));
    if (props.smith) { const b = props.back ? backBar(J, F) : J.mid; props.smith.cars.forEach((c, i) => c.position.set(props.smith.x, -b.y, (i ? 1 : -1) * props.smith.z)); }
    const seg = (o, a, b) => { place(o, a, b); o.scale.set(1, Math.max(0.01, len3(sub(b, a))), 1); };
    if (props.roller) { // shin pad: in front of the shins for extensions, behind them for curls; it turns with the lever about the knees
      const K = J.knee0, A0 = J.ankle0, d = nrm(v3(A0.x - K.x, A0.y - K.y, 0)), n = v3(d.y, -d.x, 0), sd = def.machine === 'legcurl' ? -1 : 1, c = add(add(v3(K.x, K.y, 0), d, sd > 0 ? 28 : 30), n, sd * (sd > 0 ? 8 : 10.5));
      props.roller.position.copy(W3(c)); props.lever.arms.forEach((o, i) => { const z = (i ? 1 : -1) * props.lever.z; seg(o, v3(props.lever.from.x, props.lever.from.y, z), v3(c.x, c.y, z)); });
    }
    if (props.sled) { const am = v3((J.ankle0.x + J.ankle1.x) / 2, (J.ankle0.y + J.ankle1.y) / 2, 0), d = props.sled.d; props.sled.g.position.copy(W3(add(am, d, PAD.ankle0))); props.sled.g.rotation.z = Math.atan2(-d.y, d.x); }
    if (props.press) { const Q = props.press; [0, 1].forEach((i) => { const sg = i ? -1 : 1, hd = J['hand' + i], z = sg * Math.max(Q.z, Math.abs(hd.z) + 6), t = v3(hd.x + 3, hd.y, z); seg(Q.arms[i], v3(Q.base.x, Q.base.y, z), t); seg(Q.cross[i], t, v3(hd.x + 1, hd.y, hd.z)); Q.cross[i].userData.prop = 'grip'; }); }
    if (props.deck) { const Q = props.deck; [0, 1].forEach((i) => { const sg = i ? -1 : 1, hd = J['hand' + i], c = v3(hd.x, Q.y, hd.z); seg(Q.arms[i], v3(Q.x, Q.y, sg * 21), c); seg(Q.drops[i], c, v3(hd.x, hd.y + 6, hd.z)); Q.drops[i].userData.prop = 'grip'; }); }
    if (props.land) { // the bar turns about its floor anchor. Behind him (T-bar row) it runs on past the hands and the plate hangs in front of them; in front of him he holds its end
      const piv = v3(def.landPivot ? def.landPivot[0] : 20, FLOOR - 3, 0), tb = piv.x < J.hip.x, H0 = tb ? J.mid : J.hand0, d = nrm(sub(H0, piv)), tip = add(H0, d, tb ? 44 : 5), p = add(H0, d, tb ? 34 : -36);
      seg(props.land, piv, tip); place(props.landPlate, p, add(p, d, 4)); props.landPlate.position.copy(W3(p));
    }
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
        for (const m of [m0, m1]) { const r = sub(m, J.hip), g = bAt(BD.f, dot(r, tdir) / L.torso) + 1.4 - dot(r, F.torso); if (g > 0) { const q = add(m, F.torso, g); m.x = q.x; m.y = q.y; m.z = q.z; } } // it lies across the chest, not through it
        seg(props.band[0], J.hand0, m0); seg(props.band[1], m0, m1); seg(props.band[2], m1, J.hand1);
      } else if (def.band === 'high') { // v4.9: looped over a hook up high, one end to each hand (pushdown)
        const A = v3(def.bandAt[0] - 3, def.bandAt[1], 0), a0 = add(A, v3(0, 0, 2.5)), a1 = add(A, v3(0, 0, -2.5));
        seg(props.band[0], J.hand0, a0); seg(props.band[1], a0, a1); seg(props.band[2], a1, J.hand1);
      } else if (def.band === 'side') { // from a post beside you to the working hand
        const A = v3(def.bandAt[0], def.bandAt[1], def.bandAt[2] + 3); seg(props.band[0], A, J.hand0); seg(props.band[1], A, add(J.hand0, v3(0, 1.6, 0))); props.band[2].visible = false;
      } else if (def.band === 'knees') { // from a post in front, round the backs of both knees
        const A = v3(def.bandAt[0] - 3, def.bandAt[1], 0), k = [0, 1].map((i) => add(add(J['knee' + i], F['sh' + i], -BD.th[5] * 1.3 - 1), v3(0, 9, 0))), z = BD.th[5] + 4, o = [v3(k[0].x + 4, k[0].y, k[0].z + z), v3(k[1].x + 4, k[1].y, k[1].z - z)];
        seg(props.band[0], A, o[0]); seg(props.band[1], o[0], k[0]); seg(props.band[2], k[0], k[1]); seg(props.band[3], k[1], o[1]); seg(props.band[4], o[1], A);
      } else if (def.band === 'foot') { // a loop hanging from the pull-up bar, one foot standing in it
        const A = v3(J.mid.x, J.mid.y, 0), a = J.ankle0, so = add(add(a, F.sole0, -6.2), F.foot0, 3), w = 6;
        const fr = (u) => { const q = add(add(J.hip, tdir, u * L.torso), F.torso, bAt(BD.f, u) + 1.6), k = (q.y - A.y) / (so.y - A.y), x = A.x + (so.x - A.x) * k; return v3(Math.max(q.x, x), q.y, 0); }, c0 = fr(0.72), c1 = add(fr(0), v3(0, 0, J.knee0.z * 0.6)), kn = add(add(J.knee0, F.th0, BD.th[5] + 1.6), v3(0, -4, 0)); // it runs down the front of the body
        for (const [n, z] of [[0, w], [4, -w]]) { const zz = v3(0, 0, z); seg(props.band[n], add(A, zz), add(c0, zz)); seg(props.band[n + 1], add(c0, zz), add(c1, zz)); seg(props.band[n + 2], add(c1, zz), add(kn, zz)); seg(props.band[n + 3], add(kn, zz), add(so, zz)); }
        seg(props.band[8], add(so, v3(0, 0, w)), add(so, v3(0, 0, -w)));
      } else if (def.band === 'feet') { // v4.4: looped under the soles (standing curl) or round the feet (seated row), up to each hand
        const sole = (i) => add(J['ankle' + i], nrm(sub(J['ankle' + i], J['knee' + i])), 6.5);
        const f0 = sole(0), f1 = sole(1);
        seg(props.band[0], J.hand0, f0); seg(props.band[1], f0, f1); seg(props.band[2], f1, J.hand1);
      } else {
      const at = (u, f, z) => add(add(add(J.hip, tdir, u * L.torso), F.torso, f), v3(0, 0, 1), z), u = 0.62, w = bAt(BD.h, u) + 1.5, bk = -bAt(BD.b, u) - 1.6; // under the arms and round the ribs
      const path = [J.hand0, at(u, 0, w), at(u, bk, w * 0.6), at(u, bk, -w * 0.6), at(u, 0, -w), J.hand1]; props.band.forEach((o, i) => seg(o, path[i], path[i + 1]));
      }
    }
    if (props.cable) {
      const c = def.cable, A = v3(c[0], c[1], c[2] || 0);
      const to = def.cableTo || 'hand0';
      let Hh = def.crossed ? J.hand1 : knot || (to === 'kneeback' ? add(J.knee0, F.th0, -6) : J[to] || J.hand0); // kneeback: strap around the back of the knee
      seg(props.cable, A, Hh);
      if (props.cable2) seg(props.cable2, v3(c[0], c[1], -(c[2] || 0)), def.crossed ? J.hand0 : J.hand1);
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
        const clip = clipOf(s.def), ph = ((now - t0) / (polishOn() ? periodOf(s.def) : clip ? clip.period : s.def.period || 2600)) % 1;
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
    if (document.querySelector('#splash:not(.first)')) { thumbJob = setTimeout(runThumbs, 150); return; } // v4.15: heavy drawing waits until the opening title is done, so it plays smoothly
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
    _scene: (id, k) => { const s = build(id); if (k != null) pose(s, k); return s; }, _load: load, _T: () => T, _drop: dispose, _frame: frameCam, _poseAt: (id, k) => poseAt(getDef(id), k), // for research/scripts/collisions.js
    has,
    get failed() { return failed; },
    thumbURL,
    mount,
    ghost,
    key: styleKey, // what a style's pictures are filed under (the character and its age)
    warm() {}, preload: () => load(),
    _front: (id, k) => { const d = getDef(id), S = solve3(d, typeof k === 'object' ? k : poseAt(d, k)); return { fix: d.armFix, J: S.J, F: S.F }; }, // for checks
    _solve: (id, k) => { const d = getDef(id); return d ? solve3(d, poseAt(d, k)).J : null; },
    snap: (id, k, size, yaw) => load().then(() => snap(id, k, size || 300, yaw)), // debugging / previews
    turntable,
    period: (id) => periodOf(getDef(id)), // one rep in milliseconds, as played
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
