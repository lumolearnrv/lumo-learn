// Session engine: applies one answer / one finished session to a child's progress.
// Everything here is pure (progress in -> progress out) so it is unit-tested and sync-friendly.
import { updateSkill, freshSkill, scheduleWrong, dimensionScores, strongestDim, buildSession, siblingFor, isRapidGuess } from './adaptive.js';
import { ECON, award, applyStreak, streakCoins, scoreAnswer, ensureDaily, levelFromXp, stageForLevel, newBadges, coinsLeftToday } from './points.js';
import { dayKey } from './time.js';
import { freshBuddy } from './creature-data.js';

export const SEEN_CAP = 1200;

export function freshProgress(species = 'fenn', buddyName = null) {
  return {
    xp: 0, coins: 0, skills: {}, seen: [], wrong: {}, daily: null, streak: null, badges: [],
    stats: { sessions: 0, answered: 0, correct: 0, fixed: 0, perfect: 0, challenge: 0, rapid: 0 },
    history: [], ledger: [], buddy: freshBuddy(species, buddyName), createdAt: Date.now(),
  };
}

export const startMainSession = (index, progress, opts = {}) => {
  const items = buildSession(index, progress, { size: opts.size || ECON.QUEST_SIZE, dims: opts.dims || undefined, R: opts.R });
  return { id: 's_' + Math.random().toString(36).slice(2, 9), startedAt: Date.now(), phase: 'main', items: items.map((i) => i.id), answers: [], fix: [], fixAnswers: [], gained: { xp: 0, coins: 0 }, dims: opts.dims || null };
};

const pushLedger = (p, entry) => ({ ...p, ledger: [{ ts: Date.now(), ...entry }, ...(p.ledger || [])].slice(0, 120) });

/**
 * Apply an answer. `isFix` = answered inside the fix-it round (skill still updates; bigger bonus).
 * Returns { progress, result:{xp,coins,rapid,challenge,capped}, }
 */
export function applyAnswer(progress, item, { correct, ms, isFix = false }) {
  const rapid = !isFix && isRapidGuess(item, ms);
  const sk = progress.skills[item.skill] || freshSkill();
  const sc = isFix ? { xp: correct ? ECON.XP_FIXIT : 0, coins: correct ? ECON.COIN_FIXIT : 0, rapid: false, challenge: false } : scoreAnswer({ correct, rapid, diff: item.diff, skillR: sk.r });
  const skills = { ...progress.skills, [item.skill]: rapid ? sk : updateSkill(sk, item.diff, correct) };
  const seen = progress.seen.includes(item.id) ? progress.seen : [...progress.seen, item.id].slice(-SEEN_CAP);
  const wrong = rapid ? progress.wrong : scheduleWrong(progress.wrong, item.id, correct);
  const stats = { ...progress.stats };
  if (!rapid) { stats.answered += 1; if (correct) stats.correct += 1; }
  if (rapid) stats.rapid += 1;
  if (sc.challenge && correct) stats.challenge += 1;
  if (isFix && correct) stats.fixed += 1;
  let p = { ...progress, skills, seen, wrong, stats };
  const a = award(p, { xp: sc.xp, coins: sc.coins });
  p = a.progress;
  return { progress: p, result: { ...sc, capped: a.gained.capped, coins: a.gained.coins } };
}

/** Small effort XP for reading the explanation after a miss. */
export function applyLearn(progress) {
  const a = award(progress, { xp: ECON.XP_LEARN, coins: 0 });
  return a.progress;
}

/** Pick fix-it sibling items for the questions missed in the main round. */
export function planFixRound(index, progress, missedIds, R) {
  const used = new Set(); const out = [];
  for (const id of missedIds.slice(0, 5)) {
    const it = index.byId[id]; if (!it) continue;
    const sib = siblingFor(index, progress, it, { exclude: used, R });
    if (sib) { used.add(sib.id); out.push({ fixFor: id, id: sib.id }); }
  }
  return out;
}

