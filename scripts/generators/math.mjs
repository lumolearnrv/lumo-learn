// Math computation generators. Every answer is computed by code (correct by construction);
// distractors come from explicit, named student error models, so every wrong answer teaches.
import { fmt, gcd, lcm, NAMES, makeItem } from './util.mjs';

const P10 = (k) => 10 ** k;
const digitsOf = (n) => String(n).length;
const randN = (R, digits) => R.int(P10(digits - 1), P10(digits) - 1);
const place = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands', 'millions'];

// ---------- place value ----------
function placeValue(R, d) {
  const kind = R.pick(['digit', 'round', 'expanded', 'compare', 'tentimes']);
  const len = d <= 3 ? 4 : d <= 6 ? 5 : 7;
  if (kind === 'digit') {
    const digs = R.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len);
    if (digs[0] === 0) { const k = digs.findIndex((x) => x !== 0); [digs[0], digs[k]] = [digs[k], digs[0]]; }
    const n = Number(digs.join(''));
    const idxs = digs.map((x, i) => i).filter((i) => digs[i] !== 0);
    const i = R.pick(idxs); const dg = digs[i]; const p = len - 1 - i;
    const val = dg * P10(p);
    return makeItem(R, {
      diff: d, time: 25, stem: `What is the value of the digit ${dg} in ${fmt(n)}?`, correct: fmt(val),
      wrongs: [
        { t: fmt(dg), n: `That is the digit by itself (its face value). The value depends on its place: the ${dg} is in the ${place[p]} place.` },
        { t: fmt(dg * P10(p + 1)), n: `That is one place too far left (${place[p + 1] || 'next place'}). Count places from the right: ones, tens, hundreds...` },
        ...(p > 0 ? [{ t: fmt(dg * P10(p - 1)), n: `That is one place too far right. The ${dg} is in the ${place[p]} place, not the ${place[p - 1]} place.` }] : []),
        { t: fmt(dg * P10(Math.max(0, p - 2)) + 0), n: 'Count the zeros carefully: the place value has one zero for each place to the right of the digit.' },
      ],
      rationale: `The ${dg} is in the ${place[p]} place, so its value is ${dg} × ${fmt(P10(p))} = ${fmt(val)}.`,
    });
  }
  if (kind === 'round') {
    const to = R.pick(d <= 3 ? [10, 100] : d <= 6 ? [10, 100, 1000] : [100, 1000, 10000]);
    const n = randN(R, Math.max(len, Math.log10(to) + 2));
    const down = Math.floor(n / to) * to; const up = down + to;
    const correct = n - down >= to / 2 ? up : down;
    const other = correct === up ? down : up;
    const lower = to === 10 ? 100 : to * 10;
    return makeItem(R, {
      diff: d, time: 30, stem: `Round ${fmt(n)} to the nearest ${fmt(to)}.`, correct: fmt(correct),
      wrongs: [
        { t: fmt(other), n: `That rounds the wrong way. Look at the digit one place to the right: 5 or more rounds up, 4 or less rounds down.` },
        { t: fmt(Math.round(n / lower) * lower), n: `That rounds to the nearest ${fmt(lower)} instead of the nearest ${fmt(to)}.` },
        { t: fmt(down === correct ? up + to : down - to), n: 'That moves too far; rounding only goes to the closest multiple.' },
        { t: fmt(Math.round(n / (to / 10)) * (to / 10)), n: `That rounds to a smaller place (nearest ${fmt(to / 10)}), not the nearest ${fmt(to)}.` },
      ],
      rationale: `Find the ${fmt(to)} place, then look at the digit to its right. ${fmt(n)} is between ${fmt(down)} and ${fmt(up)}; it is ${n - down >= to / 2 ? 'at least halfway, so it rounds up' : 'less than halfway, so it rounds down'} to ${fmt(correct)}.`,
    });
  }
  if (kind === 'expanded') {
    const n = randN(R, d <= 4 ? 4 : 5);
    const s = String(n);
    const parts = [...s].map((c, i) => (c === '0' ? null : Number(c) * P10(s.length - 1 - i))).filter(Boolean);
    if (parts.length < 3) return null;
    const correct = parts.map(fmt).join(' + ');
    const swapPlace = parts.map((v, i) => (i === 1 ? fmt(v / 10 || v) : fmt(v))).join(' + ');
    const noZeros = parts.map((v, i) => (i === 0 ? fmt(v / 10) : fmt(v))).join(' + ');
    const face = [...s].filter((c) => c !== '0').join(' + ');
    return makeItem(R, {
      diff: d, time: 35, stem: `Which shows ${fmt(n)} in expanded form?`, correct,
      wrongs: [
        { t: swapPlace, n: 'One of the values has the wrong number of zeros, so a digit is in the wrong place.' },
        { t: noZeros, n: 'The first digit was given one place too few; it should be worth its full place value.' },
        { t: face, n: 'These are just the digits; expanded form uses each digit’s place value (like 400, not 4).' },
        { t: parts.slice(0, -1).map(fmt).join(' + ') || '0', n: 'A part of the number is missing.' },
      ],
      rationale: `Write each non-zero digit with its place value and add: ${correct} = ${fmt(n)}.`,
    });
  }
  if (kind === 'compare') {
    const base = randN(R, len);
    const nums = new Set([base]);
    while (nums.size < 4) {
      const s = String(base).split('');
      const i = R.int(0, s.length - 1);
      s[i] = String(R.int(i === 0 ? 1 : 0, 9));
      nums.add(Number(s.join('')));
    }
    const arr = [...nums];
    const big = Math.max(...arr);
    const askBig = R.chance(0.5);
    const target = askBig ? big : Math.min(...arr);
    const mostSimilar = (x) => {
      const a = String(target), b = String(x); let i = 0;
      while (a[i] === b[i]) i++;
      return i;
    };
    return makeItem(R, {
      diff: d, time: 25, stem: `Which number is the ${askBig ? 'greatest' : 'least'}?`, correct: fmt(target),
      wrongs: arr.filter((x) => x !== target).map((x) => {
        const i = mostSimilar(x);
        return { t: fmt(x), n: `Compare digit by digit from the left. The first difference is in the ${place[String(x).length - 1 - i]} place, and ${fmt(x)} is ${askBig ? 'smaller' : 'larger'} there.` };
      }),
      rationale: `Compare from the left, place by place. The first place where the numbers differ decides it, so the ${askBig ? 'greatest' : 'least'} is ${fmt(target)}.`,
    });
  }
  // tentimes
  const dg = R.int(2, 9); const p = R.int(1, 3);
  const nTxt = fmt(dg * P10(p + 1) + dg * P10(p));
  return makeItem(R, {
    diff: Math.max(d, 4), time: 40, stem: `In ${nTxt}, the first ${dg} is worth how many times as much as the second ${dg}?`, correct: '10',
    wrongs: [
      { t: '100', n: 'The two digits are in neighboring places, so one is 10 times the other, not 100 times.' },
      { t: String(dg), n: 'The digit itself does not tell the value ratio; compare the place values.' },
      { t: '1', n: 'They are in different places, so their values are not equal.' },
      { t: '1,000', n: 'They are only one place apart, so the ratio is 10.' },
    ],
    rationale: 'Each place is worth 10 times the place to its right, so a digit in the next place to the left is worth 10 times as much.',
  });
}

// ---------- add / subtract ----------
function addSub(R, d) {
  const len = d <= 3 ? 3 : d <= 6 ? 4 : d <= 8 ? 5 : 6;
  const kind = R.pick(['add', 'sub', 'missing', 'estimate']);
  if (kind === 'add') {
    let a = randN(R, len), b = randN(R, len - (R.chance(0.3) ? 1 : 0));
    const c = a + b; const k = R.int(0, Math.min(len - 1, 3));
    return makeItem(R, {
      diff: d, time: 35, stem: `${fmt(a)} + ${fmt(b)} = ?`, correct: fmt(c),
      wrongs: [
        { t: fmt(c - P10(k + 1)), n: `A carry was forgotten when adding the ${place[k]} column.` },
        { t: fmt(c + P10(k)), n: `A carry was added twice (or the ${place[k]} digits were added wrongly).` },
        { t: fmt(c - P10(k)), n: `The ${place[k]} column is off by one; re-add that column.` },
        { t: fmt(c + P10(k + 1)), n: 'An extra regroup was made; check what carries into the next column.' },
      ],
      rationale: `Line up the places and add from the right, carrying when a column makes 10 or more: ${fmt(a)} + ${fmt(b)} = ${fmt(c)}.`,
    });
  }
  if (kind === 'sub') {
    let a = randN(R, len), b = randN(R, len - 1);
    if (b >= a) [a, b] = [b + P10(len - 1), a];
    const c = a - b;
    const sa = String(a).padStart(len + 1, '0'), sb = String(b).padStart(len + 1, '0');
    const noBorrow = Number([...sa].map((ch, i) => Math.abs(Number(ch) - Number(sb[i]))).join(''));
    return makeItem(R, {
      diff: d, time: 35, stem: `${fmt(a)} − ${fmt(b)} = ?`, correct: fmt(c),
      wrongs: [
        { t: fmt(noBorrow), n: 'In some column the smaller digit was subtracted from the larger no matter which was on top. Regroup (borrow) instead.' },
        { t: fmt(c + 10), n: 'A borrow was not taken back off the next column.' },
        { t: fmt(c - 100), n: 'A borrowing mistake in the hundreds column.' },
        { t: fmt(a + b), n: 'That adds the numbers; the question asks for the difference.' },
      ],
      rationale: `Subtract column by column from the right, regrouping when the top digit is smaller. Check by adding: ${fmt(c)} + ${fmt(b)} = ${fmt(a)}.`,
    });
  }
  if (kind === 'missing') {
    const total = randN(R, len); const part = R.int(P10(len - 2), total - 1);
    const ans = total - part;
    return makeItem(R, {
      diff: d + 1, time: 40, stem: `? + ${fmt(part)} = ${fmt(total)}`, correct: fmt(ans),
      wrongs: [
        { t: fmt(total + part), n: 'That adds the two numbers. To find a missing addend, subtract the known part from the total.' },
        { t: fmt(ans + 100), n: 'A borrowing mistake when subtracting.' },
        { t: fmt(ans - 10), n: 'A borrowing mistake when subtracting.' },
        { t: fmt(ans + 1), n: 'Off by one; check by adding the answer back.' },
      ],
      rationale: `The missing part is the total minus the known part: ${fmt(total)} − ${fmt(part)} = ${fmt(ans)}. Check: ${fmt(ans)} + ${fmt(part)} = ${fmt(total)}.`,
    });
  }
  const roundTo = len >= 5 ? 1000 : len === 4 ? 100 : 10;
  const a = randN(R, len), b = randN(R, len);
  const ra = Math.round(a / roundTo) * roundTo, rb = Math.round(b / roundTo) * roundTo;
  const est = ra + rb;
  return makeItem(R, {
    diff: d + 1, time: 40, stem: `Estimate ${fmt(a)} + ${fmt(b)} by rounding each number to the nearest ${fmt(roundTo)}.`, correct: fmt(est),
    wrongs: [
      { t: fmt(a + b), n: 'That is the exact sum. The question asks for an estimate from the rounded numbers.' },
      { t: fmt(Math.floor(a / roundTo) * roundTo + Math.floor(b / roundTo) * roundTo), n: 'Both numbers were rounded down. Rounding looks at the next digit: 5 or more rounds up.' },
      { t: fmt(ra + rb + roundTo), n: 'One of the numbers was rounded up when it should have rounded down.' },
      { t: fmt(Math.ceil(a / roundTo) * roundTo + Math.ceil(b / roundTo) * roundTo), n: 'Both numbers were rounded up. Rounding looks at the next digit.' },
    ],
    rationale: `Round each number: ${fmt(a)} → ${fmt(ra)} and ${fmt(b)} → ${fmt(rb)}. Then add: ${fmt(ra)} + ${fmt(rb)} = ${fmt(est)}.`,
  });
}

