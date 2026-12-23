// Grade 3 math generators, set A. Difficulty d (1-10) is RELATIVE TO GRADE 3:
// 1-3 = grade 2 / early grade 3, 4-6 = grade 3, 7-8 = grade 4 stretch, 9-10 = gifted 3rd grader.
// Every answer is computed by code; every wrong choice comes from a named student-error model.
// `skill` is not set here (the build assigns it).
import { fmt, gcd, NAMES, makeItem } from './util.mjs';

const P10 = (k) => 10 ** k;
const tw = (t, n) => ({ t: String(t), n });
const nw = (v, n) => (Number.isFinite(v) && v > 0 ? { t: fmt(v), n } : null);
const mk = (R, d, o) => makeItem(R, { diff: d, ...o, wrongs: o.wrongs.filter(Boolean) });
const two = (R) => { const a = R.pick(NAMES); let b = R.pick(NAMES); while (b === a) b = R.pick(NAMES); return [a, b]; };
const THINGS = ['stickers', 'pencils', 'marbles', 'seashells', 'stamps', 'beads', 'buttons', 'trading cards', 'crayons', 'coins'];
const BIGTHINGS = ['beads', 'buttons', 'stickers', 'stamps', 'marbles', 'tickets'];
const FOODS = ['pizza', 'sandwich', 'pie', 'ribbon', 'cake', 'paper strip'];
const digitsOf = (n) => String(n).split('').map(Number);
const fromDigits = (a) => Number(a.join(''));
const randN = (R, len) => R.int(P10(len - 1), P10(len) - 1);
const pn = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands', 'millions'];
const pnS = ['one', 'ten', 'hundred', 'thousand', 'ten-thousand'];
const rnd = (x, to) => Math.floor((x + to / 2) / to) * to;
const plural = (k, s) => `${k} ${s}${k === 1 ? '' : 's'}`;
const ord = (k) => ['', '1st', '2nd', '3rd'][k] || `${k}th`;
const lcm2 = (a, b) => (a / gcd(a, b)) * b;

// distinct digits, no leading zero; optional single zero somewhere after the first digit
function numDig(R, len, withZero) {
  const digs = R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len);
  if (withZero && len >= 3) digs[R.int(1, len - 1)] = 0;
  return digs;
}

// ============================================================================
// PLACE VALUE
// ============================================================================
function expandStr(n) {
  const s = String(n);
  return [...s].map((c, i) => (c === '0' ? null : Number(c) * P10(s.length - 1 - i))).filter((x) => x !== null);
}
function variants(R, base, count) {
  const set = new Set([base]);
  let g = 0;
  while (set.size < count && g++ < 300) {
    const s = String(base).split('');
    const i = R.int(0, s.length - 1);
    s[i] = String(R.int(i === 0 ? 1 : 0, 9));
    set.add(Number(s.join('')));
  }
  return [...set];
}
const firstDiff = (a, b) => { const x = String(a), y = String(b); let i = 0; while (i < x.length && x[i] === y[i]) i++; return i; };

function placeValue(R, d) {
  const kinds = ['digit', 'digitat', 'round', 'tenmore', 'compare', 'order', 'build', 'exp2std'];
  if (d >= 3) kinds.push('std2exp');
  if (d >= 6) kinds.push('tensin', 'whichround', 'whichround');
  if (d >= 4) kinds.push('round', 'tenmore');
  const kind = R.pick(kinds);
  const lenFor = (min = 3) => {
    let l;
    if (d <= 1) l = R.pick([2, 3]);
    else if (d <= 2) l = 3;
    else if (d <= 3) l = R.pick([3, 3, 3, 4]);
    else if (d <= 5) l = R.pick([3, 4, 4]);
    else if (d <= 6) l = 4;
    else if (d <= 8) l = R.pick([4, 4, 5]);
    else l = R.pick([4, 5, 5]);
    return Math.max(min, l);
  };
  const [who] = two(R);
  const things = R.pick(THINGS);

  if (kind === 'digit') {
    const len = lenFor(2);
    const digs = numDig(R, len, d >= 4 && R.chance(0.5));
    const n = fromDigits(digs);
    const idxs = digs.map((x, i) => i).filter((i) => digs[i] !== 0 && i < len - 1);
    const i = R.pick(idxs); const dg = digs[i]; const p = len - 1 - i; const val = dg * P10(p);
    return mk(R, d, {
      time: 25, stem: `What is the value of the digit ${dg} in ${fmt(n)}?`, correct: fmt(val),
      wrongs: [
        nw(dg, `That is just the digit by itself. Its value depends on its place: the ${dg} is in the ${pn[p]} place.`),
        nw(dg * P10(p + 1), `That is one place too far to the left. The ${dg} is in the ${pn[p]} place, not the ${pn[p + 1]} place.`),
        p > 1 ? nw(dg * P10(p - 1), `That is one place too far to the right. The ${dg} is in the ${pn[p]} place, not the ${pn[p - 1]} place.`) : null,
        nw(dg * P10(p + 2), 'Count the zeros carefully: there is one zero for each place to the right of the digit.'),
        p > 2 ? nw(dg * P10(p - 2), 'Count the zeros carefully: there is one zero for each place to the right of the digit.') : null,
      ],
      rationale: `The ${dg} is in the ${pn[p]} place, so its value is ${dg} × ${fmt(P10(p))} = ${fmt(val)}.`,
    });
  }
  if (kind === 'digitat') {
    const len = lenFor(3);
    const digs = numDig(R, len, d >= 5 && R.chance(0.4));
    const n = fromDigits(digs);
    const p = R.int(len >= 4 ? 0 : 1, len - 1); const i = len - 1 - p; const dg = digs[i];
    const wrongs = digs.map((x, j) => (j === i ? null : tw(x, `That is the digit in the ${pn[len - 1 - j]} place. The question asks about the ${pn[p]} place.`))).filter(Boolean);
    if (p > 0 && dg !== 0) wrongs.push(nw(dg * P10(p), `That is the VALUE of the digit. The question asks for the digit itself.`));
    return mk(R, d, {
      time: 25, stem: `In the number ${fmt(n)}, which digit is in the ${pn[p]} place?`, correct: String(dg), wrongs,
      rationale: `Name the places from the right: ones, tens, hundreds${len > 3 ? ', thousands' : ''}${len > 4 ? ', ten-thousands' : ''}. In ${fmt(n)}, the digit in the ${pn[p]} place is ${dg}.`,
    });
  }
  if (kind === 'round') {
    let to, len;
    if (d <= 2) { to = 10; len = d <= 1 ? 2 : R.pick([2, 3]); }
    else if (d <= 3) { to = R.pick([10, 100]); len = 3; }
    else if (d <= 5) { to = R.pick([10, 100, 100]); len = R.pick([3, 4]); }
    else if (d <= 6) { to = R.pick([10, 100]); len = 4; }
    else if (d <= 8) { to = R.pick([100, 1000, 1000]); len = R.pick([4, 5]); }
    else { to = R.pick([100, 1000, 1000]); len = R.pick([4, 5]); }
    if (P10(len - 1) < to) len = Math.log10(to) + 1;
    let n = randN(R, len);
    if (d >= 8 && R.chance(0.55)) {
      const k = R.int(Math.ceil(P10(len - 1) / to) + 1, Math.floor((P10(len) - 1) / to));
      n = k * to - R.int(1, to / 2); // just below a multiple: rounds up and may cross places (3,962 -> 4,000)
    } else if (d >= 5 && R.chance(0.2)) {
      n = Math.floor(n / to) * to + to / 2; // exactly halfway rounds up
      if (n >= P10(len)) n -= to;
    }
    const down = Math.floor(n / to) * to; const up = down + to; const c = rnd(n, to); const other = c === up ? down : up;
    const half = n - down >= to / 2;
    return mk(R, d, {
      time: 30, stem: `Round ${fmt(n)} to the nearest ${fmt(to)}.`, correct: fmt(c),
      wrongs: [
        nw(other || -1, `That rounds the wrong way. Look at the digit one place to the right of the ${pn[Math.log10(to)]} place: 5 or more rounds up, 4 or less rounds down.`),
        nw(rnd(n, to * 10), `That rounds to the nearest ${fmt(to * 10)}, not the nearest ${fmt(to)}.`),
        to >= 100 ? nw(rnd(n, to / 10), `That rounds to the nearest ${fmt(to / 10)}, not the nearest ${fmt(to)}.`) : nw(n, 'The number was not rounded at all.'),
        nw(c + to, 'That goes one step too far. Rounding picks the closest multiple, not the next one up.'),
        nw(c - to, 'That goes one step too far. Rounding picks the closest multiple, not the next one down.'),
      ],
      rationale: `${fmt(n)} is between ${fmt(down)} and ${fmt(up)}. The digit to the right of the ${pn[Math.log10(to)]} place tells which is closer: ${half ? `it is ${n - down === to / 2 ? 'exactly halfway, and halfway rounds up' : 'at least halfway, so it rounds up'}` : 'it is less than halfway, so it rounds down'} to ${fmt(c)}.`,
    });
  }
  if (kind === 'whichround') {
    const to = d <= 8 ? R.pick([10, 100]) : R.pick([100, 1000]);
    const T = to * R.int(to === 1000 ? 2 : 3, to === 1000 ? 8 : 40 / (to === 100 ? 1 : 1));
    const ok = T + R.int(-to / 2, to / 2 - 1);
    const lowFail = T - to / 2 - 1; const highTie = T + to / 2;
    return mk(R, d, {
      time: 35, stem: `Which number rounds to ${fmt(T)} when rounded to the nearest ${fmt(to)}?`, correct: fmt(ok),
      wrongs: [
        nw(highTie, `${fmt(highTie)} is exactly halfway between ${fmt(T)} and ${fmt(T + to)}, and halfway rounds UP to ${fmt(T + to)}.`),
        nw(highTie + R.int(1, to / 4), `That is more than halfway to the next multiple, so it rounds up to ${fmt(T + to)}.`),
        nw(lowFail, `That is just below the halfway point, so it is closer to ${fmt(T - to)} and rounds down to ${fmt(T - to)}.`),
        nw(lowFail - R.int(1, to / 4), `That is closer to ${fmt(T - to)}, so it rounds to ${fmt(T - to)}.`),
      ],
      rationale: `Numbers that round to ${fmt(T)} are from ${fmt(T - to / 2)} up to ${fmt(T + to / 2 - 1)}. ${fmt(ok)} is in that range.`,
    });
  }
  if (kind === 'tenmore') {
    const kOpts = d <= 3 ? [10, 10, 100] : d <= 6 ? [10, 100] : d <= 8 ? [10, 100, 1000] : [10, 100, 1000];
    const k = R.pick(kOpts); const p = Math.log10(k);
    const sign = R.chance(0.5) ? 1 : -1;
    const len = Math.max(lenFor(3), p + 2);
    const digs = numDig(R, len, false);
    if (d >= 6 && R.chance(0.55)) {
      const idx = len - 1 - p;
      digs[idx] = sign === 1 ? 9 : 0;
      if (d >= 9 && R.chance(0.6) && idx > 1) digs[idx - 1] = sign === 1 ? 9 : 0;
    }
    const n = fromDigits(digs); const c = n + sign * k;
    if (c <= 0) return null;
    const word = sign === 1 ? 'more' : 'less'; const t = digs.slice(); const ix = len - 1 - p; t[ix] = (t[ix] + sign + 10) % 10;
    return mk(R, d, {
      time: 25, stem: `What is ${fmt(k)} ${word} than ${fmt(n)}?`, correct: fmt(c),
      wrongs: [
        nw(n - sign * k, `That goes the wrong way. ${word === 'more' ? 'More means add' : 'Less means subtract'}.`),
        nw(n + sign * k * 10, `That changes the ${pn[p + 1]} place. ${fmt(k)} ${word} changes the ${pn[p]} place.`),
        p > 0 ? nw(n + sign * k / 10, `That changes the ${pn[p - 1]} place. ${fmt(k)} ${word} changes the ${pn[p]} place.`) : null,
        nw(fromDigits(t), `Only the ${pn[p]} digit was changed. When a place goes past 9 (or below 0), the next place must change too.`),
        nw(c + sign * k, `That is ${fmt(2 * k)} ${word}. Only ${fmt(k)} was asked for.`),
      ],
      rationale: `${fmt(k)} ${word} changes the ${pn[p]} place by 1 ${sign === 1 ? 'up' : 'down'}. ${fmt(n)} ${sign === 1 ? '+' : '−'} ${fmt(k)} = ${fmt(c)}.`,
    });
  }
  if (kind === 'compare') {
    const len = lenFor(2);
    const arr = variants(R, randN(R, len), 4);
    if (arr.length < 4) return null;
    const askBig = R.chance(0.5);
    const target = askBig ? Math.max(...arr) : Math.min(...arr);
    return mk(R, d, {
      time: 25, stem: `${who} counted ${things} in four jars. Which number is the ${askBig ? 'greatest' : 'least'}?`, correct: fmt(target),
      wrongs: arr.filter((x) => x !== target).map((x) => {
        const i = firstDiff(x, target);
        return tw(fmt(x), `Compare digit by digit from the left. The first difference is in the ${pn[String(x).length - 1 - i]} place, and ${fmt(x)} is ${askBig ? 'smaller' : 'larger'} there.`);
      }),
      rationale: `Compare from the left, place by place. The first place where the numbers are different decides, so the ${askBig ? 'greatest' : 'least'} number is ${fmt(target)}.`,
    });
  }
  if (kind === 'order') {
    const len = lenFor(2);
    const arr = variants(R, randN(R, len), 3);
    if (arr.length < 3) return null;
    const asc = R.chance(0.6);
    const sorted = arr.slice().sort((a, b) => (asc ? a - b : b - a));
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const key = (a) => a.map(fmt).join(', ');
    const wrongs = perms.map((p) => p.map((i) => arr[i])).filter((l) => key(l) !== key(sorted)).map((l) => {
      const isRev = key(l) === key(sorted.slice().reverse());
      return tw(key(l), isRev ? `That list goes the opposite way: it is in order from ${asc ? 'greatest to least' : 'least to greatest'}.` : 'Two of the numbers are in the wrong places. Compare each pair from the left, place by place.');
    });
    return mk(R, d, {
      time: 35, stem: `${who} wrote three numbers on cards. Which list shows the numbers in order from ${asc ? 'least to greatest' : 'greatest to least'}?`, correct: key(sorted), wrongs,
      rationale: `Compare the numbers from the left, place by place. In order from ${asc ? 'least to greatest' : 'greatest to least'}: ${key(sorted)}.`,
    });
  }
  if (kind === 'build') {
    const len = Math.min(lenFor(3), 4);
    const digs = numDig(R, len, len >= 4 && R.chance(0.55));
    const n = fromDigits(digs);
    const parts = digs.map((dg, i) => plural(dg, pnS[len - 1 - i]));
    const txt = parts.slice(0, -1).join(', ') + ', and ' + parts[len - 1];
    const rev = fromDigits(digs.slice().reverse());
    const swap = digs.slice(); [swap[len - 2], swap[len - 1]] = [swap[len - 1], swap[len - 2]];
    const noZero = fromDigits(digs.filter((x) => x !== 0));
    return mk(R, d, {
      time: 30, stem: `What number has ${txt}?`, correct: fmt(n),
      wrongs: [
        nw(rev, 'The digits are in reverse order. Write the biggest place first (on the left).'),
        nw(digs.reduce((a, b) => a + b, 0), 'That adds the digits. Each digit goes in its own place instead.'),
        nw(fromDigits(swap), 'The tens and ones digits are swapped.'),
        noZero !== n ? nw(noZero, 'A zero was left out. A zero holds a place so the other digits stay in the right places.') : nw(n * 10, 'There is one digit too many. Each place gets exactly one digit.'),
        nw(Number(digs.join('') + '0'), 'An extra zero was added, which makes the number ten times too big.'),
      ],
      rationale: `Write one digit for each place, biggest place on the left: ${digs.join('')}${digs.includes(0) ? ' (the 0 keeps its place)' : ''}. That is ${fmt(n)}.`,
    });
  }
  if (kind === 'exp2std') {
    const len = Math.min(lenFor(3), 5);
    const digs = numDig(R, len, len >= 4 && R.chance(0.6));
    const n = fromDigits(digs); const parts = expandStr(n);
    if (parts.length < 2) return null;
    const nz = digs.filter((x) => x !== 0);
    const sw = digs.slice(); const j = R.int(0, len - 2); [sw[j], sw[j + 1]] = [sw[j + 1], sw[j]];
    return mk(R, d, {
      time: 35, stem: `What number is ${parts.map(fmt).join(' + ')}?`, correct: fmt(n),
      wrongs: [
        nw(fromDigits(nz), 'The zero place was skipped. Put a 0 in any place that has no value so the digits keep their places.'),
        nw(Number(nz.join('').padEnd(len, '0')), 'The zeros were put at the end. Each digit belongs in the place its value shows.'),
        nw(n * 10, 'There is one zero too many, which makes the number ten times too big.'),
        fromDigits(sw) !== n ? nw(fromDigits(sw), 'Two digits were put in each other’s places. Match each part to its place.') : null,
        nw(parts.reduce((a, b) => a + b, 0) + P10(len - 1), 'The parts were not added correctly. Add the values of the parts.'),
      ],
      rationale: `Each part tells the value of one digit. Put each digit in its place and write 0 where there is no part: ${fmt(n)}.`,
    });
  }
  if (kind === 'std2exp') {
    const len = Math.min(lenFor(3), 5);
    const withZero = len >= 4 && R.chance(0.6);
    const digs = numDig(R, len, withZero);
    const n = fromDigits(digs); const parts = expandStr(n);
    if (parts.length < 3) return null;
    const f = (a) => a.map(fmt).join(' + ');
    const j = R.int(1, parts.length - 1);
    const shift = parts.map((v, i) => (i === j ? v * 10 : v));
    const shiftDown = parts.map((v, i) => (i === j && v >= 10 ? v / 10 : v));
    const sw = digs.slice(); const q = R.int(0, len - 2); [sw[q], sw[q + 1]] = [sw[q + 1], sw[q]];
    return mk(R, d, {
      time: 35, stem: `Which shows ${fmt(n)} in expanded form?`, correct: f(parts),
      wrongs: [
        tw(f(shift), 'One part has an extra zero, so a digit was put one place too far to the left.'),
        parts[j] >= 10 ? tw(f(shiftDown), 'One part is missing a zero, so a digit was put one place too far to the right.') : null,
        tw(digs.filter((x) => x !== 0).join(' + '), 'These are just the digits. Expanded form uses each digit’s value, like 400 instead of 4.'),
        fromDigits(sw) !== n ? tw(f(expandStr(fromDigits(sw))), `That is the expanded form of ${fmt(fromDigits(sw))}. Two digits were swapped.`) : null,
        tw(f(parts.slice(0, -1)), 'The last part (the ones place) is missing.'),
      ],
      rationale: `Write each digit with its place value, skipping any 0, and add: ${f(parts)} = ${fmt(n)}.`,
    });
  }
  // tensin
  const unit = R.pick([10, 100]);
  const k = unit === 10 ? R.int(12, d >= 8 ? 480 : 98) : R.int(12, 98);
  const n = k * unit;
  return mk(R, d, {
    time: 40, stem: `How many ${unit === 10 ? 'tens' : 'hundreds'} are in ${fmt(n)}?`, correct: fmt(k),
    wrongs: [
      nw(n, `That is the whole number. The question asks how many ${unit === 10 ? 'tens' : 'hundreds'} fit inside it.`),
      nw(k % 10, `That is only the digit in the ${unit === 10 ? 'tens' : 'hundreds'} place. Count ALL the ${unit === 10 ? 'tens' : 'hundreds'}, including the ones in higher places.`),
      nw(Math.floor(k / 10), `That counts the next bigger unit (${unit === 10 ? 'hundreds' : 'thousands'}), not the ${unit === 10 ? 'tens' : 'hundreds'}.`),
      nw(k * 10, `That counts smaller units (${unit === 10 ? 'ones' : 'tens'}), not ${unit === 10 ? 'tens' : 'hundreds'}.`),
    ],
    rationale: `${fmt(n)} ÷ ${unit} = ${fmt(k)}, so there are ${fmt(k)} ${unit === 10 ? 'tens' : 'hundreds'} in ${fmt(n)}. (For example, 340 is 34 tens.)`,
  });
}

