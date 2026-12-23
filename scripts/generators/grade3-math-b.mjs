// Grade 3 math generators, part B: decimals (money + tenths), measurement, geometry, patterns,
// word-problems, data. Every answer is computed by code; every wrong choice comes from a named
// student-error model with a note. `d` is difficulty RELATIVE TO GRADE 3 (1-3 below, 4-6 on level,
// 7-8 grade-4 stretch, 9-10 challenging for a gifted 3rd grader). `skill` is assigned by the build.
import { fmt, NAMES, makeItem } from './util.mjs';

// ---------- shared helpers ----------
/** Wrong choice. Numbers must be positive integers, otherwise the candidate is dropped (null). */
const W = (v, n, f = fmt) => {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v <= 0 || !Number.isInteger(v)) return null;
    return { t: f(v), n };
  }
  return { t: v, n };
};
const mk = (R, o) => makeItem(R, { ...o, wrongs: o.wrongs.filter(Boolean) });
const names2 = (R) => { const a = R.pick(NAMES); let b = R.pick(NAMES); while (b === a) b = R.pick(NAMES); return [a, b]; };
const run = (kinds) => (R, d) => {
  const ok = kinds.filter(([, lo, hi]) => d >= lo && d <= hi);
  return R.pick(ok)[0](R, d);
};
const usd = (c) => `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;
const pad2 = (n) => String(n).padStart(2, '0');
const hh = (x) => ((x - 1) % 12 + 12) % 12 + 1;
const tm = (h, m) => `${hh(h)}:${pad2(m)}`;
const ord = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10 < 4 ? n % 10 : 0]);
const an = (w) => (/^[aeiou]/i.test(w) ? 'an' : 'a');
const sum = (a) => a.reduce((s, x) => s + x, 0);
const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const distinctInts = (R, n, lo, hi) => {
  const s = new Set();
  while (s.size < n) s.add(R.int(lo, hi));
  return [...s];
};

// =====================================================================
// math.decimals  (grade 3: money and tenths)
// =====================================================================
const COIN = { quarter: 25, dime: 10, nickel: 5, penny: 1 };
const COIN_ORDER = ['quarter', 'dime', 'nickel', 'penny'];
const coinTxt = (n, t) => `${n} ${n === 1 ? t : t === 'penny' ? 'pennies' : t + 's'}`;
const cents = (c) => `${c}¢`;
const absDigits = (a, b) => {
  const sa = String(a).padStart(5, '0'), sb = String(b).padStart(5, '0');
  return Number([...sa].map((c, i) => Math.abs(Number(c) - Number(sb[i]))).join(''));
};
const BUYS = ['a toy car', 'a notebook', 'a puzzle', 'a ball', 'a sticker book', 'a juice box', 'a toy boat', 'a kite', 'a comic book', 'a jump rope', 'a map', 'a paint set'];

function coinsValue(R, d) {
  const [nm] = names2(R);
  let types;
  if (d <= 1) types = ['dime', 'penny'];
  else if (d <= 2) types = ['dime', 'nickel', 'penny'];
  else {
    const chosen = R.shuffle(COIN_ORDER).slice(0, d >= 5 ? 4 : 3);
    types = COIN_ORDER.filter((t) => chosen.includes(t));
  }
  const maxC = { quarter: 3, dime: 4, nickel: 3, penny: 4 };
  const cnt = {};
  types.forEach((t) => { cnt[t] = R.int(1, maxC[t]); });
  const total = sum(types.map((t) => cnt[t] * COIN[t]));
  const nCoins = sum(types.map((t) => cnt[t]));
  const desc = andList(types.map((t) => coinTxt(cnt[t], t)));
  const top = types[0];
  return mk(R, {
    diff: d, time: 30,
    stem: `${nm} has ${desc}. How much are the coins worth in all?`,
    correct: cents(total),
    wrongs: [
      W(nCoins, 'That counts how many coins there are. Each coin has its own value, so add up the values.', cents),
      W(total - cnt[top] * COIN[top], `That leaves out the ${top === 'penny' ? 'pennies' : top + 's'}. Every kind of coin has to be counted.`, cents),
      types.includes('nickel') ? W(total + cnt.nickel * 5, 'A nickel was counted as 10¢. A nickel is worth only 5¢.', cents) : null,
      types.includes('dime') ? W(total - cnt.dime * 5, 'A dime was counted as 5¢. A dime is worth 10¢.', cents) : null,
      types.includes('quarter') ? W(total - cnt.quarter * 5, 'A quarter was counted as 20¢. A quarter is worth 25¢.', cents) : null,
      W(total + 10, 'One coin was counted twice, or an addition slip added 10 too many.', cents),
      W(total - 10, 'An addition slip left out 10. Add the coins again, biggest coin first.', cents),
    ],
    rationale: `Add the value of each kind of coin: ${types.map((t) => `${cnt[t]} × ${COIN[t]}¢`).join(' + ')} = ${total}¢. Start with the biggest coin and count on.`,
  });
}

function compareMoney(R, d) {
  const most = R.chance(0.5);
  let amts;
  if (d <= 3) {
    const c = R.pick([0, 25, 50, 75]);
    amts = distinctInts(R, 4, 1, 9).map((x) => x * 100 + c);
  } else {
    const digs = R.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    if (!digs.some((x) => x !== 0)) return null;
    const perms = new Set();
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) perms.add(digs[a] * 100 + digs[b] * 10 + digs[c]);
    if (perms.size < 4) return null;
    amts = R.shuffle([...perms]).slice(0, 4);
  }
  const target = most ? Math.max(...amts) : Math.min(...amts);
  return mk(R, {
    diff: d, time: 25,
    stem: `Which amount of money is the ${most ? 'greatest' : 'least'}?`,
    correct: usd(target),
    wrongs: amts.filter((x) => x !== target).map((x) => W(x,
      Math.floor(x / 100) === Math.floor(target / 100)
        ? `Both amounts have ${Math.floor(x / 100)} dollars, so compare the cents: ${x % 100} cents is ${most ? 'less' : 'more'} than ${target % 100} cents.`
        : `${usd(x)} has ${Math.floor(x / 100)} dollars and ${usd(target)} has ${Math.floor(target / 100)}. Compare the dollars first: ${usd(x)} is ${most ? 'less' : 'more'}.`, usd)),
    rationale: `Compare the dollars first. If the dollars match, compare the cents. The ${most ? 'greatest' : 'least'} amount is ${usd(target)}.`,
  });
}

function centsDollars(R, d) {
  const dollars = R.int(1, d <= 3 ? 3 : 9), c = R.int(1, 99);
  const total = dollars * 100 + c;
  const kind = R.pick(['howmany', 'write']);
  if (kind === 'howmany') {
    return mk(R, {
      diff: d, time: 25, stem: `How many cents is ${usd(total)} worth?`, correct: fmt(total),
      wrongs: [
        W(c, 'That is only the cents part. The dollars count too: each dollar is 100 cents.'),
        W(dollars * 100, 'That is only the dollars. Add the extra cents too.'),
        W(total * 10, 'That has one zero too many. 1 dollar = 100 cents.'),
        W(dollars + c, `That adds ${dollars} and ${c}. Each dollar is worth 100 cents, not 1 cent.`),
      ],
      rationale: `1 dollar is 100 cents. ${dollars} dollars is ${dollars * 100} cents. Add the ${c} cents: ${total} cents.`,
    });
  }
  const dd = dollars, cc = R.int(1, 9);
  return mk(R, {
    diff: d, time: 25, stem: `Which shows ${dd} dollars and ${cc} cents?`, correct: usd(dd * 100 + cc),
    wrongs: [
      { t: usd(dd * 100 + cc * 10), n: `That is ${dd} dollars and ${cc * 10} cents. ${cc} cents needs a zero in the tens place of the cents: .0${cc}.` },
      { t: `$${dd * 10 + cc}.00`, n: 'The dollars and cents were pushed together into one number of dollars.' },
      { t: usd(dd * 10 + cc), n: `That is ${dd * 10 + cc} cents.` },
      { t: usd(cc * 100 + dd), n: 'The dollars and the cents were swapped.' },
    ],
    rationale: `The digits before the dot are dollars and the two digits after the dot are cents. ${cc} cents is written .0${cc}, so the amount is ${usd(dd * 100 + cc)}.`,
  });
}

function coinsToMake(R, d) {
  const cnt = { quarter: R.int(0, 3), dime: R.int(0, 3), nickel: R.int(0, 1), penny: R.int(0, 4) };
  const kinds = COIN_ORDER.filter((t) => cnt[t] > 0);
  if (kinds.length < 3) return null;
  const val = (c) => sum(COIN_ORDER.map((t) => c[t] * COIN[t]));
  const target = val(cnt);
  const show = (c) => andList(COIN_ORDER.filter((t) => c[t] > 0).map((t) => coinTxt(c[t], t)));
  const tweaks = [
    ['quarter', 'dime', 'A dime was used where a quarter is needed (dime 10¢, quarter 25¢).'],
    ['dime', 'nickel', 'A nickel was mixed up with a dime.'],
    ['nickel', 'dime', 'A dime was mixed up with a nickel.'],
    ['dime', 'quarter', 'A quarter was mixed up with a dime.'],
    ['penny', null, 'A penny was left out.'],
    ['quarter', null, 'A quarter was left out.'],
    ['dime', null, 'A dime was left out.'],
  ];
  const wrongs = [];
  for (const [from, to, why] of tweaks) {
    if (!cnt[from]) continue;
    const c = { ...cnt }; c[from]--; if (to) c[to]++;
    const v = val(c);
    if (v === target || v <= 0) continue;
    wrongs.push({ t: show(c), n: `This group is worth ${v}¢, not ${target}¢. ${why}` });
  }
  { const c = { ...cnt }; c.penny += 5; wrongs.push({ t: show(c), n: `This group is worth ${val(c)}¢, not ${target}¢. Too many pennies were added.` }); }
  return mk(R, {
    diff: d, time: 40, stem: `Which group of coins is worth exactly ${target}¢?`, correct: show(cnt), wrongs,
    rationale: `Count the biggest coins first: ${COIN_ORDER.filter((t) => cnt[t] > 0).map((t) => `${cnt[t]} × ${COIN[t]}¢`).join(' + ')} = ${target}¢. Check each group by adding its coins.`,
  });
}

function makeChange(R, d) {
  const [nm] = names2(R);
  let price, paid;
  if (d <= 4) { paid = 100; price = 5 * R.int(2, 19); }
  else if (d <= 6) { paid = R.pick([500, 1000]); price = paid === 500 ? 5 * R.int(25, 99) : 5 * R.int(60, 199); }
  else if (d <= 8) { paid = R.pick([500, 1000]); price = R.int(101, paid - 1); if (price % 5 === 0) price++; }
  else { paid = 2000; price = R.int(1001, 1999); if (price % 5 === 0) price++; }
  const change = paid - price;
  const item = R.pick(BUYS);
  return mk(R, {
    diff: d, time: 40,
    stem: `${nm} buys ${item} for ${usd(price)}. ${nm} pays with ${usd(paid)}. How much change should ${nm} get?`,
    correct: usd(change),
    wrongs: [
      W(absDigits(paid, price), 'Each column was subtracted the easy way (smaller digit from the larger one). When the top digit is smaller, regroup (borrow) instead.', usd),
      W(paid + price, 'That adds the two amounts. Change is what is left: pay minus price.', usd),
      W(change + 100, 'One dollar was regrouped but never taken back off the dollars column.', usd),
      W(change - 100, 'One dollar too many was taken away when regrouping.', usd),
      W(price, 'That is the price of the item. The change is the money you get back.', usd),
      W(change + 10, 'A slip in the tens place of the cents. Subtract again and check by adding the change to the price.', usd),
    ],
    rationale: `Change = amount paid − price. ${usd(paid)} − ${usd(price)} = ${usd(change)}. Check: ${usd(price)} + ${usd(change)} = ${usd(paid)}.`,
  });
}

function addMoney(R, d) {
  const n = d >= 9 ? 3 : 2;
  const amts = [];
  for (let i = 0; i < n; i++) {
    if (d <= 4) amts.push(5 * R.int(2, 15));
    else if (d <= 6) amts.push(5 * R.int(20, 199));
    else amts.push(R.int(101, d >= 9 ? 899 : 999));
  }
  const total = sum(amts);
  const [nm] = names2(R);
  const items = R.shuffle(BUYS).slice(0, n);
  const parts = items.map((it, i) => `${it} for ${usd(amts[i])}`);
  const centSum = sum(amts.map((a) => a % 100));
  const dollarSum = sum(amts.map((a) => Math.floor(a / 100)));
  return mk(R, {
    diff: d, time: 45,
    stem: `${nm} buys ${n === 2 ? `${parts[0]} and ${parts[1]}` : `${parts[0]}, ${parts[1]} and ${parts[2]}`}. How much does ${nm} spend in all?`,
    correct: usd(total),
    wrongs: [
      centSum >= 100 ? W(total - 100, 'The cents made 100 or more, but the extra dollar was not carried to the dollars column.', usd)
        : W(total + 100, 'An extra dollar was added. Only carry a dollar when the cents make 100 or more.', usd),
      centSum % 100 !== 0 ? W(dollarSum * 100, 'That adds only the dollars and leaves out the cents.', usd) : null,
      n === 2 ? W(Math.abs(amts[0] - amts[1]), 'That subtracts. "In all" means add the prices together.', usd) : null,
      W(total + 10, 'A digit slip in the cents. Add the cents column again.', usd),
      W(total - 10, 'A digit slip in the cents. Add the cents column again.', usd),
      W(total * 10, 'The decimal point is in the wrong place. Keep two digits after the dot for the cents.', usd),
    ],
    rationale: `Line up the dots and add the cents first, then the dollars, carrying 100 cents as 1 dollar. ${amts.map(usd).join(' + ')} = ${usd(total)}.`,
  });
}

function unitCost(R, d) {
  const q = R.int(2, d >= 9 ? 9 : 5);
  const unit = d <= 7 ? 5 * R.int(2, 11) : R.int(11, 79);
  const item = R.pick(['pencil', 'eraser', 'sticker', 'bookmark', 'marble bag', 'sticker sheet', 'balloon']);
  const [nm] = names2(R);
  const total = q * unit;
  return mk(R, {
    diff: d, time: 45,
    stem: `One ${item} costs ${usd(unit)}. ${nm} buys ${q} of them. How much do they cost in all?`,
    correct: usd(total),
    wrongs: [
      { t: `$${total}.00`, n: `${q} × ${unit} is ${total} cents, not ${total} dollars. Turn the cents back into dollars and cents.` },
      W(unit + q, 'That adds the price and the number of items. Equal groups means multiply.', usd),
      W((q - 1) * unit, 'That is the cost of one item too few.', usd),
      W(total * 10, 'The decimal point is in the wrong place.', usd),
      W((q + 1) * unit, 'That is the cost of one item too many.', usd),
    ],
    rationale: `${q} items at ${unit}¢ each: ${q} × ${unit} = ${total} cents = ${usd(total)}.`,
  });
}

function budget(R, d) {
  const [nm] = names2(R);
  const paid = R.pick([1000, 2000]);
  const a = R.int(150, paid === 1000 ? 600 : 1200), b = R.int(105, paid === 1000 ? 399 : 700);
  const [i1, i2] = R.shuffle(BUYS).slice(0, 2);
  const left = paid - a - b;
  if (left <= 0) return null;
  return mk(R, {
    diff: d, time: 55,
    stem: `${nm} has ${usd(paid)}. ${nm} buys ${i1} for ${usd(a)} and ${i2} for ${usd(b)}. How much money does ${nm} have left?`,
    correct: usd(left),
    wrongs: [
      W(paid - a, 'That only takes away the first purchase. There are two purchases to subtract.', usd),
      W(a + b, 'That is how much was spent, not how much is left.', usd),
      W(paid - a + b, 'The second price was added back instead of subtracted.', usd),
      W(absDigits(paid, a + b), 'Columns were subtracted the easy way. Regroup when the top digit is smaller.', usd),
      W(left + 100, 'One dollar was regrouped but not taken back off the dollars.', usd),
    ],
    rationale: `First find the total spent: ${usd(a)} + ${usd(b)} = ${usd(a + b)}. Then subtract: ${usd(paid)} − ${usd(a + b)} = ${usd(left)}.`,
  });
}

function tenths(R, d) {
  const kind = R.pick(d >= 9 ? ['line', 'frac', 'dimefrac'] : ['dimes', 'dimefrac']);
  if (kind === 'line') {
    const k = R.int(1, 9);
    return mk(R, {
      diff: d, time: 40,
      stem: `A number line goes from 0 to 1. It is split into 10 equal parts. Point P is at the ${ord(k)} mark after 0. What number is point P?`,
      correct: `0.${k}`,
      wrongs: [
        { t: `0.0${k}`, n: `0.0${k} means ${k} hundredths. Each part here is 1 tenth, so ${k} parts is 0.${k}.` },
        { t: `${k}.0`, n: `${k}.0 is the whole number ${k}. The line only goes up to 1.` },
        { t: `1/${k}`, n: `1/${k} means 1 part out of ${k} equal parts. Here there are 10 equal parts.` },
        { t: `0.${(10 - k) % 10 || 5}`, n: 'That counts from the 1 end of the line instead of from 0.' },
        { t: `1.${k}`, n: 'That is more than 1. The point is before the 1 on the line.' },
      ],
      rationale: `Each equal part is one tenth, 0.1. The ${ord(k)} mark is ${k} tenths, which is written 0.${k}.`,
    });
  }
  if (kind === 'frac') {
    const k = R.int(2, 9);
    return mk(R, {
      diff: d, time: 35,
      stem: `The number 0.${k} means ${k} tenths. Which fraction is the same as 0.${k}?`,
      correct: `${k}/10`,
      wrongs: [
        { t: `1/${k}`, n: `1/${k} has ${k} equal parts in the whole. Tenths means 10 equal parts.` },
        { t: `${k}/100`, n: 'The bottom number is 10 for tenths, not 100.' },
        { t: `10/${k}`, n: 'The top and bottom numbers were swapped.' },
        { t: `${k}/1`, n: `${k}/1 is the whole number ${k}.` },
      ],
      rationale: `Tenths come from splitting 1 whole into 10 equal parts. ${k} tenths is ${k}/10 and is written 0.${k}.`,
    });
  }
  if (kind === 'dimefrac') {
    const k = R.int(1, 9);
    return mk(R, {
      diff: d, time: 35,
      stem: `A dollar is worth 100¢ and a dime is worth 10¢. What fraction of a dollar is ${k} ${k === 1 ? 'dime' : 'dimes'}?`,
      correct: `${k}/10`,
      wrongs: [
        { t: `${k}/100`, n: `${k}/100 is the fraction for ${k} pennies. ${k} dimes is ${k * 10}¢, which is ${k * 10}/100 = ${k}/10.` },
        { t: `${k * 10}/10`, n: 'That is too much. The 10 should be the number of dimes in a whole dollar.' },
        { t: `10/${k}`, n: 'The top and bottom numbers were swapped.' },
        { t: `1/${k}`, n: `1/${k} would mean one of ${k} equal parts. A dollar has 10 dime parts.` },
      ],
      rationale: `10 dimes make 1 dollar, so each dime is 1/10 of a dollar. ${k} ${k === 1 ? 'dime is' : 'dimes are'} ${k}/10.`,
    });
  }
  const k = R.int(2, 9);
  return mk(R, {
    diff: d, time: 35,
    stem: `A dime is one tenth of a dollar. How much money is ${k} dimes?`,
    correct: usd(k * 10),
    wrongs: [
      { t: usd(k * 100), n: `That counts each dime as a whole dollar. ${k} dollars is ${usd(k * 100)}.` },
      { t: usd(k), n: `That counts each dime as 1 cent. ${k} pennies is ${usd(k)}.` },
      { t: `$${k * 10}.00`, n: `${k * 10} is the number of cents. It is not ${k * 10} dollars.` },
      { t: usd(k * 10 + 5), n: 'That adds a nickel that is not there.' },
    ],
    rationale: `${k} dimes is ${k} tenths of a dollar, or ${k * 10}¢, which is written ${usd(k * 10)} (also ${k}/10 = 0.${k} of a dollar).`,
  });
}

const decimalsGen = run([
  [coinsValue, 1, 5], [coinsValue, 1, 3], [compareMoney, 1, 6], [centsDollars, 1, 5],
  [coinsToMake, 4, 8], [makeChange, 3, 10], [makeChange, 5, 8], [addMoney, 3, 10], [addMoney, 6, 9],
  [unitCost, 5, 9], [budget, 7, 10], [tenths, 8, 10], [tenths, 9, 10],
]);

// =====================================================================
// math.measurement
// =====================================================================
const ACTS = ['piano practice', 'soccer practice', 'art class', 'reading time', 'swim lesson', 'science project', 'dance class', 'chess club', 'bike ride'];

function clockWords(R, d) {
  const h = R.int(1, 12);
  const m = d <= 2 ? R.pick([0, 15, 30]) : d <= 3 ? R.pick([0, 15, 30, 45]) : d <= 5 ? 5 * R.int(0, 11) : R.int(1, 59);
  if (m === 0 && d >= 6) return null;
  const n = Math.floor(m / 5), small = m % 5;
  const nxt = hh(h + 1);
  const numTxt = n === 0 ? 12 : n;
  const minWords = small === 0 ? `The minute hand points to the ${numTxt}.` : `The minute hand is ${small} small ${small === 1 ? 'mark' : 'marks'} past the ${numTxt}.`;
  const hourWords = m === 0 ? `The hour hand points straight at the ${hh(h)}.`
    : m === 30 ? `The hour hand is halfway between the ${hh(h)} and the ${nxt}.`
      : m < 30 ? `The hour hand is just past the ${hh(h)}.` : `The hour hand is almost at the ${nxt}, but it has not reached it.`;
  const swapped = `${numTxt}:${pad2((hh(h) * 5) % 60)}`;
  return mk(R, {
    diff: d, time: 40,
    stem: `An analog clock shows a time. ${hourWords} ${minWords} What time is it?`,
    correct: tm(h, m),
    wrongs: [
      W(0, ''), // placeholder dropped
      { t: swapped, n: 'The hands were mixed up. The short hour hand tells the hour; the long minute hand tells the minutes.' },
      { t: `${hh(h)}:${pad2(numTxt === 12 ? 0 : numTxt)}`, n: `The number the minute hand points to was read as minutes. Each number is 5 minutes, so the ${numTxt} means ${n * 5} minutes.` },
      m > 30 ? { t: tm(h + 1, m), n: 'The hour hand has not reached the next number yet, so the hour is still the smaller one.' } : { t: tm(h - 1, m), n: 'The hour is the number the hour hand has just passed, not the one before it.' },
      small ? { t: `${hh(h)}:${pad2(n * 5)}`, n: 'The small marks after the number were forgotten. Each small mark is 1 more minute.' } : { t: tm(h, (m + 5) % 60), n: 'The minute hand was read one number too far. Count by 5s from the 12.' },
    ],
    rationale: `The hour hand is on ${hh(h)}. The minute hand is at ${n * 5} minutes${small ? ` plus ${small} more` : ''}, so the time is ${tm(h, m)}. Count by 5s for each number, then by 1s for the small marks.`,
  });
}

function elapsedWithin(R, d) {
  const [nm] = names2(R);
  const step = d <= 3 ? 5 : 1;
  const h = R.int(1, 12);
  const m1 = step * R.int(0, Math.floor(40 / step)), diff = step * R.int(d <= 3 ? 2 : 4, Math.floor(55 / step) - 2);
  const m2 = m1 + diff;
  if (m2 > 59) return null;
  const act = R.pick(ACTS);
  return mk(R, {
    diff: d, time: 35,
    stem: `${nm}'s ${act} started at ${tm(h, m1)} and ended at ${tm(h, m2)}. How many minutes did it last?`,
    correct: fmt(diff),
    wrongs: [
      W(m2, `That is just the minutes on the end time. Subtract the start minutes: ${m2} − ${m1}.`),
      W(m1 + m2, 'That adds the two times. Elapsed time is how much time passed, so subtract.'),
      W(diff + 5, 'The count on the number line was 5 minutes too long.'),
      W(diff - 5, 'The count on the number line was 5 minutes too short.'),
      W(diff + 1, 'The starting minute was counted too. Count the jumps, not the minute marks.'),
    ],
    rationale: `The hour stays the same, so subtract the minutes: ${m2} − ${m1} = ${diff} minutes. You can also count up from ${tm(h, m1)} on a number line.`,
  });
}