// ---------- multiplication ----------
function multiply(R, d) {
  let a, b;
  if (d <= 2) { a = R.int(11, 49); b = R.int(2, 5); }
  else if (d <= 4) { a = R.int(21, 99); b = R.int(3, 9); }
  else if (d <= 5) { a = R.int(101, 999); b = R.int(3, 9); }
  else if (d <= 7) { a = R.int(12, 49); b = R.int(12, 49); }
  else if (d <= 8) { a = R.int(1001, 9999); b = R.int(3, 9); }
  else { a = R.int(101, 499); b = R.int(11, 49); }
  const c = a * b;
  const big = b >= 10;
  const wrongs = [];
  if (big) {
    const ones = b % 10, tens = Math.floor(b / 10);
    wrongs.push({ t: fmt(a * ones + a * tens), n: 'The tens-digit partial product was not shifted. When multiplying by the tens digit, the answer is worth 10 times more.' });
    wrongs.push({ t: fmt(a * ones + a * tens * 10 + 10), n: 'A carry was added wrongly in one of the partial products.' });
    wrongs.push({ t: fmt(a * (b - 10)), n: 'Only part of the multiplier was used.' });
    wrongs.push({ t: fmt(c + 100), n: 'A small slip in adding the partial products.' });
    wrongs.push({ t: fmt(c - 100), n: 'A small slip in adding the partial products.' });
  } else {
    wrongs.push({ t: fmt(c + 10), n: 'A carry was added wrongly in the tens column.' });
    wrongs.push({ t: fmt(c - 10), n: 'A carry was forgotten in the tens column.' });
    wrongs.push({ t: fmt(a * (b + 1)), n: 'That uses the next fact (' + b + ' + 1 groups). Recheck the multiplier.' });
    wrongs.push({ t: fmt(a * (b - 1)), n: 'That uses the previous fact (' + b + ' − 1 groups).' });
    wrongs.push({ t: fmt(c + 100), n: 'A carry into the hundreds column was added wrongly.' });
    wrongs.push({ t: fmt(c / 10 === Math.floor(c / 10) ? c / 10 : c + 1000), n: 'The digits are right but the place values (zeros) are wrong.' });
  }
  return makeItem(R, {
    diff: d, time: big ? 70 : 40, stem: `${fmt(a)} × ${fmt(b)} = ?`, correct: fmt(c), wrongs,
    rationale: big
      ? `Use partial products: ${fmt(a)} × ${b % 10} = ${fmt(a * (b % 10))} and ${fmt(a)} × ${Math.floor(b / 10) * 10} = ${fmt(a * Math.floor(b / 10) * 10)}. Add them: ${fmt(c)}.`
      : `Multiply each place by ${b}, starting from the ones, and carry. ${fmt(a)} × ${b} = ${fmt(c)}.`,
  });
}

// ---------- division ----------
function divide(R, d) {
  const kind = R.pick(['plain', 'context', 'context']);
  const dv = d <= 3 ? R.int(2, 5) : d <= 6 ? R.int(3, 9) : d <= 8 ? R.int(6, 9) : R.int(11, 19);
  const q = d <= 3 ? R.int(11, 60) : d <= 6 ? R.int(31, 190) : R.int(81, 480);
  const hasRem = R.chance(0.7) && dv > 2;
  const r = hasRem ? R.int(1, dv - 1) : 0;
  const n = q * dv + r;
  if (kind === 'plain' || !hasRem) {
    return makeItem(R, {
      diff: d, time: 45, stem: `${fmt(n)} ÷ ${dv} = ?`, correct: r ? `${fmt(q)} R ${r}` : fmt(q),
      wrongs: [
        { t: r ? fmt(q) : `${fmt(q)} R ${dv - 1}`, n: r ? 'The remainder was dropped. What is left over must be written as R.' : 'There is no remainder here: the division comes out even.' },
        { t: `${fmt(q + 1)} R ${r}`, n: 'The quotient is one too big; check by multiplying back.' },
        { t: `${fmt(q)} R ${r + 1}`, n: 'The remainder is off by one; multiply the quotient by the divisor and see what is left.' },
        { t: `${fmt(q - 1)} R ${r + dv}`, n: 'A remainder can never be as big as the divisor, so the quotient should be larger.' },
        { t: `${fmt(q * 10)}${r ? ' R ' + r : ''}`, n: 'The quotient has an extra zero; estimate to check the size.' },
        { t: `${fmt(Math.floor(q / 10))}${r ? ' R ' + r : ''}`, n: 'The quotient is too small; estimate to check the size.' },
      ],
      rationale: `Divide place by place from the left. ${dv} × ${fmt(q)} = ${fmt(q * dv)}${r ? `, and ${fmt(n)} − ${fmt(q * dv)} = ${r}, so the answer is ${fmt(q)} R ${r}` : `, exactly ${fmt(n)}`}. Check: ${fmt(q)} × ${dv}${r ? ' + ' + r : ''} = ${fmt(n)}.`,
    });
  }
  const who = R.pick(NAMES);
  const ctx = R.pick(['full', 'left', 'need']);
  const things = R.pick(['stickers', 'pencils', 'cards', 'marbles', 'seashells']);
  if (ctx === 'full') {
    return makeItem(R, {
      diff: d + 1, time: 50, stem: `${who} has ${fmt(n)} ${things} and puts ${dv} in each bag. How many bags can ${who} fill completely?`, correct: fmt(q),
      wrongs: [
        { t: fmt(q + 1), n: `That counts the last, partly filled bag. The question asks only for bags that are filled completely.` },
        { t: String(r), n: 'That is the number left over, not the number of full bags.' },
        { t: `${fmt(q)} R ${r}`, n: 'The question asks for a number of bags, so write the whole-number part only.' },
        { t: fmt(q - 1), n: 'Check your division; the quotient is larger than this.' },
      ],
      rationale: `${fmt(n)} ÷ ${dv} = ${fmt(q)} R ${r}. The quotient ${fmt(q)} is the number of full bags; the remainder ${r} is left over.`,
    });
  }
  if (ctx === 'left') {
    return makeItem(R, {
      diff: d + 1, time: 50, stem: `${who} has ${fmt(n)} ${things} and puts ${dv} in each bag. How many ${things} are left over?`, correct: String(r),
      wrongs: [
        { t: fmt(q), n: 'That is the number of full bags, not the number left over.' },
        { t: String(dv - r), n: `That is how many more are needed to fill another bag, not how many are left.` },
        { t: String(dv), n: 'Leftovers are always fewer than the group size; otherwise another bag could be filled.' },
        { t: String(r + 1), n: 'Off by one; check with multiplication.' },
      ],
      rationale: `${fmt(n)} ÷ ${dv} = ${fmt(q)} R ${r}. The remainder is what is left over after full bags: ${r}.`,
    });
  }
  return makeItem(R, {
    diff: d + 2, time: 55, stem: `A school bus holds ${dv} students. ${fmt(n)} students are going on a trip. How many buses are needed so everyone has a seat?`, correct: fmt(q + 1),
    wrongs: [
      { t: fmt(q), n: `${r} students would have no seat. A remainder means one more bus is needed.` },
      { t: `${fmt(q)} R ${r}`, n: 'You cannot order part of a bus; the answer must be a whole number of buses.' },
      { t: fmt(q + 2), n: 'That is more than needed; one extra bus covers the leftover students.' },
      { t: String(r), n: 'That is the number of students left over, not the number of buses.' },
    ],
    rationale: `${fmt(n)} ÷ ${dv} = ${fmt(q)} R ${r}. The ${r} leftover students still need a seat, so round up to ${fmt(q + 1)} buses.`,
  });
}

