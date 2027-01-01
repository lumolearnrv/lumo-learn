// Points, levels, streaks, daily quest and anti-gaming guardrails. Pure functions.
//
// Design principles (see docs/brief.md):
//  - XP never decreases and cannot be spent: it measures growth and drives levels/evolution.
//  - Coins are spendable and capped per day, so grinding cannot beat learning.
//  - Wrong answers never cost points; reading the explanation earns a small effort XP.
//  - Rapid guessing earns nothing for that question (gentle nudge, no punishment).
//  - Streaks are forgiving: one freeze per week (max 2 stored).
import { dayKey, addDays, daysBetween, weekKey } from './time.js';

export const ECON = {
  QUEST_SIZE: 12,
  QUEST_MIN_ANSWERED: 8,       // a session counts for streak/quest once this many are answered
  XP_CORRECT: 10,
  XP_CHALLENGE: 5,             // bonus when item diff >= skill rating + 1
  XP_LEARN: 2,                 // for reading the explanation after a miss
  XP_FIXIT: 8,                 // for correcting a missed skill in the fix-it round
  XP_SESSION: 25,
  XP_QUEST: 40,
  COIN_CORRECT: 1,
  COIN_HARD: 1,                // extra coin when diff >= 7
  COIN_SESSION: 10,
  COIN_QUEST: 20,
  COIN_FIXIT: 5,
  COIN_STREAK_PER_DAY: 2,      // x min(streak, 7), once per day
  DAILY_COIN_CAP: 80,
  SOFT_STOP_SESSIONS: 3,       // after this many sessions in a day, nudge "enough for today"
  MAX_FREEZES: 2,
};

// cumulative XP needed to reach level n: 50 * (n-1)^2  (L2=50, L5=800, L10=4050, L20=18050)
export const xpForLevel = (n) => 50 * (n - 1) * (n - 1);
export const levelFromXp = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
export function levelProgress(xp) {
  const lv = levelFromXp(xp); const lo = xpForLevel(lv), hi = xpForLevel(lv + 1);
  return { level: lv, into: xp - lo, span: hi - lo, pct: (xp - lo) / (hi - lo) };
}

export const EVOLVE_AT = { 2: 5, 3: 12, 4: 16, 5: 22 }; // stage -> level required
export const MAX_STAGE = 5;
export const stageForLevel = (lv) => (lv >= EVOLVE_AT[5] ? 5 : lv >= EVOLVE_AT[4] ? 4 : lv >= EVOLVE_AT[3] ? 3 : lv >= EVOLVE_AT[2] ? 2 : 1);

// The daily coin cap is a family-wide parent setting (settings.dailyCoinCap). ECON.DAILY_COIN_CAP is the default.
// Hard limits keep coins meaningfully capped whatever a parent types.
export const COIN_CAP_MIN = 20, COIN_CAP_MAX = 150;
let coinCap = ECON.DAILY_COIN_CAP;
export const clampCoinCap = (n) => { n = Math.round(Number(n)); return Number.isFinite(n) ? Math.max(COIN_CAP_MIN, Math.min(COIN_CAP_MAX, n)) : ECON.DAILY_COIN_CAP; };
export const setDailyCoinCap = (n) => { coinCap = n == null ? ECON.DAILY_COIN_CAP : clampCoinCap(n); };
export const getDailyCoinCap = () => coinCap;

/** Coins that can still be earned today. */
export const coinsLeftToday = (p, today = dayKey()) => Math.max(0, coinCap - (p.daily?.date === today ? p.daily.coins : 0));

export function freshDaily(today = dayKey()) {
  return { date: today, coins: 0, xp: 0, answered: 0, correct: 0, sessions: 0, questDone: false, streakPaid: false };
}
export function ensureDaily(p, today = dayKey()) {
  return p.daily?.date === today ? p.daily : freshDaily(today);
}

/** Score one answered question. Returns {xp, coins, rapid, challenge}. */
export function scoreAnswer({ correct, rapid, diff, skillR }) {
  if (rapid) return { xp: 0, coins: 0, rapid: true, challenge: false };
  if (!correct) return { xp: 0, coins: 0, rapid: false, challenge: false }; // learn XP is awarded separately
  const challenge = diff >= (skillR ?? 4) + 1;
  return {
    xp: ECON.XP_CORRECT + (challenge ? ECON.XP_CHALLENGE : 0),
    coins: ECON.COIN_CORRECT + (diff >= 7 ? ECON.COIN_HARD : 0),
    rapid: false, challenge,
  };
}

