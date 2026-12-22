import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { DIM_IDS, SKILL_IDS } from '../shared/taxonomy.js';
import { indexBank, pCorrect, updateSkill, freshSkill, buildSession, targetDiff, scheduleWrong, dueReviews, shuffleChoices, isRapidGuess, dimensionScore } from '../shared/adaptive.js';
import { levelFromXp, xpForLevel, applyStreak, streakStatus, ECON, award, scoreAnswer, coinsLeftToday, stageForLevel } from '../shared/points.js';
import { canRedeem, DEFAULT_REWARDS, makeRedemption } from '../shared/rewards.js';
import { freshProgress, applyAnswer, finishSession, startMainSession, checkEvolution } from '../shared/engine.js';
import { setClock, dayKey, addDays } from '../shared/time.js';
import { rng } from '../../scripts/generators/util.mjs';

const bankDir = path.resolve(__dirname, '../../public/bank');
let bank, index;
beforeAll(() => {
  bank = {};
  for (const d of DIM_IDS) bank[d] = JSON.parse(fs.readFileSync(path.join(bankDir, `${d}.json`), 'utf8'));
  index = indexBank(bank);
});
beforeEach(() => setClock(() => new Date(2026, 11, 22, 10, 0, 0)));

describe('bank integrity', () => {
  it('has thousands of valid items', () => {
    const all = Object.values(index.byId);
    expect(all.length).toBeGreaterThan(4000);
    for (const it of all) {
      expect(it.choices).toHaveLength(4);
      expect(it.answer).toBeGreaterThanOrEqual(0); expect(it.answer).toBeLessThan(4);
      expect(it.notes).toHaveLength(4);
      expect(it.notes[it.answer] || '').toBe('');
      expect(it.rationale.length).toBeGreaterThan(15);
      if (it.passage) expect(index.passages[it.passage]).toBeTruthy();
    }
  });
  it('every skill has enough items across the difficulty range', () => {
    for (const s of SKILL_IDS) {
      const items = index.bySkill[s] || [];
      expect(items.length, s).toBeGreaterThanOrEqual(30);
      const diffs = items.map((i) => i.diff);
      expect(Math.max(...diffs) - Math.min(...diffs), s).toBeGreaterThanOrEqual(4);
    }
  });
  it('answer positions are not skewed', () => {
    const pos = [0, 0, 0, 0]; Object.values(index.byId).forEach((i) => pos[i.answer]++);
    const total = pos.reduce((a, b) => a + b);
    pos.forEach((n) => expect(n / total).toBeGreaterThan(0.2));
  });
});

describe('adaptive model', () => {
  it('pCorrect is 0.5 at equal ability and difficulty, monotone', () => {
    expect(pCorrect(5, 5)).toBeCloseTo(0.5, 5);
    expect(pCorrect(7, 5)).toBeGreaterThan(pCorrect(6, 5));
    expect(targetDiff(5)).toBeLessThan(5);
  });
  it('rating moves up on success and down on failure', () => {
    const a = updateSkill(freshSkill(), 5, true); const b = updateSkill(freshSkill(), 5, false);
    expect(a.r).toBeGreaterThan(4); expect(b.r).toBeLessThan(4);
  });
  it('converges near a simulated learner’s true ability', () => {
    const R = rng(42);
    for (const trueR of [3, 5.5, 8]) {
      let sk = freshSkill();
      for (let i = 0; i < 250; i++) {
        const diff = Math.max(1, Math.min(10, Math.round(targetDiff(sk.r) + (R() < 0.2 ? 2 : 0))));
        sk = updateSkill(sk, diff, R() < pCorrect(trueR, diff));
      }
      expect(Math.abs(sk.r - trueR)).toBeLessThan(1.3);
    }
  });
  it('builds a balanced, unique session of the requested size', () => {
    const p = freshProgress();
    const R = rng(1);
    const s = buildSession(index, p, { size: 12, R });
    expect(s).toHaveLength(12);
    expect(new Set(s.map((i) => i.id)).size).toBe(12);
    const dims = new Set(s.map((i) => i.dim));
    expect(dims.size).toBe(4);
  });
  it('does not repeat seen items while unseen ones exist', () => {
    let p = freshProgress(); const R = rng(7); const seenAll = new Set();
    for (let k = 0; k < 8; k++) {
      const s = buildSession(index, p, { size: 12, R });
      s.forEach((it) => { expect(seenAll.has(it.id) && !p.wrong[it.id]).toBe(false); seenAll.add(it.id); p = applyAnswer(p, it, { correct: true, ms: 8000 }).progress; });
    }
  });
  it('surfaces spaced-review items when due', () => {
    let p = freshProgress(); const it = Object.values(index.byId).find((i) => i.dim === 'math');
    p.wrong = scheduleWrong(p.wrong, it.id, false);
    expect(dueReviews(index, p)).toHaveLength(0);
    setClock(() => new Date(2026, 11, 24, 10)); // +2 days
    expect(dueReviews(index, p).map((x) => x.id)).toContain(it.id);
    const s = buildSession(index, p, { size: 12, R: rng(3) });
    expect(s.map((x) => x.id)).toContain(it.id);
  });
  it('shuffleChoices keeps the correct answer mapped', () => {
    const it = Object.values(index.byId)[5]; const sh = shuffleChoices(it, rng(9));
    expect(sh.choices[sh.correct]).toEqual(it.choices[it.answer]);
  });
  it('flags rapid guessing but not thoughtful answers', () => {
    const it = { stem: 'What is 4 × 5 + 3?', passage: null };
    expect(isRapidGuess(it, 300)).toBe(true); expect(isRapidGuess(it, 6000)).toBe(false);
  });
});

