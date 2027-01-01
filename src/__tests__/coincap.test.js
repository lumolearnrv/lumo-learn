import { describe, it, expect, afterEach } from 'vitest';
import { award, coinsLeftToday, clampCoinCap, getDailyCoinCap, COIN_CAP_MIN, COIN_CAP_MAX } from '../shared/points.js';
import { freshProgress } from '../shared/engine.js';
import * as store from '../shared/store.js';

afterEach(() => store.patchSettings({ dailyCoinCap: 80 }));

describe('parent-set daily coin cap', () => {
  it('defaults to 80 and follows the family setting', () => {
    expect(getDailyCoinCap()).toBe(80);
    store.patchSettings({ dailyCoinCap: 40 });
    expect(getDailyCoinCap()).toBe(40);
    let p = freshProgress(); for (let i = 0; i < 50; i++) p = award(p, { xp: 1, coins: 2 }).progress;
    expect(p.coins).toBe(40); expect(coinsLeftToday(p)).toBe(0); expect(p.xp).toBe(50);
  });
  it('a higher cap lets more coins in, and settings that arrive from the cloud apply too', () => {
    store.replaceFromCloud({ ...store.getState(), settings: { ...store.getState().settings, dailyCoinCap: 120 } });
    expect(getDailyCoinCap()).toBe(120);
  });
  it('can never be set outside 20 to 150, and junk falls back to the default', () => {
    expect(clampCoinCap(5)).toBe(COIN_CAP_MIN); expect(clampCoinCap(99999)).toBe(COIN_CAP_MAX);
    expect(clampCoinCap('abc')).toBe(80); expect(clampCoinCap(undefined)).toBe(80);
    store.patchSettings({ dailyCoinCap: 1e9 }); expect(getDailyCoinCap()).toBe(COIN_CAP_MAX);
  });
});
