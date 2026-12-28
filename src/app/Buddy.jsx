// Layered SVG buddy. Skeleton shared by all species so accessories line up everywhere:
//   head circle (100,86) r34 · body ellipse (100,140) rx38 ry32 · hat anchor y≈52 · hand anchor (150,140)
import { h } from 'preact';
import { FORMS } from '../shared/creature-data.js';

const col = (hue, s, l) => `hsl(${hue} ${s}% ${l}%)`;

function Eyes({ mood, dark }) {
  if (mood === 'sleep') return <g stroke={dark} strokeWidth="3" fill="none" strokeLinecap="round"><path d="M77 88 q9 7 18 0" /><path d="M105 88 q9 7 18 0" /></g>;
  const up = mood === 'think' ? -2.5 : 0;
  return (
    <g class="blink">
      <circle cx="86" cy="87" r="9" fill="#fff" /><circle cx="114" cy="87" r="9" fill="#fff" />
      <circle cx={87 + (mood === 'think' ? 1.5 : 0)} cy={88 + up} r="5.2" fill="#1f2937" /><circle cx={115 + (mood === 'think' ? 1.5 : 0)} cy={88 + up} r="5.2" fill="#1f2937" />
      <circle cx="89" cy={86 + up} r="1.8" fill="#fff" /><circle cx="117" cy={86 + up} r="1.8" fill="#fff" />
    </g>
  );
}
function Mouth({ mood, dark, y = 104 }) {
  if (mood === 'cheer') return <path d={`M90 ${y} q10 14 20 0 z`} fill="#7f1d1d" stroke={dark} strokeWidth="2" strokeLinejoin="round" />;
  if (mood === 'oops') return <path d={`M92 ${y + 5} q8 -6 16 0`} fill="none" stroke={dark} strokeWidth="2.5" strokeLinecap="round" />;
  if (mood === 'sleep') return <path d={`M95 ${y + 2} q5 3 10 0`} fill="none" stroke={dark} strokeWidth="2.5" strokeLinecap="round" />;
  return <path d={`M92 ${y} q8 8 16 0`} fill="none" stroke={dark} strokeWidth="2.5" strokeLinecap="round" />;
}
const Cheeks = ({ c }) => <g fill={c} opacity=".55"><ellipse cx="72" cy="100" rx="6" ry="4" /><ellipse cx="128" cy="100" rx="6" ry="4" /></g>;

