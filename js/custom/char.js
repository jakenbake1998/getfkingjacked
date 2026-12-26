// "Make your own" character: the saved settings (localStorage), and one ready-to-pose copy of the body for the exercise figures.
// Only the chosen body and the chosen hair download. A saved face comes from IndexedDB and needs no face tracker.
import { loadBody, applyDials, applyShape, shapeFor, FAT, LOOK, makeHair, makeBuzz } from './body.js';
import { fitFace, loadFace, photoTexture, loadModel, deleteModel } from './face.js';

export const KEY = 'gfj.char';
const at = (p) => new URL('../../models/custom/' + p, import.meta.url).href;
export const bodyUrl = (sex) => at(`body_${sex}.glb?v=1`);
export const hairUrl = (id, sex) => (id === 'bald' || id === 'buzz' ? null : at(`hair/${id}_${sex}.glb?v=1`));
export const headUrl = (sex) => at(`head_${sex}.json?v=1`);

export function defaults(sex = 'male') {
  const L = LOOK[sex];
  return { sex, muscle: 0.5, fat: FAT[sex].start, style: L.style, hair: L.hair, skin: L.skin, eye: L.eye, face: false, n: 0 };
}
export function getCfg() {
  try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && FAT[c.sex]) return Object.assign(defaults(c.sex), c); } catch (e) {}
  return null;
}
// v4.7: up to 3 saved characters ("slots"). KEY always holds the one the exercises use; SLOTS holds all three.
export const SLOTS = 'gfj.chars', MAX = 3;
const seq = () => { const v = (+localStorage.getItem('gfj.charSeq') || 0) + 1; localStorage.setItem('gfj.charSeq', v); return v; };
export function getSlots() {
  let a = null; try { a = JSON.parse(localStorage.getItem(SLOTS) || 'null'); } catch (e) {}
  if (!Array.isArray(a)) { // first run: the single v4.6 character becomes slot 1
    a = [null, null, null]; const c = getCfg(); if (c) { c.slot = 0; a[0] = c; localStorage.setItem(KEY, JSON.stringify(c)); }
    localStorage.setItem(SLOTS, JSON.stringify(a));
    if (c && c.n) localStorage.setItem('gfj.charSeq', Math.max(c.n, +localStorage.getItem('gfj.charSeq') || 0));
  }
  while (a.length < MAX) a.push(null);
  return a.slice(0, MAX);
}
export const activeSlot = () => { const c = getCfg(); return c && c.slot != null ? c.slot : (getSlots()[0] ? 0 : -1); };
export const freeSlot = () => getSlots().findIndex((x) => !x);
// save into a slot (default: the character's own slot) and make it the one in use
export function setCfg(c, slot) {
  const a = getSlots(); if (slot == null) slot = c.slot != null ? c.slot : Math.max(0, a.findIndex((x) => !x));
  if (a[slot] && a[slot].kind === 'file' && c.kind !== 'file') deleteModel(slot); // a built character replaces an uploaded one
  c.slot = slot; c.n = seq(); a[slot] = c;
  localStorage.setItem(SLOTS, JSON.stringify(a)); localStorage.setItem(KEY, JSON.stringify(c)); return c;
}
export function useSlot(i) { const c = getSlots()[i]; if (c) localStorage.setItem(KEY, JSON.stringify(c)); return c; }
// remove a slot; if it was in use, switch to another saved one (or none)
export function deleteSlot(i) {
  const a = getSlots(), wasActive = activeSlot() === i; a[i] = null; localStorage.setItem(SLOTS, JSON.stringify(a));
  if (wasActive) { const j = a.findIndex((x) => x); if (j >= 0) localStorage.setItem(KEY, JSON.stringify(a[j])); else localStorage.removeItem(KEY); }
  return a;
}
// short tag that changes whenever the saved character changes (for picture caches)
export const tag = (c) => (c ? [c.sex, Math.round(c.muscle * 100), c.fat, c.style, c.hair, c.skin, c.eye, c.face ? 'f' : '', c.n].join('.') : 'none');

const heads = {};
export const getHead = (sex) => (heads[sex] ||= fetch(headUrl(sex)).then((r) => r.json()));
const loadG = (GLTFLoader, url) => new Promise((res, rej) => new GLTFLoader().load(url, res, undefined, rej));

// One copy of the saved character, dressed, shaped, with hair and face: { scene, mesh, hair, height }.
export async function loadChar(T, GLTFLoader, cfg) {
  cfg = cfg || getCfg() || defaults();
  if (cfg.kind === 'file') { // v4.8: an uploaded 3D figure
    const blob = await loadModel(cfg.slot || 0); if (!blob) throw new Error('uploaded figure missing');
    const M = await import('./model.js'); return Object.assign(await M.readModel(T, GLTFLoader, blob), { cfg });
  }
  const hu = hairUrl(cfg.style, cfg.sex);
  const [body, hg, rec] = await Promise.all([loadBody(T, GLTFLoader, bodyUrl(cfg.sex), cfg.sex), hu ? loadG(GLTFLoader, hu) : null, cfg.face ? loadFace(cfg.slot || 0) : null]);
  for (const k of ['skin', 'hair', 'eye']) { body.look[k] = cfg[k]; body.setColor(k, cfg[k]); }
  body.setColor('style', cfg.style);
  const mesh = body.mesh, root = body.root;
  if (rec) { try { fitFace(T, mesh, await getHead(cfg.sex), rec, await photoTexture(T, rec)); } catch (e) { console.warn('face', e); } }
  let hair = null;
  if (cfg.style === 'buzz') { hair = makeBuzz(T, mesh, cfg.hair); mesh.parent.add(hair); }
  if (hg) { hair = makeHair(T, mesh, hg, cfg.hair, cfg.style); mesh.parent.add(hair); }
  const shape = shapeFor(cfg.sex, cfg.muscle, cfg.fat);
  applyShape(mesh, shape); if (hair) applyShape(hair, shape);
  root.updateMatrixWorld(true);
  const height = new T.Box3().setFromObject(mesh).max.y;
  return { scene: root, mesh, hair, height, cfg };
}
export { applyDials };
