# Lumo Learn — Product Brief (living document)

> Update this file whenever a feature, assumption or data shape changes. Last updated 2026-12-22 (v0.1.0).

## 1. Purpose
A private family learning app that helps a Greenwich, CT 4th grader build the skills the district's **Advanced Learning Program (ALP)** looks for, through short daily practice that adapts to him, explains every mistake, and rewards effort with a buddy that grows. Non-commercial; built for one family (several children and several parents supported).

### What ALP placement looks at (researched, to be confirmed with the school)
Greenwich Public Schools uses a combination of an aptitude test (CogAT), an achievement measure (NWEA) and a qualitative performance task, plus teacher/parent input. Placement happens each spring in grades 2–4 for entry into grades 3–5. **Action for the family:** email AdvancedLearning@greenwich.k12.ct.us to confirm which measures, dates and cutoffs apply this year (sources in the research notes of the chat; district page: greenwichschools.org → Advanced Learning Program).
The app builds the *underlying skills*. It cannot predict or guarantee a placement outcome.

## 2. Decisions the family made
| Topic | Decision |
|---|---|
| Platform | Installable PWA, responsive for Chromebook / tablet / phone |
| Cost | Everything free (GitHub Pages, Firebase Spark, Cloudflare free). Paid Gemini only if the family later opts in. |
| Content | Large pre-generated bank, each item tagged, with answer + rationale + per-wrong-answer explanation |
| Adaptive | Selection from the pre-built bank (no live generation needed) |
| Dimensions | Math, Reading (ELA), Science, plus Reasoning (CogAT-style) |
| Rewards | Points + coins + streaks + badges, virtual buddy with evolution and accessories, real-life rewards parents approve |
| Real rewards | ≤30 min screen time, ≤30 min later bedtime (more at weekends), extra reading time, choose the family movie |
| Session length | ~15–20 minutes a day (12 questions) |
| Users | Parent profile(s) and child profile(s); many-to-many |
| AI in app | Gemini (optional helper), the only API the family can provide |

## 3. Assumptions I made (change any of these)
1. **No copyrighted test items.** The request to use real CogAT/NWEA items was declined: those items are secure, copyrighted and unavailable. Instead items are original, in the same *formats* and aligned to public standards (CT Core / NGSS). Publisher-released sample items may be used by the family as format references only.
2. **Stack:** Preact + JavaScript (JSX) + Vite instead of TypeScript. Reason: faster to build and verify unattended; types can be added later. Firebase (Auth + Firestore) for optional sync; Cloudflare Worker for the optional AI helper; hosting on GitHub Pages.
3. **Local-first:** the app works fully with zero accounts. Data lives in the browser (localStorage) with Export/Import backup. Cloud sync is an *optional* switch-on.
4. **Children are profiles, not accounts** (no child email, minimal data, COPPA-friendly). Parents authenticate (PIN locally; Google/email when cloud is on). PINs are a family convenience lock, hashed with SHA-256 + salt; they are not strong security.
5. **AI helper is optional and off by default.** Pre-written rationales cover almost every miss. The free Gemini tier may use submitted content to improve Google products and requires 18+ users, so a *billed* Gemini project is recommended before turning it on. Only question text and choices are sent — never names or progress.
6. **Original creature art.** Four original species × three evolution stages × four strength-based final forms, drawn as layered SVG (no third-party art, no Pokémon IP).
7. **Economy numbers are starting guesses:** coin cap 80/day, 12-question quests, level curve XP = 50·(level−1)², evolution at levels 5 and 12 (about 2 weeks and 3–4 months of daily play). Tunable in `src/shared/points.js`.
8. **Difficulty scale 1–10:** 1–3 below grade 4, 4–6 grade 4, 7–8 grade 5 / stretch, 9–10 advanced. Ability ratings use the same scale. Labels shown to parents ("Grade 4 level" etc.) are practice indicators, not official scores.
9. **Bank size for v0.1:** ≈5,050 vetted items (≈2,700 math, ≈1,190 reasoning, ≈610 science, ≈540 reading). Reading is the thinnest area (passage-based items are costly to author) and should grow first.
10. **Cloud multi-parent join** (invite codes) has rules written but **no UI yet**; within one device/household, many parents ↔ many children is fully supported.

