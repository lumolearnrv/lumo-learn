// Optional cloud layer. The app is fully functional without it (local-first).
// When VITE_FIREBASE_* variables are present, parents can sign in to sync one family across devices.
//
// Data layout (see firestore.rules):
//   households/{hid}                 { members:[uid], parents:[...], rewards, redemptions, settings, updatedAt }
//   households/{hid}/children/{cid}  { guardianUids:[uid], ...child, updatedAt }
//   invites/{code}                   { hid, createdBy, expiresAt }
// Conflict policy: last-writer-wins per document (children are separate documents, so two parents
// working with different children never collide).
//
// STATUS: written against the Firebase v10 modular SDK but NOT yet exercised against a live project
// (that needs your Firebase project; see docs/setup-checklist). Treat first sync as a test.
import { getState, setExternalSink, replaceFromCloud, emptyState } from './store.js';

const env = import.meta.env || {};
const cfg = {
  apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID,
};
export const cloudEnabled = !!(cfg.apiKey && cfg.projectId);
export const WORKER_URL = env.VITE_WORKER_URL || '';

let fb = null; let user = null; const listeners = new Set();
export const cloudUser = () => user;
export const onCloud = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
let status = {};
export const cloudStatus = () => status;
const emit = (extra = {}) => { status = { ...status, ...extra }; if (extra.synced || extra.adopted) status.error = undefined; if (!user) status = {}; listeners.forEach((f) => f({ user, ...extra })); };

async function lib() {
  if (fb) return fb;
  const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp(cfg, globalThis.__LUMO_TEST__?.appName); // test hook: lets two "devices" run in one process
  fb = { app, auth: auth.getAuth(app), a: auth, f: fs, db: fs.getFirestore(app) };
  if (globalThis.__LUMO_TEST__?.emulators) { auth.connectAuthEmulator(fb.auth, 'http://127.0.0.1:9099', { disableWarnings: true }); fs.connectFirestoreEmulator(fb.db, '127.0.0.1', 8080); }
  fb.a.onAuthStateChanged(fb.auth, (u) => { user = u; emit(); if (u) startSync(); else stopSync(); });
  fb.a.setPersistence?.(fb.auth, fb.a.browserLocalPersistence).catch(() => {});
  return fb;
}
export async function initCloud() { if (cloudEnabled) await lib(); }
export const authMessage = (e) => ({ 'auth/invalid-credential': 'That email and password do not match.', 'auth/wrong-password': 'That email and password do not match.', 'auth/user-not-found': 'No account with that email. Use “Create account” first.', 'auth/email-already-in-use': 'That email already has an account. Use “Sign in”.', 'auth/weak-password': 'Please use a password of at least 6 characters.', 'auth/invalid-email': 'That email address does not look right.', 'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/unauthorized-domain': 'This website address is not allowed for sign-in yet.', 'auth/network-request-failed': 'No connection. Check your internet and try again.', 'auth/too-many-requests': 'Too many tries. Wait a minute and try again.', 'auth/operation-not-allowed': 'This sign-in method is not switched on yet.' }[e?.code] ?? (e?.message || 'Something went wrong.'));
export async function signInWithGoogle() { const l = await lib(); await l.a.signInWithPopup(l.auth, new l.a.GoogleAuthProvider()); }
export async function signInWithEmail(email, pw, create = false) { const l = await lib(); await (create ? l.a.createUserWithEmailAndPassword : l.a.signInWithEmailAndPassword)(l.auth, email, pw); }
export async function signOutCloud() { const l = await lib(); await l.a.signOut(l.auth); }

