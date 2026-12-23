import { h, Fragment } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { getState, subscribe } from '../shared/store.js';
import { DIMENSIONS, DIM_IDS } from '../shared/taxonomy.js';

// ---------- hooks ----------
export function useStore() {
  const [s, set] = useState(getState());
  useEffect(() => subscribe((n) => set(n)), []);
  return s;
}

// who is signed in on this device (kept for the browser session only)
const AUTH_KEY = 'lumo:auth';
let auth = (() => { try { return JSON.parse(sessionStorage.getItem(AUTH_KEY)) || null; } catch { return null; } })();
const authSubs = new Set();
export const getAuth = () => auth;
export function setAuth(a) { auth = a; try { a ? sessionStorage.setItem(AUTH_KEY, JSON.stringify(a)) : sessionStorage.removeItem(AUTH_KEY); } catch { /* ignore */ } authSubs.forEach((f) => f(auth)); }
export function useAuth() { const [a, set] = useState(auth); useEffect(() => { authSubs.add(set); return () => authSubs.delete(set); }, []); return a; }

export function useRoute() {
  const read = () => (location.hash.replace(/^#/, '') || '/');
  const [r, set] = useState(read());
  useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}
export const go = (path) => { location.hash = path; };

// ---------- primitives ----------
export const Btn = ({ kind = 'primary', size = 'md', class: c = '', ...p }) => <button type="button" class={`btn btn-${kind} btn-${size} ${c}`} {...p} />;
export const Card = ({ class: c = '', children, ...p }) => <section class={`card ${c}`} {...p}>{children}</section>;
export const Pill = ({ children, tone = 'plain' }) => <span class={`pill pill-${tone}`}>{children}</span>;
export const Bar = ({ pct, color = 'var(--brand)', height = 10, label }) => (
  <div class="bar" style={{ height }} role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin="0" aria-valuemax="100" aria-label={label}>
    <div style={{ width: `${Math.max(0, Math.min(1, pct)) * 100}%`, background: color }} />
  </div>
);

export function Modal({ children, onClose, label }) {
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); const k = (e) => e.key === 'Escape' && onClose?.(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return (
    <div class="modal-back" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div class="modal" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>{children}</div>
    </div>
  );
}

export function PinPad({ title, sub, onSubmit, onCancel, len = 4, error }) {
  const [v, setV] = useState('');
  const push = (d) => { if (v.length >= len) return; const n = v + d; setV(n); if (n.length === len) { setTimeout(() => { onSubmit(n); setV(''); }, 120); } };
  useEffect(() => {
    const k = (e) => { if (/^\d$/.test(e.key)) push(e.key); else if (e.key === 'Backspace') setV((x) => x.slice(0, -1)); else if (e.key === 'Escape') onCancel?.(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  return (
    <div class="pin">
      <h2>{title}</h2>{sub && <p class="muted">{sub}</p>}
      <div class="pin-dots" aria-live="polite" aria-label={`${v.length} of ${len} digits`}>{Array.from({ length: len }, (_, i) => <i class={i < v.length ? 'on' : ''} />)}</div>
      {error && <p class="err" role="alert">{error}</p>}
      <div class="pin-grid">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button type="button" key={d} onClick={() => push(String(d))}>{d}</button>)}
        <button type="button" class="ghost" onClick={onCancel}>Back</button>
        <button type="button" onClick={() => push('0')}>0</button>
        <button type="button" class="ghost" onClick={() => setV((x) => x.slice(0, -1))} aria-label="Delete">⌫</button>
      </div>
    </div>
  );
}

// ---------- charts ----------
export function Radar({ values, max = 10 }) {
  const W = 380, H = 250, cx = W / 2, cy = H / 2, R = 78;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / DIM_IDS.length;
  const pts = DIM_IDS.map((d, i) => { const a = ang(i); const r = (Math.max(0.5, values[d] ?? 4) / max) * R; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, d]; });
  const ring = (f) => DIM_IDS.map((d, i) => `${cx + Math.cos(ang(i)) * R * f},${cy + Math.sin(ang(i)) * R * f}`).join(' ');
  return (
    <svg class="radar" viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 380, display: 'block', margin: '0 auto' }} role="img" aria-label={DIM_IDS.map((d) => `${DIMENSIONS[d].label} ${(values[d] ?? 4).toFixed(1)}`).join(', ')}>
      {[0.25, 0.5, 0.75, 1].map((f) => <polygon key={f} points={ring(f)} fill={f === 1 ? '#faf8ff' : 'none'} stroke="var(--line)" stroke-width="1" />)}
      {pts.map(([x, y, a, d]) => <line key={d} x1={cx} y1={cy} x2={cx + Math.cos(a) * R} y2={cy + Math.sin(a) * R} stroke="var(--line)" />)}
      <polygon points={pts.map((p) => `${p[0]},${p[1]}`).join(' ')} fill="rgba(109,40,217,.2)" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" />
      {pts.map(([x, y, a, d]) => {
        const lx = cx + Math.cos(a) * (R + 16), ly = cy + Math.sin(a) * (R + 16) + (Math.sin(a) > 0.5 ? 12 : Math.sin(a) < -0.5 ? -2 : 4);
        const anchor = Math.abs(Math.cos(a)) < 0.3 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
        return (
          <g key={d}>
            <circle cx={x} cy={y} r="5.5" fill={DIMENSIONS[d].color} stroke="#fff" stroke-width="2" />
            <text x={lx} y={ly} text-anchor={anchor} font-size="13" font-weight="800" fill="var(--ink)">{DIMENSIONS[d].icon} {DIMENSIONS[d].short}</text>
            <text x={lx} y={ly + 14} text-anchor={anchor} font-size="12" font-weight="700" fill={DIMENSIONS[d].color}>{(values[d] ?? 4).toFixed(1)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Bars({ data, height = 90, color = 'var(--brand)' }) {
  const mx = Math.max(1, ...data.map((d) => d.v));
  return (
    <div class="bars" style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${d.v}`).join(', ')}>
      {data.map((d) => <div class="bar-col" key={d.label}><div class="bar-fill" style={{ height: `${(d.v / mx) * 100}%`, background: d.v ? color : 'var(--line)' }} title={`${d.label}: ${d.v}`} /><span>{d.label}</span></div>)}
    </div>
  );
}

export const Coin = ({ n }) => <span class="coin-chip" title="Coins">🪙 <b>{n}</b></span>;
export const Logo = ({ size = 28 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a78bfa" /><stop offset="1" stop-color="#6d28d9" /></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#lg)" /><path d="M32 12 l5 13 l14 1 l-11 9 l4 14 l-12 -8 l-12 8 l4 -14 l-11 -9 l14 -1 z" fill="#fde047" stroke="#fff" stroke-width="2" stroke-linejoin="round" /></svg>
);
export const fmtDate = (k) => new Date(k + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export const Confetti = () => <div class="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 4.3) % 100}%`, animationDelay: `${(i % 8) * 0.12}s`, background: ['#f43f5e', '#f59e0b', '#22c55e', '#38bdf8', '#a78bfa'][i % 5] }} />)}</div>;
