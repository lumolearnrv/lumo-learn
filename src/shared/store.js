// Household state store: local-first (localStorage), with an optional cloud sync layer (see cloud.js).
// Many-to-many: a child lists `guardianIds` (one or more parents); a parent sees every child that
// lists them. State is plain JSON so it can be exported, imported and synced.
import { DEFAULT_REWARDS } from './rewards.js';
import { freshProgress } from './engine.js';
import { uid } from './crypto.js';
import { setDailyCoinCap } from './points.js';

const KEY = 'lumo:v1';
export const STATE_VERSION = 1;

export const emptyState = () => ({
  v: STATE_VERSION, household: null, parents: [], children: [], rewards: DEFAULT_REWARDS.map((r) => ({ ...r })), redemptions: [],
  settings: { sessionSize: 12, dailyCoinCap: 80, aiTutor: false, sound: true, reducedMotion: false },
  flagged: [], removedChildren: [], device: null, updatedAt: 0,
});

function load() {
  try {
    const raw = localStorage.getItem(KEY); if (!raw) return emptyState();
    const s = JSON.parse(raw);
    return { ...emptyState(), ...s, settings: { ...emptyState().settings, ...(s.settings || {}) } };
  } catch { return emptyState(); }
}

let state = load();
const syncCap = () => setDailyCoinCap(state.settings?.dailyCoinCap);
syncCap();
const subs = new Set();
let saveTimer = null;
let externalSink = null; // cloud sync registers here
export const setExternalSink = (fn) => { externalSink = fn; };

export const getState = () => state;
export const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (typeof localStorage === 'undefined') return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); } }, 150);
}
export function setState(next, { silent = false } = {}) {
  state = { ...next, updatedAt: Date.now() }; syncCap();
  persist();
  subs.forEach((f) => f(state));
  if (!silent && externalSink) externalSink(state);
}
export const update = (fn) => setState(fn(state));
export function replaceFromCloud(next) { state = { ...next }; syncCap(); persist(); subs.forEach((f) => f(state)); }
export const flushSave = () => { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } };

// ---------- selectors ----------
export const child = (s, id) => s.children.find((c) => c.id === id);
export const parent = (s, id) => s.parents.find((p) => p.id === id);
export const childrenOf = (s, parentId) => s.children.filter((c) => c.guardianIds.includes(parentId));

// ---------- actions ----------
export function createHousehold({ name, parentName, parentPin }) {
  const p = { id: uid('p'), name: parentName, pin: parentPin, color: '#6d28d9' };
  update((s) => ({ ...s, household: { id: uid('h'), name, createdAt: Date.now() }, parents: [p] }));
  return p.id;
}
export function addParent({ name, pin }) {
  const p = { id: uid('p'), name, pin, color: '#0ea5e9' };
  update((s) => ({ ...s, parents: [...s.parents, p] }));
  return p.id;
}
export function addChild({ name, species, buddyName, guardianIds, pin = null, grade = 4 }) {
  const c = { id: uid('c'), name, grade, pin, guardianIds, progress: freshProgress(species, buddyName) };
  update((s) => ({ ...s, children: [...s.children, c] }));
  return c.id;
}
export const patchChild = (id, patch) => update((s) => ({ ...s, children: s.children.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
export const setProgress = (id, progress) => update((s) => ({ ...s, children: s.children.map((c) => (c.id === id ? { ...c, progress } : c)) }));
export const removeChild = (id) => update((s) => ({ ...s, children: s.children.filter((c) => c.id !== id), redemptions: s.redemptions.filter((r) => r.childId !== id), removedChildren: [...new Set([...(s.removedChildren || []), id])].slice(-50) }));
export const setChildGrade = (id, grade) => patchChild(id, { grade: Number(grade) === 3 ? 3 : 4 });
export const setParentPin = (id, pin) => update((s) => ({ ...s, parents: s.parents.map((p) => (p.id === id ? { ...p, pin } : p)) }));
/** Removes a parent. Refused if a child would be left with no parent. */
export function removeParent(id) {
  const s = state; if (s.parents.length < 2) return false;
  if (s.children.some((c) => c.guardianIds.length === 1 && c.guardianIds[0] === id)) return false;
  update((x) => ({ ...x, parents: x.parents.filter((p) => p.id !== id), children: x.children.map((c) => ({ ...c, guardianIds: c.guardianIds.filter((g) => g !== id) })) }));
  return true;
}
export const setGuardians = (childId, guardianIds) => patchChild(childId, { guardianIds });
export const patchSettings = (patch) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
export const saveRewards = (rewards) => update((s) => ({ ...s, rewards }));
export const addRedemption = (r) => update((s) => ({ ...s, redemptions: [r, ...s.redemptions] }));
export const flagItem = (itemId, note) => update((s) => ({ ...s, flagged: [{ id: itemId, note, ts: Date.now() }, ...(s.flagged || [])].slice(0, 200) }));

/** Parent approves/declines. Declining refunds the held coins (requests from a child device are refunded by that device). */
export function resolveRedemption(id, status, byParentId) {
  update((s) => {
    const r = s.redemptions.find((x) => x.id === id);
    if (!r || r.status !== 'pending') return s;
    const redemptions = s.redemptions.map((x) => (x.id === id ? { ...x, status, resolvedAt: Date.now(), by: byParentId } : x));
    let children = s.children;
    if (status === 'declined' && !r.viaDevice) children = children.map((c) => (c.id === r.childId ? { ...c, progress: { ...c.progress, coins: c.progress.coins + r.cost } } : c));
    return { ...s, redemptions, children };
  });
}

export function exportJson() { return JSON.stringify(state, null, 1); }
export function importJson(text) {
  const s = JSON.parse(text);
  if (!s || typeof s !== 'object' || !Array.isArray(s.children)) throw new Error('That file is not a Lumo backup.');
  setState({ ...emptyState(), ...s });
}
export function wipeAll() { localStorage.removeItem(KEY); state = emptyState(); subs.forEach((f) => f(state)); }