// ---------- sync ----------
// One family = one household document + one document per child. Every signed-in parent in `members`
// can read and write all of it. Conflict policy: last writer wins per document.
/** Reward requests are merged by id, never replaced wholesale: a request filed on one device must not be lost because another device had newer unrelated changes. A decision (approved/declined) wins over pending. */
export function mergeRedemptions(a = [], b = []) {
  const m = new Map();
  for (const r of [...b, ...a]) { const o = m.get(r.id); if (!o || (o.status === 'pending' && r.status !== 'pending')) m.set(r.id, { ...o, ...r }); }
  return [...m.values()].sort((x, y) => (y.ts || 0) - (x.ts || 0)).slice(0, 200);
}
const sameRed = (a = [], b = []) => a.length === b.length && a.every((r, i) => r.id === b[i].id && r.status === b[i].status);
let unsubs = []; let pushTimer = null; let applying = false;
const stamps = {};      // doc key -> updatedAt we last wrote (to ignore our own echo)
const hashes = {};      // doc key -> JSON we last wrote (to skip unchanged docs)
let cloudHid = null;    // the household id we are currently syncing
function stopSync() { unsubs.forEach((u) => u()); unsubs = []; setExternalSink(null); clearTimeout(pushTimer); cloudHid = null; }

const NOT_SYNCED = ['children', 'members', 'removedChildren', 'device'];
const houseOf = (s) => { const o = {}; for (const k of Object.keys(s)) if (!NOT_SYNCED.includes(k)) o[k] = s[k]; o.redemptions = (s.redemptions || []).slice(0, 200); return JSON.parse(JSON.stringify(o)); };
const friendly = (e) => (e?.code === 'permission-denied' ? 'This account is not allowed to open that family.' : e?.code === 'unavailable' ? 'You look offline. Changes will sync when you are back online.' : e?.message || String(e));

async function cloudHouseholds(l, uid) {
  const { f, db } = l;
  const qs = await f.getDocs(f.query(f.collection(db, 'households'), f.where('members', 'array-contains', uid)));
  return qs.docs.map((d) => ({ id: d.id, data: d.data() }));
}

/** Replace this device's family with the one stored in the cloud. */
async function adopt(hid) {
  const l = await lib(); const { f, db } = l;
  const hs = await f.getDoc(f.doc(db, 'households', hid));
  if (!hs.exists()) throw new Error('That family was not found.');
  const cs = await f.getDocs(f.collection(db, 'households', hid, 'children'));
  const { members, ...rest } = hs.data();
  const children = cs.docs.map((d) => ({ ...d.data(), id: d.id }));
  applying = true;
  try { replaceFromCloud({ ...emptyState(), ...rest, children, removedChildren: [] }); } finally { applying = false; }
  children.forEach((c) => { stamps['c:' + c.id] = c.updatedAt; });
  stamps.house = rest.updatedAt;
  await listen(hid);
}

async function startSync() {
  if (joiningChild) return;
  try {
    const l = await lib(); const uid = user.uid; const local = getState();
    if (local.device?.role === 'child') { await listenChild(); emit({ synced: true }); return; }
    const mine = await cloudHouseholds(l, uid);
    if (!local.household || local.demo) {
      if (mine.length) { await adopt(mine[0].id); emit({ synced: true, adopted: true }); } else emit({ synced: false, nofamily: true });
      return;
    }
    const same = mine.find((m) => m.id === local.household.id);
    if (!same && mine.length) { emit({ conflict: { id: mine[0].id, name: mine[0].data.household?.name || 'your family' } }); return; }
    if (!same) { await pushAll(local, true); }
    await listen(local.household.id);
    emit({ synced: true });
  } catch (e) { emit({ error: friendly(e) }); }
}

/** Conflict choices (this device has its own family, and the account already has another). */
export async function useCloudFamily(hid) { await adopt(hid); emit({ synced: true, adopted: true, conflict: null }); }
export async function uploadThisFamily() { const l = await lib(); const s = getState(); await pushAll(s, true); await listen(s.household.id); emit({ synced: true, conflict: null }); }

