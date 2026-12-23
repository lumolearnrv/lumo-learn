// Adaptive engine. Pure functions over (bank, child progress) so it is fully unit-testable.
//
// Model: every skill has an ability estimate `r` on the same 1-10 scale as item difficulty.
// P(correct) = 1 / (1 + exp(-K * (r - diff))). After each answer we do an Elo-style update; the
// step size shrinks as evidence accumulates. Item selection aims at ~75% expected success with a
// few "stretch" items, which keeps sessions encouraging but still growth-oriented.
import { DIM_IDS, SKILLS, skillsOf } from './taxonomy.js';
import { dayKey, addDays, nowMs } from './time.js';

export const START_R = 4.0;      // on-level for the child's own grade (each grade has its own bank, difficulty is relative to grade)
const SLOPE = 0.75;
const TARGET_P = 0.75;
export const REVIEW_BOXES = [1, 3, 7, 14]; // days

export const pCorrect = (r, diff) => 1 / (1 + Math.exp(-SLOPE * (r - diff)));
export const targetDiff = (r, p = TARGET_P) => r - Math.log(p / (1 - p)) / SLOPE; // ~ r - 1.46

export function freshSkill() { return { r: START_R, n: 0, c: 0, last: null, streak: 0 }; }

export function updateSkill(sk, diff, correct) {
  const s = { ...(sk || freshSkill()) };
  const p = pCorrect(s.r, diff);
  const K = Math.max(0.18, 0.7 / Math.sqrt(1 + s.n * 0.35));
  s.r = Math.min(10, Math.max(1, s.r + K * ((correct ? 1 : 0) - p)));
  s.n += 1; if (correct) s.c += 1;
  s.streak = correct ? (s.streak || 0) + 1 : 0;
  s.last = dayKey();
  return s;
}

/** Ability of one dimension: attempts-weighted mean of its skills (untried skills pull toward the prior). */
export function dimensionScore(progress, dim) {
  const ids = skillsOf(dim);
  let w = 0, t = 0, n = 0;
  for (const id of ids) {
    const sk = progress.skills?.[id];
    const wt = sk ? Math.min(sk.n, 12) + 1 : 1; // prior weight 1
    t += (sk ? sk.r : START_R) * wt; w += wt; n += sk ? sk.n : 0;
  }
  return { score: t / w, attempts: n };
}
export const dimensionScores = (progress) => Object.fromEntries(DIM_IDS.map((d) => [d, dimensionScore(progress, d)]));
export const strongestDim = (progress) => DIM_IDS.reduce((a, b) => (dimensionScore(progress, b).score > dimensionScore(progress, a).score ? b : a));
export const weakestSkills = (progress, k = 3, minN = 1) => Object.entries(progress.skills || {}).filter(([, s]) => s.n >= minN).sort((a, b) => a[1].r - b[1].r).slice(0, k).map(([id]) => id);

/** Overall "level" indicator for parents: dimension score mapped to a grade-equivalent label. */
export function gradeLabel(r, grade = 4) {
  const g = Number(grade) || 4;
  if (r < 2.5) return `Below grade ${g}`;
  if (r < 4) return `Approaching grade ${g}`;
  if (r < 6) return `Grade ${g} level`;
  if (r < 7.5) return `Grade ${g + 1} level`;
  return 'Advanced (ALP stretch)';
}

// ------------ bank indexing ------------
export function indexBank(dimData) {
  // dimData: { [dim]: {passages, items} }
  const bySkill = {}, byId = {}, passages = {}, byPassage = {};
  for (const dim of Object.keys(dimData)) {
    const d = dimData[dim]; if (!d) continue;
    Object.assign(passages, d.passages || {});
    for (const it of d.items) {
      it.dim = dim; byId[it.id] = it;
      (bySkill[it.skill] ||= []).push(it);
      if (it.passage) (byPassage[it.passage] ||= []).push(it);
    }
  }
  return { bySkill, byId, passages, byPassage };
}

const rnd = (R) => (R ? R() : Math.random());
function weightedPick(arr, wFn, R) {
  let tot = 0; const w = arr.map((x) => { const v = Math.max(0.0001, wFn(x)); tot += v; return v; });
  let t = rnd(R) * tot;
  for (let i = 0; i < arr.length; i++) { t -= w[i]; if (t <= 0) return arr[i]; }
  return arr[arr.length - 1];
}

/** Pick one unseen (or least-recently-seen) item for a skill near the target difficulty. */
export function pickItem(index, progress, skill, { stretch = false, exclude = new Set(), R, aim } = {}) {
  const pool = index.bySkill[skill] || [];
  if (!pool.length) return null;
  const sk = progress.skills?.[skill] || freshSkill();
  const tgt = aim ?? (stretch ? sk.r + 1.2 : targetDiff(sk.r));
  const seen = new Set(progress.seen || []);
  let cand = pool.filter((it) => !exclude.has(it.id) && !seen.has(it.id));
  if (cand.length < 3) { // bank exhausted for this skill: allow recycling of the oldest seen
    const oldestFirst = (progress.seen || []).slice(0, Math.floor((progress.seen || []).length / 2));
    const recyc = new Set(oldestFirst);
    cand = pool.filter((it) => !exclude.has(it.id) && (!seen.has(it.id) || recyc.has(it.id)));
  }
  if (!cand.length) return null;
  return weightedPick(cand, (it) => Math.exp(-Math.pow(it.diff - tgt, 2) / 2.2), R);
}

