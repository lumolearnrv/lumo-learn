import { h, Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { Btn, Card, Logo, PinPad, setAuth, go, useStore } from './ui.jsx';
import { Buddy } from './Buddy.jsx';
import { SPECIES, SPECIES_IDS, freshBuddy } from '../shared/creature-data.js';
import { createHousehold, addChild, addParent, childrenOf, importJson, setParentPin as saveParentPin } from '../shared/store.js';
import { makePin, checkPin } from '../shared/crypto.js';
import { cloudEnabled } from '../shared/cloud.js';
import { RestoreFromCloud, ChildJoin } from './cloud-ui.jsx';

function BuddyChooser({ value, onChange }) {
  return (
    <div class="species-grid" role="radiogroup" aria-label="Choose your buddy">
      {SPECIES_IDS.map((id) => {
        const sp = SPECIES[id]; const on = value === id;
        return (
          <button type="button" key={id} role="radio" aria-checked={on} class={`species ${on ? 'on' : ''}`} onClick={() => onChange(id)}>
            <Buddy buddy={{ ...freshBuddy(id), stage: 2 }} equipped={{}} size={104} mood={on ? 'cheer' : 'happy'} />
            <b>{sp.name}</b><small>{sp.blurb}</small>
          </button>
        );
      })}
    </div>
  );
}

export function Setup() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ household: '', parent: '', pin: '', pin2: '', child: '', grade: 4, species: 'fenn', buddy: '' });
  const [err, setErr] = useState('');
  const [pinStage, setPinStage] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function finish() {
    const pin = await makePin(f.pin);
    const pid = createHousehold({ name: f.household || `${f.parent}'s family`, parentName: f.parent.trim(), parentPin: pin });
    addChild({ name: f.child.trim(), grade: f.grade, species: f.species, buddyName: f.buddy.trim() || null, guardianIds: [pid] });
    setAuth(null); go('/');
  }
  async function restore(e) {
    const file = e.target.files?.[0]; if (!file) return;
    try { importJson(await file.text()); go('/'); } catch (x) { setErr(x.message); }
  }

  return (
    <main class="center-wrap">
      <Card class="setup">
        <div class="brand-row"><Logo size={44} /><div><h1>Lumo Learn</h1><p class="muted">Daily brain-building with a buddy that grows as you learn.</p></div></div>
        {step === 0 && (
          <>
            <h2>Welcome! Let’s set up your family.</h2>
            <p>You’ll create a parent profile (protected by a 4-digit PIN) and a profile for your learner. You can add more parents and children later.</p>
            <label>Family name<input value={f.household} onInput={set('household')} placeholder="e.g. The Rodriguez family" /></label>
            <label>Your name (parent)<input value={f.parent} onInput={set('parent')} placeholder="Your first name" autoComplete="given-name" /></label>
            <div class="row"><Btn onClick={() => { if (!f.parent.trim()) return setErr('Please enter your name.'); setErr(''); setStep(1); }}>Continue</Btn>
              <label class="btn btn-ghost file-btn">Restore a backup<input type="file" accept="application/json" onChange={restore} hidden /></label></div>
            {cloudEnabled && <p class="center"><button type="button" class="linklike" onClick={() => setStep('cloud')}>Joining a family that already exists? Sign in or enter a family code</button><br /><span class="muted small">For a second parent, or a new device. Use this instead of the form above.</span><br /><button type="button" class="linklike" onClick={() => setStep('child')}>This is a child’s own device? Enter the code from your parent</button></p>}
            {err && <p class="err">{err}</p>}
          </>
        )}
        {step === 'cloud' && <RestoreFromCloud onBack={() => setStep(0)} />}
        {step === 'child' && <ChildJoin onBack={() => setStep(0)} />}
        {step === 1 && (
          <>
            {!pinStage ? <PinPad title="Choose your parent PIN" sub="4 digits. You will need it to open the parent area." onSubmit={(p) => { setF({ ...f, pin: p }); setPinStage(true); }} onCancel={() => setStep(0)} /> :
              <PinPad title="Enter it again" sub="Just to be sure." error={err} onSubmit={(p) => { if (p === f.pin) { setErr(''); setStep(2); setPinStage(false); } else { setErr('Those did not match. Try again.'); setPinStage(false); setF({ ...f, pin: '' }); } }} onCancel={() => { setPinStage(false); }} />}
          </>
        )}
        {step === 2 && (
          <>
            <h2>Who’s learning?</h2>
            <label>Learner’s first name<input value={f.child} onInput={set('child')} placeholder="First name" /></label>
            <label>Grade<select value={f.grade} onChange={(e) => setF({ ...f, grade: Number(e.target.value) })}><option value={3}>3rd grade</option><option value={4}>4th grade</option></select></label>
            <p class="muted small">You can change this any time in the parent area, and add more children later.</p>
            <h3>Pick a buddy</h3>
            <BuddyChooser value={f.species} onChange={(s) => setF({ ...f, species: s })} />
            <label>Name your buddy (optional)<input value={f.buddy} onInput={set('buddy')} placeholder={SPECIES[f.species].name} maxLength={16} /></label>
            {err && <p class="err">{err}</p>}
            <div class="row"><Btn kind="ghost" onClick={() => setStep(1)}>Back</Btn><Btn onClick={() => { if (!f.child.trim()) return setErr('Please enter a name.'); finish(); }}>Start learning ✨</Btn></div>
          </>
        )}
      </Card>
    </main>
  );
}

