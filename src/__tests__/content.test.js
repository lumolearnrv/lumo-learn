import { describe, it, expect } from 'vitest';
import { ACCESSORIES, SLOTS, SPECIES } from '../shared/creature-data.js';
import { BADGES, EVOLVE_AT, MAX_STAGE, stageForLevel, xpForLevel } from '../shared/points.js';
import { checkEvolution, freshProgress } from '../shared/engine.js';
import { hasArt } from '../app/Buddy.jsx';

describe('evolution stages', () => {
  it('has 5 stages with names for every species', () => {
    expect(MAX_STAGE).toBe(5);
    for (const s of Object.values(SPECIES)) expect(s.stages).toHaveLength(5);
    expect(stageForLevel(15)).toBe(3); expect(stageForLevel(EVOLVE_AT[4])).toBe(4); expect(stageForLevel(EVOLVE_AT[5])).toBe(5);
  });
  it('a stage-3 buddy evolves to 4 then 5 and keeps its form', () => {
    let p = freshProgress('fenn'); p.xp = xpForLevel(12); p = checkEvolution(p).progress; const form = p.buddy.form;
    expect(p.buddy.stage).toBe(3); expect(form).toBeTruthy();
    p.xp = xpForLevel(EVOLVE_AT[4]); const r4 = checkEvolution(p); expect(r4.progress.buddy.stage).toBe(4); expect(r4.evolved).toBe(4);
    r4.progress.xp = xpForLevel(EVOLVE_AT[5]); const r5 = checkEvolution(r4.progress); expect(r5.progress.buddy.stage).toBe(5); expect(r5.progress.buddy.form).toBe(form);
  });
});

describe('badges and accessories', () => {
  it('badge ids are unique and every earn-it accessory points at a real badge', () => {
    const ids = BADGES.map((b) => b.id); expect(new Set(ids).size).toBe(ids.length);
    for (const a of ACCESSORIES) if (a.unlock?.badge) expect(ids, a.id).toContain(a.unlock.badge);
  });
  it('accessory ids are unique, in a known slot, and have artwork', () => {
    const ids = ACCESSORIES.map((a) => a.id); expect(new Set(ids).size).toBe(ids.length);
    const slots = SLOTS.map((s) => s.id);
    for (const a of ACCESSORIES) { expect(slots, a.id).toContain(a.slot); expect(hasArt(a.id, a.slot), 'art for ' + a.id).toBe(true); }
  });
  it('every badge test runs on a fresh profile without throwing and earns nothing', () => {
    const p = freshProgress('fenn'); const dims = { math: 4, reading: 4, science: 4, reasoning: 4 };
    for (const b of BADGES) expect(b.test(p, dims), b.id).toBeFalsy();
  });
});
