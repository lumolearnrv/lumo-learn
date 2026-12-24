// End-to-end sync test against the Firebase emulators (Auth + Firestore). Two "devices" are two fresh
// copies of the app modules. Run with: npm run test:rules
import { describe, it, expect, vi, beforeAll } from 'vitest';

const until = async (fn, ms = 8000) => { const t = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = false; } if (v) return v; if (Date.now() - t > ms) throw new Error('timeout: ' + fn.toString().slice(0, 120)); await new Promise((r) => setTimeout(r, 100)); } };

beforeAll(() => {
  vi.stubEnv('VITE_FIREBASE_API_KEY', 'fake-key'); vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'demo-lumo');
  vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'demo-lumo.firebaseapp.com'); vi.stubEnv('VITE_FIREBASE_APP_ID', '1:1:web:1');
});

let n = 0;
async function device() {
  vi.resetModules();
  globalThis.__LUMO_TEST__ = { emulators: true, appName: 'dev' + ++n };
  const store = await import('../src/shared/store.js');
  const cloud = await import('../src/shared/cloud.js');
  return { store, cloud };
}
const email = () => `p${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`;

describe('cloud sync (emulator)', () => {
  it('uploads a family, a second device signs in and gets it, and changes flow both ways', async () => {
    const A = await device();
    const pid = A.store.createHousehold({ name: 'Test fam', parentName: 'Pat', parentPin: null });
    const cid = A.store.addChild({ name: 'Sam', species: 'blob', buddyName: null, guardianIds: [pid] });
    const mail = email();
    await A.cloud.signInWithEmail(mail, 'pw123456', true);
    await until(() => A.cloud.cloudUser());
    // device A pushes the household and the child
    await until(async () => { const B0 = A.store.getState(); return B0.household; });
    await new Promise((r) => setTimeout(r, 1500));

    const B = await device();
    expect(B.store.getState().household).toBeNull();
    await B.cloud.signInWithEmail(mail, 'pw123456');
    await until(() => B.store.getState().household?.name === 'Test fam');
    await until(() => B.store.getState().children.length === 1);
    expect(B.store.getState().children[0].name).toBe('Sam');

    // child progress made on B reaches A
    const cB = B.store.getState().children[0];
    B.store.setProgress(cB.id, { ...cB.progress, xp: 777 });
    await until(() => A.store.child(A.store.getState(), cid).progress.xp === 777);

    // a new child added on A reaches B; removing it on B removes it on A
    const c2 = A.store.addChild({ name: 'Mia', species: 'blob', buddyName: null, guardianIds: [pid] });
    await until(() => B.store.getState().children.length === 2);
    B.store.removeChild(c2);
    await until(() => A.store.getState().children.length === 1);
    expect(A.store.getState().removedChildren ?? []).not.toContain(cid);
  }, 60000);

  it('a second parent joins with an invite code; an outsider cannot read the family', async () => {
    const A = await device();
    const pid = A.store.createHousehold({ name: 'Join fam', parentName: 'Pat', parentPin: null });
    A.store.addChild({ name: 'Kid', species: 'blob', buddyName: null, guardianIds: [pid] });
    await A.cloud.signInWithEmail(email(), 'pw123456', true);
    await until(() => A.cloud.cloudUser());
    await new Promise((r) => setTimeout(r, 1500));
    const code = await until(() => A.cloud.createInvite());
    expect(code).toMatch(/^[A-Z2-9]{8}$/);

    const B = await device();
    await B.cloud.signInWithEmail(email(), 'pw123456', true);
    await until(() => B.cloud.cloudUser());
    await expect(B.cloud.joinWithCode('AAAAAAAA')).rejects.toThrow();
    await B.cloud.joinWithCode(code.toLowerCase());
    expect(B.store.getState().household.name).toBe('Join fam');
    expect(B.store.getState().children).toHaveLength(1);

    const C = await device(); // outsider with no code: nothing to adopt
    await C.cloud.signInWithEmail(email(), 'pw123456', true);
    await until(() => C.cloud.cloudUser());
    await new Promise((r) => setTimeout(r, 1500));
    expect(C.store.getState().household).toBeNull();
  }, 60000);

  it('a device that already has its own family is asked before anything is replaced', async () => {
    const A = await device();
    const pa = A.store.createHousehold({ name: 'Cloud fam', parentName: 'Pat', parentPin: null });
    A.store.addChild({ name: 'K', species: 'blob', buddyName: null, guardianIds: [pa] });
    const mail = email();
    await A.cloud.signInWithEmail(mail, 'pw123456', true); await until(() => A.cloud.cloudUser());
    await new Promise((r) => setTimeout(r, 1500));

    const B = await device();
    B.store.createHousehold({ name: 'Local fam', parentName: 'Lee', parentPin: null });
    const seen = []; B.cloud.onCloud((e) => seen.push(e));
    await B.cloud.signInWithEmail(mail, 'pw123456');
    await until(() => seen.some((e) => e.conflict));
    expect(B.store.getState().household.name).toBe('Local fam'); // untouched until the user chooses
    const conflict = seen.find((e) => e.conflict).conflict;
    await B.cloud.useCloudFamily(conflict.id);
    expect(B.store.getState().household.name).toBe('Cloud fam');
  }, 60000);
});