describe('points', () => {
  it('levels follow the quadratic curve', () => {
    expect(levelFromXp(0)).toBe(1); expect(levelFromXp(49)).toBe(1); expect(levelFromXp(50)).toBe(2);
    expect(levelFromXp(xpForLevel(10))).toBe(10); expect(stageForLevel(4)).toBe(1); expect(stageForLevel(5)).toBe(2); expect(stageForLevel(12)).toBe(3);
  });
  it('wrong or rapid answers never cost points and earn none', () => {
    expect(scoreAnswer({ correct: false, rapid: false, diff: 5, skillR: 4 })).toMatchObject({ xp: 0, coins: 0 });
    expect(scoreAnswer({ correct: true, rapid: true, diff: 5, skillR: 4 })).toMatchObject({ xp: 0, coins: 0, rapid: true });
    expect(scoreAnswer({ correct: true, rapid: false, diff: 8, skillR: 4 }).xp).toBe(ECON.XP_CORRECT + ECON.XP_CHALLENGE);
  });
  it('caps coins per day but never XP', () => {
    let p = freshProgress();
    for (let i = 0; i < 100; i++) p = award(p, { xp: 10, coins: 2 }).progress;
    expect(p.coins).toBe(ECON.DAILY_COIN_CAP); expect(p.xp).toBe(1000); expect(coinsLeftToday(p)).toBe(0);
    setClock(() => new Date(2026, 11, 23, 10));
    expect(coinsLeftToday(p)).toBe(ECON.DAILY_COIN_CAP);
  });
  it('streak: extends, forgives one missed day with a freeze, and resets otherwise', () => {
    let p = { streak: null }; const d0 = '2026-12-22';
    let r = applyStreak(p, d0); expect(r.streak.count).toBe(1);
    r = applyStreak({ streak: r.streak }, addDays(d0, 1)); expect(r.streak.count).toBe(2);
    const afterTwo = r.streak;
    r = applyStreak({ streak: afterTwo }, addDays(d0, 3)); expect(r.usedFreeze).toBe(true); expect(r.streak.count).toBe(3);
    r = applyStreak({ streak: { ...afterTwo, freezes: 0 } }, addDays(d0, 3)); expect(r.streak.count).toBe(1);
    expect(streakStatus({ streak: afterTwo }, addDays(d0, 2)).atRisk).toBe(true);
    expect(streakStatus({ streak: { ...afterTwo, freezes: 0 } }, addDays(d0, 6)).count).toBe(0);
  });
});