// ---------- factors, multiples, primes ----------
const factorsOf = (n) => { const f = []; for (let i = 1; i <= n; i++) if (n % i === 0) f.push(i); return f; };
const isPrime = (n) => n > 1 && factorsOf(n).length === 2;
function factors(R, d) {
  const kind = R.pick(['count', 'isfactor', 'prime', 'lcm', 'gcf', 'multiple', 'divis']);
  if (kind === 'count') {
    const n = R.pick(d <= 4 ? [12, 16, 18, 20, 24] : d <= 7 ? [28, 30, 36, 40, 42, 45, 48] : [60, 64, 72, 80, 84, 90, 96, 100]);
    const c = factorsOf(n).length;
    return makeItem(R, {
      diff: d, time: 45, stem: `How many different factors does ${n} have?`, correct: String(c),
      wrongs: [
        { t: String(c - 1), n: `One factor was missed (check that both 1 and ${n} are counted).` },
        { t: String(c + 1), n: 'A number was counted that does not divide evenly.' },
        { t: String(c - 2), n: `Both 1 and ${n} are factors too, so count them.` },
        { t: String(c + 2), n: 'Too many; test each number in order and keep only those that divide evenly.' },
      ],
      rationale: `Factors come in pairs: ${factorsOf(n).join(', ')}. That is ${c} factors.`,
    });
  }
  if (kind === 'isfactor') {
    const n = R.pick([24, 36, 42, 48, 54, 56, 72, 84, 96]); const fs = factorsOf(n).filter((x) => x > 1 && x < n);
    const f = R.pick(fs);
    const wrong = [];
    for (let x = 3; x < n && wrong.length < 12; x++) if (n % x !== 0) wrong.push(x);
    return makeItem(R, {
      diff: d, time: 25, stem: `Which number is a factor of ${n}?`, correct: String(f),
      wrongs: wrong.map((x) => ({ t: String(x), n: `${n} ÷ ${x} leaves a remainder (${n % x}), so ${x} is not a factor.` })),
      rationale: `A factor divides the number evenly. ${n} ÷ ${f} = ${n / f}, with no remainder.`,
    });
  }
  if (kind === 'prime') {
    const pool = []; for (let i = 11; i < 100; i++) pool.push(i);
    const primes = pool.filter(isPrime), comps = pool.filter((x) => !isPrime(x));
    const p = R.pick(primes);
    const odd = comps.filter((x) => x % 2 === 1 && x % 5 !== 0);
    return makeItem(R, {
      diff: d + 1, time: 40, stem: 'Which of these numbers is prime?', correct: String(p),
      wrongs: R.shuffle(odd).slice(0, 5).map((x) => { const f = factorsOf(x)[1]; return { t: String(x), n: `${x} is not prime: it is divisible by ${f} (${x} = ${f} × ${x / f}).` }; }),
      rationale: `A prime number has exactly two factors, 1 and itself. ${p} has no other factors, so it is prime.`,
    });
  }
  if (kind === 'lcm' || kind === 'gcf') {
    const pairs = d <= 6 ? [[4, 6], [6, 8], [3, 5], [4, 10], [6, 9], [8, 12], [9, 12]] : [[12, 18], [14, 21], [15, 20], [16, 24], [18, 24], [20, 30], [12, 20]];
    const [a, b] = R.pick(pairs); const L = lcm(a, b), G = gcd(a, b);
    if (kind === 'lcm') {
      return makeItem(R, {
        diff: d + 1, time: 55, stem: `What is the least common multiple (LCM) of ${a} and ${b}?`, correct: String(L),
        wrongs: [
          { t: String(a * b), n: `${a * b} is a common multiple, but not the least one.` },
          { t: String(G), n: 'That is the greatest common FACTOR. The question asks for the least common MULTIPLE.' },
          { t: String(a + b), n: 'Adding does not find a common multiple; list multiples of each number.' },
          { t: String(L * 2), n: 'That is a common multiple, but there is a smaller one.' },
          { t: String(Math.max(a, b)), n: 'The bigger number is not a multiple of the smaller one.' },
        ],
        rationale: `List multiples of each: the smallest number that appears in both lists is ${L}.`,
      });
    }
    return makeItem(R, {
      diff: d + 1, time: 55, stem: `What is the greatest common factor (GCF) of ${a} and ${b}?`, correct: String(G),
      wrongs: [
        { t: String(L), n: 'That is the least common MULTIPLE. The question asks for the greatest common FACTOR.' },
        { t: String(Math.min(a, b)), n: `${Math.min(a, b)} does not divide both numbers evenly.` },
        { t: String(G === 1 ? 2 : 1), n: 'That is a common factor, but not the greatest one.' },
        { t: String(G * 2), n: 'That does not divide both numbers.' },
        { t: String(a - b < 0 ? b - a : a - b), n: 'The difference is not necessarily the GCF; list factors of each number.' },
      ],
      rationale: `List the factors of ${a} and ${b}. The largest factor on both lists is ${G}.`,
    });
  }
  if (kind === 'multiple') {
    const k = R.int(4, 9); const m = k * R.int(6, 15);
    const non = []; for (let x = m - 6; x <= m + 6; x++) if (x % k !== 0 && x > 0) non.push(x);
    return makeItem(R, {
      diff: d, time: 30, stem: `Which number is a multiple of ${k}?`, correct: String(m),
      wrongs: non.map((x) => ({ t: String(x), n: `${x} ÷ ${k} leaves a remainder of ${x % k}, so it is not a multiple of ${k}.` })),
      rationale: `A multiple of ${k} is ${k} times a whole number. ${m} = ${k} × ${m / k}.`,
    });
  }
  const t = R.pick([3, 9, 4, 6]);
  const good = []; const bad = [];
  for (let x = 120; x < 990; x++) {
    const ok = t === 3 ? x % 3 === 0 : t === 9 ? x % 9 === 0 : t === 4 ? x % 4 === 0 : x % 6 === 0;
    (ok ? good : bad).push(x);
  }
  const g = R.pick(good);
  const tricky = bad.filter((x) => (t === 3 || t === 9) ? String(x).split('').reduce((a, c) => a + +c, 0) % (t === 9 ? 3 : 1) === 0 && String(x).split('').reduce((a, c) => a + +c, 0) % 9 !== 0 : x % 2 === 0);
  const pool = (tricky.length > 3 ? tricky : bad);
  const rule = t === 3 ? 'A number is divisible by 3 when the sum of its digits is divisible by 3.' : t === 9 ? 'A number is divisible by 9 when the sum of its digits is divisible by 9.' : t === 4 ? 'A number is divisible by 4 when its last two digits make a number divisible by 4.' : 'A number is divisible by 6 when it is even and divisible by 3.';
  return makeItem(R, {
    diff: d + 1, time: 35, stem: `Which number is divisible by ${t}?`, correct: String(g),
    wrongs: R.shuffle(pool).slice(0, 5).map((x) => ({ t: String(x), n: `${x} ÷ ${t} leaves a remainder, so it is not divisible by ${t}.` })),
    rationale: `${rule} ${g} fits the rule.`,
  });
}

// ---------- fractions ----------
const frac = (n, dn) => `${n}/${dn}`;
const mixed = (w, n, dn) => (n === 0 ? `${w}` : w === 0 ? `${n}/${dn}` : `${w} ${n}/${dn}`);
function toMixed(n, dn) { const w = Math.floor(n / dn); const r = n % dn; const g = r ? gcd(r, dn) : 1; return r ? mixed(w, r / g, dn / g) : String(w); }

function fractionEquiv(R, d) {
  const kind = R.pick(['equiv', 'compare', 'simplify', 'ofset', 'order']);
  if (kind === 'equiv') {
    const b = R.pick([2, 3, 4, 5, 6, 8]); const a = R.int(1, b - 1); const k = R.int(2, d >= 6 ? 12 : 6);
    const c = b * k;
    return makeItem(R, {
      diff: d, time: 35, stem: `${frac(a, b)} = ?/${c}`, correct: String(a * k),
      wrongs: [
        { t: String(a + (c - b)), n: `The same number was added to the top that was added to the bottom. Equivalent fractions need MULTIPLYING top and bottom by the same number.` },
        { t: String(k), n: `${k} is what the denominator was multiplied by. The numerator ${a} must be multiplied by ${k} as well.` },
        { t: String(a * k + 1), n: 'Off by one; multiply the numerator by exactly the same number as the denominator.' },
        { t: String(a * k - 1), n: 'Off by one; multiply the numerator by exactly the same number as the denominator.' },
        { t: String(c - b + a), n: 'Adding keeps the difference the same, not the value. Multiply instead.' },
      ],
      rationale: `The denominator went from ${b} to ${c}, which is × ${k}. Do the same to the numerator: ${a} × ${k} = ${a * k}.`,
    });
  }
  if (kind === 'compare') {
    const den = R.pick([[2, 4, 8], [3, 6, 12], [2, 3, 6], [4, 6, 12], [5, 10, 20]]);
    const L = den.reduce((x, y) => lcm(x, y));
    const set = new Set(); const arr = [];
    while (arr.length < 4) {
      const dn = R.pick(den.concat([L])); const nm = R.int(1, dn - 1);
      const v = nm / dn; const key = Math.round(v * 1000);
      if (!set.has(key)) { set.add(key); arr.push({ nm, dn, v }); }
    }
    const askBig = R.chance(0.6);
    const tgt = arr.reduce((p, c) => (askBig ? (c.v > p.v ? c : p) : (c.v < p.v ? c : p)));
    return makeItem(R, {
      diff: d + 2, time: 55, stem: `Which fraction is the ${askBig ? 'greatest' : 'least'}?`, correct: frac(tgt.nm, tgt.dn),
      wrongs: arr.filter((x) => x !== tgt).map((x) => ({ t: frac(x.nm, x.dn), n: `Write both over ${L}: ${frac(x.nm * (L / x.dn), L)} is ${askBig ? 'less' : 'more'} than ${frac(tgt.nm * (L / tgt.dn), L)}. A bigger denominator does not make a bigger fraction.` })),
      rationale: `Rename every fraction with the common denominator ${L}: ${arr.map((x) => frac(x.nm * (L / x.dn), L)).join(', ')}. The ${askBig ? 'largest' : 'smallest'} numerator wins: ${frac(tgt.nm, tgt.dn)}.`,
    });
  }
  if (kind === 'simplify') {
    const g = R.pick([2, 3, 4, 5]); const a = R.pick([1, 2, 3, 5, 7]); const b = R.pick([4, 5, 6, 8, 9].filter((x) => gcd(x, a) === 1 && x > a));
    if (!b) return null;
    const n = a * g, dn = b * g;
    return makeItem(R, {
      diff: d + 1, time: 35, stem: `Which is ${frac(n, dn)} in simplest form?`, correct: frac(a, b),
      wrongs: [
        { t: frac(a, dn), n: 'Only the numerator was divided. Divide the numerator AND denominator by the same number.' },
        { t: frac(n, b), n: 'Only the denominator was divided. Divide the numerator AND denominator by the same number.' },
        { t: frac(b, a), n: 'The fraction was flipped, which changes its value.' },
        { t: g > 3 ? frac(n / 2, dn / 2) : frac(n + g, dn + g), n: g > 3 ? 'It can be simplified further.' : 'Adding the same number to top and bottom changes the value.' },
      ],
      rationale: `Divide the top and bottom by their greatest common factor, ${g}: ${n} ÷ ${g} = ${a} and ${dn} ÷ ${g} = ${b}.`,
    });
  }
  if (kind === 'ofset') {
    const dn = R.pick([3, 4, 5, 6, 8, 10]); const nm = R.int(1, dn - 1); const unit = R.int(2, d >= 6 ? 12 : 7); const total = dn * unit;
    return makeItem(R, {
      diff: d + 1, time: 40, stem: `What is ${frac(nm, dn)} of ${total}?`, correct: String(nm * unit),
      wrongs: [
        { t: String(unit), n: `That is only ${frac(1, dn)} of ${total}. Multiply by the numerator ${nm} too.` },
        { t: String(total - nm * unit), n: `That is the part that is NOT ${frac(nm, dn)}.` },
        { t: String(nm * total), n: `That multiplies by the numerator but forgets to divide by the denominator ${dn}.` },
        { t: String(total / nm === Math.floor(total / nm) ? total / nm : nm * unit + dn), n: `Divide by the denominator ${dn} first, then multiply by ${nm}.` },
      ],
      rationale: `Divide ${total} into ${dn} equal parts: ${total} ÷ ${dn} = ${unit}. Take ${nm} of them: ${nm} × ${unit} = ${nm * unit}.`,
    });
  }
  const dn = R.pick([4, 5, 6, 8, 10, 12]);
  const nums = R.shuffle([...Array(dn - 1).keys()].map((i) => i + 1)).slice(0, 3).sort((x, y) => x - y);
  if (nums.length < 3) return null;
  const asc = R.chance(0.5);
  const list = (arr) => arr.map((x) => frac(x, dn)).join(', ');
  const rightOrder = asc ? nums : [...nums].reverse();
  return makeItem(R, {
    diff: d, time: 30, stem: `Which list orders the fractions from ${asc ? 'least to greatest' : 'greatest to least'}?`, correct: list(rightOrder),
    wrongs: [
      { t: list([...rightOrder].reverse()), n: `That is the opposite order (${asc ? 'greatest to least' : 'least to greatest'}).` },
      { t: list([rightOrder[1], rightOrder[0], rightOrder[2]]), n: 'The first two fractions are swapped. With the same denominator, compare the numerators.' },
      { t: list([rightOrder[0], rightOrder[2], rightOrder[1]]), n: 'The last two fractions are swapped. With the same denominator, compare the numerators.' },
      { t: list([rightOrder[2], rightOrder[0], rightOrder[1]]), n: 'The fractions are not in order. With the same denominator, compare the numerators.' },
    ],
    rationale: `All three have denominator ${dn}, so the larger the numerator, the larger the fraction. In order: ${list(rightOrder)}.`,
  });
}

