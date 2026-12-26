// "Make your own" builder (Settings > Exercise figure). A full-screen page over the app: male/female, Muscle and Body-fat dials,
// hair style + colour, skin, eyes, "Add your face" from photos, and a live turning preview. Save keeps it on this phone only.
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { loadBody, applyDials, FAT, SKIN, HAIR, EYES, HAIRSTYLE, setHair } from './body.js';
import { getCfg, setCfg, defaults, bodyUrl, hairUrl, getHead, getSlots, freeSlot, MAX } from './char.js';
import { tracker, fileToCanvas, readPhotos, fitFace, photoTexture, loadFace, saveFace, deleteFace } from './face.js';

const CSS = `
.cb{position:fixed;inset:0;z-index:300;background:var(--bg);overflow-y:auto;-webkit-overflow-scrolling:touch;animation:cbin .22s ease-out}
@keyframes cbin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.cb [hidden]{display:none!important}
.cb-in{max-width:560px;margin:0 auto;padding:calc(var(--safe-t,0px) + 12px) 16px calc(110px + var(--safe-b,0px))}
.cb-top{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin:4px 0 12px}
.cb-top h1{font:800 40px/0.95 var(--display);margin:2px 0 0}
.cb-x{width:44px;height:44px;border-radius:50%;background:var(--panel);display:grid;place-items:center;flex:none}
.cb-x svg{width:20px;height:20px;stroke:var(--ink);stroke-width:2.4;fill:none;stroke-linecap:round}
.cb-seg{display:flex;background:var(--panel2);border-radius:13px;padding:4px;gap:4px}
.cb-seg button{flex:1;height:42px;border-radius:10px;font-weight:800;font-size:16px;color:var(--muted)}
.cb-seg button[aria-pressed="true"]{background:var(--pin);color:var(--pin-ink)}
.cb-stage{position:relative;margin:12px 0 4px;height:min(58vh,480px);border-radius:18px;background:radial-gradient(120% 80% at 50% 30%,#262c33 0%,#1b1f24 70%);overflow:hidden;touch-action:pan-y}
.cb-stage canvas{display:block;width:100%;height:100%}
.cb-view{position:absolute;top:10px;right:10px;display:flex;gap:4px;background:#0008;border-radius:999px;padding:3px}
.cb-view button{font-weight:700;font-size:13px;color:var(--muted);padding:6px 11px;border-radius:999px}
.cb-view button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
.cb-hint{position:absolute;left:0;right:0;bottom:10px;text-align:center;color:var(--dim);font-size:13px;pointer-events:none}
.cb-load{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-weight:600;text-align:center;padding:20px}
.cb-card{background:var(--panel);border-radius:16px;padding:14px 16px 12px;margin-top:10px}
.cb-row{display:flex;justify-content:space-between;align-items:baseline}
.cb-card label,.cb-lab{font:700 22px/1 var(--display)}
.cb-card output{font:700 22px/1 var(--display);color:var(--pin)}
.cb-ends{display:flex;justify-content:space-between;color:var(--dim);font-size:13px;margin-top:2px}
.cb input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:36px;background:none;margin:6px 0 0}
.cb input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:99px;background:linear-gradient(90deg,var(--pin) var(--p),var(--panel2) var(--p))}
.cb input[type=range]::-moz-range-track{height:8px;border-radius:99px;background:linear-gradient(90deg,var(--pin) var(--p),var(--panel2) var(--p))}
.cb input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:#fff;border:3px solid var(--pin);margin-top:-10px;box-shadow:0 2px 8px #0008}
.cb input[type=range]::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:3px solid var(--pin)}
.cb-chips{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px}
.cb-chips button{border:1px solid var(--line);border-radius:999px;padding:7px 13px;font-weight:600;font-size:14px;color:var(--muted)}
.cb-chips button[aria-pressed="true"]{background:var(--pin);color:var(--pin-ink);border-color:var(--pin)}
.cb-sw{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0 14px}
.cb-sw:last-child{margin-bottom:4px}
.cb-sw button{position:relative;width:36px;height:36px;border-radius:50%;border:2px solid var(--line)}
.cb-sw button[aria-pressed="true"]{border:3px solid var(--pin);box-shadow:0 0 0 2px var(--panel) inset}
.cb-sw button.ph::after{content:'';position:absolute;right:-3px;bottom:-3px;width:14px;height:14px;border-radius:50%;background:var(--panel) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23eceff2' stroke-width='2.4'%3E%3Cpath d='M4 8h3l2-3h6l2 3h3v11H4z'/%3E%3Ccircle cx='12' cy='13' r='3.5'/%3E%3C/svg%3E") center/10px no-repeat}
.cb-sub{color:var(--muted);font-size:14px;margin:6px 0 0}
.cb-face{display:flex;gap:12px;align-items:center;margin-top:10px}
.cb-shots{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.cb-shot{position:relative;display:flex;flex-direction:column;gap:6px;cursor:pointer}
.cb-shot input{display:none}
.cb-shot .pic{position:relative;aspect-ratio:3/4;border-radius:12px;background:var(--panel2);border:2px dashed var(--line);display:grid;place-items:center;overflow:hidden}
.cb-shot .pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cb-shot .pic svg{width:34%;fill:none;stroke:var(--muted);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.cb-shot.has .pic{border-style:solid;border-color:transparent}
.cb-shot.ok .pic{border-color:#3ecf8e}.cb-shot.bad .pic{border-color:#ff6b6b}
.cb-shot .tag{position:absolute;right:6px;top:6px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:800 13px/1 system-ui;color:#0c1a12;background:#3ecf8e}
.cb-shot.bad .tag{background:#ff6b6b;color:#fff}
.cb-shot b{font-size:14px;line-height:1.1}.cb-shot small{color:var(--muted);font-size:12px;line-height:1.25}
.cb-shot.ok small{color:#3ecf8e}.cb-shot.bad small{color:#ff8a8a}
.cb-shot.off{opacity:.45;pointer-events:none}
.cb-face img{width:64px;height:78px;object-fit:cover;border-radius:12px;background:var(--panel2);flex:none}
.cb-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.cb-btn{height:44px;padding:0 14px;border-radius:12px;background:var(--panel2);font-weight:700;font-size:15px;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.cb-btn input{display:none}
.cb-btn.quiet{background:none;color:var(--muted);border:1px solid var(--line)}
.cb-status{color:var(--muted);font-size:14px;margin-top:8px;min-height:1.2em}
.cb-status.err{color:var(--hurt,#ff7a66)}
.cb-dock{position:fixed;left:0;right:0;bottom:0;z-index:301;background:linear-gradient(transparent,var(--bg) 30%);padding:18px 16px calc(14px + var(--safe-b,0px))}
.cb-dock .cb-dock-in{max-width:560px;margin:0 auto;display:flex;gap:10px}
.cb-save{flex:1;height:58px;border-radius:16px;background:var(--pin);color:var(--pin-ink);font:800 24px var(--display)}
.cb-save:disabled{opacity:.5}
.cb-cancel{height:58px;padding:0 20px;border-radius:16px;background:var(--panel);font:700 20px var(--display);color:var(--muted)}

.cb-pick{position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
.cb-pick-in{width:100%;max-width:520px;background:var(--panel,#1d2026);border-radius:22px 22px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom))}
.cb-pick-in h3{margin:0 0 4px;font:700 20px/1.2 var(--display,inherit);color:var(--ink,#fff)}.cb-pick-in p{margin:0 0 14px;color:var(--muted,#9aa)}
.cb-pick-row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.cb-pick-row button{background:var(--panel2,#262a31);border:1px solid var(--line,#333);border-radius:16px;padding:8px 6px;color:var(--ink,#fff);display:flex;flex-direction:column;align-items:center;gap:6px}
.cb-pick-row img,.cb-pick-ph{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:10px;background:#15171b;display:block}
.cb-pick-ph{display:grid!important;place-items:center}.cb-pick-ph svg{width:46%;fill:none;stroke:#8a929b;stroke-width:1.6;stroke-linecap:round}.cb-pick-row b{font-size:14px}.cb-pick-no{margin-top:14px;width:100%;padding:14px;border-radius:14px;background:none;border:1px solid var(--line,#333);color:var(--ink,#fff);font-weight:600}
`;
const hexCss = (h) => '#' + h.toString(16).padStart(6, '0');
const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export function open({ onSave, onClose, slot, fresh } = {}) {
  if (!document.getElementById('cb-css')) { const st = document.createElement('style'); st.id = 'cb-css'; st.textContent = CSS; document.head.append(st); }
  // which character: an existing slot, a new one (first free slot, or ask which to replace on Save), or the one in use
  const saved = slot != null ? getSlots()[slot] : fresh ? null : getCfg();
  let target = slot != null ? slot : fresh ? freeSlot() : (saved && saved.slot != null ? saved.slot : Math.max(0, freeSlot()));
  const S = { cfg: saved && saved.kind !== 'file' ? Object.assign({}, saved) : defaults('male'), body: null, view: 'body', yaw: 0.5, spin: 0.35, drag: null, h: 1.73,
    face: undefined /* undefined = the saved one (not read yet), null = none, else a record */, faceTex: null, faceUrl: null, sides: [null, null], sideUrls: [], front: null, busy: false };
  const root = document.createElement('div'); root.className = 'cb'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Make your own character');
  root.innerHTML = `<div class="cb-in">
    <div class="cb-top"><div><div class="kicker">Exercise figure</div><h1>Make your own</h1></div><button class="cb-x" data-a="close" aria-label="Close">${X}</button></div>
    <div class="cb-seg" role="group" aria-label="Body type"><button data-sex="male">Male</button><button data-sex="female">Female</button></div>
    <div class="cb-stage"><div class="cb-load">Loading body…</div><div class="cb-view"><button data-view="body">Body</button><button data-view="face">Face</button></div><div class="cb-hint">Drag to turn</div></div>
    <div class="cb-card"><div class="cb-row"><label for="cb-mus">Muscle</label><output id="cb-musO"></output></div>
      <input id="cb-mus" type="range" min="0" max="100" step="1"><div class="cb-ends"><span>Untrained</span><span>Average</span><span>Bodybuilder</span></div></div>
    <div class="cb-card"><div class="cb-row"><label for="cb-fat">Body fat</label><output id="cb-fatO"></output></div>
      <input id="cb-fat" type="range" step="1"><div class="cb-ends"><span id="cb-fatLo"></span><span>Average</span><span id="cb-fatHi"></span></div></div>
    <div class="cb-card"><div class="cb-lab">Hair</div><div class="cb-chips" id="cb-style"></div><div class="cb-sw" id="cb-hair" aria-label="Hair colour"></div></div>
    <div class="cb-card"><div class="cb-lab">Skin</div><div class="cb-sw" id="cb-skin" aria-label="Skin colour"></div><div class="cb-lab">Eyes</div><div class="cb-sw" id="cb-eye" aria-label="Eye colour"></div></div>
    <div class="cb-card"><div class="cb-lab">Add your face</div>
      <div class="cb-sub" id="cb-faceHint"></div>
      <div class="cb-shots" id="cb-shots"></div>
      <div class="cb-sub" id="cb-faceTxt"></div>
      <div class="cb-btns"><button class="cb-btn quiet" id="cb-faceDel" data-a="noface" hidden>Remove face</button></div>
      <div class="cb-status" id="cb-status"></div></div>
  </div>
  <div class="cb-dock"><div class="cb-dock-in"><button class="cb-cancel" data-a="close">Cancel</button><button class="cb-save" data-a="save">Save</button></div></div>`;
  document.body.append(root);
  document.documentElement.style.overflow = 'hidden';
  const $ = (q) => root.querySelector(q);
  const stage = $('.cb-stage'), musEl = $('#cb-mus'), fatEl = $('#cb-fat'), status = (t, err) => { const el = $('#cb-status'); el.textContent = t || ''; el.classList.toggle('err', !!err); };

  // ---------------- 3D
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace; stage.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdde7ff, 0x15181c, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(1.2, 2.4, 2.2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.1); rim.position.set(-2, 1.8, -2); scene.add(rim);
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; scene.add(sh); }
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 20), pivot = new THREE.Group(); scene.add(pivot);
  function frame() {
    const r = stage.getBoundingClientRect(); if (!r.width) return;
    renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
    if (S.view === 'face' && S.body) { const hy = S.body.headY; cam.position.set(0, hy, 0.95); cam.lookAt(0, hy - 0.01, 0); }
    else { const h = S.h, fov = THREE.MathUtils.degToRad(cam.fov), dist = Math.max((h * 0.62) / Math.tan(fov / 2), (1.75 * 0.6) / (Math.tan(fov / 2) * cam.aspect)); cam.position.set(0, h * 0.55, dist); cam.lookAt(0, h * 0.5, 0); }
  }
  const ro = new ResizeObserver(frame); ro.observe(stage);
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { S.drag = { x: e.clientX, yaw: S.yaw }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
  cv.addEventListener('pointermove', (e) => { if (S.drag) S.yaw = S.drag.yaw + (e.clientX - S.drag.x) * 0.012; });
  const end = () => (S.drag = null); cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  let t0 = performance.now();
  renderer.setAnimationLoop((t) => { const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; if (!S.drag) S.yaw += S.spin * dt; pivot.rotation.y = S.yaw; renderer.render(scene, cam); });

  const bodies = {};
  const getBody = (sex) => (bodies[sex] ||= loadBody(THREE, GLTFLoader, bodyUrl(sex), sex).then((b) => {
    const sk = b.mesh.skeleton, i = sk.bones.findIndex((x) => x.name === 'Head');
    b.headY = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()).y + 0.075;
    return b;
  }));
  const pickHair = (b, id) => { b.setColor('style', id); return setHair(THREE, GLTFLoader, b, id, hairUrl(id, b.sex)).then(() => applyDials(b.mesh, b.sex, S.cfg.muscle, S.cfg.fat)); };
  async function faceOn(b) { // put the current face (or none) on body b, if it isn't on already
    const rec = S.face || null;
    if (b.faceRec === rec) return;
    b.faceRec = rec;
    if (!rec && !b.mesh.geometry.userData.base) return;
    fitFace(THREE, b.mesh, rec ? await getHead(b.sex) : null, rec, S.faceTex);
  }
  function looks() {
    const b = S.body, c = S.cfg;
    for (const k of ['skin', 'hair', 'eye']) { b.look[k] = c[k]; b.setColor(k, c[k]); }
  }
  async function show(sex) {
    const changed = sex !== S.cfg.sex;
    if (changed) { const d = defaults(sex); Object.assign(S.cfg, { sex, fat: d.fat, style: S.face ? S.cfg.style : d.style }); if (!S.face) Object.assign(S.cfg, { hair: d.hair, skin: d.skin, eye: d.eye }); }
    root.querySelectorAll('[data-sex]').forEach((bt) => bt.setAttribute('aria-pressed', bt.dataset.sex === sex));
    const F = FAT[sex]; fatEl.min = F.min; fatEl.max = F.max; fatEl.value = S.cfg.fat; musEl.value = Math.round(S.cfg.muscle * 100);
    $('#cb-fatLo').textContent = F.min + '%'; $('#cb-fatHi').textContent = F.max + '%';
    dials();
    $('.cb-load').style.display = 'grid'; $('.cb-load').textContent = 'Loading body…';
    let b;
    try { b = await getBody(sex); } catch (e) { $('.cb-load').textContent = 'Could not load the body. Check your connection and try again.'; return; }
    if (S.cfg.sex !== sex) return;
    await faceOn(b);
    $('.cb-load').style.display = 'none';
    pivot.clear(); pivot.add(b.root); S.body = b;
    looks();
    if (b.look.style !== S.cfg.style || S.cfg.style === 'buzz' || (!b.mesh.userData.hairObj && hairUrl(S.cfg.style, sex))) await pickHair(b, S.cfg.style);
    S.h = new THREE.Box3().setFromObject(b.mesh).max.y;
    frame(); dials(); swatches();
  }
  function dials() {
    const p = (el) => ((el.value - el.min) / (el.max - el.min)) * 100 + '%';
    musEl.style.setProperty('--p', p(musEl)); fatEl.style.setProperty('--p', p(fatEl));
    $('#cb-musO').textContent = musEl.value + '%'; $('#cb-fatO').textContent = fatEl.value + '%';
    if (S.body) applyDials(S.body.mesh, S.cfg.sex, S.cfg.muscle, S.cfg.fat);
  }
  function swatches() {
    const c = S.cfg, fr = S.face;
    const row = (id, k, list) => {
      const box = $(id); box.innerHTML = '';
      const all = fr && fr[k] != null && !list.includes(fr[k]) ? [fr[k], ...list] : list;
      all.forEach((h, i) => { const bt = document.createElement('button'); bt.style.background = hexCss(h);
        if (fr && h === fr[k] && i === 0 && all !== list) { bt.className = 'ph'; bt.setAttribute('aria-label', 'From your photo'); } else bt.setAttribute('aria-label', k + ' ' + hexCss(h));
        bt.setAttribute('aria-pressed', c[k] === h); bt.onclick = () => { c[k] = h; if (S.body) looks(); swatches(); }; box.append(bt); });
    };
    row('#cb-hair', 'hair', HAIR); row('#cb-skin', 'skin', SKIN); row('#cb-eye', 'eye', EYES);
    const st = $('#cb-style'); st.innerHTML = '';
    HAIRSTYLE.forEach(({ id, label }) => { const bt = document.createElement('button'); bt.textContent = label; bt.setAttribute('aria-pressed', c.style === id);
      bt.onclick = () => { c.style = id; swatches(); if (S.body) pickHair(S.body, id).catch(() => status('Could not load that hair style.', true)); }; st.append(bt); });
    shots();
    root.querySelectorAll('[data-view]').forEach((bt) => bt.setAttribute('aria-pressed', bt.dataset.view === S.view));
  }
  // the three photo slots: front (needed), then two optional side photos; each shows the picture and whether it was read
  const CAM = '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>';
  function shots() {
    const fr = S.face, busy = S.busy, box = $('#cb-shots'); if (!box) return;
    const sideOk = (fr && fr.sideOk) || [], sideTh = (fr && fr.sideThumbs) || [];
    const cell = (k, label, img, state, note, off) => `<label class="cb-shot ${img ? 'has' : ''} ${state || ''} ${off ? 'off' : ''}"><span class="pic">${img ? `<img src="${img}" alt="">` : CAM}${state === 'ok' ? '<span class="tag">✓</span>' : state === 'bad' ? '<span class="tag">!</span>' : ''}</span><b>${label}</b><small>${note}</small><input type="file" accept="image/*" data-f="${k}"></label>`;
    const sideCell = (i, label) => {
      const img = S.sideUrls[i] || sideTh[i], ok = sideOk[i];
      return cell('side' + i, label, img, img ? (ok === true ? 'ok' : ok != null ? 'bad' : '') : '', img ? (ok === true ? 'Used for this side' : ok === 'front' ? 'Turn your head more. Tap to retake.' : ok === 'same' ? 'Same side as the other photo. Tap to retake.' : ok === false ? 'No face found. Tap to retake.' : 'Reading…') : 'Optional. Turn your head ' + (i ? 'right' : 'left'), !fr || busy);
    };
    box.innerHTML = cell('front', 'Front', S.faceUrl, fr ? 'ok' : '', fr ? 'Your face. Tap to retake.' : 'Look straight at the camera', busy) + sideCell(0, 'Right side') + sideCell(1, 'Left side');
    $('#cb-faceHint').textContent = !fr ? 'Start with a clear front photo in good light. Your photos stay on this phone.'
      : 'Side photos are optional. They put your real cheeks, temples and jaw on the sides of the face.';
    $('#cb-faceTxt').textContent = fr ? 'Skin and hair colours marked with a camera came from your front photo.' : '';
    $('#cb-faceDel').hidden = !fr;
  }
  async function setFace(rec) {
    if (S.faceUrl) URL.revokeObjectURL(S.faceUrl);
    if (S.faceTex) S.faceTex.dispose();
    S.face = rec; S.faceTex = rec ? await photoTexture(THREE, rec) : null; S.faceUrl = rec ? URL.createObjectURL(rec.blob) : null;

    Object.values(bodies).forEach((p) => p.then((b) => { b.faceRec = undefined; }));
    if (S.body) { await faceOn(S.body); if (S.cfg.style === 'buzz') await pickHair(S.body, 'buzz'); } // the buzz cut grows from the reshaped head
  }
  async function photos(side) {
    S.busy = true; $('.cb-save').disabled = true; shots();
    try {
      status('Loading the face reader (about 18 MB, first time only)…');
      await tracker();
      status('Reading your face…');
      const rec = await readPhotos(THREE, S.front, S.sides);
      if (side !== false && S.face) { rec.skin = S.face.skin; rec.hair = S.face.hair; } // a side photo only adds depth: keep the colours
      await setFace(rec);
      if (side === false) { S.cfg.skin = rec.skin; S.cfg.hair = rec.hair; if (S.body) looks(); }
      S.view = 'face'; frame(); swatches();
      const isSide = side !== false, sideWas = isSide ? (rec.sideOk || [])[side] : true, sideBad = sideWas !== true;
      status(!isSide ? 'Front photo added. Add side photos if you like, or tap Save.' : sideWas === 'front' ? 'That photo looks straight at the camera. Turn your head to the side and try again.' : sideWas === 'same' ? 'Both side photos show the same side. Turn the other way for this one.' : sideBad ? 'That side photo had no face the reader could find, so it wasn’t used. Try one with your whole profile in view.' : 'Side photo added and used. Tap Save to keep it.', sideBad);
    } catch (e) {
      status((e && e.message) || 'Could not read that photo.', true);
      if (side === false || !S.face) S.front = null; // a bad retake: go back to the saved front photo
      if (side != null && side !== false) { S.sides[side] = null; S.sideUrls[side] = null; }
    } finally { S.busy = false; $('.cb-save').disabled = false; shots(); }
  }
  root.addEventListener('change', async (e) => {
    const inp = e.target; if (!inp.files || !inp.files[0]) return;
    const f = inp.files[0]; inp.value = '';
    let c; try { c = await fileToCanvas(f); } catch (er) { status('Could not open that picture.', true); return; }
    const side = inp.dataset.f === 'front' ? false : +inp.dataset.f.slice(4);
    {
      if (side === false) S.front = c; else if (!S.front && S.face) S.front = await fileToCanvas(S.face.blob);
      const sb = (S.face && S.face.sideBlobs) || []; // reopened later: bring back the other side photo too, so it isn't dropped
      for (let j = 0; j < 2; j++) if (j !== side && !S.sides[j] && sb[j]) { try { S.sides[j] = await fileToCanvas(sb[j]); S.sideUrls[j] = (S.face.sideThumbs || [])[j] || null; } catch (er) {} }
      if (side !== false) { S.sides[side] = c; S.sideUrls[side] = c.toDataURL('image/jpeg', 0.7); } } // reopened later: the saved face picture stands in for the front photo
    photos(side);
  });
  musEl.addEventListener('input', () => { S.cfg.muscle = musEl.value / 100; dials(); });
  fatEl.addEventListener('input', () => { S.cfg.fat = +fatEl.value; dials(); });
  function close() {
    renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose(); renderer.forceContextLoss();
    Object.values(bodies).forEach((p) => p.then((b) => b.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); })).catch(() => {}));
    if (S.faceTex) S.faceTex.dispose(); if (S.faceUrl) URL.revokeObjectURL(S.faceUrl);
    document.documentElement.style.overflow = ''; root.remove(); onClose && onClose();
  }
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-a],[data-sex],[data-view]'); if (!t) return;
    if (t.dataset.sex) { if (t.dataset.sex !== S.cfg.sex) show(t.dataset.sex); return; }
    if (t.dataset.view) { S.view = t.dataset.view; frame(); swatches(); return; }
    const a = t.dataset.a;
    if (a === 'close') close();
    else if (a === 'noface') { S.front = null; S.sides = [null, null]; S.sideUrls = []; await setFace(null); const d = defaults(S.cfg.sex); Object.assign(S.cfg, { skin: d.skin, hair: d.hair }); if (S.body) looks(); S.view = 'body'; frame(); swatches(); status('Face removed.'); }
    else if (a === 'save') {
      if (S.busy) return;
      t.disabled = true;
      try {
        if (target < 0) { target = await pickSlot(); if (target < 0) { t.disabled = false; return; } }
        S.cfg.face = !!S.face;
        if (S.face) await saveFace(S.face, target); else await deleteFace(target);
        if (S.body) try { S.view = 'body'; frame(); const yaw0 = pivot.rotation.y; pivot.rotation.y = 0.3; renderer.render(scene, cam); pivot.rotation.y = yaw0; const c2 = document.createElement('canvas'); c2.width = 150; c2.height = 200; const src = renderer.domElement, sw = src.width, sh = src.height, k = Math.min(sw * 0.5 / 150, sh * 0.86 / 200);
          c2.getContext('2d').drawImage(src, (sw - 150 * k) / 2, sh * 0.06, 150 * k, 200 * k, 0, 0, 150, 200); S.cfg.thumb = c2.toDataURL('image/webp', 0.8); } catch (e) {}
        const c = setCfg(S.cfg, target);
        close(); onSave && onSave(c);
      } catch (er) { t.disabled = false; status('Could not save on this phone: ' + ((er && er.message) || er), true); }
    }
  });
  // all slots full: ask which saved character this one replaces
  function pickSlot() {
    return new Promise((res) => {
      const a = getSlots(), d = document.createElement('div'); d.className = 'cb-pick';
      d.innerHTML = `<div class="cb-pick-in" role="dialog" aria-label="Choose a character to replace"><h3>Replace which character?</h3><p>You can keep ${MAX}. The one you pick is replaced by this one.</p>
        <div class="cb-pick-row">${a.map((c, i) => `<button data-i="${i}">${c && c.thumb ? `<img src="${c.thumb}" alt="">` : '<span class="cb-pick-ph"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg></span>'}<b>Character ${i + 1}</b></button>`).join('')}</div>
        <button class="cb-pick-no" data-i="-1">Keep them all</button></div>`;
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b && e.target !== d) return; d.remove(); res(b ? +b.dataset.i : -1); });
      root.append(d);
    });
  }
  window.__cb = { S, show, close, frame }; // debugging / proof pictures
  // start: the saved face (if any), then the body
  (async () => {
    if (saved && saved.face) { const rec = await loadFace(saved.slot || 0); if (rec) { await setFace(rec); } }
    if (S.face === undefined) S.face = null;
    swatches();
    const sex = S.cfg.sex; S.cfg.sex = sex; await show(sex);
  })();
  return { close };
}
