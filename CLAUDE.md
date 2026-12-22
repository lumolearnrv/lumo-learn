# Lumo Learn — Claude Code Rules

## Versioning (do this before committing user-visible changes)
1. `CHANGELOG[0].version` in `src/shared/changelog.js` is the source of truth. `package.json` `"version"` must match.
2. Semver: patch = fixes/copy/layout, minor = new features or notable UX, major = breaking or redesign.
3. Add a new entry at the TOP of `CHANGELOG` (newest first) with today's real date. Never copy a prior date.
4. Bump `package.json` in the same commit.

## Question bank rules (the most important part of this repo)
- The bank is **pre-generated and validated**. Never ship an item that has not passed `npm run bank:validate`.
- Items are original. Never copy or closely paraphrase real CogAT / NWEA / any published test items.
- Authored items live in `src/data/authored/*.json` (schema: `scripts/validate-bank.mjs`; authoring rules: `docs/item-authoring-brief.md`).
- Generated items come from seeded generators in `scripts/generators/` (math, quant, nonverbal). Answers must be computed by code.
- Run a blind-solve audit (fresh reader answers without the key; compare with `scripts/audit-compare.mjs`) after adding authored items. Add ids with ambiguity to `src/data/rejected.json`.
- `npm run bank` rebuilds `public/bank/*.json`. `npm run build` does this automatically.
- Skills/dimensions are defined only in `src/shared/taxonomy.js`.

## Product rules
- Child safety first: no ads, no third-party trackers, no chat, no leaderboards against other children, minimal data about the child.
- The AI helper never receives names, profile data or progress (see `workers/src/index.js`; covered by tests).
- Rewards design: XP never decreases and is never spent; coins are capped per day; wrong answers never cost points.
- Real-world rewards are requests that a parent approves. Limits live in `src/shared/rewards.js`.

## Engineering rules
- `src/shared/*` is pure logic and must stay UI-free and unit-tested (`npm test`).
- Local-first: the app must keep working with no Firebase and no Worker configured.
- Commit format: `<scope>: <short imperative description>`. Run `npm test` and `npm run build` before committing.
- Keep `docs/brief.md` in sync when a feature, assumption or data shape changes.
