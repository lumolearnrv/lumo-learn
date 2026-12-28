import { h, Fragment } from 'preact';
import { useState, useEffect, useRef, useMemo, useCallback } from 'preact/hooks';
import { Btn, Card, Pill, Bar, Modal, Radar, Bars, Coin, Confetti, go, fmtDate } from './ui.jsx';
import { Buddy, AccIcon } from './Buddy.jsx';
import { DIMENSIONS, DIM_IDS, SKILLS, skillsOf } from '../shared/taxonomy.js';
import { dimensionScores, shuffleChoices, gradeLabel, START_R } from '../shared/adaptive.js';
import { levelProgress, levelFromXp, streakStatus, ECON, BADGES, coinsLeftToday, EVOLVE_AT, MAX_STAGE } from '../shared/points.js';
import { startMainSession, applyAnswer, applyLearn, planFixRound, planRetry, finishSession } from '../shared/engine.js';
import { loadBank } from '../shared/bank.js';
import { saveResume, clearResume, loadResume, stepAfter, answeredCurrent } from '../shared/resume.js';
import { getState, setProgress, patchSettings, addRedemption, flagItem, child as getChild } from '../shared/store.js';
import { SPECIES, FORMS, HUES, SLOTS, ACCESSORIES, ACC_BY_ID, accessoryStatus } from '../shared/creature-data.js';
import { canRedeem, makeRedemption } from '../shared/rewards.js';
import { dayKey, nowMs } from '../shared/time.js';
import { askTutor, tutorAvailable } from '../shared/cloud.js';

const stars = (score) => Math.max(0, Math.min(5, Math.round(score / 2)));
const Stars = ({ n }) => <span class="stars" aria-label={`${n} of 5 stars`}>{'★'.repeat(n)}<i>{'★'.repeat(5 - n)}</i></span>;

// ================= HOME =================
export function Home({ c }) {
  const p = c.progress; const today = dayKey();
  const lp = levelProgress(p.xp); const st = streakStatus(p);
  const dims = dimensionScores(p);
  const questDone = p.daily?.date === today && p.daily.questDone;
  const sessionsToday = p.daily?.date === today ? p.daily.sessions : 0;
  const nextEvo = p.buddy.stage < MAX_STAGE ? EVOLVE_AT[p.buddy.stage + 1] : null;
  const hour = new Date().getHours();
  const greet = hour < 5 ? 'Hi there' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const mood = questDone ? 'cheer' : st.atRisk ? 'think' : 'happy';
  return (
    <div class="home">
      <Card class="hero">
        <div class="hero-buddy"><Buddy buddy={p.buddy} size={190} mood={mood} /></div>
        <div class="hero-text">
          <p class="eyebrow">{greet}, {c.name}!</p>
          <h1>{questDone ? 'Quest complete — great work! 🎉' : 'Ready for today’s quest?'}</h1>
          <p class="muted">{p.buddy.name} is {p.buddy.stage === MAX_STAGE ? 'fully evolved' : `stage ${p.buddy.stage}`}{nextEvo ? ` · evolves at level ${nextEvo}` : ' · legendary form unlocked'}.</p>
          <div class="level-row"><b>Level {lp.level}</b><Bar pct={lp.pct} color="var(--accent)" height={12} label="Level progress" /><small>{lp.into}/{lp.span} XP</small></div>
          <div class="chips"><Coin n={p.coins} /><span class="chip flame" title="Day streak">🔥 <b>{st.count}</b> day{st.count === 1 ? '' : 's'}{st.atRisk ? ' · keep it going!' : ''}</span><span class="chip">⭐ <b>{p.xp}</b> XP</span></div>
          <div class="row">
            <Btn size="lg" onClick={() => go('/play/mixed')}>{questDone ? 'Practice more' : 'Start today’s quest'} ▶</Btn>
          </div>
          {(sessionsToday >= ECON.SOFT_STOP_SESSIONS || coinsLeftToday(p) === 0) && <p class="notice">🌙 You’ve done lots today! Extra practice still builds your skills, but you’ve reached today’s coin limit. Time to rest your brain.</p>}
        </div>
      </Card>

      <h2 class="sec">Pick a subject to train</h2>
      <div class="dim-grid">
        {DIM_IDS.map((d) => (
          <Card class="dim-tile" key={d} style={{ '--dim': DIMENSIONS[d].color }}>
            <div class="dim-head"><span class="dim-icon">{DIMENSIONS[d].icon}</span><b>{DIMENSIONS[d].label}</b></div>
            <Stars n={stars(dims[d].score)} />
            <small class="muted">{dims[d].attempts ? `${dims[d].attempts} answered` : 'Not started yet'}</small>
            <Btn kind="soft" size="sm" onClick={() => go(`/play/${d}`)}>Practice</Btn>
          </Card>
        ))}
      </div>
      <div class="quick">
        <Btn kind="soft" onClick={() => go('/buddy')}>👗 Dress up {p.buddy.name}</Btn>
        <Btn kind="soft" onClick={() => go('/shop')}>🎁 Rewards shop</Btn>
        <Btn kind="soft" onClick={() => go('/progress')}>📈 My progress</Btn>
      </div>
    </div>
  );
}

