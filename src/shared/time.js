// Local-date helpers. A tiny injectable clock keeps everything unit-testable.
let _now = () => new Date();
export const setClock = (fn) => { _now = fn || (() => new Date()); };
export const nowMs = () => _now().getTime();

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = _now()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
export const isWeekend = (k = dayKey()) => { const g = parseDay(k).getDay(); return g === 0 || g === 6; };
// Week starts Monday.
export const weekKey = (k = dayKey()) => { const d = parseDay(k); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return dayKey(d); };
