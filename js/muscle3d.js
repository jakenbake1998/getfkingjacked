// The Target tab's muscle body: a real 3D figure without skin, worked muscles lit up. Loaded the first time that tab is opened.
// models/muscles.glb is CC BY-SA 4.0 (adapted from Ecorche, BodyParts3D and Z-Anatomy; credit in Settings and inside the file).
// The file holds the left half and the midline; the right half is mirrored here. _FIB: position across the fibres. _INFO: muscle group (+128 = midline), tone, tendon, openness.
(function () {
  const PARTS = { traps: ['traps', 'trapsmid'], 'middle back': ['middle back', 'trapsmid'], 'rotator cuff': ['cuff'], 'side ribs': ['serratus'] };
  const BACK = new Set(['traps', 'trapsmid', 'middle back', 'cuff', 'lats', 'lower back', 'triceps', 'glutes', 'hamstrings', 'calves']);
  const EXTRA = { side_er: [['rotator cuff'], []], band_er: [['rotator cuff'], []], pushup_plus: [['side ribs'], []], wall_slide: [[], ['side ribs']] };
  // the Body page's recovery groups -> parts of the model. Parts nobody trains directly (hands, feet, face) count as rested.
  const HEAT = { Chest: ['chest', 'serratus'], Shoulders: ['shoulders', 'cuff'], Triceps: ['triceps'], Biceps: ['biceps'], Back: ['traps', 'trapsmid', 'middle back', 'lats', 'lower back'], Quads: ['quadriceps', 'adductors'], Hamstrings: ['hamstrings'], Glutes: ['glutes', 'abductors'], Calves: ['calves', 'shins'], Core: ['abdominals', 'obliques'], Forearms: ['forearms'] };
  const uHeat = { value: 0 };
  let T, M = null, loading = null, view = null;
  function load() {
    if (M) return Promise.resolve(M);
    if (!loading) loading = Promise.all([import('./vendor/three.module.min.js'), import('./vendor/GLTFLoader.js')])
      .then(([t, G]) => { T = t; return new Promise((ok, no) => new G.GLTFLoader().load('models/muscles.glb?v=1', ok, undefined, no)); })
      .then((g) => (M = prep(g))).catch((e) => { loading = null; throw e; });
    return loading;
  }
  function prep(g) {
    let m = null; g.scene.traverse((o) => { if (o.isMesh) m = o; });
    const src = m.geometry, info = src.attributes._info, n = info.count, names = m.userData.groups || m.parent.userData.groups;
    const grp = new Uint8Array(n), mid = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const v = info.getX(i); grp[i] = v & 127; mid[i] = v >> 7; }
    const geo = new T.BufferGeometry(), look = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { look[i * 4] = names[grp[i]] === 'bone' || names[grp[i]] === 'tooth' ? 255 : names[grp[i]] === 'eye' ? 128 : 0; look[i * 4 + 1] = info.getY(i); look[i * 4 + 2] = info.getZ(i); look[i * 4 + 3] = info.getW(i); }
    geo.setAttribute('position', src.attributes.position); geo.setAttribute('normal', src.attributes.normal);
    geo.setAttribute('fib', src.attributes._fib); geo.setAttribute('look', new T.BufferAttribute(look, 4, true));
    const hl = new T.BufferAttribute(new Uint8Array(n * 2), 2, true); geo.setAttribute('hl', hl); geo.setIndex(src.index);
    const ix = src.index.array, side = []; for (let i = 0; i < ix.length; i += 3) if (!mid[ix[i]]) side.push(ix[i], ix[i + 1], ix[i + 2]);
    const geo2 = new T.BufferGeometry(); for (const k in geo.attributes) geo2.setAttribute(k, geo.attributes[k]); geo2.setIndex(new T.BufferAttribute(new (ix.constructor)(side), 1));
    const mat = material(), scene = new T.Scene(), s = m.scale.x;
    const a = new T.Mesh(geo, mat), b = new T.Mesh(geo2, mat); a.scale.setScalar(s); b.scale.set(-s, s, s); a.frustumCulled = b.frustumCulled = false; scene.add(a, b);
    // the lights ride with the camera, so every side is lit the same way
    const rig = new T.Group(), L = (c, i, x, y, z) => { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); rig.add(l, l.target); };
    L(0xfff1e4, 2.6, -1.6, 2.2, 2.4); L(0xbfd4ff, 0.7, 2.4, 0.4, 1.6); L(0x9fc0ff, 2.2, 1.8, 1.4, -2.4); L(0xffd9c0, 1.2, -2.2, 0.6, -1.8);
    scene.add(rig, new T.HemisphereLight(0xcfd8e6, 0x2a2422, 0.75));
    return { scene, rig, hl, grp, names, pos: src.attributes.position, s, n };
  }
  function material() {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHeat = uHeat;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fib; attribute vec4 look; attribute vec2 hl; varying vec2 vF; varying vec4 vL; varying vec2 vH; varying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = fib / 20000.0; vL = look; vH = hl; vP = position * 1e-4;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uHeat;
varying vec2 vF; varying vec4 vL; varying vec2 vH; varying vec3 vP;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
// bundles of fibres: soft ridges with thin dark grooves; detail finer than a pixel fades out
float strands(vec2 q, float w) { float px = length(fwidth(q)) / w; float n = vn(q / w); n = 1.0 - abs(n * 2.0 - 1.0); return mix(n, 0.5, smoothstep(0.35, 0.9, px)); }`)
        .replace('#include <color_fragment>', `
float bone = step(0.75, vL.x), eye = step(0.25, vL.x) * (1.0 - bone), mus = 1.0 - step(0.25, vL.x), ten = vL.z * mus;
vec2 q = vF + 0.0016 * (vec2(vn(vP.xy * 22.0), vn(vP.zy * 22.0 + 7.0)) - 0.5);
float f1 = strands(q, 0.0105), f2 = strands(q + 0.31, 0.0046), f3 = strands(q + 0.77, 0.0019);
float fibH = (f1 * 0.5 + f2 * 0.33 + f3 * 0.17) * mus;
float on = clamp(vH.x + vH.y, 0.0, 1.0);
vec3 idle = mix(vec3(0.150, 0.078, 0.072), vec3(0.205, 0.108, 0.098), vL.y);
vec3 lit = (vec3(0.78, 0.022, 0.012) * vH.x + vec3(0.88, 0.235, 0.022) * vH.y) / max(vH.x + vH.y, 0.001);
if (uHeat > 0.5) { // recovery: x = percent rested; red under 50, amber on the way, green from 90 (the bars use the same steps)
  on = vH.y; lit = mix(mix(vec3(0.74, 0.035, 0.018), vec3(0.80, 0.27, 0.02), smoothstep(0.47, 0.53, vH.x)), vec3(0.045, 0.43, 0.13), smoothstep(0.86, 0.90, vH.x)); }
vec3 flesh = mix(idle, lit, on);
flesh *= mix(0.42, 1.28, smoothstep(0.12, 0.85, fibH));
vec3 tend = mix(vec3(0.36, 0.31, 0.27), vec3(0.62, 0.40, 0.30), on) * mix(0.72, 1.12, fibH);
vec3 body = mix(flesh, tend, smoothstep(0.25, 0.95, ten) * 0.85);
body = mix(body, vec3(0.40, 0.365, 0.31), bone); body = mix(body, vec3(0.5), eye);
float open = mix(0.28, 1.0, smoothstep(0.0, 0.62, vL.w));
diffuseColor.rgb = body * open;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float hh = fibH * 0.0032; vec2 dh = vec2(dFdx(hh), dFdy(hh));
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dh.x * r1 + dh.y * r2);
  normal = normalize(abs(det) * normal - clamp(g, -abs(det) * 0.9, abs(det) * 0.9)); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.46, 0.36, ten), 0.7, bone) + (1.0 - fibH) * 0.16 * mus;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lit * on * (1.0 - ten * 0.7) * 0.16 * open;');
    };
    return m;
  }
  // light up the muscles; returns which way to face and where the main ones are
  function paint(main, sec) {
    const { grp, names, hl, pos, s, n } = M, w = (list) => { const o = new Set(); list.forEach((m) => (PARTS[m] || [m]).forEach((p) => o.add(p))); return o; };
    const A = w(main), B = w(sec), a = hl.array; let back = 0, front = 0, lo = 9, hi = -9;
    const kind = names.map((g) => (A.has(g) ? 1 : B.has(g) ? 2 : 0));
    for (let i = 0; i < n; i++) { const k = kind[grp[i]]; a[i * 2] = k === 1 ? 255 : 0; a[i * 2 + 1] = k === 2 ? 255 : 0; if (k === 1) { const y = pos.getY(i); const v = Math.abs(y) > 2 ? y * s : y; if (v < lo) lo = v; if (v > hi) hi = v; } }
    hl.needsUpdate = true;
    A.forEach((g) => { if (g === 'shoulders' || g === 'forearms') return; if (BACK.has(g)) back += 1; else front += 1; });
    if (back === front) B.forEach((g) => { if (g === 'shoulders' || g === 'forearms') return; if (BACK.has(g)) back += 0.3; else front += 0.3; });
    return { back: back > front, lo: lo > hi ? 0.6 : lo, hi: lo > hi ? 1.2 : hi };
  }
  // colour every muscle by how rested it is: { Chest: 100, Back: 45, ... }; faces the side with the most tired muscle
  function paintHeat(heat) {
    const { grp, names, hl, n } = M, a = hl.array, pct = {}; let worst = 101, back = false;
    for (const g in heat) (HEAT[g] || []).forEach((p) => { pct[p] = heat[g]; if (heat[g] < worst) { worst = heat[g]; back = BACK.has(p); } });
    const val = names.map((g) => (g === 'bone' || g === 'eye' || g === 'tooth' ? -1 : pct[g] != null ? pct[g] : 100));
    for (let i = 0; i < n; i++) { const v = val[grp[i]]; a[i * 2] = v < 0 ? 0 : Math.round(v * 2.55); a[i * 2 + 1] = v < 0 ? 0 : 255; }
    hl.needsUpdate = true; return { back: worst < 90 && back, lo: 0.6, hi: 1.2 };
  }
  // v4.10: the Body page opens on your own character, which then dissolves to a faint ghost over the muscles and stays
  const GHOST = 0.1, HOLD = 900, FADE = 1700, WAIT = 900;
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  function mount(el, main, sec, ex, heat) {
    if (el._m3) { // already set up: take the shared canvas back if another view had it, and refresh the colours
      if (heat) el._heat = heat;
      if (el._m3api && (view.el !== el || heat)) el._m3api.show();
      return;
    }
    el._m3 = true; el._heat = heat;
    const frame = el.closest('.m3d') || el; frame.classList.add('quiet'); // the stand-in drawing only shows if loading really drags
    setTimeout(() => { if (!M) frame.classList.remove('quiet'); }, 800);
    const x = EXTRA[ex] || [[], []];
    let who = null; // the character, once it is ready
    const mine = heat && window.Figure3D && Figure3D.ghost ? Figure3D.ghost().then((g) => { who = g; }).catch((e) => console.warn('body page figure', e)) : null;
    load().then(() => (mine ? Promise.race([mine, new Promise((r) => setTimeout(r, WAIT))]) : 0)).then(() => {
      if (!el.isConnected) return;
      if (!view) { const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(3, window.devicePixelRatio || 1)); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; view = { r, cam: new T.PerspectiveCamera(20, 1, 0.1, 30) };
        r.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => { if (view.el && view.el._m3api) view.el._m3api.show(); })); } // the phone took the graphics memory back while the app was away
      const { r, cam } = view, colour = () => { uHeat.value = el._heat ? 1 : 0; return el._heat ? paintHeat(el._heat) : paint(main.concat(x[0]), sec.concat(x[1])); }, at = colour();
      view.el = el;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const FRONT = 0.38, REAR = Math.PI + 0.38, V = { yaw: at.back ? REAR : FRONT, zoom: 0, yt: null, zt: 0, v: 0 };
      let gc = null, t0 = 0, intro = false, touched = false, waits = 0;
      const addGhost = () => { gc = document.createElement('canvas'); gc.className = 'm3d-cv m3d-ghost'; gc.setAttribute('aria-hidden', 'true'); gc.style.opacity = 0; el.appendChild(gc); };
      if (who && !still) { intro = true; V.yaw = FRONT; } // your character first, facing you
      else if (!still) { V.yt = V.yaw; V.yaw -= 1.5; }
      let drag = null, run = false;
      const box = el.closest('.m3d') || el, btn = (k) => box.querySelector(`[data-m3="${k}"]`);
      const facing = () => Math.cos((V.yt != null ? V.yt : V.yaw)) >= 0;
      const marks = () => { const f = facing(); [['front', f], ['back', !f]].forEach(([k, on]) => { const b = btn(k); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }); const z = btn('zoom'); if (z) { z.textContent = V.zt ? 'Zoom out' : 'Zoom in'; z.setAttribute('aria-pressed', !!V.zt); } };
      const draw = () => {
        run = false; if (view.el !== el || !el.isConnected) return;
        let more = !!drag;
        if (V.yt != null) { const d = V.yt - V.yaw; if (still || Math.abs(d) < 0.002) { V.yaw = V.yt; V.yt = null; } else { V.yaw += d * 0.11; more = true; } }
        else if (!drag && Math.abs(V.v) > 0.0006) { V.yaw += V.v; V.v *= 0.93; more = true; marks(); }
        const dz = V.zt - V.zoom; if (still || Math.abs(dz) < 0.002) V.zoom = V.zt; else { V.zoom += dz * 0.14; more = true; }
        const w = el.clientWidth || 300, h = el.clientHeight || 400, pr = r.getPixelRatio();
        if (r.domElement.width !== Math.round(w * pr) || r.domElement.height !== Math.round(h * pr)) r.setSize(w, h, false);
        cam.aspect = w / h; const half = Math.tan(cam.fov * Math.PI / 360);
        const full = Math.max(1.80, 0.86 / cam.aspect), near = Math.min(full, Math.max(0.62, (at.hi - at.lo) * 1.35));
        const e = V.zoom, size = full * Math.pow(near / full, e), k = near < full ? (full - size) / (full - near) : 0, y = 0.862 + ((at.lo + at.hi) / 2 - 0.862) * k, dist = size / 2 / half;
        cam.position.set(Math.sin(V.yaw) * dist, y + dist * 0.045, Math.cos(V.yaw) * dist); cam.lookAt(0, y, 0); cam.updateProjectionMatrix();
        M.rig.rotation.y = V.yaw; r.render(M.scene, cam);
        let mo = 1;
        let shown = false;
        if (gc) try { shown = who.draw(gc, w, h, cam.fov, cam.position, { x: 0, y, z: 0 }); } catch (e) { console.warn('body page figure', e); gc.remove(); gc = null; }
        if (shown) {
          if (!t0) t0 = performance.now(); // the clock starts once the character is really on screen
          const t = performance.now() - t0; let go = GHOST;
          if (intro) { const f = (t - HOLD) / FADE; go = 1 - (1 - GHOST) * ease(f); mo = ease(f / 0.4); if (f < 1) more = true; else { intro = false; if (at.back && !touched) turn(REAR); } }
          else if (!still && t < 700) { go = GHOST * ease(t / 700); more = true; }
          gc.style.opacity = go;
        } else if (gc && !t0 && waits++ < 90) { more = true; if (intro) mo = 0; } // an exercise that is just closing still has the drawing board: try again
        else if (intro) { intro = false; if (at.back && !touched) turn(REAR); }
        r.domElement.style.opacity = mo;
        if (more) kick();
      };
      const kick = () => { if (!run) { run = true; requestAnimationFrame(draw); } };
      el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, id: e.pointerId }; touched = true; V.v = 0; V.yt = null; try { el.setPointerCapture(e.pointerId); } catch (er) {} });
      el.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const d = -(e.clientX - drag.x) / Math.max(200, el.clientWidth) * Math.PI * 1.5; drag.x = e.clientX; V.yaw += d; V.v = d; marks(); kick(); });
      const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; kick(); } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      const turn = (a) => { const c = V.yaw; V.yt = a + Math.round((c - a) / (Math.PI * 2)) * Math.PI * 2; V.v = 0; marks(); kick(); };
      const bind = (k, f) => { const b = btn(k); if (b) b.addEventListener('click', f); };
      bind('front', () => { touched = true; turn(FRONT); }); bind('back', () => { touched = true; turn(REAR); }); bind('zoom', () => { V.zt = V.zt ? 0 : 1; marks(); kick(); });
      if (window.ResizeObserver) new ResizeObserver(kick).observe(el);
      r.domElement.className = 'm3d-cv'; el.appendChild(r.domElement); if (who) addGhost(); else if (mine) mine.then(() => { if (who && el.isConnected) { addGhost(); kick(); } }); draw(); box.classList.remove('fail'); box.classList.add('ready'); marks();
      el._m3api = { V, draw, turn, show() { colour(); view.el = el; if (r.domElement.parentNode !== el) el.insertBefore(r.domElement, gc); kick(); } };
    }).catch((e) => { console.warn('muscle body', e); el._m3 = false; frame.classList.remove('quiet'); const b = el.closest('.rec-body'); if (b) b.classList.add('fail'); }); // the flat drawing underneath stays
  }
  // v4.15: get the body (and the character that fades over it) ready before the Body page is opened
  const preload = () => load().then(() => { if (window.Figure3D && Figure3D.preload) return Figure3D.preload(); }).catch(() => {});
  window.Muscle3D = { mount, EXTRA, preload };
})();
