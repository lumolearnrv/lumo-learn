// Compares blind-solve answers (answersNN.json: id -> {a, flag}) with item keys.
// Usage: node scripts/audit-compare.mjs <auditDir>   -> writes src/data/audit-report.json
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2];
const auth = 'src/data/authored';
const key = {};
const keysFile = path.join(dir, 'keys.json');
if (fs.existsSync(keysFile)) { for (const [id, k] of Object.entries(JSON.parse(fs.readFileSync(keysFile, 'utf8')))) key[id] = { answer: k.answer }; }
else for (const f of fs.readdirSync(auth).filter((x) => x.endsWith('.json'))) for (const it of JSON.parse(fs.readFileSync(path.join(auth, f), 'utf8')).items) key[it.id] = it;
const ans = {};
for (const f of fs.readdirSync(dir).filter((x) => /^answers\d+\.json$/.test(x))) Object.assign(ans, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const mismatch = [], flagged = [], missing = [];
for (const id of Object.keys(key)) {
  const a = ans[id];
  if (!a) { missing.push(id); continue; }
  if (a.a !== key[id].answer) mismatch.push({ id, key: key[id].answer, blind: a.a, flag: a.flag || '' });
  else if (a.flag) flagged.push({ id, flag: a.flag });
}
const rep = { total: Object.keys(key).length, answered: Object.keys(ans).length, mismatch, flaggedMatch: flagged, missing };
fs.writeFileSync(fs.existsSync(keysFile) ? path.join(dir, 'audit-report.json') : 'src/data/audit-report.json', JSON.stringify(rep, null, 1));
console.log(`items ${rep.total}, answered ${rep.answered}, missing ${missing.length}, MISMATCH ${mismatch.length}, flagged-but-matched ${flagged.length}`);
for (const m of mismatch) console.log('MISMATCH', m.id, 'key', m.key, 'blind', m.blind, '|', m.flag);
for (const m of flagged) console.log('FLAG    ', m.id, '|', m.flag);