describe('child devices (emulator)', () => {
  it('a child links with a one-time code, syncs progress, files a reward request, and can be removed', async () => {
    const A = await device();
    const pid = A.store.createHousehold({ name: 'Kid fam', parentName: 'Pat', parentPin: null });
    const cid = A.store.addChild({ name: 'Mia', species: 'blob', buddyName: null, guardianIds: [pid], grade: 3 });
    A.store.addChild({ name: 'Sam', species: 'blob', buddyName: null, guardianIds: [pid] });
    await A.cloud.signInWithEmail(email(), 'pw123456', true);
    await until(() => A.cloud.cloudUser());
    await new Promise((r) => setTimeout(r, 1500));
    const { code, expiresAt } = await until(() => A.cloud.createChildInvite(cid));
    expect(code).toMatch(/^[A-Z2-9]{8}$/);
    expect(expiresAt - Date.now()).toBeLessThanOrEqual(2 * 3600 * 1000 + 5000);

    const K = await device();
    await expect(K.cloud.joinAsChild('AAAAAAAA')).rejects.toThrow();
    await K.cloud.joinAsChild(code);
    const ks = K.store.getState();
    expect(ks.device).toMatchObject({ role: 'child', cid });
    expect(ks.children).toHaveLength(1);           // only their own profile
    expect(ks.children[0].name).toBe('Mia');
    expect(ks.parents).toHaveLength(0);            // no parent data on the child's device
    expect(JSON.stringify(ks)).not.toMatch(/Pat/);

    // one-time code
    const J = await device();
    await expect(J.cloud.joinAsChild(code)).rejects.toThrow();

    // child progress reaches the parent
    const c = K.store.getState().children[0];
    K.store.setProgress(cid, { ...c.progress, xp: 321, coins: 50 });
    await until(() => A.store.child(A.store.getState(), cid).progress.xp === 321);

    // reward request reaches the parent as pending; decline refunds the child
    const reward = K.store.getState().rewards[0];
    const { makeRedemption } = await import('../src/shared/rewards.js');
    const r = makeRedemption(reward, cid);
    K.store.addRedemption(r);
    K.store.setProgress(cid, { ...K.store.getState().children[0].progress, coins: 50 - reward.cost });
    await until(() => A.store.getState().redemptions.find((x) => x.id === r.id && x.status === 'pending' && x.viaDevice));
    A.store.resolveRedemption(r.id, 'declined', pid);
    await until(() => K.store.getState().redemptions.find((x) => x.id === r.id)?.status === 'declined');
    await until(() => K.store.getState().children[0].progress.coins === 50);
    await until(() => A.store.child(A.store.getState(), cid).progress.coins === 50);

    // parent removes the device: the next time it tries to save, access is refused and it is wiped
    const devs = await A.cloud.listDevices();
    expect(devs).toHaveLength(1);
    await A.cloud.removeDevice(devs[0].uid);
    K.store.setProgress(cid, { ...K.store.getState().children[0].progress, xp: 400 });
    await until(() => !K.store.getState().device && K.store.getState().children.length === 0, 12000);
  }, 90000);
});