## 4. Architecture
```
public/bank/*.json        built question bank (per dimension) – cached offline by the service worker
src/shared/               pure logic (unit tested): taxonomy, adaptive, points, engine, rewards, creature-data, store, cloud, bank
src/app/                  Preact UI: ui, screens-entry, screens-child, screens-parent, Buddy (SVG art), demo
scripts/generators/       seeded generators: math computation, quantitative reasoning, nonverbal figures (SVG)
scripts/                  build-bank, validate-bank, audit-compare, make-icons
src/data/authored/        hand-authored items (reading, science, verbal reasoning, conceptual math)
src/data/rejected.json    ids removed after the blind-solve audit
workers/                  optional Gemini helper (Cloudflare Worker) + tests
firestore.rules           security rules for optional sync (untested against the emulator)
```

### Question item shape
`{ id, skill, diff 1–10, stem, choices[4] (text or {svg}), answer, rationale, notes[4], passage?, figure?, time, src: 'a'|'g' }`
`notes[i]` explains why wrong choice *i* is tempting and wrong; this powers "Why not that one?" feedback.

### Content quality gates
1. Schema validation (`npm run bank:validate`): 4 distinct choices, valid answer, rationale + per-wrong-answer note, skill exists, no "all of the above".
2. Generated items are correct by construction (answers computed); distractors come from named error models.
3. **Blind-solve audit:** 14 independent readers answered all 1,606 authored items without the key. Result: 0 key mismatches; 37 items flagged for ambiguity; 27 of those removed (`src/data/rejected.json`).
   *Limitation:* the readers are the same model family as the authors, so shared blind spots are possible. A parent/teacher spot-check of the "Reported questions" list is the second line of defence.
4. Known weaknesses: in some authored files the correct choice is the longest option in ~40–50% of items (a test-wise child could exploit it); a future pass should rebalance option lengths.

### Adaptive engine (src/shared/adaptive.js)
- Per-skill ability `r` (1–10). P(correct) = 1/(1+e^(−0.75·(r−diff))). Elo-style update with a step that shrinks as evidence grows.
- Target difficulty ≈ the level where P≈75%; 20% of picks are "stretch" (+1.2).
- Sessions = due spaced-review items (box intervals 1/3/7/14 days) + one item from the weakest skill + least-covered dimension first. Passage items are grouped (≤3 per passage).
- Rapid guesses (answer faster than ~35% of a reading-time estimate) are ignored for ratings and points.
- Fix-it round after a session: a sibling question for each miss, with bonus coins.
- Simulation test: ratings converge within ±1.3 of a simulated learner's true ability.

### Points & rewards (src/shared/points.js, rewards.js)
- XP (never spent): +10 correct, +5 challenge, +2 for reading an explanation after a miss, +25 session, +40 daily quest, +8 fix-it.
- Coins (spendable): +1 correct (+1 if hard), +10 session, +20 quest, streak bonus (2×days up to 7), +5 fix-it. **Cap 80/day.** XP is uncapped; the app nudges "enough for today" after 3 sessions.
- Streak counts a day when ≥8 questions are answered; one freeze regenerates each week (max 2).
- Level = floor(√(XP/50)) + 1. Buddy evolves at levels 5 and 12; the final form follows the child's strongest dimension (Gear / Scroll / Atom / Prism).
- Cosmetics: 28 accessories (hats, glasses, neck, back, held, scenes, auras) bought with coins, level-locked, or earned by badges. 19 badges.
- Real rewards: child requests → coins held → parent approves or declines (decline refunds). Limits per day (minutes) and per week; weekend allowance for bedtime. All editable.