// ============================================================================
// ADD / SUBTRACT
// ============================================================================
const carriesOf = (a, b) => { let c = 0, n = 0; while (a > 0 || b > 0) { const s = (a % 10) + (b % 10) + c; c = s >= 10 ? 1 : 0; n += c; a = Math.floor(a / 10); b = Math.floor(b / 10); } return n; };
const borrowsOf = (a, b) => { let br = 0, n = 0; while (a > 0 || b > 0) { const x = (a % 10) - br - (b % 10); br = x < 0 ? 1 : 0; n += br; a = Math.floor(a / 10); b = Math.floor(b / 10); } return n; };
const noCarry = (a, b) => { let out = '', i = 0; const A = String(a).split('').reverse(), B = String(b).split('').reverse(); const L = Math.max(A.length, B.length); for (; i < L; i++) out = String(((Number(A[i] || 0)) + (Number(B[i] || 0))) % 10) + out; return Number(out); };
const noBorrow = (a, b) => { let out = ''; const A = String(a).split('').reverse(), B = String(b).split('').reverse(); for (let i = 0; i < A.length; i++) out = String(Math.abs(Number(A[i]) - Number(B[i] || 0))) + out; return Number(out); };

function genAdd(R, d) {
  const S = {
    1: [2, 2, 99, 0, 0], 2: [2, 2, 199, 1, 1], 3: [3, 2, 999, 0, 1], 4: [3, 3, 999, 1, 1], 5: [3, 3, 999, 1, 2],
    6: [3, 3, 1000, 2, 3], 7: [4, 3, 9999, 1, 2], 8: [4, 4, 9999, 2, 3], 9: [4, 4, 10000, 3, 4], 10: [4, 4, 10000, 3, 4],
  }[d];
  let a, b;
  for (let t = 0; t < 400; t++) {
    a = randN(R, S[0]); b = randN(R, S[1]);
    const s = a + b; const c = carriesOf(a, b);
    if (s <= S[2] && c >= S[3] && c <= S[4]) break;
  }
  return [a, b];
}
function genSub(R, d) {
  const S = {
    1: [2, 1, 0, 0], 2: [2, 2, 1, 1], 3: [3, 2, 0, 1], 4: [3, 3, 1, 1], 5: [3, 3, 2, 2],
    6: [3, 3, 2, 2, true], 7: [4, 3, 1, 2], 8: [4, 4, 2, 3], 9: [4, 4, 3, 3, true], 10: [4, 4, 3, 3, true],
  }[d];
  let a, b;
  for (let t = 0; t < 600; t++) {
    a = randN(R, S[0]);
    if (S[4]) { // zero in the middle or end of the top number: borrow across zeros
      const s = String(a).split(''); s[1] = '0'; if (S[0] === 4 && R.chance(0.5)) s[2] = '0'; a = Number(s.join(''));
    }
    b = randN(R, S[1]);
    if (b >= a) continue;
    const c = borrowsOf(a, b);
    if (c >= S[2] && c <= S[3]) break;
  }
  return [a, b];
}

