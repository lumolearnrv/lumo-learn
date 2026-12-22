// CogAT-style quantitative reasoning generators (original items; answers computed by code).
import { makeItem, fmt } from './util.mjs';

function series(R, d) {
  const kinds = d <= 2 ? ['arith'] : d <= 4 ? ['arith', 'grow', 'dec'] : d <= 6 ? ['grow', 'geo', 'alt', 'dec', 'arith'] : d <= 8 ? ['geo', 'alt', 'fib', 'square', 'grow2', 'inter'] : ['fib', 'grow2', 'inter', 'alt2', 'square2'];
  const kind = R.pick(kinds);
  let s = [], rule = '', common = [];
  const len = 5;
  if (kind === 'arith') {
    const a = R.int(2, 30), df = R.int(2, 12); s = Array.from({ length: len + 1 }, (_, i) => a + i * df);
    rule = `The numbers go up by ${df} each time.`; common = [s[len - 1] + df * 2, s[len - 1] + 1, s[len - 1] - df];
  } else if (kind === 'dec') {
    const df = R.int(2, 9), a = R.int(df * 7, df * 7 + 30); s = Array.from({ length: len + 1 }, (_, i) => a - i * df);
    rule = `The numbers go down by ${df} each time.`; common = [s[len - 1] - df * 2, s[len - 1] + df, s[len - 1] - 1];
  } else if (kind === 'grow') {
    const a = R.int(1, 10), k = R.int(1, 3); s = [a]; for (let i = 1; i <= len; i++) s.push(s[i - 1] + k * i);
    const last = s[len - 1], dlast = s[len - 1] - s[len - 2];
    rule = `The amount added grows by ${k} each time: +${k}, +${2 * k}, +${3 * k}, ...`; common = [last + dlast, last + dlast + 2 * k, last + dlast + k + 1];
  } else if (kind === 'grow2') {
    const a = R.int(1, 8), k = R.int(2, 4), st = R.int(1, 3); s = [a]; let add = st; for (let i = 1; i <= len; i++) { s.push(s[i - 1] + add); add += k; }
    const last = s[len - 1], dlast = s[len - 1] - s[len - 2];
    rule = `The amount added starts at ${st} and goes up by ${k} each time.`; common = [last + dlast, last + dlast + 1, last + dlast + 2 * k];
  } else if (kind === 'geo') {
    const a = R.int(1, 5), r = R.pick([2, 3]); s = Array.from({ length: len + 1 }, (_, i) => a * r ** i);
    const last = s[len - 1]; rule = `Each number is ${r} times the one before it.`; common = [last + (s[len - 1] - s[len - 2]), last * (r + 1), last + r];
  } else if (kind === 'alt') {
    const a = R.int(2, 9), x = R.int(2, 6), r = 2; s = [a]; for (let i = 1; i <= len; i++) s.push(i % 2 ? s[i - 1] + x : s[i - 1] * r);
    const last = s[len - 1]; rule = `The rule alternates: add ${x}, then multiply by 2, then add ${x}, then multiply by 2, ...`; common = [(len % 2 ? last * r : last + x) === s[len] ? last + x + x : (len % 2 ? last * r : last + x), last + x * 2, last * r + x];
  } else if (kind === 'alt2') {
    const a = R.int(3, 9), x = R.int(2, 6), y = R.int(1, x - 1); s = [a]; for (let i = 1; i <= len; i++) s.push(i % 2 ? s[i - 1] + x : s[i - 1] - y);
    const last = s[len - 1]; rule = `The rule alternates: add ${x}, then subtract ${y}, then add ${x}, then subtract ${y}, ...`; common = [last + x - y, last + x, last - y];
  } else if (kind === 'fib') {
    const a = R.int(1, 5), b = R.int(2, 7); s = [a, b]; for (let i = 2; i <= len; i++) s.push(s[i - 1] + s[i - 2]);
    const last = s[len - 1]; rule = 'Each number is the sum of the two numbers before it.'; common = [last + (s[len - 1] - s[len - 2]), last * 2, last + s[len - 3]];
  } else if (kind === 'square') {
    const a = R.int(1, 4); s = Array.from({ length: len + 1 }, (_, i) => (a + i) ** 2);
    const last = s[len - 1]; const dl = s[len - 1] - s[len - 2]; rule = 'These are square numbers (1 × 1, 2 × 2, 3 × 3, ...).'; common = [last + dl, last + dl + 1, last + dl + 3];
  } else if (kind === 'square2') {
    const a = R.int(1, 4), c = R.int(1, 5); s = Array.from({ length: len + 1 }, (_, i) => (a + i) ** 2 + c);
    const last = s[len - 1]; const dl = s[len - 1] - s[len - 2]; rule = `These are square numbers plus ${c} (${a * a}+${c}, ${(a + 1) ** 2}+${c}, ...).`; common = [last + dl, last + dl + 2, last + dl - 2];
  } else {
    const a = R.int(2, 9), b = R.int(30, 60), x = R.int(2, 5), y = R.int(2, 6);
    const A = Array.from({ length: 4 }, (_, i) => a + i * x), B = Array.from({ length: 4 }, (_, i) => b - i * y);
    s = []; for (let i = 0; i < 4; i++) { s.push(A[i], B[i]); }
    s = s.slice(0, 6); // next index 6 is A[3]
    const need = A[3]; s = s.slice(0, 6);
    rule = `Two patterns are mixed together: one goes up by ${x} and one goes down by ${y}, taking turns.`;
    const nxt = need; const last = s[5];
    const shown = s.slice(0, 6); const correct = nxt;
    return makeItem(R, {
      diff: d, time: 55, stem: `What number comes next in the series?\n${shown.join(', ')}, ?`, correct: String(correct),
      wrongs: [{ t: String(last - y), n: 'This continues the second pattern. The pattern that comes next is the one that goes up.' }, { t: String(shown[4] + x), n: 'That does not follow the pattern that is due next.' }, { t: String(correct + 1), n: 'Off by one.' }, { t: String(correct - x), n: 'That repeats an earlier number in the pattern.' }],
      rationale: rule + ` The next number belongs to the pattern going up by ${x}: ${shown[4]} + ${x} = ${correct}.`,
    });
  }
  const shown = s.slice(0, len); const correct = s[len];
  if (shown.some((x) => x > 5000) || correct > 5000 || correct < 0) return null;
  return makeItem(R, {
    diff: d, time: 40 + d * 3, stem: `What number comes next in the series?\n${shown.join(', ')}, ?`, correct: String(correct),
    wrongs: [
      ...common.map((c, i) => ({ t: String(c), n: i === 0 ? 'This applies the wrong step; look at how the gap or ratio between numbers changes.' : 'This does not fit the rule that connects the numbers.' })),
      { t: String(correct + 1), n: 'Off by one; check the rule on every pair of numbers.' },
      { t: String(correct - 1), n: 'Off by one; check the rule on every pair of numbers.' },
    ].filter((w) => Number(w.t) >= 0),
    rationale: `${rule} So the next number is ${fmt(correct)}.`,
  });
}