function fractionOps(R, d) {
  const kind = R.pick(d <= 4 ? ['addlike', 'sublike', 'timeswhole'] : d <= 7 ? ['addlike', 'mixsub', 'timeswhole', 'mixadd'] : ['unlike', 'mixsub', 'timeswhole', 'unlike', 'mixadd']);
  if (kind === 'addlike') {
    const dn = R.pick([4, 5, 6, 8, 10, 12]); const a = R.int(1, dn - 1), b = R.int(1, dn - 1);
    const s = a + b; const ans = s > dn ? toMixed(s, dn) : s === dn ? '1' : frac(s, dn);
    const g = gcd(s % dn || s, dn);
    return makeItem(R, {
      diff: d, time: 35, stem: `${frac(a, dn)} + ${frac(b, dn)} = ?`, correct: s % dn && gcd(s % dn, dn) > 1 ? toMixed(s, dn) : ans,
      wrongs: [
        { t: frac(s, dn * 2), n: 'The denominators were added too. When the denominators are the same, add only the numerators and keep the denominator.' },
        { t: frac(Math.abs(a - b) || a, dn), n: 'The numerators were subtracted. The question asks to add.' },
        { t: frac(a * b, dn), n: 'The numerators were multiplied. The question asks to add.' },
        { t: frac(s + 1, dn), n: 'Off by one; re-add the numerators.' },
        { t: toMixed(s + dn, dn), n: 'That is too large; add only the numerators.' },
      ],
      rationale: `The denominators match, so add the numerators and keep the denominator: ${frac(a, dn)} + ${frac(b, dn)} = ${frac(s, dn)}${s >= dn ? ' = ' + toMixed(s, dn) : ''}.`,
    });
  }
  if (kind === 'sublike') {
    const dn = R.pick([5, 6, 8, 10, 12]); const a = R.int(3, dn - 1), b = R.int(1, a - 1);
    const s = a - b; const g = gcd(s, dn);
    return makeItem(R, {
      diff: d, time: 30, stem: `${frac(a, dn)} − ${frac(b, dn)} = ?`, correct: g > 1 ? frac(s / g, dn / g) : frac(s, dn),
      wrongs: [
        { t: frac(s, 0 + dn - b), n: 'The denominator was subtracted too. Keep the denominator the same.' },
        { t: frac(a + b, dn), n: 'The numerators were added. The question asks to subtract.' },
        { t: frac(s, 1) === frac(s, dn) ? frac(s + 1, dn) : frac(s, 1), n: 'The denominator was dropped, which makes the fraction a whole number.' },
        { t: frac(s + 1, dn), n: 'Off by one in the subtraction.' },
        { t: frac(s, dn * 2), n: 'The denominator should stay the same, not double.' },
      ],
      rationale: `Same denominators: subtract the numerators and keep the denominator. ${a} − ${b} = ${s}, so the answer is ${frac(s, dn)}${g > 1 ? ' = ' + frac(s / g, dn / g) : ''}.`,
    });
  }
  if (kind === 'mixsub') {
    const dn = R.pick([3, 4, 5, 6, 8]); const w1 = R.int(3, 9), n1 = R.int(1, dn - 2), w2 = R.int(1, w1 - 2), n2 = R.int(n1 + 1, dn - 1);
    const total = (w1 * dn + n1) - (w2 * dn + n2);
    const ans = toMixed(total, dn);
    return makeItem(R, {
      diff: d + 1, time: 60, stem: `${mixed(w1, n1, dn)} − ${mixed(w2, n2, dn)} = ?`, correct: ans,
      wrongs: [
        { t: mixed(w1 - w2, n2 - n1, dn), n: `The smaller fraction was subtracted from the larger one, ignoring which was on top. Regroup one whole from ${w1} first.` },
        { t: toMixed(total + dn, dn), n: 'A whole was not taken away when regrouping.' },
        { t: toMixed(total - dn, dn) === '0' ? '1' : toMixed(total - dn, dn), n: 'Too much was taken away when regrouping.' },
        { t: toMixed(total + 1, dn), n: 'Off by one part; recheck the subtraction of fractions.' },
      ],
      rationale: `${n1}/${dn} is smaller than ${n2}/${dn}, so regroup: ${mixed(w1, n1, dn)} = ${(w1 - 1)} ${n1 + dn}/${dn}. Subtract wholes and fractions: the answer is ${ans}.`,
    });
  }
  if (kind === 'mixadd') {
    const dn = R.pick([4, 5, 6, 8, 10]); const w1 = R.int(1, 6), w2 = R.int(1, 6), n1 = R.int(1, dn - 1), n2 = R.int(1, dn - 1);
    const total = (w1 + w2) * dn + n1 + n2;
    return makeItem(R, {
      diff: d + 1, time: 55, stem: `${mixed(w1, n1, dn)} + ${mixed(w2, n2, dn)} = ?`, correct: toMixed(total, dn),
      wrongs: [
        { t: mixed(w1 + w2, n1 + n2, dn), n: 'The fraction part is an improper fraction here; it must be regrouped into a whole.' },
        { t: toMixed(total - dn, dn), n: 'A whole was lost when the fractions were combined.' },
        { t: toMixed(total + dn, dn), n: 'A whole was counted too many times.' },
        { t: mixed(w1 + w2, n1 + n2, dn * 2), n: 'Denominators must stay the same when adding.' },
      ],
      rationale: `Add whole numbers: ${w1 + w2}. Add fractions: ${n1 + n2}/${dn}${n1 + n2 >= dn ? `, which is more than a whole, so regroup` : ''}. Total: ${toMixed(total, dn)}.`,
    });
  }
  if (kind === 'timeswhole') {
    const dn = R.pick([3, 4, 5, 6, 8, 10]); const nm = R.int(1, dn - 1); const k = R.int(2, 9);
    const p = nm * k;
    return makeItem(R, {
      diff: d + 1, time: 45, stem: `${k} × ${frac(nm, dn)} = ?`, correct: p >= dn ? toMixed(p, dn) : frac(p, dn),
      wrongs: [
        { t: frac(p, dn * k), n: 'The denominator was multiplied too. Multiply only the numerator by the whole number.' },
        { t: frac(nm, dn * k), n: 'Only the denominator was multiplied; that makes the fraction smaller.' },
        { t: frac(nm + k, dn), n: 'The whole number was added; the question asks to multiply.' },
        { t: p >= dn ? toMixed(p + dn, dn) : frac(p + 1, dn), n: 'Off by one group; recheck the multiplication.' },
        { t: frac(dn, p), n: 'The fraction was flipped.' },
      ],
      rationale: `${k} groups of ${frac(nm, dn)} is ${k} × ${nm} = ${p} parts of size 1/${dn}, so ${frac(p, dn)}${p >= dn ? ' = ' + toMixed(p, dn) : ''}.`,
    });
  }
  const pairs = [[2, 4], [2, 6], [3, 6], [4, 8], [5, 10], [3, 12], [4, 12], [2, 8]];
  const [d1, d2] = R.pick(pairs); const a = R.int(1, d1 - 1), b = R.int(1, d2 - 1);
  const k = d2 / d1; const s = a * k + b;
  const g = gcd(s, d2); const ansTxt = s >= d2 ? toMixed(s, d2) : frac(s / g, d2 / g);
  return makeItem(R, {
    diff: d + 1, time: 65, stem: `${frac(a, d1)} + ${frac(b, d2)} = ?`, correct: ansTxt,
    wrongs: [
      { t: frac(a + b, d1 + d2), n: 'Numerators and denominators were both added. Denominators must match first.' },
      { t: frac(a + b, d2), n: `${frac(a, d1)} was not renamed with denominator ${d2} before adding.` },
      { t: frac(a + b, d1), n: `${frac(b, d2)} was not renamed with the common denominator before adding.` },
      { t: s >= d2 ? toMixed(s + 1, d2) : frac(s + 1 > d2 ? s : s + 1, d2), n: 'Off by one part.' },
      { t: frac(a * b, d1 * d2), n: 'These fractions were multiplied. The question asks to add.' },
    ],
    rationale: `Rename ${frac(a, d1)} as ${frac(a * k, d2)} so both have denominator ${d2}. Then add: ${frac(a * k, d2)} + ${frac(b, d2)} = ${frac(s, d2)}${g > 1 || s >= d2 ? ' = ' + ansTxt : ''}.`,
  });
}