function addSub(R, d) {
  const kinds = ['add', 'sub', 'word', 'word'];
  if (d >= 2) kinds.push('missing', 'missing');
  if (d >= 3) kinds.push('estimate', 'estimate', 'word2');
  if (d >= 5) kinds.push('twostep');
  const kind = R.pick(kinds);
  const [p, q] = two(R);
  const big = d >= 7;
  const things = big ? R.pick(BIGTHINGS) : R.pick(THINGS);

  if (kind === 'add') {
    const [a, b] = genAdd(R, d); const c = a + b;
    const k = R.int(0, 2);
    return mk(R, d, {
      time: 35, stem: `${fmt(a)} + ${fmt(b)} = ?`, correct: fmt(c),
      wrongs: [
        nw(noCarry(a, b), 'A carry was forgotten. When a column adds up to 10 or more, carry the extra 1 to the next column.'),
        nw(c - P10(k + 1), `A carry was left out of the ${pn[k + 1]} column.`),
        nw(c + P10(k + 1), 'A 1 was carried when nothing needed to be carried (or it was carried twice).'),
        nw(c + P10(k), `The ${pn[k]} column is one too big. Re-add that column.`),
        nw(c - P10(k), `The ${pn[k]} column is one too small. Re-add that column.`),
      ],
      rationale: `Line up the places and add from the right, carrying when a column makes 10 or more: ${fmt(a)} + ${fmt(b)} = ${fmt(c)}.`,
    });
  }
  if (kind === 'sub') {
    const [a, b] = genSub(R, d); const c = a - b;
    return mk(R, d, {
      time: 35, stem: `${fmt(a)} − ${fmt(b)} = ?`, correct: fmt(c),
      wrongs: [
        nw(noBorrow(a, b), 'In some column the smaller digit was subtracted from the bigger one no matter which was on top. Regroup (borrow) instead.'),
        nw(c + 10, 'A borrow was made but the next column was not reduced by 1.'),
        nw(c - 10, 'Too much was borrowed in the tens column.'),
        nw(c + 100, 'A borrow from the hundreds was not taken off.'),
        nw(a + b, 'That adds the numbers. The minus sign means to subtract.'),
      ],
      rationale: `Subtract column by column from the right, regrouping when the top digit is smaller. Check by adding: ${fmt(c)} + ${fmt(b)} = ${fmt(a)}.`,
    });
  }
  if (kind === 'missing') {
    const useSub = d >= 7 && R.chance(0.4);
    const [a, b] = genAdd(R, Math.max(1, d - (d >= 6 ? 1 : 0))); const t = a + b;
    const base = [
      nw(t, 'That is the sum of the two numbers. To find a missing part, subtract the known part from the total.'),
      nw(noBorrow(t, a), 'A borrowing mistake when subtracting: the smaller digit was taken from the larger one in some column.'),
    ];
    if (useSub) {
      return mk(R, d, {
        time: 45, stem: `${fmt(t)} − ? = ${fmt(a)}`, correct: fmt(b),
        wrongs: [...base, nw(t + a, 'That adds. The missing number is what was taken away: total minus what is left.'), nw(b + 10, 'A borrowing mistake: a borrow was not taken off the next column.'), nw(b - 100, 'A borrowing mistake in the hundreds.')],
        rationale: `${fmt(t)} minus the missing number leaves ${fmt(a)}. So the missing number is ${fmt(t)} − ${fmt(a)} = ${fmt(b)}. Check: ${fmt(t)} − ${fmt(b)} = ${fmt(a)}.`,
      });
    }
    const first = R.chance(0.5);
    return mk(R, d, {
      time: 40, stem: first ? `? + ${fmt(a)} = ${fmt(t)}` : `${fmt(b)} + ? = ${fmt(t)}`, correct: fmt(first ? b : a),
      wrongs: [...base, nw((first ? b : a) + 10, 'A borrowing mistake: a borrow was not taken off the next column.'), nw((first ? b : a) + 100, 'A borrowing mistake in the hundreds.'), nw((first ? b : a) - 10, 'Too much was borrowed in the tens column.')],
      rationale: `The missing part is the total minus the known part: ${fmt(t)} − ${fmt(first ? a : b)} = ${fmt(first ? b : a)}. Check: ${first ? `${fmt(b)} + ${fmt(a)}` : `${fmt(b)} + ${fmt(a)}`} = ${fmt(t)}.`,
    });
  }
  if (kind === 'estimate') {
    let to, la, lb;
    if (d <= 3) { to = 10; la = 2; lb = 2; }
    else if (d <= 5) { to = 100; la = 3; lb = 3; }
    else if (d <= 6) { to = R.pick([10, 100]); la = 3; lb = 3; }
    else if (d <= 8) { to = R.pick([100, 1000]); la = 4; lb = R.pick([3, 4]); }
    else { to = 1000; la = 4; lb = 4; }
    const sub = R.chance(0.4);
    let a = randN(R, la), b = randN(R, lb);
    if (sub) { if (a < b) [a, b] = [b, a]; }
    const ra = rnd(a, to), rb = rnd(b, to);
    const f = (x, y) => (sub ? x - y : x + y);
    const est = f(ra, rb); const exact = f(a, b);
    if (est === exact || est <= 0) return null;
    const lo = f(Math.floor(a / to) * to, Math.floor(b / to) * to);
    const hi = f(Math.ceil(a / to) * to, Math.ceil(b / to) * to);
    const ctx = R.chance(0.5);
    const op = sub ? '−' : '+';
    const stem = ctx
      ? (sub ? `${p} has ${fmt(a)} ${things} and ${q} has ${fmt(b)}. About how many more does ${p} have? Round each number to the nearest ${fmt(to)}, then subtract.`
        : `${p} has ${fmt(a)} ${things} and ${q} has ${fmt(b)}. About how many do they have in all? Round each number to the nearest ${fmt(to)}, then add.`)
      : `Estimate ${fmt(a)} ${op} ${fmt(b)} by rounding each number to the nearest ${fmt(to)}.`;
    return mk(R, d, {
      time: 40, stem, correct: fmt(est),
      wrongs: [
        nw(exact, `That is the exact answer. An estimate uses the rounded numbers: ${fmt(ra)} ${op} ${fmt(rb)}.`),
        nw(lo, 'Both numbers were rounded down. Look at the digit to the right: 5 or more rounds up.'),
        nw(hi, 'Both numbers were rounded up. Look at the digit to the right: 4 or less rounds down.'),
        nw(f(rnd(a, to * 10), rnd(b, to * 10)), `The numbers were rounded to the nearest ${fmt(to * 10)} instead of the nearest ${fmt(to)}.`),
        nw(est + to, 'One of the numbers was rounded the wrong way.'),
        nw(est - to, 'One of the numbers was rounded the wrong way.'),
      ],
      rationale: `Round each number: ${fmt(a)} → ${fmt(ra)} and ${fmt(b)} → ${fmt(rb)}. Then ${sub ? 'subtract' : 'add'}: ${fmt(ra)} ${op} ${fmt(rb)} = ${fmt(est)}.`,
    });
  }
  if (kind === 'twostep') {
    const x = d <= 6 ? R.int(120, 480) : R.int(1200, 4800);
    const y = d <= 6 ? R.int(30, 300) : R.int(200, 3000);
    let z = d <= 6 ? R.int(20, Math.min(x, 200)) : R.int(100, Math.min(x, 1500));
    if (z === y) z += 7;
    const c = x + y - z;
    return mk(R, d, {
      time: 60, stem: `${p} had ${fmt(x)} ${things}. Then ${q} gave ${p} ${fmt(y)} more. After that, ${p} gave away ${fmt(z)}. How many ${things} does ${p} have now?`, correct: fmt(c),
      wrongs: [
        nw(x + y, `That is only the first step. ${p} also gave some away.`),
        nw(x + y + z, `${p} gave ${fmt(z)} away, so subtract it. Do not add it.`),
        nw(x - z, `That skips the ${fmt(y)} that ${q} gave to ${p}.`),
        nw(c + 10, 'A regrouping mistake in the tens column.'),
        nw(c - 100, 'A regrouping mistake in the hundreds column.'),
      ],
      rationale: `Step 1: ${fmt(x)} + ${fmt(y)} = ${fmt(x + y)}. Step 2: ${fmt(x + y)} − ${fmt(z)} = ${fmt(c)}.`,
    });
  }
  // word problems: join, take away, compare, missing start
  const type = R.pick(kind === 'word2' ? ['compare', 'start'] : ['join', 'take', 'compare']);
  if (type === 'join') {
    const [a, b] = genAdd(R, d); const c = a + b;
    return mk(R, d, {
      time: 40, stem: `${p} has ${fmt(a)} ${things}. ${q} gives ${p} ${fmt(b)} more. How many ${things} does ${p} have now?`, correct: fmt(c),
      wrongs: [
        nw(Math.abs(a - b), 'That subtracts. Getting more means adding.'),
        nw(noCarry(a, b), 'A carry was forgotten when adding.'),
        nw(c + 10, 'An extra 1 was carried in the tens column.'),
        nw(c - 100, 'A carry from the tens into the hundreds was left out.'),
      ],
      rationale: `${p} starts with ${fmt(a)} and gets ${fmt(b)} more, so add: ${fmt(a)} + ${fmt(b)} = ${fmt(c)}.`,
    });
  }
  if (type === 'take') {
    const [a, b] = genSub(R, d); const c = a - b;
    return mk(R, d, {
      time: 40, stem: `${p} had ${fmt(a)} ${things} and gave ${fmt(b)} to ${q}. How many ${things} does ${p} have left?`, correct: fmt(c),
      wrongs: [
        nw(a + b, 'That adds. Giving some away means subtracting.'),
        nw(noBorrow(a, b), 'The smaller digit was subtracted from the larger one in a column. Regroup instead.'),
        nw(c + 10, 'A borrow was not taken off the next column.'),
        nw(c - 10, 'Too much was borrowed in the tens column.'),
      ],
      rationale: `${p} gave some away, so subtract: ${fmt(a)} − ${fmt(b)} = ${fmt(c)}. Check: ${fmt(c)} + ${fmt(b)} = ${fmt(a)}.`,
    });
  }
  if (type === 'compare') {
    const [a, b] = genSub(R, d); const c = a - b;
    return mk(R, d, {
      time: 45, stem: `${p} counted ${fmt(a)} ${things} and ${q} counted ${fmt(b)}. How many more did ${p} count than ${q}?`, correct: fmt(c),
      wrongs: [
        nw(a + b, '“How many more” compares two amounts. Find the difference by subtracting, not adding.'),
        nw(noBorrow(a, b), 'The smaller digit was subtracted from the larger one in a column. Regroup instead.'),
        nw(c + 10, 'A borrow was not taken off the next column.'),
        nw(c + 100, 'A borrow from the hundreds was not taken off.'),
      ],
      rationale: `To find how many more, subtract the smaller from the larger: ${fmt(a)} − ${fmt(b)} = ${fmt(c)}.`,
    });
  }
  // start: unknown starting amount
  const [a, b] = genAdd(R, Math.max(1, d - 1)); const t = a + b;
  return mk(R, d, {
    time: 50, stem: `${p} had some ${things}. Then ${q} gave ${p} ${fmt(b)} more. Now ${p} has ${fmt(t)}. How many ${things} did ${p} have at first?`, correct: fmt(a),
    wrongs: [
      nw(t + b, 'That adds. To go back to the start, undo the “more” by subtracting.'),
      nw(noBorrow(t, b), 'The smaller digit was subtracted from the larger one in a column. Regroup instead.'),
      nw(a + 10, 'A borrow was not taken off the next column.'),
      nw(a - 10, 'Too much was borrowed in the tens column.'),
    ],
    rationale: `Now ${p} has ${fmt(t)} after getting ${fmt(b)} more, so at first ${p} had ${fmt(t)} − ${fmt(b)} = ${fmt(a)}.`,
  });
}

// ============================================================================
// MULTIPLY
// ============================================================================
const CONTAINERS = [['bags', 'apples', 'bag'], ['boxes', 'crayons', 'box'], ['plates', 'cookies', 'plate'], ['baskets', 'oranges', 'basket'], ['jars', 'buttons', 'jar'], ['shelves', 'books', 'shelf'], ['vases', 'flowers', 'vase'], ['packs', 'pencils', 'pack'], ['trays', 'muffins', 'tray'], ['cars', 'riders', 'car']];
function factPair(R, d) {
  if (d <= 1) return [R.int(2, 10), R.pick([2, 5, 10])];
  if (d <= 2) return [R.int(2, 10), R.pick([2, 3, 4, 5])];
  if (d <= 3) return [R.int(2, 10), R.int(2, 6)];
  if (d <= 4) return [R.int(3, 9), R.int(3, 7)];
  if (d <= 5) { let a, b; do { a = R.int(3, 10); b = R.int(3, 10); } while (Math.max(a, b) < 6); return [a, b]; }
  let a, b; do { a = R.int(6, 9); b = R.int(6, 10); } while (a === 6 && b === 6 && R.chance(0.5)); return [a, b];
}

function multiply(R, d) {
  let kinds;
  if (d <= 2) kinds = ['fact', 'fact', 'array', 'groups', 'repadd'];
  else if (d <= 5) kinds = ['fact', 'array', 'groups', 'missing', 'repadd', 'missing'];
  else if (d <= 6) kinds = ['fact', 'array', 'groups', 'missing', 'tens'];
  else if (d <= 7) kinds = ['tens', 'tens', 'fact', 'groups', 'missing'];
  else if (d <= 8) kinds = ['twodigit', 'twodigit', 'tens', 'groupsbig'];
  else kinds = ['twodigit', 'twodigit', 'groupsbig'];
  const kind = R.pick(kinds);
  const [who] = two(R);
  const [cont, item, cont1] = R.pick(CONTAINERS);
  const things = R.pick(THINGS);

  if (kind === 'fact' || kind === 'array' || kind === 'groups') {
    const [a, b] = factPair(R, d); const c = a * b;
    const w = [
      nw(a + b, 'That adds the numbers. The question is about equal groups, so multiply.'),
      nw(a * (b + 1), `That uses one group too many (${a} × ${b + 1}).`),
      nw(a * (b - 1), `That uses one group too few (${a} × ${b - 1}).`),
      nw((a + 1) * b, `That uses the next fact (${a + 1} × ${b}).`),
      nw(c + 10, 'A slip in remembering the fact; check it by skip counting.'),
      nw(c - 10, 'A slip in remembering the fact; check it by skip counting.'),
    ];
    if (kind === 'fact') {
      return mk(R, d, { time: 20, stem: `${a} × ${b} = ?`, correct: fmt(c), wrongs: w, rationale: `${a} × ${b} means ${a} groups of ${b}. Skip count by ${b}s ${a} times, or use a fact you know: ${a} × ${b} = ${c}.` });
    }
    if (kind === 'array') {
      return mk(R, d, {
        time: 30, stem: `${who} puts ${things} in an array with ${a} rows and ${b} in each row. How many ${things} are there in all?`, correct: fmt(c),
        wrongs: [
          nw(a + b, 'That adds the rows and the number in each row. An array has equal rows, so multiply.'),
          nw(c + b, 'That counts one row too many.'),
          nw(c - b, 'That counts one row too few.'),
          nw(c + a, `That counts one column too many (an extra ${a}).`),
        ],
        rationale: `An array with ${a} rows of ${b} has ${a} × ${b} = ${c} items.`,
      });
    }
    return mk(R, d, {
      time: 30, stem: `There are ${a} ${cont} with ${b} ${item} in each one. How many ${item} are there in all?`, correct: fmt(c),
      wrongs: [
        nw(a + b, 'That adds. Equal groups means multiply.'),
        nw(c + b, `That counts one ${cont1} too many.`),
        nw(c - b, `That counts one ${cont1} too few.`),
        nw(a * (b + 1), `That uses ${b + 1} in each group instead of ${b}.`),
      ],
      rationale: `${a} equal groups of ${b} is ${a} × ${b} = ${c}.`,
    });
  }
  if (kind === 'repadd') {
    let b = d <= 2 ? R.pick([2, 5, 10]) : R.int(3, 9);
    let n = R.int(3, 6); if (n === b) n = n === 6 ? 5 : n + 1;
    const sum = Array(n).fill(b).join(' + ');
    return mk(R, d, {
      time: 25, stem: `Which multiplication sentence matches ${sum}?`, correct: `${n} × ${b}`,
      wrongs: [
        tw(`${b} × ${b}`, `${b} is added ${n} times, not ${b} times.`),
        tw(`${n - 1} × ${b}`, `Count the ${b}s again. There are ${n} of them, not ${n - 1}.`),
        tw(`${n + 1} × ${b}`, `Count the ${b}s again. There are ${n} of them, not ${n + 1}.`),
        tw(`${n} + ${b}`, 'That is addition. Repeated addition of the same number is written with multiplication.'),
        tw(`${n} × ${n}`, `The number being added is ${b}, not ${n}.`),
      ],
      rationale: `${b} is added ${n} times, so the sentence is ${n} × ${b}. The total is ${n * b}.`,
    });
  }
  if (kind === 'missing') {
    const [a, b] = factPair(R, d); const c = a * b;
    const first = R.chance(0.5);
    const known = first ? a : b; const ans = first ? b : a;
    return mk(R, d, {
      time: 30, stem: first ? `${a} × ? = ${c}` : `? × ${b} = ${c}`, correct: String(ans),
      wrongs: [
        tw(c - known, `That subtracts. To find the missing factor, divide: ${c} ÷ ${known}.`),
        tw(c + known, `That adds. To find the missing factor, divide: ${c} ÷ ${known}.`),
        tw(ans + 1, `Check by multiplying: ${known} × ${ans + 1} = ${known * (ans + 1)}, not ${c}.`),
        tw(ans - 1, `Check by multiplying: ${known} × ${ans - 1} = ${known * (ans - 1)}, not ${c}.`),
        tw(known, 'That is the number already shown. Look for what goes in the box.'),
      ],
      rationale: `Ask: ${known} times what number is ${c}? Think of the fact family: ${c} ÷ ${known} = ${ans}. Check: ${known} × ${ans} = ${c}.`,
    });
  }
  if (kind === 'tens') {
    const a = R.int(2, 9); const b = R.int(2, 9); const t = b * 10; const c = a * t;
    const ctx = R.chance(0.5);
    return mk(R, d, {
      time: 30, stem: ctx ? `There are ${a} ${cont} with ${t} ${item} in each one. How many ${item} are there in all?` : `${a} × ${t} = ?`, correct: fmt(c),
      wrongs: [
        nw(a * b, `That is ${a} × ${b}. Each group has ${b} TENS, so the answer needs a zero on the end.`),
        nw(a * b * 100, 'That has one zero too many. Multiply the fact, then add only the one zero from the 10.'),
        nw(a + t, 'That adds. The problem is about equal groups, so multiply.'),
        nw(a * (b + 1) * 10, `That uses the next fact (${a} × ${b + 1}).`),
        nw(a * (b - 1) * 10, `That uses the previous fact (${a} × ${b - 1}).`),
      ],
      rationale: `Use the basic fact: ${a} × ${b} = ${a * b}. ${a} × ${t} is ${a} × ${b} tens, which is ${a * b} tens = ${fmt(c)}.`,
    });
  }
  // two-digit x one-digit
  const regroup = d >= 9;
  let a, b;
  for (let t = 0; t < 300; t++) {
    a = R.int(12, d >= 10 ? 49 : 39); b = R.int(2, 9);
    const ones = (a % 10) * b; const tens = Math.floor(a / 10) * b;
    const hasReg = ones >= 10 || tens >= 10;
    if (regroup ? ones >= 10 : (ones < 10 && tens < 10)) break;
  }
  const c = a * b; const o = a % 10, t10 = Math.floor(a / 10);
  const ctx = kind === 'groupsbig' || R.chance(0.3);
  return mk(R, d, {
    time: 55, stem: ctx ? `There are ${b} ${cont} with ${a} ${item} in each one. How many ${item} are there in all?` : `${a} × ${b} = ?`, correct: fmt(c),
    wrongs: [
      nw(o * b + t10 * b, 'The tens digit was multiplied but its answer was not worth tens. Multiply the 10s part as tens.'),
      nw(t10 * 10 * b + (o * b) % 10, `The carry from ${o} × ${b} = ${o * b} was forgotten.`),
      nw(t10 * 10 + o * b, `Only the ones digit was multiplied by ${b}. Both digits must be multiplied.`),
      nw(c + 10, 'A carry was added twice.'),
      nw(c - 10, 'A carry was left out of the tens.'),
      nw(a + b, 'That adds. The problem is about equal groups, so multiply.'),
    ],
    rationale: `Split ${a} into ${t10 * 10} + ${o}. ${t10 * 10} × ${b} = ${t10 * 10 * b} and ${o} × ${b} = ${o * b}. Add: ${t10 * 10 * b} + ${o * b} = ${fmt(c)}.`,
  });
}