export function Picker() {
  const s = useStore();
  const [parentPin, setParentPin] = useState(false);
  const [pinFor, setPinFor] = useState(null);
  const [err, setErr] = useState('');
  const [pickParent, setPickParent] = useState(null);
  const [newPin, setNewPin] = useState(null);

  // Lockout: after 5 wrong PINs in a row, wait 60 seconds (kept for this browser tab).
  const lockLeft = () => Math.max(0, Math.ceil(((Number(sessionStorage.getItem('lumo:lock')) || 0) - Date.now()) / 1000));
  function miss(kind) {
    const n = (Number(sessionStorage.getItem('lumo:miss')) || 0) + 1;
    if (n >= 5) { sessionStorage.setItem('lumo:lock', String(Date.now() + 60000)); sessionStorage.removeItem('lumo:miss'); setErr('Too many wrong tries. Wait a minute and try again.'); } else { sessionStorage.setItem('lumo:miss', String(n)); setErr('Wrong PIN. Try again.'); }
  }
  async function tryParent(pin, p) {
    if (lockLeft()) return setErr(`Too many wrong tries. Wait ${lockLeft()} seconds and try again.`);
    if (await checkPin(pin, p.pin)) { sessionStorage.removeItem('lumo:miss'); setAuth({ role: 'parent', id: p.id }); go('/parent'); } else miss('parent');
  }
  async function tryChild(pin, c) {
    if (lockLeft()) return setErr(`Too many wrong tries. Wait ${lockLeft()} seconds and try again.`);
    if (await checkPin(pin, c.pin)) { sessionStorage.removeItem('lumo:miss'); setAuth({ role: 'child', id: c.id }); go('/home'); } else miss('child');
  }
  function openChild(c) { if (c.pin) { setErr(''); setPinFor(c); } else { setAuth({ role: 'child', id: c.id }); go('/home'); } }

  if (parentPin) {
    const p = pickParent || (s.parents.length === 1 ? s.parents[0] : null);
    if (!p) return (
      <main class="center-wrap"><Card><h2>Which parent?</h2><div class="stack">{s.parents.map((x) => <Btn key={x.id} kind="soft" onClick={() => setPickParent(x)}>{x.name}</Btn>)}<Btn kind="ghost" onClick={() => setParentPin(false)}>Back</Btn></div></Card></main>
    );
    if (!p.pin && !s.demo) {
      // A parent profile with no PIN would be open to anyone: make them choose one first.
      return <main class="center-wrap"><Card>{newPin === null
        ? <PinPad title={`${p.name}, create your PIN`} sub="4 digits. It keeps the parent area locked." error={err} onSubmit={(pin) => { setErr(''); setNewPin(pin); }} onCancel={() => { setParentPin(false); setPickParent(null); setErr(''); }} />
        : <PinPad title="Type it once more" error={err} onSubmit={async (pin) => { if (pin !== newPin) { setErr('Those did not match. Start again.'); setNewPin(null); return; } saveParentPin(p.id, await makePin(pin)); setNewPin(null); setErr(''); setAuth({ role: 'parent', id: p.id }); go('/parent'); }} onCancel={() => { setNewPin(null); setErr(''); }} />}</Card></main>;
    }
    return <main class="center-wrap"><Card><PinPad title={`${p.name}, enter your PIN`} error={err} onSubmit={(pin) => tryParent(pin, p)} onCancel={() => { setParentPin(false); setPickParent(null); setErr(''); }} /></Card></main>;
  }
  if (pinFor) return <main class="center-wrap"><Card><PinPad title={`${pinFor.name}’s PIN`} error={err} onSubmit={(pin) => tryChild(pin, pinFor)} onCancel={() => { setPinFor(null); setErr(''); }} /></Card></main>;

  return (
    <main class="center-wrap">
      <div class="picker">
        <div class="brand-row"><Logo size={44} /><h1>Who’s learning today?</h1></div>
        <div class="picker-grid">
          {s.children.map((c) => (
            <button type="button" class="profile" key={c.id} onClick={() => openChild(c)}>
              <Buddy buddy={c.progress.buddy} size={132} mood="cheer" />
              <b>{c.name}</b><small>{c.progress.buddy.name} · Lv {Math.floor(Math.sqrt(c.progress.xp / 50)) + 1}</small>
            </button>
          ))}
        </div>
        <Btn kind="ghost" onClick={() => { setErr(''); setParentPin(true); }}>🔒 Parent area</Btn>
      </div>
    </main>
  );
}
