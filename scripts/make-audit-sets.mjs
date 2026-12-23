// Prepares blind-solve audit sets for a grade bank.
// Usage: node scripts/make-audit-sets.mjs <outDir> [grade=3] [perSet=110] [genPerSkill=25]
// Writes <outDir>/setNN.json (items WITHOUT keys, with passages inlined) and <outDir>/keys.json (id -> answer).
// Then, after blind solvers write <outDir>/answersNN.json ({id: {a: 0-3, flag?: "..."}}), run:
//   node scripts/audit-compare.mjs <outDir>
import fs from 'node:fs'; import path from 'node:path';
const [out, grade = '3', perSet = '110', genPer = '25'] = process.argv.slice(2);
if (!out) { console.error('usage: make-audit-sets.mjs <outDir> [grade] [perSet] [genPerSkill]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const pre = Number(grade) === 3 ? 'g3-' : '';
const items = []; const passages = {};
for (const d of ['math', 'reading', 'science', 'reasoning']) {
  const j = JSON.parse(fs.readFileSync(`public/bank/${pre}${d}.json`, 'utf8'));
  Object.assign(passages, j.passages || {});
  items.push(...j.items);
}
// deterministic sample of generated items: every k-th per skill
const gen = {}; const authored = [];
for (const it of items) { if (it.src === 'g') (gen[it.skill] ||= []).push(it); else authored.push(it); }
const picked = [...authored];
for (const list of Object.values(gen)) { const k = Math.max(1, Math.floor(list.length / Number(genPer))); list.forEach((it, i) => { if (i % k === 0 && picked.filter((x) => x.skill === it.skill && x.src === 'g').length < Number(genPer)) picked.push(it); }); }
const usable = picked.filter((it) => it.choices.every((c) => typeof c === 'string'));
const keys = {}; usable.forEach((it) => { keys[it.id] = { answer: it.answer, skill: it.skill, diff: it.diff, src: it.src }; });
fs.writeFileSync(path.join(out, 'keys.json'), JSON.stringify(keys));
const n = Math.ceil(usable.length / Number(perSet));
for (let i = 0; i < n; i++) {
  const chunk = usable.slice(i * Number(perSet), (i + 1) * Number(perSet)).map((it) => ({ id: it.id, skill: it.skill, diff: it.diff, stem: it.stem, ...(it.passage ? { passage: passages[it.passage]?.text } : {}), choices: it.choices }));
  fs.writeFileSync(path.join(out, `set${String(i + 1).padStart(2, '0')}.json`), JSON.stringify(chunk, null, 1));
}
console.log(`audit sets: ${usable.length} items in ${n} sets (${authored.filter((x) => x.choices.every((c) => typeof c === 'string')).length} authored + generated sample); skipped ${picked.length - usable.length} picture items`);