async function listen(hid) {
  stopSyncListeners(); cloudHid = hid;
  const l = await lib(); const { f, db } = l;
  unsubs.push(f.onSnapshot(f.doc(db, 'households', hid), (d) => {
    if (!d.exists() || d.metadata.hasPendingWrites) return; const r = d.data();
    { // merge reward requests first, whatever the timestamps say
      const cur0 = getState(); const merged = mergeRedemptions(cur0.redemptions, r.redemptions).filter((x) => cur0.children.some((k) => k.id === x.childId));
      if (!sameRed(merged, cur0.redemptions)) {
        applying = true; try { replaceFromCloud({ ...cur0, redemptions: merged }); } finally { applying = false; }
        clearTimeout(pushTimer); pushTimer = setTimeout(() => push(getState(), true), 1200); // share the merged list back
      }
    }
    if (r.updatedAt === stamps.house || (r.updatedAt || 0) <= (getState().updatedAt || 0)) return;
    const { members, ...rest } = r; const cur = getState();
    applying = true; try { replaceFromCloud({ ...cur, ...rest, redemptions: mergeRedemptions(cur.redemptions, rest.redemptions).filter((x) => cur.children.some((k) => k.id === x.childId)), children: cur.children, removedChildren: cur.removedChildren || [] }); } finally { applying = false; }
  }, (e) => emit({ error: friendly(e) })));
  unsubs.push(f.onSnapshot(f.collection(db, 'households', hid, 'children'), (qs) => {
    let st = getState(); let changed = false;
    qs.docChanges().forEach((ch) => {
      if (ch.doc.metadata.hasPendingWrites) return;
      const id = ch.doc.id; const r = ch.doc.data(); const local = st.children.find((c) => c.id === id);
      if (ch.type === 'removed') { if (local) { st = { ...st, children: st.children.filter((c) => c.id !== id) }; changed = true; } return; }
      if ((st.removedChildren || []).includes(id) || r.updatedAt === stamps['c:' + id]) return;
      if (!local) { st = { ...st, children: [...st.children, { ...r, id }] }; changed = true; }
      else if ((r.updatedAt || 0) > (local.updatedAt || 0)) { st = { ...st, children: st.children.map((c) => (c.id === id ? { ...r, id } : c)) }; changed = true; }
    });
    if (changed) { applying = true; try { replaceFromCloud(st); } finally { applying = false; } }
  }, (e) => emit({ error: friendly(e) })));
  // Reward requests filed from a child's own device show up as pending approvals here.
  unsubs.push(f.onSnapshot(f.collection(db, 'households', hid, 'requests'), (qs) => {
    let st = getState(); let changed = false;
    qs.docs.forEach((d) => {
      if (d.metadata.hasPendingWrites || (st.redemptions || []).some((x) => x.id === d.id)) return;
      const { uid: _u, cid, ...rest } = d.data(); hashes['r:' + d.id] = rest.status;
      st = { ...st, redemptions: [{ ...rest, id: d.id, childId: cid, viaDevice: true }, ...(st.redemptions || [])] }; changed = true;
    });
    if (changed) { applying = true; try { replaceFromCloud(st); } finally { applying = false; } }
  }, (e) => emit({ error: friendly(e) })));
  setExternalSink(() => { if (applying) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => push(getState()), 1200); });
}
function stopSyncListeners() { unsubs.forEach((u) => u()); unsubs = []; }

async function pushAll(state, first = false) {
  const l = await lib(); const { f, db } = l; const hid = state.household.id;
  if (first) { await f.setDoc(f.doc(db, 'households', hid), { members: [user.uid], ...houseOf(state), updatedAt: Date.now() }); }
  await push(state, true);
}