// ============================================================================
// DIVIDE
// ============================================================================
function divide(R, d) {
  let kinds, dv, q;
  if (d <= 1) { dv = R.pick([2, 5, 10]); q = R.int(2, 10); kinds = ['share', 'group', 'plain']; }
  else if (d <= 2) { dv = R.pick([2, 3, 4, 5, 10]); q = R.int(2, 10); kinds = ['share', 'group', 'plain', 'plain']; }
  else if (d <= 3) { dv = R.int(2, 6); q = R.int(2, 10); kinds = ['share', 'group', 'plain', 'family']; }
  else if (d <= 4) { dv = R.int(2, 9); q = R.int(3, 9); kinds = ['share', 'group', 'plain', 'family', 'missing']; }
  else if (d <= 5) { dv = R.int(3, 9); q = R.int(3, 10); kinds = ['share', 'group', 'family', 'missing', 'missing']; }
  else if (d <= 6) { dv = R.int(6, 9); q = R.int(5, 11); kinds = ['plain', 'share', 'missing', 'missing2', 'family']; }
  else if (d <= 7) { dv = R.int(2, 5); q = R.int(3, 12); kinds = ['rem', 'rem', 'missing2']; }
  else if (d <= 8) { dv = R.int(3, 9); q = R.int(3, 11); kinds = ['rem', 'remleft', 'remfull']; }
  else { dv = R.int(4, 9); q = R.int(4, 11); kinds = ['remfull', 'remleft', 'remneed', 'remtwo']; }
  const kind = R.pick(kinds);
  const [who, who2] = two(R);
  const things = R.pick(THINGS);
  const n0 = dv * q;
  if (n0 > 100 && !kind.startsWith('rem')) return null;

  if (kind === 'plain') {
    return mk(R, d, {
      time: 25, stem: `${n0} ÷ ${dv} = ?`, correct: String(q),
      wrongs: [
        tw(q + 1, `Check by multiplying: ${dv} × ${q + 1} = ${dv * (q + 1)}, not ${n0}.`),
        tw(q - 1, `Check by multiplying: ${dv} × ${q - 1} = ${dv * (q - 1)}, not ${n0}.`),
        tw(dv, 'That is the number you divided by. Ask: how many groups of that size fit in the total?'),
        tw(n0 - dv, 'That subtracts. Division asks how many equal groups, not what is left after taking one group.'),
        tw(n0 + dv, 'That adds. The problem asks for a division.'),
      ],
      rationale: `Think of the multiplication fact: ${dv} × ? = ${n0}. ${dv} × ${q} = ${n0}, so ${n0} ÷ ${dv} = ${q}.`,
    });
  }
  if (kind === 'share') {
    return mk(R, d, {
      time: 30, stem: `${who} shares ${n0} ${things} equally among ${dv} friends. How many ${things} does each friend get?`, correct: String(q),
      wrongs: [
        tw(dv, 'That is the number of friends, not how many each one gets.'),
        tw(n0 - dv, 'That subtracts. Sharing equally is division.'),
        tw(q + 1, `Check: ${dv} friends × ${q + 1} = ${dv * (q + 1)}, which is more than ${n0}.`),
        tw(q - 1, `Check: ${dv} friends × ${q - 1} = ${dv * (q - 1)}, which is less than ${n0}.`),
        tw(n0 * dv, 'That multiplies. Sharing a total into equal parts is division.'),
      ],
      rationale: `Equal sharing is division: ${n0} ÷ ${dv} = ${q}. Check: ${dv} × ${q} = ${n0}.`,
    });
  }
  if (kind === 'group') {
    const [cont, item, cont1] = R.pick(CONTAINERS);
    return mk(R, d, {
      time: 30, stem: `${who} has ${n0} ${item} and puts ${dv} in each ${cont1}. How many ${cont} does ${who} fill?`, correct: String(q),
      wrongs: [
        tw(dv, `That is how many go in each ${cont1}, not how many ${cont} are filled.`),
        tw(n0 - dv, 'That subtracts once. Count how many groups of that size fit, which is division.'),
        tw(q + 1, `Check: ${q + 1} × ${dv} = ${dv * (q + 1)}, which is more than ${n0}.`),
        tw(q - 1, `Check: ${q - 1} × ${dv} = ${dv * (q - 1)}, which is less than ${n0}.`),
      ],
      rationale: `Making equal groups of ${dv} from ${n0} is division: ${n0} ÷ ${dv} = ${q}.`,
    });
  }
  if (kind === 'family') {
    return mk(R, d, {
      time: 30, stem: `${who} wants to solve ${n0} ÷ ${dv}. Which multiplication fact helps?`, correct: `${dv} × ${q} = ${n0}`,
      wrongs: [
        tw(`${dv} × ${q + 1} = ${dv * (q + 1)}`, `That fact is true, but its product is ${dv * (q + 1)}, not ${n0}. Use the fact with ${n0}.`),
        tw(`${dv} + ${q} = ${dv + q}`, 'That is an addition fact. Division is linked to multiplication.'),
        tw(`${n0} × ${dv} = ${n0 * dv}`, 'That multiplies the total by the divisor. The total should be the answer to the multiplication fact.'),
        tw(`${q} × ${q} = ${q * q}`, `That uses ${q} twice. The fact needs ${dv}, ${q} and ${n0}.`),
        tw(`${dv - 1} × ${q} = ${(dv - 1) * q}`, `That fact is true, but it uses ${dv - 1} instead of ${dv}, so it does not give ${n0}.`),
      ],
      rationale: `Division and multiplication are opposites. ${n0} ÷ ${dv} asks: ${dv} times what makes ${n0}? Since ${dv} × ${q} = ${n0}, the answer is ${q}.`,
    });
  }
  if (kind === 'missing' || kind === 'missing2') {
    const form = R.pick(['dividend', 'divisor']);
    if (form === 'dividend' && kind === 'missing2') {
      return mk(R, d, {
        time: 40, stem: `? ÷ ${dv} = ${q}`, correct: String(n0),
        wrongs: [
          tw(q * dv + dv, `Check: ${q * dv + dv} ÷ ${dv} = ${q + 1}, not ${q}.`),
          tw(q + dv, 'That adds. Undo the division by multiplying.'),
          tw(q * dv - dv, `Check: ${q * dv - dv} ÷ ${dv} = ${q - 1}, not ${q}.`),
          tw(q * dv + 1, `Check: ${q * dv + 1} ÷ ${dv} leaves a remainder.`),
        ],
        rationale: `The missing number divided into ${dv} equal groups gives ${q} in each, so it is ${dv} × ${q} = ${n0}. Check: ${n0} ÷ ${dv} = ${q}.`,
      });
    }
    return mk(R, d, {
      time: 35, stem: `${n0} ÷ ? = ${q}`, correct: String(dv),
      wrongs: [
        tw(q, 'That is the answer already shown. Find the number you divide by.'),
        tw(n0 - q, 'That subtracts. Think: what number times the answer makes the total?'),
        tw(dv + 1, `Check: ${n0} ÷ ${dv + 1} is not ${q}.`),
        tw(dv - 1, `Check: ${n0} ÷ ${dv - 1} is not ${q}.`),
      ],
      rationale: `${n0} divided into groups gives ${q}, so ? × ${q} = ${n0}. ${dv} × ${q} = ${n0}, so ? = ${dv}.`,
    });
  }
  // remainder kinds (dividend within 100)
  const r = R.int(1, dv - 1);
  let n = dv * q + r;
  if (n > 100) { q = Math.floor((100 - r) / dv); n = dv * q + r; }
  if (q < 2) return null;
  const qq = fmt(q);
  if (kind === 'rem') {
    return mk(R, d, {
      time: 45, stem: `${n} ÷ ${dv} = ?`, correct: `${q} R ${r}`,
      wrongs: [
        tw(`${q}`, 'The remainder was dropped. What is left over must be written as R.'),
        tw(`${q + 1} R ${r}`, `The quotient is one too big: ${dv} × ${q + 1} = ${dv * (q + 1)}, which is more than ${n}.`),
        tw(`${q} R ${r + 1}`, `The remainder is off by one: ${dv} × ${q} = ${dv * q}, and ${n} − ${dv * q} = ${r}.`),
        tw(`${r} R ${q}`, 'The quotient and the remainder are swapped.'),
        tw(`${q - 1} R ${r + dv}`, 'A remainder can never be as big as the number you divide by. Another group can still be made.'),
      ],
      rationale: `${dv} × ${q} = ${dv * q}, and ${n} − ${dv * q} = ${r}. ${r} is less than ${dv}, so it is left over: ${n} ÷ ${dv} = ${q} R ${r}.`,
    });
  }
  if (kind === 'remleft') {
    return mk(R, d, {
      time: 45, stem: `${who} has ${n} ${things} and puts ${dv} in each bag. How many ${things} are left over after filling as many bags as possible?`, correct: String(r),
      wrongs: [
        tw(q, 'That is the number of full bags, not the number left over.'),
        tw(dv - r, 'That is how many more ${things} are needed to fill another bag, not how many are left.'.replace('${things}', things)),
        tw(dv, 'Leftovers are always fewer than the group size. If there were that many, another bag could be filled.'),
        tw(r + 1, `Off by one: ${dv} × ${q} = ${dv * q}, and ${n} − ${dv * q} = ${r}.`),
      ],
      rationale: `${n} ÷ ${dv} = ${q} R ${r}. The remainder is what is left over after the full bags: ${r}.`,
    });
  }
  if (kind === 'remfull') {
    return mk(R, d, {
      time: 45, stem: `${who} has ${n} ${things} and puts ${dv} in each bag. How many bags can ${who} fill completely?`, correct: String(q),
      wrongs: [
        tw(q + 1, 'That counts the last bag, which is not full. Only full bags count.'),
        tw(r, 'That is the number left over, not the number of full bags.'),
        tw(`${q} R ${r}`, 'The question asks for a number of bags, so the answer is the whole number only.'),
        tw(q - 1, `Check: ${q} full bags use ${dv * q} ${things}, and ${n} is enough for that.`),
      ],
      rationale: `${n} ÷ ${dv} = ${q} R ${r}. The ${qq} is the number of full bags. The ${r} left over cannot fill another bag.`,
    });
  }
  if (kind === 'remneed') {
    return mk(R, d, {
      time: 55, stem: `A van holds ${dv} people. ${n} people want to go on a trip. How many vans are needed so everyone has a seat?`, correct: String(q + 1),
      wrongs: [
        tw(q, `${r} people would have no seat. A remainder means one more van is needed.`),
        tw(`${q} R ${r}`, 'You cannot use part of a van. The answer must be a whole number of vans.'),
        tw(q + 2, 'That is more than needed. One extra van is enough for the leftover people.'),
        tw(r, 'That is how many people are left over, not how many vans are needed.'),
      ],
      rationale: `${n} ÷ ${dv} = ${q} R ${r}. ${q} full vans leave ${r} people without a seat, so one more van is needed: ${q + 1} vans.`,
    });
  }
  // remtwo: combine two groups, then divide
  const x = R.int(Math.max(5, Math.floor(n / 3)), Math.floor((2 * n) / 3)); const y = n - x;
  return mk(R, d, {
    time: 60, stem: `${who} has ${x} ${things} and ${who2} has ${y}. They put all of them together and fill bags with ${dv} in each bag. How many bags are filled completely?`, correct: String(q),
    wrongs: [
      tw(`${q} R ${r}`, 'The question asks for a number of bags, so the answer is the whole number only.'),
      tw(q + 1, 'That counts a last bag that is not full.'),
      tw(Math.floor(x / dv), `That only uses ${who}'s ${things}. Put both piles together first.`),
      tw(r, 'That is the number left over, not the number of full bags.'),
    ],
    rationale: `First add: ${x} + ${y} = ${n}. Then divide: ${n} ÷ ${dv} = ${q} R ${r}. So ${q} bags are full.`,
  });
}

