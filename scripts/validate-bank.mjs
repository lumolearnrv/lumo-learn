// Validates item files. Usage:
//   node scripts/validate-bank.mjs                 -> validates src/data/authored/*.json + generated bank
//   node scripts/validate-bank.mjs path/to/file.json [...]   -> validates just those files
//
// File shape: { "passages": { "<id>": { "title": "...", "text": "..." } }, "items": [ ... ] }
// Item shape:
//   { id, skill, diff (1-10), stem, choices: [4 strings] | choices: [{svg}...],
//     answer (0-3 index of correct choice), rationale, notes: [4 strings; "" for the correct one],
//     passage? (id into passages), time? (seconds), tags? [] }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKILLS } from '../src/shared/taxonomy.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function validateFile(file, seenIds = new Set()) {
  const errors = [];
  const warn = [];
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { return { errors: [`${file}: invalid JSON: ${e.message}`], warn, count: 0 }; }
  const passages = data.passages || {};
  const items = data.items;
  if (!Array.isArray(items)) return { errors: [`${file}: missing "items" array`], warn, count: 0 };
  const pos = [0, 0, 0, 0];
  items.forEach((it, i) => {
    const where = `${path.basename(file)}#${i}(${it.id || '?'})`;
    const err = (m) => errors.push(`${where}: ${m}`);
    if (!it.id || typeof it.id !== 'string') err('missing id');
    else if (seenIds.has(it.id)) err('duplicate id');
    else seenIds.add(it.id);
    if (!SKILLS[it.skill]) err(`unknown skill "${it.skill}"`);
    if (!Number.isInteger(it.diff) || it.diff < 1 || it.diff > 10) err('diff must be integer 1-10');
    if (typeof it.stem !== 'string' || it.stem.trim().length < 3) err('stem too short');
    if (!Array.isArray(it.choices) || it.choices.length !== 4) err('need exactly 4 choices');
    else {
      const keys = it.choices.map((c) => (typeof c === 'string' ? c.trim() : (c && c.svg) || ''));
      if (keys.some((k) => !k)) err('empty choice');
      if (new Set(keys).size !== 4) err('choices must be distinct');
      if (it.choices.some((c) => typeof c === 'string' && /^(all|none) of the above$/i.test(c.trim()))) err('"all/none of the above" not allowed');
    }
    if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer > 3) err('answer must be index 0-3');
    else pos[it.answer]++;
    if (typeof it.rationale !== 'string' || it.rationale.trim().length < 20) err('rationale too short (explain WHY the answer is right)');
    if (!Array.isArray(it.notes) || it.notes.length !== 4) err('notes must have 4 entries');
    else {
      it.notes.forEach((n, k) => {
        if (k === it.answer) { if (n && n.trim()) warn.push(`${where}: notes[answer] should be ""`); }
        else if (typeof n !== 'string' || n.trim().length < 8) err(`notes[${k}] must explain why that choice is wrong`);
      });
    }
    if (it.passage && !passages[it.passage]) err(`passage "${it.passage}" not defined in this file`);
    if (it.passage && passages[it.passage]) {
      const p = passages[it.passage];
      if (!p.text || p.text.length < 80) err(`passage "${it.passage}" too short`);
    }
    if (it.stem && /\b(all|none) of the above\b/i.test(it.stem)) warn.push(`${where}: stem mentions all/none of the above`);
  });
  const total = pos.reduce((a, b) => a + b, 0) || 1;
  const skew = Math.max(...pos) / total;
  if (items.length >= 40 && skew > 0.4) warn.push(`${path.basename(file)}: answer position skew ${pos.join('/')} (max ${(skew * 100).toFixed(0)}%)`);
  return { errors, warn, count: items.length, pos };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let files = process.argv.slice(2);
  if (!files.length) {
    const dir = path.join(root, 'src/data/authored');
    files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f)) : [];
  }
  const seen = new Set();
  let bad = 0, n = 0;
  for (const f of files) {
    const r = validateFile(f, seen);
    n += r.count;
    r.errors.forEach((e) => console.error('ERROR', e));
    r.warn.forEach((w) => console.warn('warn ', w));
    bad += r.errors.length;
    console.log(`${path.basename(f)}: ${r.count} items, ${r.errors.length} errors${r.pos ? ', answer positions ' + r.pos.join('/') : ''}`);
  }
  console.log(`TOTAL ${n} items, ${bad} errors`);
  process.exit(bad ? 1 : 0);
}
