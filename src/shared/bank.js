// Loads the pre-built question bank (public/bank/*.json). Cached by the service worker for offline use.
import { DIM_IDS } from './taxonomy.js';
import { indexBank } from './adaptive.js';

let _promise = null; let _index = null;
export const getIndex = () => _index;

export function loadBank(base = import.meta.env?.BASE_URL || '/') {
  if (_promise) return _promise;
  _promise = (async () => {
    const parts = await Promise.all(DIM_IDS.map(async (d) => {
      const res = await fetch(`${base}bank/${d}.json`, { cache: 'default' });
      if (!res.ok) throw new Error(`Could not load ${d} questions (${res.status})`);
      return [d, await res.json()];
    }));
    _index = indexBank(Object.fromEntries(parts));
    return _index;
  })().catch((e) => { _promise = null; throw e; });
  return _promise;
}