// ============================================================================
// FACTORS (grade 3 = multiplication / division relationships, even-odd, multiples, skip counting)
// ============================================================================
function factors(R, d) {
  let kinds;
  if (d <= 1) kinds = ['evenodd', 'skip', 'multiple'];
  else if (d <= 2) kinds = ['evenodd', 'skip', 'multiple', 'relate'];
  else if (d <= 3) kinds = ['skip', 'multiple', 'relate', 'evenodd', 'notmult'];
  else if (d <= 4) kinds = ['relate', 'family', 'multiple', 'notmult', 'skip'];
  else if (d <= 5) kinds = ['family', 'relate', 'oddsum', 'multiple', 'skip'];
  else if (d <= 6) kinds = ['family', 'oddsum', 'skipmiss', 'notmult', 'factorpair'];
  else if (d <= 7) kinds = ['factorpair', 'skipmiss', 'multiple', 'rule', 'common'];
  else if (d <= 8) kinds = ['common', 'rule', 'factorpair', 'isfactor', 'skipmiss', 'twoclue'];
  else kinds = ['common', 'rule', 'twoclue', 'twoclue', 'isfactor', 'skipmiss'];
  const kind = R.pick(kinds);
  const [who] = two(R);

  if (kind === 'evenodd') {
    const wantEven = R.chance(0.5);
    const len = d <= 2 ? 2 : d <= 3 ? R.pick([2, 3]) : 3;
    const mx = d <= 1 ? 20 : P10(len) - 1; const mn = d <= 1 ? 1 : P10(len - 1);
    const okPar = (x) => (x % 2 === 0) === wantEven;
    const lead = (x) => Number(String(x)[0]);
    let c; do { c = R.int(mn, mx); } while (!okPar(c));
    const wrongs = [];
    for (let t = 0; t < 60 && wrongs.length < 6; t++) {
      const x = R.int(mn, mx);
      if (okPar(x) || x === c) continue;
      // trap: for d>=4 prefer numbers whose leading digit has the target parity
      if (d >= 4 && ((lead(x) % 2 === 0) !== wantEven) && t < 40) continue;
      wrongs.push(tw(fmt(x), `${x} ends in ${x % 10}, so it is ${wantEven ? 'odd' : 'even'}. Only the ones digit decides.`));
    }
    return mk(R, d, {
      time: 20, stem: `${who} is sorting numbers. Which of these numbers is ${wantEven ? 'even' : 'odd'}?`, correct: fmt(c), wrongs,
      rationale: `${wantEven ? 'Even numbers end in 0, 2, 4, 6 or 8 and can be split into two equal groups.' : 'Odd numbers end in 1, 3, 5, 7 or 9 and always have one left over when split into pairs.'} ${c} ends in ${c % 10}, so it is ${wantEven ? 'even' : 'odd'}.`,
    });
  }
  if (kind === 'skip' || kind === 'skipmiss') {
    const steps = d <= 1 ? [2, 5, 10] : d <= 2 ? [2, 3, 4, 5, 10] : d <= 3 ? [3, 4, 5, 10] : d <= 5 ? [3, 4, 6] : d <= 7 ? [6, 7, 8] : [6, 7, 8, 9, 12];
    const s = R.pick(steps);
    const i0 = d <= 3 ? R.int(1, 3) : R.int(1, 6);
    const down = d >= 6 && R.chance(0.35);
    const idx = down ? [i0 + 5, i0 + 4, i0 + 3, i0 + 2, i0 + 1] : [i0, i0 + 1, i0 + 2, i0 + 3, i0 + 4];
    const seq = idx.map((i) => i * s);
    if (kind === 'skip') {
      const shown = seq.slice(0, 4); const ans = seq[4]; const last = shown[3];
      const dir = down ? -1 : 1;
      return mk(R, d, {
        time: 25, stem: `${who} is skip counting by ${s}s: ${shown.join(', ')}, ... What number comes next?`, correct: String(ans),
        wrongs: [
          tw(ans + 1, `That is one more than the pattern gives. The pattern ${down ? 'goes down' : 'goes up'} by exactly ${s} each time.`),
          tw(ans - 1, `That is one less than the pattern gives. The pattern ${down ? 'goes down' : 'goes up'} by exactly ${s} each time.`),
          tw(last + dir * (s + 1), `That ${down ? 'subtracts' : 'adds'} ${s + 1}, not ${s}.`),
          tw(last + dir * (s - 1), `That ${down ? 'subtracts' : 'adds'} ${s - 1}, not ${s}.`),
          tw(last + dir * 2 * s, 'That skips a number. Only one jump of the size is needed.'),
        ].filter((w) => Number(w.t) > 0),
        rationale: `The numbers ${down ? 'go down' : 'go up'} by ${s} each time. ${last} ${down ? '−' : '+'} ${s} = ${ans}.`,
      });
    }
    const hide = R.int(1, 3);
    const ans = seq[hide];
    const shown = seq.map((v, i) => (i === hide ? '?' : String(v)));
    return mk(R, d, {
      time: 35, stem: `${who} is skip counting by ${s}s: ${shown.join(', ')}. What number is missing?`, correct: String(ans),
      wrongs: [
        tw(ans + 1, `Check the jumps: the numbers ${down ? 'go down' : 'go up'} by ${s}, so this does not fit.`),
        tw(ans - 1, `Check the jumps: the numbers ${down ? 'go down' : 'go up'} by ${s}, so this does not fit.`),
        tw(ans + s, `That is a different number in the pattern, not the one in the gap.`),
        tw(ans - s, `That is a different number in the pattern, not the one in the gap.`),
        tw(ans + 10, `Check the jumps: they should all be ${s}.`),
      ].filter((w) => Number(w.t) > 0 && !seq.includes(Number(w.t))),
      rationale: `The jump is ${s} each time. The missing number is ${seq[hide - 1]} ${down ? '−' : '+'} ${s} = ${ans}, and ${ans} ${down ? '−' : '+'} ${s} = ${seq[hide + 1]}.`,
    });
  }
  if (kind === 'multiple' || kind === 'notmult') {
    const ks = d <= 2 ? [2, 5, 10] : d <= 3 ? [2, 3, 5, 10] : d <= 5 ? [3, 4, 5] : d <= 7 ? [4, 6, 7] : [6, 7, 8, 9];
    const k = R.pick(ks);
    const m = R.int(3, d >= 6 ? 12 : 10); const mult = k * m;
    const nonRange = []; for (let x = Math.max(2, mult - 2 * k); x <= mult + 2 * k; x++) if (x % k !== 0) nonRange.push(x);
    const multRange = []; for (let x = Math.max(k, mult - 3 * k); x <= mult + 3 * k; x += k) if (x !== mult) multRange.push(x);
    if (kind === 'multiple') {
      return mk(R, d, {
        time: 25, stem: `${who} is counting by ${k}s. Which of these numbers will ${who} say?`, correct: String(mult),
        wrongs: nonRange.map((x) => tw(x, `${x} ÷ ${k} leaves ${x % k} left over, so ${x} is not a multiple of ${k}.`)),
        rationale: `A multiple of ${k} is ${k} times a whole number, and you say it when you count by ${k}s. ${k} × ${m} = ${mult}.`,
      });
    }
    const nm = R.pick(nonRange);
    return mk(R, d, {
      time: 30, stem: `Which of these numbers is NOT a multiple of ${k}?`, correct: String(nm),
      wrongs: R.shuffle(multRange).slice(0, 5).map((x) => tw(x, `${k} × ${x / k} = ${x}, so ${x} IS a multiple of ${k}.`)),
      rationale: `Multiples of ${k} are numbers you get when you multiply ${k} by 1, 2, 3, and so on. ${nm} ÷ ${k} leaves ${nm % k} left over, so ${nm} is not a multiple of ${k}.`,
    });
  }
  if (kind === 'relate') {
    let a, b; do { a = R.int(2, d <= 3 ? 6 : 9); b = R.int(2, d <= 3 ? 6 : 9); } while (a === b);
    const n = a * b; const askDiv = R.chance(0.5);
    if (askDiv) {
      return mk(R, d, {
        time: 25, stem: `If ${a} × ${b} = ${n}, then ${n} ÷ ${b} = ?`, correct: String(a),
        wrongs: [tw(b, 'That is the number you divide by. Division undoes the multiplication, so the answer is the other factor.'), tw(a + 1, `Check: ${b} × ${a + 1} = ${b * (a + 1)}, not ${n}.`), tw(a - 1, `Check: ${b} × ${a - 1} = ${b * (a - 1)}, not ${n}.`), tw(n - b, 'That subtracts. Use the fact family: dividing by one factor gives the other factor.')],
        rationale: `Multiplication and division are opposites. ${a} × ${b} = ${n}, so ${n} ÷ ${b} = ${a}.`,
      });
    }
    return mk(R, d, {
      time: 25, stem: `If ${n} ÷ ${a} = ${b}, then ${b} × ${a} = ?`, correct: String(n),
      wrongs: [tw(b + a, 'That adds. Multiplication is the opposite of division.'), tw(n - a, 'That subtracts. Multiplication is the opposite of division.'), tw(b, 'That is the answer to the division. The multiplication gives the total again.'), tw(n + a, 'The total should match the number that was divided.')],
      rationale: `Division and multiplication undo each other. ${n} ÷ ${a} = ${b}, so ${b} × ${a} = ${n}.`,
    });
  }
  if (kind === 'family') {
    let a, b; do { a = R.int(3, 9); b = R.int(3, 9); } while (a === b);
    const n = a * b;
    return mk(R, d, {
      time: 35, stem: `${who} knows ${a} × ${b} = ${n}. Which division fact is in the same fact family?`, correct: `${n} ÷ ${a} = ${b}`,
      wrongs: [
        tw(`${n} ÷ ${a} = ${a}`, `${n} ÷ ${a} is ${b}, not ${a}. The two factors in the fact family are different here.`),
        tw(`${b} ÷ ${n} = ${a}`, 'The total must come first when dividing, because you split the total into groups.'),
        tw(`${n} − ${a} = ${n - a}`, 'That is a subtraction fact. A fact family uses the same three numbers with × and ÷.'),
        tw(`${a} + ${b} = ${a + b}`, 'That is an addition fact. A fact family uses the same three numbers with × and ÷.'),
        tw(`${n} ÷ ${b + 1} = ${a}`, `${n} ÷ ${b + 1} does not equal ${a}. The divisor must be one of the two factors.`),
      ],
      rationale: `A fact family uses the same three numbers: ${a}, ${b} and ${n}. From ${a} × ${b} = ${n} we also get ${n} ÷ ${a} = ${b} and ${n} ÷ ${b} = ${a}.`,
    });
  }
  if (kind === 'oddsum') {
    const askOdd = R.chance(0.5);
    const rnum = (odd) => { const m = R.int(1, d <= 5 ? 9 : 24); return odd ? 2 * m - 1 : 2 * m; };
    let tries = 0;
    const want = (x, y) => ((x + y) % 2 === 1) === askOdd;
    let c;
    do { c = [rnum(R.chance(0.5)), rnum(R.chance(0.5))]; } while (!want(c[0], c[1]) && tries++ < 100);
    const wrongs = [];
    for (let t = 0; t < 100 && wrongs.length < 6; t++) {
      const x = rnum(R.chance(0.5)), y = rnum(R.chance(0.5));
      if (want(x, y)) continue;
      const s = x + y;
      wrongs.push(tw(`${x} + ${y}`, `${x} + ${y} = ${s}, which is ${askOdd ? 'even' : 'odd'}. ${x % 2 === y % 2 ? 'Two numbers that are both ' + (x % 2 ? 'odd' : 'even') + ' make an even sum.' : 'An odd number plus an even number makes an odd sum.'}`));
    }
    return mk(R, d, {
      time: 35, stem: `Which sum is an ${askOdd ? 'odd' : 'even'} number?`, correct: `${c[0]} + ${c[1]}`, wrongs,
      rationale: `Even + even = even, odd + odd = even, and odd + even = odd. ${c[0]} + ${c[1]} = ${c[0] + c[1]}, which is ${askOdd ? 'odd' : 'even'}.`,
    });
  }
  if (kind === 'rule') {
    const defs = [['odd', 'odd', '+'], ['even', 'even', '+'], ['odd', 'even', '+'], ['even', 'odd', '×'], ['odd', 'odd', '×'], ['even', 'even', '×']];
    const [pa, pb, op] = R.pick(defs);
    const sam = (par) => [1, 3, 5, 7, 9, 11, 13, 15].map((x) => (par === 'odd' ? x : x + 1));
    const par = new Set();
    for (const x of sam(pa)) for (const y of sam(pb)) par.add(((op === '+' ? x + y : x * y) % 2 === 0) ? 'even' : 'odd');
    const res = par.size === 1 ? [...par][0] : 'mixed';
    const opWord = op === '+' ? 'add' : 'multiply';
    const wrongPar = res === 'even' ? 'odd' : 'even';
    const txt = { even: 'The answer is always even', odd: 'The answer is always odd', mixed: 'The answer can be even or odd' };
    return mk(R, d, {
      time: 45, stem: `${who} wants to ${opWord} ${pa === pb ? 'two' : 'one'} ${pa} number${pa === pb ? 's' : ''}${pa === pb ? '' : ' and one ' + pb + ' number'}. What is true about the answer?`, correct: txt[res],
      wrongs: [
        tw(txt[wrongPar], `Try an example: ${res === 'even' ? '3 + 5 = 8 is even' : '3 + 4 = 7 is odd'} shows this is not right for every pair.`),
        tw(txt.mixed, 'Test a few pairs. Every pair of this kind gives the same type of answer.'),
        tw('The answer is always a multiple of 5', 'Try 3 + 5 = 8 or 2 × 3 = 6: these are not multiples of 5.'),
        tw('The answer is always a multiple of 3', 'Try 2 + 4 = 6 and 2 + 2 = 4: the 4 is not a multiple of 3.'),
      ].filter((w) => w.t !== txt[res]),
      rationale: `Test examples: odd numbers are 1, 3, 5... and even numbers are 2, 4, 6... For this case the result is ${res === 'mixed' ? 'sometimes even and sometimes odd' : 'always ' + res}.`,
    });
  }
  if (kind === 'common') {
    const pairs = d <= 7 ? [[2, 5], [2, 3], [3, 5]] : [[2, 3], [3, 4], [4, 5], [2, 7], [3, 5], [5, 6], [2, 9], [3, 7]];
    const [a, b] = R.pick(pairs); const L = lcm2(a, b);
    const m = R.int(1, Math.floor(100 / L)); const c = L * m;
    const onlyA = [], onlyB = [];
    for (let x = 6; x <= 96; x++) { if (x % a === 0 && x % b !== 0) onlyA.push(x); if (x % b === 0 && x % a !== 0) onlyB.push(x); }
    return mk(R, d, {
      time: 45, stem: `Which number is a multiple of both ${a} and ${b}?`, correct: String(c),
      wrongs: [
        ...R.shuffle(onlyA).slice(0, 2).map((x) => tw(x, `${x} is a multiple of ${a}, but ${x} ÷ ${b} leaves ${x % b} left over.`)),
        ...R.shuffle(onlyB).slice(0, 2).map((x) => tw(x, `${x} is a multiple of ${b}, but ${x} ÷ ${a} leaves ${x % a} left over.`)),
      ],
      rationale: `A number that is a multiple of both must be in both skip-counting lists. ${c} ÷ ${a} = ${c / a} and ${c} ÷ ${b} = ${c / b}, with nothing left over.`,
    });
  }
  if (kind === 'twoclue') {
    const [a, b] = R.pick([[4, 6], [3, 4], [2, 5], [3, 5], [4, 5], [2, 9], [3, 7], [6, 8]]); const L = lcm2(a, b);
    const m = R.int(2, Math.max(2, Math.floor(80 / L))); const c = L * m;
    const lo = c - R.int(1, L - 1), hi = c + R.int(1, L - 1);
    const onlyA = [], onlyB = [];
    for (let x = lo + 1; x < hi; x++) { if (x % a === 0 && x % b !== 0) onlyA.push(x); if (x % b === 0 && x % a !== 0) onlyB.push(x); }
    const wr = [
      tw(c + L, `${c + L} is a multiple of both ${a} and ${b}, but it is not between ${lo} and ${hi}.`),
      tw(c - L, `${c - L} is a multiple of both ${a} and ${b}, but it is not between ${lo} and ${hi}.`),
      ...onlyA.map((x) => tw(x, `${x} is between ${lo} and ${hi} and is a multiple of ${a}, but ${x} ÷ ${b} leaves ${x % b} left over.`)),
      ...onlyB.map((x) => tw(x, `${x} is between ${lo} and ${hi} and is a multiple of ${b}, but ${x} ÷ ${a} leaves ${x % a} left over.`)),
      tw(c + 1, `${c + 1} is not a multiple of ${a} and ${b}.`), tw(c - 1, `${c - 1} is not a multiple of ${a} and ${b}.`),
    ].filter((w) => Number(w.t) > 0);
    return mk(R, d, {
      time: 60, stem: `${who} is thinking of a number. It is a multiple of ${a} and a multiple of ${b}. It is greater than ${lo} and less than ${hi}. What is the number?`, correct: String(c), wrongs: wr,
      rationale: `Multiples of both ${a} and ${b} come every ${L} (${L}, ${2 * L}, ${3 * L}...). The only one between ${lo} and ${hi} is ${c}.`,
    });
  }
  if (kind === 'isfactor') {
    const n = R.pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 48]);
    const fs = []; for (let i = 2; i < n; i++) if (n % i === 0) fs.push(i);
    const f = R.pick(fs);
    const non = []; for (let x = 3; x < n; x++) if (n % x !== 0) non.push(x);
    return mk(R, d, {
      time: 30, stem: `${who} wants to put ${n} counters into equal rows with no counters left over. Which number of counters in each row works?`, correct: String(f),
      wrongs: R.shuffle(non).slice(0, 6).map((x) => tw(x, `${n} ÷ ${x} leaves ${n % x} left over, so rows of ${x} do not work.`)),
      rationale: `Equal rows with none left over means the number divides ${n} evenly. ${n} ÷ ${f} = ${n / f}, so ${f} works.`,
    });
  }
  // factorpair
  const ns = [12, 16, 18, 20, 24, 28, 30, 32, 35, 36, 40, 42, 45, 48, 54, 56, 63, 72];
  const n = R.pick(ns);
  const opts = []; for (let a = 2; a <= 9; a++) if (n % a === 0 && n / a >= 2 && n / a <= 12) opts.push([a, n / a]);
  const [a, b] = R.pick(opts);
  const cand = [[a, b + 1], [a + 1, b], [a - 1, b + 1], [a, n - a], [a + 1, b + 1]].filter(([x, y]) => x > 0 && y > 0 && x * y !== n && !(x === a && y === n - a && n - a === b));
  return mk(R, d, {
    time: 40, stem: `Which two numbers multiply to make ${n}?`, correct: `${a} and ${b}`,
    wrongs: cand.map(([x, y]) => tw(`${x} and ${y}`, x + y === n ? `${x} + ${y} = ${n}, but the question asks for the product: ${x} × ${y} = ${x * y}.` : `${x} × ${y} = ${x * y}, not ${n}.`)),
    rationale: `${a} × ${b} = ${n}, so ${a} and ${b} are a factor pair of ${n}. Check each choice by multiplying.`,
  });
}

