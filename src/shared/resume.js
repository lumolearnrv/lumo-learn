// Mid-quiz resume. A snapshot of the quiz in progress is kept on this device only (never synced),
// so a reload, a phone lock, or a browser Back/Forward does not throw the child back to question 1.
// Answers are already applied to progress when given, so a snapshot only needs to remember WHERE the child is.
import { dayKey } from './time.js';

const KEY = (cid) => `lumo:resume:${cid}`;
export const RESUME_MAX_AGE_MS = 3 * 60 * 60 * 1000; // a quiz left for 3 hours starts fresh

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export function saveResume(cid, snap, now = Date.now()) {
  const st = store(); if (!st) return;
  try { st.setItem(KEY(cid), JSON.stringify({ ...snap, savedAt: now, day: dayKey(new Date(now)) })); } catch { /* storage full or blocked: resume is a nicety */ }
}
export function clearResume(cid) { const st = store(); if (st) try { st.removeItem(KEY(cid)); } catch { /* ignore */ } }

/** Returns a usable snapshot or null. `index` is the loaded bank (to drop snapshots whose questions no longer exist). */
export function loadResume(cid, { dim, index, now = Date.now() }) {
  const st = store(); if (!st) return null;
  let s; try { s = JSON.parse(st.getItem(KEY(cid))); } catch { return null; }
  if (!s || !s.sess || !Array.isArray(s.sess.items)) { clearResume(cid); return null; }
  const ok = s.dim === dim && s.day === dayKey(new Date(now)) && now - s.savedAt < RESUME_MAX_AGE_MS
    && s.sess.items.length > 0 && s.sess.items.every((id) => index.byId[id])
    && (!s.fix || s.fix.list.every((x) => index.byId[x.id])) && (!s.retry || index.byId[s.retry.id])
    && Number.isInteger(s.pos) && s.pos >= 0 && s.pos < s.sess.items.length;
  if (!ok) { clearResume(cid); return null; }
  return s;
}

/** Was the question the snapshot points at already answered (and counted)? Trusts the answers, not the saved phase. */
export function answeredCurrent({ sess, pos, fix, retry }) {
  const inFixRound = !!retry || !!fix;
  const id = retry ? retry.id : fix ? fix.list[fix.i]?.id : sess.items[pos];
  const list = (inFixRound ? sess.fixAnswers : sess.answers) || [];
  return list.length > 0 && list[list.length - 1].id === id;
}

/**
 * Where the quiz goes after the question the child just answered.
 * Used by "Next" and when restoring a snapshot saved on the feedback screen (answer already counted).
 * `planFix(missedIds)` returns the fix-it list (may be empty). Returns {pos, fix, phase:'ask'|'fixintro'} or {done:true}.
 */
export function stepAfter({ sess, pos, fix, retry }, planFix) {
  if (fix && !retry) return fix.i + 1 < fix.list.length ? { pos, fix: { ...fix, i: fix.i + 1 }, phase: 'ask' } : { done: true };
  if (pos + 1 < sess.items.length) return { pos: pos + 1, fix: null, phase: 'ask' };
  const plan = planFix(sess.fix);
  return plan.length ? { pos, fix: { list: plan, i: 0 }, phase: 'fixintro' } : { done: true };
}
