import { h, Fragment } from 'preact';
import { useState, useMemo, useEffect } from 'preact/hooks';
import { Btn, Card, Pill, Bar, Radar, Bars, Coin, Modal, PinPad, go, setAuth, fmtDate } from './ui.jsx';
import { Buddy } from './Buddy.jsx';
import { DIMENSIONS, DIM_IDS, SKILLS, skillsOf } from '../shared/taxonomy.js';
import { dimensionScores, gradeLabel, START_R, weakestSkills } from '../shared/adaptive.js';
import { levelFromXp, streakStatus, ECON, getDailyCoinCap, COIN_CAP_MIN, COIN_CAP_MAX } from '../shared/points.js';
import { dayKey } from '../shared/time.js';
import { SPECIES, SPECIES_IDS } from '../shared/creature-data.js';
import { freshProgress } from '../shared/engine.js';
import * as store from '../shared/store.js';
import { makePin, checkPin } from '../shared/crypto.js';
import { WORKER_URL } from '../shared/cloud.js';
import { CloudPanel, ChildDevicesCard } from './cloud-ui.jsx';
import { APP_VERSION, CHANGELOG } from '../shared/changelog.js';
import { findItems } from '../shared/bank.js';

const heat = (r, n) => { if (!n) return 'var(--line)'; const t = Math.max(0, Math.min(1, (r - 1) / 9)); const hue = 10 + t * 120; return `hsl(${hue} 70% ${88 - t * 28}%)`; };
const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : null);

function ChildOverview({ c }) {
  const p = c.progress; const dims = dimensionScores(p); const st = streakStatus(p);
  const vals = Object.fromEntries(DIM_IDS.map((d) => [d, dims[d].score]));
  const hist = p.history || [];
  const days14 = useMemo(() => { const out = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = dayKey(d); out.push({ label: String(d.getDate()), v: hist.filter((x) => x.date === k).reduce((a, x) => a + x.answered, 0) }); } return out; }, [hist]);
  const activeDays = days14.filter((d) => d.v > 0).length;
  const acc = (d) => { let n = 0, cc = 0; skillsOf(d).forEach((s) => { const sk = p.skills[s]; if (sk) { n += sk.n; cc += sk.c; } }); return pctOf(cc, n); };
  const recentAcc = (from, to) => { let n = 0, cc = 0; hist.slice(from, to).forEach((x) => { n += x.answered; cc += x.correct; }); return pctOf(cc, n); };
  const weak = weakestSkills(p, 5, 3); const strong = Object.entries(p.skills).filter(([, s]) => s.n >= 3).sort((a, b) => b[1].r - a[1].r).slice(0, 3).map(([id]) => id);
  const last = hist.length ? hist[hist.length - 1].date : null;
  const r7 = recentAcc(-7), prev = recentAcc(-14, -7);
  const lowDim = DIM_IDS.reduce((a, b) => (dims[b].score < dims[a].score ? b : a));
  return (
    <div class="stack">
      <Card class="p-head">
        <Buddy buddy={p.buddy} size={96} />
        <div><h2>{c.name} <small class="pill">Grade {c.grade || 4}</small></h2><p class="muted">Level {levelFromXp(p.xp)} · {p.xp} XP · 🔥 {st.count}-day streak (best {p.streak?.best || 0}) · 🪙 {p.coins}</p>
          <p class="muted">{last ? `Last practice: ${fmtDate(last)}` : 'No practice yet'} · {activeDays} of the last 14 days active · {p.stats.answered} questions answered in total ({pctOf(p.stats.correct, p.stats.answered) ?? '–'}% correct)</p></div>
      </Card>
      <div class="grid2">
        <Card><h3>Skill balance (1–10 practice scale)</h3><Radar values={vals} /></Card>
        <Card><h3>Questions per day <small class="muted">(last 14 days: {days14.reduce((a, d) => a + d.v, 0)} in total)</small></h3><Bars data={days14} height={150} />
          <p class="muted">Last 7 days accuracy: <b>{r7 ?? '–'}{r7 != null ? '%' : ''}</b>{prev != null && r7 != null ? ` (${r7 >= prev ? '▲' : '▼'} vs ${prev}% the week before)` : ''}</p></Card>
      </div>
      <div class="dim-cards">
        {DIM_IDS.map((d) => (
          <Card key={d} style={{ '--dim': DIMENSIONS[d].color }} class="dim-card">
            <b>{DIMENSIONS[d].icon} {DIMENSIONS[d].label}</b>
            <div class="big">{dims[d].score.toFixed(1)}</div>
            <small>{dims[d].attempts ? gradeLabel(dims[d].score, c.grade) : 'Not started'}</small>
            <small class="muted">{dims[d].attempts} answered · {acc(d) ?? '–'}% correct</small>
          </Card>
        ))}
      </div>
      <Card>
        <h3>This week’s focus</h3>
        {p.stats.answered < 20 ? <p class="muted">Not enough practice yet. After ~20 questions this will suggest where to spend time.</p> : (
          <>
            <p>Lowest area: <b>{DIMENSIONS[lowDim].label}</b>. Weakest skills: {weak.length ? weak.map((s) => <Pill key={s}>{SKILLS[s].label}</Pill>) : '—'}</p>
            <p>Strengths: {strong.map((s) => <Pill key={s} tone="good">{SKILLS[s].label}</Pill>)}</p>
            <p class="muted">Tip: the buddy’s final evolution follows the strongest subject, so rewarding variety (a quick session in the lowest area) keeps growth balanced.</p>
          </>
        )}
      </Card>
      <Card>
        <h3>Skill heat map</h3>
        <div class="heat">
          {DIM_IDS.map((d) => (
            <div key={d}><h4 style={{ color: DIMENSIONS[d].color }}>{DIMENSIONS[d].icon} {DIMENSIONS[d].label}</h4>
              {skillsOf(d).map((s) => { const sk = p.skills[s]; return <div class="heat-row" key={s}><span>{SKILLS[s].label}</span><i style={{ background: heat(sk?.r ?? START_R, sk?.n) }}>{sk ? sk.r.toFixed(1) : '–'}</i><small>{sk ? `${sk.n} · ${pctOf(sk.c, sk.n)}%` : ''}</small></div>; })}
            </div>
          ))}
        </div>
        <p class="muted small">Ratings estimate current skill on the same 1–10 scale as question difficulty (about 4–6 ≈ {c.grade || 4}th-grade level, 7+ ≈ the next grade or above; the scale is relative to the grade you set for {c.name}). They are practice indicators, <b>not</b> predictions of ALP or any official test score.</p>
      </Card>
    </div>
  );
}

