// Real-world reward catalog + redemption rules (parent controlled).
// A redemption is a request: coins are held immediately; a parent approves or declines
// (decline refunds). Limits are enforced here and shown to the child before they ask.
import { dayKey, weekKey, isWeekend } from './time.js';

export const DEFAULT_REWARDS = [
  { id: 'screen-15', icon: '🎮', title: '15 min extra screen time', kind: 'screen', minutes: 15, cost: 80, perDayMinutes: 30, perWeek: 7, enabled: true },
  { id: 'screen-30', icon: '📺', title: '30 min extra screen time', kind: 'screen', minutes: 30, cost: 150, perDayMinutes: 30, perWeek: 5, enabled: true },
  { id: 'bed-15', icon: '🌙', title: 'Stay up 15 min later', kind: 'bedtime', minutes: 15, cost: 200, perDayMinutes: 30, perDayMinutesWeekend: 60, perWeek: 2, enabled: true },
  { id: 'bed-30', icon: '🌜', title: 'Stay up 30 min later', kind: 'bedtime', minutes: 30, cost: 380, perDayMinutes: 30, perDayMinutesWeekend: 60, perWeek: 1, enabled: true },
  { id: 'read-15', icon: '📚', title: '15 min extra reading time', kind: 'reading', minutes: 15, cost: 100, perDayMinutes: 60, perWeek: 7, enabled: true },
  { id: 'movie', icon: '🍿', title: 'Pick the family movie', kind: 'movie', minutes: 0, cost: 300, perDayMinutes: 0, perWeek: 1, enabled: true },
];

const live = (r) => r.status === 'pending' || r.status === 'approved';

/** Check whether a child may request this reward right now. */
export function canRedeem(reward, coins, redemptions = [], childId, today = dayKey()) {
  if (!reward.enabled) return { ok: false, reason: 'Not available right now.' };
  if (coins < reward.cost) return { ok: false, reason: `Needs ${reward.cost - coins} more coins.` };
  const mine = redemptions.filter((r) => r.childId === childId && live(r));
  const sameDay = mine.filter((r) => r.day === today && r.kind === reward.kind);
  const dayMins = sameDay.reduce((s, r) => s + (r.minutes || 0), 0);
  const dayCap = isWeekend(today) && reward.perDayMinutesWeekend != null ? reward.perDayMinutesWeekend : reward.perDayMinutes;
  if (reward.minutes > 0 && dayMins + reward.minutes > dayCap) return { ok: false, reason: `Daily limit for this reward is ${dayCap} minutes.` };
  if (reward.minutes === 0 && sameDay.some((r) => r.rewardId === reward.id)) return { ok: false, reason: 'Already requested today.' };
  const wk = weekKey(today);
  const weekCount = mine.filter((r) => r.rewardId === reward.id && weekKey(r.day) === wk).length;
  if (weekCount >= reward.perWeek) return { ok: false, reason: `Limit reached for this week (${reward.perWeek}).` };
  return { ok: true };
}

export function makeRedemption(reward, childId, today = dayKey()) {
  return {
    id: 'rd_' + Math.random().toString(36).slice(2, 10), rewardId: reward.id, childId, title: reward.title, icon: reward.icon,
    kind: reward.kind, minutes: reward.minutes, cost: reward.cost, day: today, ts: Date.now(), status: 'pending',
  };
}