/** Apply XP/coins to progress honoring the daily coin cap. Returns {progress, gained:{xp,coins,capped}}. */
export function award(p, { xp = 0, coins = 0 }, today = dayKey()) {
  const daily = { ...ensureDaily(p, today) };
  const room = Math.max(0, coinCap - daily.coins);
  const got = Math.min(room, coins);
  daily.coins += got; daily.xp += xp;
  return {
    progress: { ...p, xp: (p.xp || 0) + xp, coins: (p.coins || 0) + got, daily },
    gained: { xp, coins: got, capped: got < coins },
  };
}

/** Update streak when a qualifying session finishes. */
export function applyStreak(p, today = dayKey()) {
  const s = { count: 0, best: 0, last: null, freezes: 1, freezeWeek: weekKey(today), ...(p.streak || {}) };
  // weekly freeze refill
  if (s.freezeWeek !== weekKey(today)) { s.freezes = Math.min(ECON.MAX_FREEZES, s.freezes + 1); s.freezeWeek = weekKey(today); }
  let used = false, broke = false, extended = false;
  if (s.last === today) { /* already counted */ }
  else if (!s.last) { s.count = 1; extended = true; }
  else {
    const gap = daysBetween(s.last, today);
    if (gap === 1) { s.count += 1; extended = true; }
    else if (gap === 2 && s.freezes > 0) { s.freezes -= 1; s.count += 1; used = true; extended = true; }
    else if (gap > 1) { broke = s.count > 1; s.count = 1; extended = true; }
  }
  s.last = today; s.best = Math.max(s.best, s.count);
  return { streak: s, usedFreeze: used, broke, extended };
}

/** Streak display state without mutating (for the home screen). */
export function streakStatus(p, today = dayKey()) {
  const s = p.streak; if (!s?.last) return { count: 0, atRisk: false, doneToday: false };
  const gap = daysBetween(s.last, today);
  if (gap === 0) return { count: s.count, atRisk: false, doneToday: true };
  if (gap === 1) return { count: s.count, atRisk: true, doneToday: false };
  if (gap === 2 && s.freezes > 0) return { count: s.count, atRisk: true, doneToday: false, freezeSaves: true };
  return { count: 0, atRisk: false, doneToday: false };
}

export const streakCoins = (count) => ECON.COIN_STREAK_PER_DAY * Math.min(count, 7);

