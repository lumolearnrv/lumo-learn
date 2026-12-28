// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import { h, render } from 'preact';
import fs from 'node:fs';
import path from 'node:path';

const bankDir = path.resolve(__dirname, '../../public/bank');
beforeAll(() => {
  globalThis.fetch = async (url) => {
    const m = String(url).match(/bank\/([\w-]+)\.json/);
    if (!m) return { ok: false, status: 404 };
    const body = fs.readFileSync(path.join(bankDir, `${m[1]}.json`), 'utf8');
    return { ok: true, status: 200, json: async () => JSON.parse(body) };
  };
  globalThis.confirm = () => true; window.scrollTo = () => {};
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 4000) { const t = Date.now(); for (;;) { const v = fn(); if (v) return v; if (Date.now() - t > ms) throw new Error('timeout waiting for UI'); await wait(25); } }
const label = (root) => root.querySelector('.play-prog small')?.textContent;

describe('quiz resume in the real screen', () => {
  it('a reload in the middle of a quiz returns to the same question, and finishing clears it', async () => {
    const { setClock } = await import('../shared/time.js');
    let fake = Date.now() + 9 * 86400000; setClock(() => new Date(fake));
    const store = await import('../shared/store.js');
    const { Play } = await import('../app/screens-child.jsx');
    const pid = store.createHousehold({ name: 'R', parentName: 'Pat', parentPin: null });
    const cid = store.addChild({ name: 'Kid', species: 'blob', buddyName: null, guardianIds: [pid] });
    const kid = () => store.child(store.getState(), cid);
    const root = document.createElement('div'); document.body.appendChild(root);
    render(h(Play, { c: kid(), dim: 'mixed' }), root);
    for (let i = 0; i < 3; i++) {
      await until(() => root.querySelector('.choice'));
      fake += 9000; root.querySelectorAll('.choice')[0].click();
      await until(() => root.querySelector('.feedback'));
      const cont = [...root.querySelectorAll('.feedback button')].find((b) => /Continue|Read the explanation/.test(b.textContent));
      await until(() => !cont.disabled, 4000); cont.click();
      await until(() => !root.querySelector('.feedback'));
    }
    await until(() => root.querySelector('.choice'));
    const before = label(root); const answeredBefore = kid().progress.stats.answered;
    expect(before).not.toMatch(/^1 of/);
    render(null, root); // the reload: the screen is thrown away
    render(h(Play, { c: kid(), dim: 'mixed' }), root);
    await until(() => root.querySelector('.choice'));
    expect(label(root)).toBe(before);
    expect(kid().progress.stats.answered).toBe(answeredBefore); // nothing was counted twice
    expect(localStorage.getItem(`lumo:resume:${cid}`)).toBeTruthy();
    // stopping with answers finishes the quiz and clears the snapshot
    root.querySelector('.play-top button').click();
    await until(() => root.querySelector('.results'), 6000);
    expect(localStorage.getItem(`lumo:resume:${cid}`)).toBeNull();
  }, 60000);
});