function endTime(R, d) {
  const [nm] = names2(R);
  const h = R.int(1, 12);
  const m = 5 * R.int(6, 11); // 30..55
  const dur = 5 * R.int(Math.ceil((61 - m) / 5), 11);
  if (m + dur <= 60 || dur >= 60) return null;
  const end = m + dur - 60;
  const act = R.pick(ACTS);
  return mk(R, {
    diff: d, time: 50,
    stem: `${nm}'s ${act} starts at ${tm(h, m)} and lasts ${dur} minutes. What time does it end?`,
    correct: tm(h + 1, end),
    wrongs: [
      { t: `${hh(h)}:${m + dur}`, n: 'There are only 60 minutes in an hour. When the minutes pass 60, move to the next hour.' },
      { t: tm(h + 1, end + 10 < 60 ? end + 10 : end - 10 > 0 ? end - 10 : end + 5), n: 'The minutes that go past the hour were counted wrongly. Count to the next hour first, then add what is left.' },
      { t: tm(h + 2, end), n: 'The hour was moved up twice. Only 1 hour is passed here.' },
      m >= dur ? { t: tm(h, m - dur), n: 'That subtracts the minutes. The practice ends later than it starts, so add.' } : { t: tm(h + 1, dur), n: 'The lasting time was written as the minutes of the end time.' },
    ],
    rationale: `From ${tm(h, m)} it is ${60 - m} minutes to ${tm(h + 1, 0)}. ${dur} − ${60 - m} = ${end} minutes left, so it ends at ${tm(h + 1, end)}.`,
  });
}

function elapsedAcross(R, d) {
  const [nm] = names2(R);
  const h = R.int(1, 12);
  const long = d >= 9;
  const m1 = 5 * R.int(3, 11);
  const m2 = 5 * R.int(1, Math.floor(m1 / 5) - 1);
  const hrs = long ? R.int(2, 3) : 1; // end hour - start hour
  const el = hrs * 60 - m1 + m2;
  const act = R.pick(ACTS);
  const wrongs = long ? [
    W(el - 60, 'One full hour was left out. Count the whole hours too.'),
    W(el + 60, 'One extra hour was counted.'),
    W((hrs) * 60 + m2, 'The start minutes were ignored. From the start time, count up to the next hour first.'),
    W(m1 - m2 + (hrs - 1) * 60, 'The minutes were subtracted the wrong way round.'),
  ] : [
    W(60 - m1, 'That stops at the next hour. Keep counting on to the end time.'),
    W(m2, 'That counts only the minutes after the hour. Add the minutes before the hour too.'),
    W(m1 - m2, 'The smaller minutes number was taken from the larger one. The time crosses an hour, so count up to the hour first.'),
    W(m1 + m2, 'The two minute numbers were added. Add the minutes to the hour, then the minutes after.'),
  ];
  return mk(R, {
    diff: d, time: long ? 70 : 55,
    stem: `${nm}'s ${act} starts at ${tm(h, m1)} and ends at ${tm(h + hrs, m2)}. How many minutes did it last?`,
    correct: fmt(el),
    wrongs,
    rationale: `From ${tm(h, m1)} to ${tm(h + 1, 0)} is ${60 - m1} minutes${hrs > 1 ? `, then ${(hrs - 1) * 60} minutes for the whole hour${hrs > 2 ? 's' : ''}` : ''}, then ${m2} more minutes. ${60 - m1}${hrs > 1 ? ` + ${(hrs - 1) * 60}` : ''} + ${m2} = ${el} minutes.`,
  });
}

function timeUnits(R, d) {
  const kind = d <= 3 ? 'hours' : R.pick(['hours', 'mixed']);
  if (kind === 'hours') {
    const n = R.int(2, 6);
    return mk(R, {
      diff: d, time: 25, stem: `There are 60 minutes in 1 hour. How many minutes are in ${n} hours?`, correct: fmt(n * 60),
      wrongs: [
        W(n * 10, 'That uses 10 minutes for each hour. An hour has 60 minutes.'),
        W(n * 100, 'That uses 100 minutes for each hour. An hour has 60 minutes.'),
        W(n + 60, 'That adds. Each hour has 60 minutes, so multiply.'),
        W(60, 'That is only 1 hour of minutes.'),
      ],
      rationale: `Each hour is 60 minutes, so ${n} hours is ${n} × 60 = ${n * 60} minutes.`,
    });
  }
  const r = R.pick([10, 15, 20, 30, 45]);
  return mk(R, {
    diff: d, time: 30, stem: `A movie is 1 hour ${r} minutes long. There are 60 minutes in 1 hour. How many minutes long is the movie?`, correct: fmt(60 + r),
    wrongs: [
      W(1 + r, 'That adds 1 and the minutes. The hour is 60 minutes.'),
      W(100 + r, 'That uses 100 minutes for the hour. An hour has 60 minutes.'),
      W(60, 'That leaves out the extra minutes.'),
      W(60 + r + 10, 'An addition slip. Add 60 and the extra minutes again.'),
    ],
    rationale: `1 hour is 60 minutes. 60 + ${r} = ${60 + r} minutes.`,
  });
}

const LEN_OBJ = {
  cust: { units: ['inches', 'feet', 'yards', 'miles'], objs: [['the length of a crayon', 'inches'], ['the height of a classroom door', 'feet'], ['the length of a football field', 'yards'], ['the distance between two towns', 'miles'], ['the width of a playing card', 'inches']] },
  metric: { units: ['centimeters', 'meters', 'kilometers', 'grams'], objs: [['the length of a pencil', 'centimeters'], ['the height of a flagpole', 'meters'], ['the length of a long road trip', 'kilometers'], ['the width of a book', 'centimeters'], ['the length of a classroom', 'meters'], ['the length of a river', 'kilometers'], ['the width of a thumb', 'centimeters']] },
  liquid: { units: ['milliliters', 'liters', 'grams', 'kilograms'], objs: [['the medicine in a spoon', 'milliliters'], ['the water in a bathtub', 'liters'], ['the juice in a small juice box', 'milliliters'], ['the milk in a big jug', 'liters'], ['the water in a fish tank', 'liters'], ['a spoonful of vanilla', 'milliliters']] },
  mass: { units: ['grams', 'kilograms', 'milliliters', 'liters'], objs: [['a paper clip', 'grams'], ['a grown-up dog', 'kilograms'], ['a bag of potatoes', 'kilograms'], ['a pencil', 'grams'], ['an apple', 'grams'], ['a bicycle', 'kilograms']] },
};
function chooseUnit(R, d) {
  const key = R.pick(d <= 3 ? ['cust', 'metric'] : ['cust', 'metric', 'liquid', 'mass']);
  const set = LEN_OBJ[key];
  const [obj, ans] = R.pick(set.objs);
  const idx = (u) => set.units.indexOf(u);
  const sameType = (u) => (key === 'cust' ? true : key === 'metric' ? idx(u) < 3 : idx(u) < 2);
  const what = key === 'cust' || key === 'metric' ? 'length or distance' : key === 'liquid' ? 'how much liquid' : 'mass (how heavy it is)';
  return mk(R, {
    diff: d, time: 25,
    stem: `Which unit is best for measuring ${obj}?`,
    correct: ans,
    wrongs: set.units.filter((u) => u !== ans).map((u) => W(u,
      !sameType(u)
        ? `${u[0].toUpperCase() + u.slice(1)} measure ${u === 'grams' || u === 'kilograms' ? 'mass (how heavy)' : u === 'liters' || u === 'milliliters' ? 'liquid' : 'length'}, but this is about ${what}.`
        : idx(u) > idx(ans) ? `${u[0].toUpperCase() + u.slice(1)} are too big a unit for ${obj}.` : `${u[0].toUpperCase() + u.slice(1)} are too small a unit for ${obj}.`)),
    rationale: `Pick a unit of the right kind (${what}) and a size that fits. ${obj[0].toUpperCase() + obj.slice(1)} is best measured in ${ans}.`,
  });
}

const CONV = [
  { big: 'yard', bigP: 'yards', small: 'feet', f: 3, def: '1 yard = 3 feet', lo: 1, d0: 2, d1: 8 },
  { big: 'foot', bigP: 'feet', small: 'inches', f: 12, def: '1 foot = 12 inches', lo: 2, d0: 4, d1: 8 },
  { big: 'meter', bigP: 'meters', small: 'centimeters', f: 100, def: '1 meter = 100 centimeters', lo: 2, d0: 6, d1: 10 },
  { big: 'liter', bigP: 'liters', small: 'milliliters', f: 1000, def: '1 liter = 1,000 milliliters', lo: 2, d0: 6, d1: 10 },
  { big: 'kilogram', bigP: 'kilograms', small: 'grams', f: 1000, def: '1 kilogram = 1,000 grams', lo: 2, d0: 6, d1: 10 },
];
function convert(R, d) {
  const opts = CONV.filter((c) => d >= c.d0 && d <= c.d1);
  const c = R.pick(opts);
  const n = R.int(2, d <= 6 ? 5 : 6);
  const [nm] = names2(R);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  if (d >= 9) {
    const r = c.f === 12 ? R.int(2, 9) : c.f === 100 ? R.int(2, 9) : R.pick([25, 50, 75, 40]);
    const ans = n * c.f + r;
    return mk(R, {
      diff: d, time: 55,
      stem: `${c.def}. ${c.small === 'inches' || c.small === 'feet' || c.small === 'centimeters' ? `${nm}'s rope is ${n} ${c.bigP} ${r} ${c.small} long. How many ${c.small} long is it?` : c.small === 'milliliters' ? `${nm}'s jug has ${n} ${c.bigP} ${r} ${c.small} of water. How many ${c.small} is that?` : `${nm}'s bag of rice has a mass of ${n} ${c.bigP} ${r} ${c.small}. How many ${c.small} is that?`}`,
      correct: fmt(ans),
      wrongs: [
        { t: fmt(Number(`${n}${r}`)), n: `That just writes ${n} and ${r} side by side. Change the ${c.bigP} to ${c.small} first: ${n} × ${fmt(c.f)} = ${fmt(n * c.f)}.` },
        W(n * c.f, `That leaves out the extra ${r} ${c.small}.`),
        W(n + r, `That adds ${n} and ${r} without changing units.`),
        W(n * c.f * 10 + r, 'The conversion has one zero too many.'),
        W(n * c.f - r, `The extra ${c.small} should be added, not subtracted.`),
      ],
      rationale: `${c.def}. ${n} ${c.bigP} = ${n} × ${fmt(c.f)} = ${fmt(n * c.f)} ${c.small}. Add the extra ${r}: ${fmt(ans)} ${c.small}.`,
    });
  }
  return mk(R, {
    diff: d, time: 35,
    stem: `${cap(c.def)}. How many ${c.small} are in ${n} ${c.bigP}?`,
    correct: fmt(n * c.f),
    wrongs: [
      W(n + c.f, `That adds ${n} and ${fmt(c.f)}. Each ${c.big} is ${fmt(c.f)} ${c.small}, so multiply.`),
      W(n * c.f * 10, 'The answer has one zero too many.'),
      W(c.f, `That is only 1 ${c.big} worth of ${c.small}.`),
      W(n * c.f / 10, 'The answer has one zero too few.'),
      W(c.f * (n + 1), `That is one ${c.big} too many.`),
      W(c.f * (n - 1), `That is one ${c.big} too few.`),
    ],
    rationale: `${cap(c.def)}. For ${n} ${c.bigP}, multiply: ${n} × ${fmt(c.f)} = ${fmt(n * c.f)} ${c.small}.`,
  });
}