/** Spaced-review items that are due now (previously missed). */
export function dueReviews(index, progress, today = dayKey()) {
  const wb = progress.wrong || {};
  return Object.entries(wb).filter(([id, w]) => w.due <= today && index.byId[id]).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([id]) => index.byId[id]);
}

export function scheduleWrong(wrong = {}, id, correct, today = dayKey()) {
  const w = { ...wrong };
  if (!correct) { w[id] = { box: 0, due: addDays(today, REVIEW_BOXES[0]) }; return w; }
  if (w[id]) {
    const box = w[id].box + 1;
    if (box >= REVIEW_BOXES.length) delete w[id]; else w[id] = { box, due: addDays(today, REVIEW_BOXES[box]) };
  }
  return w;
}

/**
 * Build a session: due reviews + weakest-skill focus + balanced coverage of the four dimensions.
 * Reading passage items are grouped (up to 3 questions share one passage).
 */
export function buildSession(index, progress, { size = 12, dims = DIM_IDS, R } = {}) {
  const chosen = []; const ids = new Set();
  const add = (it) => { if (it && !ids.has(it.id)) { ids.add(it.id); chosen.push(it); return true; } return false; };
  const dimSet = new Set(dims);

  // 1) due reviews (max 3, only in dimensions in scope)
  for (const it of dueReviews(index, progress)) { if (chosen.length >= Math.min(3, Math.floor(size / 4))) break; if (dimSet.has(it.dim)) add(it); }

  // 2) at least one question from the weakest skill(s)
  const weak = weakestSkills(progress, 3).filter((s) => dimSet.has(SKILLS[s].dim));
  if (weak.length) add(pickItem(index, progress, weak[Math.floor(rnd(R) * weak.length)], { exclude: ids, R }));

  // 3) fill by always serving the least-covered dimension, then the least-practised skill in it
  const count = Object.fromEntries(dims.map((d) => [d, chosen.filter((c) => c.dim === d).length]));
  let guard = 0;
  while (chosen.length < size && guard++ < size * 12) {
    const min = Math.min(...dims.map((d) => count[d]));
    const lows = dims.filter((d) => count[d] === min);
    const dim = lows[Math.floor(rnd(R) * lows.length)];
    const skills = skillsOf(dim).filter((s) => index.bySkill[s]?.length);
    if (!skills.length) { count[dim] += 99; continue; }
    const skill = weightedPick(skills, (s) => 1 / (1 + (progress.skills?.[s]?.n || 0) * 0.15), R);
    const stretch = rnd(R) < 0.2;
    const it = pickItem(index, progress, skill, { stretch, exclude: ids, R });
    if (!it) { count[dim] += 99; continue; }
    if (add(it)) {
      count[dim]++;
      if (it.passage) {
        const sibs = (index.byPassage[it.passage] || []).filter((x) => !ids.has(x.id) && !(progress.seen || []).includes(x.id));
        sibs.sort((a, b) => Math.abs(a.diff - it.diff) - Math.abs(b.diff - it.diff));
        // a passage group takes at most 2 extra slots, and only if the dimension isn't already ahead
        for (const sb of sibs.slice(0, 2)) { if (chosen.length >= size) break; if (add(sb)) count[dim]++; }
      }
    }
  }
  // Interleave: keep passage groups contiguous, otherwise mix dimensions.
  const groups = []; const used = new Set();
  for (const it of chosen) {
    if (used.has(it.id)) continue;
    if (it.passage) { const g = chosen.filter((x) => x.passage === it.passage); g.forEach((x) => used.add(x.id)); groups.push(g); }
    else { used.add(it.id); groups.push([it]); }
  }
  for (let i = groups.length - 1; i > 0; i--) { const j = Math.floor(rnd(R) * (i + 1)); [groups[i], groups[j]] = [groups[j], groups[i]]; }
  return groups.flat().slice(0, size);
}

/** A "fix-it" sibling for a missed item: same skill, similar difficulty, not seen yet. */
export function siblingFor(index, progress, item, { exclude = new Set(), R } = {}) {
  const pool = (index.bySkill[item.skill] || []).filter((x) => x.id !== item.id && !exclude.has(x.id) && !x.passage && !(progress.seen || []).includes(x.id));
  if (!pool.length) return null;
  return weightedPick(pool, (x) => Math.exp(-Math.pow(x.diff - item.diff, 2) / 1.5), R);
}

/** Shuffle choices for display; returns {choices, map} where map[displayIdx] = originalIdx. */
export function shuffleChoices(item, R) {
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd(R) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  // "none"-style position stability isn't needed (no all/none of the above in bank)
  return { order, choices: order.map((o) => item.choices[o]), correct: order.indexOf(item.answer) };
}

export const MIN_READ_MS = (item) => 900 + Math.min(4000, (item.stem.length + (item.passage ? 400 : 0)) * 6);
export const isRapidGuess = (item, ms) => ms < Math.min(2500, MIN_READ_MS(item) * 0.35);
export const _now = nowMs;
