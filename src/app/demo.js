// Demo mode: open the app with ?demo=child or ?demo=parent on a device that has NO household yet to
// see a pre-filled family (used for screenshots and the guide). It never touches an existing family.
import { getState, setState, emptyState } from '../shared/store.js';
import { freshProgress } from '../shared/engine.js';
import { setAuth, go } from './ui.jsx';
import { dayKey, addDays } from '../shared/time.js';
import { levelFromXp } from '../shared/points.js';

export function seedDemo() {
  const q = new URLSearchParams(location.search).get('demo');
  if (!q || getState().household) return;
  const today = dayKey();
  const mk = (name, species, xp, accuracy, hue, grade = 4) => {
    const p = freshProgress(species);
    p.xp = xp; p.coins = 160; p.buddy.stage = levelFromXp(xp) >= 12 ? 3 : levelFromXp(xp) >= 5 ? 2 : 1;
    if (p.buddy.stage === 3) p.buddy.form = 'reasoning';
    p.buddy.hue = hue; p.buddy.owned = ['cap', 'meadow', 'glasses', 'scarf', 'cape'];
    p.buddy.equipped = { hat: 'cap', bg: 'meadow', face: 'glasses', back: 'cape' };
    const base = { math: 5.6, reading: 4.8, science: 4.2, reasoning: 6.1 };
    const skills = {};
    for (const [id, s] of Object.entries(DEMO_SKILLS)) { const b = base[s]; const r = Math.max(2, Math.min(9, b + ((id.length * 7) % 11) / 8 - 0.7)); skills[id] = { r, n: 9 + (id.length % 6), c: Math.round((9 + (id.length % 6)) * accuracy), last: today, streak: 1 }; }
    p.skills = skills;
    p.streak = { count: 6, best: 9, last: today, freezes: 1, freezeWeek: today };
    p.daily = { date: today, coins: 34, xp: 120, answered: 12, correct: 10, sessions: 1, questDone: true, streakPaid: true };
    p.badges = ['first-session', 'ten-sessions', 'streak-3', 'q-100', 'level-5', 'evolved'];
    p.stats = { sessions: 14, answered: 168, correct: Math.round(168 * accuracy), fixed: 6, perfect: 1, challenge: 11, rapid: 2 };
    p.history = Array.from({ length: 14 }, (_, i) => ({ date: addDays(today, -13 + i), answered: i % 3 === 2 ? 0 : 10 + (i % 5) * 2, correct: 7 + (i % 4), byDim: {}, xp: 100, coins: 30 })).filter((h) => h.answered);
    return { id: 'c_' + name.toLowerCase(), name, grade, pin: null, guardianIds: ['p_demo'], progress: p };
  };
  setState({
    ...emptyState(), household: { id: 'h_demo', name: 'Demo family', createdAt: Date.now() }, demo: true,
    parents: [{ id: 'p_demo', name: 'Alex', pin: null, color: '#6d28d9' }],
    children: [mk('Sam', 'drake', 3400, 0.78, 145), mk('Mia', 'hoot', 900, 0.7, 265, 3)],
    redemptions: [{ id: 'rd_demo1', rewardId: 'screen-30', childId: 'c_sam', title: '30 min extra screen time', icon: '📺', kind: 'screen', minutes: 30, cost: 150, day: today, ts: Date.now(), status: 'pending' }],
  }, { silent: true });
  setAuth(q === 'parent' ? { role: 'parent', id: 'p_demo' } : { role: 'child', id: 'c_sam' });
  go(q === 'parent' ? '/parent' : (location.hash.replace('#', '') || '/home'));
}

const DEMO_SKILLS = {
  'math.place-value': 'math', 'math.add-sub': 'math', 'math.multiply': 'math', 'math.divide': 'math', 'math.factors': 'math', 'math.fraction-equiv': 'math', 'math.fraction-ops': 'math', 'math.decimals': 'math', 'math.measurement': 'math', 'math.geometry': 'math', 'math.patterns': 'math', 'math.word-problems': 'math', 'math.data': 'math',
  'reading.main-idea': 'reading', 'reading.details': 'reading', 'reading.inference': 'reading', 'reading.vocab-context': 'reading', 'reading.word-parts': 'reading', 'reading.figurative': 'reading', 'reading.structure': 'reading', 'reading.theme': 'reading', 'reading.pov': 'reading', 'reading.grammar': 'reading',
  'science.energy': 'science', 'science.waves': 'science', 'science.structure': 'science', 'science.earth-process': 'science', 'science.weather': 'science', 'science.ecosystems': 'science', 'science.matter': 'science', 'science.space': 'science', 'science.life-cycles': 'science', 'science.method': 'science',
  'reasoning.v-analogy': 'reasoning', 'reasoning.v-classify': 'reasoning', 'reasoning.v-sentence': 'reasoning', 'reasoning.q-series': 'reasoning', 'reasoning.q-analogy': 'reasoning', 'reasoning.q-relations': 'reasoning', 'reasoning.n-matrix': 'reasoning', 'reasoning.n-sequence': 'reasoning',
};
