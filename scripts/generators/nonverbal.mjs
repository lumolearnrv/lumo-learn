// CogAT-style nonverbal reasoning generators: figure matrices and figure sequences, rendered
// as inline SVG. Rules are computed, so exactly one answer is correct by construction.
import { makeSvgItem } from './util.mjs';

const SHAPES = ['circle', 'square', 'triangle'];
const FILLS = ['#ffffff', '#9ca3af', '#1f2937'];
const FILLN = ['white', 'gray', 'black'];
const SIZES = [11, 16, 21];
const SIZEN = ['small', 'medium', 'large'];
const DOTS = [0, 90, 180];
const DOTN = ['top', 'right', 'bottom'];
const STROKE = '#1f2937';

function shapeSvg(cx, cy, c) {
  const s = SIZES[c.size];
  let el = '';
  const f = FILLS[c.fill];
  if (c.shape === 0) el = `<circle cx="${cx}" cy="${cy}" r="${s}" fill="${f}" stroke="${STROKE}" stroke-width="2.5"/>`;
  else if (c.shape === 1) el = `<rect x="${cx - s}" y="${cy - s}" width="${2 * s}" height="${2 * s}" fill="${f}" stroke="${STROKE}" stroke-width="2.5"/>`;
  else el = `<polygon points="${cx},${cy - s - 1} ${cx + s + 2},${cy + s} ${cx - s - 2},${cy + s}" fill="${f}" stroke="${STROKE}" stroke-width="2.5"/>`;
  if (c.dot !== undefined && c.dot !== null) {
    const a = (DOTS[c.dot] * Math.PI) / 180; const off = s * 0.55;
    const dx = cx + Math.sin(a) * off, dy = cy - Math.cos(a) * off;
    const dotFill = c.fill === 2 ? '#fff' : '#ef4444';
    el += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="3.4" fill="${dotFill}" stroke="${c.fill === 2 ? '#fff' : STROKE}" stroke-width="0.6"/>`;
  }
  return el;
}

const wrapSvg = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img">${inner}</svg>`;
const cellBox = (x, y, w, inner) => `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="6" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` + inner;

function cellSvgStandalone(c) { return wrapSvg(64, 64, cellBox(2, 2, 60, shapeSvg(32, 32, c))); }

const key = (c) => `${c.shape}|${c.fill}|${c.size}|${c.dot ?? ''}`;
const describe = (c, attrs) => attrs.map((a) => (a === 'shape' ? SHAPES[c.shape] : a === 'fill' ? FILLN[c.fill] : a === 'size' ? SIZEN[c.size] : `dot at ${DOTN[c.dot]}`)).join(', ');

// pattern codes: [a, b] => value = (a*r + b*c) mod 3
const PATTERNS = { const: [0, 0], row: [1, 0], col: [0, 1], latin: [1, 1], latin2: [2, 1] };
const pv = (p, r, c, offset = 0) => (PATTERNS[p][0] * r + PATTERNS[p][1] * c + offset) % 3;
const pdesc = {
  const: (n) => `${n} is the same in every cell`,
  row: (n) => `${n} is the same across each row but changes from row to row`,
  col: (n) => `${n} is the same down each column but changes from column to column`,
  latin: (n) => `${n} uses each option once in every row and every column`,
  latin2: (n) => `${n} uses each option once in every row and every column`,
};

function matrix(R, d) {
  const attrsAll = ['shape', 'fill', 'size', 'dot'];
  let nVar, pats;
  if (d <= 2) { nVar = 1; pats = ['row', 'col']; }
  else if (d <= 4) { nVar = 2; pats = ['row', 'col', 'latin']; }
  else if (d <= 6) { nVar = 2; pats = ['latin', 'latin2', 'row', 'col']; }
  else if (d <= 8) { nVar = 3; pats = ['latin', 'latin2', 'row', 'col']; }
  else { nVar = 4; pats = ['latin', 'latin2', 'row', 'col']; }
  const varAttrs = R.shuffle(attrsAll).slice(0, nVar);
  const spec = {}; attrsAll.forEach((a) => { spec[a] = 'const'; });
  varAttrs.forEach((a, i) => { spec[a] = R.pick(pats); });
  if (nVar >= 2 && varAttrs.every((a) => spec[a] === 'row' || spec[a] === 'col')) spec[varAttrs[0]] = 'latin';
  const off = {}; attrsAll.forEach((a) => { off[a] = R.int(0, 2); });
  const cell = (r, c) => {
    const o = { shape: pv(spec.shape, r, c, off.shape), fill: pv(spec.fill, r, c, off.fill), size: pv(spec.size, r, c, off.size) };
    if (spec.dot !== 'const' || off.dot !== undefined) o.dot = spec.dot === 'const' && !varAttrs.includes('dot') ? null : pv(spec.dot, r, c, off.dot);
    return o;
  };
  // shapes with dot only when dot varies; otherwise omit dot entirely
  const hasDot = varAttrs.includes('dot');
  const cells = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const o = cell(r, c); if (!hasDot) o.dot = null; cells.push(o); }
  const missing = cells[8];
  // figure
  const W = 3 * 64 + 4, inner = cells.slice(0, 8).map((o, i) => cellBox(2 + (i % 3) * 64, 2 + Math.floor(i / 3) * 64, 60, shapeSvg(32 + (i % 3) * 64, 32 + Math.floor(i / 3) * 64, o))).join('')
    + `<rect x="${2 + 2 * 64}" y="${2 + 2 * 64}" width="60" height="60" rx="6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/><text x="${32 + 128}" y="${32 + 128 + 9}" text-anchor="middle" font-size="28" font-weight="700" fill="#64748b" font-family="sans-serif">?</text>`;
  const figure = wrapSvg(W, W, inner);
  // distractors: change 1 or 2 attributes
  const mutate = (o, attrs) => {
    const n = { ...o };
    attrs.forEach((a) => { const mx = a === 'dot' ? 3 : 3; n[a] = (n[a] + R.int(1, mx - 1)) % mx; });
    return n;
  };
  const activeAttrs = hasDot ? attrsAll : attrsAll.filter((a) => a !== 'dot');
  const wrongs = [];
  const noteFor = (a) => `The ${a === 'dot' ? 'dot position' : a} is wrong. ${pdesc[spec[a]](a === 'dot' ? 'The dot position' : a[0].toUpperCase() + a.slice(1))}.`;
  for (let i = 0; i < 30; i++) {
    const k = R.chance(0.6) ? 1 : 2;
    const picks = R.shuffle(activeAttrs).slice(0, Math.min(k, activeAttrs.length));
    const w = mutate(missing, picks);
    if (key(w) === key(missing)) continue;
    wrongs.push({ svg: cellSvgStandalone(w), note: picks.map(noteFor).join(' ') });
  }
  const rationale = `Look at each feature on its own. ` + varAttrs.map((a) => `${a === 'dot' ? 'The dot' : a[0].toUpperCase() + a.slice(1)}: ${pdesc[spec[a]](a === 'dot' ? 'the dot position' : a)}, so the missing cell has ${a === 'dot' ? 'the dot at the ' + DOTN[missing.dot] : a === 'shape' ? 'a ' + SHAPES[missing.shape] : a === 'fill' ? FILLN[missing.fill] + ' fill' : SIZEN[missing.size] + ' size'}.`).join(' ')
    + ` Features that never change stay the same: it is a ${describe(missing, ['size', 'fill', 'shape'])}${hasDot ? ' with the dot at the ' + DOTN[missing.dot] : ''}.`;
  return makeSvgItem(R, {
    skill: 'reasoning.n-matrix', diff: d, time: 50 + d * 4, stem: 'Which figure completes the pattern?', figure,
    correctSvg: cellSvgStandalone(missing), wrongSvgs: wrongs, rationale,
  });
}

// ---- sequences: a row of 4 figures, choose the 5th ----
function sequence(R, d) {
  const nAttr = d <= 3 ? 1 : d <= 6 ? 2 : 3;
  const attrsAll = ['shape', 'fill', 'size', 'dot'];
  const varAttrs = R.shuffle(attrsAll).slice(0, nAttr);
  const hasDot = varAttrs.includes('dot');
  const cyc = {};
  varAttrs.forEach((a) => {
    const periodChoices = d <= 4 ? [3] : [2, 3];
    cyc[a] = { p: R.pick(periodChoices), step: R.pick([1, 2]), off: R.int(0, 2) };
  });
  const valAt = (a, i) => (cyc[a] ? (cyc[a].off + cyc[a].step * (i % cyc[a].p)) % 3 : 1);
  const mk = (i) => ({ shape: valAt('shape', i), fill: valAt('fill', i), size: valAt('size', i), dot: hasDot ? valAt('dot', i) : null });
  const cells = [0, 1, 2, 3, 4].map(mk);
  const next = cells[4];
  if (key(cells[0]) === key(cells[1])) return null;
  const given = cells.slice(0, 4);
  const inner = given.map((o, i) => cellBox(2 + i * 64, 2, 60, shapeSvg(32 + i * 64, 32, o))).join('')
    + `<rect x="${2 + 4 * 64}" y="2" width="60" height="60" rx="6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/><text x="${32 + 4 * 64}" y="41" text-anchor="middle" font-size="28" font-weight="700" fill="#64748b" font-family="sans-serif">?</text>`;
  const figure = wrapSvg(5 * 64 + 4, 68, inner);
  const activeAttrs = hasDot ? attrsAll : attrsAll.filter((a) => a !== 'dot');
  const wrongs = [];
  for (let i = 0; i < 30; i++) {
    const picks = R.shuffle(activeAttrs).slice(0, R.chance(0.6) ? 1 : 2);
    const w = { ...next }; picks.forEach((a) => { w[a] = (w[a] + R.int(1, 2)) % 3; });
    if (key(w) === key(next)) continue;
    // common errors: repeating the previous figure
    wrongs.push({ svg: cellSvgStandalone(w), note: picks.map((a) => `The ${a === 'dot' ? 'dot position' : a} does not continue its pattern.`).join(' ') });
  }
  wrongs.push({ svg: cellSvgStandalone(cells[3]), note: 'That repeats the last figure, but the pattern keeps changing.' });
  const names = { shape: 'shape', fill: 'fill', size: 'size', dot: 'dot position' };
  const rationale = `Track each feature separately along the row. ` + varAttrs.map((a) => {
    const p = cyc[a].p;
    return `${names[a][0].toUpperCase() + names[a].slice(1)}: it follows a repeating cycle of ${p}, so the fifth figure has ${a === 'dot' ? 'the dot at the ' + DOTN[next.dot] : a === 'shape' ? 'a ' + SHAPES[next.shape] : a === 'fill' ? FILLN[next.fill] + ' fill' : SIZEN[next.size] + ' size'}.`;
  }).join(' ');
  return makeSvgItem(R, {
    skill: 'reasoning.n-sequence', diff: d, time: 40 + d * 4, stem: 'Which figure comes next in the series?', figure,
    correctSvg: cellSvgStandalone(next), wrongSvgs: wrongs, rationale,
  });
}

export const NONVERBAL_GENERATORS = {
  'reasoning.n-matrix': { gen: matrix, range: [1, 10], count: 300 },
  'reasoning.n-sequence': { gen: sequence, range: [1, 9], count: 200 },
};
