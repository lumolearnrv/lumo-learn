// Loads the pre-built question bank (public/bank/*.json). Cached by the service worker for offline use.
// There is one bank per grade: grade 4 lives in math.json, reading.json, ...; grade 3 in g3-math.json, ...
import { DIM_IDS } from './taxonomy.js';
import { indexBank } from './adaptive.js';

export const GRADES = [3, 4];
export const DEFAULT_GRADE = 4;
const _promise = {}; const _index = {};
export const normGrade = (g) => (GRADES.includes(Number(g)) ? Number(g) : DEFAULT_GRADE);
export const getIndex = (grade = DEFAULT_GRADE) => _index[normGrade(grade)];
export const bankFile = (grade, dim) => (normGrade(grade) === 3 ? `g3-${dim}.json` : `${dim}.json`);

export function loadBank(grade = DEFAULT_GRADE, base = import.meta.env?.BASE_URL || '/') {
  const g = normGrade(grade);
  if (_promise[g]) return _promise[g];
  _promise[g] = (async () => {
    const parts = await Promise.all(DIM_IDS.map(async (d) => {
      const res = await fetch(`${base}bank/${bankFile(g, d)}`, { cache: 'default' });
      if (!res.ok) throw new Error(`Could not load ${d} questions (${res.status})`);
      return [d, await res.json()];
    }));
    _index[g] = indexBank(Object.fromEntries(parts));
    return _index[g];
  })().catch((e) => { delete _promise[g]; throw e; });
  return _promise[g];
}

/** Look up an item by id in whichever grade banks are loaded or needed (used for reported questions). */
export async function findItems(ids, grades = GRADES) {
  const idxs = await Promise.all(grades.map((g) => loadBank(g).catch(() => null)));
  return ids.map((id) => idxs.map((i) => i?.byId[id]).find(Boolean)).map((it, k) => (it ? { id: ids[k], item: it } : null)).filter(Boolean);
}
