import { describe, it, expect, beforeEach } from 'vitest';
import { saveResume, loadResume, clearResume, stepAfter, RESUME_MAX_AGE_MS } from '../shared/resume.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const index = { byId: { a: 1, b: 2, c: 3, f1: 4 } };
const sess = { items: ['a', 'b', 'c'], answers: [], fix: [] };

beforeEach(() => { globalThis.localStorage = mem(); });

describe('quiz resume', () => {
  it('restores a saved position for the same child, practice type and day', () => {
    const t = Date.now(); saveResume('k1', { dim: 'mixed', sess, pos: 1, fix: null, retry: null, phase: 'ask' }, t);
    expect(loadResume('k1', { dim: 'mixed', index, now: t + 1000 }).pos).toBe(1);
  });
  it('ignores another practice type, another child, old or broken snapshots', () => {
    const t = Date.now(); saveResume('k1', { dim: 'math', sess, pos: 0, phase: 'ask' }, t);
    expect(loadResume('k1', { dim: 'mixed', index, now: t })).toBeNull();
    saveResume('k1', { dim: 'mixed', sess, pos: 0, phase: 'ask' }, t);
    expect(loadResume('k2', { dim: 'mixed', index, now: t })).toBeNull();
    expect(loadResume('k1', { dim: 'mixed', index, now: t + RESUME_MAX_AGE_MS + 1 })).toBeNull();
    saveResume('k1', { dim: 'mixed', sess: { ...sess, items: ['a', 'gone'] }, pos: 0, phase: 'ask' }, t);
    expect(loadResume('k1', { dim: 'mixed', index, now: t })).toBeNull();
  });
  it('clear removes it', () => {
    const t = Date.now(); saveResume('k1', { dim: 'mixed', sess, pos: 0, phase: 'ask' }, t); clearResume('k1');
    expect(loadResume('k1', { dim: 'mixed', index, now: t })).toBeNull();
  });
  it('steps forward after an answered question', () => {
    const none = () => [];
    expect(stepAfter({ sess, pos: 0, fix: null, retry: null }, none)).toEqual({ pos: 1, fix: null, phase: 'ask' });
    expect(stepAfter({ sess, pos: 2, fix: null, retry: null }, none)).toEqual({ done: true });
    expect(stepAfter({ sess: { ...sess, fix: ['a'] }, pos: 2, fix: null, retry: null }, () => [{ id: 'f1' }]).phase).toBe('fixintro');
    const fix = { list: [{ id: 'f1' }, { id: 'f1' }], i: 0 };
    expect(stepAfter({ sess, pos: 2, fix, retry: null }, none).fix.i).toBe(1);
    expect(stepAfter({ sess, pos: 2, fix: { ...fix, i: 1 }, retry: null }, none)).toEqual({ done: true });
    expect(stepAfter({ sess, pos: 0, fix: null, retry: { id: 'x' } }, none).pos).toBe(1); // a check-in question rejoins the main round
  });
});