const RULES = [
  { n: (k) => `add ${k}`, f: (a, k) => a + k, mk: () => [2, 3, 4, 5, 6, 7, 8, 9, 10, 12] },
  { n: (k) => `multiply by ${k}`, f: (a, k) => a * k, mk: () => [2, 3, 4, 5, 6] },
  { n: (k) => `subtract ${k}`, f: (a, k) => a - k, mk: () => [1, 2, 3, 4, 5] },
  { n: () => 'multiply the number by itself (square it)', f: (a) => a * a, mk: () => [0] },
  { n: (k) => `double it, then add ${k}`, f: (a, k) => a * 2 + k, mk: () => [1, 2, 3, 4, 5] },
  { n: (k) => `multiply by ${k}, then subtract 1`, f: (a, k) => a * k - 1, mk: () => [2, 3, 4] },
  { n: (k) => `add ${k}, then double`, f: (a, k) => (a + k) * 2, mk: () => [1, 2, 3] },
];
function numAnalogy(R, d) {
  const pool = d <= 3 ? [0, 1] : d <= 6 ? [0, 1, 2, 3, 4] : [3, 4, 5, 6];
  const rule = RULES[R.pick(pool)]; const k = R.pick(rule.mk());
  const a = R.int(2, 9), c = R.int(2, 12); if (a === c) return null;
  const b = rule.f(a, k), ans = rule.f(c, k);
  if (b <= 0 || ans <= 0) return null;
  const alts = [c + (b - a), c * Math.round(b / a || 1), c * c, ans + 1, ans - 1, c + a, ans + k].filter((x) => x !== ans && x > 0);
  return makeItem(R, {
    diff: d, time: 45, stem: `${a} → ${b}  as  ${c} → ?\nFind the number that goes with ${c} in the same way.`, correct: String(ans),
    wrongs: alts.map((x) => ({ t: String(x), n: `This does not follow the rule. The rule that turns ${a} into ${b} is “${rule.n(k)}”, and applying it to ${c} gives ${ans}.` })),
    rationale: `Find what happens to ${a} to make ${b}: “${rule.n(k)}”. Do the same to ${c}: ${ans}.`,
  });
}

