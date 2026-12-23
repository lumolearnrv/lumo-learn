import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIM_IDS, SKILL_IDS } from '../shared/taxonomy.js';
import { indexBank, buildSession, gradeLabel } from '../shared/adaptive.js';
import { freshProgress } from '../shared/engine.js';
import { bankFile, normGrade } from '../shared/bank.js';
import { setClock } from '../shared/time.js';

const bankDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/bank');
const load = (pre) => indexBank(Object.fromEntries(DIM_IDS.map((d) => [d, JSON.parse(fs.readFileSync(path.join(bankDir, `${pre}${d}.json`), 'utf8'))])));
let g3, g4;
beforeAll(() => { g3 = load('g3-'); g4 = load(''); });
beforeEach(() => setClock(() => new Date(2026, 11, 22, 10, 0, 0)));

describe('grade helpers', () => {
  it('maps grades to bank files and clamps unknown grades to 4', () => {
    expect(bankFile(3, 'math')).toBe('g3-math.json'); expect(bankFile(4, 'math')).toBe('math.json');
    expect(normGrade(3)).toBe(3); expect(normGrade('3')).toBe(3); expect(normGrade(undefined)).toBe(4); expect(normGrade(9)).toBe(4);
  });
  it('labels ratings relative to the child’s grade', () => {
    expect(gradeLabel(5, 3)).toBe('Grade 3 level'); expect(gradeLabel(5, 4)).toBe('Grade 4 level');
    expect(gradeLabel(6.5, 3)).toBe('Grade 4 level'); expect(gradeLabel(3, 3)).toBe('Approaching grade 3');
  });
});

describe('grade 3 bank', () => {
  it('is large and valid', () => {
    const all = Object.values(g3.byId);
    expect(all.length).toBeGreaterThan(3000);
    for (const it of all) {
      expect(it.choices).toHaveLength(4); expect(it.answer).toBeGreaterThanOrEqual(0); expect(it.answer).toBeLessThan(4);
      expect(it.notes).toHaveLength(4); expect(it.notes[it.answer] || '').toBe(''); expect(it.rationale.length).toBeGreaterThan(15);
      expect(it.diff).toBeGreaterThanOrEqual(1); expect(it.diff).toBeLessThanOrEqual(10);
      if (it.passage) expect(g3.passages[it.passage]).toBeTruthy();
    }
  });
  it('shares no ids with the grade 4 bank', () => {
    for (const id of Object.keys(g3.byId)) expect(g4.byId[id], id).toBeUndefined();
  });
  it('covers every skill across a wide difficulty range', () => {
    for (const s of SKILL_IDS) {
      const items = g3.bySkill[s] || [];
      expect(items.length, s).toBeGreaterThanOrEqual(25);
      const diffs = items.map((i) => i.diff);
      expect(Math.max(...diffs) - Math.min(...diffs), s).toBeGreaterThanOrEqual(5);
    }
  });
  it('has few items at the extremes only because the scale is relative to the grade', () => {
    const on = Object.values(g3.byId).filter((i) => i.diff >= 3 && i.diff <= 7).length;
    expect(on / Object.keys(g3.byId).length).toBeGreaterThan(0.5);
  });
  it('answer positions are balanced', () => {
    const pos = [0, 0, 0, 0]; Object.values(g3.byId).forEach((i) => pos[i.answer]++);
    const total = pos.reduce((a, b) => a + b); pos.forEach((n) => expect(n / total).toBeGreaterThan(0.2));
  });
  it('builds balanced sessions for a grade 3 child in every subject', () => {
    const p = freshProgress('fenn');
    for (const dims of [undefined, ['math'], ['reading'], ['science'], ['reasoning']]) {
      const items = buildSession(g3, p, { size: 12, dims });
      expect(items.length).toBe(12);
      if (dims) items.forEach((i) => expect(i.dim).toBe(dims[0]));
    }
    const mixed = buildSession(g3, p, { size: 12 });
    expect(new Set(mixed.map((i) => i.dim)).size).toBe(4);
  });
});