function Approvals({ pid }) {
  const s = store.getState();
  const pending = s.redemptions.filter((r) => r.status === 'pending');
  const done = s.redemptions.filter((r) => r.status !== 'pending').slice(0, 15);
  const nm = (id) => store.child(s, id)?.name || '?';
  return (
    <div class="stack">
      <Card>
        <h3>Waiting for you {pending.length ? <Pill tone="bad">{pending.length}</Pill> : null}</h3>
        {pending.length === 0 && <p class="muted">Nothing to approve right now.</p>}
        <ul class="req-list">{pending.map((r) => (
          <li key={r.id}><span>{r.icon} <b>{nm(r.childId)}</b> asks for: {r.title} <small class="muted">· {fmtDate(r.day)} · 🪙 {r.cost}</small></span>
            <span class="row"><Btn size="sm" onClick={() => store.resolveRedemption(r.id, 'approved', pid)}>Approve ✓</Btn><Btn size="sm" kind="ghost" onClick={() => store.resolveRedemption(r.id, 'declined', pid)}>Decline</Btn></span></li>))}</ul>
      </Card>
      <Card><h3>Recent decisions</h3>{done.length === 0 ? <p class="muted">None yet.</p> : <ul class="req-list">{done.map((r) => <li key={r.id}><span>{r.icon} {nm(r.childId)}: {r.title} <small class="muted">{fmtDate(r.day)}</small></span><Pill tone={r.status === 'approved' ? 'good' : 'bad'}>{r.status}</Pill></li>)}</ul>}</Card>
    </div>
  );
}

