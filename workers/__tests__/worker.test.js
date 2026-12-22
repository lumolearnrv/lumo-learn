import { describe, it, expect } from 'vitest';
import worker, { sanitize, buildPrompt } from '../src/index.js';

describe('helper worker', () => {
  const good = { stem: 'What is 2 + 2?', choices: ['3', '4', '5', '6'], correct: 1, chosen: 0, rationale: '2 + 2 = 4', skill: 'math.add-sub', name: 'LEAK', email: 'x@y.z' };
  it('keeps only whitelisted fields (no personal data can pass through)', () => {
    const q = sanitize(good);
    expect(q).toBeTruthy(); expect(JSON.stringify(q)).not.toMatch(/LEAK|x@y\.z/);
    expect(buildPrompt(q)).toMatch(/Correct answer: B/);
  });
  it('rejects malformed input', () => {
    expect(sanitize({ stem: 'x', choices: ['a'], correct: 0 })).toBeNull();
    expect(sanitize({ stem: 'x', choices: ['a', 'b', 'c', 'd'], correct: 9 })).toBeNull();
    expect(sanitize(null)).toBeNull();
  });
  it('enforces origin lock and method', async () => {
    const env = { ALLOWED_ORIGIN: 'https://fam.example', GEMINI_API_KEY: 'k' };
    let r = await worker.fetch(new Request('https://w/explain', { method: 'POST', headers: { origin: 'https://evil.example' }, body: JSON.stringify(good) }), env);
    expect(r.status).toBe(403);
    r = await worker.fetch(new Request('https://w/explain', { method: 'GET', headers: { origin: 'https://fam.example' } }), env);
    expect(r.status).toBe(404);
    r = await worker.fetch(new Request('https://w/explain', { method: 'POST', headers: { origin: 'https://fam.example' }, body: JSON.stringify({ stem: 'x' }) }), env);
    expect(r.status).toBe(400);
  });
  it('is inert without a key', async () => {
    const r = await worker.fetch(new Request('https://w/explain', { method: 'POST', body: JSON.stringify(good) }), {});
    expect(r.status).toBe(503);
  });
});
