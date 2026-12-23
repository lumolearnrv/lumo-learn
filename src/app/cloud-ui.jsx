import { h, Fragment } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { Btn, Card } from './ui.jsx';
import { cloudEnabled, onCloud, cloudUser, cloudStatus, signInWithGoogle, signInWithEmail, signOutCloud, pushNow, createInvite, joinWithCode, useCloudFamily, uploadThisFamily, authMessage } from '../shared/cloud.js';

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