function measureStory(R, d) {
  const [nm, nm2] = names2(R);
  const fam = R.pick(['len', 'vol', 'mass']);
  const op = R.pick(d <= 5 ? ['add', 'sub'] : ['add', 'sub', 'mul', 'div']);
  const cfg = {
    len: { u: 'cm', things: ['ribbon', 'rope', 'piece of string', 'strip of paper'] },
    vol: { u: 'mL', things: ['jug', 'bottle', 'bucket', 'pitcher'] },
    mass: { u: 'g', things: ['box', 'bag', 'basket', 'backpack'] },
  }[fam];
  const big = fam === 'len' ? [30, 95] : [150, 950];
  const th = R.pick(cfg.things);
  const u = cfg.u;
  const rnd5 = (lo, hi) => 5 * R.int(Math.ceil(lo / 5), Math.floor(hi / 5));
  if (op === 'add') {
    const a = rnd5(...big), b = rnd5(...big);
    const t = a + b;
    const stem = fam === 'len' ? `${nm} has a ${th} that is ${a} ${u} long. ${nm2} has one that is ${b} ${u} long. They tape them end to end. How long is the new ${th}?`
      : fam === 'vol' ? `${nm} puts ${a} ${u} of water into a ${th}. Then ${nm2} adds ${b} ${u} more. How much water is in the ${th} now?`
        : `A ${th} has a mass of ${a} ${u}. ${nm} puts in a book with a mass of ${b} ${u}. What is the mass of the ${th} now?`;
    return mk(R, { diff: d, time: 40, stem, correct: `${fmt(t)} ${u}`, wrongs: [
      W(Math.abs(a - b), 'That subtracts. Putting things together means add.', (v) => `${fmt(v)} ${u}`),
      W(t - 100, 'A carry was forgotten when adding the hundreds.', (v) => `${fmt(v)} ${u}`),
      W(t + 10, 'A slip in the tens place when adding.', (v) => `${fmt(v)} ${u}`),
      W(t + 100, 'An extra hundred was carried.', (v) => `${fmt(v)} ${u}`),
    ], rationale: `Put the amounts together, same unit: ${a} + ${b} = ${t} ${u}.` });
  }
  if (op === 'sub') {
    const a = rnd5(big[0] + 25, big[1] + 40), b = rnd5(big[0] - 10 < 15 ? 15 : big[0] - 10, a - 5);
    if (b >= a || b <= 0) return null;
    const t = a - b;
    const stem = fam === 'len' ? `${nm} has a ${th} that is ${a} ${u} long. ${nm} cuts off ${b} ${u}. How long is the ${th} that is left?`
      : fam === 'vol' ? `A ${th} has ${a} ${u} of juice. ${nm} pours out ${b} ${u}. How much juice is left?`
        : `A ${th} has a mass of ${a} ${u}. ${nm} takes out things with a mass of ${b} ${u}. What is the mass of the ${th} now?`;
    return mk(R, { diff: d, time: 40, stem, correct: `${fmt(t)} ${u}`, wrongs: [
      W(a + b, 'That adds. Taking away means subtract.', (v) => `${fmt(v)} ${u}`),
      W(absDigits(a, b), 'The smaller digit was taken from the larger in a column. Regroup when the top digit is smaller.', (v) => `${fmt(v)} ${u}`),
      W(t + 10, 'A regrouping slip left 10 too many.', (v) => `${fmt(v)} ${u}`),
      W(t - 10, 'A regrouping slip took away 10 too many.', (v) => `${fmt(v)} ${u}`),
    ], rationale: `Take the part away from the whole: ${a} − ${b} = ${t} ${u}. Check by adding: ${t} + ${b} = ${a}.` });
  }
  if (op === 'mul') {
    const per = fam === 'len' ? R.int(6, 18) : R.pick([100, 150, 200, 250, 300, 50]);
    const k = R.int(3, fam === 'len' ? 9 : 6);
    const t = per * k;
    const stem = fam === 'len' ? `A short ${th} is ${per} ${u} long. ${nm} lays ${k} of them in a line, end to end. How long is the line?`
      : fam === 'vol' ? `Each cup holds ${per} ${u}. ${nm} fills ${k} cups. How many ${u} is that in all?`
        : `Each bag of rice has a mass of ${per} ${u}. ${nm} buys ${k} bags. What is the total mass?`;
    return mk(R, { diff: d, time: 45, stem, correct: `${fmt(t)} ${u}`, wrongs: [
      W(per + k, 'That adds. Equal groups means multiply.', (v) => `${fmt(v)} ${u}`),
      W(per * (k - 1), 'That is one group too few.', (v) => `${fmt(v)} ${u}`),
      W(per * (k + 1), 'That is one group too many.', (v) => `${fmt(v)} ${u}`),
      W(t * 10, 'A zero was added to the answer by mistake.', (v) => `${fmt(v)} ${u}`),
    ], rationale: `${k} equal groups of ${per} ${u}: ${k} × ${per} = ${fmt(t)} ${u}.` });
  }
  const k = R.int(3, 8), per = fam === 'len' ? R.int(4, 12) : R.pick([25, 50, 75, 100, 125, 150]);
  const t = per * k;
  const stem = fam === 'len' ? `${nm} cuts a ${th} that is ${t} ${u} long into ${k} equal pieces. How long is each piece?`
    : fam === 'vol' ? `${nm} shares ${fmt(t)} ${u} of juice equally among ${k} cups. How much juice goes in each cup?`
      : `A pile of ${k} equal bags has a total mass of ${fmt(t)} ${u}. What is the mass of 1 bag?`;
  return mk(R, { diff: d, time: 45, stem, correct: `${fmt(per)} ${u}`, wrongs: [
    W(t - k, 'That subtracts. Sharing equally means divide.', (v) => `${fmt(v)} ${u}`),
    W(per * 10, 'The answer has one zero too many.', (v) => `${fmt(v)} ${u}`),
    W(per + 5, 'The division is off by a little. Check by multiplying the answer by the number of pieces.', (v) => `${fmt(v)} ${u}`),
    W(per - 1 > 0 ? per - 1 : 0, 'The division is off by 1. Check by multiplying.', (v) => `${fmt(v)} ${u}`),
    W(k, 'That is the number of pieces, not the size of each piece.', (v) => `${fmt(v)} ${u}`),
  ], rationale: `Divide to share equally: ${fmt(t)} ÷ ${k} = ${fmt(per)} ${u}. Check: ${k} × ${per} = ${fmt(t)}.` });
}

const measurementGen = run([
  [clockWords, 1, 7], [clockWords, 3, 6], [elapsedWithin, 2, 6], [endTime, 4, 8], [elapsedAcross, 5, 10], [elapsedAcross, 8, 10],
  [timeUnits, 1, 5], [chooseUnit, 1, 6], [chooseUnit, 3, 5], [convert, 2, 10], [measureStory, 3, 9], [measureStory, 5, 9],
]);

// =====================================================================
// math.geometry
// =====================================================================
const SHAPES = [['triangle', 3], ['quadrilateral', 4], ['pentagon', 5], ['hexagon', 6], ['octagon', 8]];
function sidesVertices(R, d) {
  const pool = d <= 2 ? SHAPES.slice(0, 4) : SHAPES;
  const [name, n] = R.pick(pool);
  const what = R.pick(['sides', 'corners (vertices)']);
  const w1 = what.split(' ')[0];
  if (R.chance(0.5)) {
    return mk(R, {
      diff: d, time: 20, stem: `How many ${what} does ${an(name)} ${name} have?`, correct: fmt(n),
      wrongs: SHAPES.filter(([s]) => s !== name).map(([s, m]) => W(m, `${fmt(m)} is the number of ${w1} of ${an(s)} ${s}, not ${an(name)} ${name}.`)),
      rationale: `${an(name)[0].toUpperCase() + an(name).slice(1)} ${name} has ${n} ${w1}. The name tells you: ${name === 'quadrilateral' ? '"quad" means 4' : name === 'triangle' ? '"tri" means 3' : name === 'pentagon' ? '"penta" means 5' : name === 'hexagon' ? '"hexa" means 6' : '"octa" means 8'}. A polygon has as many corners as sides.`,
    });
  }
  return mk(R, {
    diff: d, time: 20, stem: `Which shape has ${n} ${what}?`, correct: name,
    wrongs: pool.filter(([s]) => s !== name).map(([s, m]) => W(s, `${an(s)[0].toUpperCase() + an(s).slice(1)} ${s} has ${m} ${w1}, not ${n}.`)),
    rationale: `Count the ${w1}: ${n} ${w1} means ${an(name)} ${name}.`,
  });
}

const QUADS = [
  { q: 'Which shape ALWAYS has 4 equal sides and 4 square corners?', a: 'square', wr: [['rectangle', 'A rectangle always has square corners, but its sides are not always all equal.'], ['rhombus', 'A rhombus has 4 equal sides, but its corners are not always square.'], ['trapezoid', 'A trapezoid does not always have equal sides or square corners.']] },
  { q: 'Which shape ALWAYS has 4 square corners, but does not always have 4 equal sides?', a: 'rectangle', wr: [['rhombus', 'A rhombus does not always have square corners.'], ['trapezoid', 'A trapezoid does not always have square corners.'], ['pentagon', 'A pentagon has 5 sides, not 4.']] },
  { q: 'Which shape ALWAYS has 4 equal sides, but does not always have square corners?', a: 'rhombus', wr: [['rectangle', 'A rectangle always has square corners, so it does not fit "not always square".'], ['trapezoid', 'The sides of a trapezoid are not always equal.'], ['triangle', 'A triangle has 3 sides, not 4.']] },
  { q: 'Which shape has exactly 1 pair of sides that are parallel (they never touch, like train tracks)?', a: 'trapezoid', wr: [['rectangle', 'A rectangle has 2 pairs of parallel sides.'], ['square', 'A square has 2 pairs of parallel sides.'], ['rhombus', 'A rhombus has 2 pairs of parallel sides.']] },
];
function quadAttr(R, d) {
  const e = R.pick(QUADS);
  return mk(R, {
    diff: d, time: 35, stem: e.q, correct: e.a,
    wrongs: e.wr.map(([t, n]) => ({ t, n })),
    rationale: `Check each shape against the clue. Only a ${e.a} fits every part of the clue.`,
  });
}
function notQuad(R, d) {
  const quads = ['square', 'rectangle', 'rhombus', 'trapezoid'];
  const [odd, k] = R.pick([['triangle', 3], ['pentagon', 5], ['hexagon', 6], ['octagon', 8]]);
  const three = R.shuffle(quads).slice(0, 3);
  return mk(R, {
    diff: d, time: 25, stem: 'A quadrilateral is a shape with 4 sides. Which shape is NOT a quadrilateral?', correct: odd,
    wrongs: three.map((q) => ({ t: q, n: `A ${q} has 4 sides, so it is a quadrilateral.` })),
    rationale: `A ${odd} has ${k} sides, not 4. The other shapes all have 4 sides.`,
  });
}
function squareRect(R, d) {
  const sq = R.chance(0.5);
  const [nm] = names2(R);
  if (sq) {
    return mk(R, {
      diff: d, time: 45, stem: `${nm} says, "Every square is also a rectangle." Is ${nm} right?`,
      correct: 'Yes, because a square has 4 square corners and its opposite sides are equal',
      wrongs: [
        { t: 'No, because a square has 4 equal sides', n: 'A rectangle only needs 4 square corners and equal opposite sides. A shape with 4 equal sides can still have these.' },
        { t: 'No, because a rectangle has 2 long and 2 short sides', n: 'A rectangle can have all 4 sides equal. Its only rule is 4 square corners.' },
        { t: 'Yes, because rectangles always have 4 equal sides', n: 'Rectangles do not always have 4 equal sides. This reason is wrong.' },
      ],
      rationale: 'A rectangle is a 4-sided shape with 4 square corners. Every square has 4 square corners, so every square is a rectangle.',
    });
  }
  return mk(R, {
    diff: d, time: 45, stem: `${nm} says, "Every rectangle is also a square." Is ${nm} right?`,
    correct: 'No, because some rectangles have sides of different lengths',
    wrongs: [
      { t: 'Yes, because rectangles have 4 square corners', n: 'A square needs 4 equal sides too, and rectangles do not always have those.' },
      { t: 'Yes, because rectangles have 4 sides', n: 'Many 4-sided shapes are not squares.' },
      { t: 'No, because squares have no square corners', n: 'Squares do have 4 square corners.' },
    ],
    rationale: 'A square needs 4 equal sides. A rectangle that is 5 long and 3 wide has 4 square corners but unequal sides, so it is not a square.',
  });
}

const LU = ['cm', 'm', 'in', 'ft', 'yd'];
function perimeter(R, d) {
  const u = R.pick(LU);
  const hi = d <= 3 ? 6 : d <= 6 ? 12 : 25;
  const kind = R.pick(d <= 3 ? ['rect', 'square', 'tri'] : ['rect', 'tri', 'poly', 'reg', 'square']);
  if (kind === 'rect') {
    const l = R.int(3, hi), w = R.int(2, l - 1 > 2 ? l - 1 : 3);
    if (l === w) return null;
    const p = 2 * (l + w);
    return mk(R, {
      diff: d, time: 40, stem: `A rectangle is ${l} ${u} long and ${w} ${u} wide. What is its perimeter?`, correct: `${p} ${u}`,
      wrongs: [
        W(l * w, 'That is the area (length × width). Perimeter is the distance around.', (v) => `${v} ${u}`),
        W(l + w, 'That only adds 2 sides. A rectangle has 4 sides.', (v) => `${v} ${u}`),
        W(2 * l + w, 'That adds 3 sides. The other width was left out.', (v) => `${v} ${u}`),
        W(l + 2 * w, 'That adds 3 sides. The other length was left out.', (v) => `${v} ${u}`),
      ],
      rationale: `Add all 4 sides: ${l} + ${w} + ${l} + ${w} = ${p} ${u}. (Opposite sides of a rectangle are equal.)`,
    });
  }
  if (kind === 'square') {
    const s = R.int(3, hi);
    return mk(R, {
      diff: d, time: 30, stem: `Each side of a square is ${s} ${u}. What is the perimeter of the square?`, correct: `${4 * s} ${u}`,
      wrongs: [
        W(s * s, 'That is the area (side × side). Perimeter adds the 4 sides.', (v) => `${v} ${u}`),
        W(2 * s, 'That adds only 2 sides. A square has 4.', (v) => `${v} ${u}`),
        W(3 * s, 'That adds only 3 sides. A square has 4.', (v) => `${v} ${u}`),
        W(s + 4, 'That adds the side and the number of sides. Multiply instead.', (v) => `${v} ${u}`),
      ],
      rationale: `A square has 4 equal sides: 4 × ${s} = ${4 * s} ${u}.`,
    });
  }
  if (kind === 'tri') {
    const [a, b, c] = [R.int(3, hi), R.int(3, hi), R.int(3, hi)];
    if (a + b <= c || a + c <= b || b + c <= a) return null;
    const p = a + b + c;
    return mk(R, {
      diff: d, time: 35, stem: `A triangle has sides of ${a} ${u}, ${b} ${u} and ${c} ${u}. What is its perimeter?`, correct: `${p} ${u}`,
      wrongs: [
        W(p - Math.min(a, b, c), 'One side was left out.', (v) => `${v} ${u}`),
        W(p + Math.max(a, b, c), 'The longest side was counted twice.', (v) => `${v} ${u}`),
        W(a * b * c > 150 ? p + 10 : a * b * c, 'That multiplies. Perimeter adds the sides.', (v) => `${v} ${u}`),
        W(p + 10, 'An addition slip in the tens place.', (v) => `${v} ${u}`),
      ],
      rationale: `Perimeter is the distance around. Add all 3 sides: ${a} + ${b} + ${c} = ${p} ${u}.`,
    });
  }
  if (kind === 'poly') {
    const n = R.int(4, 6);
    const sides = Array.from({ length: n }, () => R.int(2, hi));
    const p = sum(sides);
    return mk(R, {
      diff: d, time: 45, stem: `A shape has ${n} sides. The sides are ${sides.join(' ' + u + ', ')} ${u} long. What is its perimeter?`, correct: `${p} ${u}`,
      wrongs: [
        W(p - sides[n - 1], 'The last side was left out.', (v) => `${v} ${u}`),
        W(p + Math.max(...sides), 'The longest side was added twice.', (v) => `${v} ${u}`),
        W(Math.max(...sides) * n, 'That treats every side as the longest side. The sides are not all equal.', (v) => `${v} ${u}`),
        W(p - 10 > 0 ? p - 10 : p + 5, 'An addition slip. Add the sides again.', (v) => `${v} ${u}`),
      ],
      rationale: `Add every side: ${sides.join(' + ')} = ${p} ${u}.`,
    });
  }
  const n = R.pick([5, 6, 8]);
  const s = R.int(3, d <= 6 ? 9 : 12);
  const nmx = { 5: 'pentagon', 6: 'hexagon', 8: 'octagon' }[n];
  return mk(R, {
    diff: d, time: 40, stem: `A regular ${nmx} has ${n} equal sides. Each side is ${s} ${u}. What is the perimeter?`, correct: `${n * s} ${u}`,
    wrongs: [
      W(n + s, 'That adds the number of sides and the side length. Multiply instead.', (v) => `${v} ${u}`),
      W(s * s, 'That multiplies the side by itself, not by the number of sides.', (v) => `${v} ${u}`),
      W((n - 1) * s, 'One side was left out.', (v) => `${v} ${u}`),
      W((n + 1) * s, 'One side too many was counted.', (v) => `${v} ${u}`),
    ],
    rationale: `All ${n} sides are ${s} ${u}, so the perimeter is ${n} × ${s} = ${n * s} ${u}.`,
  });
}

