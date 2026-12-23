// Builds public/bank/{math,reading,science,reasoning}.json + manifest.json
//  - merges authored files in src/data/authored/*.json
//  - runs seeded generators (deterministic)
//  - drops anything listed in src/data/rejected.json (ids flagged by the blind-solve audit)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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

// one bank per grade: grade 4 (existing) and grade 3 (files/ids prefixed g3-)
const GRADES = [4, 3];
const byGrade = Object.fromEntries(GRADES.map((g) => [g, Object.fromEntries(DIM_IDS.map((d) => [d, { passages: {}, items: [] }]))]));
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
      const gr = f.startsWith('g3-') ? 3 : 4;
      const byDim = byGrade[gr];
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
const g3files = ['grade3-math-a.mjs', 'grade3-math-b.mjs'];
let GRADE3_MATH = {};
for (const f of g3files) {
  const fp = path.join(root, 'scripts/generators', f);
  if (!fs.existsSync(fp)) continue;
  const mod = await import(pathToFileURL(fp).href);
  Object.assign(GRADE3_MATH, mod.GRADE3_MATH_A || {}, mod.GRADE3_MATH_B || {});
}
// Grade 4 generators, as before. Grade 3: purpose-built math generators, plus the quant/nonverbal reasoning
// generators run at their easier levels and shifted up 2 steps (content that is "grade 4 level 1-6" is
// roughly "grade 3 level 3-8").
const G3_SHIFT = 2;
const runSet = (grade, gens, seed0, opts = {}) => {
  let seed = seed0;
  for (const [skill, cfg] of Object.entries(gens)) {
    seed += 7919;
    const R = makeR(seed);
    const range = opts.cap ? [cfg.range[0], Math.min(cfg.range[1], opts.cap)] : cfg.range;
    const count = Math.round(cfg.count * (opts.scale || 1));
    const items = produce(cfg.gen, { R, skill, count, range });
    const short = skill.split('.')[1];
    items.forEach((it, i) => {
      if (it.rationale.length < 20) it.rationale = 'Work it out step by step: ' + it.rationale;
      if (opts.shift) it.diff = Math.min(10, it.diff + opts.shift);
      it.id = `${grade === 3 ? 'g3g' : 'g'}-${short}-${String(i + 1).padStart(4, '0')}`;
      it.src = 'g';
      if (seenIds.has(it.id) || rejected.has(it.id)) return;
      seenIds.add(it.id);
      byGrade[grade][SKILLS[skill].dim].items.push(it);
    });
  }
};
runSet(4, { ...MATH_GENERATORS, ...QUANT_GENERATORS, ...NONVERBAL_GENERATORS }, 20261221);
runSet(3, GRADE3_MATH, 20261301);
runSet(3, { ...QUANT_GENERATORS, ...NONVERBAL_GENERATORS }, 20261401, { cap: 8, shift: G3_SHIFT, scale: 0.6 });

// 3) write
for (const gr of GRADES) {
  const byDim = byGrade[gr];
  const prefix = gr === 3 ? 'g3-' : '';
  const manifest = { grade: gr, generatedAt: new Date().toISOString().slice(0, 10), total: 0, dims: {}, skills: {} };
  for (const dim of DIM_IDS) {
    const d = byDim[dim];
    d.items.forEach((it) => { if (!it.tags?.length) delete it.tags; it.gr = undefined; delete it.gr; });
    fs.writeFileSync(path.join(outDir, `${prefix}${dim}.json`), JSON.stringify(d));
    manifest.dims[dim] = d.items.length; manifest.total += d.items.length;
    for (const it of d.items) {
      const s = (manifest.skills[it.skill] ||= { n: 0, diff: Array(11).fill(0) });
      s.n++; s.diff[it.diff]++;
    }
  }
  fs.writeFileSync(path.join(outDir, gr === 3 ? 'manifest-g3.json' : 'manifest.json'), JSON.stringify(manifest));
  console.log(`bank built (grade ${gr}):`, JSON.stringify(manifest.dims), 'total', manifest.total);
  const thin = Object.keys(SKILLS).filter((id) => (manifest.skills[id]?.n || 0) < 30).map((id) => `${id}(${manifest.skills[id]?.n || 0})`);
  if (thin.length) console.warn(`grade ${gr}: skills with <30 items:`, thin.join(', '));
}
if (problems) console.warn(`${problems} validation errors in authored files (items were skipped where invalid)`);