// ---------- species bodies (return {back, body, head, front}) ----------
function drawSpecies(sp, st, C) {
  const { base, dark, light, belly } = C;
  const stroke = { stroke: dark, 'stroke-width': 2.5, 'stroke-linejoin': 'round' };
  const feet = <g fill={base} {...stroke}><ellipse cx="80" cy="172" rx="14" ry="8" /><ellipse cx="120" cy="172" rx="14" ry="8" /></g>;
  if (sp === 'fenn') {
    const earH = st === 1 ? 0 : st === 2 ? 6 : st === 3 ? 12 : 16;
    const tail = (flip) => (
      <g transform={flip ? 'translate(200 0) scale(-1 1)' : ''}>
        <path d={`M132 156 C 170 160, 186 120, ${st >= 2 ? 172 : 164} ${st >= 2 ? 96 : 110} C 160 128, 150 138, 138 138 Z`} fill={base} {...stroke} />
        <path d={`M${st >= 2 ? 172 : 164} ${st >= 2 ? 96 : 110} C 166 108, 158 114, 160 126 C 168 120, 176 112, ${st >= 2 ? 172 : 164} ${st >= 2 ? 96 : 110} Z`} fill="#fff" stroke={dark} stroke-width="1.5" />
      </g>
    );
    return {
      back: <g>{tail(false)}{st >= 3 && tail(true)}{st >= 4 && <g transform="translate(100 14) scale(.9) translate(-100 -14)">{tail(false)}</g>}</g>,
      body: <g><ellipse cx="100" cy="140" rx="38" ry="32" fill={base} {...stroke} /><ellipse cx="100" cy="148" rx="22" ry="22" fill={belly} />{feet}</g>,
      head: (
        <g>
          <path d={`M68 70 L${70 - earH / 2} ${38 - earH} L96 56 Z`} fill={base} {...stroke} /><path d={`M72 64 L${72 - earH / 4} ${46 - earH / 1.5} L88 58 Z`} fill={belly} />
          <path d={`M132 70 L${130 + earH / 2} ${38 - earH} L104 56 Z`} fill={base} {...stroke} /><path d={`M128 64 L${128 + earH / 4} ${46 - earH / 1.5} L112 58 Z`} fill={belly} />
          <circle cx="100" cy="86" r="34" fill={base} {...stroke} />
          {st >= 2 && <g fill={base} {...stroke}><path d="M68 96 l-12 4 l10 4 z" /><path d="M132 96 l12 4 l-10 4 z" /></g>}
          <ellipse cx="100" cy="100" rx="19" ry="13" fill={belly} /><ellipse cx="100" cy="94" rx="5" ry="3.4" fill="#1f2937" />
        </g>
      ),
      front: st >= 3 ? <path d="M82 120 l6 12 l6 -10 l6 12 l6 -12 l6 10 l6 -12" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" /> : null,
      mouthY: 104,
    };
  }
  if (sp === 'blob') {
    const crest = st >= 2 ? <g fill={light} {...stroke}><path d="M84 56 l5 -16 l7 14 z" /><path d="M96 52 l4 -22 l6 22 z" />{st >= 3 && <><path d="M106 54 l10 -16 l2 18 z" /><path d="M74 62 l-4 -14 l14 8 z" /></>}{st >= 4 && <><path d="M62 72 l-10 -12 l16 2 z" /><path d="M138 72 l10 -12 l-16 2 z" /></>}</g> : null;
    return {
      back: null,
      body: (
        <g>
          <path d="M54 130 C 52 70, 76 52, 100 52 C 124 52, 148 70, 146 130 C 146 160, 128 176, 100 176 C 72 176, 54 160, 54 130 Z" fill={base} {...stroke} />
          <path d="M70 150 C 76 166, 124 166, 130 150 C 124 140, 76 140, 70 150 Z" fill={belly} opacity=".85" />
          <ellipse cx="78" cy="72" rx="9" ry="5" fill="#fff" opacity=".4" transform="rotate(-30 78 72)" />
          {st >= 2 && <g fill={base} {...stroke}><circle cx="52" cy="138" r="10" /><circle cx="148" cy="138" r="10" /></g>}
          {st >= 3 && <path d="M100 134 l4 9 l10 1 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 l10 -1 z" fill="#fde047" stroke={dark} stroke-width="1.5" />}
        </g>
      ),
      head: crest,
      front: null,
      mouthY: 106,
    };
  }
  if (sp === 'hoot') {
    const wing = (flip) => (
      <g transform={flip ? 'translate(200 0) scale(-1 1)' : ''}>
        <path d={st >= 3 ? 'M64 118 C 30 108, 14 130, 22 160 C 40 168, 62 160, 66 146 Z' : 'M64 122 C 46 120, 38 138, 44 154 C 56 158, 66 150, 66 142 Z'} fill={light} {...stroke} />
        {st >= 3 && <path d="M30 140 l14 -2 M28 150 l16 -2" stroke={dark} stroke-width="2" stroke-linecap="round" />}
      </g>
    );
    return {
      back: null,
      body: (
        <g>
          <ellipse cx="100" cy="140" rx="38" ry="34" fill={base} {...stroke} />
          <ellipse cx="100" cy="146" rx="24" ry="24" fill={belly} />
          <path d="M88 136 q6 6 12 0 q6 6 12 0 M86 150 q7 6 14 0 q7 6 14 0" fill="none" stroke={light} stroke-width="2.5" stroke-linecap="round" />
          {wing(false)}{wing(true)}{feet}
        </g>
      ),
      head: (
        <g>
          <path d="M68 66 L60 38 L90 56 Z" fill={base} {...stroke} /><path d="M132 66 L140 38 L110 56 Z" fill={base} {...stroke} />
          <circle cx="100" cy="86" r="34" fill={base} {...stroke} />
          <circle cx="86" cy="87" r="15" fill={belly} opacity=".9" /><circle cx="114" cy="87" r="15" fill={belly} opacity=".9" />
          {st >= 4 && <g fill={light} stroke={dark} stroke-width="2"><path d="M62 62 L52 36 L80 54 Z" /><path d="M138 62 L148 36 L120 54 Z" /></g>}{st >= 2 && <g stroke={dark} stroke-width="3" stroke-linecap="round"><path d="M72 70 q10 -8 22 -2" fill="none" /><path d="M128 70 q-10 -8 -22 -2" fill="none" /></g>}
          <path d="M94 98 L106 98 L100 109 Z" fill="#f59e0b" stroke={dark} stroke-width="2" stroke-linejoin="round" />
        </g>
      ),
      front: null,
      mouthY: 200, // no mouth (beak instead)
      eyeBig: true,
    };
  }
  // drake
  const wingSize = st === 1 ? 0.7 : st === 2 ? 0.95 : st === 3 ? 1.25 : st === 4 ? 1.4 : 1.55;
  const wing = (flip) => (
    <g transform={`${flip ? 'translate(200 0) scale(-1 1) ' : ''}translate(60 118) scale(${wingSize}) translate(-60 -118)`}>
      <path d="M66 124 C 40 96, 20 96, 10 80 C 26 78, 28 92, 40 90 C 38 78, 48 74, 52 66 C 56 86, 66 96, 74 110 Z" fill={light} {...stroke} />
    </g>
  );
  return {
    back: <g>{wing(false)}{wing(true)}<path d="M130 160 C 170 168, 186 140, 176 118 C 172 134, 156 144, 134 144 Z" fill={base} {...stroke} />{st >= 2 && <g fill={light} {...stroke}><path d="M166 150 l8 -10 l2 12 z" /><path d="M176 134 l10 -6 l-2 12 z" /></g>}</g>,
    body: <g><ellipse cx="100" cy="140" rx="38" ry="32" fill={base} {...stroke} /><ellipse cx="100" cy="148" rx="22" ry="22" fill={belly} /><path d="M84 138 h32 M82 150 h36 M86 162 h28" stroke={light} stroke-width="2" opacity=".8" />{feet}</g>,
    head: (
      <g>
        <path d={`M78 58 L${st === 1 ? 72 : 68} ${st === 1 ? 42 : st === 2 ? 34 : st === 3 ? 26 : 20} L92 54 Z`} fill={light} {...stroke} /><path d={`M122 58 L${st === 1 ? 128 : 132} ${st === 1 ? 42 : st === 2 ? 34 : st === 3 ? 26 : 20} L108 54 Z`} fill={light} {...stroke} />
        <circle cx="100" cy="86" r="34" fill={base} {...stroke} />
        <ellipse cx="100" cy="102" rx="19" ry="12" fill={belly} /><circle cx="93" cy="98" r="2.2" fill={dark} /><circle cx="107" cy="98" r="2.2" fill={dark} />
        {st >= 3 && <path d="M100 52 l4 -10 l4 12 M92 54 l-4 -8 l-6 10" fill={light} stroke={dark} stroke-width="2" stroke-linejoin="round" />}
      </g>
    ),
    front: null,
    mouthY: 106,
  };
}

// ---------- form marks (stage 3 evolution branch) ----------
function FormMark({ form }) {
  if (!form) return null;
  const c = FORMS[form].color;
  if (form === 'math') return <g transform="translate(100 60)"><g fill={c} stroke="#1e3a8a" stroke-width="1.5"><circle r="8" /><path d="M-2 -12h4v4h-4z M-2 8h4v4h-4z M-12 -2h4v4h-4z M8 -2h4v4h-4z" /></g><circle r="3.2" fill="#fff" /></g>;
  if (form === 'reading') return <g transform="translate(100 128)"><path d="M-14 -8 q14 -6 14 2 q0 -8 14 -2 v16 q-14 -6 -14 2 q0 -8 -14 -2 z" fill="#fff" stroke={c} stroke-width="2.5" stroke-linejoin="round" /></g>;
  if (form === 'science') return <g transform="translate(100 62)" fill="none" stroke={c} stroke-width="2.5"><ellipse rx="13" ry="5" /><ellipse rx="13" ry="5" transform="rotate(60)" /><ellipse rx="13" ry="5" transform="rotate(120)" /><circle r="3" fill={c} stroke="none" /></g>;
  return <g transform="translate(100 62)"><path d="M0 -12 L9 -2 L0 12 L-9 -2 Z" fill={c} stroke="#4c1d95" stroke-width="1.8" stroke-linejoin="round" /><path d="M0 -12 L0 12 M-9 -2 L9 -2" stroke="#fff" stroke-width="1.2" opacity=".7" /></g>;
}