function areaCount(R, d) {
  if (R.chance(0.35) && d >= 3) {
    const rows = R.int(3, 5);
    const start = R.int(rows, rows + 2);
    const lens = Array.from({ length: rows }, (_, i) => start - i);
    const total = sum(lens);
    return mk(R, {
      diff: d, time: 40, stem: `Each ■ is 1 square unit. What is the area of this shape?\n${lens.map((n) => Array(n).fill('■').join(' ')).join('\n')}`, correct: `${total} square units`,
      wrongs: [
        W(rows * start, 'That treats every row as the longest row. The rows get shorter.', (v) => `${v} square units`),
        W(start + rows, 'That adds the longest row and the number of rows. Count every square.', (v) => `${v} square units`),
        W(total + 1, 'One square was counted twice.', (v) => `${v} square units`),
        W(total - 1, 'One square was missed.', (v) => `${v} square units`),
      ],
      rationale: `Count the squares in each row and add: ${lens.join(' + ')} = ${total} square units.`,
    });
  }
  const rows = R.int(2, d <= 3 ? 4 : 6), cols = R.int(3, d <= 3 ? 6 : 8);
  if (rows === cols) return null;
  const total = rows * cols;
  const grid = d <= 4 ? `\n${Array.from({ length: rows }, () => Array(cols).fill('■').join(' ')).join('\n')}` : '';
  return mk(R, {
    diff: d, time: 35,
    stem: d <= 4 ? `Each ■ is 1 square unit. What is the area of this rectangle?${grid}` : `A rectangle is covered with 1-unit squares in ${rows} rows. Each row has ${cols} squares. What is its area?`,
    correct: `${total} square units`,
    wrongs: [
      W(rows + cols, 'That adds the rows and columns. Area is rows × columns.', (v) => `${v} square units`),
      W(2 * (rows + cols), 'That is the perimeter (distance around). Area counts the squares inside.', (v) => `${v} square units`),
      W(cols, 'That counts only 1 row of squares.', (v) => `${v} square units`),
      W(total + cols, 'One row too many was counted.', (v) => `${v} square units`),
    ],
    rationale: `There are ${rows} rows of ${cols} squares. ${rows} × ${cols} = ${total} square units.`,
  });
}

const SQU = [['square centimeters', 'cm'], ['square meters', 'm'], ['square feet', 'ft'], ['square inches', 'in'], ['square yards', 'yd']];
function areaLW(R, d) {
  const [su, u] = R.pick(SQU);
  const hi = d <= 6 ? 9 : 12;
  const kind = R.pick(['rect', 'rect', 'square']);
  if (kind === 'square') {
    const s = R.int(3, hi);
    return mk(R, {
      diff: d, time: 30, stem: `A square has sides of ${s} ${u}. What is its area?`, correct: `${s * s} ${su}`,
      wrongs: [
        W(4 * s, 'That is the perimeter. Area is side × side.', (v) => `${v} ${su}`),
        W(2 * s, 'That doubles the side. Multiply the side by itself.', (v) => `${v} ${su}`),
        W(s * s + s, 'One extra row of squares was added.', (v) => `${v} ${su}`),
        W(s * (s - 1), 'One row of squares was left out.', (v) => `${v} ${su}`),
      ],
      rationale: `Area of a square is side × side: ${s} × ${s} = ${s * s} ${su}.`,
    });
  }
  const l = R.int(4, hi), w = R.int(2, l - 1);
  return mk(R, {
    diff: d, time: 35, stem: `A rectangle is ${l} ${u} long and ${w} ${u} wide. What is its area?`, correct: `${l * w} ${su}`,
    wrongs: [
      W(2 * (l + w), 'That is the perimeter. Area is length × width.', (v) => `${v} ${su}`),
      W(l + w, 'That adds the length and width. Multiply them.', (v) => `${v} ${su}`),
      W(l * w + l, 'An extra row of squares was added.', (v) => `${v} ${su}`),
      W(l * w - w, 'A row of squares was left out.', (v) => `${v} ${su}`),
    ],
    rationale: `Area = length × width = ${l} × ${w} = ${l * w} ${su}. The area counts the unit squares that cover the inside.`,
  });
}

function missingSide(R, d) {
  const u = R.pick(['cm', 'm', 'in', 'ft']);
  const kind = R.pick(d <= 6 ? ['square', 'tri'] : d <= 8 ? ['rect', 'rect', 'tri', 'area'] : ['rect', 'area']);
  if (kind === 'square') {
    const s = R.int(3, 12);
    return mk(R, {
      diff: d, time: 35, stem: `A square has a perimeter of ${4 * s} ${u}. How long is each side?`, correct: `${s} ${u}`,
      wrongs: [
        W(4 * s / 2, 'That divides by 2. A square has 4 equal sides, so divide by 4.', (v) => `${v} ${u}`),
        W(4 * s - 4, 'That subtracts 4. Divide the perimeter by the number of sides.', (v) => `${v} ${u}`),
        W(s * s, 'That is the area of the square.', (v) => `${v} ${u}`),
        W(s + 1, 'A division slip. Check: 4 equal sides must add back to the perimeter.', (v) => `${v} ${u}`),
      ],
      rationale: `The 4 equal sides add to ${4 * s} ${u}, so each side is ${4 * s} ÷ 4 = ${s} ${u}. Check: ${s} + ${s} + ${s} + ${s} = ${4 * s}.`,
    });
  }
  if (kind === 'tri') {
    const a = R.int(3, 14), b = R.int(3, 14), c = R.int(3, 14);
    if (a + b <= c || a + c <= b || b + c <= a) return null;
    const p = a + b + c;
    return mk(R, {
      diff: d, time: 45, stem: `A triangle has a perimeter of ${p} ${u}. Two of its sides are ${a} ${u} and ${b} ${u}. How long is the third side?`, correct: `${c} ${u}`,
      wrongs: [
        W(p - a, 'That only subtracts one of the known sides. Subtract both.', (v) => `${v} ${u}`),
        W(a + b, 'That is the sum of the two known sides, not the missing one.', (v) => `${v} ${u}`),
        W(p + a + b, 'That adds. The missing side is found by subtracting from the perimeter.', (v) => `${v} ${u}`),
        W(c + 1, 'A subtraction slip. Add all 3 sides to check they make the perimeter.', (v) => `${v} ${u}`),
      ],
      rationale: `The 3 sides add to the perimeter. ${p} − ${a} − ${b} = ${c} ${u}. Check: ${a} + ${b} + ${c} = ${p}.`,
    });
  }
  if (kind === 'area') {
    const l = R.int(4, d >= 9 ? 15 : 9), w = R.int(2, 9);
    return mk(R, {
      diff: d, time: 40, stem: `A rectangle has an area of ${l * w} square ${u === 'in' ? 'inches' : u === 'ft' ? 'feet' : u === 'm' ? 'meters' : 'centimeters'}. It is ${l} ${u} long. How wide is it?`, correct: `${w} ${u}`,
      wrongs: [
        W(l * w - l, 'That subtracts. Area is length × width, so divide to find a side.', (v) => `${v} ${u}`),
        W(l * w / 2, 'That divides the area by 2. Divide by the known side, the length.', (v) => `${v} ${u}`),
        W(l * w * l, 'That multiplies again. Use division to undo multiplication.', (v) => `${v} ${u}`),
        W(w + 1, 'A division slip. Check by multiplying the width by the length.', (v) => `${v} ${u}`),
      ],
      rationale: `Area = length × width, so width = area ÷ length = ${l * w} ÷ ${l} = ${w} ${u}.`,
    });
  }
  const l = R.int(4, d >= 9 ? 40 : 15), w = R.int(2, d >= 9 ? l - 1 : l - 1);
  const p = 2 * (l + w);
  return mk(R, {
    diff: d, time: 55, stem: `A rectangle has a perimeter of ${p} ${u}. Its length is ${l} ${u}. How wide is it?`, correct: `${w} ${u}`,
    wrongs: [
      W(p - l, 'That subtracts only one length. The rectangle has 2 lengths and 2 widths.', (v) => `${v} ${u}`),
      W(p / 2, 'That is length + width together. Take away the length too.', (v) => `${v} ${u}`),
      W(p - 2 * l, 'That is both widths together. Divide by 2 to get one width.', (v) => `${v} ${u}`),
      W(l - w > 0 ? l - w : w + 2, 'A slip. Check: 2 lengths + 2 widths must equal the perimeter.', (v) => `${v} ${u}`),
    ],
    rationale: `Two lengths are ${2 * l}. ${p} − ${2 * l} = ${p - 2 * l} for the 2 widths, so each width is ${(p - 2 * l)} ÷ 2 = ${w} ${u}.`,
  });
}

const PARTS = [[2, 'half', 'halves'], [3, 'third', 'thirds'], [4, 'fourth', 'fourths'], [6, 'sixth', 'sixths'], [8, 'eighth', 'eighths']];
function equalParts(R, d) {
  const shape = R.pick(['pizza', 'sandwich', 'rectangle', 'cake', 'garden bed', 'ribbon']);
  const [n, nm1, nmP] = R.pick(d <= 2 ? PARTS.slice(0, 3) : PARTS);
  const kind = d >= 4 ? R.pick(['name', 'frac', 'shade']) : R.pick(['name', 'frac']);
  if (kind === 'name') {
    return mk(R, {
      diff: d, time: 25, stem: `A ${shape} is cut into ${n} equal parts. What is each part called?`, correct: `one ${nm1}`,
      wrongs: PARTS.filter((p) => p[0] !== n).map((p) => ({ t: `one ${p[1]}`, n: `One ${p[1]} means the whole is cut into ${p[0]} equal parts, not ${n}.` })),
      rationale: `Equal parts are named by how many make the whole. ${n} equal parts are called ${nmP}, so each one is one ${nm1}.`,
    });
  }
  if (kind === 'frac') {
    return mk(R, {
      diff: d, time: 25, stem: `A ${shape} is cut into ${n} equal parts. What fraction of the ${shape} is 1 part?`, correct: `1/${n}`,
      wrongs: [
        { t: `${n}/1`, n: 'The top and bottom numbers were swapped.' },
        { t: `1/${n + 1}`, n: `There are ${n} equal parts in the whole, not ${n + 1}.` },
        { t: `1/${n - 1 || 2}`, n: `There are ${n} equal parts in the whole, not ${n - 1 || 2}. Count the parts, not the cuts.` },
        { t: `1/${n * 2}`, n: `That is for ${n * 2} equal parts.` },
      ],
      rationale: `The bottom number is how many equal parts make the whole: ${n}. One part is 1/${n}.`,
    });
  }
  const k = R.int(2, n - 1);
  return mk(R, {
    diff: d, time: 35, stem: `A rectangle is cut into ${n} equal parts. ${k} parts are shaded. What fraction of the rectangle is shaded?`, correct: `${k}/${n}`,
    wrongs: [
      { t: `${n}/${k}`, n: 'The top and bottom numbers were swapped.' },
      { t: `${n - k}/${n}`, n: `That is the part that is NOT shaded (${n - k} of ${n}).` },
      { t: `${k}/${n + k}`, n: 'The bottom number should be the total number of equal parts, not the parts plus the shaded ones.' },
      { t: `1/${k}`, n: `That ignores the ${n} equal parts of the whole.` },
    ],
    rationale: `The top number counts the shaded parts (${k}). The bottom number counts all equal parts (${n}). So ${k}/${n} is shaded.`,
  });
}

function compositeArea(R, d) {
  const a = R.int(5, 9), b = R.int(3, 6), c = R.int(2, 4), e = R.int(2, 3);
  const A1 = a * b, A2 = c * e;
  const t = A1 + A2;
  const [nm] = names2(R);
  return mk(R, {
    diff: d, time: 70,
    stem: `${nm} draws an L-shaped floor plan. It is made of two rectangles that do not overlap. One rectangle is ${a} m by ${b} m. The other is ${c} m by ${e} m. What is the area of the whole L shape?`,
    correct: `${t} square meters`,
    wrongs: [
      W(A1, 'That is only the first rectangle. Add the second rectangle too.', (v) => `${v} square meters`),
      W(a + b + c + e, 'That adds the side lengths. Area needs length × width for each rectangle.', (v) => `${v} square meters`),
      W(A1 - A2, 'That subtracts. The two rectangles are joined, so add their areas.', (v) => `${v} square meters`),
      W((a + c) * (b + e), 'That treats the L as one big rectangle. The corner that is empty is counted too.', (v) => `${v} square meters`),
    ],
    rationale: `Find each rectangle's area and add: ${a} × ${b} = ${A1} and ${c} × ${e} = ${A2}. ${A1} + ${A2} = ${t} square meters.`,
  });
}

function samePerimeter(R, d) {
  const p2 = R.int(10, 16);
  const a = R.int(1, p2 - 1), c = R.int(1, p2 - 1);
  const b = p2 - a, e = p2 - c;
  if (a * b === c * e) return null;
  const a1 = a * b, a2 = c * e;
  const per = 2 * p2;
  const big = a1 > a2 ? 'Rectangle 1' : 'Rectangle 2';
  return mk(R, {
    diff: d, time: 75,
    stem: `Rectangle 1 is ${a} cm by ${b} cm. Rectangle 2 is ${c} cm by ${e} cm. Both have a perimeter of ${per} cm. Which rectangle has the greater area?`,
    correct: big,
    wrongs: [
      { t: big === 'Rectangle 1' ? 'Rectangle 2' : 'Rectangle 1', n: `Its area is ${big === 'Rectangle 1' ? a2 : a1} square cm, which is less than ${Math.max(a1, a2)}.` },
      { t: 'They have the same area', n: `The perimeters match, but the areas are ${a1} and ${a2} square cm. Same perimeter does not mean same area.` },
      { t: 'You cannot tell without drawing them', n: 'You can multiply length × width for each rectangle and compare.' },
    ],
    rationale: `Area = length × width. Rectangle 1: ${a} × ${b} = ${a1}. Rectangle 2: ${c} × ${e} = ${a2}. ${big} has more area, even though the perimeters are the same.`,
  });
}

const geometryGen = run([
  [sidesVertices, 1, 4], [sidesVertices, 1, 2], [notQuad, 2, 6], [quadAttr, 4, 8], [squareRect, 8, 10], [quadAttr, 7, 9],
  [perimeter, 1, 8], [perimeter, 3, 7], [perimeter, 9, 10], [areaCount, 1, 6], [areaLW, 4, 8], [missingSide, 4, 9], [missingSide, 6, 8],
  [equalParts, 1, 6], [compositeArea, 9, 10], [samePerimeter, 9, 10], [missingSide, 9, 10], [compositeArea, 9, 10], [samePerimeter, 9, 10],
]);

// =====================================================================
// math.patterns
// =====================================================================
function seqOf(a, f, n) { const out = [a]; while (out.length < n) out.push(f(out[out.length - 1])); return out; }

function skipNext(R, d) {
  const steps = d <= 2 ? [2, 5, 10] : d <= 4 ? [2, 3, 4, 5, 10] : d <= 6 ? [3, 4, 6, 5, 10] : [6, 7, 8, 9, 4];
  const s = R.pick(steps);
  const down = d >= 3 && d <= 7 && R.chance(0.3);
  if (down) {
    const first = s * R.int(5, 12);
    const seq = seqOf(first, (x) => x - s, 5);
    const next = seq[4] - s;
    if (next <= 0) return null;
    return mk(R, {
      diff: d, time: 30, stem: `Count back by ${s}s: ${seq.slice(0, 4).join(', ')}, ___ . What number comes next?`, correct: fmt(next),
      wrongs: [
        W(seq[3] + s, 'That counts up instead of back.'),
        W(next + 1, 'That is 1 too many. Subtract exactly the step each time.'),
        W(seq[3] - 1, 'That counts back by 1, not by the step.'),
        W(next - s, 'That skips a number. Subtract the step only once.'),
      ],
      rationale: `The numbers go down by ${s} each time. ${seq[3]} − ${s} = ${next}.`,
    });
  }
  const start = d <= 1 ? s * R.int(0, 4) || s : d <= 4 ? R.int(1, 25) : d <= 6 ? R.int(1, 3) * s + R.int(0, 3) : R.int(2, 30);
  const seq = seqOf(start, (x) => x + s, 5);
  const next = seq[4];
  return mk(R, {
    diff: d, time: 30, stem: `Look at the pattern: ${seq.slice(0, 4).join(', ')}, ___ . What number comes next?`, correct: fmt(next),
    wrongs: [
      W(seq[3] + 1, 'That counts by 1s. This pattern jumps by the same step each time.'),
      W(next + 1, 'That is 1 more than the step gives.'),
      W(next - 1, 'That is 1 less than the step gives.'),
      W(next + s, 'That skips a number. Add the step only once.'),
      W(seq[3] + s - 2, 'The step was counted wrongly. Find how much the numbers go up each time.'),
    ],
    rationale: `Each number is ${s} more than the one before (${seq[1]} − ${seq[0]} = ${s}). ${seq[3]} + ${s} = ${next}.`,
  });
}

