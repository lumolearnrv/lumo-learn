import { h, render, Fragment } from 'preact';
import { useEffect } from 'preact/hooks';
import { useStore, useAuth, useRoute, go, setAuth, Logo, Coin, Btn, Card } from './ui.jsx';
import { Setup, Picker } from './screens-entry.jsx';
import { Home, Play, BuddyRoom, Shop, ProgressView } from './screens-child.jsx';
import { Parent } from './screens-parent.jsx';
import { child as getChild, parent as getParent, flushSave, getState } from '../shared/store.js';
import { loadBank } from '../shared/bank.js';
import { UnlinkLink } from './cloud-ui.jsx';
import { initCloud } from '../shared/cloud.js';
import { seedDemo } from './demo.js';
import './styles.css';

function ChildShell({ c, route, childDevice }) {
  const tab = route.startsWith('/buddy') ? 'buddy' : route.startsWith('/shop') ? 'shop' : route.startsWith('/progress') ? 'progress' : 'home';
  const playing = route.startsWith('/play');
  const NAV = [['home', '🏠', 'Home', '/home'], ['buddy', '🐾', 'Buddy', '/buddy'], ['shop', '🎁', 'Shop', '/shop'], ['progress', '📈', 'Progress', '/progress']];
  let body;
  if (route.startsWith('/play')) body = <Play c={c} dim={route.split('/')[2] || 'mixed'} key={route} />;
  else if (tab === 'buddy') body = <BuddyRoom c={c} />;
  else if (tab === 'shop') body = <Shop c={c} />;
  else if (tab === 'progress') body = <ProgressView c={c} />;
  else body = <Home c={c} />;
  return (
    <div class={`shell ${playing ? 'playing' : ''}`}>
      {!playing && (
        <header class="topbar">
          <a href="#/home" class="brand"><Logo size={30} /><b>Lumo</b></a>
          <nav class="nav" aria-label="Main">{NAV.map(([id, ico, label, path]) => <a key={id} href={`#${path}`} class={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined}><span>{ico}</span>{label}</a>)}</nav>
          <div class="top-right"><Coin n={c.progress.coins} />{childDevice ? <UnlinkLink button /> : <Btn kind="ghost" size="sm" onClick={() => { setAuth(null); go('/'); }}>Switch</Btn>}</div>
        </header>
      )}
      <main id="main" class="content">{body}{childDevice && !playing && <p class="center small"><UnlinkLink /></p>}</main>
    </div>
  );
}

function ParentShell({ p, route }) {
  return (
    <div class="shell">
      <header class="topbar">
        <a href="#/parent" class="brand"><Logo size={30} /><b>Lumo</b><small>Parent</small></a>
        <div class="top-right"><Btn kind="ghost" size="sm" onClick={() => { setAuth(null); location.replace('#/'); }}>Lock & leave</Btn></div>
      </header>
      <main id="main" class="content"><Parent pid={p.id} route={route} /></main>
    </div>
  );
}

function App() {
  const s = useStore(); const auth = useAuth(); const route = useRoute();
  useEffect(() => { [...new Set(getState().children.map((c) => c.grade || 4))].forEach((g) => loadBank(g).catch(() => {})); initCloud().catch(() => {}); const f = () => flushSave(); addEventListener('pagehide', f); addEventListener('visibilitychange', f); return () => { removeEventListener('pagehide', f); removeEventListener('visibilitychange', f); }; }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [route]);
  if (s.device?.role === 'child') { const kc = getChild(s, s.device.cid); if (!kc) return <Card class="narrow center"><div class="spinner" /><p>Connecting…</p></Card>; return <ChildShell c={kc} route={route} childDevice />; }
  if (!s.household) return <Setup />;
  if (!auth) return <Picker />;
  if (auth.role === 'parent') { const p = getParent(s, auth.id); if (!p) { setAuth(null); return null; } if (!route.startsWith('/parent')) { location.replace('#/parent'); return null; } return <ParentShell p={p} route={route} />; }
  const c = getChild(s, auth.id); if (!c) { setAuth(null); return null; }
  return <ChildShell c={c} route={route} />;
}

seedDemo();
const root = document.getElementById('app'); root.textContent = ''; // remove the "Loading Lumo…" placeholder
render(<App />, root);

// A new version installs in the background. Reload into it as soon as the child is not in the middle of a quiz.
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || done) return; done = true;
    if (!location.hash.startsWith('#/play')) location.reload(); else addEventListener('hashchange', () => location.reload(), { once: true });
  });
}
