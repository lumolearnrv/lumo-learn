import { h, Fragment } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { Btn, Card } from './ui.jsx';
import { cloudEnabled, createChildInvite, listDevices, removeDevice, joinAsChild, unlinkThisDevice, lastUnlinkMessage, CHILD_CODE_HOURS, onCloud, cloudUser, cloudStatus, signInWithGoogle, signInWithEmail, signOutCloud, pushNow, createInvite, joinWithCode, useCloudFamily, uploadThisFamily, authMessage } from '../shared/cloud.js';

function useCloud() {
  const [, tick] = useState(0);
  useEffect(() => onCloud(() => tick((n) => n + 1)), []);
  return { user: cloudUser(), st: cloudStatus() };
}

/** Parent sign-in: Google or email + password. Used on first run and in Settings. */
export function SignInBox() {
  const [f, setF] = useState({ email: '', pw: '' }); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const run = (fn) => async () => { setBusy(true); setMsg(''); try { await fn(); } catch (e) { setMsg(authMessage(e)); } finally { setBusy(false); } };
  return (
    <div class="stack">
      <Btn size="lg" disabled={busy} onClick={run(signInWithGoogle)}>Continue with Google</Btn>
      <p class="muted small center">or use an email and password</p>
      <label>Email<input type="email" autoComplete="email" value={f.email} onInput={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" autoComplete="current-password" value={f.pw} onInput={(e) => setF({ ...f, pw: e.target.value })} /></label>
      <div class="row"><Btn kind="soft" disabled={busy} onClick={run(() => signInWithEmail(f.email.trim(), f.pw))}>Sign in</Btn><Btn kind="ghost" disabled={busy} onClick={run(() => signInWithEmail(f.email.trim(), f.pw, true))}>Create account</Btn></div>
      {msg && <p class="err" role="alert">{msg}</p>}
    </div>
  );
}

function JoinBox() {
  const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  return (
    <div>
      <label>Family code from another parent<input value={code} onInput={(e) => setCode(e.target.value)} placeholder="8 letters and numbers" autoCapitalize="characters" maxLength={12} /></label>
      <div class="row"><Btn kind="soft" disabled={busy || !code.trim()} onClick={async () => { setBusy(true); setMsg(''); try { await joinWithCode(code); } catch (e) { setMsg(e.message); } finally { setBusy(false); } }}>Join this family</Btn></div>
      {msg && <p class="err" role="alert">{msg}</p>}
    </div>
  );
}

/** Shown on the first-run screen: bring an existing family onto this device. */
export function RestoreFromCloud({ onBack }) {
  const { user, st } = useCloud();
  return (
    <>
      <h2>Join your family</h2>
      <p class="muted">Sign in with your own parent account. If you already have a family saved to it, it opens here. If another parent invited you, sign in (or create an account) and then enter the family code they sent you.</p>
      {!user ? <SignInBox /> : (
        <>
          <p>Signed in as <b>{user.email}</b>. {st.error ? <span class="err">{st.error}</span> : st.nofamily ? 'No family is saved to this account yet.' : 'Looking for your family…'}</p>
          {st.nofamily && <><p class="muted">If another parent shared a family code with you, enter it here.</p><JoinBox /></>}
        </>
      )}
      <div class="row"><Btn kind="ghost" onClick={onBack}>Back</Btn>{user && <Btn kind="ghost" onClick={signOutCloud}>Use a different account</Btn>}</div>
    </>
  );
}

export function CloudPanel() {
  const { user, st } = useCloud(); const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [copied, setCopied] = useState(false);
  if (!cloudEnabled) return <Card><h3>Sync across devices</h3><p class="muted">Cloud sync is <b>off</b>: everything is stored privately on this device.</p><p class="muted small">You can still move data between devices with <b>Export</b> / <b>Import</b> below.</p></Card>;
  const synced = st.pushedAt ? `Saved to the cloud at ${new Date(st.pushedAt).toLocaleTimeString()}.` : st.synced ? 'Connected.' : '';
  return (
    <Card><h3>Sync across devices</h3>
      {!user ? (
        <>
          <p class="muted">Sign in to keep this family safe in the cloud and open it on other devices. Children never sign in; only parents do.</p>
          <SignInBox />
        </>
      ) : (
        <>
          <p>Signed in as <b>{user.email}</b>. {synced}</p>
          {st.error && <p class="err" role="alert">{st.error}</p>}
          {st.conflict && (
            <div class="notice">
              <p><b>This account already has a family: “{st.conflict.name}”.</b> This device has a different one. Nothing is changed until you choose.</p>
              <div class="row"><Btn onClick={() => useCloudFamily(st.conflict.id).catch((e) => setMsg(e.message))}>Use “{st.conflict.name}” here</Btn><Btn kind="ghost" onClick={() => { if (confirm('Save this device’s family to the cloud as a separate family?')) uploadThisFamily().catch((e) => setMsg(e.message)); }}>Save this device’s family instead</Btn></div>
            </div>
          )}
          <div class="row"><Btn onClick={() => pushNow()}>Sync now</Btn><Btn kind="ghost" onClick={signOutCloud}>Sign out</Btn></div>
          <h4 class="sec">Add another parent</h4>
          <p class="muted small">Create a code and send it to them. They sign in on their device and enter it. The code works for 48 hours.</p>
          <div class="row">
            <Btn kind="soft" onClick={async () => { setMsg(''); setCopied(false); try { setCode(await createInvite()); } catch (e) { setMsg(e.message); } }}>Create a family code</Btn>
            {code && <><b class="code">{code}</b><Btn kind="ghost" size="sm" onClick={() => { navigator.clipboard?.writeText(code); setCopied(true); }}>{copied ? 'Copied ✓' : 'Copy'}</Btn></>}
          </div>
          {msg && <p class="err" role="alert">{msg}</p>}
        </>
      )}
      <p class="muted small">Only parents sign in. Children are profiles inside your family and never need an email address.</p>
    </Card>
  );
}

/** Child's own device: enter the code a parent made. No account, no email. */
export function ChildJoin({ onBack }) {
  const [code, setCode] = useState(''); const [msg, setMsg] = useState(lastUnlinkMessage()); const [busy, setBusy] = useState(false);
  async function go() { setBusy(true); setMsg(''); try { await joinAsChild(code); } catch (e) { setMsg(e.message || 'That did not work. Try again.'); } finally { setBusy(false); } }
  return (
    <>
      <h2>Connect this device</h2>
      <p class="muted">Ask a parent to make a code for you (Parent area &gt; Family &gt; Your own device). It works once and stops working after {CHILD_CODE_HOURS} hours.</p>
      <label>Your code<input value={code} onInput={(e) => setCode(e.target.value)} placeholder="8 letters and numbers" autoCapitalize="characters" autoComplete="off" maxLength={12} onKeyDown={(e) => { if (e.key === 'Enter' && code.trim() && !busy) go(); }} /></label>
      {msg && <p class="err" role="alert">{msg}</p>}
      <div class="row"><Btn disabled={busy || !code.trim()} onClick={go}>{busy ? 'Connecting…' : 'Connect'}</Btn><Btn kind="ghost" onClick={onBack}>Back</Btn></div>
    </>
  );
}

export function UnlinkLink({ button = false }) {
  const run = async () => { if (confirm('Unlink this device? You will need a new code from a parent to connect again. Your progress stays saved.')) await unlinkThisDevice(); };
  return button ? <Btn kind="ghost" size="sm" onClick={run}>Unlink</Btn> : <button type="button" class="linklike" onClick={run}>Not your device? Unlink it</button>;
}

/** Parent: give a child their own device. One card, one row per child. */
export function ChildDevicesCard({ children }) {
  const { user } = useCloud(); const [devs, setDevs] = useState(null); const [inv, setInv] = useState({}); const [msg, setMsg] = useState(''); const [copied, setCopied] = useState('');
  const signed = !!user && !user.isAnonymous;
  const load = () => listDevices().then(setDevs).catch(() => setDevs([]));
  useEffect(() => { if (signed) load(); }, [signed]);
  useEffect(() => { const t = setInterval(() => setInv((o) => ({ ...o })), 30000); return () => clearInterval(t); }, []);
  if (!cloudEnabled) return null;
  const left = (x) => { const m = Math.max(0, Math.round((x.expiresAt - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
  return (
    <Card>
      <h3>Your own device</h3>
      <p class="muted">Give a child their own phone or tablet. They enter a one-time code and see only their own practice, buddy and rewards shop. There is no parent area on their device, and rewards still need your approval.</p>
      {!signed ? <p class="notice">Sign in first (Settings &gt; Sync across devices). Child devices connect through your family account.</p> : (
        <div class="stack">
          {children.map((c) => {
            const mine = (devs || []).filter((d) => d.cid === c.id); const x = inv[c.id]; const live = x && x.expiresAt > Date.now();
            return (
              <div class="fam-row" key={c.id}>
                <span class="fam-name"><b>{c.name}</b> <small class="muted">{mine.length ? `${mine.length} device${mine.length > 1 ? 's' : ''} linked` : 'no device linked'}</small></span>
                <span class="row">
                  <Btn size="sm" kind="soft" onClick={async () => { setMsg(''); setCopied(''); try { const r = await createChildInvite(c.id); setInv((o) => ({ ...o, [c.id]: r })); } catch (e) { setMsg(e.message); } }}>Make a code for {c.name}</Btn>
                  {live && <><b class="code">{x.code}</b><small class="muted">works once · {left(x)} left</small><Btn kind="ghost" size="sm" onClick={() => { navigator.clipboard?.writeText(x.code); setCopied(c.id); }}>{copied === c.id ? 'Copied ✓' : 'Copy'}</Btn></>}
                  {mine.map((d) => <Btn key={d.uid} size="sm" kind="ghost" onClick={async () => { if (confirm(`Remove this device from ${c.name}? It will be signed out.`)) { await removeDevice(d.uid).catch((e) => setMsg(e.message)); load(); } }}>Remove device ({new Date(d.createdAt).toLocaleDateString()})</Btn>)}
                </span>
              </div>
            );
          })}
        </div>
      )}
      {msg && <p class="err" role="alert">{msg}</p>}
    </Card>
  );
}