function missingTerm(R, d) {
  const s = d <= 4 ? R.pick([2, 3, 4, 5, 10]) : R.pick([3, 4, 6, 7, 8, 9]);
  const start = d <= 2 ? s * R.int(0, 5) || s : R.int(1, 25);
  const len = d <= 5 ? 5 : 6;
  const seq = seqOf(start, (x) => x + s, len);
  const miss = R.int(1, len - 2);
  const ans = seq[miss];
  const shown = seq.map((x, i) => (i === miss ? '___' : String(x))).join(', ');
  return mk(R, {
    diff: d, time: 40, stem: `Find the missing number in the pattern: ${shown}`, correct: fmt(ans),
    wrongs: [
      W(ans + 1, 'That is 1 too many. Use the step between the other numbers.'),
      W(ans - 1, 'That is 1 too few. Use the step between the other numbers.'),
      W(seq[miss - 1] + 2 * s, 'The step was added twice, so a number was skipped.'),
      W(seq[miss - 1] + 1, 'That counts by 1 from the number before. Find the step first.'),
      W(ans + s, 'That is the number after the missing one.'),
    ],
    rationale: `The step is ${s}. ${seq[miss - 1]} + ${s} = ${ans}, and ${ans} + ${s} = ${seq[miss + 1]}, so ${ans} fits.`,
  });
}

function whatIsRule(R, d) {
  const kinds = d <= 3 ? ['add', 'sub'] : d <= 7 ? ['add', 'sub', 'mul'] : d <= 8 ? ['mul', 'two'] : ['two', 'two', 'mul'];
  const kind = R.pick(kinds);
  let seq, rule, wrongRules;
  const rules = [];
  if (kind === 'add' || kind === 'sub') {
    const k = R.int(2, d <= 4 ? 9 : 15);
    const start = kind === 'add' ? R.int(1, 9) : d <= 4 ? k * R.int(2, 4) + R.int(0, 5) : k * 5 + R.int(0, 9);
    if (start === k) return null;
    const f = kind === 'add' ? (x) => x + k : (x) => x - k;
    seq = seqOf(start, f, 5);
    rule = { t: `${kind === 'add' ? 'Add' : 'Subtract'} ${k}`, f };
    rules.push({ t: `${kind === 'add' ? 'Subtract' : 'Add'} ${k}`, f: kind === 'add' ? (x) => x - k : (x) => x + k });
    rules.push({ t: `${kind === 'add' ? 'Add' : 'Subtract'} ${k * 2}`, f: kind === 'add' ? (x) => x + 2 * k : (x) => x - 2 * k });
    rules.push({ t: `${kind === 'add' ? 'Add' : 'Subtract'} ${start}`, f: kind === 'add' ? (x) => x + start : (x) => x - start });
    if (seq[1] % seq[0] === 0) rules.push({ t: `Multiply by ${seq[1] / seq[0]}`, f: (x) => x * (seq[1] / seq[0]) });
    rules.push({ t: `${kind === 'add' ? 'Add' : 'Subtract'} ${k + 1}`, f: kind === 'add' ? (x) => x + k + 1 : (x) => x - k - 1 });
  } else if (kind === 'mul') {
    const m = R.pick([2, 3, 4, 5]);
    const a = R.int(1, m === 2 ? 5 : 3);
    seq = seqOf(a, (x) => x * m, 4);
    rule = { t: `Multiply by ${m}`, f: (x) => x * m };
    rules.push({ t: `Add ${seq[1] - seq[0]}`, f: (x) => x + seq[1] - seq[0] });
    rules.push({ t: `Add ${m}`, f: (x) => x + m });
    rules.push({ t: `Multiply by ${m + 1}`, f: (x) => x * (m + 1) });
    rules.push({ t: `Add ${a}`, f: (x) => x + a });
  } else {
    const m = R.pick(d >= 9 ? [2, 3, 4] : [2, 3]), c = R.int(1, d >= 9 ? 4 : 2);
    const a = m === 2 ? R.int(1, 3) : 1;
    const f = (x) => x * m + c;
    seq = seqOf(a, f, 4);
    rule = { t: `Multiply by ${m}, then add ${c}`, f };
    rules.push({ t: `Add ${seq[1] - seq[0]} each time`, f: (x) => x + seq[1] - seq[0] });
    rules.push({ t: `Multiply by ${m} each time`, f: (x) => x * m });
    rules.push({ t: `Multiply by ${m}, then subtract ${c}`, f: (x) => x * m - c });
    rules.push({ t: `Multiply by ${seq[1] % seq[0] === 0 ? seq[1] / seq[0] : m + 1} each time`, f: (x) => x * (seq[1] % seq[0] === 0 ? seq[1] / seq[0] : m + 1) });
  }
  const ok = (r) => seq.slice(0, -1).every((x, i) => r.f(x) === seq[i + 1]);
  if (!seq.every((x) => x > 0 && x < 400)) return null;
  const wrongs = rules.filter((r) => !ok(r)).map((r) => {
    const i = seq.slice(0, -1).findIndex((x, j) => r.f(x) !== seq[j + 1]);
    return { t: r.t, n: `Try it: starting at ${seq[i]}, "${r.t.toLowerCase()}" gives ${r.f(seq[i])}, but the pattern has ${seq[i + 1]}.` };
  });
  return mk(R, {
    diff: d, time: 40, stem: `What is the rule for this pattern?\n${seq.join(', ')}`, correct: rule.t, wrongs,
    rationale: `Look at how each number changes to the next. ${seq[0]} → ${seq[1]} → ${seq[2]}: the rule "${rule.t.toLowerCase()}" works for every pair.`,
  });
}

function evenOdd(R, d) {
  const kind = R.pick(d <= 4 ? ['sumOdd', 'ends'] : d <= 7 ? ['sumOdd', 'always', 'ends'] : ['always', 'sumOdd']);
  if (kind === 'sumOdd') {
    const odd = R.chance(0.5);
    const mkPair = (par) => {
      const a = R.int(2, d <= 4 ? 20 : 60), b = R.int(2, d <= 4 ? 20 : 60);
      const fix = (x, p) => (x % 2 === p ? x : x + 1);
      return par === 'odd' ? [fix(a, 1), fix(b, 0)] : R.chance(0.5) ? [fix(a, 0), fix(b, 0)] : [fix(a, 1), fix(b, 1)];
    };
    const target = mkPair(odd ? 'odd' : 'even');
    const others = [];
    for (let i = 0; i < 3; i++) others.push(mkPair(odd ? 'even' : 'odd'));
    const show = (p) => `${p[0]} + ${p[1]}`;
    const key = (p) => show(p);
    const uniq = new Set([key(target), ...others.map(key)]);
    if (uniq.size < 4) return null;
    return mk(R, {
      diff: d, time: 35, stem: `Which sum is ${odd ? 'odd' : 'even'}?`, correct: show(target),
      wrongs: others.map((p) => ({ t: show(p), n: `${show(p)} = ${p[0] + p[1]}, which is ${odd ? 'even' : 'odd'}.` })),
      rationale: `Add each pair and look at the last digit. ${show(target)} = ${target[0] + target[1]}, which is ${odd ? 'odd' : 'even'}. (Odd + even = odd; odd + odd and even + even = even.)`,
    });
  }
  if (kind === 'ends') {
    const e = R.pick([
      { s: 5, q: 'Count by 5s: 5, 10, 15, 20, 25, ... Which digits do these numbers end in?', a: 'only 0 and 5', w: [['only 5', 'The even counts, like 10 and 20, end in 0.'], ['only 0', 'The odd counts, like 5 and 15, end in 5.'], ['0, 2, 4, 6 and 8', 'Those are the ending digits when counting by 2s, not by 5s.']] },
      { s: 10, q: 'Count by 10s: 10, 20, 30, 40, ... Which digit do these numbers all end in?', a: 'only 0', w: [['only 5', 'Counting by 5s can end in 5, but counting by 10s always ends in 0.'], ['0 and 5', 'Counting by 5s ends in 0 and 5, but counting by 10s always ends in 0.'], ['1, 2, 3, 4 and 5', 'The numbers 10, 20, 30 do not end in those digits.']] },
      { s: 2, q: 'Count by 2s: 2, 4, 6, 8, 10, 12, ... Which digits do these numbers end in?', a: '0, 2, 4, 6 and 8', w: [['1, 3, 5, 7 and 9', 'Those are the odd digits. Counting by 2s from 2 stays on even numbers.'], ['only 0 and 5', 'Those are the ending digits when counting by 5s.'], ['only 2 and 4', 'The pattern keeps going past 4: 6, 8, 10 end in 6, 8 and 0.']] },
    ]);
    return mk(R, {
      diff: d, time: 30, stem: e.q, correct: e.a, wrongs: e.w.map(([t, n]) => ({ t, n })),
      rationale: `Write out several numbers in the pattern and look at their ones digits. For counting by ${e.s}s, the ones digits are ${e.a}.`,
    });
  }
  const T = R.pick([
    { q: 'Mia adds two odd numbers, like 7 + 9 and 13 + 5. What is true about the sum of two odd numbers?', a: 'The sum is always even', w: [['The sum is always odd', '7 + 9 = 16 and 13 + 5 = 18 are even, not odd.'], ['The sum is sometimes odd and sometimes even', 'Two odd numbers always make an even sum. Each odd number is one more than an even number, and the two extra ones make a pair.'], ['The sum is always a multiple of 5', '7 + 9 = 16 is not a multiple of 5.']] },
    { q: 'Mia adds an even number and an odd number, like 8 + 5 and 12 + 7. What is true about the sum?', a: 'The sum is always odd', w: [['The sum is always even', '8 + 5 = 13 and 12 + 7 = 19 are odd, not even.'], ['The sum is sometimes odd and sometimes even', 'An even number plus an odd number is always odd.'], ['The sum is always less than 20', 'Bigger numbers, like 40 + 31, make bigger sums.']] },
    { q: 'Mia multiplies an odd number by an odd number, like 3 × 5 and 7 × 9. What is true about the product?', a: 'The product is always odd', w: [['The product is always even', '3 × 5 = 15 and 7 × 9 = 63 are odd.'], ['The product is sometimes odd and sometimes even', 'An odd number times an odd number is always odd.'], ['The product always ends in 5', '7 × 9 = 63 does not end in 5.']] },
    { q: 'Mia multiplies a number by an even number, like 6 × 4 and 7 × 8. What is true about the product?', a: 'The product is always even', w: [['The product is always odd', '6 × 4 = 24 and 7 × 8 = 56 are even.'], ['The product is odd if the other number is odd', '7 × 8 = 56 is even even though 7 is odd.'], ['The product always ends in 0', '6 × 4 = 24 does not end in 0.']] },
  ]);
  return mk(R, {
    diff: d, time: 45, stem: T.q, correct: T.a, wrongs: T.w.map(([t, n]) => ({ t, n })),
    rationale: `Try several examples and look at the pattern: ${T.a.toLowerCase()}.`,
  });
}

function predictTerm(R, d) {
  const s = d <= 5 ? R.pick([3, 4, 5, 6]) : R.pick([4, 6, 7, 8, 9]);
  const shown = [s, 2 * s, 3 * s, 4 * s];
  const ans = s * R.int(8, d <= 6 ? 12 : 15);
  const cand = [ans + 1, ans - 1, s > 2 ? ans + 2 : ans + 3, s > 3 ? ans - 2 : ans + 5];
  return mk(R, {
    diff: d, time: 40, stem: `Count by ${s}s: ${shown.join(', ')}, ... Which number will also be in this pattern?`, correct: fmt(ans),
    wrongs: cand.map((x) => {
      const lo = Math.floor(x / s) * s;
      return W(x, `Counting by ${s}s you land on ${lo} and ${lo + s}, so ${x} is skipped.`);
    }),
    rationale: `The pattern lists the multiples of ${s}. ${fmt(ans)} = ${s} × ${ans / s}, so it is in the pattern.`,
  });
}

function tablePattern(R, d) {
  const kind = R.pick(d <= 5 ? ['sameSum', 'double'] : ['double', 'sameSum', 'nines']);
  if (kind === 'sameSum') {
    const a = R.int(3, 9), b = R.int(3, 9);
    const t = a + b;
    const [x] = [R.int(1, 3)];
    const good = [a + x, b - x];
    if (good[1] < 1) return null;
    const mkS = (p, q) => `${p} + ${q}`;
    const opts = [
      { t: mkS(...good), n: '' },
      { t: mkS(a + x, b), n: `${a + x} + ${b} = ${t + x}, not ${t}. One number went up, so the other had to go down.` },
      { t: mkS(a, b + x), n: `${a} + ${b + x} = ${t + x}, not ${t}. Changing only one number changes the sum.` },
      { t: mkS(a + x, b + x), n: `Both numbers went up, so the sum is ${t + 2 * x}, not ${t}.` },
      { t: mkS(a - x > 0 ? a - x : a + 5, b - x), n: `Both numbers went down, so the sum is smaller than ${t}.` },
    ];
    return mk(R, {
      diff: d, time: 40, stem: `In an addition table, ${a} + ${b} = ${t}. Which fact has the same sum as ${a} + ${b}?`, correct: opts[0].t,
      wrongs: opts.slice(1).map((o) => (o.t === mkS(...good) ? null : o)),
      rationale: `Add ${x} to one number and take ${x} from the other and the sum stays ${t}: ${good[0]} + ${good[1]} = ${t}. These facts line up along a diagonal in an addition table.`,
    });
  }
  if (kind === 'double') {
    const a = R.int(3, 9), m = R.pick([[2, 4], [3, 6], [4, 8]]);
    const lo = a * m[0], hi = a * m[1];
    return mk(R, {
      diff: d, time: 40, stem: `${a} × ${m[0]} = ${lo}. Doubling the ${m[0]}s fact gives the ${m[1]}s fact. What is ${a} × ${m[1]}?`, correct: fmt(hi),
      wrongs: [
        W(lo + a, `That adds one more group of ${a} (${a} × ${m[0] + 1}). Doubling means ${lo} + ${lo}.`),
        W(lo + m[0], `That adds ${m[0]}. Double the whole product instead.`),
        W(lo + 2, 'That adds 2. Doubling means adding the product to itself.'),
        W(hi + a, `That is one group of ${a} too many.`),
      ],
      rationale: `${m[1]} is double ${m[0]}, so the product doubles too: ${lo} + ${lo} = ${hi}.`,
    });
  }
  const n = R.int(2, 9);
  return mk(R, {
    diff: d, time: 50,
    stem: `Look at the 9s facts: 9, 18, 27, 36, 45, 54. In each number, how do the digits change from one fact to the next?`,
    correct: 'The tens digit goes up by 1 and the ones digit goes down by 1',
    wrongs: [
      { t: 'The tens digit goes up by 1 and the ones digit goes up by 1', n: '18 to 27: the ones digit goes from 8 to 7, which is down.' },
      { t: 'The tens digit stays the same and the ones digit goes up by 9', n: 'The tens digit changes, from 1 to 2 and then to 3.' },
      { t: 'The tens digit goes down by 1 and the ones digit goes up by 1', n: 'The tens digit goes up (1, 2, 3), and the ones digit goes down (8, 7, 6).' },
    ],
    rationale: `The digits of the 9s facts add to 9 each time (1 + 8, 2 + 7, 3 + 6...). Tens go up by 1, ones go down by 1. ${n > 0 ? '' : ''}`.trim(),
  });
}