// ============================================================================
// FRACTIONS: equivalence and comparison
// ============================================================================
const DENS = [2, 3, 4, 6, 8];
const DNAME = { 2: 'halves', 3: 'thirds', 4: 'fourths', 5: 'fifths', 6: 'sixths', 8: 'eighths', 10: 'tenths' };
const fr = (n, den) => `${n}/${den}`;
const eqv = (a, b, c, e) => a * e === b * c;
const EQP = []; // [n1, d1, n2, d2] equal proper fractions with different denominators in DENS
for (const d1 of DENS) for (const d2 of DENS) for (let n1 = 1; n1 < d1; n1++) for (let n2 = 1; n2 < d2; n2++) if (d1 !== d2 && eqv(n1, d1, n2, d2)) EQP.push([n1, d1, n2, d2]);
const A_FOOD = (f) => `a ${f}`;

function fractionEquiv(R, d) {
  let kinds;
  if (d <= 1) kinds = ['unit'];
  else if (d <= 2) kinds = ['unit', 'part'];
  else if (d <= 3) kinds = ['unit', 'part', 'numberline', 'whole'];
  else if (d <= 4) kinds = ['part', 'numberline', 'cmpden', 'whole'];
  else if (d <= 5) kinds = ['numberline', 'cmpden', 'cmpnum', 'equiv'];
  else if (d <= 6) kinds = ['equiv', 'eqmissing', 'cmpnum', 'cmpden', 'numberline'];
  else if (d <= 7) kinds = ['equiv', 'eqmissing', 'cmpnum', 'whole', 'half'];
  else if (d <= 8) kinds = ['equiv', 'eqmissing', 'whole2', 'half', 'cmpnum'];
  else if (d <= 9) kinds = ['eqmissing2', 'cmpmix', 'whole2', 'nlbig', 'half'];
  else kinds = ['cmpmix', 'eqmissing2', 'nlbig', 'cmpmix'];
  const kind = R.pick(kinds);
  const [who, who2] = two(R);
  const food = R.pick(FOODS);

  if (kind === 'unit') {
    const N = R.pick(DENS);
    return mk(R, d, {
      time: 25, stem: `${who} cuts ${A_FOOD(food)} into ${N} equal pieces and eats 1 piece. What fraction of the ${food} did ${who} eat?`, correct: fr(1, N),
      wrongs: [
        tw(fr(N, 1), `${N}/1 would be ${N} whole ones. The bottom number is the number of equal pieces in the whole, and the top is how many were eaten.`),
        tw(fr(1, N - 1), `The ${food} was cut into ${N} pieces, not ${N - 1}. Count the pieces, not the cuts.`),
        tw(fr(1, N + 1), `There are ${N} equal pieces in all, so the bottom number is ${N}.`),
        tw(fr(N - 1, N), `That is the part that was NOT eaten. ${who} ate only 1 piece.`),
      ],
      rationale: `The whole is cut into ${N} equal pieces, so each piece is 1/${N} (one ${DNAME[N].slice(0, -1)}). ${who} ate 1 piece, which is 1/${N}.`,
    });
  }
  if (kind === 'part') {
    const N = R.pick(DENS.filter((x) => x >= 3)); const K = R.int(2, N - 1);
    const pic = '■'.repeat(K) + '□'.repeat(N - K);
    return mk(R, d, {
      time: 30, stem: `${who} cuts ${A_FOOD(food)} into ${N} equal pieces and colors ${K} of them. Picture: ${pic} (■ means colored). What fraction is colored?`, correct: fr(K, N),
      wrongs: [
        tw(fr(N, K), 'The numerator (top) is the number of colored parts, and the denominator (bottom) is the total number of equal parts.'),
        tw(fr(K, N - K), `That compares the colored parts to the uncolored parts. The bottom number must be ALL ${N} parts.`),
        tw(fr(N - K, N), `That is the fraction that is NOT colored. ${K} parts are colored.`),
        tw(fr(K, N + 1), `There are ${N} equal parts in the whole, so the bottom number is ${N}.`),
      ],
      rationale: `${K} of the ${N} equal parts are colored, so the fraction is ${K}/${N}.`,
    });
  }
  if (kind === 'numberline') {
    const N = R.pick(DENS); const K = R.int(1, N - 1);
    const line = Array.from({ length: N + 1 }, (_, i) => (i === K ? 'O' : '|')).join('---');
    return mk(R, d, {
      time: 40, stem: `A number line from 0 to 1 is cut into ${N} equal parts. Point P (the O) is at the ${ord(K)} mark after 0. Picture: 0${line}1. What fraction names point P?`, correct: fr(K, N),
      wrongs: [
        tw(fr(K, N + 1), `The line is cut into ${N} parts. Count the equal spaces between marks, not the marks.`),
        K > 1 ? tw(fr(K - 1, N), 'The mark at 0 was counted as one step. Start counting steps AFTER 0.') : null,
        tw(fr(N - K, N), `That counts from the wrong end. Point P is ${K} step${K === 1 ? '' : 's'} from 0.`),
        tw(fr(N, K), 'The parts of the whole go on the bottom. The steps from 0 go on the top.'),
        tw(fr(K + 1, N), `That counts one step too many. P is ${K} step${K === 1 ? '' : 's'} from 0.`),
      ].filter(Boolean),
      rationale: `Each equal part is 1/${N}. P is ${K} step${K === 1 ? '' : 's'} from 0, so it is at ${K}/${N}.`,
    });
  }
  if (kind === 'whole') {
    const N = R.pick(DENS);
    return mk(R, d, {
      time: 30, stem: `${who} has ${A_FOOD(food)} cut into ${N} equal pieces. Which fraction shows ALL the pieces, the whole ${food}?`, correct: fr(N, N),
      wrongs: [
        tw(fr(1, N), 'That is just 1 piece, one part of the whole.'),
        tw(fr(N - 1, N), 'That is all of the pieces except one.'),
        tw(fr(N, 1), `That is ${N} wholes, not 1 whole. The bottom number must be the number of equal pieces in 1 whole.`),
        tw(fr(N + 1, N), 'That is more than one whole.'),
      ],
      rationale: `When all ${N} of ${N} equal pieces are used, you have the whole thing: ${N}/${N} = 1.`,
    });
  }
  if (kind === 'cmpden') {
    const D = R.pick([6, 8]); const askBig = R.chance(0.5);
    const nums = R.shuffle([...Array(D - 1).keys()].map((x) => x + 1)).slice(0, 4);
    const target = askBig ? Math.max(...nums) : Math.min(...nums);
    return mk(R, d, {
      time: 25, stem: `${who} wrote four fractions with the same bottom number. Which fraction is the ${askBig ? 'greatest' : 'least'}?`, correct: fr(target, D),
      wrongs: nums.filter((x) => x !== target).map((x) => tw(fr(x, D), `The pieces are all the same size, so the one with ${askBig ? 'more' : 'fewer'} pieces is ${askBig ? 'greater' : 'less'}. ${x} is ${askBig ? 'fewer' : 'more'} than ${target}.`)),
      rationale: `The denominators are the same, so the pieces are the same size. Compare the top numbers: the ${askBig ? 'greatest' : 'least'} is ${target}/${D}.`,
    });
  }
  if (kind === 'cmpnum') {
    const num = R.pick([1, 1, 2]);
    const pool = DENS.filter((x) => x > num);
    const dens = R.shuffle(pool).slice(0, 4);
    if (dens.length < 4) return null;
    const askBig = R.chance(0.5);
    const target = askBig ? Math.min(...dens) : Math.max(...dens);
    return mk(R, d, {
      time: 35, stem: `${who2} wrote four fractions with the same top number. Which fraction is the ${askBig ? 'greatest' : 'least'}?`, correct: fr(num, target),
      wrongs: dens.filter((x) => x !== target).map((x) => tw(fr(num, x), `With the same top number, ${askBig ? 'more equal parts means smaller pieces' : 'fewer equal parts means bigger pieces'}. ${num}/${x} is ${askBig ? 'smaller' : 'bigger'} than ${num}/${target}.`)),
      rationale: `The top numbers are the same, so compare the piece sizes. ${askBig ? 'The fewer the equal parts in the whole, the bigger each part' : 'The more equal parts in the whole, the smaller each part'}. So the ${askBig ? 'greatest' : 'least'} is ${num}/${target}.`,
    });
  }
  if (kind === 'equiv' || kind === 'eqmissing' || kind === 'eqmissing2') {
    const lowD = d <= 6;
    const pool = EQP.filter(([n1, d1, n2, d2]) => (lowD ? n1 === 1 || (n1 === 2 && d1 === 3) || (n1 === 1) : true) && (kind === 'equiv' ? true : d2 > d1));
    const [n1, d1, n2, d2] = R.pick(pool.length ? pool : EQP.filter((x) => x[3] > x[1]));
    if (kind === 'equiv') {
      const tmpl = R.int(0, 2);
      const stem = tmpl === 0
        ? `${who} says ${fr(n1, d1)} of ${A_FOOD(food)} is the same amount as another fraction. Which fraction is equal to ${fr(n1, d1)}?`
        : tmpl === 1
          ? `${who} eats ${fr(n1, d1)} of ${A_FOOD(food)}. ${who2} eats the same amount of a second ${food} of the same size, but that one was cut into ${d2} equal pieces. What fraction did ${who2} eat?`
          : `On a number line, which fraction is at the same point as ${fr(n1, d1)}?`;
      const w = [];
      const add = (a, b, note) => { if (a > 0 && b > 1 && a <= b && !eqv(a, b, n1, d1)) w.push(tw(fr(a, b), note)); };
      add(n1, d2, `${n1}/${d2} has the same top number, but ${d2} equal parts makes smaller pieces, so it is not the same amount.`);
      if (d2 > d1) add(n1 + (d2 - d1), d2, `That adds ${d2 - d1} to the top and the bottom. Equal fractions come from multiplying (or dividing) both numbers by the same number.`);
      else add(n1 - (d1 - d2), d2, `That subtracts ${d1 - d2} from the top and the bottom. Equal fractions come from multiplying (or dividing) both numbers by the same number.`);
      add(d2 - n2, d2, 'That is the fraction that is left over, not the same amount.');
      add(n2, d1 > n2 ? d1 : d2 + 2, 'The bottom number must be changed by the same multiplier as the top number.');
      add(n1 + 1, d1 + 1, 'Adding 1 to both numbers does not keep the fraction the same.');
      add(n2 + 1, d2, `${n2 + 1}/${d2} is a different amount than ${fr(n1, d1)}.`);
      return mk(R, d, {
        time: 40, stem, correct: fr(n2, d2), wrongs: w,
        rationale: `${fr(n1, d1)} = ${fr(n2, d2)} because the top and bottom are both multiplied (or divided) by ${d2 > d1 ? d2 / d1 : d1 / d2}. The same amount of the whole is shaded, just in ${d2} equal parts instead of ${d1}.`,
      });
    }
    if (kind === 'eqmissing') {
      const bars = R.chance(0.5);
      const stem = bars
        ? `Bar A is cut into ${d1} equal parts with ${n1} shaded. Bar B is the same size but cut into ${d2} equal parts. How many parts of Bar B must be shaded to match Bar A?`
        : `${who} knows that ${fr(n1, d1)} = ?/${d2}. What number goes where the ? is?`;
      return mk(R, d, {
        time: 40, stem, correct: String(n2),
        wrongs: [
          tw(n1, `The top number must change too. The bottom was multiplied by ${d2 / d1}, so the top is multiplied by ${d2 / d1} as well.`),
          tw(n1 + (d2 - d1), `That adds ${d2 - d1} to the top. Equal fractions come from multiplying both numbers by the same number.`),
          tw(d2, 'That is the bottom number (the total number of parts), not the shaded number.'),
          tw(n2 + 1, `Check: ${n2 + 1}/${d2} is a different amount.`),
          tw(n2 - 1, `Check: ${n2 - 1}/${d2} is a different amount.`),
        ].filter((w) => Number(w.t) > 0),
        rationale: `${d1} × ${d2 / d1} = ${d2}, so multiply the top by ${d2 / d1} too: ${n1} × ${d2 / d1} = ${n2}. So ${fr(n1, d1)} = ${fr(n2, d2)}.`,
      });
    }
    // eqmissing2: missing denominator
    return mk(R, d, {
      time: 45, stem: `${who} knows that ${fr(n1, d1)} = ${n2}/?. What number goes where the ? is?`, correct: String(d2),
      wrongs: [
        tw(d1, 'That is the original bottom number. When the top changes from ' + n1 + ' to ' + n2 + ', the bottom must change too.'),
        tw(d1 + (n2 - n1), `That adds ${n2 - n1} to the bottom. Equal fractions come from multiplying both numbers by the same number.`),
        tw(n2, 'That is the top number. The question asks for the bottom number.'),
        tw(d2 + 1, `Check: ${n2}/${d2 + 1} is a different amount than ${fr(n1, d1)}.`),
        tw(d2 - 1, `Check: ${n2}/${d2 - 1} is a different amount than ${fr(n1, d1)}.`),
      ].filter((w) => Number(w.t) > 1),
      rationale: `${n1} × ${n2 / n1} = ${n2}, so multiply the bottom by ${n2 / n1} too: ${d1} × ${n2 / n1} = ${d2}. So ${fr(n1, d1)} = ${fr(n2, d2)}.`,
    });
  }
  if (kind === 'half') {
    const proper = []; for (const dd of DENS) for (let n = 1; n < dd; n++) proper.push([n, dd]);
    const greater = proper.filter(([n, dd]) => 2 * n > dd); const small = proper.filter(([n, dd]) => 2 * n < dd); const equal = proper.filter(([n, dd]) => 2 * n === dd);
    const askG = R.chance(0.5);
    const [cn, cdn] = R.pick(askG ? greater : small);
    const others = R.shuffle(askG ? small : greater).filter(([n, dd]) => fr(n, dd) !== fr(cn, cdn)).slice(0, 3);
    const eq = R.pick(equal);
    const wr = [...others.map(([n, dd]) => tw(fr(n, dd), `${n}/${dd} is ${askG ? 'less' : 'greater'} than 1/2, because half of ${dd} is ${dd / 2} and ${n} is ${askG ? 'less' : 'more'} than ${dd / 2}.`)),
      tw(fr(eq[0], eq[1]), `${eq[0]}/${eq[1]} is exactly equal to 1/2 (half of ${eq[1]} is ${eq[1] / 2}), so it is not ${askG ? 'greater' : 'less'} than 1/2.`)];
    return mk(R, d, {
      time: 35, stem: `${who} is comparing fractions to 1/2. Which fraction is ${askG ? 'greater' : 'less'} than 1/2?`, correct: fr(cn, cdn), wrongs: wr,
      rationale: `Half of ${cdn} is ${cdn / 2}. ${cn} is ${askG ? 'more' : 'less'} than ${cdn / 2}, so ${cn}/${cdn} is ${askG ? 'greater' : 'less'} than 1/2.`,
    });
  }
  if (kind === 'whole2') {
    const w = R.pick([2, 3]); const den = R.pick([2, 3, 4, 6]);
    const c = fr(w * den, den);
    const cand = [
      [fr(w, den), `${w}/${den} is less than 1 whole, because the top is smaller than the bottom.`],
      [fr(w + den, den), `${w + den}/${den} is ${(w + den) / den} wholes, not ${w}.`],
      [fr(den, w), `${den}/${w} has the numbers flipped. It equals ${den / w}, not ${w}.`],
      [fr(w * den, w), `${w * den}/${w} equals ${den}, not ${w}.`],
      [fr(w * den - 1, den), `${w * den - 1}/${den} is just under ${w} wholes.`],
    ].filter(([t]) => { const [a, b] = t.split('/').map(Number); return a !== w * b; });
    return mk(R, d, {
      time: 40, stem: `${who} is thinking of the whole number ${w}. Which fraction is equal to ${w}?`, correct: c,
      wrongs: cand.map(([t, n]) => tw(t, n)),
      rationale: `Each whole has ${den} pieces of size 1/${den}. ${w} wholes have ${w} × ${den} = ${w * den} pieces, so ${w} = ${c}.`,
    });
  }
  if (kind === 'cmpmix') {
    const askBig = R.chance(0.5);
    const pool = []; const seen = new Set();
    for (const dd of DENS) for (let n = 1; n < dd; n++) { const k = (n / dd).toFixed(5); if (!seen.has(k)) { seen.add(k); pool.push([n, dd]); } }
    const pick = R.shuffle(pool).slice(0, 4).sort((a, b) => a[0] / a[1] - b[0] / b[1]);
    const dens = new Set(pick.map((x) => x[1]));
    if (dens.size < 3) return null;
    const t = askBig ? pick[3] : pick[0];
    const t24 = (t[0] * 24) / t[1];
    return mk(R, d, {
      time: 55, stem: `${who} wrote four fractions. Which fraction is the ${askBig ? 'greatest' : 'least'}?`, correct: fr(t[0], t[1]),
      wrongs: pick.filter((x) => x !== t).map((x) => tw(fr(x[0], x[1]), `${fr(x[0], x[1])} = ${(x[0] * 24) / x[1]}/24, which is ${askBig ? 'less' : 'greater'} than ${fr(t[0], t[1])} = ${t24}/24.`)),
      rationale: `Compare by renaming with the same bottom number: ${pick.map((x) => `${fr(x[0], x[1])} = ${(x[0] * 24) / x[1]}/24`).join(', ')}. The ${askBig ? 'greatest' : 'least'} is ${fr(t[0], t[1])}.`,
    });
  }
  // nlbig: number line from 0 to 2
  const N = R.pick([2, 3, 4]); const K = R.int(N + 1, 2 * N - 1);
  return mk(R, d, {
    time: 50, stem: `A number line goes from 0 to 2. Each whole is cut into ${N} equal parts. Point P is at the ${ord(K)} mark after 0. What fraction names point P?`, correct: fr(K, N),
    wrongs: [
      tw(fr(K, 2 * N), `That treats the whole line (0 to 2) as one whole. Each whole from 0 to 1 and 1 to 2 is cut into ${N} parts, so the bottom number is ${N}.`),
      tw(fr(K - N, N), `That only counts the steps in the second whole. P is ${K} steps from 0.`),
      tw(fr(N, K), 'The parts in one whole go on the bottom, and the steps from 0 go on the top.'),
      tw(fr(K, N + 1), `The bottom number is the number of equal parts in one whole, which is ${N}.`),
      tw(fr(K + 1, N), `That is one step too far. P is ${K} steps from 0.`),
    ],
    rationale: `Each step is 1/${N}. P is ${K} steps from 0, so it is at ${K}/${N}. (That is more than 1 whole, because ${K} is more than ${N}.)`,
  });
}

