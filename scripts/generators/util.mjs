// Seeded RNG + helpers shared by all generators. Deterministic: same seed => same bank.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeR(seed) {
  const r = rng(seed);
  const R = {
    r,
    int: (a, b) => a + Math.floor(r() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(r() * arr.length)],
    chance: (p) => r() < p,
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
  };
  return R;
}

export const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString('en-US') : String(n));
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;

export const NAMES = ['Ava', 'Ben', 'Carlos', 'Dana', 'Eli', 'Fatima', 'Gabe', 'Hana', 'Ivan', 'Jada', 'Kai', 'Lena', 'Mateo', 'Nia', 'Omar', 'Priya', 'Quinn', 'Rosa', 'Sam', 'Tara', 'Uma', 'Vik', 'Wren', 'Xavier', 'Yara', 'Zane', 'Maya', 'Leo', 'Ines', 'Theo'];

/**
 * Build an item. `wrongs` = [{t: 'text', n: 'why it is wrong'}] in any order; the first 3 distinct
 * valid ones are used. Returns null if there are not enough distinct wrongs.
 */
export function makeItem(R, { skill, diff, stem, correct, wrongs, rationale, time = 40, tags = [], figure }) {
  const correctT = String(correct);
  const used = new Set([correctT.trim().toLowerCase()]);
  const picked = [];
  for (const w of R.shuffle(wrongs)) {
    const t = String(w.t);
    const k = t.trim().toLowerCase();
    if (!t || used.has(k)) continue;
    used.add(k); picked.push({ t, n: w.n });
    if (picked.length === 3) break;
  }
  if (picked.length < 3) return null;
  const pos = R.int(0, 3);
  const choices = [];
  const notes = [];
  let wi = 0;
  for (let i = 0; i < 4; i++) {
    if (i === pos) { choices.push(correctT); notes.push(''); }
    else { choices.push(picked[wi].t); notes.push(picked[wi].n); wi++; }
  }
  const it = { skill, diff: Math.max(1, Math.min(10, Math.round(diff))), stem, choices, answer: pos, rationale, notes, time, tags: ['generated', ...tags] };
  if (figure) it.figure = figure;
  return it;
}

/** Same as makeItem but choices are SVG strings (nonverbal). */
export function makeSvgItem(R, { skill, diff, stem, figure, correctSvg, wrongSvgs, rationale, noteFor, time = 50, tags = [] }) {
  const seen = new Set([correctSvg]);
  const wr = [];
  for (const w of R.shuffle(wrongSvgs)) {
    if (seen.has(w.svg)) continue;
    seen.add(w.svg); wr.push(w);
    if (wr.length === 3) break;
  }
  if (wr.length < 3) return null;
  const pos = R.int(0, 3);
  const choices = []; const notes = []; let wi = 0;
  for (let i = 0; i < 4; i++) {
    if (i === pos) { choices.push({ svg: correctSvg }); notes.push(''); }
    else { choices.push({ svg: wr[wi].svg }); notes.push(wr[wi].note); wi++; }
  }
  return { skill, diff: Math.max(1, Math.min(10, Math.round(diff))), stem, figure, choices, answer: pos, rationale, notes, time, tags: ['generated', ...tags] };
}

/** Drive a generator to produce `count` unique items, spreading difficulty across `range`. */
export function produce(gen, { R, skill, count, range = [1, 10], maxTry = count * 40 }) {
  const out = []; const seen = new Set();
  const [lo, hi] = range; let tries = 0;
  while (out.length < count && tries < maxTry) {
    tries++;
    const d = lo + (out.length % (hi - lo + 1)) + (R.chance(0.35) ? 0 : 0);
    let it;
    try { it = gen(R, Math.min(hi, d)); } catch (e) { throw new Error(`${skill} generator crashed: ${e.stack}`); }
    if (!it) continue;
    it.skill = it.skill || skill;
    const key = it.stem + '|' + it.choices.map((c) => (typeof c === 'string' ? c : c.svg)).join('|');
    const stemKey = it.stem + (it.figure || '');
    if (seen.has(key) || seen.has(stemKey)) continue;
    seen.add(key); seen.add(stemKey);
    out.push(it);
  }
  return out;
}