/** One similar question to re-test a just-missed item (the "did you get it?" check). Returns an id or null. */
export function planRetry(index, progress, missedId, excludeIds = [], R) {
  const it = index.byId[missedId]; if (!it) return null;
  const sib = siblingFor(index, progress, it, { exclude: new Set([...excludeIds, missedId]), R });
  return sib ? sib.id : null;
}

export function checkEvolution(progress) {
  const lv = levelFromXp(progress.xp);
  const want = stageForLevel(lv);
  const b = { ...progress.buddy };
  if (want > (b.stage || 1)) {
    b.stage = want;
    if (want === 3 && !b.form) b.form = strongestDim(progress);
    return { progress: { ...progress, buddy: b }, evolved: want };
  }
  return { progress, evolved: 0 };
}

/**
 * Close out a session. Awards completion/quest/streak bonuses (once per day for quest + streak),
 * detects level-ups, evolution and new badges, and appends a history row.
 */
export function finishSession(progress, session, today = dayKey()) {
  const answered = session.answers.filter((a) => !a.rapid).length;
  const correct = session.answers.filter((a) => a.correct && !a.rapid).length;
  const levelBefore = levelFromXp(progress.xp);
  let p = { ...progress, daily: ensureDaily(progress, today) };
  const out = { answered, correct, bonuses: [], newBadges: [], levelUp: null, evolved: 0, streak: null, softStop: false, qualifies: answered >= ECON.QUEST_MIN_ANSWERED };

  p.stats = { ...p.stats };
  if (out.qualifies) {
    p.stats.sessions += 1;
    p.daily = { ...p.daily, sessions: p.daily.sessions + 1, answered: p.daily.answered + answered, correct: p.daily.correct + correct };
    let a = award(p, { xp: ECON.XP_SESSION, coins: ECON.COIN_SESSION }); p = a.progress; out.bonuses.push({ label: 'Session complete', xp: ECON.XP_SESSION, coins: a.gained.coins });
    if (!p.daily.questDone) {
      p.daily = { ...p.daily, questDone: true };
      a = award(p, { xp: ECON.XP_QUEST, coins: ECON.COIN_QUEST }); p = a.progress; out.bonuses.push({ label: 'Daily quest', xp: ECON.XP_QUEST, coins: a.gained.coins });
    }
    const st = applyStreak(p, today); p.streak = st.streak; out.streak = { count: st.streak.count, usedFreeze: st.usedFreeze, broke: st.broke };
    if (!p.daily.streakPaid && st.streak.count > 1) {
      p.daily = { ...p.daily, streakPaid: true };
      const c = streakCoins(st.streak.count); a = award(p, { xp: 0, coins: c }); p = a.progress; if (a.gained.coins) out.bonuses.push({ label: `${st.streak.count}-day streak`, xp: 0, coins: a.gained.coins });
    }
    if (answered >= ECON.QUEST_MIN_ANSWERED && correct === answered) { p.stats.perfect += 1; }
  }
  // history
  const byDim = {};
  for (const a of session.answers) { if (a.rapid) continue; const d = (byDim[a.dim] ||= { n: 0, c: 0 }); d.n++; if (a.correct) d.c++; }
  p.history = [...(p.history || []), { date: today, answered, correct, byDim, xp: session.gained.xp, coins: session.gained.coins }].slice(-120);

  const ev = checkEvolution(p); p = ev.progress; out.evolved = ev.evolved;
  const dimScores = Object.fromEntries(Object.entries(dimensionScores(p)).map(([k, v]) => [k, v.score]));
  const nb = newBadges(p, dimScores);
  if (nb.length) { p.badges = [...(p.badges || []), ...nb]; out.newBadges = nb; }
  const levelAfter = levelFromXp(p.xp);
  if (levelAfter > levelBefore) out.levelUp = levelAfter;
  out.softStop = p.daily.sessions >= ECON.SOFT_STOP_SESSIONS || coinsLeftToday(p, today) === 0;
  p = pushLedger(p, { type: 'session', xp: session.gained.xp, coins: session.gained.coins, note: `${correct}/${answered}` });
  return { progress: p, summary: out };
}