// ================= PLAY =================
function PassageView({ passage }) {
  if (!passage) return null;
  return (
    <div class="passage"><h3>{passage.title}</h3>{passage.text.split(/\n+/).map((t, i) => <p key={i}>{t}</p>)}</div>
  );
}

export function Play({ c, dim }) {
  const [index, setIndex] = useState(null); const [error, setError] = useState('');
  const [sess, setSess] = useState(null);       // engine session object
  const [pos, setPos] = useState(0);
  const [phase, setPhase] = useState('ask');     // ask | feedback | fixintro | results
  const [sh, setSh] = useState(null);            // shuffled choices
  const [picked, setPicked] = useState(null);
  const [last, setLast] = useState(null);
  const [res, setRes] = useState(null);
  const [fix, setFix] = useState(null);          // {list:[{fixFor,id}], i}
  const [ai, setAi] = useState({ busy: false, text: '' });
  const [canContinue, setCanContinue] = useState(true);
  const t0 = useRef(0); const learned = useRef(false); const sessRef = useRef(null);
  const lock = useRef(false); const nextLock = useRef(false); const finished = useRef(false); // re-entrancy guards: a fast double tap must never act twice
  const [flagged, setFlagged] = useState(false);
  const [retry, setRetry] = useState(null);        // {id, forId}: an on-the-spot similar question after a miss
  const [autoFinish, setAutoFinish] = useState(false); // a restored quiz that turns out to be already complete
  sessRef.current = sess;

  const settings = getState().settings;
  const dims = dim === 'mixed' ? null : [dim];

  useEffect(() => {
    let alive = true;
    loadBank(c.grade).then((idx) => {
      if (!alive) return; setIndex(idx);
      const cur = getChild(getState(), c.id);
      const snap = loadResume(c.id, { dim, index: idx });
      if (snap) { // pick up where the child left off (reload, phone lock, Back button)
        const counted = snap.phase === 'feedback' && answeredCurrent(snap); // already answered: move on, never count it twice
        let st = { pos: snap.pos, fix: snap.fix || null, phase: snap.phase === 'fixintro' ? 'fixintro' : 'ask' };
        if (counted) st = stepAfter(snap, (missed) => planFixRound(idx, cur.progress, missed));
        setSess(snap.sess); setRetry(st.done || counted ? null : snap.retry || null);
        if (st.done) { setPos(snap.pos); setAutoFinish(true); return; }
        setPos(st.pos); setFix(st.fix); setPhase(st.phase); return;
      }
      const size = dims ? Math.min(10, settings.sessionSize || 12) : (settings.sessionSize || 12);
      const s = startMainSession(idx, cur.progress, { size, dims });
      if (!s.items.length) { setError('No questions available yet.'); return; }
      setSess(s); setPos(0);
    }).catch((e) => setError(e.message + ' — check your connection and try again.'));
    return () => { alive = false; };
  }, []);

  const currentId = !sess ? null : retry ? retry.id : phase === 'fixing' || fix ? fix?.list[fix.i]?.id : sess.items[pos];
  const item = index && currentId ? index.byId[currentId] : null;
  const isFix = !!fix || !!retry;

  useEffect(() => {
    if (!item) return;
    setSh(shuffleChoices(item)); setPicked(null); setLast(null); setAi({ busy: false, text: '' }); setFlagged(false);
    t0.current = nowMs(); learned.current = false; lock.current = false; nextLock.current = false; setPhase((p) => (p === 'fixintro' || p === 'results' ? p : 'ask'));
  }, [item?.id]);

  const choose = useCallback((k) => {
    if (phase !== 'ask' || !item || !sh || lock.current) return;
    lock.current = true;
    const ms = nowMs() - t0.current; const correct = k === sh.correct;
    const cur = getChild(getState(), c.id).progress;
    const r = applyAnswer(cur, item, { correct, ms, isFix });
    setProgress(c.id, r.progress);
    const rec = { id: item.id, skill: item.skill, dim: item.dim, diff: item.diff, correct, rapid: r.result.rapid, xp: r.result.xp, coins: r.result.coins, picked: sh.order[k] };
    let retryId = null; let bonusLearn = 0;
    if (retry) {
      if (correct) { setProgress(c.id, applyLearn(getChild(getState(), c.id).progress)); bonusLearn = ECON.XP_LEARN; }
    } else if (!correct && !r.result.rapid && !fix) {
      retryId = planRetry(index, getChild(getState(), c.id).progress, item.id, sessRef.current.items);
    }
    setSess((s) => { const g = { xp: s.gained.xp + r.result.xp + bonusLearn, coins: s.gained.coins + r.result.coins }; return retry ? { ...s, fixAnswers: [...s.fixAnswers, rec], gained: g, fix: correct ? s.fix.filter((x) => x !== retry.forId) : s.fix } : isFix ? { ...s, fixAnswers: [...s.fixAnswers, rec], gained: g } : { ...s, answers: [...s.answers, rec], fix: correct || r.result.rapid ? s.fix : [...s.fix, item.id], gained: g }; });
    setPicked(k); setLast({ correct, ...r.result, orig: sh.order[k], retryId, learnXp: bonusLearn }); setPhase('feedback');
    setCanContinue(correct || r.result.rapid); if (!correct && !r.result.rapid) setTimeout(() => setCanContinue(true), 2400);
  }, [phase, item, sh, isFix, retry, fix]);

  function next() {
    if (phase !== 'feedback' || !canContinue || nextLock.current) return;
    nextLock.current = true;
    // Learning XP is earned by passing the similar question. Only if no similar question exists does reading the explanation earn it.
    if (last && !last.correct && !last.rapid && !retry && !last.retryId && !learned.current) { learned.current = true; setProgress(c.id, applyLearn(getChild(getState(), c.id).progress)); }
    if (retry) setRetry(null);
    else if (fix) {
      if (fix.i + 1 < fix.list.length) setFix({ ...fix, i: fix.i + 1 }); else finish();
      return;
    }
    if (pos + 1 < sess.items.length) { setPos(pos + 1); return; }
    // main round done → fix-it round?
    const missed = sessRef.current.fix;
    const plan = planFixRound(index, getChild(getState(), c.id).progress, missed);
    if (plan.length) { setFix({ list: plan, i: 0 }); setPhase('fixintro'); } else finish();
  }
  function finish() {
    if (finished.current) return; finished.current = true; clearResume(c.id);
    const cur = getChild(getState(), c.id).progress;
    const s = sessRef.current;
    const out = finishSession(cur, { ...s, answers: s.answers }, dayKey());
    setProgress(c.id, out.progress); setRes(out.summary); setPhase('results');
  }
  function quit() { if (sess && sess.answers.length >= 1 && !confirm('Stop now? Your answers so far are saved.')) return; if (sess?.answers.length) finish(); else { finished.current = true; clearResume(c.id); go('/home'); } }

  useEffect(() => { if (autoFinish && sess) finish(); }, [autoFinish, sess]);
  useEffect(() => { if (sess && !finished.current && phase !== 'results') saveResume(c.id, { dim, sess, pos, fix, retry, phase }); }, [sess, pos, fix, retry, phase]);

  useEffect(() => {
    const k = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (phase === 'ask') { const m = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 }[e.key.toLowerCase()]; if (m !== undefined) choose(m); }
      else if (phase === 'feedback' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });

  async function explainAgain() {
    setAi({ busy: true, text: '' });
    try { const text = await askTutor({ item, chosenIdx: last?.orig, passage: item.passage ? index.passages[item.passage]?.text : undefined }); setAi({ busy: false, text }); } catch (e) { setAi({ busy: false, text: '', err: e.message }); }
  }

  if (error) return <Card class="narrow"><h2>Oops</h2><p>{error}</p><Btn onClick={() => go('/home')}>Back home</Btn></Card>;
  if (!index || !sess) return <Card class="narrow center"><div class="spinner" /><p>Getting your questions ready…</p></Card>;
  if (phase === 'results' && res) return <Results c={c} res={res} sess={sess} index={index} />;
  if (phase === 'fixintro') return (
    <Card class="narrow center">
      <Buddy buddy={getChild(getState(), c.id).progress.buddy} size={140} mood="think" />
      <h2>Fix-it round! 🛠️</h2>
      <p>You missed {sess.fix.length} question{sess.fix.length > 1 ? 's' : ''}. Try {fix.list.length} similar one{fix.list.length > 1 ? 's' : ''} — fixing a mistake earns bonus coins and makes your brain stronger.</p>
      <Btn size="lg" onClick={() => { lock.current = false; setPhase('ask'); }}>Let’s fix it</Btn> <Btn kind="ghost" onClick={finish}>Skip</Btn>
    </Card>
  );
  if (!item || !sh) return null;

  const inFix = !!fix && !retry;
  const total = inFix ? fix.list.length : sess.items.length; const n = (inFix ? fix.i : pos) + 1;
  const passage = item.passage ? index.passages[item.passage] : null;
  const rep = last && !last.correct;
  const chosenNote = rep && last.orig != null ? item.notes[last.orig] : '';
  return (
    <div class="play">
      <div class="play-top">
        <Btn kind="ghost" size="sm" onClick={quit} aria-label="Stop practice">✕</Btn>
        <div class="play-prog"><Bar pct={(n - (phase === 'feedback' ? 0 : 1)) / total} height={12} label="Question progress" color={isFix ? 'var(--accent)' : 'var(--brand)'} /><small>{retry ? 'Check-in · similar question' : `${inFix ? 'Fix-it · ' : ''}${n} of ${total}`}</small></div>
        <Pill tone="dim"><span style={{ color: DIMENSIONS[item.dim].color }}>{DIMENSIONS[item.dim].icon}</span> {SKILLS[item.skill].label}</Pill>
      </div>
      <div class={`qwrap ${passage ? 'with-passage' : ''}`}>
        {passage && <PassageView passage={passage} />}
        <Card class="qcard">
          {item.figure && <div class="figure" dangerouslySetInnerHTML={{ __html: item.figure }} />}
          <h2 class="stem">{item.stem}</h2>
          <div class="choices" role="group" aria-label="Answer choices">
            {sh.choices.map((ch, k) => {
              const st = phase === 'feedback' ? (k === sh.correct ? 'right' : k === picked ? 'wrong' : 'dim') : '';
              return (
                <button type="button" key={k} class={`choice ${st} ${typeof ch === 'object' ? 'svg' : ''}`} disabled={phase !== 'ask'} onClick={() => choose(k)}>
                  <span class="key">{'ABCD'[k]}</span>
                  {typeof ch === 'string' ? <span class="ctext">{ch}</span> : <span class="csvg" dangerouslySetInnerHTML={{ __html: ch.svg }} />}
                  {st === 'right' && <span class="mark" aria-label="Correct">✓</span>}{st === 'wrong' && <span class="mark" aria-label="Your answer">✗</span>}
                </button>
              );
            })}
          </div>
          {phase === 'feedback' && (
            <div class={`feedback ${last.correct ? 'good' : last.rapid ? 'neutral' : 'bad'}`} role="status">
              <div class="fb-head">
                <b>{last.rapid ? 'That was quick! ⏱️' : last.correct ? ['Nice one! 🎉', 'Correct! ⭐', 'You got it! 💪', 'Yes! 🙌'][pos % 4] : 'Not quite — let’s learn from it 💡'}</b>
                {!last.rapid && last.correct && <span class="gain">+{last.xp} XP{last.coins ? ` · +${last.coins} 🪙` : ''}{last.challenge ? ' · 🧗 challenge!' : ''}</span>}
                {rep && retry && <span class="gain">Not yet — it will come back in the fix-it round</span>}
                {rep && !retry && last.retryId && !last.rapid && <span class="gain">Pass a similar question to earn +{ECON.XP_LEARN} XP</span>}
                {rep && !retry && !last.retryId && !last.rapid && <span class="gain">+{ECON.XP_LEARN} XP for learning</span>}
                {last.correct && retry && <span class="gain">+{last.xp + last.learnXp} XP{last.coins ? ` · +${last.coins} 🪙` : ''} · you’ve got it! 🎯</span>}
              </div>
              {last.rapid && <p>Take a moment to read each question carefully. This one doesn’t count for points — your brain is worth the extra second!</p>}
              {rep && chosenNote && <p class="why-not"><b>Why not that one?</b> {chosenNote}</p>}
              <p class="why"><b>{last.correct ? 'Why it’s right:' : 'The right answer:'}</b> {item.rationale}</p>
              {ai.text && <p class="ai"><b>🤖 Another way to think about it:</b> {ai.text}</p>}
              {ai.err && <p class="err">{ai.err}</p>}
              <div class="row">
                <Btn size="lg" disabled={!canContinue} onClick={next}>{canContinue ? 'Continue ▶' : 'Read the explanation…'}</Btn>
                {rep && !retry && last.retryId && <Btn kind="accent" onClick={() => { nextLock.current = true; lock.current = false; setRetry({ id: last.retryId, forId: item.id }); }}>🎯 Try a similar question</Btn>}
                {rep && tutorAvailable() && <Btn kind="soft" onClick={explainAgain} disabled={ai.busy}>{ai.busy ? 'Thinking…' : 'Explain another way'}</Btn>}
                <button type="button" class="linklike" disabled={flagged} onClick={() => { flagItem(item.id, 'child-reported'); setFlagged(true); }}>{flagged ? 'Thanks — reported' : '🚩 Report this question'}</button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Results({ c, res, sess, index }) {
  const p = getChild(getState(), c.id).progress;
  const totalXp = sess.gained.xp + res.bonuses.reduce((a, b) => a + b.xp, 0);
  const totalCoins = sess.gained.coins + res.bonuses.reduce((a, b) => a + b.coins, 0);
  const [celebrate, setCelebrate] = useState(res.evolved ? 'evolve' : res.levelUp ? 'level' : null);
  const missed = sess.answers.filter((a) => !a.correct && !a.rapid);
  const byDim = {}; sess.answers.forEach((a) => { if (a.rapid) return; (byDim[a.dim] ||= { n: 0, c: 0 }); byDim[a.dim].n++; if (a.correct) byDim[a.dim].c++; });
  const pct = res.answered ? Math.round((res.correct / res.answered) * 100) : 0;
  const msg = !res.qualifies ? 'Every question helps. Come back for a full quest!' : pct >= 90 ? 'Outstanding! Your brain is on fire! 🔥' : pct >= 70 ? 'Great work! You’re getting stronger! 💪' : pct >= 50 ? 'Good effort! Mistakes are how brains grow. 🌱' : 'Hard questions grow your brain the most. Nice try! 🌟';
  return (
    <div class="results">
      {celebrate && (
        <Modal onClose={() => setCelebrate(null)} label="Celebration">
          <Confetti />
          <div class="center">
            <Buddy buddy={p.buddy} size={220} mood="cheer" class="pop" />
            {celebrate === 'evolve' ? (
              <>
                <h2>{p.buddy.name} evolved! 🦋</h2>
                <p>{SPECIES[p.buddy.species].stages[p.buddy.stage - 1]}{p.buddy.stage >= 3 && p.buddy.form ? ` · ${FORMS[p.buddy.form].label}` : ''}</p>
                {p.buddy.stage >= 3 && p.buddy.form && <p class="muted">{FORMS[p.buddy.form].blurb}</p>}
              </>
            ) : <><h2>Level {res.levelUp}! ⭐</h2><p>Your skills are growing.</p></>}
            <Btn onClick={() => setCelebrate(res.evolved && res.levelUp && celebrate === 'evolve' ? 'level' : null)}>Awesome!</Btn>
          </div>
        </Modal>
      )}
      <Card class="narrow center">
        <Buddy buddy={p.buddy} size={150} mood={pct >= 60 ? 'cheer' : 'happy'} />
        <h1>{res.correct} / {res.answered} correct</h1>
        <p class="lead">{msg}</p>
        <div class="gain-row"><span class="gain-big">+{totalXp} XP</span><span class="gain-big">+{totalCoins} 🪙</span></div>
        <ul class="bonus-list">
          {res.bonuses.map((b) => <li key={b.label}>✔ {b.label}: {b.xp ? `+${b.xp} XP ` : ''}{b.coins ? `+${b.coins} 🪙` : ''}</li>)}
          {res.streak && res.streak.count > 1 && <li>🔥 {res.streak.count}-day streak!{res.streak.usedFreeze ? ' (a streak freeze saved you)' : ''}</li>}
        </ul>
        {res.newBadges.length > 0 && <div class="new-badges">{res.newBadges.map((id) => { const b = BADGES.find((x) => x.id === id); return <div class="badge on" key={id}><span>{b.icon}</span><b>{b.name}</b><small>New!</small></div>; })}</div>}
        <div class="chips">{Object.entries(byDim).map(([d, v]) => <span class="chip" key={d} style={{ borderColor: DIMENSIONS[d].color }}>{DIMENSIONS[d].icon} {v.c}/{v.n}</span>)}</div>
        {res.softStop && <p class="notice">🌙 That’s a lot of brain work today. Great time to take a break!</p>}
        <div class="row center"><Btn size="lg" onClick={() => go('/home')}>Back home</Btn>{!res.softStop && <Btn kind="soft" onClick={() => { go('/home'); setTimeout(() => go('/play/mixed'), 30); }}>Another round</Btn>}</div>
      </Card>
      {missed.length > 0 && (
        <Card class="narrow">
          <h2>Review: questions to remember</h2>
          <p class="muted">These will come back in a few days so they stick.</p>
          {missed.map((a) => { const it = index.byId[a.id]; return (
            <details key={a.id} class="review"><summary>{it.stem.length > 90 ? it.stem.slice(0, 90) + '…' : it.stem}</summary>
              {!it.figure && <p><b>Answer:</b> {typeof it.choices[it.answer] === 'string' ? it.choices[it.answer] : '(see picture)'}</p>}<p>{it.rationale}</p></details>
          ); })}
        </Card>
      )}
    </div>
  );
}

// ================= BUDDY CLOSET =================
export function BuddyRoom({ c }) {
  const p = c.progress; const b = p.buddy; const lv = levelFromXp(p.xp);
  const [slot, setSlot] = useState('hat'); const [msg, setMsg] = useState('');
  const [name, setName] = useState(b.name);
  const save = (nb, extra = {}) => setProgress(c.id, { ...p, buddy: nb, ...extra });
  const equip = (acc) => { const eq = { ...b.equipped }; if (eq[acc.slot] === acc.id) delete eq[acc.slot]; else eq[acc.slot] = acc.id; save({ ...b, equipped: eq }); };
  function buy(acc) {
    if (p.coins < acc.price) { setMsg(`You need ${acc.price - p.coins} more ${acc.price - p.coins === 1 ? 'coin' : 'coins'}.`); return; }
    const owned = [...b.owned, acc.id];
    save({ ...b, owned, equipped: { ...b.equipped, [acc.slot]: acc.id } }, { coins: p.coins - acc.price });
    setMsg(`${acc.name} is yours! 🎉`);
  }
  const items = ACCESSORIES.filter((a) => a.slot === slot);
  const nextEvo = b.stage < MAX_STAGE ? EVOLVE_AT[b.stage + 1] : null;
  return (
    <div class="closet">
      <Card class="closet-stage">
        <Buddy buddy={b} size={280} mood="happy" />
        <div class="name-row"><input value={name} maxLength={16} aria-label="Buddy name" onInput={(e) => setName(e.target.value)} onBlur={() => name.trim() && save({ ...b, name: name.trim() })} /></div>
        <p class="muted">{SPECIES[b.species].stages[b.stage - 1]} · {b.stage >= 3 && b.form ? `${FORMS[b.form].label} · Stage ${b.stage}` : `Stage ${b.stage}`}</p>
        {nextEvo ? <p class="evo-hint">🦋 Evolves at level {nextEvo} — you’re level {lv}. {b.stage === 2 ? 'Your strongest subject decides its final form!' : ''}</p> : <p class="evo-hint">🌟 Fully evolved! {b.form && FORMS[b.form].blurb}</p>}
        <div class="hues" role="radiogroup" aria-label="Buddy color">{HUES.map((h2) => <button type="button" role="radio" aria-checked={b.hue === h2.hue} aria-label={h2.label} key={h2.id} class={b.hue === h2.hue ? 'on' : ''} style={{ background: `hsl(${h2.hue} 78% 62%)` }} onClick={() => save({ ...b, hue: h2.hue })} />)}</div>
        <Coin n={p.coins} />
      </Card>
      <Card class="closet-panel">
        <div class="tabs" role="tablist">{SLOTS.map((s) => <button type="button" role="tab" aria-selected={slot === s.id} class={slot === s.id ? 'on' : ''} key={s.id} onClick={() => { setSlot(s.id); setMsg(''); }}>{s.icon} {s.label}</button>)}</div>
        {msg && <p class="notice" role="status">{msg}</p>}
        <div class="acc-grid">
          {items.map((a) => {
            const stt = accessoryStatus(a, p, lv); const on = b.equipped?.[a.slot] === a.id;
            return (
              <div key={a.id} class={`acc ${on ? 'on' : ''} ${stt.locked ? 'locked' : ''}`}>
                <div class="acc-ico"><AccIcon id={a.id} slot={a.slot} size={64} />{stt.locked && <span class="lock">🔒</span>}</div>
                <b>{a.name}</b>
                {stt.owned ? <Btn size="sm" kind={on ? 'primary' : 'soft'} onClick={() => equip(a)}>{on ? 'Wearing ✓' : 'Wear'}</Btn>
                  : stt.locked ? <small class="muted">{stt.reason}</small>
                    : a.price === 0 ? <Btn size="sm" onClick={() => buy(a)}>Claim free</Btn>
                      : <Btn size="sm" kind={p.coins >= a.price ? 'primary' : 'ghost'} onClick={() => buy(a)}>🪙 {a.price}</Btn>}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// ================= REWARDS SHOP =================
export function Shop({ c }) {
  const s = getState(); const p = c.progress;
  const [confirm2, setConfirm2] = useState(null); const [msg, setMsg] = useState('');
  const mine = s.redemptions.filter((r) => r.childId === c.id);
  function request(r) {
    const fresh = getChild(getState(), c.id).progress; const chk = canRedeem(r, fresh.coins, getState().redemptions, c.id); // live balance, never a stale one
    if (!chk.ok) { setMsg(chk.reason); setConfirm2(null); return; }
    addRedemption(makeRedemption(r, c.id));
    setProgress(c.id, { ...fresh, coins: fresh.coins - r.cost });
    setConfirm2(null); setMsg('Request sent! A parent will say yes soon. 🙌');
  }
  return (
    <div class="shop">
      <div class="row between"><h1>Rewards shop</h1><Coin n={p.coins} /></div>
      {msg && <p class="notice" role="status">{msg}</p>}
      <h2 class="sec">Real-life rewards <small class="muted">(a parent approves each one)</small></h2>
      <div class="reward-grid">
        {s.rewards.filter((r) => r.enabled).map((r) => {
          const chk = canRedeem(r, p.coins, s.redemptions, c.id);
          return (
            <Card key={r.id} class={`reward ${chk.ok ? '' : 'off'}`}>
              <div class="reward-ico">{r.icon}</div><b>{r.title}</b><span class="price">🪙 {r.cost}</span>
              {chk.ok ? <Btn onClick={() => setConfirm2(r)}>Ask for it</Btn> : <small class="muted">{chk.reason}</small>}
            </Card>
          );
        })}
      </div>
      <h2 class="sec">Buddy style</h2>
      <Btn kind="soft" onClick={() => go('/buddy')}>👗 Hats, capes, scenes and more →</Btn>
      {mine.length > 0 && (
        <>
          <h2 class="sec">My requests</h2>
          <Card><ul class="req-list">{mine.slice(0, 12).map((r) => <li key={r.id}><span>{r.icon} {r.title}</span><small class="muted">{fmtDate(r.day)}</small><Pill tone={r.status === 'approved' ? 'good' : r.status === 'declined' ? 'bad' : 'plain'}>{r.status === 'pending' ? 'Waiting for a parent' : r.status === 'approved' ? 'Approved ✓' : 'Not this time (coins returned)'}</Pill></li>)}</ul></Card>
        </>
      )}
      {confirm2 && <Modal onClose={() => setConfirm2(null)} label="Confirm reward"><div class="center"><div class="reward-ico big">{confirm2.icon}</div><h2>{confirm2.title}</h2><p>This costs <b>🪙 {confirm2.cost}</b>. A parent will approve it. If they say no, your coins come back.</p><div class="row center"><Btn onClick={() => request(confirm2)}>Yes, ask!</Btn><Btn kind="ghost" onClick={() => setConfirm2(null)}>Not now</Btn></div></div></Modal>}
    </div>
  );
}

// ================= CHILD PROGRESS =================
export function ProgressView({ c }) {
  const p = c.progress; const dims = dimensionScores(p);
  const vals = Object.fromEntries(DIM_IDS.map((d) => [d, dims[d].score]));
  const last14 = useMemo(() => {
    const out = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = dayKey(d); const v = (p.history || []).filter((h2) => h2.date === k).reduce((a, h2) => a + h2.answered, 0); out.push({ label: String(d.getDate()), v }); } return out;
  }, [p.history]);
  return (
    <div class="progress">
      <h1>My progress</h1>
      <div class="grid2">
        <Card><h2>My brain map</h2><Radar values={vals} /></Card>
        <Card><h2>Questions per day</h2><Bars data={last14} height={150} /><p class="muted">Last 14 days · {p.stats.answered} answered in total · {p.stats.correct} correct</p></Card>
      </div>
      <h2 class="sec">Skills</h2>
      <div class="skill-cols">
        {DIM_IDS.map((d) => (
          <Card key={d} style={{ '--dim': DIMENSIONS[d].color }}>
            <h3>{DIMENSIONS[d].icon} {DIMENSIONS[d].label} <Stars n={stars(dims[d].score)} /></h3>
            {skillsOf(d).map((s) => { const sk = p.skills[s]; return <div class="skill-row" key={s}><span>{SKILLS[s].label}</span><Bar pct={((sk?.r ?? START_R) - 1) / 9} color={DIMENSIONS[d].color} height={8} label={SKILLS[s].label} /><small>{sk ? `${sk.n}` : '–'}</small></div>; })}
          </Card>
        ))}
      </div>
      <h2 class="sec">Badges</h2>
      <div class="badge-grid">{BADGES.map((b) => { const on = (p.badges || []).includes(b.id); return <div class={`badge ${on ? 'on' : ''}`} key={b.id} title={b.desc}><span>{on ? b.icon : '🔒'}</span><b>{b.name}</b><small>{b.desc}</small></div>; })}</div>
    </div>
  );
}