// ---------- decimals ----------
const dec = (n, p) => n.toFixed(p);
function decimals(R, d) {
  const kind = R.pick(['compare', 'addsub', 'tofrac', 'todec', 'times10', 'round', 'addsub']);
  if (kind === 'compare') {
    const base = R.int(1, 9);
    const vals = new Set([`0.${base}`]);
    while (vals.size < 4) { const x = `0.${R.int(1, 9)}${R.chance(0.7) ? R.int(0, 9) : ''}${R.chance(0.25) ? R.int(1, 9) : ''}`; vals.add(x.replace(/0+$/, '').replace(/\.$/, '.0')); }
    const arr = [...vals].filter((x) => !x.endsWith('.0'));
    if (arr.length < 4) return null;
    const nums = arr.map(Number);
    if (new Set(nums).size < 4) return null;
    const big = Math.max(...nums); const t = arr[nums.indexOf(big)];
    return makeItem(R, {
      diff: d + 1, time: 35, stem: 'Which decimal is the greatest?', correct: t,
      wrongs: arr.filter((x) => x !== t).map((x) => ({ t: x, n: `${x} < ${t}. Compare tenths first, then hundredths. A decimal with more digits is not necessarily larger.` })),
      rationale: `Line up the decimal points and compare digit by digit from the left. ${t} is the greatest.`,
    });
  }
  if (kind === 'addsub') {
    const sub = R.chance(0.4);
    const aT = R.int(11, 89), b = R.int(11, 189);
    const a = aT / 10, bb = b / 100;
    const res = sub ? a - bb : a + bb;
    if (sub && res <= 0) return null;
    const noAlign = sub ? Math.abs(aT - b) / 100 : (aT + b) / 100;
    return makeItem(R, {
      diff: d + 2, time: 50, stem: `${dec(a, 1)} ${sub ? '−' : '+'} ${dec(bb, 2)} = ?`, correct: dec(res, 2).replace(/0$/, '') === dec(res, 2) ? dec(res, 2) : dec(res, 2),
      wrongs: [
        { t: dec(noAlign, 2), n: 'The decimal points were not lined up; the digits were added as if the places matched. Write 0 in the hundredths place (' + dec(a, 2) + ') first.' },
        { t: dec(res + 1, 2), n: 'A regroup is off by one whole.' },
        { t: dec(res + 0.1, 2), n: 'A regroup is off by one tenth.' },
        { t: dec(res - 0.1, 2), n: 'A regroup is off by one tenth.' },
        { t: dec(res * 10, 1), n: 'The decimal point is in the wrong place.' },
      ],
      rationale: `Line up the decimal points and write ${dec(a, 1)} as ${dec(a, 2)}. Then ${sub ? 'subtract' : 'add'}: ${dec(a, 2)} ${sub ? '−' : '+'} ${dec(bb, 2)} = ${dec(res, 2)}.`,
    });
  }
  if (kind === 'tofrac') {
    const dn = R.pick([10, 100]); const nm = dn === 10 ? R.int(1, 9) : R.pick([25, 75, 5, 35, 45, 65, 9, 12, 8]);
    const x = dn === 10 ? `0.${nm}` : `0.${String(nm).padStart(2, '0')}`;
    const g = gcd(nm, dn);
    const simple = g > 1 && R.chance(0.5);
    const correct = simple ? frac(nm / g, dn / g) : frac(nm, dn);
    return makeItem(R, {
      diff: d + 1, time: 35, stem: `Which fraction equals ${x}${simple ? ' (in simplest form)' : ''}?`, correct,
      wrongs: [
        { t: frac(nm, dn === 10 ? 100 : 10), n: 'The denominator has the wrong number of zeros. One decimal place = tenths, two = hundredths.' },
        { t: frac(1, nm), n: 'The digits were put under 1; the denominator should come from the place value.' },
        { t: frac(dn, nm), n: 'The fraction is upside-down.' },
        { t: simple ? frac(nm, dn) : frac(nm + 1, dn), n: simple ? 'This equals the decimal but is not in simplest form.' : 'Off by one hundredth/tenth.' },
      ],
      rationale: `${x} has ${dn === 10 ? 'one decimal place, so it is in tenths' : 'two decimal places, so it is in hundredths'}: ${frac(nm, dn)}${simple ? ', which simplifies to ' + correct : ''}.`,
    });
  }
  if (kind === 'todec') {
    const dn = R.pick([10, 100]); const nm = dn === 10 ? R.int(1, 9) : R.int(3, 97);
    const correct = dn === 10 ? `0.${nm}` : `0.${String(nm).padStart(2, '0')}`;
    return makeItem(R, {
      diff: d, time: 25, stem: `Write ${frac(nm, dn)} as a decimal.`, correct,
      wrongs: [
        { t: dn === 10 ? `0.0${nm}` : `0.${nm}`, n: dn === 10 ? 'Tenths belong in the first place after the decimal point.' : `Hundredths use two places after the decimal point${nm < 10 ? ' (write 0 first)' : ''}.` },
        { t: `${nm}.${dn === 10 ? 0 : '00'}`, n: 'That is a whole number, much larger than the fraction.' },
        { t: `${nm / 10 + 1}`.slice(0, 4), n: 'That is bigger than 1, but the fraction is less than 1.' },
        { t: `0.${dn}`, n: 'The denominator is not written as a digit in the decimal.' },
      ],
      rationale: `${frac(nm, dn)} means ${nm} ${dn === 10 ? 'tenths' : 'hundredths'}, which is written ${correct}.`,
    });
  }
  if (kind === 'times10') {
    const x = R.pick([3.4, 0.7, 12.5, 6.08, 0.45, 8.9, 2.75]); const m = R.pick([10, 100, 1000]); const r = Math.round(x * m * 1000) / 1000;
    const fmtD = (v) => (Number.isInteger(v) ? fmt(v) : String(v));
    return makeItem(R, {
      diff: d + 1, time: 35, stem: `${x} × ${fmt(m)} = ?`, correct: fmtD(r),
      wrongs: [
        { t: fmtD(Math.round(x * m / 10 * 1000) / 1000), n: 'The decimal point moved one place too few.' },
        { t: fmtD(Math.round(x * m * 10 * 1000) / 1000), n: 'The decimal point moved one place too many.' },
        { t: fmtD(Math.round(x / m * 1000000) / 1000000), n: 'The decimal point moved the wrong way. Multiplying makes the number bigger.' },
        { t: `${x}${'0'.repeat(String(m).length - 1)}`, n: 'Zeros were just tacked on. Multiplying by ' + fmt(m) + ' moves the decimal point right.' },
      ],
      rationale: `Multiplying by ${fmt(m)} moves the decimal point ${String(m).length - 1} place${m > 10 ? 's' : ''} to the right (use zeros as placeholders): ${x} × ${fmt(m)} = ${fmtD(r)}.`,
    });
  }
  const x = R.int(100, 999) / 100; const to = R.pick([1, 0.1]);
  const rounded = to === 1 ? Math.round(x) : Math.round(x * 10) / 10;
  return makeItem(R, {
    diff: d + 1, time: 35, stem: `Round ${x.toFixed(2)} to the nearest ${to === 1 ? 'whole number' : 'tenth'}.`, correct: to === 1 ? String(rounded) : rounded.toFixed(1),
    wrongs: [
      { t: to === 1 ? String(Math.floor(x)) : (Math.floor(x * 10) / 10).toFixed(1), n: 'It was rounded down no matter what. Look at the next digit: 5 or more rounds up.' },
      { t: to === 1 ? String(Math.ceil(x)) : (Math.ceil(x * 10) / 10).toFixed(1), n: 'It was rounded up no matter what. Look at the next digit: 4 or less rounds down.' },
      { t: to === 1 ? x.toFixed(1) : String(Math.round(x)), n: to === 1 ? 'That rounds to the nearest tenth, not the whole number.' : 'That rounds to the nearest whole number, not the tenth.' },
      { t: to === 1 ? String(rounded + 1) : (rounded + 0.1).toFixed(1), n: 'That is too far; check the digit to the right of the place you are rounding to.' },
    ],
    rationale: `Look at the digit to the right of the ${to === 1 ? 'ones' : 'tenths'} place to decide whether to round up or down: ${x.toFixed(2)} rounds to ${to === 1 ? rounded : rounded.toFixed(1)}.`,
  });
}

// ---------- measurement, time, money ----------
function measurement(R, d) {
  const kind = R.pick(['convert', 'convert', 'elapsed', 'money', 'convert']);
  if (kind === 'convert') {
    const units = [
      ['meters', 'centimeters', 100], ['kilometers', 'meters', 1000], ['kilograms', 'grams', 1000], ['liters', 'milliliters', 1000],
      ['hours', 'minutes', 60], ['minutes', 'seconds', 60], ['feet', 'inches', 12], ['yards', 'feet', 3], ['pounds', 'ounces', 16],
      ['gallons', 'quarts', 4], ['quarts', 'pints', 2], ['days', 'hours', 24], ['weeks', 'days', 7], ['years', 'months', 12],
    ];
    const [big, small, f] = R.pick(units);
    const down = R.chance(0.7);
    const amt = R.int(2, d >= 6 ? 25 : 9);
    const q = down ? amt : amt * f;
    const ans = down ? amt * f : amt;
    return makeItem(R, {
      diff: d, time: 35, stem: `${down ? amt : fmt(q)} ${down ? big : small} = ? ${down ? small : big}`, correct: fmt(ans),
      wrongs: [
        { t: fmt(down ? amt / f : amt * f), n: `The operation is backwards. ${down ? `${small} are smaller units, so there are MORE of them: multiply.` : `${big} are bigger units, so there are FEWER of them: divide.`}` },
        { t: fmt(ans * 10), n: `There are ${f} ${small} in 1 ${big}, not ${f * 10}.` },
        { t: fmt(Math.max(1, Math.round(ans / 10))), n: `There are ${f} ${small} in 1 ${big}; this uses a different number.` },
        { t: fmt(down ? amt + f : amt - f > 0 ? amt - f : amt + 1), n: 'The conversion factor was added or subtracted instead of multiplied or divided.' },
      ],
      rationale: `1 ${big.replace(/s$/, '')} = ${f} ${small}. ${down ? `Going from ${big} to ${small} (smaller unit), multiply: ${amt} × ${f} = ${fmt(ans)}` : `Going from ${small} to ${big} (bigger unit), divide: ${fmt(q)} ÷ ${f} = ${amt}`}.`,
    });
  }
  if (kind === 'elapsed') {
    const sh = R.int(1, 8), sm = R.pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    const dh = R.int(1, 3), dm = R.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    const total = sh * 60 + sm + dh * 60 + dm;
    if (total >= 12 * 60) return null;
    const ap = R.chance(0.5) ? 'AM' : 'PM';
    const eh = Math.floor(total / 60), em = total % 60;
    const tf = (h, m) => `${h}:${String(m).padStart(2, '0')} ${ap}`;
    const fm = (h, m) => `${h} hr ${m} min`;
    const ok = (h, m) => h >= 0 && m >= 0 && m < 60;
    const cands = [
      [dh + 1, dm, 'One hour too many; count the hours and minutes carefully.'],
      [dh, dm + 10, 'The minutes are off by 10; count up to the next hour, then on to the end time.'],
      [dh, dm - 10, 'The minutes are off by 10; count up to the next hour, then on to the end time.'],
      [dh - 1, dm, 'One hour too few; count the hours and minutes carefully.'],
      [dh + 1, Math.abs(60 - dm), 'The minutes were found by subtracting the smaller minutes from the larger; count up to the next hour instead.'],
    ];
    if (em < sm) cands.push([eh - sh, sm - em, 'The smaller minutes were subtracted from the larger without regrouping an hour.']);
    return makeItem(R, {
      diff: d + 2, time: 55, stem: `A show starts at ${tf(sh, sm)} and ends at ${tf(eh, em)}. How long is the show?`, correct: fm(dh, dm),
      wrongs: cands.filter(([h, m]) => ok(h, m)).map(([h, m, n]) => ({ t: fm(h, m), n })),
      rationale: `From ${tf(sh, sm)}, adding ${dh} hr ${dm} min reaches ${tf(eh, em)}. Count up to the next hour, then whole hours, then the remaining minutes.`,
    });
  }
  const price = R.int(150, 1999) / 100; const qty = R.int(2, 6); const bill = [20, 50, 100].find((b) => b > price * qty) || 100;
  const total = Math.round(price * qty * 100) / 100; const change = Math.round((bill - total) * 100) / 100;
  const m = (v) => `$${v.toFixed(2)}`;
  return makeItem(R, {
    diff: d + 2, time: 60, stem: `One notebook costs ${m(price)}. ${R.pick(NAMES)} buys ${qty} notebooks and pays with a $${bill} bill. How much change should ${R.chance(0.5) ? 'they' : 'they'} get?`, correct: m(change),
    wrongs: [
      { t: m(total), n: 'That is the total cost, not the change. Subtract it from the bill.' },
      { t: m(bill - price), n: `That subtracts only one notebook. ${qty} notebooks were bought.` },
      { t: m(change + 1), n: 'A regroup went wrong in the subtraction; check by adding the change to the total.' },
      { t: m(Math.abs(bill - total - 0.1)), n: 'A regroup in the cents went wrong; check the subtraction.' },
    ],
    rationale: `Total cost: ${qty} × ${m(price)} = ${m(total)}. Change = $${bill} − ${m(total)} = ${m(change)}.`,
  });
}

