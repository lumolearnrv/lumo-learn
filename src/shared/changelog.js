// Source of truth for the app version (package.json "version" must match CHANGELOG[0].version).
export const CHANGELOG = [
  {
    version: '0.3.0',
    date: '2026-12-23',
    changes: [
      'Family sync: sign in on a new device and your family, children and progress appear. Changes flow between devices.',
      'Invite another parent with a family code (works for 48 hours).',
      'Smoother look: a centred brain map, cleaner subject cards, even reward cards, calmer question screen and gentle motion.',
      'The AI helper now gives up politely instead of waiting forever. Small wording fixes (night greeting, “1 more coin”).',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-22',
    changes: [
      'After a wrong answer, tap “Try a similar question”. Passing it earns the learning XP, plus the fix-it reward, so the points show you really got it.',
      'Reading the explanation alone no longer earns XP (unless no similar question exists). A missed check-in still comes back in the fix-it round.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-22',
    changes: [
      'First build: adaptive practice across Math, Reading, Science and Reasoning with about 5,000 original questions and explanations.',
      'Points, coins, streaks, levels, badges and a buddy that evolves; real-life reward requests that parents approve.',
      'Parent dashboard, family profiles with several parents and children, offline-ready installable app.',
    ],
  },
];
export const APP_VERSION = CHANGELOG[0].version;
