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
import { getState, setExternalSink, replaceFromCloud, getState as gs } from './store.js';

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
const emit = (extra = {}) => listeners.forEach((f) => f({ user, ...extra }));

async function lib() {
  if (fb) return fb;
  const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp(cfg);
  fb = { app, auth: auth.getAuth(app), a: auth, f: fs, db: fs.getFirestore(app) };
  fb.a.onAuthStateChanged(fb.auth, (u) => { user = u; emit(); if (u) startSync(); else stopSync(); });
  return fb;
}
export async function initCloud() { if (cloudEnabled) await lib(); }
export async function signInWithGoogle() { const l = await lib(); await l.a.signInWithPopup(l.auth, new l.a.GoogleAuthProvider()); }
export async function signInWithEmail(email, pw, create = false) { const l = await lib(); await (create ? l.a.createUserWithEmailAndPassword : l.a.signInWithEmailAndPassword)(l.auth, email, pw); }
export async function signOutCloud() { const l = await lib(); await l.a.signOut(l.auth); }

// ---------- sync ----------
let unsubs = []; let pushTimer = null; let applying = false; let lastPushed = {};
function stopSync() { unsubs.forEach((u) => u()); unsubs = []; setExternalSink(null); }

const split = (s) => {
  const { children, ...house } = s;
  return { house: { ...house, members: undefined }, children };
};

async function startSync() {
  const l = await lib(); const s0 = getState();
  if (!s0.household) return; // nothing to sync until a household exists (or is joined)
  const hid = s0.household.id; const uid = user.uid; const { f, db } = l;
  const hRef = f.doc(db, 'households', hid);
  const snap = await f.getDoc(hRef).catch(() => null);
  if (!snap || !snap.exists()) {
    await f.setDoc(hRef, { members: [uid], ...JSON.parse(JSON.stringify(split(s0).house)), updatedAt: Date.now() });
  }
  // Bind this signed-in uid to the local parent profile that is currently open (set in Parent > Family).
  unsubs.push(f.onSnapshot(hRef, (d) => {
    if (!d.exists() || applying) return; const r = d.data();
    if ((r.updatedAt || 0) > (getState().updatedAt || 0) + 1500) { applying = true; const { members, ...rest } = r; replaceFromCloud({ ...getState(), ...rest, children: getState().children }); applying = false; }
  }));
  const q = f.query(f.collection(db, 'households', hid, 'children'), f.where('guardianUids', 'array-contains', uid));
  unsubs.push(f.onSnapshot(q, (qs) => {
    if (applying) return; applying = true;
    let st = getState(); let changed = false;
    qs.forEach((cd) => {
      const r = cd.data(); const local = st.children.find((c) => c.id === cd.id);
      if (!local) { st = { ...st, children: [...st.children, stripCloud(r, cd.id)] }; changed = true; }
      else if ((r.updatedAt || 0) > (lastPushed[cd.id] || 0) && (r.updatedAt || 0) > (local.updatedAt || 0)) { st = { ...st, children: st.children.map((c) => (c.id === cd.id ? stripCloud(r, cd.id) : c)) }; changed = true; }
    });
    if (changed) replaceFromCloud(st);
    applying = false;
  }));
  setExternalSink((state) => { if (applying) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => push(state), 1500); });
  emit({ synced: true });
}
const stripCloud = (r, id) => { const { guardianUids, ...c } = r; return { ...c, id }; };

async function push(state) {
  if (!user || !fb) return; const { f, db } = fb; const hid = state.household.id;
  try {
    const { house, children } = split(state);
    const h = JSON.parse(JSON.stringify({ ...house, redemptions: (state.redemptions || []).slice(0, 200) }));
    await f.setDoc(f.doc(db, 'households', hid), { ...h, updatedAt: Date.now() }, { merge: true });
    for (const c of children) {
      const stamp = Date.now(); lastPushed[c.id] = stamp;
      const guardianUids = [user.uid, ...state.parents.filter((p) => c.guardianIds.includes(p.id) && p.uid).map((p) => p.uid)];
      await f.setDoc(f.doc(db, 'households', hid, 'children', c.id), JSON.parse(JSON.stringify({ ...c, guardianUids: [...new Set(guardianUids)], updatedAt: stamp })));
    }
    emit({ pushedAt: Date.now() });
  } catch (e) { emit({ error: e.message }); }
}
export const pushNow = () => push(getState());

// ---------- optional AI tutor (Cloudflare Worker -> Gemini). No names, no profile data are ever sent. ----------
export function tutorAvailable() { return !!WORKER_URL && !!getState().settings.aiTutor; }
export async function askTutor({ item, chosenIdx, passage }) {
  if (!tutorAvailable()) throw new Error('The helper is switched off. A parent can turn it on in Settings.');
  if (item.figure || item.choices.some((c) => typeof c !== 'string')) throw new Error('Picture questions can’t be explained by the helper yet.');
  const body = { stem: item.stem, passage: passage ? String(passage).slice(0, 2500) : undefined, choices: item.choices, correct: item.answer, chosen: chosenIdx, rationale: item.rationale, skill: item.skill };
  const res = await fetch(`${WORKER_URL.replace(/\/$/, '')}/explain`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('The helper is resting. Try the explanation above for now.');
  const j = await res.json(); return j.text;
}