async function push(state, force = false) {
  if (!user || !fb || !state.household) return; const { f, db } = fb; const hid = state.household.id;
  try {
    const h = houseOf(state); const hj = JSON.stringify(h);
    if (force || hashes.house !== hj) {
      const stamp = Date.now(); stamps.house = stamp;
      await f.setDoc(f.doc(db, 'households', hid), { ...h, updatedAt: stamp }, { merge: true }); hashes.house = hj;
    }
    // what a child device may read: reward list and settings (no names, no PINs)
    const info = JSON.stringify({ name: state.household.name, rewards: state.rewards, settings: state.settings });
    if (force || hashes.info !== info) { await f.setDoc(f.doc(db, 'households', hid, 'shared', 'info'), { ...JSON.parse(info), updatedAt: Date.now() }); hashes.info = info; }
    for (const r of state.redemptions || []) {
      if (!r.viaDevice || r.status === 'pending' || hashes['r:' + r.id] === r.status) continue;
      hashes['r:' + r.id] = r.status;
      await f.updateDoc(f.doc(db, 'households', hid, 'requests', r.id), { status: r.status, resolvedAt: r.resolvedAt || Date.now(), by: r.by || null }).catch(() => {});
    }
    for (const c of state.children) {
      const cj = JSON.stringify(c);
      if (!force && hashes['c:' + c.id] === cj) continue;
      const stamp = Date.now(); stamps['c:' + c.id] = stamp;
      await f.setDoc(f.doc(db, 'households', hid, 'children', c.id), { ...JSON.parse(cj), updatedAt: stamp }); hashes['c:' + c.id] = cj;
    }
    for (const id of state.removedChildren || []) { await f.deleteDoc(f.doc(db, 'households', hid, 'children', id)).catch(() => {}); delete hashes['c:' + id]; }
    emit({ pushedAt: Date.now() });
  } catch (e) { emit({ error: friendly(e) }); }
}
export const pushNow = () => push(getState(), true);

// ---------- invites: let a second parent join this family ----------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
const cleanCode = (raw) => String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
export const CHILD_CODE_HOURS = 2;
export async function createInvite() {
  const l = await lib(); const { f, db } = l; const s = getState();
  if (!user || !s.household) throw new Error('Sign in first.');
  await pushNow();
  const code = newCode();
  await f.setDoc(f.doc(db, 'invites', code), { hid: s.household.id, createdBy: user.uid, expiresAt: Date.now() + 48 * 3600 * 1000 });
  return code;
}
export async function joinWithCode(raw) {
  const l = await lib(); const { f, db } = l; if (!user) throw new Error('Sign in first.');
  const code = cleanCode(raw);
  if (code.length !== 8) throw new Error('A family code has 8 letters and numbers.');
  const inv = await f.getDoc(f.doc(db, 'invites', code)).catch(() => null);
  if (!inv || !inv.exists()) throw new Error('That code was not found. Ask for a new one.');
  const { hid, expiresAt } = inv.data();
  if (expiresAt < Date.now()) throw new Error('That code has expired. Ask for a new one.');
  await f.updateDoc(f.doc(db, 'households', hid), { members: f.arrayUnion(user.uid), joinCode: code }).catch((e) => { throw new Error(e.code === 'permission-denied' ? 'That code could not be used. Ask for a new one.' : friendly(e)); });
  await adopt(hid); emit({ synced: true, adopted: true });
}

// ---------- child devices: a child gets their own device with no parent access ----------
// A parent makes a single-use code (valid 2 hours) for ONE child. The child's device signs in anonymously, links itself,
// and from then on syncs only that child's progress, reads the reward list, and files reward requests.
let joiningChild = false; let unlinkedMsg = '';
export const lastUnlinkMessage = () => unlinkedMsg;
export const isChildDevice = () => getState().device?.role === 'child';

export async function createChildInvite(cid) {
  const l = await lib(); const { f, db } = l; const s = getState();
  if (!user || user.isAnonymous || !s.household) throw new Error('Sign in as a parent first (Settings > Sync across devices).');
  await pushNow();
  const code = newCode(); const expiresAt = Date.now() + CHILD_CODE_HOURS * 3600 * 1000;
  await f.setDoc(f.doc(db, 'invites', code), { hid: s.household.id, createdBy: user.uid, role: 'child', cid, expiresAt });
  return { code, expiresAt };
}

export async function listDevices() {
  const l = await lib(); const { f, db } = l; const s = getState();
  if (!user || !s.household) return [];
  const qs = await f.getDocs(f.collection(db, 'households', s.household.id, 'kids'));
  return qs.docs.map((d) => ({ uid: d.id, ...d.data() }));
}
export async function removeDevice(uid) {
  const l = await lib(); const { f, db } = l; await f.deleteDoc(f.doc(db, 'households', getState().household.id, 'kids', uid));
}