// ---------- accessories ----------
const A = {
  // hats
  cap: () => <g><path d="M70 66 C 72 40, 128 40, 130 66 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.5" stroke-linejoin="round" /><path d="M96 66 h46 q4 0 0 6 h-46 z" fill="#b91c1c" stroke="#7f1d1d" stroke-width="2" stroke-linejoin="round" /><circle cx="100" cy="44" r="3" fill="#7f1d1d" /></g>,
  beanie: () => <g><path d="M68 66 C 68 38, 132 38, 132 66 Z" fill="#38bdf8" stroke="#075985" stroke-width="2.5" stroke-linejoin="round" /><rect x="66" y="60" width="68" height="10" rx="5" fill="#0ea5e9" stroke="#075985" stroke-width="2" /><circle cx="100" cy="38" r="7" fill="#fff" stroke="#075985" stroke-width="2" /></g>,
  party: () => <g transform="rotate(-8 100 60)"><path d="M82 64 L100 22 L118 64 Z" fill="#f472b6" stroke="#9d174d" stroke-width="2.5" stroke-linejoin="round" /><path d="M88 52 h24 M92 40 h16" stroke="#fde047" stroke-width="3" /><circle cx="100" cy="22" r="5" fill="#fde047" stroke="#9d174d" stroke-width="1.5" /></g>,
  wizard: () => <g><path d="M72 66 L100 6 L128 66 Z" fill="#7c3aed" stroke="#3b0764" stroke-width="2.5" stroke-linejoin="round" /><ellipse cx="100" cy="66" rx="38" ry="7" fill="#6d28d9" stroke="#3b0764" stroke-width="2.5" /><path d="M96 38 l2 5 l5 .5 l-4 3.5 l1 5 l-4 -3 l-5 3 l1 -5 l-4 -3.5 l5 -.5 z" fill="#fde047" /></g>,
  crown: () => <g><path d="M70 66 L72 36 L86 52 L100 30 L114 52 L128 36 L130 66 Z" fill="#fbbf24" stroke="#92400e" stroke-width="2.5" stroke-linejoin="round" /><circle cx="100" cy="46" r="4" fill="#ef4444" /><circle cx="80" cy="56" r="3" fill="#38bdf8" /><circle cx="120" cy="56" r="3" fill="#38bdf8" /></g>,
  grad: () => <g><path d="M100 36 L148 52 L100 68 L52 52 Z" fill="#1f2937" stroke="#030712" stroke-width="2" stroke-linejoin="round" /><path d="M76 60 v12 q24 10 48 0 v-12" fill="#374151" stroke="#030712" stroke-width="2" /><path d="M146 54 v18" stroke="#fbbf24" stroke-width="3" /><circle cx="146" cy="74" r="3.5" fill="#fbbf24" /></g>,
  halo: () => <g><ellipse cx="100" cy="42" rx="26" ry="7" fill="none" stroke="#fde047" stroke-width="5" /><ellipse cx="100" cy="42" rx="26" ry="7" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7" /></g>,
  // face
  glasses: () => <g fill="rgba(186,230,253,.35)" stroke="#1f2937" stroke-width="3"><circle cx="86" cy="87" r="13" /><circle cx="114" cy="87" r="13" /><path d="M99 87 h2 M73 85 l-8 -3 M127 85 l8 -3" fill="none" stroke-linecap="round" /></g>,
  shades: () => <g stroke="#111827" stroke-width="2.5" stroke-linejoin="round"><path d="M72 80 h28 l-3 14 q-8 8 -18 0 z" fill="#1f2937" /><path d="M100 80 h28 l-7 14 q-10 8 -18 0 z" fill="#1f2937" /><path d="M100 84 h0" /><path d="M86 82 l1.6 3.4 l3.6 .4 l-2.7 2.4 l.8 3.6 l-3.3 -1.9 l-3.3 1.9 l.8 -3.6 l-2.7 -2.4 l3.6 -.4 z" fill="#fde047" stroke="none" transform="translate(0 0) scale(.9) translate(9 8)" /></g>,
  goggles: () => <g><path d="M70 82 q30 -10 60 0" fill="none" stroke="#475569" stroke-width="7" stroke-linecap="round" /><circle cx="86" cy="87" r="12" fill="rgba(134,239,172,.4)" stroke="#16a34a" stroke-width="4" /><circle cx="114" cy="87" r="12" fill="rgba(134,239,172,.4)" stroke="#16a34a" stroke-width="4" /></g>,
  // neck
  scarf: () => <g><path d="M70 118 q30 14 60 0 l2 12 q-32 16 -64 0 z" fill="#f43f5e" stroke="#881337" stroke-width="2.5" stroke-linejoin="round" /><path d="M118 126 l8 26 l-12 2 l-4 -22 z" fill="#fb7185" stroke="#881337" stroke-width="2.5" stroke-linejoin="round" /></g>,
  bowtie: () => <g stroke="#7f1d1d" stroke-width="2.5" stroke-linejoin="round"><path d="M100 124 L80 114 L80 134 Z" fill="#ef4444" /><path d="M100 124 L120 114 L120 134 Z" fill="#ef4444" /><circle cx="100" cy="124" r="5" fill="#b91c1c" /></g>,
  medal: () => <g><path d="M88 116 l12 22 l12 -22" fill="none" stroke="#3b82f6" stroke-width="5" /><circle cx="100" cy="146" r="11" fill="#fbbf24" stroke="#92400e" stroke-width="2.5" /><path d="M100 139 l2.4 4.8 l5.2 .8 l-3.8 3.6 l.9 5.2 l-4.7 -2.5 l-4.7 2.5 l.9 -5.2 l-3.8 -3.6 l5.2 -.8 z" fill="#fff7ed" /></g>,
  // back (drawn behind)
  cape: () => <path d="M72 116 C 50 150, 52 176, 60 184 L140 184 C 148 176, 150 150, 128 116 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.5" stroke-linejoin="round" />,
  backpack: () => <g><rect x="122" y="116" width="30" height="46" rx="10" fill="#f59e0b" stroke="#92400e" stroke-width="2.5" /><rect x="127" y="140" width="20" height="14" rx="4" fill="#fbbf24" stroke="#92400e" stroke-width="2" /></g>,
  wings: () => <g fill="rgba(196,181,253,.75)" stroke="#6d28d9" stroke-width="2.5" stroke-linejoin="round"><path d="M70 124 C 30 84, 14 112, 30 138 C 44 146, 62 140, 70 132 Z" /><path d="M130 124 C 170 84, 186 112, 170 138 C 156 146, 138 140, 130 132 Z" /></g>,
  // hand (right side of the picture)
  book: () => <g transform="translate(150 146) rotate(-10)"><path d="M-16 -12 q16 -8 16 2 q0 -10 16 -2 v26 q-16 -8 -16 2 q0 -10 -16 -2 z" fill="#fff" stroke="#047857" stroke-width="3" stroke-linejoin="round" /><path d="M0 -10 v26" stroke="#047857" stroke-width="2" /></g>,
  wand: () => <g transform="translate(152 142) rotate(30)"><rect x="-3" y="-26" width="6" height="52" rx="3" fill="#92400e" stroke="#451a03" stroke-width="2" /><path d="M0 -42 l5 10 l11 1 l-8 7 l3 11 l-11 -6 l-11 6 l3 -11 l-8 -7 l11 -1 z" fill="#fde047" stroke="#a16207" stroke-width="2" stroke-linejoin="round" /></g>,
  telescope: () => <g transform="translate(150 140) rotate(-35)"><rect x="-26" y="-6" width="30" height="12" rx="4" fill="#0ea5e9" stroke="#075985" stroke-width="2.5" /><rect x="2" y="-9" width="26" height="18" rx="4" fill="#38bdf8" stroke="#075985" stroke-width="2.5" /><rect x="-30" y="-8" width="6" height="16" rx="2" fill="#fbbf24" stroke="#92400e" stroke-width="2" /></g>,
  flask: () => <g transform="translate(152 146)"><path d="M-6 -22 h12 v14 l12 24 q3 8 -5 8 h-26 q-8 0 -5 -8 l12 -24 z" fill="rgba(125,211,252,.55)" stroke="#0369a1" stroke-width="3" stroke-linejoin="round" /><path d="M-14 8 h28" stroke="#22c55e" stroke-width="7" opacity=".8" /><circle cx="-2" cy="2" r="2.5" fill="#fff" /><circle cx="5" cy="-4" r="2" fill="#fff" /></g>,
  trophy: () => <g transform="translate(152 146)"><path d="M-12 -18 h24 v10 q0 14 -12 16 q-12 -2 -12 -16 z" fill="#fbbf24" stroke="#92400e" stroke-width="2.5" stroke-linejoin="round" /><path d="M-12 -14 h-8 q0 12 8 12 M12 -14 h8 q0 12 -8 12" fill="none" stroke="#92400e" stroke-width="2.5" /><rect x="-3" y="8" width="6" height="8" fill="#f59e0b" stroke="#92400e" stroke-width="2" /><rect x="-10" y="16" width="20" height="6" rx="2" fill="#92400e" /></g>,
};
const BG = {
  meadow: () => <g><rect width="200" height="200" fill="#dbeafe" /><circle cx="160" cy="38" r="16" fill="#fde047" /><path d="M0 160 q50 -22 100 -4 q50 -18 100 4 v40 h-200 z" fill="#86efac" /><path d="M0 178 q60 -16 110 0 q50 -10 90 2 v20 h-200 z" fill="#4ade80" /></g>,
  sunset: () => <g><defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c3aed" /><stop offset=".55" stop-color="#fb7185" /><stop offset="1" stop-color="#fdba74" /></linearGradient></defs><rect width="200" height="200" fill="url(#gs)" /><circle cx="100" cy="150" r="30" fill="#fde68a" /><rect y="162" width="200" height="38" fill="#0ea5e9" /><path d="M20 170 h160 M40 180 h120" stroke="#fff" stroke-width="2" opacity=".5" /></g>,
  ocean: () => <g><defs><linearGradient id="go" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8" /><stop offset="1" stop-color="#1e3a8a" /></linearGradient></defs><rect width="200" height="200" fill="url(#go)" /><g fill="#fff" opacity=".6"><circle cx="30" cy="40" r="5" /><circle cx="44" cy="70" r="3" /><circle cx="168" cy="52" r="6" /><circle cx="150" cy="100" r="3" /></g><path d="M0 186 q20 -22 40 0 q20 -26 40 0 q20 -20 40 0 q20 -24 40 0 q20 -18 40 0 v14 h-200 z" fill="#065f46" opacity=".75" /></g>,
  night: () => <g><rect width="200" height="200" fill="#1e1b4b" /><g fill="#fde047"><circle cx="30" cy="30" r="2" /><circle cx="170" cy="24" r="2.4" /><circle cx="150" cy="70" r="1.6" /><circle cx="48" cy="86" r="1.8" /><circle cx="180" cy="120" r="2" /></g><circle cx="156" cy="40" r="14" fill="#fef9c3" /><circle cx="162" cy="36" r="12" fill="#1e1b4b" /><path d="M0 176 q60 -14 110 0 q50 -10 90 2 v22 h-200 z" fill="#312e81" /></g>,
  space: () => <g><rect width="200" height="200" fill="#0b1026" /><g fill="#fff"><circle cx="24" cy="30" r="1.5" /><circle cx="70" cy="18" r="1.2" /><circle cx="176" cy="46" r="1.8" /><circle cx="150" cy="110" r="1.3" /><circle cx="20" cy="120" r="1.6" /><circle cx="112" cy="30" r="1.1" /></g><circle cx="160" cy="150" r="22" fill="#f97316" /><ellipse cx="160" cy="150" rx="34" ry="8" fill="none" stroke="#fde047" stroke-width="3" transform="rotate(-20 160 150)" /><circle cx="38" cy="168" r="10" fill="#38bdf8" /></g>,
};
const AURA = {
  sparkles: () => <g fill="#fde047" stroke="#f59e0b" stroke-width="1" class="twinkle"><path d="M30 60 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" /><path d="M170 100 l2.4 6 l6 2.4 l-6 2.4 l-2.4 6 l-2.4 -6 l-6 -2.4 l6 -2.4 z" /><path d="M160 30 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" /><path d="M40 150 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" /></g>,
  hearts: () => <g fill="#fb7185" class="twinkle"><path d="M34 70 c-6 -8 -16 0 -8 8 l8 8 l8 -8 c8 -8 -2 -16 -8 -8 z" /><path d="M168 54 c-5 -6 -13 0 -6 6 l6 6 l6 -6 c6 -6 -1 -12 -6 -6 z" /><path d="M162 126 c-5 -6 -13 0 -6 6 l6 6 l6 -6 c6 -6 -1 -12 -6 -6 z" /></g>,
  rainbow: () => <g fill="none" stroke-width="5" opacity=".85"><path d="M22 150 A78 78 0 0 1 178 150" stroke="#ef4444" /><path d="M30 150 A70 70 0 0 1 170 150" stroke="#f59e0b" /><path d="M38 150 A62 62 0 0 1 162 150" stroke="#22c55e" /><path d="M46 150 A54 54 0 0 1 154 150" stroke="#3b82f6" /></g>,
};