function RewardsEditor() {
  const s = store.getState(); const [draft, setDraft] = useState({ icon: '🎁', title: '', cost: 150, minutes: 0, perWeek: 3 });
  const upd = (id, patch) => store.saveRewards(s.rewards.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const num = (v, d = 0) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : d; };
  return (
    <div class="stack">
      <Card>
        <h3>Real-life reward menu</h3>
        <p class="muted">Your child spends coins to <i>ask</i>; you approve. Limits stop a reward from being claimed too often (for example, screen time is capped per day, and “stay up later” is more generous at weekends).</p>
        <div class="rw-table">
          {s.rewards.map((r) => (
            <div class="rw-row" key={r.id}>
              <label class="check"><input type="checkbox" checked={r.enabled} onChange={(e) => upd(r.id, { enabled: e.target.checked })} /> <span>{r.icon} {r.title}</span></label>
              <label>Cost 🪙<input type="number" min="0" value={r.cost} onChange={(e) => upd(r.id, { cost: num(e.target.value, r.cost) })} /></label>
              <label>Per week<input type="number" min="0" value={r.perWeek} onChange={(e) => upd(r.id, { perWeek: num(e.target.value, r.perWeek) })} /></label>
              {r.minutes > 0 && <label>Max min/day<input type="number" min="0" step="5" value={r.perDayMinutes} onChange={(e) => upd(r.id, { perDayMinutes: num(e.target.value, r.perDayMinutes) })} /></label>}
              {r.perDayMinutesWeekend != null && <label>Weekend max<input type="number" min="0" step="5" value={r.perDayMinutesWeekend} onChange={(e) => upd(r.id, { perDayMinutesWeekend: num(e.target.value, r.perDayMinutesWeekend) })} /></label>}
              {!DEFAULTS.has(r.id) && <Btn size="sm" kind="ghost" onClick={() => store.saveRewards(s.rewards.filter((x) => x.id !== r.id))}>Remove</Btn>}
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h3>Add a custom reward</h3>
        <div class="row wrap">
          <label>Icon<input class="narrow-in" value={draft.icon} maxLength={2} onInput={(e) => setDraft({ ...draft, icon: e.target.value })} /></label>
          <label class="grow">Title<input value={draft.title} placeholder="e.g. Pick dessert tonight" onInput={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
          <label>Cost 🪙<input type="number" min="0" value={draft.cost} onInput={(e) => setDraft({ ...draft, cost: num(e.target.value, 0) })} /></label>
          <label>Per week<input type="number" min="1" value={draft.perWeek} onInput={(e) => setDraft({ ...draft, perWeek: num(e.target.value, 1) })} /></label>
          <Btn disabled={!draft.title.trim()} onClick={() => { store.saveRewards([...s.rewards, { id: 'custom_' + Date.now().toString(36), icon: draft.icon || '🎁', title: draft.title.trim(), kind: 'custom', minutes: 0, cost: draft.cost, perDayMinutes: 0, perWeek: draft.perWeek, enabled: true }]); setDraft({ ...draft, title: '' }); }}>Add</Btn>
        </div>
      </Card>
      <Card><h3>How the economy works</h3>
        <ul class="plain"><li>Correct answer: +{ECON.XP_CORRECT} XP and +{ECON.COIN_CORRECT} coin (+{ECON.XP_CHALLENGE} XP for challenge questions). Wrong answers never cost anything.</li>
          <li>Session +{ECON.XP_SESSION} XP/+{ECON.COIN_SESSION} coins, daily quest +{ECON.XP_QUEST} XP/+{ECON.COIN_QUEST} coins, fix-it round +{ECON.COIN_FIXIT} coins each.</li>
          <li>Coins are capped at <b>{getDailyCoinCap()}/day</b> per child (about {getDailyCoinCap() * 7} per week; change it in Settings), so the cheapest 30-minute screen reward takes roughly 2 good days of practice. Adjust costs above to taste.</li></ul></Card>
    </div>
  );
}
const DEFAULTS = new Set(['screen-15', 'screen-30', 'bed-15', 'bed-30', 'read-15', 'movie']);

function Family({ pid }) {
  const s = store.getState();
  const [nc, setNc] = useState({ name: '', species: 'fenn', grade: 4 }); const [np, setNp] = useState({ name: '', pin: '' }); const [confirm2, setConfirm2] = useState(null);
  const [pinFor, setPinFor] = useState(null); const [parentPinFor, setParentPinFor] = useState(null);
  async function setChildPin(c, pin) { store.patchChild(c.id, { pin: pin ? await makePin(pin) : null }); setPinFor(null); }
  function changeGrade(c, g) {
    if (Number(g) === (c.grade || 4)) return;
    const label = Number(g) === 3 ? '3rd' : '4th';
    if (c.progress.stats.answered > 0 && !confirm(`Switch ${c.name} to ${label} grade? From the next practice ${c.name} gets ${label}-grade questions. XP, coins, the buddy and streaks are kept. Skill ratings are relative to grade, so they adjust within a few sessions.`)) return;
    store.setChildGrade(c.id, g);
  }
  function toggleGuard(c, parentId) { const g = c.guardianIds.includes(parentId) ? c.guardianIds.filter((x) => x !== parentId) : [...c.guardianIds, parentId]; if (!g.length) return alert('A child needs at least one parent.'); store.setGuardians(c.id, g); }
  return (
    <div class="stack">
      <Card>
        <h3>Children & parents</h3>
        <p class="muted">Each child can have several parents, and each parent can have several children. Tick the parents who can see and manage each child.</p>
        <div class="fam-table">
          <div class="fam-head"><span>Child</span>{s.parents.map((p) => <span key={p.id}>{p.name}</span>)}<span /></div>
          {s.children.map((c) => (
            <div class="fam-row" key={c.id}>
              <span class="fam-name"><Buddy buddy={c.progress.buddy} size={44} /> <b>{c.name}</b> <small class="muted">Lv {levelFromXp(c.progress.xp)}</small></span>
              {s.parents.map((p) => <span key={p.id}><input type="checkbox" aria-label={`${p.name} manages ${c.name}`} checked={c.guardianIds.includes(p.id)} onChange={() => toggleGuard(c, p.id)} /></span>)}
              <span class="row"><label class="grade-pick">Grade<select aria-label={`Grade for ${c.name}`} value={c.grade || 4} onChange={(e) => changeGrade(c, e.target.value)}><option value="3">3rd</option><option value="4">4th</option></select></label><Btn size="sm" kind="ghost" onClick={() => setPinFor(c)}>{c.pin ? 'Change PIN' : 'Add PIN'}</Btn>{c.pin && <Btn size="sm" kind="ghost" onClick={() => setChildPin(c, null)}>Remove PIN</Btn>}<Btn size="sm" kind="ghost" onClick={() => setConfirm2({ type: 'reset', c })}>Reset</Btn><Btn size="sm" kind="ghost" onClick={() => setConfirm2({ type: 'remove', c })}>Remove</Btn></span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h3>Parents</h3>
        <div class="stack">{s.parents.map((x) => (
          <div class="fam-row2 row between" key={x.id}>
            <span><b>{x.name}</b> <small class="muted">{x.pin ? 'PIN set' : 'no PIN yet (asked at next sign-in)'}{x.id === pid ? ' · you' : ''}</small></span>
            <span class="row"><Btn size="sm" kind="ghost" onClick={() => setParentPinFor(x)}>{x.pin ? 'Change PIN' : 'Set PIN'}</Btn>{x.id !== pid && <Btn size="sm" kind="ghost" onClick={() => { if (confirm(`Remove ${x.name} as a parent? Their children stay with the other parents.`)) { if (!store.removeParent(x.id)) alert(`${x.name} is the only parent of a child. Tick another parent for that child first.`); } }}>Remove</Btn>}</span>
          </div>
        ))}</div>
      </Card>
      <ChildDevicesCard children={s.children} />
      <div class="grid2">
        <Card><h3>Add a child</h3>
          <label>First name<input value={nc.name} onInput={(e) => setNc({ ...nc, name: e.target.value })} /></label>
          <label>Buddy<select value={nc.species} onChange={(e) => setNc({ ...nc, species: e.target.value })}>{SPECIES_IDS.map((id) => <option value={id} key={id}>{SPECIES[id].name}</option>)}</select></label>
          <label>Grade<select value={nc.grade} onChange={(e) => setNc({ ...nc, grade: Number(e.target.value) })}><option value={3}>3rd grade</option><option value={4}>4th grade</option></select></label>
          <Btn disabled={!nc.name.trim()} onClick={() => { store.addChild({ name: nc.name.trim(), species: nc.species, grade: nc.grade, guardianIds: [pid] }); setNc({ name: '', species: 'fenn', grade: 4 }); }}>Add child</Btn></Card>
        <Card><h3>Add a parent</h3>
          <label>Name<input value={np.name} onInput={(e) => setNp({ ...np, name: e.target.value })} /></label>
          <label>4-digit PIN<input type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={np.pin} onInput={(e) => setNp({ ...np, pin: e.target.value.replace(/\D/g, '') })} /></label>
          <Btn disabled={!np.name.trim() || np.pin.length !== 4} onClick={async () => { const id = store.addParent({ name: np.name.trim(), pin: await makePin(np.pin) }); setNp({ name: '', pin: '' }); }}>Add parent</Btn>
          <p class="muted small">New parents are not linked to any child until you tick them in the table. With cloud sync on, a second parent can also sign in from their own device.</p></Card>
      </div>
      {parentPinFor && <Modal onClose={() => setParentPinFor(null)}><PinPad title={`New PIN for ${parentPinFor.name}`} sub="4 digits." onSubmit={async (pin) => { store.setParentPin(parentPinFor.id, await makePin(pin)); setParentPinFor(null); }} onCancel={() => setParentPinFor(null)} /></Modal>}
      {pinFor && <Modal onClose={() => setPinFor(null)}><PinPad title={`PIN for ${pinFor.name}`} sub="4 digits (optional — keeps siblings out of each other’s profiles)." onSubmit={(p) => setChildPin(pinFor, p)} onCancel={() => setPinFor(null)} /></Modal>}
      {confirm2 && <Modal onClose={() => setConfirm2(null)}><h3>{confirm2.type === 'remove' ? `Remove ${confirm2.c.name}?` : `Reset ${confirm2.c.name}’s progress?`}</h3><p>{confirm2.type === 'remove' ? 'This deletes the profile and its progress.' : 'XP, ratings, coins and the buddy go back to the start.'} This cannot be undone.</p><div class="row"><Btn kind="danger" onClick={() => { if (confirm2.type === 'remove') store.removeChild(confirm2.c.id); else store.setProgress(confirm2.c.id, freshProgress(confirm2.c.progress.buddy.species)); setConfirm2(null); }}>Yes, {confirm2.type}</Btn><Btn kind="ghost" onClick={() => setConfirm2(null)}>Cancel</Btn></div></Modal>}
    </div>
  );
}


function SettingsPane() {
  const s = store.getState(); const set = s.settings; const [msg, setMsg] = useState('');
  const [flagItems, setFlagItems] = useState([]);
  useEffect(() => { if (s.flagged?.length) findItems(s.flagged.map((f) => f.id)).then((found) => setFlagItems(s.flagged.map((f) => ({ ...f, item: found.find((x) => x.id === f.id)?.item })).filter((x) => x.item))); }, [s.flagged?.length]);
  async function doImport(e) { const f = e.target.files?.[0]; if (!f) return; try { store.importJson(await f.text()); setMsg('Backup restored.'); } catch (x) { setMsg(x.message); } }
  function doExport() { const blob = new Blob([store.exportJson()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `lumo-backup-${dayKey()}.json`; a.click(); }
  return (
    <div class="stack">
      <CloudPanel />
      <Card><h3>Practice settings</h3>
        <label>Questions per quest<select value={set.sessionSize} onChange={(e) => store.patchSettings({ sessionSize: +e.target.value })}>{[8, 10, 12, 16, 20].map((n) => <option value={n} key={n}>{n} questions (~{Math.round(n * 0.9)}–{Math.round(n * 1.4)} min)</option>)}</select></label>
        <label>Daily coin cap (each child, whole family)<select value={set.dailyCoinCap} onChange={(e) => store.patchSettings({ dailyCoinCap: +e.target.value })}>{[...new Set([40, 60, 80, 100, 120, 150, set.dailyCoinCap])].filter((n) => n >= COIN_CAP_MIN && n <= COIN_CAP_MAX).sort((a, b) => a - b).map((n) => <option value={n} key={n}>{n} coins a day{n === 80 ? ' (default)' : ''}</option>)}</select></label>
        <p class="muted small">The most coins a child can earn in one day across all their practice. XP still counts after the cap. Applies to linked child devices too.</p>
        <label class="check"><input type="checkbox" checked={set.aiTutor} disabled={!WORKER_URL} onChange={(e) => store.patchSettings({ aiTutor: e.target.checked })} /> <span>“Explain another way” helper (AI) {!WORKER_URL && <small class="muted">— needs the optional helper service; see the setup checklist</small>}</span></label>
        <p class="muted small">When on, only the question text and the answer choices are sent to the helper — never names, profile data, or progress.</p>
      </Card>
      <Card><h3>Backup</h3><div class="row wrap"><Btn onClick={doExport}>⬇ Export backup</Btn><label class="btn btn-soft file-btn">⬆ Import backup<input type="file" accept="application/json" onChange={doImport} hidden /></label></div>{msg && <p class="notice">{msg}</p>}<p class="muted small">The backup contains everything (profiles, progress, rewards, hashed PINs). Keep it private.</p></Card>
      {flagItems.length > 0 && <Card><h3>Reported questions</h3><p class="muted small">Questions your child flagged as confusing. Review and tell me (the developer) to remove them from the bank.</p>{flagItems.slice(0, 20).map((f) => <details key={f.id}><summary>{f.item.stem.slice(0, 100)}</summary><p class="muted">ID: {f.id}</p></details>)}</Card>}
      <Card><h3>About</h3><p>Lumo Learn v{APP_VERSION}. Questions are original practice items written in the style of reasoning, reading, math and science skills for grades 3–5; they are not copies of any official test.</p><details><summary>What’s new</summary>{CHANGELOG.slice(0, 5).map((c) => <p key={c.version}><b>{c.version}</b> ({c.date}): {c.changes.join(' ')}</p>)}</details>
        <Btn kind="danger" size="sm" onClick={() => { if (confirm('Delete ALL data on this device? Export a backup first.')) { store.wipeAll(); go('/'); } }}>Erase everything on this device</Btn></Card>
    </div>
  );
}

export function Parent({ pid, route = '/parent' }) {
  const s = store.getState(); const me = store.parent(s, pid);
  const kids = store.childrenOf(s, pid);
  const TAB_IDS = ['overview', 'approvals', 'rewards', 'family', 'settings']; const seg = route.split('/')[2]; const tab = TAB_IDS.includes(seg) ? seg : 'overview'; const setTab = (id) => go(`/parent/${id}`); // the tab lives in the URL so the browser Back button walks through tabs
  const [sel, setSel] = useState(kids[0]?.id);
  const pending = s.redemptions.filter((r) => r.status === 'pending' && kids.some((k) => k.id === r.childId)).length;
  const c = kids.find((k) => k.id === sel) || kids[0];
  const TABS = [['overview', '📊 Overview'], ['approvals', `✅ Approvals${pending ? ` (${pending})` : ''}`], ['rewards', '🎁 Rewards'], ['family', '👨‍👩‍👧 Family'], ['settings', '⚙️ Settings']];
  return (
    <div class="parent">
      <div class="row between wrap"><h1>Parent area</h1><span class="muted">Signed in as {me?.name}</span></div>
      <div class="tabs" role="tablist">{TABS.map(([id, label]) => <button type="button" role="tab" aria-selected={tab === id} key={id} class={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab === 'overview' && (kids.length ? (
        <>{kids.length > 1 && <div class="chips pick">{kids.map((k) => <button type="button" key={k.id} class={`chip ${c?.id === k.id ? 'on' : ''}`} onClick={() => setSel(k.id)}>{k.name}</button>)}</div>}{c && <ChildOverview c={c} />}</>
      ) : <Card><p>No children are linked to you yet. Open the Family tab.</p></Card>)}
      {tab === 'approvals' && <Approvals pid={pid} />}
      {tab === 'rewards' && <RewardsEditor />}
      {tab === 'family' && <Family pid={pid} />}
      {tab === 'settings' && <SettingsPane />}
    </div>
  );
}