export async function joinAsChild(raw) {
  const l = await lib(); const { f, db, a, auth } = l;
  const code = cleanCode(raw);
  if (code.length !== 8) throw new Error('A code has 8 letters and numbers.');
  joiningChild = true;
  try {
    if (auth.currentUser && !auth.currentUser.isAnonymous) await a.signOut(auth);
    if (!auth.currentUser) await a.signInAnonymously(auth);
    const u = auth.currentUser; const ref = f.doc(db, 'invites', code);
    const inv = await f.getDoc(ref).catch(() => null);
    if (!inv || !inv.exists()) throw new Error('That code was not found. Ask a parent for a new one.');
    const d = inv.data();
    if (d.role !== 'child') throw new Error('That is a parent code. Parents sign in instead.');
    if (d.expiresAt < Date.now()) throw new Error('That code has expired. Ask a parent for a new one.');
    const b = f.writeBatch(db);
    b.set(f.doc(db, 'households', d.hid, 'kids', u.uid), { cid: d.cid, code, createdAt: Date.now() }); b.delete(ref);
    await b.commit().catch((e) => { throw new Error(e.code === 'permission-denied' ? 'That code could not be used (maybe it was already used). Ask a parent for a new one.' : friendly(e)); });
    await adoptChild(d.hid, d.cid);
    user = u; unlinkedMsg = ''; emit({ synced: true, adopted: true });
  } catch (e) { if (!isChildDevice()) await a.signOut(auth).catch(() => {}); throw e; } finally { joiningChild = false; }
}

async function adoptChild(hid, cid) {
  const l = await lib(); const { f, db } = l;
  const cs = await f.getDoc(f.doc(db, 'households', hid, 'children', cid));
  if (!cs.exists()) throw new Error('That child profile was not found. Ask a parent for a new code.');
  const sh = await f.getDoc(f.doc(db, 'households', hid, 'shared', 'info')).catch(() => null);
  const info = sh?.exists() ? sh.data() : {}; const base = emptyState();
  applying = true;
  try { replaceFromCloud({ ...base, household: { id: hid, name: info.name || 'Family' }, children: [{ ...cs.data(), id: cid }], rewards: info.rewards || base.rewards, settings: { ...base.settings, ...(info.settings || {}) }, device: { role: 'child', hid, cid } }); } finally { applying = false; }
  stamps['c:' + cid] = cs.data().updatedAt;
  await listenChild();
}

/** Forget the family on this device (child device unlinked by a parent, or the child chose to unlink). */
function unlinkLocal(msg) {
  stopSyncListeners(); setExternalSink(null); clearTimeout(pushTimer); cloudHid = null; unlinkedMsg = msg || '';
  applying = true; try { replaceFromCloud(emptyState()); } finally { applying = false; }
  fb?.a.signOut(fb.auth).catch(() => {});
}
export async function unlinkThisDevice() {
  const s = getState(); const d = s.device;
  if (d && fb && user) await fb.f.deleteDoc(fb.f.doc(fb.db, 'households', d.hid, 'kids', user.uid)).catch(() => {});
  unlinkLocal('');
}

