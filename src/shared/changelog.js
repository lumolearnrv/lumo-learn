// Source of truth for the app version (package.json "version" must match CHANGELOG[0].version).
export const CHANGELOG = [
  {
    version: '0.8.0',
    date: '2027-01-01',
    changes: [
      'Parents can now set the daily coin cap for the whole family (Settings, 20 to 150 coins a day, default 80).',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-28',
    changes: [
      'A quiz now picks up where it left off after a reload, a phone lock or the Back button (same day, within 3 hours).',
      'In the Parent area the browser Back button now steps through the tabs instead of getting stuck.',
    ],
  },
  {
    version: '0.6.1',
    date: '2026-12-28',
    changes: [
      'About 1,200 new questions: grade 4 now has about 5,850 and grade 3 about 4,100. Most new ones are science, reading, verbal reasoning and conceptual math.',
      'A child device now has an Unlink button at the top, so it is easy to leave a child session on a phone.',
      'The Family tab fits better on wide screens.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-27',
    changes: [
      'Two new evolutions! Buddies can now reach stage 4 (Radiant, level 16) and stage 5 (Legend, level 22), with a glow, star crest and rays. They keep their subject form.',
      '45 new buddy items: hats, glasses, necklaces, backpacks and wings, things to hold, scenes and auras. Some are earned with badges.',
      '31 new badges: more question, session and streak milestones, subject mastery, skills practiced, evolutions and collecting.',
    ],
  },
  {
    version: '0.5.2',
    date: '2026-12-27',
    changes: [
      'Fixed: a reward request could fail to appear in Approvals when another device had newer changes. Requests are now merged, never overwritten.',
      'The AI helper works again: it now uses a faster model, so "Explain another way" returns a clear answer in a few seconds.',
      'A parent profile with no PIN must create one before opening the parent area. Parents can change their PIN or be removed in Parent > Family.',
    ],
  },
  {
    version: '0.5.1',
    date: '2026-12-24',
    changes: [
      'PIN pads lock for a minute after 5 wrong tries.',
      'The app updates itself: a new version loads as soon as a quiz is not in progress.',
      'Reward requests always check the live coin balance. The "Loading Lumo…" text no longer lingers.',
      'Parent overview labels are clearer (14-day chart total vs. all-time total). Disabled answers are easier to read. The new-parent PIN field is hidden.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-24',
    changes: [
      'Children can have their own device. In Parent > Family, make a one-time code for a child (valid 2 hours). The child enters it and sees only their own practice, buddy and rewards shop, with no parent area.',
      'Reward requests from a child device appear in Approvals as usual. A declined request refunds the coins.',
      'A parent can remove a linked device at any time.',
    ],
  },
  {
    version: '0.4.1',
    date: '2026-12-24',
    changes: [
      'Fixed: finishing a quiz now shows the results screen instead of jumping to a new question 1.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-23',
    changes: [
      'Grade 3 is here: a full set of about 3,600 third-grade questions in math, reading, science and reasoning, each with explanations.',
      'Each child has a grade. Set it when you add a child, and change it any time in Parent > Family.',
      'Parent view shows the grade and describes ratings relative to it.',
    ],
  },
  {
    version: '0.3.1',
    date: '2026-12-23',
    changes: [
      'First-run screen: the sign-in link now says it is also for a second parent joining with a family code, not only for a device you already use.',
    ],
  },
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