// ------------ badges ------------
const sk = (p) => Object.values(p.skills || {});
const MORE_BADGES = [
  { id: 'q-500', name: '500 Questions', icon: '🎈', desc: 'Answer 500 questions.', test: (p) => (p.stats?.answered || 0) >= 500 },
  { id: 'q-2500', name: '2,500 Questions', icon: '🏔️', desc: 'Answer 2,500 questions.', test: (p) => (p.stats?.answered || 0) >= 2500 },
  { id: 'q-5000', name: '5,000 Questions', icon: '🌌', desc: 'Answer 5,000 questions.', test: (p) => (p.stats?.answered || 0) >= 5000 },
  { id: 'sessions-25', name: 'Regular', icon: '📅', desc: 'Finish 25 sessions.', test: (p) => (p.stats?.sessions || 0) >= 25 },
  { id: 'sessions-100', name: 'Centurion', icon: '🛡️', desc: 'Finish 100 sessions.', test: (p) => (p.stats?.sessions || 0) >= 100 },
  { id: 'sessions-200', name: 'Marathon', icon: '🏃', desc: 'Finish 200 sessions.', test: (p) => (p.stats?.sessions || 0) >= 200 },
  { id: 'streak-14', name: 'Fortnight Focus', icon: '🔆', desc: 'Practice 14 days in a row.', test: (p) => (p.streak?.best || 0) >= 14 },
  { id: 'streak-60', name: 'Two Months Strong', icon: '🏰', desc: 'Practice 60 days in a row.', test: (p) => (p.streak?.best || 0) >= 60 },
  { id: 'streak-100', name: 'Hundred Days', icon: '👑', desc: 'Practice 100 days in a row.', test: (p) => (p.streak?.best || 0) >= 100 },
  { id: 'perfect-5', name: 'Five Perfect Rounds', icon: '🎖️', desc: 'Get 5 perfect sessions.', test: (p) => (p.stats?.perfect || 0) >= 5 },
  { id: 'perfect-15', name: 'Flawless', icon: '💎', desc: 'Get 15 perfect sessions.', test: (p) => (p.stats?.perfect || 0) >= 15 },
  { id: 'fixer-50', name: 'Comeback Kid', icon: '🔧', desc: 'Fix 50 questions you missed before.', test: (p) => (p.stats?.fixed || 0) >= 50 },
  { id: 'stretch-50', name: 'Reach Higher', icon: '🪜', desc: 'Answer 50 challenge questions correctly.', test: (p) => (p.stats?.challenge || 0) >= 50 },
  { id: 'stretch-150', name: 'Sky High', icon: '🛰️', desc: 'Answer 150 challenge questions correctly.', test: (p) => (p.stats?.challenge || 0) >= 150 },
  { id: 'accuracy-90', name: 'Sharp Shooter', icon: '🏹', desc: 'Keep 90% correct over at least 200 questions.', test: (p) => (p.stats?.answered || 0) >= 200 && (p.stats?.correct || 0) / p.stats.answered >= 0.9 },
  { id: 'math-8', name: 'Math Master', icon: '🧮', desc: 'Reach a Math level of 8.', test: (p, dims) => dims?.math >= 8 },
  { id: 'reading-8', name: 'Story Sage', icon: '📚', desc: 'Reach a Reading level of 8.', test: (p, dims) => dims?.reading >= 8 },
  { id: 'science-8', name: 'Science Star', icon: '🧪', desc: 'Reach a Science level of 8.', test: (p, dims) => dims?.science >= 8 },
  { id: 'reasoning-8', name: 'Mind Bender', icon: '🧠', desc: 'Reach a Reasoning level of 8.', test: (p, dims) => dims?.reasoning >= 8 },
  { id: 'all-8', name: 'Brilliant All-Rounder', icon: '🌟', desc: 'Reach level 8 in all four areas.', test: (p, dims) => dims && Object.values(dims).every((v) => v >= 8) },
  { id: 'skill-master', name: 'Skill Master', icon: '🥇', desc: 'Master one skill: rating 8 or higher after 15 answers.', test: (p) => sk(p).some((s) => s.r >= 8 && s.n >= 15) },
  { id: 'skills-10', name: 'Well Rounded', icon: '🎡', desc: 'Practice 10 different skills at least 10 times each.', test: (p) => sk(p).filter((s) => s.n >= 10).length >= 10 },
  { id: 'skills-20', name: 'Explorer of Skills', icon: '🧭', desc: 'Practice 20 different skills at least 10 times each.', test: (p) => sk(p).filter((s) => s.n >= 10).length >= 20 },
  { id: 'level-15', name: 'Level 15', icon: '🌙', desc: 'Reach level 15.', test: (p) => levelFromXp(p.xp || 0) >= 15 },
  { id: 'level-20', name: 'Level 20', icon: '☄️', desc: 'Reach level 20.', test: (p) => levelFromXp(p.xp || 0) >= 20 },
  { id: 'level-30', name: 'Level 30', icon: '🪐', desc: 'Reach level 30.', test: (p) => levelFromXp(p.xp || 0) >= 30 },
  { id: 'evolved-3', name: 'Final Form', icon: '🔮', desc: 'Evolve your buddy to stage 3.', test: (p) => (p.buddy?.stage || 1) >= 3 },
  { id: 'evolved-4', name: 'Radiant', icon: '🌠', desc: 'Evolve your buddy to stage 4.', test: (p) => (p.buddy?.stage || 1) >= 4 },
  { id: 'evolved-5', name: 'Legend', icon: '🐉', desc: 'Evolve your buddy to stage 5.', test: (p) => (p.buddy?.stage || 1) >= 5 },
  { id: 'dress-up', name: 'Dress Up', icon: '👗', desc: 'Own 10 buddy items.', test: (p) => (p.buddy?.owned || []).length >= 10 },
  { id: 'collector', name: 'Collector', icon: '🎁', desc: 'Own 25 buddy items.', test: (p) => (p.buddy?.owned || []).length >= 25 },
  { id: 'stylist', name: 'Stylist', icon: '💃', desc: 'Wear something in 4 different slots at once.', test: (p) => Object.keys(p.buddy?.equipped || {}).length >= 4 },
];
export const BADGES = [
  { id: 'first-session', name: 'First Steps', icon: '👣', desc: 'Finish your first practice session.', test: (p) => (p.stats?.sessions || 0) >= 1 },
  { id: 'ten-sessions', name: 'Getting Warmed Up', icon: '🔥', desc: 'Finish 10 sessions.', test: (p) => (p.stats?.sessions || 0) >= 10 },
  { id: 'fifty-sessions', name: 'Dedicated Learner', icon: '🏅', desc: 'Finish 50 sessions.', test: (p) => (p.stats?.sessions || 0) >= 50 },
  { id: 'streak-3', name: '3-Day Streak', icon: '⚡', desc: 'Practice 3 days in a row.', test: (p) => (p.streak?.best || 0) >= 3 },
  { id: 'streak-7', name: 'Week Warrior', icon: '🗓️', desc: 'Practice 7 days in a row.', test: (p) => (p.streak?.best || 0) >= 7 },
  { id: 'streak-30', name: 'Unstoppable', icon: '🚀', desc: 'Practice 30 days in a row.', test: (p) => (p.streak?.best || 0) >= 30 },
  { id: 'q-100', name: '100 Questions', icon: '💯', desc: 'Answer 100 questions.', test: (p) => (p.stats?.answered || 0) >= 100 },
  { id: 'q-1000', name: '1,000 Questions', icon: '🌟', desc: 'Answer 1,000 questions.', test: (p) => (p.stats?.answered || 0) >= 1000 },
  { id: 'fixer', name: 'Mistake Master', icon: '🛠️', desc: 'Fix 10 questions you missed before.', test: (p) => (p.stats?.fixed || 0) >= 10 },
  { id: 'perfect', name: 'Perfect Round', icon: '🎯', desc: 'Get every question right in a session.', test: (p) => (p.stats?.perfect || 0) >= 1 },
  { id: 'stretch', name: 'Stretch Goal', icon: '🧗', desc: 'Answer 10 challenge questions correctly.', test: (p) => (p.stats?.challenge || 0) >= 10 },
  { id: 'math-5', name: 'Math Climber', icon: '➗', desc: 'Reach a Math level of 5.', test: (p, dims) => dims?.math >= 5 },
  { id: 'reading-5', name: 'Bookworm', icon: '📖', desc: 'Reach a Reading level of 5.', test: (p, dims) => dims?.reading >= 5 },
  { id: 'science-5', name: 'Little Scientist', icon: '🔬', desc: 'Reach a Science level of 5.', test: (p, dims) => dims?.science >= 5 },
  { id: 'reasoning-5', name: 'Puzzle Solver', icon: '🧩', desc: 'Reach a Reasoning level of 5.', test: (p, dims) => dims?.reasoning >= 5 },
  { id: 'all-6', name: 'All-Rounder', icon: '🌈', desc: 'Reach level 6 in all four areas.', test: (p, dims) => dims && Object.values(dims).every((v) => v >= 6) },
  { id: 'level-5', name: 'Level 5', icon: '⭐', desc: 'Reach level 5.', test: (p) => levelFromXp(p.xp || 0) >= 5 },
  { id: 'level-10', name: 'Level 10', icon: '🌠', desc: 'Reach level 10.', test: (p) => levelFromXp(p.xp || 0) >= 10 },
  { id: 'evolved', name: 'Evolution!', icon: '🦋', desc: 'Evolve your buddy.', test: (p) => (p.buddy?.stage || 1) >= 2 },
  ...MORE_BADGES,
];
export function newBadges(p, dimScores) {
  const have = new Set(p.badges || []);
  return BADGES.filter((b) => !have.has(b.id) && b.test(p, dimScores)).map((b) => b.id);
}