function ioTable(R, d) {
  const kinds = d <= 4 ? ['miss'] : d <= 7 ? ['miss', 'rule'] : d <= 8 ? ['rule', 'missIn'] : ['rule2', 'missIn2', 'missIn'];
  const kind = R.pick(kinds);
  const opKinds = d <= 4 ? ['add', 'sub', 'mul'] : ['add', 'sub', 'mul'];
  const op = R.pick(opKinds);
  const k = op === 'mul' ? R.int(2, d <= 6 ? 6 : 9) : R.int(2, d <= 6 ? 9 : 15);
  const f = op === 'add' ? (x) => x + k : op === 'sub' ? (x) => x - k : (x) => x * k;
  const opTxt = op === 'add' ? `Add ${k}` : op === 'sub' ? `Subtract ${k}` : `Multiply by ${k}`;
  const ins = op === 'sub' ? [k + R.int(1, 4)].flatMap((s) => [s, s + 3, s + 6, s + 9]) : op === 'mul' ? R.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 4).sort((a, b) => a - b) : R.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]).slice(0, 4).sort((a, b) => a - b);
  const outs = ins.map(f);
  const row = (label, arr) => `${label}${arr.map((x) => String(x).padEnd(4)).join('')}`.trimEnd();
  if (kind === 'miss') {
    const i = R.int(1, 3);
    const outShow = outs.map((x, j) => (j === i ? '?' : x));
    const x = ins[i];
    return mk(R, {
      diff: d, time: 45, stem: `A function machine follows one rule. Find the missing Output.\n${row('Input:  ', ins)}\n${row('Output: ', outShow)}`, correct: fmt(outs[i]),
      wrongs: [
        W(op === 'add' ? x - k : x + k, `That does the opposite operation. The rule goes from Input to Output the same way every time.`),
        W(op === 'mul' ? x + k : x * k, op === 'mul' ? 'That adds instead of multiplying.' : 'That multiplies instead of using the rule.'),
        W(outs[i] + 1, 'That is 1 off. Use the same rule as the other columns.'),
        W(outs[i] - 1, 'That is 1 off. Use the same rule as the other columns.'),
        W(outs[i - 1] + 1, 'That adds 1 to the Output before it. Look at how Input becomes Output.'),
      ],
      rationale: `Use the filled columns to find the rule: "${opTxt.toLowerCase()}". Then ${x} → ${outs[i]}.`,
    });
  }
  if (kind === 'missIn') {
    const i = R.int(1, 3);
    const outShow = outs.map((x) => x);
    const insShow = ins.map((x, j) => (j === i ? '?' : x));
    return mk(R, {
      diff: d, time: 55, stem: `The rule is "${opTxt}". Find the missing Input.\n${row('Input:  ', insShow)}\n${row('Output: ', outShow)}`, correct: fmt(ins[i]),
      wrongs: [
        W(op === 'add' ? outs[i] + k : op === 'sub' ? outs[i] - k : outs[i] * k, 'That applies the rule to the Output. To find the Input, undo the rule.'),
        W(outs[i], 'That is the Output, not the Input.'),
        W(ins[i] + 1, 'That is 1 too high. Undo the rule exactly.'),
        W(ins[i] - 1, 'That is 1 too low. Undo the rule exactly.'),
      ],
      rationale: `The Output is ${outs[i]}. To find the Input, undo "${opTxt.toLowerCase()}" by doing the opposite: ${op === 'add' ? `${outs[i]} − ${k}` : op === 'sub' ? `${outs[i]} + ${k}` : `${outs[i]} ÷ ${k}`} = ${ins[i]}.`,
    });
  }
  if (kind === 'missIn2') {
    const m = R.pick([2, 3, 4]), c = R.int(1, 5);
    const ins2 = [1, 2, 3, 4, 5];
    const i = R.int(1, 4);
    const outs2 = ins2.map((x) => x * m + c);
    const insShow = ins2.map((x, j) => (j === i ? '?' : x));
    const x = ins2[i], o = outs2[i];
    return mk(R, {
      diff: d, time: 80,
      stem: `The rule is "Multiply by ${m}, then add ${c}". Find the missing Input.\n${row('Input:  ', insShow)}\n${row('Output: ', outs2)}`, correct: fmt(x),
      wrongs: [
        W(o - c, `That only takes away the ${c}. The Input was also multiplied by ${m}, so divide by ${m} too.`),
        W(o * m + c, 'That applies the rule forward to the Output. To find the Input, undo the rule.'),
        (o / m) % 1 === 0 ? W(o / m - c, `That divides first, then takes away ${c}. Undo in the opposite order: take away ${c} first, then divide by ${m}.`) : null,
        W(x + 1, 'That is 1 too high. Undo the rule exactly.'),
        W(x - 1, 'That is 1 too low. Undo the rule exactly.'),
      ],
      rationale: `Undo the steps in the opposite order. The Output is ${o}. Take away ${c}: ${o - c}. Then divide by ${m}: ${(o - c) / m}. Check: ${x} × ${m} + ${c} = ${o}.`,
    });
  }
  if (kind === 'rule2') {
    const m = R.pick([2, 3, 4]), c = R.int(1, 5);
    const ins2 = [1, 2, 3, 4];
    const outs2 = ins2.map((x) => x * m + c);
    const correct = `Multiply by ${m}, then add ${c}`;
    return mk(R, {
      diff: d, time: 75, stem: `What is the rule for this table?\n${row('Input:  ', ins2)}\n${row('Output: ', outs2)}`, correct,
      wrongs: [
        { t: `Multiply by ${m}`, n: `${ins2[0]} × ${m} = ${m}, but the Output is ${outs2[0]}. There is an extra step.` },
        { t: `Add ${outs2[0] - 1}`, n: `1 + ${outs2[0] - 1} works for the first column only. 2 + ${outs2[0] - 1} = ${outs2[0] + 1}, but the Output is ${outs2[1]}.` },
        { t: `Multiply by ${m}, then subtract ${c}`, n: `1 × ${m} − ${c} is ${m - c}, not ${outs2[0]}.` },
        { t: `Multiply by ${m + 1}, then add ${c}`, n: `1 × ${m + 1} + ${c} = ${m + 1 + c}, not ${outs2[0]}.` },
      ],
      rationale: `Try each column: 1 → ${outs2[0]}, 2 → ${outs2[1]}. The Output goes up by ${m} each time, so multiply by ${m}. ${m} × 1 = ${m}, and ${outs2[0]} is ${c} more, so add ${c}.`,
    });
  }
  const correct = opTxt;
  const cands = [];
  if (op === 'add') cands.push([`Subtract ${k}`, (x) => x - k], [`Multiply by ${k}`, (x) => x * k], [`Add ${k + 1}`, (x) => x + k + 1], [`Add ${ins[0]}`, (x) => x + ins[0]]);
  else if (op === 'sub') cands.push([`Add ${k}`, (x) => x + k], [`Subtract ${k + 1}`, (x) => x - k - 1], [`Subtract ${ins[0] - outs[0] + 1}`, (x) => x - (ins[0] - outs[0] + 1)], [`Divide by ${k}`, (x) => x / k]);
  else cands.push([`Add ${k}`, (x) => x + k], [`Multiply by ${k + 1}`, (x) => x * (k + 1)], [`Add ${outs[0] - ins[0]}`, (x) => x + outs[0] - ins[0]], [`Multiply by ${Math.max(1, k - 1)}`, (x) => x * Math.max(1, k - 1)]);
  return mk(R, {
    diff: d, time: 50, stem: `What is the rule for this table?\n${row('Input:  ', ins)}\n${row('Output: ', outs)}`, correct,
    wrongs: cands.filter(([t]) => t !== correct).map(([t, g]) => {
      const j = ins.findIndex((x, i) => g(x) !== outs[i]);
      return { t, n: j < 0 ? 'This rule does not fit.' : `Test it: ${ins[j]} → ${g(ins[j])}, but the table shows ${outs[j]}.` };
    }),
    rationale: `Compare each Input with its Output: ${ins[0]} → ${outs[0]}, ${ins[1]} → ${outs[1]}. The rule "${opTxt.toLowerCase()}" works for every column.`,
  });
}

const patternsGen = run([
  [skipNext, 1, 7], [skipNext, 1, 4], [missingTerm, 3, 8], [whatIsRule, 1, 10], [evenOdd, 2, 9], [predictTerm, 4, 9],
  [tablePattern, 3, 8], [ioTable, 2, 10], [ioTable, 4, 9], [whatIsRule, 5, 9],
]);

// =====================================================================
// math.word-problems
// =====================================================================
const THINGS = ['stickers', 'marbles', 'trading cards', 'books', 'pencils', 'shells', 'stamps', 'beads', 'crayons', 'buttons', 'seashells', 'bookmarks'];

function addJoin(R, d) {
  const [a, b] = names2(R);
  const hi = d <= 2 ? 30 : d <= 4 ? 70 : 500;
  const x = R.int(d <= 2 ? 5 : 15, hi), y = R.int(d <= 2 ? 5 : 15, hi);
  const t = x + y; if (t > 1000) return null;
  const th = R.pick(THINGS);
  const carry = (x % 10) + (y % 10) >= 10;
  return mk(R, {
    diff: d, time: 35, stem: `${a} has ${x} ${th}. ${b} gives ${a} ${y} more. How many ${th} does ${a} have now?`, correct: fmt(t),
    wrongs: [
      W(Math.abs(x - y), `That subtracts. "Gives ${a} more" means the number gets bigger, so add.`),
      carry ? W(t - 10, 'A carry was forgotten: the ones made 10 or more.') : W(t + 10, 'An extra ten was carried.'),
      W(t + 1, 'An addition slip in the ones place.'),
      W(t - 1, 'An addition slip in the ones place.'),
      t > 100 ? W(t - 100, 'A carry was forgotten in the tens column.') : null,
    ],
    rationale: `Joining groups means adding. ${x} + ${y} = ${t}.`,
  });
}

function subTake(R, d) {
  const [a, b] = names2(R);
  const hi = d <= 2 ? 40 : d <= 4 ? 90 : 900;
  const x = R.int(d <= 2 ? 15 : 40, hi), y = R.int(5, x - 3);
  const t = x - y;
  const th = R.pick(THINGS);
  return mk(R, {
    diff: d, time: 35, stem: `${a} has ${x} ${th}. ${a} gives ${y} of them to ${b}. How many ${th} does ${a} have left?`, correct: fmt(t),
    wrongs: [
      W(x + y, 'That adds. "Gives away" means take away, so subtract.'),
      W(absDigits(x, y), 'In some column the smaller digit was taken from the larger. Regroup when the top digit is smaller.'),
      W(t + 10, 'A borrow was not paid back. Check by adding the answer to what was given away.'),
      W(t - 10, 'Too much was borrowed. Check by adding the answer to what was given away.'),
      W(y, 'That is how many were given away, not how many are left.'),
    ],
    rationale: `Taking away means subtracting: ${x} − ${y} = ${t}. Check: ${t} + ${y} = ${x}.`,
  });
}

function howManyMore(R, d) {
  const [a, b] = names2(R);
  const hi = d <= 3 ? 50 : d <= 5 ? 99 : 900;
  const x = R.int(20, hi), y = R.int(10, x - 3);
  const th = R.pick(THINGS);
  const t = x - y;
  return mk(R, {
    diff: d, time: 40, stem: `${a} has ${x} ${th}. ${b} has ${y} ${th}. How many more ${th} does ${a} have than ${b}?`, correct: fmt(t),
    wrongs: [
      W(x + y, 'That finds how many they have together. "How many more" compares, so subtract.'),
      W(absDigits(x, y), 'A column was subtracted the easy way (smaller from larger). Regroup when needed.'),
      W(t + 10, 'A regrouping slip. Check by adding the answer to the smaller number.'),
      W(t - 1, 'A subtraction slip. Check by adding the answer to the smaller number.'),
    ],
    rationale: `To compare two amounts, subtract the smaller from the larger: ${x} − ${y} = ${t}. Check: ${y} + ${t} = ${x}.`,
  });
}

function groupsMult(R, d) {
  const [a] = names2(R);
  const g = R.int(2, d <= 3 ? 5 : 9), n = R.int(2, d <= 3 ? 10 : 9);
  const holder = R.pick([['bags', 'marbles'], ['boxes', 'pencils'], ['rows', 'chairs'], ['plates', 'cookies'], ['baskets', 'apples'], ['shelves', 'books'], ['trays', 'muffins']]);
  const t = g * n;
  return mk(R, {
    diff: d, time: 35, stem: `${a} has ${g} ${holder[0]}. Each one has ${n} ${holder[1]}. How many ${holder[1]} are there in all?`, correct: fmt(t),
    wrongs: [
      W(g + n, 'That adds the two numbers. Equal groups means multiply.'),
      W(g * (n - 1), 'That is one item short in each group.'),
      W(t + n, 'That is one group too many.'),
      W(t - n, 'That is one group too few.'),
      W(g * n + g, `That is ${g} too many. Check the multiplication fact.`),
    ],
    rationale: `${g} equal groups of ${n}: ${g} × ${n} = ${t}.`,
  });
}

function shareDiv(R, d) {
  const [a] = names2(R);
  const k = R.int(2, d <= 3 ? 5 : 9), q = R.int(2, d <= 3 ? 10 : 9);
  const t = k * q;
  const th = R.pick(['cookies', 'grapes', 'stickers', 'beads', 'pencils', 'cards']);
  return mk(R, {
    diff: d, time: 35, stem: `${a} shares ${t} ${th} equally among ${k} friends. How many ${th} does each friend get?`, correct: fmt(q),
    wrongs: [
      W(t - k, 'That subtracts. Sharing equally means divide.'),
      W(t + k, 'That adds. Sharing equally means divide.'),
      W(k, 'That is the number of friends, not the share for each.'),
      W(q + 1, 'A division fact slip. Check by multiplying the answer by the number of friends.'),
      W(q - 1, 'A division fact slip. Check by multiplying the answer by the number of friends.'),
    ],
    rationale: `Equal sharing is division: ${t} ÷ ${k} = ${q}. Check: ${k} × ${q} = ${t}.`,
  });
}

function timesAsMany(R, d) {
  const [a, b] = names2(R);
  const x = R.int(2, 9), m = R.int(2, d <= 5 ? 5 : 9);
  const th = R.pick(THINGS);
  const t = x * m;
  return mk(R, {
    diff: d, time: 40, stem: `${a} has ${x} ${th}. ${b} has ${m} times as many ${th} as ${a}. How many ${th} does ${b} have?`, correct: fmt(t),
    wrongs: [
      W(x + m, `"${m} times as many" means multiply, not add ${m}.`),
      W(Math.floor(x / m) || null, 'That divides. "Times as many" means multiply.'),
      W(t - x, 'That is one group too few: it leaves out the first group.'),
      W(t + x, 'That is one group too many.'),
    ],
    rationale: `${m} times as many means ${m} groups of ${x}: ${m} × ${x} = ${t}.`,
  });
}

function boxesNeeded(R, d) {
  const per = R.int(4, 9), n = R.int(4, 9) * per + R.int(1, per - 1);
  const boxes = Math.ceil(n / per);
  const [a] = names2(R);
  const th = R.pick(['eggs', 'muffins', 'pencils', 'cookies', 'markers']);
  return mk(R, {
    diff: d, time: 50, stem: `${a} has ${n} ${th}. A box holds ${per} ${th}. How many boxes does ${a} need to hold all of them?`, correct: fmt(boxes),
    wrongs: [
      W(boxes - 1, `${boxes - 1} boxes hold only ${(boxes - 1) * per}, so some ${th} are left over. One more box is needed.`),
      W(boxes + 1, `${boxes} boxes already hold ${boxes * per}, which is enough.`),
      W(n - per, 'That subtracts the box size. Think about how many groups of the box size fit.'),
      W(n, 'That is the number of items, not the number of boxes.'),
    ],
    rationale: `${n} ÷ ${per} is a little more than ${boxes - 1}, because ${boxes - 1} × ${per} = ${(boxes - 1) * per}. The extra ${th} need one more box, so ${boxes} boxes.`,
  });
}

function twoStep(R, d) {
  const [a, b] = names2(R);
  const th = R.pick(THINGS);
  const sc = d <= 7 ? 1 : 2;
  const big = d >= 9;
  const t = R.pick(['give', 'addsub', 'groupsPlus', 'shareTotal', 'compare']);
  if (t === 'give') {
    const g = R.int(big ? 6 : 3, 9), k = R.int(big ? 6 : 3, 9), extra = big ? R.int(100, 400) : R.int(4, 30) * sc, T = g * k + extra;
    const left = T - g * k;
    return mk(R, { diff: d, time: 60, stem: `${a} has ${T} ${th}. ${a} gives ${g} ${th} each to ${k} friends. How many ${th} does ${a} have left?`, correct: fmt(left), wrongs: [
      W(g * k, `That is how many ${a} gave away. It is only the first step; subtract it from ${T}.`),
      W(T - g - k, `That subtracts ${g} and ${k} separately. Each of ${k} friends gets ${g}, so ${a} gives away ${k} × ${g}.`),
      W(T + g * k, 'That adds. Giving away means taking away.'),
      W(left + g, 'That takes away one friend’s share too few.'),
    ], rationale: `Step 1: ${k} friends × ${g} = ${g * k} given away. Step 2: ${T} − ${g * k} = ${left} left.` });
  }
  if (t === 'addsub') {
    const s = big ? R.int(200, 500) : R.int(20, 60) * sc, p = big ? R.int(100, 300) : R.int(5, 30) * sc, q = big ? R.int(100, 400) : R.int(5, Math.min(s + p - 1, 40) * sc);
    const res = s + p - q;
    if (res <= 0) return null;
    return mk(R, { diff: d, time: 60, stem: `A bus has ${s} people on it. At the first stop ${p} people get on. At the next stop ${q} people get off. How many people are on the bus now?`, correct: fmt(res), wrongs: [
      W(s + p + q, 'Everyone was added. At the second stop people get off, so subtract.'),
      W(s + p, 'That stops after the first step. Subtract the people who got off.'),
      W(s - p - q, 'The first stop was subtracted. People got on there, so add.'),
      W(s - q, 'The people who got on at the first stop were left out.'),
    ], rationale: `Step 1: ${s} + ${p} = ${s + p}. Step 2: ${s + p} − ${q} = ${res}.` });
  }
  if (t === 'groupsPlus') {
    const g = R.int(big ? 6 : 2, 9), n = R.int(big ? 6 : 3, 9), e = big ? R.int(100, 300) : R.int(2, 9) * sc;
    const res = g * n + e;
    return mk(R, { diff: d, time: 55, stem: `${a} packs ${g} boxes with ${n} ${th} in each box. ${a} also has ${e} ${th} in a bag. How many ${th} does ${a} have in all?`, correct: fmt(res), wrongs: [
      W(g + n + e, 'That adds all three numbers. The boxes need multiplying first.'),
      W(g * n, `That is only the ${th} in boxes. The bag has ${e} more.`),
      W(g * (n + e), `That multiplies the bag's ${th} by the number of boxes.`),
      W(n + e, 'That uses only one box.'),
    ], rationale: `Step 1: ${g} × ${n} = ${g * n}. Step 2: ${g * n} + ${e} = ${res}.` });
  }
  if (t === 'shareTotal') {
    const k = R.int(big ? 6 : 2, 9), q = big ? R.int(12, 40) : R.int(2, 9) * sc;
    const x = R.int(1, k * q - 1);
    const y = k * q - x;
    const res = q;
    return mk(R, { diff: d, time: 65, stem: `${a} picked ${x} ${th} and ${b} picked ${y} ${th}. They share all of them equally among ${k} friends. How many does each friend get?`, correct: fmt(res), wrongs: [
      W(x + y, 'That is the total. The total still has to be shared among the friends.'),
      W(x + y / k, 'Only the second number was divided. Add the two amounts first, then divide the total.'),
      W(x / k + y, 'Only the first number was divided. Add the two amounts first, then divide the total.'),
      W(res + 1, 'A division slip. Check by multiplying by the number of friends.'),
    ].filter((w) => w && !String(w.t).includes('.')), rationale: `Step 1: ${x} + ${y} = ${x + y}. Step 2: ${x + y} ÷ ${k} = ${res}.` });
  }
  const g = R.int(big ? 6 : 3, 9), n = R.int(big ? 6 : 3, 9), m = big ? R.int(g * n - 25, g * n - 2) : R.int(2, g * n - 2);
  const res = g * n - m;
  return mk(R, { diff: d, time: 65, stem: `${a} has ${g} bags with ${n} ${th} in each bag. ${b} has ${m} ${th}. How many more ${th} does ${a} have than ${b}?`, correct: fmt(res), wrongs: [
    W(g * n, `That is how many ${a} has. It is only the first step; compare it with ${b}'s ${m}.`),
    W(g * n + m, 'That adds. "How many more" compares, so subtract.'),
    W(n - m > 0 ? n - m : null, 'That only uses one bag.'),
    W(res + n, 'A subtraction slip. Check by adding the answer to the smaller number.'),
  ], rationale: `Step 1: ${g} × ${n} = ${g * n}. Step 2: ${g * n} − ${m} = ${res}.` });
}