// ---------- geometry ----------
function geometry(R, d) {
  const kind = R.pick(['area', 'perim', 'missing', 'composite', 'angle', 'triangle', 'volume', 'sq']);
  const u = R.pick(['cm', 'm', 'ft', 'in']);
  if (kind === 'area' || kind === 'perim') {
    const l = R.int(4, d >= 6 ? 25 : 14), w = R.int(2, l - 1);
    const A = l * w, P = 2 * (l + w); const isA = kind === 'area';
    return makeItem(R, {
      diff: d, time: 35, stem: `A rectangle is ${l} ${u} long and ${w} ${u} wide. What is its ${isA ? 'area' : 'perimeter'}?`, correct: isA ? `${A} square ${u}` : `${P} ${u}`,
      wrongs: isA ? [
        { t: `${P} square ${u}`, n: 'That is the perimeter (distance around). Area is length × width.' },
        { t: `${l + w} square ${u}`, n: 'Adding length and width is only half the perimeter. Area multiplies.' },
        { t: `${A} ${u}`, n: 'Area is measured in SQUARE units, not plain units.' },
        { t: `${A * 2} square ${u}`, n: 'That doubles the area by mistake.' },
      ] : [
        { t: `${A} ${u}`, n: 'That is the area (length × width). Perimeter is the distance around: add all four sides.' },
        { t: `${l + w} ${u}`, n: 'That adds only two sides. A rectangle has four sides.' },
        { t: `${P} square ${u}`, n: 'Perimeter is a length, so it uses plain units, not square units.' },
        { t: `${P + 2} ${u}`, n: 'An addition error; add 2 × length + 2 × width carefully.' },
      ],
      rationale: isA ? `Area = length × width = ${l} × ${w} = ${A} square ${u}.` : `Perimeter = 2 × (length + width) = 2 × (${l} + ${w}) = ${P} ${u}.`,
    });
  }
  if (kind === 'missing') {
    const l = R.int(5, 20), w = R.int(3, l - 1); const P = 2 * (l + w);
    return makeItem(R, {
      diff: d + 2, time: 55, stem: `A rectangle has a perimeter of ${P} ${u} and a length of ${l} ${u}. What is its width?`, correct: `${w} ${u}`,
      wrongs: [
        { t: `${P - l} ${u}`, n: 'That subtracts the length only once. Both lengths use up 2 × length.' },
        { t: `${P / 2} ${u}`, n: 'That is length + width. Subtract the length to get the width.' },
        { t: `${P - 2 * l} ${u}`, n: 'That is the total of both widths. Divide by 2 for one width.' },
        { t: `${w + 1} ${u}`, n: 'Off by one; check that 2 × (length + width) equals the perimeter.' },
      ],
      rationale: `Half the perimeter is length + width: ${P} ÷ 2 = ${P / 2}. Subtract the length: ${P / 2} − ${l} = ${w} ${u}.`,
    });
  }
  if (kind === 'composite') {
    const L = R.int(8, 20), W = R.int(6, 14), a = R.int(2, 4), b = R.int(2, 4);
    const A = L * W - a * b;
    return makeItem(R, {
      diff: d + 3, time: 75, stem: `A rectangular rug is ${L} ft by ${W} ft. A ${a} ft by ${b} ft rectangle is cut out of one corner. What is the area of the rug that is left?`, correct: `${A} square ft`,
      wrongs: [
        { t: `${L * W + a * b} square ft`, n: 'The cut-out piece was added instead of subtracted.' },
        { t: `${L * W} square ft`, n: 'That is the full rectangle before the corner was cut out.' },
        { t: `${L * W - a - b} square ft`, n: `The cut-out must be subtracted by its AREA (${a} × ${b}), not by adding its sides.` },
        { t: `${2 * (L + W)} square ft`, n: 'That is the perimeter of the big rectangle, not the remaining area.' },
      ],
      rationale: `Full area: ${L} × ${W} = ${L * W}. Cut-out area: ${a} × ${b} = ${a * b}. Remaining: ${L * W} − ${a * b} = ${A} square ft.`,
    });
  }
  if (kind === 'angle') {
    const x = R.int(10, 80); const comp = R.chance(0.5);
    const total = comp ? 90 : 180;
    return makeItem(R, {
      diff: d + 1, time: 40, stem: `Two angles form a ${comp ? 'right angle' : 'straight line'}. One angle measures ${x}°. What does the other measure?`, correct: `${total - x}°`,
      wrongs: [
        { t: `${(comp ? 180 : 90) - x}°`, n: `A ${comp ? 'right angle is 90°, not 180°' : 'straight line is 180°, not 90°'}.` },
        { t: `${360 - x}°`, n: '360° is a full turn. These two angles make a ' + (comp ? 'right angle (90°).' : 'straight line (180°).') },
        { t: `${total + x}°`, n: 'The angles were added to the total instead of subtracted from it.' },
        { t: `${x}°`, n: 'Angles that make a right angle or straight line are not necessarily equal.' },
      ],
      rationale: `A ${comp ? 'right angle' : 'straight line'} is ${total}°. The other angle is ${total} − ${x} = ${total - x}°.`,
    });
  }
  if (kind === 'triangle') {
    const a = R.int(30, 80), b = R.int(25, 90 - 1);
    const c = 180 - a - b; if (c <= 5) return null;
    return makeItem(R, {
      diff: d + 2, time: 40, stem: `Two angles of a triangle measure ${a}° and ${b}°. What does the third angle measure?`, correct: `${c}°`,
      wrongs: [
        { t: `${360 - a - b}°`, n: 'The angles of a triangle add to 180°, not 360°.' },
        { t: `${90 - a - b > 0 ? 90 - a - b : a + b - 90}°`, n: 'The angles of a triangle add to 180°, not 90°.' },
        { t: `${a + b}°`, n: 'That is the sum of the two angles, not the missing one.' },
        { t: `${c + 10}°`, n: 'A subtraction error; check that all three angles add to 180°.' },
      ],
      rationale: `The three angles of any triangle add up to 180°. ${a} + ${b} = ${a + b}, and 180 − ${a + b} = ${c}°.`,
    });
  }
  if (kind === 'volume') {
    const l = R.int(2, 9), w = R.int(2, 8), h = R.int(2, 7); const V = l * w * h;
    return makeItem(R, {
      diff: Math.max(d, 6) + 1, time: 50, stem: `A box is ${l} cm long, ${w} cm wide and ${h} cm tall. What is its volume?`, correct: `${V} cubic cm`,
      wrongs: [
        { t: `${l + w + h} cubic cm`, n: 'The dimensions were added. Volume multiplies length × width × height.' },
        { t: `${l * w} cubic cm`, n: 'That is only the area of the bottom (one layer). Multiply by the height too.' },
        { t: `${2 * (l * w + l * h + w * h)} cubic cm`, n: 'That is the surface area (outside). Volume is the space inside.' },
        { t: `${V + l} cubic cm`, n: 'A multiplication slip; recompute the layers.' },
      ],
      rationale: `Volume = length × width × height = ${l} × ${w} × ${h} = ${V} cubic cm.`,
    });
  }
  const s = R.int(3, 15);
  return makeItem(R, {
    diff: d + 2, time: 50, stem: `The perimeter of a square is ${4 * s} ${u}. What is its area?`, correct: `${s * s} square ${u}`,
    wrongs: [
      { t: `${4 * s * 4 * s} square ${u}`, n: 'That squares the perimeter. First find one side.' },
      { t: `${s * 4} square ${u}`, n: 'That is the perimeter again, not the area.' },
      { t: `${s * 2} square ${u}`, n: 'The side was doubled instead of squared.' },
      { t: `${s} square ${u}`, n: 'That is the side length. Area = side × side.' },
    ],
    rationale: `A square has 4 equal sides, so one side is ${4 * s} ÷ 4 = ${s} ${u}. Area = ${s} × ${s} = ${s * s} square ${u}.`,
  });
}