function relations(R, d) {
  const kind = R.pick(['odd', 'between', 'op', 'both', 'balance']);
  if (kind === 'odd') {
    const t = R.int(12, 72, 2); const target = R.pick([12, 16, 18, 20, 24, 30, 36, 48]);
    const fs = []; for (let a = 2; a <= target / 2; a++) if (target % a === 0) fs.push([a, target / a]);
    if (fs.length < 3) return null;
    const pick = R.shuffle(fs).slice(0, 3);
    const odd = [R.int(2, 9), R.int(2, 9)]; const oddV = odd[0] * odd[1]; if (oddV === target) return null;
    const exprs = pick.map(([a, b]) => `${a} × ${b}`);
    return makeItem(R, {
      diff: d + 1, time: 45, stem: `Three of these expressions equal ${target}. Which one does NOT?`, correct: `${odd[0]} × ${odd[1]}`,
      wrongs: exprs.map((e, i) => ({ t: e, n: `${e} = ${target}, so it does equal ${target}.` })),
      rationale: `Work out each: ${pick.map(([a, b]) => `${a} × ${b} = ${target}`).join('; ')}. But ${odd[0]} × ${odd[1]} = ${oddV}, which is not ${target}.`,
    });
  }
  if (kind === 'between') {
    const a = R.int(3, 9), b = R.int(3, 9), c = R.int(2, 9), e = R.int(3, 9);
    const lo = a * b, hi = c * e; if (hi - lo < 6) return null;
    const mid = Math.floor((lo + hi) / 2);
    return makeItem(R, {
      diff: d + 2, time: 55, stem: `Which number is greater than ${a} × ${b} but less than ${c} × ${e}?`, correct: String(mid),
      wrongs: [
        { t: String(lo - 1), n: `${lo - 1} is less than ${a} × ${b} (= ${lo}).` },
        { t: String(hi + 1), n: `${hi + 1} is greater than ${c} × ${e} (= ${hi}).` },
        { t: String(lo), n: `${lo} equals ${a} × ${b}; it must be GREATER than it.` },
        { t: String(hi), n: `${hi} equals ${c} × ${e}; it must be LESS than it.` },
      ],
      rationale: `${a} × ${b} = ${lo} and ${c} × ${e} = ${hi}. The number must be between ${lo} and ${hi}, so ${mid} works.`,
    });
  }
  if (kind === 'op') {
    const m = R.int(2, 5), a = R.int(2, 9), b = R.int(2, 9); const v = a * m + b;
    return makeItem(R, {
      diff: d + 2, time: 55, stem: `A new operation is defined: x ★ y = (x × ${m}) + y.\nWhat is ${a} ★ ${b}?`, correct: String(v),
      wrongs: [
        { t: String(b * m + a), n: 'The numbers were used in the wrong order. The rule multiplies the FIRST number.' },
        { t: String(a + b), n: `The × ${m} was left out.` },
        { t: String(a * (m + b)), n: `The ${m} should multiply only x, then y is added.` },
        { t: String(a * m * b), n: 'y is added, not multiplied.' },
      ],
      rationale: `Replace x with ${a} and y with ${b}: (${a} × ${m}) + ${b} = ${a * m} + ${b} = ${v}.`,
    });
  }
  if (kind === 'both') {
    const n = R.int(3, 15), k = R.int(2, 9), m = R.int(2, 5);
    return makeItem(R, {
      diff: d + 2, time: 55, stem: `Which number makes BOTH equations true?\n? + ${k} = ${n + k}\n? × ${m} = ${n * m}`, correct: String(n),
      wrongs: [
        { t: String(n + k), n: 'This is the number on the right of the first equation, not the missing number.' },
        { t: String(n * m), n: 'This is the number on the right of the second equation.' },
        { t: String(n + 1), n: 'This makes neither equation true.' },
        { t: String(n - 1), n: 'This makes neither equation true.' },
      ],
      rationale: `From ? + ${k} = ${n + k}: ? = ${n}. Check the second: ${n} × ${m} = ${n * m}. ✓`,
    });
  }
  const a = R.int(2, 9), b = R.int(2, 9), c = R.int(2, 9); const t = a * b + c;
  return makeItem(R, {
    diff: d + 1, time: 50, stem: `If ${a} × ${b} + ${c} = ? + ${c}, what number goes in the box?`, correct: String(a * b),
    wrongs: [
      { t: String(t), n: 'That is the whole left side. Both sides already have + ' + c + '.' },
      { t: String(a + b), n: 'The ×  was changed to +.' },
      { t: String(c), n: 'That is the number being added on both sides.' },
      { t: String(a * b + 1), n: 'Off by one.' },
    ],
    rationale: `Both sides add ${c}, so the other parts must be equal: ? = ${a} × ${b} = ${a * b}.`,
  });
}

export const QUANT_GENERATORS = {
  'reasoning.q-series': { gen: series, range: [1, 10], count: 260 },
  'reasoning.q-analogy': { gen: numAnalogy, range: [2, 9], count: 160 },
  'reasoning.q-relations': { gen: relations, range: [2, 9], count: 160 },
};