### Privacy & safety
- No analytics, ads or third-party scripts. Fonts are system fonts.
- Child data is stored on the device (and in the family's own Firebase project if sync is enabled).
- The AI helper receives only the question, choices and the picked answer.
- Parent area is PIN-locked; destructive actions confirm first.

## 5. Parent dashboard
Per child: level, streak, last practice, accuracy, radar across the four dimensions, 14-day activity, per-dimension rating with plain-language label, weakest/strongest skills, full skill heat map, approvals, reward editor, family management (guardian checkboxes), backup/restore, cloud sync panel, reported-question list.

## 6. Not yet done / next steps
1. Confirm ALP measures and dates with the school; tune the plan around the spring window.
2. Cloud: create Firebase + Cloudflare accounts (see the human guide); test sync and the Firestore rules with the emulator; build the invite/join UI for a second parent on another device.
3. Grow the bank, reading first (target ≥1,500 reading items). Rebalance answer lengths.
4. Optional: bring the AI helper live (billed Gemini key) and A/B whether it helps.
5. Audio/read-aloud for passages; dyslexia-friendly font option; high-contrast theme.
6. Re-calibrate item difficulty from real answer data after ~500 answered questions (the app already stores per-answer outcomes).
7. TypeScript migration if the codebase grows.

## 7. How to run
```
npm install
npm run dev        # http://localhost:5173  (add ?demo=child or ?demo=parent on a fresh browser to see sample data)
npm test           # 27 unit tests incl. a 40-day play simulation
npm run build      # rebuilds the bank, then the PWA into dist/
```

## 8. Status at v0.1.0 and known gaps
- Verified: bank validates (5,048 items), 28 tests pass (engine, worker, UI quest smoke test), production build succeeds.
- Not verified: Firebase sync and `firestore.rules` (never run against a real project), AI helper against live Gemini, real-device mobile layout.
- Unfinished: invite/join flow for a second parent.
- Dependencies: `npm audit` reports 11 transitive issues (firebase 10, wrangler 3, dev tooling). Decision: keep versions for now. To do: upgrade firebase (13.x) and wrangler (4.x) when sync can be tested. Do not use `npm audit fix --force`.
- Play screen has re-entrancy guards (answer and continue each fire once; finish runs once).

## 9. Learning XP rule (v0.2.0)
After a wrong answer the child can tap **Try a similar question** (a sibling item of the same skill, from `planRetry` in `engine.js`). A correct answer earns `XP_LEARN` plus the fix-it XP/coins and removes the item from the end-of-session fix-it round. A wrong check-in earns nothing and the item stays in the fix-it round. Reading the explanation alone earns no XP, except when no sibling item exists. Wrong answers still never cost points.

## 10. Cloud sync (v0.3.0)
- One family = one `households/{hid}` document plus `households/{hid}/children/{cid}` documents. All parents in `members` can read and write everything in the household (it is one family). No per-child access control in the cloud; the parent/child links in the app are for the UI.
- Sign in (Google or email) in Parent > Settings, or on the first-run screen ("Joining a family that already exists? Sign in or enter a family code"; also the path for a second parent with an invite code). A new device adopts the account's family. If the device already has a different family, the parent is asked which one to keep; nothing is replaced silently.
- A second parent signs in and enters an 8-character family code (created in Settings, valid 48 hours). Conflict policy: last writer wins per document. Removed children are deleted from the cloud via `removedChildren`.
- Parent and child PIN hashes (salted SHA-256) are stored in the household document. They are a convenience lock, not security. The Firestore rules are the security boundary.
- Tests: `npm run test:rules` starts the Firebase Auth and Firestore emulators (needs Java) and runs 13 rules tests and 3 end-to-end sync tests (two devices, invite join, conflict choice). It is not part of `npm test`.
- **The rules in `firestore.rules` changed in v0.3.0 and must be published** to the live project before sync works: `npx firebase-tools login`, then `npx firebase-tools deploy --only firestore:rules --project lumo-learn-d2d38` (or paste the file into Console > Firestore > Rules).
- Still untested: Google popup sign-in on real devices, offline edits followed by reconnect, and two devices playing the same child at once (last writer wins, so one session's progress can be lost).

## 11. Grades 3 and 4 (v0.4.0)
- Each child has a grade (3 or 4), set when the child is created and changeable any time in Parent > Family. Switching keeps XP, coins, buddy and streaks.
- **Difficulty is relative to the child's grade**, so one scale serves both: 1-3 below grade, 4-6 on grade level, 7-8 next grade, 9-10 challenging. Skill ratings start at 4.0 for everyone. This is why the grade-3 bank is separate rather than a filter on the grade-4 bank: a grade-3 "5" and a grade-4 "5" are different content.
- Banks: grade 4 = `public/bank/{math,reading,science,reasoning}.json` (unchanged ids); grade 3 = `public/bank/g3-*.json`. Grade-3 authored files are `src/data/authored/g3-*.json` (brief: `docs/item-authoring-brief-g3.md`). Grade-3 math is generated by `scripts/generators/grade3-math-a.mjs` and `-b.mjs`; grade-3 number series, number analogies, number puzzles and figure items reuse the grade-4 generators at their easier levels, shifted up two steps.
- The app loads only the bank for the grade of the child who is playing (`loadBank(grade)`), and keeps both cached offline once used.
- Quality gates are the same as grade 4: validator, code-computed answers, blind-solve audit (`scripts/make-audit-sets.mjs`, `scripts/audit-compare.mjs`), plus a check that each item suits a 3rd grader.
- Grade-3 audit: 1,700 items (all 1,380 authored plus a generated sample) answered blind. 9 apparent mismatches: 7 were mis-indexed answers from one reader (keys verified correct by hand), and 2 were ambiguous (rejected). Paired-text reading items were merged so both texts show together. 20 ambiguous items and 11 number-analogy items rejected. Final grade-3 bank: 3,631 items (math 1,862, reading 590, science 355, reasoning 824). Known limit: the solvers are the same model family as the authors, and a few generated number analogies may still admit more than one rule.
- Known limits: grade-3 items are original and aligned to CCSS/NGSS grade 3; there is no official grade-3 ALP benchmark behind them. Grade-3 picture-based items come only from the figure generators (matrices and sequences).

## 12. Children's own devices (v0.5.0)

- A parent makes a **single-use code for one child**, valid **2 hours** (Parent > Family > Your own device). The child enters it on their device. No email, no password.
- The device signs in to Firebase **anonymously** and registers itself at `households/{hid}/kids/{uid}`. It can then: read its own child profile, update only `progress` of it, read the reward list and settings (`shared/info`, which holds no names or PINs), and file reward requests (`requests/{id}`, always `pending`).
- It cannot read the household document, the parents, other children, or change settings. A child code cannot be used to join as a parent (the join rule requires a parent invite).
- Rewards: a request deducts the coins at once; the parent approves or declines in Approvals; a decline refunds the coins on the child's device.
- A parent can remove a device. Firestore does not re-check an open connection, so the removed device is cut off and wiped the next time it saves or the app starts.
- The device keeps working offline and syncs when back online (same last-writer-wins rule as before, per document).
- Needs: Anonymous sign-in switched on in the Firebase console, and the updated `firestore.rules` published. Tests: `npm run test:rules` (21 rules tests including 8 for child devices, plus an end-to-end test with a parent and a child device).

## 13. More to collect (v0.6.0)

- **Evolutions:** 5 stages. Stage 3 at level 12 picks the form from the strongest subject (as before). Stage 4 "Radiant" at level 16 and stage 5 "Legend" at level 22 keep that form and add a glow, a star crest and (stage 5) rays and orbiting stars; each species also gets bigger wings, ears, crests or an extra tail. Thresholds are in `EVOLVE_AT` (src/shared/points.js). Children already past those levels evolve at their next finished session.
- **Buddy items:** 45 new items (75 total) across hats, faces, necks, backs, held items, scenes and auras. Prices and unlocks in src/shared/creature-data.js; artwork is original SVG in src/app/Buddy.jsx. A test checks every item has artwork and every "earn it" item points to a real badge.
- **Badges:** 50 in total (31 new), computed from existing progress data, so existing children earn the ones they have already qualified for at their next finished session.

## 14. Question bank growth (v0.6.1)

- 10 new authored files (about 1,290 items) aimed at the thinnest areas: grade 4 reading (reading-e, -f), science (science-e, -f), verbal reasoning (reasoning-verbal-b) and conceptual math (math-conceptual-b); grade 3 science (g3-science-e, -f), reading (g3-reading-f) and verbal reasoning (g3-reasoning-c).
- All 1,288 were solved blind by fresh readers (no keys). 7 apparent mismatches, all checked by hand: the keys were right and the readers slipped (five were consecutive items, the usual sign of a misaligned reader). 22 items with a defensible second answer were rejected (src/data/rejected.json).
- Totals after rejections: grade 4 = 5,848 (math 2,825, reading 848, science 862, reasoning 1,313); grade 3 = 4,097 (math 1,862, reading 718, science 590, reasoning 927).
- Same limits as before: difficulty is by design, not calibrated on children, and the solvers are the same model family as the authors.

## 15. Resume and Back button (v0.7.0)
- A quiz in progress is saved on the device only (localStorage `lumo:resume:<childId>`, never synced). Answers are already counted when given, so the snapshot only stores position (main round, check-in question, fix-it round). It is used only for the same child, same practice type, same day and under 3 hours old; it is cleared when the quiz finishes or the child stops with no answers. Logic in `src/shared/resume.js`.
- The Parent area tab is part of the URL (`#/parent/approvals`), so Back and Forward walk through tabs. A parent signed in is never left on a non-parent URL.

## 16. Parent-set daily coin cap (v0.8.0)
- `settings.dailyCoinCap` (default 80, one value for the whole family, shared with linked child devices through `shared/info`). Clamped to 20–150 in `src/shared/points.js`, so coins always stay capped. XP is not capped.