// ---------- patterns & expressions ----------
function evalLTR(tokens) { // left to right, no precedence (the classic wrong way)
  let acc = tokens[0];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i], v = tokens[i + 1];
    acc = op === '+' ? acc + v : op === '−' ? acc - v : op === '×' ? acc * v : acc / v;
  }
  return acc;
}
function patterns(R, d) {
  const kind = R.pick(['nth', 'func', 'order', 'order', 'missing', 'rule']);
  if (kind === 'nth') {
    const a = R.int(2, 20), df = R.int(2, 9), n = R.int(8, 20);
    const ans = a + (n - 1) * df;
    return makeItem(R, {
      diff: d + 2, time: 60, stem: `A pattern starts ${a}, ${a + df}, ${a + 2 * df}, ${a + 3 * df}, ... What is the ${n}th number in the pattern?`, correct: String(ans),
      wrongs: [
        { t: String(a + n * df), n: `That adds ${df} one time too many. The 1st number is ${a} (no jumps yet), so there are ${n - 1} jumps to reach the ${n}th.` },
        { t: String(n * df), n: 'That ignores the starting number.' },
        { t: String(a + (n - 2) * df), n: 'One jump too few.' },
        { t: String(a * n), n: 'The pattern adds the same amount each time; it does not multiply by the position.' },
      ],
      rationale: `The rule is “add ${df}”. To reach the ${n}th number you make ${n - 1} jumps: ${a} + ${n - 1} × ${df} = ${ans}.`,
    });
  }
  if (kind === 'func') {
    const m = R.int(2, 9), b = R.int(1, 9), x = R.int(8, 20);
    const ins = [1, 2, 3, 4];
    return makeItem(R, {
      diff: d + 3, time: 70, stem: `A machine follows a rule. Input 1 → Output ${m + b}. Input 2 → Output ${2 * m + b}. Input 3 → Output ${3 * m + b}. Input 4 → Output ${4 * m + b}. What is the output when the input is ${x}?`, correct: String(m * x + b),
      wrongs: [
        { t: String(m * x), n: `The rule is “× ${m}, then + ${b}”. This forgot the + ${b}.` },
        { t: String(m * x + b + m), n: 'That is the output for the next input after the one asked about.' },
        { t: String(x + m + b), n: `The rule multiplies by ${m}; it does not add ${m}.` },
        { t: String(m * (x + b)), n: `The ${b} is added after multiplying, not before.` },
      ],
      rationale: `Outputs grow by ${m} each step, so the rule has × ${m}. Input 1 gives ${m}, but the output is ${m + b}, so add ${b}. Rule: input × ${m} + ${b}. For ${x}: ${m * x} + ${b} = ${m * x + b}.`,
    });
  }
  if (kind === 'order') {
    const templates = [
      (a, b, c) => ({ s: `${a} + ${b} × ${c}`, t: [a, '+', b, '×', c] }),
      (a, b, c) => ({ s: `(${a} + ${b}) × ${c}`, v: (a + b) * c, t: null, wrong: a + b + c }),
      (a, b, c) => ({ s: `${a} × ${b} − ${c}`, t: [a, '×', b, '−', c] }),
      (a, b, c) => ({ s: `${a * 2 + b} − ${b} ÷ ${b > 0 ? 1 : 1}`, t: null }),
    ];
    const kindE = R.int(0, 4);
    const a = R.int(2, 12), b = R.int(2, 9), c = R.int(2, 9);
    let s, v, w;
    if (kindE === 0) { s = `${a} + ${b} × ${c}`; v = a + b * c; w = (a + b) * c; }
    else if (kindE === 1) { s = `(${a} + ${b}) × ${c}`; v = (a + b) * c; w = a + b * c; }
    else if (kindE === 2) { s = `${a * c} − ${b} × ${c}`; v = a * c - b * c; w = (a * c - b) * c; }
    else if (kindE === 3) { const e = c * R.int(2, 5); s = `${a} + ${e} ÷ ${c} × ${b}`; v = a + (e / c) * b; w = (a + e) / c * b; }
    else { const e = b * R.int(2, 6); s = `${e} ÷ ${b} + ${a} × ${c}`; v = e / b + a * c; w = (e / b + a) * c; }
    if (!Number.isFinite(v) || v < 0 || !Number.isInteger(v) || !Number.isInteger(w) || w === v) return null;
    return makeItem(R, {
      diff: d + (kindE >= 3 ? 3 : 2), time: 55, stem: `What is the value of ${s}?`, correct: String(v),
      wrongs: [
        { t: String(w), n: 'The operations were done left to right. Do multiplication and division first, then addition and subtraction (and anything in parentheses before that).' },
        { t: String(v + R.int(1, 3)), n: 'A calculation slip; redo each step carefully.' },
        { t: String(Math.abs(v - R.int(2, 5))), n: 'A calculation slip; redo each step carefully.' },
        { t: String(v * 2), n: 'Too large; recheck the order of operations.' },
      ],
      rationale: `Order of operations: parentheses first, then multiplication/division left to right, then addition/subtraction left to right. The value is ${v}.`,
    });
  }
  if (kind === 'missing') {
    const m = R.int(3, 9), q = R.int(4, 15), k = R.int(2, 12); const tgt = m * q - k;
    return makeItem(R, {
      diff: d + 2, time: 60, stem: `What number makes this true?   ? × ${m} − ${k} = ${tgt}`, correct: String(q),
      wrongs: [
        { t: String(tgt + k), n: `That is what ? × ${m} equals, before dividing by ${m}.` },
        { t: String(tgt - k), n: `The ${k} must be added back (the opposite of subtracting), not subtracted again.` },
        { t: String(Math.round((tgt - k) / m)), n: `Undo the subtraction by ADDING ${k}, then undo × ${m} by dividing.` },
        { t: String(q + 1), n: 'Off by one; test your answer in the equation.' },
      ],
      rationale: `Work backwards. Undo − ${k} by adding: ${tgt} + ${k} = ${tgt + k}. Undo × ${m} by dividing: ${tgt + k} ÷ ${m} = ${q}.`,
    });
  }
  const s = R.int(2, 9), t0 = R.int(1, 9), st = R.int(2, 7);
  const seq = [t0, t0 + s * 1, t0 + s * 2, t0 + s * 3];
  const wrongSeq = `${t0}, ${t0 + s}, ${t0 + 2 * s}, ${t0 + 3 * s}`;
  return makeItem(R, {
    diff: d + 1, time: 45, stem: `Which rule describes this pattern?  ${wrongSeq}, ...`, correct: `Start at ${t0}. Add ${s} each time.`,
    wrongs: [
      { t: `Start at ${t0}. Multiply by ${s} each time.`, n: `Check: ${t0} × ${s} = ${t0 * s}, which is not the second number.` },
      { t: `Start at ${s}. Add ${t0} each time.`, n: 'The start and the jump were swapped.' },
      { t: `Start at ${t0}. Add ${s + 1} each time.`, n: 'The jump between numbers is ' + s + ', not ' + (s + 1) + '.' },
      { t: `Start at ${t0 + 1}. Add ${s} each time.`, n: 'The first number in the pattern is ' + t0 + '.' },
    ],
    rationale: `The numbers go up by ${s} each time (${t0 + s} − ${t0} = ${s}) and the first number is ${t0}.`,
  });
}

