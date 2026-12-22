// Builds public/bank/{math,reading,science,reasoning}.json + manifest.json
//  - merges authored files in src/data/authored/*.json
//  - runs seeded generators (deterministic)
//  - drops anything listed in src/data/rejected.json (ids flagged by the blind-solve audit)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeR, produce } from './generators/util.mjs';
import { MATH_GENERATORS } from './generators/math.mjs';
import { QUANT_GENERATORS } from './generators/quant.mjs';
import { NONVERBAL_GENERATORS } from './generators/nonverbal.mjs';
import { SKILLS, DIM_IDS } from '../src/shared/taxonomy.js';
import { validateFile } from './validate-bank.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const authoredDir = path.join(root, 'src/data/authored');
const outDir = path.join(root, 'public/bank');
fs.mkdirSync(outDir, { recursive: true });

const rejectedFile = path.join(root, 'src/data/rejected.json');
const rejected = new Set(fs.existsSync(rejectedFile) ? JSON.parse(fs.readFileSync(rejectedFile, 'utf8')) : []);

const byDim = Object.fromEntries(DIM_IDS.map((d) => [d, { passages: {}, items: [] }]));
const seenIds = new Set();
let problems = 0;

// 1) authored
if (fs.existsSync(authoredDir)) {
  for (const f of fs.readdirSync(authoredDir).filter((x) => x.endsWith('.json')).sort()) {
    const file = path.join(authoredDir, f);
    const v = validateFile(file, new Set());
    if (v.errors.length) { problems += v.errors.length; v.errors.slice(0, 5).forEach((e) => console.error('SKIP-FILE-ERR', e)); console.error(`  ${f}: has errors; invalid items are skipped`); }
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const it of data.items || []) {
      if (rejected.has(it.id) || !SKILLS[it.skill] || seenIds.has(it.id)) continue;
      const bad = validateItemQuick(it);
      if (bad) continue;
      seenIds.add(it.id);
      const dim = SKILLS[it.skill].dim;
      const out = { ...it, src: 'a' };
      if (it.passage && data.passages?.[it.passage]) {
        const pid = `${f.replace('.json', '')}:${it.passage}`;
        byDim[dim].passages[pid] = data.passages[it.passage];
        out.passage = pid;
      }
      byDim[dim].items.push(out);
    }
  }
}
function validateItemQuick(it) {
  if (!Array.isArray(it.choices) || it.choices.length !== 4) return 'choices';
  if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer > 3) return 'answer';
  if (!Array.isArray(it.notes) || it.notes.length !== 4) return 'notes';
  if (new Set(it.choices.map((c) => (typeof c === 'string' ? c.trim() : c.svg))).size !== 4) return 'dup choices';
  return null;
}

// 2) generated
const allGens = { ...MATH_GENERATORS, ...QUANT_GENERATORS, ...NONVERBAL_GENERATORS };
let seed = 20261221;
for (const [skill, cfg] of Object.entries(allGens)) {
  seed += 7919;
  const R = makeR(seed);
  const items = produce(cfg.gen, { R, skill, count: cfg.count, range: cfg.range });
  const short = skill.split('.')[1];
  items.forEach((it, i) => {
    it.id = `g-${short}-${String(i + 1).padStart(4, '0')}`;
    it.src = 'g';
    if (seenIds.has(it.id) || rejected.has(it.id)) return;
    seenIds.add(it.id);
    byDim[SKILLS[skill].dim].items.push(it);
  });
}

// 3) write
const manifest = { generatedAt: new Date().toISOString().slice(0, 10), total: 0, dims: {}, skills: {} };
for (const dim of DIM_IDS) {
  const d = byDim[dim];
  // compact: drop empty tags
  d.items.forEach((it) => { if (!it.tags?.length) delete it.tags; });
  fs.writeFileSync(path.join(outDir, `${dim}.json`), JSON.stringify(d));
  manifest.dims[dim] = d.items.length; manifest.total += d.items.length;
  for (const it of d.items) {
    const s = (manifest.skills[it.skill] ||= { n: 0, diff: Array(11).fill(0) });
    s.n++; s.diff[it.diff]++;
  }
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest));
console.log('bank built:', JSON.stringify(manifest.dims), 'total', manifest.total);
const thin = Object.entries(SKILLS).filter(([id]) => (manifest.skills[id]?.n || 0) < 30).map(([id]) => `${id}(${manifest.skills[id]?.n || 0})`);
if (thin.length) console.warn('skills with <30 items:', thin.join(', '));
if (problems) console.warn(`${problems} validation errors in authored files (items were skipped where invalid)`);