function tableTotal(R, d) {
  const rows = R.shuffle(NAMES).slice(0, 3);
  const [thN, thV] = R.pick([['books', 'read'], ['pages', 'read'], ['shells', 'found'], ['stickers', 'earned']]);
  const th = thN;
  const hi = d <= 4 ? 30 : d <= 6 ? 90 : 300;
  const vals = distinctInts(R, 3, 8, hi);
  const table = rows.map((r, i) => `${r.padEnd(10)}${vals[i]}`).join('\n');
  const q = R.pick(d <= 5 ? ['total', 'more'] : ['total', 'more', 'combined']);
  const head = `The table shows how many ${thN} each child ${thV}.\n${table}\n`;
  if (q === 'total') {
    const t = sum(vals);
    return mk(R, { diff: d, time: 45, stem: `${head}How many ${thN} did the three children ${thV} in all?`, correct: fmt(t), wrongs: [
      W(Math.max(...vals), 'That is only the biggest number. Add all three.'),
      W(t - Math.min(...vals), 'One of the children was left out.'),
      W(t + 10, 'A carry slip when adding. Add again.'),
      W(t - 10, 'A carry slip when adding. Add again.'),
    ], rationale: `Add all three numbers: ${vals.join(' + ')} = ${t}.` });
  }
  if (q === 'more') {
    const i = R.int(0, 2); let j = R.int(0, 2); if (j === i) j = (i + 1) % 3;
    const hiI = vals[i] > vals[j] ? i : j, loI = hiI === i ? j : i;
    const t = vals[hiI] - vals[loI];
    return mk(R, { diff: d, time: 45, stem: `${head}How many more ${thN} did ${rows[hiI]} ${thV} than ${rows[loI]}?`, correct: fmt(t), wrongs: [
      W(vals[hiI] + vals[loI], 'That adds. "How many more" is a comparison, so subtract.'),
      W(absDigits(vals[hiI], vals[loI]), 'A column was subtracted the easy way. Regroup when the top digit is smaller.'),
      W(t + 10, 'A regrouping slip. Check by adding.'),
      W(vals[hiI], `That is the number for ${rows[hiI]}, not the difference.`),
    ], rationale: `"How many more" asks for the difference, so subtract the smaller number from the bigger one: ${vals[hiI]} − ${vals[loI]} = ${t}.` });
  }
  const i = R.int(0, 2);
  const others = [0, 1, 2].filter((x) => x !== i);
  const t = vals[others[0]] + vals[others[1]] - vals[i];
  if (t <= 0) return null;
  return mk(R, { diff: d, time: 65, stem: `${head}How many more ${thN} did ${rows[others[0]]} and ${rows[others[1]]} ${thV} together than ${rows[i]}?`, correct: fmt(t), wrongs: [
    W(vals[others[0]] + vals[others[1]], `That is the total of two children. Subtract ${rows[i]}'s ${vals[i]}.`),
    W(sum(vals), 'That adds all three. The question compares two amounts.'),
    W(Math.abs(vals[others[0]] - vals[others[1]]), 'That compares the two children with each other.'),
    W(t + 10, 'A regrouping slip. Check by adding.'),
  ], rationale: `Step 1: ${vals[others[0]]} + ${vals[others[1]]} = ${vals[others[0]] + vals[others[1]]}. Step 2: subtract ${vals[i]} to get ${t}.` });
}

function ruleTable(R, d) {
  const per = R.int(3, 9);
  const [th, hold] = R.pick([['muffins', 'tray'], ['eggs', 'carton'], ['pencils', 'box'], ['crackers', 'pack'], ['stickers', 'sheet']]);
  const ns = [1, 2, 3, 4];
  const q = R.int(6, 10);
  const total = per * q;
  const w = 11;
  const table = `${(hold + 's').padEnd(w)}${ns.map((n) => String(n).padEnd(4)).join('')}\n${th.padEnd(w)}${ns.map((n) => String(n * per).padEnd(4)).join('')}`.replace(/ +\n/, '\n').trimEnd();
  const step2 = d >= 6;
  const e = R.int(2, per);
  const res = step2 ? total - e : total;
  return mk(R, {
    diff: d, time: 55,
    stem: `Each ${hold} holds the same number of ${th}. The table shows the first 4 ${hold}s.\n${table}\n${step2 ? `How many ${th} are left if ${e} ${th} are taken out of ${q} ${hold}s?` : `How many ${th} are in ${q} ${hold}s?`}`,
    correct: fmt(res),
    wrongs: [
      W(per + q + (step2 ? -e : 0), 'That adds instead of multiplying. In the table, each step goes up by the same amount.'),
      W(total + (step2 ? e : q), step2 ? `The ${e} taken out were added instead of subtracted.` : 'An extra group was counted.'),
      W(step2 ? total : total - per, step2 ? 'That is only the first step. Take away the extra ones too.' : 'One group was left out.'),
      W(ns[3] * per + (q - 4), 'The table was used for 4 groups, then only 1 was added for each extra group. Each extra group adds the whole amount.'),
    ],
    rationale: `The table shows ${per} ${th} in each ${hold} (the numbers go up by ${per}). ${q} × ${per} = ${total}.${step2 ? ` Then ${total} − ${e} = ${res}.` : ''}`,
  });
}

function shop(R, d) {
  const [a] = names2(R);
  const hard = d >= 9;
  const p = hard ? R.int(4, 9) : R.int(2, 6), q = hard ? R.int(10, 19) : R.int(4, 9), k = hard ? R.int(4, 9) : R.int(2, 6);
  const total = k * p + q;
  const withChange = d >= 8;
  const bill = total < 20 ? 20 : total < 50 ? 50 : 100;
  const [i1, i2] = R.pick([['notebook', 'folder'], ['pencil', 'eraser'], ['sticker book', 'marker'], ['ruler', 'glue stick']]);
  const res = withChange ? bill - total : total;
  const D = (v) => `$${v}`;
  return mk(R, {
    diff: d, time: 65,
    stem: `At a school store, a ${i1} costs $${p} and ${an(i2)} ${i2} costs $${q}. ${a} buys ${k} ${i1}s and 1 ${i2}.${withChange ? ` ${a} pays with a $${bill} bill. How much change does ${a} get?` : ' How much does it cost in all?'}`,
    correct: D(res),
    wrongs: withChange ? [
      W(total, 'That is the total cost. The change is what is left of the bill.', D),
      W(bill - k * p, `That only takes away the cost of the ${i1}s. The ${i2} costs money too.`, D),
      W(bill - (p + q), `That is the change if only 1 ${i1} was bought.`, D),
      W(bill - k * (p + q), `That buys ${k} ${i2}s. ${a} buys only 1.`, D),
      W(res + p, `One ${i1} too few was counted in the cost.`, D),
    ] : [
      W(k * p, `That is only the cost of the ${i1}s. The ${i2} costs $${q} more.`, D),
      W(p + q, `That is the cost of one ${i1} and one ${i2}. ${a} buys ${k} ${i1}s.`, D),
      W(k * (p + q), `That buys ${k} ${i2}s. ${a} buys only 1.`, D),
      W(total + p, `That counts one ${i1} too many.`, D),
      W(k + p + q, 'That adds the numbers. Equal groups of items means multiply first.', D),
    ],
    rationale: `Step 1: ${k} × $${p} = $${k * p}, plus $${q} = $${total}.${withChange ? ` Step 2: $${bill} − $${total} = $${res}.` : ''}`,
  });
}

function bigStory(R, d) {
  const A = R.int(300, 700), B = R.int(60, 250), n = R.int(2, 6), m = R.pick([10, 20, 25, 30, 50]);
  const t = A - B + n * m;
  if (t >= 1000) return null;
  const [a] = names2(R);
  const th = R.pick(['books', 'tickets', 'markers', 'toy blocks']);
  return mk(R, {
    diff: d, time: 80,
    stem: `A shop has ${A} ${th}. It sells ${B} of them. Then ${a} puts out ${n} new boxes with ${m} ${th} in each box. How many ${th} does the shop have now?`, correct: fmt(t),
    wrongs: [
      W(A - B - n * m, 'The new boxes were subtracted. New ones are added.'),
      W(A - B + n + m, `That adds ${n} and ${m}. ${n} boxes of ${m} is ${n} × ${m}.`),
      W(A + B + n * m, 'The sold ones were added. Selling takes away.'),
      W(A - B, 'That stops before the new boxes were added.'),
    ],
    rationale: `Step 1: ${A} − ${B} = ${A - B}. Step 2: ${n} × ${m} = ${n * m}. Step 3: ${A - B} + ${n * m} = ${t}.`,
  });
}

const wordGen = run([
  [addJoin, 1, 5], [subTake, 1, 5], [howManyMore, 2, 6], [groupsMult, 2, 6], [shareDiv, 2, 6], [timesAsMany, 4, 7],
  [tableTotal, 3, 8], [ruleTable, 3, 8], [boxesNeeded, 7, 8], [twoStep, 6, 10], [twoStep, 6, 10], [shop, 6, 10], [bigStory, 8, 10],
  [addJoin, 3, 6], [subTake, 3, 6],
]);