// ---------- multi-step word problems (generated templates) ----------
function wordProblems(R, d) {
  const who = R.pick(NAMES); let w2 = R.pick(NAMES); while (w2 === who) w2 = R.pick(NAMES);
  const t = R.int(0, 7);
  if (t === 0) {
    const p = R.int(3, 9), s = R.int(6, 15), g = R.int(5, p * s - 5);
    return makeItem(R, {
      diff: d + 1, time: 60, stem: `${who} buys ${p} packs of stickers. Each pack has ${s} stickers. ${who} gives ${g} stickers to a friend. How many stickers does ${who} have left?`, correct: String(p * s - g),
      wrongs: [
        { t: String(p * s + g), n: 'The stickers given away were added; giving away means subtracting.' },
        { t: String(p * s), n: 'That is how many stickers there were before giving any away.' },
        { t: String(p + s - g > 0 ? p + s - g : p * s - g + 10), n: `The packs and stickers per pack were added; they must be multiplied (${p} × ${s}).` },
        { t: String(s - g > 0 ? s - g : p * s - g - 10), n: 'This forgets the number of packs.' },
      ],
      rationale: `Step 1: ${p} × ${s} = ${p * s} stickers. Step 2: ${p * s} − ${g} = ${p * s - g} left.`,
    });
  }
  if (t === 1) {
    const x = R.int(2, 9), a = R.int(4, 15), y = R.int(2, 9), c = R.int(2, a - 1);
    const total = x * a + y * c;
    return makeItem(R, {
      diff: d + 1, time: 65, stem: `At the zoo, adult tickets cost $${a} and child tickets cost $${c}. A family buys ${x} adult tickets and ${y} child tickets. What is the total cost?`, correct: `$${total}`,
      wrongs: [
        { t: `$${(x + y) * a}`, n: 'All the tickets were priced as adult tickets. Children’s tickets cost less.' },
        { t: `$${x * a}`, n: 'The child tickets were left out.' },
        { t: `$${(x + y) * (a + c)}`, n: 'Each ticket was charged the adult and child price together.' },
        { t: `$${x * c + y * a}`, n: 'The prices were mixed up: adult tickets cost $' + a + '.' },
      ],
      rationale: `Adults: ${x} × $${a} = $${x * a}. Children: ${y} × $${c} = $${y * c}. Total: $${x * a} + $${y * c} = $${total}.`,
    });
  }
  if (t === 2) {
    const a = R.int(12, 40), k = R.int(2, 5), f = R.int(5, Math.min(a * k - 1, 30));
    return makeItem(R, {
      diff: d + 1, time: 65, stem: `${who} has ${a} trading cards. ${w2} has ${k} times as many cards as ${who}. ${R.pick(NAMES.filter((n) => n !== who && n !== w2))} has ${f} fewer cards than ${w2}. How many cards does the third child have?`, correct: String(a * k - f),
      wrongs: [
        { t: String(a * k + f), n: '“Fewer” means subtract, not add.' },
        { t: String(a * k), n: `That is how many ${w2} has. The third child has ${f} fewer.` },
        { t: String(a - f > 0 ? a - f : a + f), n: `That compares to ${who}’s cards. “${f} fewer” compares to ${w2}’s cards.` },
        { t: String(a + k - f > 0 ? a + k - f : a + k + f), n: '“Times as many” means multiply, not add.' },
      ],
      rationale: `${w2} has ${k} × ${a} = ${a * k} cards. The third child has ${f} fewer: ${a * k} − ${f} = ${a * k - f}.`,
    });
  }
  if (t === 3) {
    const per = R.int(4, 9), boxes = R.int(7, 14), extra = R.int(1, per - 1); const total = per * boxes + extra;
    return makeItem(R, {
      diff: d + 2, time: 60, stem: `A bakery has ${total} muffins. Each box holds ${per} muffins. How many boxes are needed to pack ALL the muffins?`, correct: String(boxes + 1),
      wrongs: [
        { t: String(boxes), n: `${extra} muffins would be left without a box. Round up.` },
        { t: `${boxes} R ${extra}`, n: 'You cannot use part of a box; the answer is a whole number of boxes.' },
        { t: String(boxes + 2), n: 'One extra box already holds the leftover muffins.' },
        { t: String(extra), n: 'That is the number of leftover muffins, not the number of boxes.' },
      ],
      rationale: `${total} ÷ ${per} = ${boxes} R ${extra}. ${boxes} full boxes plus one more for the ${extra} leftover muffins = ${boxes + 1} boxes.`,
    });
  }
  if (t === 4) {
    const m = R.int(3, 9), sub = R.int(2, 9), num = R.int(3, 14); const res = num * m - sub;
    return makeItem(R, {
      diff: d + 2, time: 70, stem: `${who} thinks of a number, multiplies it by ${m}, then subtracts ${sub}. The result is ${res}. What was the number?`, correct: String(num),
      wrongs: [
        { t: String(res / m === Math.floor(res / m) ? res / m : num + 1), n: `The ${sub} must be added back before dividing by ${m}.` },
        { t: String(res + sub), n: `That is the number after multiplying, before dividing by ${m}.` },
        { t: String(Math.round((res - sub) / m) || num + 2), n: `Work backwards: undo “subtract ${sub}” by adding ${sub}, not subtracting.` },
        { t: String(num - 1), n: 'Off by one; test it: multiply by ' + m + ', subtract ' + sub + '.' },
      ],
      rationale: `Work backwards. Undo the subtraction: ${res} + ${sub} = ${res + sub}. Undo the multiplication: ${res + sub} ÷ ${m} = ${num}.`,
    });
  }
  if (t === 5) {
    const l = R.int(6, 18), w = R.int(4, l - 1), c = R.int(2, 9);
    return makeItem(R, {
      diff: d + 2, time: 70, stem: `A rectangular garden is ${l} m long and ${w} m wide. Fencing costs $${c} per meter. How much will it cost to put fencing all the way around the garden?`, correct: `$${2 * (l + w) * c}`,
      wrongs: [
        { t: `$${l * w * c}`, n: 'That uses the area. Fencing goes around the edge, so use the perimeter.' },
        { t: `$${(l + w) * c}`, n: 'That counts only two sides of the garden.' },
        { t: `$${2 * (l + w)}`, n: 'That is the perimeter in meters; it must be multiplied by the cost per meter.' },
        { t: `$${2 * (l + w) * c + c}`, n: 'One extra meter of fence was counted.' },
      ],
      rationale: `Perimeter = 2 × (${l} + ${w}) = ${2 * (l + w)} m. Cost = ${2 * (l + w)} × $${c} = $${2 * (l + w) * c}.`,
    });
  }
  if (t === 6) {
    const s = R.int(4, 12), wk = R.int(5, 14), cost = R.int(s * wk - 25, s * wk + 40);
    const better = cost - s * wk;
    if (cost <= s * wk) return null;
    return makeItem(R, {
      diff: d + 2, time: 65, stem: `${who} saves $${s} each week for ${wk} weeks. ${who} wants to buy a game that costs $${cost}. How much more money does ${who} need?`, correct: `$${better}`,
      wrongs: [
        { t: `$${s * wk}`, n: 'That is how much has been saved, not how much more is needed.' },
        { t: `$${cost - s}`, n: 'Only one week of savings was subtracted. Multiply the weekly savings by the number of weeks first.' },
        { t: `$${cost + s * wk}`, n: 'The savings were added to the price instead of subtracted.' },
        { t: `$${better + s}`, n: 'The savings total is off by one week.' },
      ],
      rationale: `Savings: ${wk} × $${s} = $${s * wk}. Still needed: $${cost} − $${s * wk} = $${better}.`,
    });
  }
  const x = R.int(3, 12); const k = R.int(2, 5); const sum = x * (k + 1);
  return makeItem(R, {
    diff: Math.max(d, 7) + 1, time: 80, stem: `${who} has ${k} times as many marbles as ${w2}. Together they have ${sum} marbles. How many marbles does ${who} have?`, correct: String(x * k),
    wrongs: [
      { t: String(x), n: `That is how many ${w2} has. ${who} has ${k} times as many.` },
      { t: String(sum / 2), n: 'That splits the total evenly, but one child has more.' },
      { t: String(sum - k), n: `Subtracting ${k} from the total does not model “${k} times as many”. Think of ${k + 1} equal parts.` },
      { t: String(x * k + x), n: 'That is the total for both, not just one child.' },
    ],
    rationale: `${w2} has 1 part and ${who} has ${k} parts, so the total is ${k + 1} parts. One part = ${sum} ÷ ${k + 1} = ${x}. ${who} has ${k} × ${x} = ${x * k}.`,
  });
}

// ---------- data: mean, median, mode, range ----------
function data(R, d) {
  const kind = R.pick(['mean', 'median', 'range', 'mode']);
  const n = R.pick([5, 5, 7]);
  const mk = () => Array.from({ length: n }, () => R.int(3, d >= 6 ? 40 : 20));
  if (kind === 'mean') {
    const mean = R.int(6, 25); let arr = Array.from({ length: n - 1 }, () => R.int(2, 35));
    const last = mean * n - arr.reduce((a, b) => a + b, 0);
    if (last < 1 || last > 45) return null;
    arr.push(last); arr = R.shuffle(arr);
    const sum = mean * n;
    return makeItem(R, {
      diff: d + 2, time: 60, stem: `Find the mean (average) of these numbers: ${arr.join(', ')}.`, correct: String(mean),
      wrongs: [
        { t: String(sum), n: `That is the sum. Divide the sum by how many numbers there are (${n}).` },
        { t: String([...arr].sort((a, b) => a - b)[Math.floor(n / 2)]), n: 'That is the median (middle number), not the mean.' },
        { t: String(Math.max(...arr) - Math.min(...arr)), n: 'That is the range (largest minus smallest), not the mean.' },
        { t: String(mean + 1), n: 'A small error in the sum or the division; recheck.' },
      ],
      rationale: `Add them: ${arr.join(' + ')} = ${sum}. Divide by how many numbers there are: ${sum} ÷ ${n} = ${mean}.`,
    });
  }
  const arr = mk(); const s = [...arr].sort((a, b) => a - b);
  if (kind === 'median') {
    const med = s[Math.floor(n / 2)]; if (arr[Math.floor(n / 2)] === med) return null;
    const mean = arr.reduce((a, b) => a + b, 0) / n;
    return makeItem(R, {
      diff: d + 1, time: 50, stem: `What is the median of these numbers? ${arr.join(', ')}`, correct: String(med),
      wrongs: [
        { t: String(arr[Math.floor(n / 2)]), n: 'That is the middle number of the list as given. First put the numbers in order, then find the middle.' },
        { t: Number.isInteger(mean) ? String(mean + 1) : String(Math.round(mean)), n: 'That is close to the mean (average), not the median.' },
        { t: String(s[n - 1]), n: 'That is the largest number, not the middle one.' },
        { t: String(s[Math.floor(n / 2) - 1]), n: 'That is the number just before the middle in the ordered list.' },
      ],
      rationale: `Put the numbers in order: ${s.join(', ')}. The middle number is ${med}.`,
    });
  }
  if (kind === 'range') {
    const r = s[n - 1] - s[0];
    return makeItem(R, {
      diff: d, time: 40, stem: `What is the range of these numbers? ${arr.join(', ')}`, correct: String(r),
      wrongs: [
        { t: String(s[n - 1]), n: 'That is the largest number. The range is the largest minus the smallest.' },
        { t: String(s[n - 1] + s[0]), n: 'The range subtracts; it does not add.' },
        { t: String(r + 1), n: 'A subtraction slip; recheck.' },
        { t: String(Math.round(arr.reduce((a, b) => a + b, 0) / n)), n: 'That is the mean (average), not the range.' },
      ],
      rationale: `Range = largest − smallest = ${s[n - 1]} − ${s[0]} = ${r}.`,
    });
  }
  const m = R.int(3, 25); const others = R.shuffle([...new Set(Array.from({ length: 12 }, () => R.int(3, 30)).filter((x) => x !== m))]).slice(0, 4);
  if (others.length < 4) return null;
  const list = R.shuffle([m, m, m, ...others.slice(0, 2), others[2], others[3]].slice(0, 7));
  return makeItem(R, {
    diff: d, time: 35, stem: `What is the mode of these numbers? ${list.join(', ')}`, correct: String(m),
    wrongs: [
      { t: String(Math.max(...list)), n: 'That is the greatest number. The mode is the number that appears most often.' },
      { t: String(Math.min(...list)), n: 'That is the least number. The mode is the number that appears most often.' },
      { t: String(Math.round(list.reduce((a, b) => a + b, 0) / list.length)), n: 'That is close to the mean. The mode is the number that appears most often.' },
      { t: String(others[0]), n: `${others[0]} appears only once. ${m} appears three times.` },
    ],
    rationale: `The mode is the number that appears most often. ${m} appears 3 times, more than any other.`,
  });
}

export const MATH_GENERATORS = {
  'math.place-value': { gen: placeValue, range: [1, 8], count: 180 },
  'math.add-sub': { gen: addSub, range: [1, 8], count: 200 },
  'math.multiply': { gen: multiply, range: [1, 9], count: 220 },
  'math.divide': { gen: divide, range: [2, 9], count: 220 },
  'math.factors': { gen: factors, range: [2, 9], count: 200 },
  'math.fraction-equiv': { gen: fractionEquiv, range: [2, 8], count: 220 },
  'math.fraction-ops': { gen: fractionOps, range: [2, 9], count: 240 },
  'math.decimals': { gen: decimals, range: [2, 8], count: 220 },
  'math.measurement': { gen: measurement, range: [1, 7], count: 220 },
  'math.geometry': { gen: geometry, range: [2, 7], count: 220 },
  'math.patterns': { gen: patterns, range: [2, 7], count: 200 },
  'math.word-problems': { gen: wordProblems, range: [3, 8], count: 180 },
  'math.data': { gen: data, range: [2, 7], count: 140 },
};
