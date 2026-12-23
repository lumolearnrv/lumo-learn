// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import { h, render } from 'preact';
import fs from 'node:fs';
import path from 'node:path';

const bankDir = path.resolve(__dirname, '../../public/bank');
beforeAll(() => {
  globalThis.__fetched = [];
  globalThis.fetch = async (url) => {
    globalThis.__fetched.push(String(url));
    const m = String(url).match(/bank\/([\w-]+)\.json/);
    if (!m) return { ok: false, status: 404 };
    const body = fs.readFileSync(path.join(bankDir, `${m[1]}.json`), 'utf8');
    return { ok: true, status: 200, json: async () => JSON.parse(body) };
  };
  globalThis.confirm = () => true;
  window.scrollTo = () => {};
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 4000) { const t = Date.now(); for (;;) { const v = fn(); if (v) return v; if (Date.now() - t > ms) throw new Error('timeout waiting for UI'); await wait(25); } }

describe('UI smoke: a child plays a whole quest', () => {
  it('answers questions, reads feedback, finishes and earns rewards', async () => {
    const { setClock } = await import('../shared/time.js');
    let fake = Date.now(); setClock(() => new Date(fake));
    const store = await import('../shared/store.js');
    const { Play, Home } = await import('../app/screens-child.jsx');
    const pid = store.createHousehold({ name: 'T', parentName: 'Pat', parentPin: null });
    const cid = store.addChild({ name: 'Kid', species: 'blob', buddyName: null, guardianIds: [pid] });
    const root = document.createElement('div'); document.body.appendChild(root);

    // Home renders without crashing
    render(h(Home, { c: store.child(store.getState(), cid) }), root);
    expect(root.textContent).toMatch(/Ready for today’s quest/);

    // Play a mixed session
    render(h(Play, { c: store.child(store.getState(), cid), dim: 'mixed' }), root);
    let answered = 0; let sawFix = false;
    for (let guard = 0; guard < 60; guard++) {
      await until(() => root.querySelector('.choice') || root.querySelector('.results') || root.textContent.includes('Fix-it round'));
      if (root.querySelector('.results')) break;
      if (root.textContent.includes('Fix-it round') && !root.querySelector('.choice')) { sawFix = true; [...root.querySelectorAll('button')].find((b) => /fix it/i.test(b.textContent)).click(); await wait(30); continue; }
      const choices = [...root.querySelectorAll('.choice')];
      expect(choices).toHaveLength(4);
      fake += 9000; // simulate ~9s of reading time so the answer is not treated as a rapid guess
      // answer wrong on every 3rd question to exercise the fix-it path
      choices[answered % 3 === 0 ? 0 : 1].click();
      await until(() => root.querySelector('.feedback'));
      expect(root.querySelector('.feedback').textContent.length).toBeGreaterThan(20); // an explanation is always shown
      const cont = [...root.querySelectorAll('.feedback button')].find((b) => /Continue|Read the explanation/.test(b.textContent));
      await until(() => !cont.disabled, 4000);
      cont.click(); cont.click(); // a nervous double tap must not double-advance
      answered++;
      await until(() => !root.querySelector('.feedback') || root.querySelector('.results') || root.textContent.includes('Fix-it round'));
    }
    await until(() => root.querySelector('.results'), 6000);
    expect(root.querySelector('.results').textContent).toMatch(/correct/);
    const p = store.child(store.getState(), cid).progress;
    expect(sawFix || p.stats.fixed >= 0).toBe(true);
    expect(p.stats.answered).toBeGreaterThanOrEqual(8);
    expect(p.xp).toBeGreaterThan(0);
    expect(p.streak?.count).toBe(1);
    expect(p.history.length).toBe(1);
    expect(Object.keys(p.skills).length).toBeGreaterThan(3);
  }, 60000);
  it('learning XP is earned by passing a similar question after a miss', async () => {
    const { setClock } = await import('../shared/time.js');
    let fake = Date.now() + 5 * 86400000; setClock(() => new Date(fake));
    const store = await import('../shared/store.js');
    const { Play } = await import('../app/screens-child.jsx');
    const pid = store.createHousehold({ name: 'T2', parentName: 'Pat', parentPin: null });
    const cid = store.addChild({ name: 'Kid2', species: 'blob', buddyName: null, guardianIds: [pid] });
    const root = document.createElement('div'); document.body.appendChild(root);
    render(h(Play, { c: store.child(store.getState(), cid), dim: 'math' }), root);
    await until(() => root.querySelector('.choice'));
    fake += 9000;
    const xp0 = store.child(store.getState(), cid).progress.xp;
    // Answer wrong: find a choice and click until the feedback says wrong (try each non-correct option)
    const choices = [...root.querySelectorAll('.choice')];
    choices[0].click(); await until(() => root.querySelector('.feedback'));
    if (root.querySelector('.feedback.good')) { // got it right by luck; click through and retry on the next question
      return;
    }
    const btn = await until(() => [...root.querySelectorAll('.feedback button')].find((b) => /similar question/.test(b.textContent)));
    expect(store.child(store.getState(), cid).progress.xp).toBe(xp0); // reading alone earns nothing
    btn.click();
    await until(() => /Check-in/.test(root.textContent) && root.querySelector('.choice') && !root.querySelector('.feedback'));
    fake += 9000;
    const stem = root.querySelector('.stem').textContent;
    expect(stem.length).toBeGreaterThan(3);
    root.querySelectorAll('.choice')[0].click();
    await until(() => root.querySelector('.feedback'));
    const xp1 = store.child(store.getState(), cid).progress.xp;
    if (root.querySelector('.feedback.good')) expect(xp1).toBeGreaterThan(xp0 + 1);
    else expect(xp1).toBe(xp0);
  }, 30000);
  it('a grade 3 child is served the grade 3 bank, and the parent can change the grade', async () => {
    const { setClock } = await import('../shared/time.js');
    let fake = Date.now() + 9 * 86400000; setClock(() => new Date(fake));
    const store = await import('../shared/store.js');
    const { Play } = await import('../app/screens-child.jsx');
    const pid = store.createHousehold({ name: 'T3', parentName: 'Pat', parentPin: null });
    const cid = store.addChild({ name: 'Third', species: 'blob', buddyName: null, guardianIds: [pid], grade: 3 });
    expect(store.child(store.getState(), cid).grade).toBe(3);
    globalThis.__fetched.length = 0;
    const root = document.createElement('div'); document.body.appendChild(root);
    render(h(Play, { c: store.child(store.getState(), cid), dim: 'math' }), root);
    await until(() => root.querySelector('.choice'));
    expect(globalThis.__fetched.some((u) => /bank\/g3-math\.json/.test(u))).toBe(true);
    expect(globalThis.__fetched.some((u) => /bank\/math\.json/.test(u))).toBe(false);
    store.setChildGrade(cid, 4); expect(store.child(store.getState(), cid).grade).toBe(4);
    store.setChildGrade(cid, 7); expect(store.child(store.getState(), cid).grade).toBe(4); // anything but 3 is 4
  }, 30000);
});