describe('real rewards', () => {
  const [s15, s30, bed15, bed30, , movie] = DEFAULT_REWARDS;
  it('requires enough coins', () => { expect(canRedeem(s30, 10, [], 'c1').ok).toBe(false); expect(canRedeem(s30, 500, [], 'c1').ok).toBe(true); });
  it('caps screen time at 30 minutes per day', () => {
    const r1 = makeRedemption(s30, 'c1'); expect(canRedeem(s15, 500, [r1], 'c1').ok).toBe(false);
    const r2 = makeRedemption(s15, 'c1'); expect(canRedeem(s15, 500, [r2], 'c1').ok).toBe(true);
    expect(canRedeem(s30, 500, [r2], 'c1').ok).toBe(false);
  });
  it('bedtime: weekday ≤30 min/day, weekend allows 60', () => {
    const wd = '2026-12-23'; const we = '2026-12-26'; // Wed, Sat
    const r1 = { ...makeRedemption(bed30, 'c1', wd) };
    expect(canRedeem(bed15, 999, [r1], 'c1', wd).ok).toBe(false);
    const r2 = { ...makeRedemption(bed30, 'c1', we) };
    expect(canRedeem(bed30, 999, [r2], 'c1', we).ok).toBe(false); // weekly cap 1
  });
  it('declined redemptions do not count against limits', () => {
    const r = { ...makeRedemption(movie, 'c1'), status: 'declined' }; expect(canRedeem(movie, 999, [r], 'c1').ok).toBe(true);
    const ok = makeRedemption(movie, 'c1'); expect(canRedeem(movie, 999, [ok], 'c1').ok).toBe(false);
  });
});

describe('end-to-end session flow', () => {
  function playSession(p, R, accuracy = 0.8) {
    const sess = startMainSession(index, p, { R });
    let gx = 0, gc = 0;
    for (const id of sess.items) {
      const it = index.byId[id]; const correct = R() < accuracy;
      const r = applyAnswer(p, it, { correct, ms: 9000 }); p = r.progress; gx += r.result.xp; gc += r.result.coins;
      sess.answers.push({ id, skill: it.skill, dim: it.dim, correct, rapid: false, xp: r.result.xp, coins: r.result.coins });
    }
    sess.gained = { xp: gx, coins: gc };
    return finishSession(p, sess);
  }
  it('awards session + quest + streak, stays within the coin cap, and improves ratings', () => {
    const R = rng(11); let p = freshProgress('hoot');
    const r = playSession(p, R, 1);
    expect(r.summary.qualifies).toBe(true); expect(r.progress.stats.sessions).toBe(1);
    expect(r.progress.daily.questDone).toBe(true); expect(r.progress.streak.count).toBe(1);
    expect(r.progress.coins).toBeLessThanOrEqual(ECON.DAILY_COIN_CAP);
    expect(r.progress.badges).toContain('first-session'); expect(r.progress.badges).toContain('perfect');
    expect(dimensionScore(r.progress, 'math').score).toBeGreaterThanOrEqual(4);
  });
  it('quest and streak bonuses are paid once per day', () => {
    const R = rng(5); let p = freshProgress();
    const a = playSession(p, R); const b = playSession(a.progress, R);
    expect(b.summary.bonuses.find((x) => x.label === 'Daily quest')).toBeUndefined();
    expect(b.progress.streak.count).toBe(1);
  });
  it('a week of daily play grows streak and evolves the buddy with a strength-based form', () => {
    const R = rng(21); let p = freshProgress('drake');
    for (let day = 0; day < 40; day++) {
      setClock(() => new Date(2026, 11, 22 + day, 10)); p = playSession(p, R, 0.85).progress;
    }
    expect(p.streak.count).toBe(40);
    expect(levelFromXp(p.xp)).toBeGreaterThanOrEqual(12);
    expect(p.buddy.stage).toBe(3); expect(['math', 'reading', 'science', 'reasoning']).toContain(p.buddy.form);
    expect(p.badges).toContain('streak-30'); expect(p.badges).toContain('evolved');
  });
  it('checkEvolution is idempotent', () => {
    let p = freshProgress(); p.xp = xpForLevel(5); const a = checkEvolution(p); expect(a.evolved).toBe(2);
    expect(checkEvolution(a.progress).evolved).toBe(0);
  });
});