// ---------- v0.6 accessories ----------
Object.assign(A, {
  // hats
  chef: () => <g stroke="#9ca3af" stroke-width="2.5" stroke-linejoin="round"><rect x="74" y="56" width="52" height="12" rx="3" fill="#f8fafc" /><circle cx="82" cy="46" r="14" fill="#fff" /><circle cx="100" cy="38" r="16" fill="#fff" /><circle cx="118" cy="46" r="14" fill="#fff" /></g>,
  cowboy: () => <g stroke="#78350f" stroke-width="2.5" stroke-linejoin="round"><path d="M54 66 q46 14 92 0 q-6 -8 -16 -8 q-4 -22 -30 -22 q-26 0 -30 22 q-10 0 -16 8 z" fill="#d97706" /><path d="M76 56 q24 6 48 0" fill="none" stroke="#7c2d12" stroke-width="4" /></g>,
  propeller: () => <g stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"><path d="M70 66 C 72 44, 128 44, 130 66 Z" fill="#facc15" /><path d="M100 46 v-8" /><path d="M78 36 q22 -8 22 2 q0 6 -22 -2 z M122 36 q-22 -8 -22 2 q0 6 22 -2 z" fill="#ef4444" /><circle cx="100" cy="38" r="3" fill="#1e3a8a" /></g>,
  flowers: () => <g stroke="#9d174d" stroke-width="1.6"><path d="M66 62 q34 -22 68 0" fill="none" stroke="#16a34a" stroke-width="5" /><circle cx="72" cy="56" r="7" fill="#f472b6" /><circle cx="90" cy="46" r="7" fill="#fde047" /><circle cx="110" cy="46" r="7" fill="#f472b6" /><circle cx="128" cy="56" r="7" fill="#fde047" /><circle cx="100" cy="42" r="6" fill="#fb7185" /></g>,
  pirate: () => <g stroke="#111827" stroke-width="2.5" stroke-linejoin="round"><path d="M58 64 Q100 8 142 64 Q100 52 58 64 Z" fill="#1f2937" /><circle cx="100" cy="42" r="6" fill="#f8fafc" /><path d="M95 46 l10 6 M105 46 l-10 6" stroke="#111827" stroke-width="2" /></g>,
  tophat: () => <g stroke="#030712" stroke-width="2.5" stroke-linejoin="round"><rect x="76" y="24" width="48" height="42" rx="4" fill="#1f2937" /><rect x="60" y="62" width="80" height="9" rx="4" fill="#111827" /><rect x="76" y="52" width="48" height="8" fill="#dc2626" /></g>,
  knight: () => <g stroke="#334155" stroke-width="2.5" stroke-linejoin="round"><path d="M68 76 C 66 36, 134 36, 132 76 L120 76 L120 66 L80 66 L80 76 Z" fill="#cbd5e1" /><path d="M82 66 h36" stroke="#475569" stroke-width="3" /><path d="M100 36 q-4 -14 8 -14 q-2 8 4 14" fill="#ef4444" stroke="#7f1d1d" /></g>,
  astro: () => <g><circle cx="100" cy="82" r="44" fill="rgba(186,230,253,.28)" stroke="#e2e8f0" stroke-width="7" /><path d="M72 62 q14 -14 34 -12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8" /><rect x="86" y="122" width="28" height="9" rx="4" fill="#cbd5e1" stroke="#64748b" stroke-width="2" /></g>,
  // face
  moustache: () => <path d="M100 100 q-8 -8 -20 -2 q-8 4 -4 10 q8 -6 24 -2 q16 -4 24 2 q4 -6 -4 -10 q-12 -6 -20 2 z" fill="#451a03" stroke="#1c0a02" stroke-width="2" stroke-linejoin="round" />,
  clownnose: () => <g><circle cx="100" cy="96" r="8" fill="#ef4444" stroke="#7f1d1d" stroke-width="2" /><circle cx="97" cy="93" r="2.4" fill="#fff" opacity=".8" /></g>,
  glasses3d: () => <g stroke="#111827" stroke-width="2.5" stroke-linejoin="round"><rect x="70" y="76" width="27" height="22" rx="4" fill="rgba(239,68,68,.55)" /><rect x="103" y="76" width="27" height="22" rx="4" fill="rgba(59,130,246,.55)" /><path d="M97 86 h6 M70 82 l-6 -3 M130 82 l6 -3" fill="none" stroke-linecap="round" /></g>,
  heartglasses: () => <g stroke="#9d174d" stroke-width="2.5" stroke-linejoin="round" fill="rgba(251,113,133,.45)"><path d="M86 98 c-14 -8 -16 -22 -6 -22 c4 0 6 3 6 5 c0 -2 2 -5 6 -5 c10 0 8 14 -6 22 z" /><path d="M114 98 c-14 -8 -16 -22 -6 -22 c4 0 6 3 6 5 c0 -2 2 -5 6 -5 c10 0 8 14 -6 22 z" /><path d="M96 84 h8" fill="none" /></g>,
  monocle: () => <g><circle cx="114" cy="87" r="13" fill="rgba(186,230,253,.3)" stroke="#a16207" stroke-width="3.5" /><path d="M126 94 q8 20 4 34" fill="none" stroke="#a16207" stroke-width="2" /></g>,
  facepaint: () => <g><path d="M70 98 l2.6 5.2 l5.8 .8 l-4.2 4 l1 5.8 l-5.2 -2.8 l-5.2 2.8 l1 -5.8 l-4.2 -4 l5.8 -.8 z" fill="#38bdf8" stroke="#075985" stroke-width="1.4" transform="scale(.8) translate(18 28)" /><path d="M128 100 l2 4 l4.4 .6 l-3.2 3 l.8 4.4 l-4 -2.1 l-4 2.1 l.8 -4.4 l-3.2 -3 l4.4 -.6 z" fill="#fde047" stroke="#a16207" stroke-width="1.2" /></g>,
  // neck
  bandana: () => <g stroke="#7f1d1d" stroke-width="2.5" stroke-linejoin="round"><path d="M68 116 q32 16 64 0 l-32 28 z" fill="#ef4444" /><circle cx="96" cy="124" r="2" fill="#fff" /><circle cx="106" cy="128" r="2" fill="#fff" /><circle cx="100" cy="135" r="2" fill="#fff" /></g>,
  bell: () => <g><path d="M72 118 q28 12 56 0" fill="none" stroke="#dc2626" stroke-width="5" stroke-linecap="round" /><circle cx="100" cy="134" r="8" fill="#fbbf24" stroke="#92400e" stroke-width="2.5" /><path d="M100 138 v4" stroke="#92400e" stroke-width="2.5" /></g>,
  lei: () => <g stroke="#9d174d" stroke-width="1.4">{[[72,122,'#f472b6'],[82,130,'#fde047'],[94,135,'#fb923c'],[106,135,'#f472b6'],[118,130,'#fde047'],[128,122,'#fb923c']].map(([x,y,c],i)=><circle key={i} cx={x} cy={y} r="6.5" fill={c} />)}</g>,
  tie: () => <g stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"><path d="M94 122 h12 l-3 8 l6 20 l-9 6 l-9 -6 l6 -20 z" fill="#3b82f6" /><path d="M91 120 h18" stroke-width="4" stroke-linecap="round" /></g>,
  pearls: () => <g fill="#fff7ed" stroke="#d6d3d1" stroke-width="1.4">{[[72,120],[79,127],[88,132],[100,134],[112,132],[121,127],[128,120]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4.6" />)}</g>,
  beads: () => <g stroke="#1f2937" stroke-width="1.2">{[[72,120,'#ef4444'],[80,128,'#f59e0b'],[90,133,'#22c55e'],[100,135,'#3b82f6'],[110,133,'#8b5cf6'],[120,128,'#ef4444'],[128,120,'#f59e0b']].map(([x,y,c],i)=><circle key={i} cx={x} cy={y} r="5" fill={c} />)}</g>,
  // back (drawn behind the body)
  shell: () => <g stroke="#14532d" stroke-width="2.5" stroke-linejoin="round"><ellipse cx="100" cy="146" rx="50" ry="40" fill="#16a34a" /><path d="M100 108 v76 M66 126 h68 M62 150 h76" fill="none" stroke="#14532d" stroke-width="2" /></g>,
  cape2: () => <path d="M72 116 C 50 150, 52 176, 60 184 L140 184 C 148 176, 150 150, 128 116 Z" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round" />,
  bflywings: () => <g stroke="#7e22ce" stroke-width="2.5" stroke-linejoin="round"><path d="M70 120 C 20 76, 8 124, 40 140 C 24 150, 38 172, 66 148 Z" fill="rgba(251,146,60,.8)" /><path d="M130 120 C 180 76, 192 124, 160 140 C 176 150, 162 172, 134 148 Z" fill="rgba(251,146,60,.8)" /><circle cx="36" cy="112" r="6" fill="#fde047" /><circle cx="164" cy="112" r="6" fill="#fde047" /></g>,
  jetpack: () => <g stroke="#334155" stroke-width="2.5" stroke-linejoin="round"><rect x="44" y="112" width="24" height="52" rx="10" fill="#94a3b8" /><rect x="132" y="112" width="24" height="52" rx="10" fill="#94a3b8" /><path d="M48 166 q8 24 16 0 M136 166 q8 24 16 0" fill="#f97316" stroke="#9a3412" /></g>,
  dragonwings: () => <g stroke="#7f1d1d" stroke-width="2.5" stroke-linejoin="round" fill="rgba(251,191,36,.85)"><path d="M70 124 C 36 84, 10 96, 6 70 C 26 72, 30 84, 42 82 C 40 70, 50 66, 56 58 C 58 80, 68 96, 76 110 Z" /><path d="M130 124 C 164 84, 190 96, 194 70 C 174 72, 170 84, 158 82 C 160 70, 150 66, 144 58 C 142 80, 132 96, 124 110 Z" /></g>,
  // hand
  umbrella: () => <g transform="translate(152 140) rotate(12)"><path d="M0 -4 v34" stroke="#7c2d12" stroke-width="3.5" stroke-linecap="round" /><path d="M-26 -4 Q0 -40 26 -4 Q13 -10 0 -4 Q-13 -10 -26 -4 Z" fill="#38bdf8" stroke="#075985" stroke-width="2.5" stroke-linejoin="round" /></g>,
  icecream: () => <g transform="translate(152 142)"><path d="M-9 0 h18 l-9 28 z" fill="#d97706" stroke="#78350f" stroke-width="2.5" stroke-linejoin="round" /><circle cx="0" cy="-6" r="11" fill="#f9a8d4" stroke="#9d174d" stroke-width="2.5" /><circle cx="-4" cy="-18" r="7" fill="#fef3c7" stroke="#b45309" stroke-width="2" /></g>,
  balloon: () => <g transform="translate(152 140)"><path d="M0 8 q-4 18 2 34" fill="none" stroke="#6b7280" stroke-width="1.6" /><ellipse cx="2" cy="-12" rx="13" ry="16" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.5" /><path d="M-1 4 l3 5 l-6 0 z" fill="#b91c1c" /><ellipse cx="-3" cy="-18" rx="3" ry="5" fill="#fff" opacity=".5" /></g>,
  ball: () => <g transform="translate(152 150)"><circle r="14" fill="#fff" stroke="#111827" stroke-width="2.5" /><path d="M0 -5 l6 4 l-2 7 h-8 l-2 -7 z" fill="#111827" /><path d="M0 -5 v-9 M6 -1 l9 -3 M4 6 l5 8 M-4 6 l-5 8 M-6 -1 l-9 -3" stroke="#111827" stroke-width="2" /></g>,
  brush: () => <g transform="translate(152 142) rotate(28)"><rect x="-3" y="-4" width="6" height="42" rx="3" fill="#b45309" stroke="#451a03" stroke-width="2" /><rect x="-4" y="-10" width="8" height="8" fill="#9ca3af" stroke="#4b5563" stroke-width="1.5" /><path d="M-5 -10 q5 -22 10 0 z" fill="#ec4899" stroke="#9d174d" stroke-width="2" /></g>,
  magnifier: () => <g transform="translate(150 146) rotate(-30)"><circle cx="0" cy="-12" r="14" fill="rgba(186,230,253,.4)" stroke="#92400e" stroke-width="4" /><rect x="-3" y="2" width="6" height="26" rx="3" fill="#78350f" stroke="#451a03" stroke-width="2" /><path d="M-8 -18 q4 -6 10 -4" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" /></g>,
  lantern: () => <g transform="translate(152 142)"><path d="M0 -26 v8" stroke="#6b7280" stroke-width="2.5" /><rect x="-9" y="-20" width="18" height="6" rx="2" fill="#92400e" /><rect x="-9" y="-14" width="18" height="24" rx="5" fill="rgba(253,224,71,.85)" stroke="#a16207" stroke-width="2.5" /><rect x="-9" y="8" width="18" height="5" rx="2" fill="#92400e" /><circle cx="0" cy="-2" r="4" fill="#fff" opacity=".8" /></g>,
  flag: () => <g transform="translate(152 146)"><rect x="-2" y="-34" width="4" height="62" rx="2" fill="#78350f" /><path d="M2 -34 h26 l-8 10 l8 10 h-26 z" fill="#22c55e" stroke="#14532d" stroke-width="2.5" stroke-linejoin="round" /></g>,
});
Object.assign(BG, {
  snow: () => <g><defs><linearGradient id="gsn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bae6fd" /><stop offset="1" stop-color="#e0f2fe" /></linearGradient></defs><rect width="200" height="200" fill="url(#gsn)" /><path d="M0 150 L50 100 L100 150 Z M60 160 L120 96 L180 160 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" /><path d="M0 172 q60 -18 110 -2 q50 -14 90 2 v28 h-200 z" fill="#fff" /></g>,
  mountain: () => <g><rect width="200" height="200" fill="#bfdbfe" /><circle cx="40" cy="40" r="14" fill="#fde68a" /><path d="M-10 170 L60 70 L110 140 L140 100 L210 170 Z" fill="#64748b" /><path d="M60 70 l-14 22 l10 -4 l8 8 l8 -10 l10 6 z" fill="#f8fafc" /><path d="M0 176 q60 -14 110 0 q50 -10 90 2 v22 h-200 z" fill="#4ade80" /></g>,
  desert: () => <g><defs><linearGradient id="gde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fed7aa" /><stop offset="1" stop-color="#fde68a" /></linearGradient></defs><rect width="200" height="200" fill="url(#gde)" /><circle cx="150" cy="44" r="20" fill="#fb923c" /><path d="M0 150 q50 -30 110 0 q50 20 90 -10 v70 h-200 z" fill="#fbbf24" /><path d="M0 180 q60 -26 120 0 q50 12 80 -6 v26 h-200 z" fill="#f59e0b" /><path d="M30 150 v-26 M30 138 h-8 v-10 M30 134 h8 v-8" stroke="#15803d" stroke-width="5" stroke-linecap="round" fill="none" /></g>,
  jungle: () => <g><rect width="200" height="200" fill="#bbf7d0" /><path d="M0 0 h200 v40 q-30 20 -60 4 q-40 20 -70 0 q-40 16 -70 -2 z" fill="#15803d" /><path d="M20 0 q-6 60 10 90 M170 0 q8 70 -8 100" stroke="#166534" stroke-width="6" fill="none" /><path d="M0 170 q60 -22 110 0 q50 -14 90 0 v30 h-200 z" fill="#16a34a" /><circle cx="150" cy="60" r="9" fill="#f43f5e" /><circle cx="52" cy="76" r="7" fill="#fde047" /></g>,
  city: () => <g><defs><linearGradient id="gci" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#312e81" /><stop offset="1" stop-color="#7c3aed" /></linearGradient></defs><rect width="200" height="200" fill="url(#gci)" /><g fill="#1e1b4b"><rect x="8" y="110" width="30" height="80" /><rect x="44" y="80" width="26" height="110" /><rect x="76" y="120" width="34" height="70" /><rect x="116" y="70" width="28" height="120" /><rect x="150" y="104" width="40" height="86" /></g><g fill="#fde047"><rect x="14" y="120" width="5" height="6" /><rect x="26" y="136" width="5" height="6" /><rect x="52" y="92" width="5" height="6" /><rect x="52" y="114" width="5" height="6" /><rect x="124" y="84" width="5" height="6" /><rect x="132" y="108" width="5" height="6" /><rect x="160" y="118" width="5" height="6" /><rect x="84" y="136" width="5" height="6" /></g><circle cx="170" cy="36" r="10" fill="#fef9c3" /></g>,
  castle: () => <g><rect width="200" height="200" fill="#c7d2fe" /><path d="M0 176 q60 -30 120 -6 q50 -10 80 4 v26 h-200 z" fill="#86efac" /><g fill="#94a3b8" stroke="#475569" stroke-width="2.5"><rect x="64" y="84" width="72" height="80" /><rect x="52" y="64" width="26" height="100" /><rect x="122" y="64" width="26" height="100" /><path d="M52 64 l13 -20 l13 20 z M122 64 l13 -20 l13 20 z" fill="#dc2626" /><path d="M88 164 v-28 q12 -14 24 0 v28 z" fill="#78350f" /></g><path d="M100 84 v-30 l16 7 l-16 7" fill="#fbbf24" stroke="#92400e" stroke-width="1.6" /></g>,
  volcano: () => <g><defs><linearGradient id="gvo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdba74" /><stop offset="1" stop-color="#fecaca" /></linearGradient></defs><rect width="200" height="200" fill="url(#gvo)" /><path d="M20 172 L84 74 L116 74 L180 172 Z" fill="#78350f" stroke="#451a03" stroke-width="2.5" /><path d="M84 74 q16 -10 32 0 q-4 -6 -16 -4 q-12 -2 -16 4 z" fill="#ef4444" /><path d="M96 72 q-6 -16 0 -28 q6 -12 14 -22 q0 18 -4 28 q-2 12 -10 22 z" fill="#fb923c" opacity=".85" /><rect y="172" width="200" height="28" fill="#0ea5e9" /></g>,
  library: () => <g><rect width="200" height="200" fill="#fef3c7" /><g stroke="#78350f" stroke-width="2.5"><rect x="0" y="40" width="200" height="8" fill="#b45309" /><rect x="0" y="104" width="200" height="8" fill="#b45309" /><rect x="0" y="168" width="200" height="10" fill="#b45309" /></g>{[[8,'#ef4444'],[22,'#3b82f6'],[34,'#22c55e'],[50,'#f59e0b'],[64,'#8b5cf6'],[150,'#0ea5e9'],[166,'#ef4444'],[180,'#22c55e']].map(([x,c],i)=><rect key={i} x={x} y={i%2?66:70} width="12" height={i%2?38:34} fill={c} stroke="#1f2937" stroke-width="1.5" />)}{[[10,'#f59e0b'],[26,'#8b5cf6'],[44,'#22c55e'],[58,'#ef4444'],[156,'#3b82f6'],[172,'#f59e0b']].map(([x,c],i)=><rect key={'b'+i} x={x} y="130" width="12" height="38" fill={c} stroke="#1f2937" stroke-width="1.5" />)}</g>,
});
Object.assign(AURA, {
  bubbles: () => <g fill="rgba(186,230,253,.45)" stroke="#38bdf8" stroke-width="2" class="twinkle"><circle cx="36" cy="60" r="9" /><circle cx="168" cy="80" r="7" /><circle cx="150" cy="38" r="5" /><circle cx="44" cy="120" r="5" /><circle cx="164" cy="140" r="9" /></g>,
  leaves: () => <g class="twinkle" stroke="#166534" stroke-width="1.5"><path d="M34 56 q14 -4 14 10 q-14 4 -14 -10 z" fill="#f59e0b" /><path d="M162 78 q14 -4 14 10 q-14 4 -14 -10 z" fill="#ef4444" /><path d="M150 34 q10 -3 10 7 q-10 3 -10 -7 z" fill="#84cc16" /><path d="M40 128 q10 -3 10 7 q-10 3 -10 -7 z" fill="#f59e0b" /><path d="M168 138 q14 -4 14 10 q-14 4 -14 -10 z" fill="#84cc16" /></g>,
  snowfall: () => <g stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round" fill="none" class="twinkle">{[[34,56],[168,70],[150,32],[42,124],[164,136]].map(([x,y],i)=><path key={i} d={`M${x} ${y-7} v14 M${x-6} ${y-3.5} l12 7 M${x-6} ${y+3.5} l12 -7`} />)}</g>,
  orbit: () => <g class="twinkle"><ellipse cx="100" cy="116" rx="84" ry="26" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 6" opacity=".7" />{star(18,116,1.5,'#fde047')}{star(182,116,1.5,'#fde047')}{star(100,90,1.1,'#fff')}{star(60,134,1.1,'#f9a8d4')}{star(142,134,1.1,'#7dd3fc')}</g>,
  flames: () => <g class="twinkle" fill="#fb923c" stroke="#c2410c" stroke-width="1.6"><path d="M30 150 q-12 -22 2 -40 q2 14 12 20 q-2 -16 8 -28 q12 24 4 48 z" /><path d="M150 150 q-12 -22 2 -40 q2 14 12 20 q-2 -16 8 -28 q12 24 4 48 z" /><path d="M40 150 q-4 -10 2 -18 q2 8 6 10 q6 8 0 8 z" fill="#fde047" stroke="none" /><path d="M160 150 q-4 -10 2 -18 q2 8 6 10 q6 8 0 8 z" fill="#fde047" stroke="none" /></g>,
  lightning: () => <g class="twinkle" fill="#fde047" stroke="#a16207" stroke-width="2" stroke-linejoin="round"><path d="M30 40 l14 0 l-8 18 l14 0 l-24 30 l6 -22 l-12 0 z" /><path d="M158 90 l12 0 l-7 15 l12 0 l-20 26 l5 -19 l-10 0 z" /></g>,
});

// Stage 4 'Radiant' and stage 5 'Legend': a soft glow in the form's color, a star crest, and (stage 5) rays and orbiting stars.
const BEHIND = new Set(['cape', 'wings', 'cape2', 'bflywings', 'dragonwings', 'shell', 'jetpack']);
const star = (x, y, z, f) => <path transform={`translate(${x} ${y}) scale(${z})`} d="M0 -6 L1.8 -1.8 L6 0 L1.8 1.8 L0 6 L-1.8 1.8 L-6 0 L-1.8 -1.8 Z" fill={f} />;
function StageGlow({ stage, color, gid }) {
  return (
    <g>
      <defs><radialGradient id={gid}><stop offset="0" stop-color={color} stop-opacity=".5" /><stop offset="1" stop-color={color} stop-opacity="0" /></radialGradient></defs>
      <circle cx="100" cy="122" r={stage >= 5 ? 98 : 88} fill={`url(#${gid})`} />
      {stage >= 5 ? <g class="twinkle" stroke={color} stroke-width="3" stroke-linecap="round" opacity=".6">{[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => <path key={a} d="M100 122 m0 -78 v-14" transform={`rotate(${a} 100 122)`} />)}</g> : null}
    </g>
  );
}
function StageCrest({ stage, color }) {
  return (
    <g class="twinkle">
      {star(100, 40, 1.3, '#fde047')}{star(76, 46, 0.8, color)}{star(124, 46, 0.8, color)}
      {stage >= 5 ? <>{star(52, 84, 1, '#fde047')}{star(148, 84, 1, '#fde047')}{star(40, 128, 0.8, color)}{star(160, 128, 0.8, color)}{star(60, 172, 0.7, '#fff')}{star(140, 172, 0.7, '#fff')}</> : null}
    </g>
  );
}

export const hasArt = (id, slot) => !!(slot === 'bg' ? BG[id] : slot === 'aura' ? AURA[id] : A[id]);
export function Buddy({ buddy, equipped, size = 200, mood = 'happy', class: cls = '', preview = false }) {
  const b = buddy || { species: 'fenn', stage: 1, hue: 24 };
  const eq = equipped ?? b.equipped ?? {};
  const hue = b.hue ?? 24;
  const C = { base: col(hue, 78, 62), dark: col(hue, 55, 24), light: col(hue, 80, 78), belly: col(hue, 90, 92) };
  const sp = drawSpecies(b.species, b.stage, C);
  const scale = b.stage === 1 ? 0.82 : b.stage === 2 ? 0.92 : b.stage === 3 ? 1 : b.stage === 4 ? 1.03 : 1.06;
  const fc = FORMS[b.form]?.color || '#fbbf24'; const gid = `gl-${String(fc).slice(1)}`;
  const Bg = eq.bg && BG[eq.bg]; const Au = eq.aura && AURA[eq.aura];
  const draw = (slot, id) => (id && A[id] ? A[id]() : null);
  const cape = BEHIND.has(eq.back);
  const pack = eq.back === 'backpack';
  return (
    <svg class={`buddy ${cls}`} viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={`${b.name || 'Buddy'}, stage ${b.stage}`}>
      {Bg ? <Bg /> : null}
      {Au && eq.aura === 'rainbow' ? <Au /> : null}
      {b.stage >= 4 ? <StageGlow stage={b.stage} color={fc} gid={gid} /> : null}
      <ellipse cx="100" cy="184" rx={46 * scale} ry="6" fill="rgba(0,0,0,.14)" />
      <g class="buddy-bob" transform={`translate(100 185) scale(${scale}) translate(-100 -185)`}>
        {cape ? draw('back', eq.back) : null}
        {sp.back}
        {sp.body}
        {pack ? draw('back', 'backpack') : null}
        {eq.neck && eq.neck !== 'medal' ? draw('neck', eq.neck) : null}
        {sp.head}
        <Cheeks c={col(b.hue ?? 24, 90, 74)} />
        <Eyes mood={mood} dark={C.dark} />
        {sp.mouthY < 150 ? <Mouth mood={mood} dark={C.dark} y={sp.mouthY} /> : null}
        {sp.front}
        {b.stage >= 3 && b.form ? <FormMark form={b.form} /> : null}
        {b.stage >= 4 ? <StageCrest stage={b.stage} color={fc} /> : null}
        {eq.neck === 'medal' ? draw('neck', 'medal') : null}
        {eq.face ? draw('face', eq.face) : null}
        {eq.hat ? draw('hat', eq.hat) : null}
        {eq.hand ? draw('hand', eq.hand) : null}
      </g>
      {Au && eq.aura !== 'rainbow' ? <Au /> : null}
    </svg>
  );
}

// small static icon for an accessory in the closet grid (draws it on a neutral mini canvas)
export function AccIcon({ id, slot, size = 56 }) {
  const isBg = slot === 'bg', isAura = slot === 'aura';
  const inner = isBg ? BG[id]?.() : isAura ? <g><rect width="200" height="200" fill="#f1f5f9" />{AURA[id]?.()}</g> : A[id]?.();
  const vb = slot === 'hat' ? '40 10 120 80' : slot === 'face' ? '55 65 90 45' : slot === 'neck' ? '60 105 80 60' : slot === 'back' ? '10 100 180 90' : slot === 'hand' ? '110 100 80 80' : '0 0 200 200';
  return <svg viewBox={vb} width={size} height={size} aria-hidden="true">{inner}</svg>;
}
