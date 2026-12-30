// "Make your own" builder (Settings > Exercise figure). A full-screen page over the app: male/female, Muscle and Body-fat dials,
// hair style + colour, skin, eyes, "Add your face" from photos, and a live turning preview. Save keeps it on this phone only.
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { loadBody, applyDials, FAT, SKIN, HAIR, EYES, HAIRSTYLE, setHair, setAge, ageLook } from './body.js';
import { getCfg, setCfg, defaults, bodyUrl, getHead, getSlots, freeSlot, MAX, myAge } from './char.js';
import { tracker, fileToCanvas, readPhotos, fitFace, photoTexture, loadFace, saveFace, deleteFace } from './face.js';

const CSS = `
.cb{position:fixed;inset:0;z-index:300;background:var(--bg);overflow:hidden;animation:cbin .22s ease-out}
@keyframes cbin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.cb [hidden]{display:none!important}
.cb-in{height:100%;max-width:620px;margin:0 auto;display:flex;flex-direction:column}
.cb-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(var(--safe-t,0px) + max(10px, var(--fade,0px))) 16px 10px}
.cb-top h1{font:800 30px/1 var(--display);margin:0}
.cb-x{width:44px;height:44px;border-radius:50%;background:var(--panel);display:grid;place-items:center;flex:none}
.cb-x svg{width:20px;height:20px;stroke:var(--ink);stroke-width:2.4;fill:none;stroke-linecap:round}
/* the character fills the page; everything you pick from floats beside it */
.cb-stage{position:relative;flex:1;min-height:0;margin:0 10px;border-radius:22px;background:radial-gradient(120% 80% at 55% 35%,#2a3038 0%,#1b1f24 70%);overflow:hidden;touch-action:none}
.cb-stage canvas{position:absolute;inset:0;display:block;width:100%;height:100%}
.cb-view{position:absolute;bottom:10px;right:10px;display:flex;gap:4px;background:#0008;border-radius:999px;padding:3px}
.cb-view button{font-weight:700;font-size:13px;color:var(--muted);padding:9px 13px;border-radius:999px}
.cb-view button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
.cb-load{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-weight:600;text-align:center;padding:20px 20px 20px 80px}
.cb-rail{position:absolute;left:8px;top:8px;z-index:3;display:flex;flex-direction:column;gap:6px}
.cb-ic{position:relative;width:54px;height:56px;border-radius:16px;background:color-mix(in srgb,var(--bg) 82%,transparent);border:1.5px solid var(--line);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 11px/1 inherit;transition:background .2s,border-color .2s,color .2s,transform .2s}
.cb-ic:active{transform:scale(.93)}
.cb-ic span{font-size:11px;line-height:1;font-weight:700}
.cb-ic .g{width:30px;height:30px;display:grid;place-items:center;border-radius:50%;overflow:hidden}
.cb-ic .g svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.cb-ic .g img{width:100%;height:100%;object-fit:cover}
.cb-ic[aria-expanded="true"]{background:var(--pin);border-color:var(--pin);color:var(--pin-ink)}
.cb-ic.got{animation:cbgot .3s ease-out}
@keyframes cbgot{0%{transform:scale(1)}45%{transform:scale(1.14)}100%{transform:scale(1)}}
.cb-dot{display:block;width:26px;height:26px;border-radius:50%;border:2px solid #ffffff40}
.cb-hs{display:block;background-size:1200% 100%;background-repeat:no-repeat}
/* a tray grows out of its icon and shrinks back into it: --ox/--oy is the middle of that icon */
.cb-tray{position:absolute;left:70px;z-index:2;width:max-content;max-width:calc(100% - 78px);max-height:calc(100% - 16px);overflow:auto;border-radius:18px;background:color-mix(in srgb,var(--bg) 90%,transparent);border:1.5px solid var(--line);padding:10px;transform-origin:var(--ox,-35px) var(--oy,50%);transform:scale(.06);opacity:0;visibility:hidden;transition:transform .24s cubic-bezier(.5,0,.8,.4),opacity .07s .18s,visibility 0s .25s}
.cb-tray.open{transform:none;opacity:1;visibility:visible;transition:transform .34s cubic-bezier(.2,1.15,.35,1),opacity .1s,visibility 0s}
.cb-tray .op{transform:translateX(-30px);opacity:0;transition:transform .2s,opacity .15s}
.cb-tray.open .op{transform:none;opacity:1;transition:transform .32s cubic-bezier(.2,.9,.3,1) calc(60ms + var(--i,0)*24ms),opacity .2s calc(60ms + var(--i,0)*24ms)}
.cb-strip{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain;margin:0 -10px;padding:0 10px}.cb-strip::-webkit-scrollbar{display:none}
.cb-opt{flex:none;width:66px;padding:4px 2px 7px;border-radius:14px;border:2px solid transparent;color:var(--muted);display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;font-weight:700;line-height:1.1;white-space:nowrap}
.cb-opt .cb-hs{width:56px;height:56px;border-radius:12px;background-color:var(--panel2)}
.cb-opt svg{width:44px;height:56px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.cb-opt[aria-pressed="true"]{border-color:var(--pin);color:var(--ink)}
.cb-opt.wide{width:84px}
.cb-row{display:flex;justify-content:space-between;align-items:baseline}
.cb-tray label.cb-l,.cb-tray output{font:700 20px/1 var(--display)}.cb-tray output{color:var(--pin)}
.cb-dial{width:min(270px,62vw);padding:4px 6px}.cb-dial+.cb-dial{margin-top:12px}
.cb-ends{display:flex;justify-content:space-between;color:var(--muted);font-size:12px}
.cb input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:40px;background:none;margin:0;touch-action:none}
.cb input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:99px;background:linear-gradient(90deg,var(--pin) var(--p),var(--panel2) var(--p))}
.cb input[type=range]::-moz-range-track{height:8px;border-radius:99px;background:linear-gradient(90deg,var(--pin) var(--p),var(--panel2) var(--p))}
.cb input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:#fff;border:3px solid var(--pin);margin-top:-10px;box-shadow:0 2px 8px #0008}
.cb input[type=range]::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:3px solid var(--pin)}
.cb-sw{display:flex;gap:2px;flex-wrap:wrap}.cb-strip+.cb-sw{margin-top:8px;padding-top:8px;border-top:1px solid var(--line)}
.cb-sw button{position:relative;width:36px;height:44px;display:grid;place-items:center}
.cb-sw i{display:block;width:30px;height:30px;border-radius:50%;border:2px solid #ffffff30}
.cb-sw svg{width:35px;height:28px}#cb-eye{gap:8px}
.cb-sw button[aria-pressed="true"] i{border:3px solid var(--pin)}
.cb-sw button[aria-pressed="true"] svg{filter:drop-shadow(0 0 0 var(--pin));outline:2.5px solid var(--pin);outline-offset:1px;border-radius:12px}
.cb-sw button.ph::after{content:'';position:absolute;right:1px;bottom:3px;width:15px;height:15px;border-radius:50%;background:var(--panel) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23eceff2' stroke-width='2.4'%3E%3Cpath d='M4 8h3l2-3h6l2 3h3v11H4z'/%3E%3Ccircle cx='12' cy='13' r='3.5'/%3E%3C/svg%3E") center/10px no-repeat}
.cb-sub{color:var(--muted);font-size:13px;line-height:1.3;margin:0}
#cb-t-photo{width:min(330px,calc(100% - 78px))}.cb-photo .cb-sub+.cb-sub{margin-top:8px}
.cb-shots{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}
.cb-shot{position:relative;display:flex;flex-direction:column;gap:6px;cursor:pointer}
.cb-shot input{display:none}
.cb-shot .pic{position:relative;aspect-ratio:1;border-radius:12px;background:var(--panel2);border:2px dashed var(--line);display:grid;place-items:center;overflow:hidden}
.cb-shot .pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.cb-shot .pic svg{width:34%;fill:none;stroke:var(--muted);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.cb-shot.has .pic{border-style:solid;border-color:transparent}
.cb-shot.ok .pic{border-color:#3ecf8e}.cb-shot.bad .pic{border-color:#ff6b6b}
.cb-shot .tag{position:absolute;right:6px;top:6px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:800 13px/1 system-ui;color:#0c1a12;background:#3ecf8e}
.cb-shot.bad .tag{background:#ff6b6b;color:#fff}
.cb-shot b{font-size:14px;line-height:1.1}.cb-shot small{color:var(--muted);font-size:12px;line-height:1.25}
.cb-shot.ok small{color:#3ecf8e}.cb-shot.bad small{color:#ff8a8a}
.cb-shot.off{opacity:.45;pointer-events:none}
.cb-btn{height:44px;padding:0 14px;border-radius:12px;font-weight:700;font-size:14px;color:var(--muted);border:1px solid var(--line);margin-top:8px}
.cb-status{position:absolute;left:70px;right:10px;bottom:58px;z-index:4;background:var(--deep);border:1px solid var(--line);border-radius:14px;padding:10px 12px;color:var(--ink);font-size:14px;line-height:1.3;pointer-events:none}
.cb-status:empty,.cb-stage[data-open="photo"] .cb-view{display:none}.cb-stage[data-open="photo"] .cb-status{bottom:8px}
.cb-status.err{border-color:var(--hurt,#ff7a66);color:var(--hurt)}
.cb-dock{padding:10px 10px calc(12px + var(--safe-b,0px));display:flex;gap:10px}
@media (max-height:620px){.cb-ic{height:52px}.cb-top{padding-top:calc(var(--safe-t,0px) + max(6px, var(--fade,0px)));padding-bottom:6px}.cb-top h1{font-size:26px}}
@media (prefers-reduced-motion:reduce){.cb,.cb-ic.got{animation:none}.cb-tray,.cb-tray.open,.cb-tray .op,.cb-tray.open .op{transition:none}}
.cb-save{flex:1;height:56px;border-radius:16px;background:var(--pin);color:var(--pin-ink);font:800 24px var(--display)}
.cb-save:disabled{opacity:.5}
.cb-cancel{height:56px;padding:0 20px;border-radius:16px;background:var(--panel);font:700 20px var(--display);color:var(--muted)}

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

const CAM = '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>';
const FLEX = '<svg viewBox="0 0 24 24"><path d="M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10"/></svg>';
const PERSON = {
  male: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2.5"/><path d="M7 9.5h10l-1.5 6h-1.300L13.800 22h-3.6l-.4-6.5H8.5z"/></svg>',
  female: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2.5"/><path d="M9 9.5h6l-1.300 3.5 2.300 4.5h-2L13.5 22h-3l-.5-4.5H8L10.300 13z"/></svg>',
};
const hairPic = (sex, id) => { const i = Math.max(0, HAIRSTYLE.findIndex((h) => h.id === id)); return `background-image:url(${new URL('../../img/hair/' + sex + '.webp?v=1', import.meta.url).href});background-position:${(i / (HAIRSTYLE.length - 1)) * 100}% 0`; };
const eyePic = (h) => `<svg viewBox="0 0 38 30" aria-hidden="true"><path d="M2 15C8 5 30 5 36 15 30 25 8 25 2 15z" fill="#f4f2ee"/><circle cx="19" cy="14.5" r="7.6" fill="${hexCss(h)}"/><circle cx="19" cy="14.5" r="3.3" fill="#0b0b0c"/><circle cx="21.6" cy="11.8" r="1.5" fill="#fff"/></svg>`;

export function open({ onSave, onClose, slot, fresh, sex } = {}) {
  if (!document.getElementById('cb-css')) { const st = document.createElement('style'); st.id = 'cb-css'; st.textContent = CSS; document.head.append(st); }
  // which character: an existing slot, a new one (first free slot, or ask which to replace on Save), or the one in use
  const saved = fresh ? null : slot != null ? getSlots()[slot] : getCfg();
  let target = slot != null ? slot : fresh ? freeSlot() : (saved && saved.slot != null ? saved.slot : Math.max(0, freeSlot()));
  const S = { cfg: saved && saved.kind !== 'file' ? Object.assign({}, saved) : defaults(sex === 'female' ? 'female' : 'male'), body: null, view: 'body', yaw: 0.5, spin: 0.35, drag: null, h: 1.73,
    face: undefined /* undefined = the saved one (not read yet), null = none, else a record */, faceTex: null, faceUrl: null, sides: [null, null], sideUrls: [], front: null, busy: false };
  const root = document.createElement('div'); root.className = 'cb'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Make your own character');
  const ic = (k, label, g) => `<button class="cb-ic" data-tray="${k}" aria-expanded="false" aria-controls="cb-t-${k}"><span class="g">${g}</span><span>${label}</span></button>`;
  root.innerHTML = `<div class="cb-in">
    <div class="cb-top"><h1>Make your own</h1><button class="cb-x" data-a="close" aria-label="Close">${X}</button></div>
    <div class="cb-stage"><div class="cb-load">Loading body…</div>
      <div class="cb-rail">${ic('sex', 'Body', PERSON.male)}${ic('build', 'Build', FLEX)}${ic('hair', 'Hair', '')}${ic('skin', 'Skin', '')}${ic('eyes', 'Eyes', '')}${ic('photo', 'Face', CAM)}</div>
      <div class="cb-tray" id="cb-t-sex" role="group" aria-label="Body type"><div class="cb-strip"><button class="cb-opt wide op" data-sex="male" style="--i:0">${PERSON.male}Male</button><button class="cb-opt wide op" data-sex="female" style="--i:1">${PERSON.female}Female</button></div></div>
      <div class="cb-tray" id="cb-t-build" role="group" aria-label="Build">
        <div class="cb-dial op" style="--i:0"><div class="cb-row"><label class="cb-l" for="cb-mus">Muscle</label><output id="cb-musO"></output></div><input id="cb-mus" type="range" min="0" max="100" step="1"><div class="cb-ends"><span>Untrained</span><span>Average</span><span>Bodybuilder</span></div></div>
        <div class="cb-dial op" style="--i:2"><div class="cb-row"><label class="cb-l" for="cb-fat">Body fat</label><output id="cb-fatO"></output></div><input id="cb-fat" type="range" step="1"><div class="cb-ends"><span id="cb-fatLo"></span><span>Average</span><span id="cb-fatHi"></span></div></div></div>
      <div class="cb-tray" id="cb-t-hair" role="group" aria-label="Hair"><div class="cb-strip" id="cb-style"></div><div class="cb-sw" id="cb-hair" aria-label="Hair colour"></div></div>
      <div class="cb-tray" id="cb-t-skin" role="group" aria-label="Skin"><div class="cb-sw" id="cb-skin"></div></div>
      <div class="cb-tray" id="cb-t-eyes" role="group" aria-label="Eyes"><div class="cb-sw" id="cb-eye"></div></div>
      <div class="cb-tray" id="cb-t-photo" role="group" aria-label="Your face"><div class="cb-photo"><div class="cb-sub" id="cb-faceHint"></div><div class="cb-shots" id="cb-shots"></div><input type="file" id="cb-file" accept="image/*" hidden><div class="cb-sub" id="cb-age"></div><button class="cb-btn" id="cb-faceDel" data-a="noface" hidden>Remove face</button></div></div>
      <div class="cb-status" id="cb-status" role="status"></div>
      <div class="cb-view"><button data-view="body">Body</button><button data-view="face">Face</button></div></div>
    <div class="cb-dock"><button class="cb-cancel" data-a="close">Cancel</button><button class="cb-save" data-a="save">Save</button></div>
  </div>`;
  document.body.append(root);
  document.documentElement.style.overflow = 'hidden';
  const $ = (q) => root.querySelector(q);
  const stage = $('.cb-stage'), musEl = $('#cb-mus'), fatEl = $('#cb-fat'), status = (t, err) => { const el = $('#cb-status'); el.textContent = t || ''; el.classList.toggle('err', !!err); clearTimeout(S.stT); if (t && !err) S.stT = setTimeout(() => { if (!S.busy) el.textContent = ''; }, 5000); };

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
  // The camera glides to whatever you're changing, and keeps the character in the part of the screen the open tray leaves free.
  const eye = { h: 0, look: 0, dist: 0, x: 0, y: 0 }; let goal = null, size = [0, 0];
  function frame(jump) {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    if (size[0] !== w || size[1] !== h) { size = [w, h]; renderer.setSize(w, h, false); cam.aspect = w / h; jump = true; }
    const tr = S.tray && $('#cb-t-' + S.tray); let top = 0, bot = h - (S.tray === 'photo' ? 64 : S.view === 'face' ? 0 : 50);
    if (tr) { const a = tr.offsetTop, z = a + tr.offsetHeight; if (a > bot - z) bot = a; else top = z; }
    const free = Math.max(150, bot - top), room = w - 62, tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), fit = (tall, wide) => Math.max((tall / 2 / tan) * (h / free), (wide / 2 / tan) * (h / room));
    const face = S.view === 'face' && S.body, H = S.h;
    goal = face ? { h: S.body.headY, look: S.body.headY - 0.005, dist: fit(0.4, 0.3) } : { h: H * 0.55, look: H * 0.5, dist: fit(H * 1.12, 0.95) };
    goal.x = 31; goal.y = (top + bot) / 2 - h / 2;
    if (jump === true || !eye.dist) Object.assign(eye, goal);
    aim();
  }
  function aim() { cam.position.set(0, eye.h, eye.dist); cam.lookAt(0, eye.look, 0); cam.setViewOffset(size[0], size[1], -eye.x, -eye.y, size[0], size[1]); }
  // ---------------- icons and their trays
  const FACEY = { hair: 1, skin: 1, eyes: 1, photo: 1 };
  function place(k) { // beside its icon, kept on screen; big ones go to the top so the character shows underneath
    const t = $('#cb-t-' + k), b = root.querySelector(`[data-tray="${k}"]`), rail = $('.cb-rail'), h = stage.clientHeight, th = t.offsetHeight, by = rail.offsetTop + b.offsetTop, bh = b.offsetHeight;
    const y = Math.max(8, Math.min(th > h * 0.4 ? 8 : by + bh - th, h - th - 8));
    t.style.top = y + 'px'; t.style.setProperty('--oy', by + bh / 2 - y + 'px'); t.style.setProperty('--ox', rail.offsetLeft + b.offsetWidth / 2 - t.offsetLeft + 'px');
  }
  function tray(k) { // open one, or close it if it's already open
    const was = S.tray; S.tray = was === k ? null : k; stage.dataset.open = S.tray || '';
    root.querySelectorAll('[data-tray]').forEach((b) => b.setAttribute('aria-expanded', b.dataset.tray === S.tray));
    if (was) { $('#cb-t-' + was).classList.remove('open'); const b = root.querySelector(`[data-tray="${was}"]`); setTimeout(() => { b.classList.add('got'); setTimeout(() => b.classList.remove('got'), 320); }, 190); }
    if (S.tray) { place(S.tray); $('#cb-t-' + S.tray).classList.add('open'); if ($('#cb-status').classList.contains('err')) status('');
      if (S.tray === 'hair') { const on = $('#cb-style [aria-pressed="true"]'), st = $('#cb-style'); if (on) st.scrollLeft = on.offsetLeft - st.clientWidth / 2 + 33; } }
    S.view = FACEY[S.tray] ? 'face' : 'body'; if (S.view === 'face') { S.yaw = Math.atan2(Math.sin(S.yaw), Math.cos(S.yaw)); S.turnTo = 0.3; } else S.turnTo = null;
    frame(); views();
  }
  const views = () => root.querySelectorAll('[data-view]').forEach((bt) => bt.setAttribute('aria-pressed', bt.dataset.view === S.view));
  // each icon shows what is picked right now
  function rail() {
    const c = S.cfg, g = (k) => root.querySelector(`[data-tray="${k}"] .g`);
    g('sex').innerHTML = PERSON[c.sex]; g('hair').innerHTML = `<i class="cb-hs" style="width:30px;height:30px;${hairPic(c.sex, c.style)}"></i>`;
    g('skin').innerHTML = `<i class="cb-dot" style="background:${hexCss(c.skin)}"></i>`; g('eyes').innerHTML = eyePic(c.eye); g('photo').innerHTML = S.faceUrl ? `<img src="${S.faceUrl}" alt="">` : CAM;
  }
  const ro = new ResizeObserver(() => { if (S.tray) place(S.tray); frame(); }); ro.observe(stage);
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { S.drag = { x: e.clientX, yaw: S.yaw, at: performance.now() }; S.turnTo = null; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
  cv.addEventListener('pointermove', (e) => { if (S.drag) S.yaw = S.drag.yaw + (e.clientX - S.drag.x) * 0.012; });
  const end = (e) => { const d = S.drag; S.drag = null; if (d && e.type === 'pointerup' && S.tray && Math.abs(e.clientX - d.x) < 6 && performance.now() - d.at < 350) tray(S.tray); }; /* a tap on the character puts the tray away */ cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  let t0 = performance.now(); const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setAnimationLoop((t) => { const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; if (S.turnTo != null) S.yaw += (S.turnTo - S.yaw) * Math.min(1, dt * 7); else if (!S.drag) S.yaw += S.spin * dt;
    if (goal) { const k = still ? 1 : 1 - Math.exp(-dt * 9); for (const n in goal) eye[n] += (goal[n] - eye[n]) * k; aim(); } pivot.rotation.y = S.yaw; renderer.render(scene, cam); });

  const bodies = {};
  const getBody = (sex) => (bodies[sex] ||= loadBody(THREE, GLTFLoader, bodyUrl(sex), sex).then((b) => {
    const sk = b.mesh.skeleton, i = sk.bones.findIndex((x) => x.name === 'Head');
    for (const [n, a] of [['LeftArm', -1], ['RightArm', 1]]) { const o = sk.bones.find((x) => x.name === n); if (o) { b.root.updateMatrixWorld(true); const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a * 0.95), pw = o.parent.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.premultiply(pw.clone().invert().multiply(q).multiply(pw)); } } // arms down, standing naturally
    b.headY = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()).y + 0.075;
    return b;
  }));
  const pickHair = (b, id) => { setHair(THREE, b, id); applyDials(b.mesh, b.sex, S.cfg.muscle, S.cfg.fat); setAge(b.mesh, S.face ? 0 : myAge()); };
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
    pickHair(b, S.cfg.style);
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
      all.forEach((h, i) => { const bt = document.createElement('button'); bt.className = 'op'; bt.style.setProperty('--i', i); bt.innerHTML = k === 'eye' ? eyePic(h) : `<i style="background:${hexCss(h)}"></i>`;
        if (fr && h === fr[k] && i === 0 && all !== list) { bt.classList.add('ph'); bt.setAttribute('aria-label', 'From your photo'); } else bt.setAttribute('aria-label', k + ' ' + hexCss(h));
        bt.setAttribute('aria-pressed', c[k] === h); bt.onclick = () => { c[k] = h; if (S.body) looks(); swatches(); }; box.append(bt); });
    };
    row('#cb-hair', 'hair', HAIR); row('#cb-skin', 'skin', SKIN); row('#cb-eye', 'eye', EYES);
    const st = $('#cb-style');
    if (st.dataset.sex !== c.sex) { st.dataset.sex = c.sex; st.innerHTML = HAIRSTYLE.map(({ id, label }, i) => `<button class="cb-opt op" data-style="${id}" style="--i:${Math.min(i, 6)}"><i class="cb-hs" style="${hairPic(c.sex, id)}"></i>${label}</button>`).join(''); }
    st.querySelectorAll('[data-style]').forEach((bt) => bt.setAttribute('aria-pressed', bt.dataset.style === c.style));
    rail();
    shots();
    views(); if (S.tray) { place(S.tray); frame(); }
  }
  // the three photo slots: front (needed), then two optional side photos; each shows the picture and whether it was read
  function shots() {
    const fr = S.face, busy = S.busy, box = $('#cb-shots'); if (!box) return;
    const sideOk = (fr && fr.sideOk) || [], sideTh = (fr && fr.sideThumbs) || [];
    const cell = (k, label, img, state, note, off) => `<label for="cb-file" data-f="${k}" class="cb-shot ${img ? 'has' : ''} ${state || ''} ${off ? 'off' : ''}"><span class="pic">${img ? `<img src="${img}" alt="">` : CAM}${state === 'ok' ? '<span class="tag">✓</span>' : state === 'bad' ? '<span class="tag">!</span>' : ''}</span><b>${label}</b><small>${note}</small></label>`;
    const sideCell = (i, label) => {
      const img = S.sideUrls[i] || sideTh[i], ok = sideOk[i];
      return cell('side' + i, label, img, img ? (ok === true ? 'ok' : ok != null ? 'bad' : '') : '', img ? (ok === true ? 'Used for this side' : ok === 'front' ? 'Turn your head more. Tap to retake.' : ok === 'same' ? 'Same side as the other photo. Tap to retake.' : ok === false ? 'Couldn’t read this one. Turn a little toward the camera and retake.' : 'Reading…') : 'Optional. Turn your head ' + (i ? 'right' : 'left'), !fr || busy);
    };
    box.innerHTML = cell('front', 'Front', S.faceUrl, fr ? 'ok' : '', fr ? 'Your face. Tap to retake.' : 'Look straight at the camera', busy) + sideCell(0, 'Right side') + sideCell(1, 'Left side');
    $('#cb-faceHint').textContent = !fr ? 'Start with a clear front photo in good light. Your photos stay on this phone.'
      : 'Side photos are optional. They put your real cheeks, temples and jaw on the sides of the face.';
    $('#cb-faceDel').hidden = !fr;
    const age = myAge(), shows = ageLook(age).lines > 0.02;
    $('#cb-age').textContent = fr ? 'Your photo already shows your age, so nothing is added.' : !age ? 'Add your age on the Body page and the face and hair will match it.' : shows ? `Face lines and grey hair match your age (${age}). Change it on the Body page, or add a face photo to use your real face.` : `Matches your age (${age}). Lines and grey hair start to show from the mid 30s.`;
  }
  async function setFace(rec, alive = () => true) {
    const tex = rec ? await photoTexture(THREE, rec) : null; if (!alive()) { tex && tex.dispose(); return; } // made first, so nothing ever shows a new face with an old picture
    if (S.faceUrl) URL.revokeObjectURL(S.faceUrl);
    if (S.faceTex) S.faceTex.dispose();
    S.face = rec; S.faceTex = tex; S.faceUrl = rec ? URL.createObjectURL(rec.blob) : null;
    if (S.body) S.body.faceRec = undefined;
    Object.values(bodies).forEach((p) => p.then((b) => { b.faceRec = undefined; }));
    if (S.body) { await faceOn(S.body); pickHair(S.body, S.cfg.style); } // the hair grows from the reshaped head
  }
  // Removing the face or closing the builder calls off a reading that is still going (S.job moves on).
  async function photos(side, job, undo) {
    const alive = () => S.job === job, had = S.face;
    try {
      status('Loading the face reader (about 18 MB, first time only)…');
      await tracker(); if (!alive()) return;
      status('Reading your face…'); await new Promise((r) => setTimeout(r, 60)); // let the message show before the phone gets busy
      if (!alive()) return;
      const rec = await readPhotos(THREE, S.front, S.sides, alive); if (!rec || !alive()) return;
      const was = side !== false && (rec.sideOk || [])[side], kept = side !== false && was !== true && had && (had.sideOk || [])[side] === true;
      if (kept) { undo(); S.view = 'face'; frame(); swatches(); status('That side photo couldn’t be used, so your earlier one was kept. ' + (was === 'front' ? 'Turn your head to the side and try again.' : was === 'same' ? 'It showed the same side as the other photo.' : 'Turn your head a little back toward the camera and try again.'), true); return; }
      if (side !== false && S.face) { rec.skin = S.face.skin; rec.hair = S.face.hair; } // a side photo only adds depth: keep the colours
      await setFace(rec, alive); if (!alive()) return;
      if (side === false) { S.cfg.skin = rec.skin; S.cfg.hair = rec.hair; if (S.body) looks(); }
      S.view = 'face'; frame(); swatches();
      const isSide = side !== false, sideWas = isSide ? (rec.sideOk || [])[side] : true, sideBad = sideWas !== true;
      status(!isSide ? 'Front photo added. Add side photos if you like, or tap Save.' : sideWas === 'front' ? 'That photo looks straight at the camera. Turn your head to the side and try again.' : sideWas === 'same' ? 'Both side photos show the same side. Turn the other way for this one.' : sideBad ? 'That side photo couldn’t be matched to your face, so it wasn’t used. Turn your head a little back toward the camera, so both eyebrows just show, and try again.' : 'Side photo added and used. Tap Save to keep it.', sideBad);
    } catch (e) {
      if (!alive()) return;
      status((e && e.message) || 'Could not read that photo.', true);
      if (side === false || !S.face) S.front = null; // a bad retake: go back to the saved front photo
      if (side !== false) undo();
    } finally { if (alive()) free(); }
  }
  const free = () => { S.busy = false; $('.cb-save').disabled = false; shots(); };
  root.addEventListener('change', async (e) => {
    const inp = e.target; if (inp.id !== 'cb-file' || !inp.files || !inp.files[0]) return;
    const f = inp.files[0]; inp.value = ''; if (S.busy || !S.pick) return;
    const side = S.pick === 'front' ? false : +S.pick.slice(4), job = (S.job = (S.job || 0) + 1);
    S.busy = true; $('.cb-save').disabled = true; shots();
    let c; try { c = await fileToCanvas(f); } catch (er) { if (S.job === job) { status('Could not open that picture.', true); free(); } return; }
    if (S.job !== job) return;
    let undo = () => {};
    {
      if (side === false) S.front = c; else if (!S.front && S.face) S.front = await fileToCanvas(S.face.blob);
      const sb = (S.face && S.face.sideBlobs) || []; // reopened later: bring back the other side photo too, so it isn't dropped
      for (let j = 0; j < 2; j++) if (j !== side && !S.sides[j] && sb[j]) { try { S.sides[j] = await fileToCanvas(sb[j]); S.sideUrls[j] = (S.face.sideThumbs || [])[j] || null; } catch (er) {} }
      if (S.job !== job) return;
      if (side !== false) { const oc = S.sides[side], ou = S.sideUrls[side]; // a photo that can't be used gives way to the good one it replaced
        undo = () => { const good = S.face && (S.face.sideOk || [])[side] === true; S.sides[side] = good ? oc : null; S.sideUrls[side] = good ? ou : null; };
        S.sides[side] = c; S.sideUrls[side] = c.toDataURL('image/jpeg', 0.7); } } // reopened later: the saved face picture stands in for the front photo
    photos(side, job, undo);
  });
  musEl.addEventListener('input', () => { S.cfg.muscle = musEl.value / 100; dials(); });
  fatEl.addEventListener('input', () => { S.cfg.fat = +fatEl.value; dials(); });
  function close() {
    S.job = (S.job || 0) + 1;
    renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose(); renderer.forceContextLoss();
    Object.values(bodies).forEach((p) => p.then((b) => b.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); })).catch(() => {}));
    if (S.faceTex) S.faceTex.dispose(); if (S.faceUrl) URL.revokeObjectURL(S.faceUrl);
    document.documentElement.style.overflow = ''; root.remove(); onClose && onClose();
  }
  root.addEventListener('click', async (e) => {
    const sh = e.target.closest('.cb-shot'); if (sh) { S.pick = sh.dataset.f; return; } // the label opens the one file button, which stays put while the photos redraw
    const t = e.target.closest('[data-a],[data-sex],[data-view],[data-tray],[data-style]'); if (!t) return;
    if (t.dataset.sex) { if (t.dataset.sex !== S.cfg.sex) show(t.dataset.sex); return; }
    if (t.dataset.tray) { tray(t.dataset.tray); return; }
    if (t.dataset.style) { const id = (S.cfg.style = t.dataset.style); swatches(); setTimeout(() => { if (S.body && S.cfg.style === id) pickHair(S.body, id); }, 30); return; } // show the tap first: growing the hair takes a moment
    if (t.dataset.view) { S.turnTo = null; S.view = t.dataset.view; frame(); swatches(); return; }
    const a = t.dataset.a;
    if (a === 'close') close();
    else if (a === 'noface') { S.job = (S.job || 0) + 1; S.busy = false; $('.cb-save').disabled = false; S.front = null; S.sides = [null, null]; S.sideUrls = []; await setFace(null); const d = defaults(S.cfg.sex); Object.assign(S.cfg, { skin: d.skin, hair: d.hair }); if (S.body) looks(); S.view = 'body'; frame(); swatches(); status('Face removed.'); }
    else if (a === 'save') {
      if (S.busy) return;
      t.disabled = true;
      try {
        if (target < 0) { target = await pickSlot(); if (target < 0) { t.disabled = false; return; } }
        S.cfg.face = !!S.face;
        if (S.face) await saveFace(S.face, target); else await deleteFace(target);
        if (S.body) try { // the little picture for the character cards
          renderer.setPixelRatio(1); renderer.setSize(300, 400, false); size = [0, 0]; const pc = new THREE.PerspectiveCamera(30, 0.75, 0.05, 20), d = (S.h * 0.56) / Math.tan(Math.PI / 12); pc.position.set(0, S.h * 0.55, d); pc.lookAt(0, S.h * 0.5, 0);
          pivot.rotation.y = 0.3; renderer.render(scene, pc); const c2 = document.createElement('canvas'); c2.width = 150; c2.height = 200; c2.getContext('2d').drawImage(renderer.domElement, 0, 0, 150, 200); S.cfg.thumb = c2.toDataURL('image/webp', 0.8); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); } catch (e) {}
        const c = setCfg(S.cfg, target);
        close(); onSave && onSave(c);
      } catch (er) { t.disabled = false; status('Could not save on this phone: ' + ((er && er.message) || er), true); size = [0, 0]; frame(); }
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
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') S.tray ? tray(S.tray) : close(); });
  window.__cb = { S, show, close, frame, tray }; // debugging / proof pictures
  // start: the saved face (if any), then the body
  (async () => {
    if (saved && saved.face) { const rec = await loadFace(saved.slot || 0); if (rec) { await setFace(rec); } }
    if (S.face === undefined) S.face = null;
    swatches();
    const sex = S.cfg.sex; S.cfg.sex = sex; await show(sex);
    if (fresh && S.body && !S.tray && root.isConnected) setTimeout(() => { if (!S.tray && root.isConnected) tray('sex'); }, 450); // a new character starts with the first choice open
  })();
  return { close };
}