async function listenChild() {
  stopSyncListeners(); const l = await lib(); const { f, db } = l; const { hid, cid } = getState().device; cloudHid = hid;
  const dead = (e) => { if (e?.code === 'permission-denied') unlinkLocal('A parent unlinked this device. Ask for a new code to connect again.'); else emit({ error: friendly(e) }); };
  unsubs.push(f.onSnapshot(f.doc(db, 'households', hid, 'children', cid), (d) => {
    if (!d.exists() || d.metadata.hasPendingWrites) return; const r = d.data(); const cur = getState(); const local = cur.children.find((c) => c.id === cid);
    if (r.updatedAt === stamps['c:' + cid] || (local && (r.updatedAt || 0) <= (local.updatedAt || 0))) return;
    applying = true; try { replaceFromCloud({ ...cur, children: [{ ...r, id: cid }] }); } finally { applying = false; }
  }, dead));
  unsubs.push(f.onSnapshot(f.doc(db, 'households', hid, 'shared', 'info'), (d) => {
    if (!d.exists()) return; const r = d.data(); const cur = getState();
    applying = true; try { replaceFromCloud({ ...cur, household: { ...cur.household, name: r.name || cur.household.name }, rewards: r.rewards || cur.rewards, settings: { ...cur.settings, ...(r.settings || {}) } }); } finally { applying = false; }
  }, dead));
  unsubs.push(f.onSnapshot(f.query(f.collection(db, 'households', hid, 'requests'), f.where('uid', '==', user.uid)), (qs) => {
    let st = getState(); let changed = false; let refunded = false;
    qs.docs.forEach((d) => {
      const r = d.data(); const loc = (st.redemptions || []).find((x) => x.id === d.id);
      if (!loc) { const { uid: _u, cid: rc, ...rest } = r; hashes['r:' + d.id] = '1'; st = { ...st, redemptions: [{ ...rest, id: d.id, childId: rc }, ...(st.redemptions || [])] }; changed = true; return; }
      if (r.status === 'pending' || r.status === loc.status) return;
      let kids = st.children; let did = loc.refunded;
      if (r.status === 'declined' && !loc.refunded) { kids = kids.map((c) => (c.id === cid ? { ...c, progress: { ...c.progress, coins: c.progress.coins + loc.cost } } : c)); did = true; refunded = true; }
      st = { ...st, children: kids, redemptions: st.redemptions.map((x) => (x.id === d.id ? { ...x, status: r.status, resolvedAt: r.resolvedAt, by: r.by, refunded: did } : x)) }; changed = true;
    });
    if (changed) { applying = true; try { replaceFromCloud(st); } finally { applying = false; } if (refunded) pushChild(getState()); }
  }, dead));
  setExternalSink(() => { if (applying) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => pushChild(getState()), 1200); });
}

async function pushChild(state) {
  if (!user || !fb || !state.device) return; const { f, db } = fb; const { hid, cid } = state.device;
  const c = state.children.find((x) => x.id === cid); if (!c) return;
  try {
    const pj = JSON.stringify(c.progress);
    if (hashes['c:' + cid] !== pj) { const stamp = Date.now(); stamps['c:' + cid] = stamp; await f.updateDoc(f.doc(db, 'households', hid, 'children', cid), { progress: JSON.parse(pj), updatedAt: stamp }); hashes['c:' + cid] = pj; }
    for (const r of state.redemptions || []) {
      if (r.childId !== cid || r.status !== 'pending' || hashes['r:' + r.id]) continue;
      await f.setDoc(f.doc(db, 'households', hid, 'requests', r.id), { ...JSON.parse(JSON.stringify(r)), uid: user.uid, cid, status: 'pending' }); hashes['r:' + r.id] = '1';
    }
    emit({ pushedAt: Date.now() });
  } catch (e) { if (e?.code === 'permission-denied') unlinkLocal('A parent unlinked this device. Ask for a new code to connect again.'); else emit({ error: friendly(e) }); }
}

// ---------- optional AI tutor (Cloudflare Worker -> Gemini). No names, no profile data are ever sent. ----------
export function tutorAvailable() { return !!WORKER_URL && !!getState().settings.aiTutor; }
export async function askTutor({ item, chosenIdx, passage }) {
  if (!tutorAvailable()) throw new Error('The helper is switched off. A parent can turn it on in Settings.');
  if (item.figure || item.choices.some((c) => typeof c !== 'string')) throw new Error('Picture questions can’t be explained by the helper yet.');
  const body = { stem: item.stem, passage: passage ? String(passage).slice(0, 2500) : undefined, choices: item.choices, correct: item.answer, chosen: chosenIdx, rationale: item.rationale, skill: item.skill };
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
  let res;
  try { res = await fetch(`${WORKER_URL.replace(/\/$/, '')}/explain`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal }); }
  catch { throw new Error('The helper is taking too long. Try the explanation above for now.'); }
  finally { clearTimeout(t); }
  if (!res.ok) throw new Error('The helper is resting. Try the explanation above for now.');
  const j = await res.json(); return j.text;
}