// =====================================================================
// math.data
// =====================================================================
const TOPICS = [
  { t: 'favorite fruit', cats: ['Apples', 'Bananas', 'Grapes', 'Oranges', 'Pears', 'Peaches'] },
  { t: 'favorite pet', cats: ['Dogs', 'Cats', 'Fish', 'Birds', 'Rabbits', 'Hamsters'] },
  { t: 'favorite sport', cats: ['Soccer', 'Swimming', 'Tennis', 'Baseball', 'Biking', 'Skating'] },
  { t: 'favorite lunch', cats: ['Pizza', 'Tacos', 'Pasta', 'Sandwich', 'Soup', 'Salad'] },
  { t: 'favorite color', cats: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'] },
  { t: 'favorite animal at the zoo', cats: ['Lions', 'Monkeys', 'Penguins', 'Zebras', 'Giraffes', 'Bears'] },
];
const tally = (n) => `${'||||/ '.repeat(Math.floor(n / 5))}${'|'.repeat(n % 5)}`.trim();
const pickTopic = (R, k) => { const T = R.pick(TOPICS); return { t: T.t, cats: R.shuffle(T.cats).slice(0, k) }; };

function tallyQ(R, d) {
  const k = d <= 2 ? 3 : 4;
  const T = pickTopic(R, k);
  const hi = d <= 1 ? 9 : d <= 2 ? 14 : d <= 4 ? 24 : 34;
  const vals = distinctInts(R, k, 2, hi);
  const rows = T.cats.map((c, i) => `${c.padEnd(11)}${tally(vals[i])}`).join('\n');
  const head = `Students voted for their ${T.t}. Each |||| with a line through it (||||/) means 5 votes.\n${rows}\n`;
  const kind = d <= 1 ? 'count' : R.pick(['count', 'most', 'more', 'total']);
  const i = R.int(0, k - 1);
  const groups = (n) => Math.floor(n / 5), rest = (n) => n % 5;
  if (kind === 'count') {
    const n = vals[i];
    return mk(R, { diff: d, time: 30, stem: `${head}How many votes did ${T.cats[i]} get?`, correct: fmt(n), wrongs: [
      W(groups(n) + rest(n), 'Each ||||/ group was counted as 1. Each group is 5 votes.'),
      W(groups(n) * 4 + rest(n), 'Each group was counted as 4. A group of four lines plus the line through is 5.'),
      W(rest(n) || null, 'That counts only the single lines. Count the groups of 5 too.'),
      W(n + 1, 'One tally mark was counted twice. Count by 5s, then by 1s.'),
      W(n - 1, 'One tally mark was missed. Count by 5s, then by 1s.'),
      W(groups(n) * 5, 'That leaves out the single lines at the end.'),
    ], rationale: `Count by 5s for each group, then count the single lines: ${groups(n) ? Array(groups(n)).fill(5).join(', ') + (rest(n) ? `, then ${rest(n)} more` : '') : `${rest(n)} lines`} = ${n}.` });
  }
  if (kind === 'most') {
    const mx = Math.max(...vals), idx = vals.indexOf(mx);
    return mk(R, { diff: d, time: 35, stem: `${head}Which choice got the most votes?`, correct: T.cats[idx], wrongs: T.cats.map((c, j) => (j === idx ? null : { t: c, n: `${c} got ${vals[j]} votes, which is less than ${mx}.` })).filter(Boolean), rationale: `Find the number of votes for each choice. ${T.cats[idx]} has ${mx}, the most.` });
  }
  if (kind === 'more') {
    let j = (i + 1) % k;
    const [hiI, loI] = vals[i] > vals[j] ? [i, j] : [j, i];
    const t = vals[hiI] - vals[loI];
    return mk(R, { diff: d, time: 45, stem: `${head}How many more votes did ${T.cats[hiI]} get than ${T.cats[loI]}?`, correct: fmt(t), wrongs: [
      W(vals[hiI] + vals[loI], 'That adds. "How many more" compares, so subtract.'),
      W(groups(vals[hiI]) - groups(vals[loI]) || null, 'That compares only the groups of 5 and ignores the single lines and the value of each group.'),
      W(t + 1, 'A counting slip. Count each row by 5s and then subtract.'),
      W(t - 1, 'A counting slip. Count each row by 5s and then subtract.'),
      W(vals[hiI], `That is the number of votes for ${T.cats[hiI]}, not the difference.`),
    ], rationale: `${T.cats[hiI]}: ${vals[hiI]} votes. ${T.cats[loI]}: ${vals[loI]} votes. ${vals[hiI]} − ${vals[loI]} = ${t}.` });
  }
  const t = sum(vals);
  return mk(R, { diff: d, time: 50, stem: `${head}How many votes were there in all?`, correct: fmt(t), wrongs: [
    W(k, 'That is how many choices there are. Add the votes.'),
    W(t - Math.min(...vals), 'One row was left out.'),
    W(sum(vals.map((v) => groups(v) + rest(v))), 'Each ||||/ group was counted as 1 instead of 5.'),
    W(t + 10, 'An addition slip. Add the rows again.'),
  ], rationale: `Find the votes for each row (${vals.join(', ')}) and add: ${vals.join(' + ')} = ${t}.` });
}

function pictureGraph(R, d) {
  const k = 4;
  const T = pickTopic(R, k);
  const sc = d <= 2 ? 1 : d <= 4 ? R.pick([2, 5]) : d <= 6 ? R.pick([2, 5, 10]) : R.pick([2, 10]);
  const half = d >= 7 && sc !== 5 && sc !== 1;
  const syms = distinctInts(R, k, 1, d <= 3 ? 7 : 9);
  const halves = syms.map(() => (half && R.chance(0.5) ? 1 : 0));
  const vals = syms.map((s, i) => s * sc + halves[i] * (sc / 2));
  if (new Set(vals).size < k) return null;
  const rows = T.cats.map((c, i) => `${c.padEnd(11)}${[...Array(syms[i]).fill('●'), ...(halves[i] ? ['◐'] : [])].join(' ')}`).join('\n');
  const key = `Key: each ● = ${sc} ${sc === 1 ? 'student' : 'students'}${half ? `, ◐ = ${sc / 2}` : ''}`;
  const head = `A picture graph shows students' ${T.t}.\n${rows}\n${key}\n`;
  const kind = R.pick(['one', 'more', 'total', 'most']);
  const i = R.int(0, k - 1);
  if (kind === 'one') {
    const v = vals[i];
    return mk(R, { diff: d, time: 40, stem: `${head}How many students chose ${T.cats[i].toLowerCase()}?`, correct: fmt(v), wrongs: [
      W(syms[i] + halves[i], `That counts the pictures. Each ● is worth ${sc}, so multiply.`),
      W(syms[i] * sc, 'The half picture was left out.'),
      half && halves[i] ? W(syms[i] * sc + sc, 'The half picture was counted as a whole one.') : W(v + sc, 'One picture too many was counted.'),
      W(v - sc, 'One picture was missed.'),
      W(syms[i] + sc, `That adds ${sc} to the number of pictures. Multiply by ${sc} instead.`),
    ], rationale: `Each ● is ${sc}. ${syms[i]} × ${sc} = ${syms[i] * sc}${halves[i] ? `, plus ${sc / 2} for the half = ${v}` : ''}. So ${v} students.` });
  }
  if (kind === 'more') {
    let j = (i + 1) % k;
    const [hiI, loI] = vals[i] > vals[j] ? [i, j] : [j, i];
    const t = vals[hiI] - vals[loI];
    return mk(R, { diff: d, time: 55, stem: `${head}How many more students chose ${T.cats[hiI].toLowerCase()} than ${T.cats[loI].toLowerCase()}?`, correct: fmt(t), wrongs: [
      W(syms[hiI] - syms[loI] + (halves[hiI] - halves[loI] > 0 ? 1 : 0), `That subtracts the number of pictures. Each ● is ${sc}, so multiply the difference by ${sc}.`),
      W(vals[hiI] + vals[loI], 'That adds. "How many more" compares, so subtract.'),
      W(t + sc, 'One picture too many was counted in the difference.'),
      W(vals[hiI], `That is the number for ${T.cats[hiI].toLowerCase()}, not the difference.`),
    ], rationale: `${T.cats[hiI]} = ${vals[hiI]}, ${T.cats[loI]} = ${vals[loI]}. ${vals[hiI]} − ${vals[loI]} = ${t}.` });
  }
  if (kind === 'total') {
    const t = sum(vals);
    return mk(R, { diff: d, time: 60, stem: `${head}How many students were counted in all?`, correct: fmt(t), wrongs: [
      W(sum(syms) + sum(halves), `That counts the pictures. Each ● is ${sc}.`),
      W(sum(syms) * sc, half ? 'The half pictures were left out.' : 'One row was missed.'),
      W(t + sc, 'One picture too many was counted.'),
      W(t - sc, 'One picture was missed.'),
    ], rationale: `Find each row (${vals.join(', ')}) and add: ${t}.` });
  }
  const mx = Math.max(...vals), idx = vals.indexOf(mx);
  const mn = Math.min(...vals), idn = vals.indexOf(mn);
  const most = R.chance(0.5);
  const target = most ? idx : idn;
  return mk(R, { diff: d, time: 35, stem: `${head}Which choice did the ${most ? 'most' : 'fewest'} students pick?`, correct: T.cats[target], wrongs: T.cats.map((c, j) => (j === target ? null : { t: c, n: `${c} has ${vals[j]} students, which is ${most ? 'fewer' : 'more'} than ${vals[target]}.` })).filter(Boolean), rationale: `Compare the number of pictures in each row. ${T.cats[target]} has ${vals[target]}, the ${most ? 'most' : 'fewest'}.` });
}

function barGraph(R, d) {
  const k = 4;
  const T = pickTopic(R, k);
  const sc = d <= 4 ? R.pick([2, 5, 10]) : d <= 6 ? R.pick([2, 5, 10]) : R.pick([2, 10]);
  const mode = d <= 4 ? 'line' : d <= 6 ? 'ordinal' : 'half';
  const idxs = distinctInts(R, k, 1, 8);
  const halfs = idxs.map(() => (mode === 'half' && R.chance(0.5) ? 1 : 0));
  const vals = idxs.map((x, i) => x * sc + halfs[i] * (sc / 2));
  if (new Set(vals).size < k) return null;
  const mx = Math.max(...idxs) + 1;
  const scaleTxt = Array.from({ length: mx + 1 }, (_, i) => i * sc).join(', ');
  const desc = (i) => {
    if (halfs[i]) return `halfway between the ${idxs[i] * sc} and ${(idxs[i] + 1) * sc} lines`;
    if (mode === 'ordinal') return `the ${ord(idxs[i])} line above 0`;
    return `the ${idxs[i] * sc} line`;
  };
  const rows = T.cats.map((c, i) => `${c.padEnd(11)}${desc(i)}`).join('\n');
  const head = `A bar graph shows students' ${T.t}. The side scale counts by ${sc}s: ${scaleTxt}.\nWhere each bar ends:\n${rows}\n`;
  const kind = R.pick(['one', 'more', 'most']);
  const i = R.int(0, k - 1);
  if (kind === 'one') {
    return mk(R, { diff: d, time: 45, stem: `${head}How many students chose ${T.cats[i].toLowerCase()}?`, correct: fmt(vals[i]), wrongs: [
      mode === 'ordinal' ? W(idxs[i], `That is the line number. Each line is worth ${sc}, so multiply: ${idxs[i]} × ${sc}.`) : null,
      halfs[i] ? W(idxs[i] * sc, 'That rounds down to the line below. The bar ends halfway to the next line.') : null,
      halfs[i] ? W((idxs[i] + 1) * sc, 'That rounds up to the next line. The bar ends halfway, not at the next line.') : null,
      W(vals[i] + sc, 'One line too high was read.'),
      W(vals[i] - sc, 'One line too low was read.'),
      W(idxs[i] * sc + (mode === 'half' ? sc : 1), 'The scale was misread. Check how much each line is worth.'),
    ], rationale: mode === 'ordinal' ? `The ${ord(idxs[i])} line is ${idxs[i]} lines of ${sc}: ${idxs[i]} × ${sc} = ${vals[i]}.` : halfs[i] ? `Halfway between ${idxs[i] * sc} and ${(idxs[i] + 1) * sc} is ${vals[i]}.` : `The scale marks that line ${vals[i]}.` });
  }
  if (kind === 'more') {
    let j = (i + 1) % k;
    const [hiI, loI] = vals[i] > vals[j] ? [i, j] : [j, i];
    const t = vals[hiI] - vals[loI];
    return mk(R, { diff: d, time: 60, stem: `${head}How many more students chose ${T.cats[hiI].toLowerCase()} than ${T.cats[loI].toLowerCase()}?`, correct: fmt(t), wrongs: [
      W(vals[hiI] + vals[loI], 'That adds. "How many more" compares, so subtract.'),
      mode === 'ordinal' ? W(idxs[hiI] - idxs[loI], `That subtracts the line numbers. Each line is worth ${sc}.`) : null,
      W(t + sc, 'The bars were read one line too far apart.'),
      W(t - sc, 'The bars were read one line too close together.'),
      W(vals[hiI], `That is the number for ${T.cats[hiI].toLowerCase()} alone.`),
    ], rationale: `${T.cats[hiI]} = ${vals[hiI]} and ${T.cats[loI]} = ${vals[loI]}. ${vals[hiI]} − ${vals[loI]} = ${t}.` });
  }
  const mxV = Math.max(...vals), id = vals.indexOf(mxV);
  return mk(R, { diff: d, time: 40, stem: `${head}Which choice has the tallest bar?`, correct: T.cats[id], wrongs: T.cats.map((c, j) => (j === id ? null : { t: c, n: `${c} ends at ${vals[j]}, which is lower than ${mxV}.` })).filter(Boolean), rationale: `The tallest bar ends highest on the scale: ${T.cats[id]} at ${mxV}.` });
}

function freqTable(R, d) {
  const [what, unit, lo] = R.pick([['pets', 'pets', 0], ['siblings', 'siblings', 0], ['library books', 'library books', 0]]);
  const sing = { pets: 'pet', siblings: 'sibling', 'library books': 'library book' };
  const U = (n) => (n === 1 ? sing[unit] : unit);
  const nums = [0, 1, 2, 3, 4].slice(lo === 0 ? 0 : 1);
  const f = nums.map(() => R.int(1, d <= 6 ? 9 : 12));
  if (new Set(f).size < f.length) return null;
  const colW = `Number of ${unit}`.length + 3;
  const table = `${`Number of ${unit}`.padEnd(colW)}Students\n${nums.map((n, i) => `${String(n).padEnd(colW)}${f[i]}`).join('\n')}`;
  const head = `A teacher asked students how many ${unit} they have. This frequency table shows the results.\n${table}\n`;
  const kind = R.pick(d <= 5 ? ['total', 'exact', 'common'] : d <= 8 ? ['total', 'atleast', 'common'] : ['atleast', 'all', 'diff']);
  if (kind === 'total') {
    const t = sum(f);
    return mk(R, { diff: d, time: 45, stem: `${head}How many students were asked?`, correct: fmt(t), wrongs: [
      W(sum(nums), `That adds the ${unit} numbers (${nums.join(' + ')}). Add the number of students instead.`),
      W(nums.length, 'That counts the rows. Add the students in every row.'),
      W(t - f[0], 'The first row was left out.'),
      W(t + 10, 'An addition slip. Add again.'),
    ], rationale: `Each row counts students. Add them all: ${f.join(' + ')} = ${t} students.` });
  }
  if (kind === 'exact') {
    const i = R.int(1, nums.length - 1);
    return mk(R, { diff: d, time: 35, stem: `${head}How many students have exactly ${nums[i]} ${U(nums[i])}?`, correct: fmt(f[i]), wrongs: [
      W(nums[i], `That is the number of ${unit}, not the number of students.`),
      W(f[i] * nums[i], `That multiplies. The table already says how many students.`),
      W(f[i - 1], 'That is the row above.'),
      W(f[Math.min(i + 1, nums.length - 1)] === f[i] ? f[i] + 1 : f[Math.min(i + 1, nums.length - 1)], 'That is the row below.'),
    ], rationale: `Find ${nums[i]} in the left column. The Students column next to it says ${f[i]}.` });
  }
  if (kind === 'common') {
    const mx = Math.max(...f), i = f.indexOf(mx);
    return mk(R, { diff: d, time: 35, stem: `${head}What number of ${unit} did the most students have?`, correct: fmt(nums[i]), wrongs: [
      W(mx, 'That is the number of students in the biggest row, not the number of ' + unit + '.'),
      ...nums.map((n, j) => (j === i ? null : W(n, `${f[j]} students had ${n}, which is fewer than ${mx}.`))),
    ], rationale: `Look at the Students column: ${mx} is the biggest, and it is in the row for ${nums[i]} ${U(nums[i])}.` });
  }
  if (kind === 'atleast') {
    const m = R.int(1, 3);
    const t = sum(f.filter((_, i) => nums[i] >= m));
    return mk(R, { diff: d, time: 55, stem: `${head}How many students have ${m} or more ${unit}?`, correct: fmt(t), wrongs: [
      W(f[nums.indexOf(m)], `That is only the row for exactly ${m}. "${m} or more" includes bigger numbers too.`),
      W(sum(f.filter((_, i) => nums[i] > m)), `That leaves out the students with exactly ${m}.`),
      W(sum(f.filter((_, i) => nums[i] <= m)), `That counts ${m} or fewer, not ${m} or more.`),
      W(sum(nums.filter((n) => n >= m)), `That adds the ${unit} numbers, not the students.`),
    ], rationale: `Add the students in rows ${m} and up: ${f.filter((_, i) => nums[i] >= m).join(' + ')} = ${t}.` });
  }
  if (kind === 'all') {
    const t = sum(nums.map((n, i) => n * f[i]));
    return mk(R, { diff: d, time: 75, stem: `${head}How many ${unit} do all the students have in all?`, correct: fmt(t), wrongs: [
      W(sum(f), 'That counts the students. Each student has some of the ' + unit + ', so multiply each row first.'),
      W(sum(nums), `That adds the numbers in the first column only.`),
      W(t - f[nums.length - 1] * nums[nums.length - 1] + f[nums.length - 1], 'The last row was counted as 1 each instead of its number.'),
      W(t + nums[nums.length - 1], 'An addition slip. Check each row: number × students.'),
    ], rationale: `Multiply each row: ${nums.map((n, i) => `${n} × ${f[i]}`).join(' + ')}. The total is ${t}.` });
  }
  const i = 1, j = nums.length - 1;
  const [hiI, loI] = f[i] > f[j] ? [i, j] : [j, i];
  const t = f[hiI] - f[loI];
  return mk(R, { diff: d, time: 50, stem: `${head}How many more students have ${nums[hiI]} ${U(nums[hiI])} than ${nums[loI]} ${U(nums[loI])}?`, correct: fmt(t), wrongs: [
    W(f[hiI] + f[loI], 'That adds. "How many more" compares, so subtract.'),
    W(Math.abs(nums[hiI] - nums[loI]), `That subtracts the ${unit} numbers, not the numbers of students.`),
    W(t + 1, 'A subtraction slip.'),
    W(f[hiI], `That is the number of students in the larger row, not the difference.`),
  ], rationale: `${f[hiI]} − ${f[loI]} = ${t}.` });
}

function linePlot(R, d) {
  const lo = R.int(1, 3), len = d <= 6 ? 5 : 6;
  const xs = Array.from({ length: len }, (_, i) => lo + i);
  const f = xs.map(() => R.int(0, d <= 6 ? 5 : 6));
  if (sum(f) < 8 || new Set(f.filter((x) => x > 0)).size < 3) return null;
  const topic = R.pick([['books read last month', 'book', 'books'], ['pencils in each desk', 'pencil', 'pencils'], ['minutes of homework', 'minute', 'minutes'], ['stickers each child has', 'sticker', 'stickers']]);
  const plot = xs.map((x, i) => `${String(x).padEnd(3)}| ${Array(f[i]).fill('X').join(' ')}`.trimEnd()).join('\n');
  const head = `A line plot shows ${topic[0]} for a group of students. Each X is 1 student.\n${plot}\n`;
  const kind = R.pick(d <= 5 ? ['count', 'total', 'common'] : d <= 8 ? ['count', 'more', 'than', 'total'] : ['sumAll', 'than', 'more']);
  const nz = xs.filter((_, i) => f[i] > 0);
  if (kind === 'count') {
    const i = R.int(0, len - 1);
    return mk(R, { diff: d, time: 35, stem: `${head}How many students have ${xs[i]} ${xs[i] === 1 ? topic[1] : topic[2]}?`, correct: fmt(f[i]), wrongs: [
      W(xs[i], 'That is the number on the line. Count the X marks above it.'),
      W(f[i] + 1, 'One X was counted twice.'),
      W(f[i] * xs[i], 'That multiplies. The X marks already count students.'),
      W(Math.max(1, f[i] - 1) === f[i] ? f[i] + 2 : Math.max(1, f[i] - 1), 'One X was missed.'),
      W(f[(i + 1) % len] || null, 'That counts the X marks in a neighbor row.'),
    ], rationale: `Find ${xs[i]} on the line and count the X marks in that row. There are ${f[i]}.` });
  }
  if (kind === 'total') {
    const t = sum(f);
    return mk(R, { diff: d, time: 45, stem: `${head}How many students are in the group?`, correct: fmt(t), wrongs: [
      W(sum(xs), 'That adds the numbers on the line. Count the X marks instead, one for each student.'),
      W(len, 'That counts the rows. Count every X.'),
      W(t - Math.min(...f.filter((x) => x > 0)), 'A row was left out.'),
      W(t + 1, 'One X was counted twice.'),
    ], rationale: `Each X is one student. Count all the X marks: ${f.join(' + ')} = ${t}.` });
  }
  if (kind === 'common') {
    const mx = Math.max(...f);
    if (f.filter((x) => x === mx).length > 1) return null;
    const i = f.indexOf(mx);
    return mk(R, { diff: d, time: 35, stem: `${head}What number of ${topic[2]} is the most common?`, correct: fmt(xs[i]), wrongs: [
      W(mx, 'That is the number of X marks in the tallest row, not the number on the line.'),
      ...xs.map((x, j) => (j === i ? null : W(x, `Only ${f[j]} ${f[j] === 1 ? 'student has' : 'students have'} ${x}, which is fewer than ${mx}.`))),
    ], rationale: `The row with the most X marks is the most common: ${xs[i]} has ${mx} X marks.` });
  }
  if (kind === 'more') {
    const cand = xs.map((x, i) => i).filter((i) => f[i] > 0);
    const i = R.pick(cand); let j = R.pick(cand); if (i === j) return null;
    const [hiI, loI] = f[i] > f[j] ? [i, j] : [j, i];
    if (f[hiI] === f[loI]) return null;
    const t = f[hiI] - f[loI];
    return mk(R, { diff: d, time: 50, stem: `${head}How many more students have ${xs[hiI]} ${topic[2]} than ${xs[loI]} ${topic[2]}?`, correct: fmt(t), wrongs: [
      W(f[hiI] + f[loI], 'That adds. "How many more" compares, so subtract.'),
      W(Math.abs(xs[hiI] - xs[loI]), 'That subtracts the numbers on the line. Compare the number of X marks.'),
      W(f[hiI], 'That is the number of X marks in the bigger row only.'),
      W(t + 1, 'An X was miscounted.'),
    ], rationale: `${xs[hiI]} has ${f[hiI]} X marks and ${xs[loI]} has ${f[loI]}. ${f[hiI]} − ${f[loI]} = ${t}.` });
  }
  if (kind === 'than') {
    const m = xs[R.int(1, len - 2)];
    const t = sum(f.filter((_, i) => xs[i] > m));
    if (t === 0) return null;
    return mk(R, { diff: d, time: 55, stem: `${head}How many students have more than ${m} ${topic[2]}?`, correct: fmt(t), wrongs: [
      W(sum(f.filter((_, i) => xs[i] >= m)), `That includes the students with exactly ${m}. "More than ${m}" starts above ${m}.`),
      W(sum(f.filter((_, i) => xs[i] < m)), `That counts students with fewer than ${m}.`),
      W(f[xs.indexOf(m) + 1], `That counts only the next row after ${m}.`),
      W(sum(xs.filter((x) => x > m)), 'That adds the numbers on the line. Count the X marks.'),
    ], rationale: `Add the X marks to the right of ${m}: ${f.filter((_, i) => xs[i] > m).join(' + ')} = ${t}.` });
  }
  const t = sum(xs.map((x, i) => x * f[i]));
  return mk(R, { diff: d, time: 80, stem: `${head}How many ${topic[2]} do the students have in all?`, correct: fmt(t), wrongs: [
    W(sum(f), 'That counts students. Each student has several, so multiply each row first.'),
    W(sum(xs), 'That adds the numbers on the line. Each number has to be counted once for each X above it.'),
    W(t - xs[len - 1], 'One X in the last row was missed.'),
    W(t + xs[0], 'An extra X was counted in the first row.'),
  ], rationale: `Multiply each number by its X marks and add: ${xs.map((x, i) => `${x} × ${f[i]}`).join(' + ')} = ${t}.` });
}

const dataGen = run([
  [tallyQ, 1, 5], [tallyQ, 1, 3], [pictureGraph, 1, 9], [pictureGraph, 2, 6], [barGraph, 3, 9], [barGraph, 4, 8],
  [freqTable, 3, 10], [freqTable, 5, 10], [linePlot, 4, 10], [linePlot, 6, 10],
]);

export const GRADE3_MATH_B = {
  'math.decimals': { gen: decimalsGen, range: [1, 10], count: 130 },
  'math.measurement': { gen: measurementGen, range: [1, 10], count: 130 },
  'math.geometry': { gen: geometryGen, range: [1, 10], count: 130 },
  'math.patterns': { gen: patternsGen, range: [1, 10], count: 130 },
  'math.word-problems': { gen: wordGen, range: [1, 10], count: 130 },
  'math.data': { gen: dataGen, range: [1, 10], count: 130 },
};