// ============================================================================
// FRACTIONS as numbers: partitions, unit fractions of sets, ordering, same-denominator add/sub
// ============================================================================
const SETS = [['marbles', 'blue'], ['beads', 'red'], ['flowers', 'yellow'], ['balloons', 'green'], ['crayons', 'purple'], ['stickers', 'silver']];
function fractionOps(R, d) {
  let kinds;
  if (d <= 1) kinds = ['partition', 'unitset'];
  else if (d <= 2) kinds = ['partition', 'unitset', 'unitset'];
  else if (d <= 3) kinds = ['partition', 'unitset', 'setfrac'];
  else if (d <= 4) kinds = ['partition2', 'unitset', 'setfrac', 'howmany', 'order'];
  else if (d <= 5) kinds = ['howmany', 'order', 'setfrac', 'unitset', 'partition2'];
  else if (d <= 6) kinds = ['howmany', 'order', 'unitset', 'unitset2'];
  else if (d <= 7) kinds = ['unitset2', 'order', 'howmany2', 'setfrac'];
  else if (d <= 8) kinds = ['unitset2', 'howmany2', 'add', 'order'];
  else if (d <= 9) kinds = ['add', 'sub', 'howmany2', 'unitset2', 'add'];
  else kinds = ['add', 'add3', 'sub', 'howmany3', 'unitset2', 'sub', 'add3'];
  const kind = R.pick(kinds);
  const [who, who2] = two(R);
  const food = R.pick(FOODS);
  const things = R.pick(THINGS);

  if (kind === 'partition') {
    const n = d <= 1 ? R.pick([2, 4]) : R.pick([2, 3, 4, 6, 8]);
    const shape = R.pick(['square', 'circle', 'rectangle', 'paper strip', 'sandwich', 'pizza']);
    return mk(R, d, {
      time: 30, stem: `${who} wants to show ${DNAME[n]}. How should ${who} cut a ${shape}?`, correct: `Into ${n} equal parts`,
      wrongs: [
        tw(`Into ${n} parts of different sizes`, `${DNAME[n][0].toUpperCase() + DNAME[n].slice(1)} must be EQUAL parts. Unequal parts cannot be named with the same fraction.`),
        tw(`Into ${n - 1} equal part${n - 1 === 1 ? '' : 's'}`, `${n - 1} equal parts would be ${DNAME[n - 1] || 'a different fraction'}, not ${DNAME[n]}.`),
        tw(`Into ${n + 1} equal parts`, `${n + 1} equal parts would make ${DNAME[n + 1] || 'smaller pieces'}, not ${DNAME[n]}.`),
        tw(`Into ${n * 2} equal parts`, `${n * 2} equal parts is a different fraction, not ${DNAME[n]}.`),
      ],
      rationale: `${DNAME[n][0].toUpperCase() + DNAME[n].slice(1)} are ${n} EQUAL parts of a whole. Each part is 1/${n}.`,
    });
  }
  if (kind === 'partition2') {
    const n = R.pick(DENS.filter((x) => x >= 3));
    const shape = R.pick(['rectangle', 'paper strip', 'cake', 'garden', 'flag']);
    return mk(R, d, {
      time: 35, stem: `A ${shape} is cut into equal parts. Each part is 1/${n} of the whole ${shape}. How many equal parts are there?`, correct: String(n),
      wrongs: [
        tw(n - 1, `That counts the cuts, not the parts. The bottom number ${n} tells how many equal parts there are.`),
        tw(n + 1, `The bottom number ${n} is the number of equal parts, so there are not ${n + 1}.`),
        tw(1, 'The top number 1 shows that each piece is 1 part. The bottom number tells how many parts there are in all.'),
        tw(n * 2, `That doubles it. The bottom number is already the number of parts: ${n}.`),
      ],
      rationale: `In a fraction the bottom number tells how many EQUAL parts are in the whole. Each part is 1/${n}, so there are ${n} parts.`,
    });
  }
  if (kind === 'unitset') {
    const den = d <= 2 ? 2 : d <= 3 ? R.pick([2, 3, 4]) : d <= 5 ? R.pick([2, 3, 4, 5, 6]) : R.pick([2, 3, 4, 5, 6, 8, 10]);
    const q = R.int(2, d <= 3 ? 6 : 9); const n = den * q;
    const stem = R.chance(0.5)
      ? `${who} has ${n} ${things}. ${who} gives away 1/${den} of them. How many ${things} does ${who} give away?`
      : `What is 1/${den} of ${n}?`;
    return mk(R, d, {
      time: 35, stem, correct: String(q),
      wrongs: [
        tw(n - q, `That is how many are LEFT. The question asks for 1/${den} of the ${n}.`),
        tw(den, `That is the bottom number. Divide ${n} into ${den} equal groups to find one group.`),
        tw(n * den, `That multiplies. Finding 1/${den} of a number is the same as dividing it by ${den}.`),
        tw(n - den, 'That subtracts the bottom number. Divide instead.'),
        tw(q + 1, `Check: ${den} equal groups of ${q + 1} make ${den * (q + 1)}, not ${n}.`),
        tw(q - 1, `Check: ${den} equal groups of ${q - 1} make ${den * (q - 1)}, not ${n}.`),
      ],
      rationale: `1/${den} of ${n} means ${n} split into ${den} equal groups. ${n} ÷ ${den} = ${q}.`,
    });
  }
  if (kind === 'unitset2') {
    const den = d <= 7 ? R.pick([3, 4, 5, 6]) : R.pick([3, 4, 5, 6, 8]);
    const num = R.int(2, den - 1); const q = R.int(2, d >= 9 ? 12 : 9); const n = den * q; const c = num * q;
    return mk(R, d, {
      time: 50, stem: R.chance(0.5) ? `${who} has ${n} ${things}. ${num}/${den} of them are in a box. How many ${things} are in the box?` : `What is ${num}/${den} of ${n}?`, correct: String(c),
      wrongs: [
        tw(q, `That is only 1/${den} of ${n}. ${num}/${den} is ${num} of those equal parts.`),
        tw(n / num === Math.floor(n / num) ? n / num : n - c, `That divides by the top number. Divide by the BOTTOM number (${den}) first, then multiply by ${num}.`),
        tw(n - c, `That is the part that is NOT in the box (${den - num}/${den} of ${n}).`),
        tw(c + q, `That is ${num + 1}/${den} of ${n}, one part too many.`),
        tw(c - q, `That is ${num - 1}/${den} of ${n}, one part too few.`),
      ],
      rationale: `Split ${n} into ${den} equal groups: ${n} ÷ ${den} = ${q}. Then take ${num} of those groups: ${num} × ${q} = ${c}.`,
    });
  }
  if (kind === 'setfrac') {
    const [it, col] = R.pick(SETS);
    const n = R.pick(d <= 4 ? [4, 6, 8] : [3, 4, 5, 6, 8, 10]); const k = R.int(1, n - 1);
    return mk(R, d, {
      time: 35, stem: `${who} has ${n} ${it}. ${k} of them ${k === 1 ? 'is' : 'are'} ${col}. What fraction of the ${it} are ${col}?`, correct: fr(k, n),
      wrongs: [
        tw(fr(n, k), `The total number of ${it} goes on the bottom, and the number that are ${col} goes on the top.`),
        tw(fr(k, n - k), `That compares ${col} ${it} to the other ones. The bottom number must be ALL ${n} ${it}.`),
        tw(fr(n - k, n), `That is the fraction that are NOT ${col}.`),
        tw(fr(k, n + 1), `There are ${n} ${it} in all, so the bottom number is ${n}.`),
      ],
      rationale: `${k} of the ${n} ${it} ${k === 1 ? 'is' : 'are'} ${col}, so the fraction is ${k}/${n}.`,
    });
  }
  if (kind === 'howmany' || kind === 'howmany2' || kind === 'howmany3') {
    if (kind === 'howmany') {
      const den = R.pick(DENS);
      const stem = R.pick([
        `${who} cuts ${A_FOOD(food)} into pieces that are each 1/${den} of the whole. How many pieces make 1 whole ${food}?`,
        `How many pieces of size 1/${den} are needed to make 1 whole?`,
        `${who} uses a 1/${den} cup scoop. How many scoops fill 1 whole cup?`,
      ]);
      return mk(R, d, {
        time: 30, stem, correct: String(den),
        wrongs: [tw(1, `One piece of size 1/${den} is only a small part of the whole.`), tw(den - 1, `${den - 1} pieces of size 1/${den} make ${den - 1}/${den}, which is not a whole yet.`), tw(den + 1, `${den + 1} pieces of size 1/${den} make more than 1 whole.`), tw(den * 2, `${den * 2} pieces of size 1/${den} make 2 wholes.`)],
        rationale: `Each piece is 1/${den}, so ${den} of them make ${den}/${den}, which is 1 whole.`,
      });
    }
    if (kind === 'howmany2') {
      const den = R.pick([2, 3, 4, 6]); const w = R.pick([2, 3]);
      return mk(R, d, {
        time: 40, stem: `${who} has pieces that are each 1/${den} of a ${food}. How many pieces make ${w} wholes?`, correct: String(w * den),
        wrongs: [tw(den, `${den} pieces make just 1 whole. ${w} wholes need ${w} groups of ${den}.`), tw(den + w, 'That adds. Each whole needs ' + den + ' pieces, so multiply.'), tw(w, `That is the number of wholes, not the number of pieces. Each whole needs ${den} pieces.`), tw(w * den + 1, `Check: ${w * den + 1} pieces is more than ${w} wholes.`), tw(w * den - 1, `Check: ${w * den - 1} pieces is less than ${w} wholes.`)],
        rationale: `1 whole = ${den} pieces of 1/${den}. ${w} wholes = ${w} × ${den} = ${w * den} pieces.`,
      });
    }
    const trip = R.pick([[3, 4, 8], [1, 2, 6], [1, 2, 8], [2, 3, 6], [1, 2, 4], [1, 3, 6], [1, 4, 8], [3, 4, 8]]);
    const [a, b, den] = trip; const c = (a * den) / b;
    if (!Number.isInteger(c)) return null;
    return mk(R, d, {
      time: 55, stem: `${who} has ${a}/${b} of a ${food} left, and it is made of pieces that are each 1/${den} of the whole. How many pieces is that?`, correct: String(c),
      wrongs: [tw(a, `That is the top number. ${a}/${b} needs to be renamed with ${den} as the bottom number.`), tw(den, `That is all the pieces in the whole ${food}. Only ${a}/${b} of it is left.`), tw(b, 'That is the bottom number of the first fraction, not the number of small pieces.'), tw(c + 1, `Check: ${c + 1}/${den} is more than ${a}/${b}.`), tw(c - 1, `Check: ${c - 1}/${den} is less than ${a}/${b}.`)],
      rationale: `${a}/${b} = ${c}/${den} (multiply the top and bottom by ${den / b}). So ${a}/${b} is ${c} pieces of size 1/${den}.`,
    });
  }
  if (kind === 'order') {
    const same = R.chance(0.5) ? 'den' : 'num';
    const asc = R.chance(0.6);
    let fracs;
    if (same === 'den') {
      const D = R.pick([6, 8]); const nums = R.shuffle([...Array(D - 1).keys()].map((x) => x + 1)).slice(0, 3);
      fracs = nums.map((x) => [x, D]);
    } else {
      const num = R.pick([1, 1, 2]); const dens = R.shuffle(DENS.filter((x) => x > num)).slice(0, 3);
      fracs = dens.map((x) => [num, x]);
    }
    const val = (f) => f[0] / f[1];
    const sorted = fracs.slice().sort((a, b) => (asc ? val(a) - val(b) : val(b) - val(a)));
    const key = (arr) => arr.map((f) => fr(f[0], f[1])).join(', ');
    const rev = sorted.slice().reverse();
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const wrongs = perms.map((p) => p.map((i) => fracs[i])).filter((l) => key(l) !== key(sorted)).map((l) => tw(key(l), key(l) === key(rev)
      ? (same === 'num' ? 'That list is in the opposite order. With the same top number, a bigger bottom number means smaller pieces, so the fraction is smaller.' : 'That list is in the opposite order.')
      : 'Two of the fractions are in the wrong places. Compare each pair.'));
    return mk(R, d, {
      time: 45, stem: `${who} wants to put these fractions in order from ${asc ? 'least to greatest' : 'greatest to least'}. Which list is correct?`, correct: key(sorted), wrongs,
      rationale: same === 'den' ? `The bottom numbers are the same, so compare the top numbers. In order: ${key(sorted)}.` : `The top numbers are the same, so compare the piece sizes: more equal parts means smaller pieces. In order: ${key(sorted)}.`,
    });
  }
  if (kind === 'add') {
    const den = d <= 8 ? R.pick([4, 6, 8]) : R.pick([4, 6, 8]);
    const a = R.int(1, den - 2); const b = R.int(1, den - a - (d >= 10 ? 0 : 1)); const s = a + b;
    const cand = [
      [fr(s, 2 * den), 'The bottom numbers were added too. When the pieces are the same size, only the tops are added; the bottom stays the same.'],
      [fr(Math.abs(a - b), den), 'That subtracts the tops. The problem asks for the total, so add.'],
      [fr(s, den + 1), 'The bottom number should stay the same. The pieces do not change size.'],
      [fr(s + 1, den), `Check the addition: ${a} + ${b} = ${s}.`],
      [fr(s - 1, den), `Check the addition: ${a} + ${b} = ${s}.`],
    ].filter(([t]) => { const [x, y] = t.split('/').map(Number); return x > 0 && !eqv(x, y, s, den); });
    const ctx = R.chance(0.6);
    return mk(R, d, {
      time: 50, stem: ctx ? `${who} ate ${fr(a, den)} of a ${food}. ${who2} ate ${fr(b, den)} of the same ${food}. What fraction of the ${food} did they eat in all?` : `${fr(a, den)} + ${fr(b, den)} = ?`, correct: fr(s, den),
      wrongs: cand.map(([t, n]) => tw(t, n)),
      rationale: `The pieces are all ${DNAME[den]}, so add the tops and keep the bottom: ${a} + ${b} = ${s}. The answer is ${fr(s, den)}${s === den ? ', which is 1 whole' : ''}.`,
    });
  }
  if (kind === 'add3') {
    const den = R.pick([6, 8, 10]);
    const a = R.int(1, den - 3), b = R.int(1, den - a - 2), c3 = R.int(1, den - a - b); const s3 = a + b + c3;
    return mk(R, d, {
      time: 60, stem: `${who} ate ${fr(a, den)} of a ${food} in the morning, ${fr(b, den)} at lunch, and ${fr(c3, den)} at dinner. All the pieces were the same size. What fraction of the ${food} did ${who} eat in all?`, correct: fr(s3, den),
      wrongs: [
        tw(fr(s3, den * 3), 'The bottom numbers were added too. When the pieces are the same size, only the tops are added.'),
        tw(fr(a + b, den), `That leaves out the ${fr(c3, den)} eaten at dinner.`),
        tw(fr(s3 + 1, den), `Check the addition: ${a} + ${b} + ${c3} = ${s3}.`),
        tw(fr(s3 - 1, den), `Check the addition: ${a} + ${b} + ${c3} = ${s3}.`),
        tw(fr(s3, den + 1), 'The bottom number stays the same because the pieces do not change size.'),
      ],
      rationale: `The pieces are all ${DNAME[den]}, so add the tops: ${a} + ${b} + ${c3} = ${s3}. The answer is ${fr(s3, den)}.`,
    });
  }
  // sub: whole minus a fraction (or two same-denominator fractions)
  const den = R.pick([4, 6, 8]);
  const useWhole = R.chance(0.6);
  if (useWhole) {
    const a = R.int(1, den - 1); const c = den - a;
    return mk(R, d, {
      time: 50, stem: `${who} ate ${fr(a, den)} of a ${food}. What fraction of the ${food} is left?`, correct: fr(c, den),
      wrongs: [
        tw(fr(a, den), `That is the part ${who} ate, not the part that is left.`),
        tw(fr(c, a), `The bottom number must be the total number of equal pieces, ${den}.`),
        tw(fr(c, den + 1), `The pieces are all the same size, so the bottom number stays ${den}.`),
        tw(fr(c + 1, den), `Check: ${a} + ${c + 1} = ${a + c + 1}, which is more than ${den}.`),
        tw(fr(c - 1, den), `Check: ${a} + ${c - 1} = ${a + c - 1}, which is less than ${den}.`),
      ].filter((w) => !w.t.startsWith('0/')),
      rationale: `The whole ${food} is ${den}/${den}. ${den}/${den} − ${a}/${den} = ${c}/${den}.`,
    });
  }
  const a = R.int(2, den - 1); const b = R.int(1, a - 1); const c = a - b;
  return mk(R, d, {
    time: 50, stem: `${who} has ${fr(a, den)} of a ${food}. ${who} gives ${fr(b, den)} of the same ${food} to ${who2}. What fraction of the ${food} does ${who} have left?`, correct: fr(c, den),
    wrongs: [
      tw(fr(a + b, den), 'That adds. Giving some away means subtracting.'),
      tw(fr(c, a), `The bottom number is the number of equal pieces in the whole (${den}), and it stays the same.`),
      tw(fr(c, den + 1), `The pieces are all the same size, so the bottom number stays ${den}.`),
      tw(fr(c + 1, den), `Check: ${a} − ${b} = ${c}.`),
      tw(fr(b, den), `That is the part given away, not the part ${who} has left.`),
    ].filter((w) => !w.t.endsWith('/1') && !w.t.startsWith('0/')),
    rationale: `Same size pieces, so subtract the tops and keep the bottom: ${a} − ${b} = ${c}. The answer is ${fr(c, den)}.`,
  });
}

export const GRADE3_MATH_A = {
  'math.place-value': { gen: placeValue, range: [1, 10], count: 130 },
  'math.add-sub': { gen: addSub, range: [1, 10], count: 130 },
  'math.multiply': { gen: multiply, range: [1, 10], count: 130 },
  'math.divide': { gen: divide, range: [1, 10], count: 130 },
  'math.factors': { gen: factors, range: [1, 10], count: 130 },
  'math.fraction-equiv': { gen: fractionEquiv, range: [1, 10], count: 130 },
  'math.fraction-ops': { gen: fractionOps, range: [1, 10], count: 130 },
};
