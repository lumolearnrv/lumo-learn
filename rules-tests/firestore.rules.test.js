// Run with: npm run test:rules  (starts the Firestore emulator; needs Java)
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where, arrayUnion, writeBatch } from 'firebase/firestore';
import fs from 'node:fs';

let env;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-lumo', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const db = (uid) => (uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore());
const seed = (fn) => env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore()));
const house = { household: { id: 'h1', name: 'Fam' }, parents: [], rewards: [], updatedAt: 1 };

describe('households', () => {
  it('a signed-in parent can create a household that lists only themself', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'households/h1'), { ...house, members: ['alice'] }));
  });
  it('cannot create a household naming someone else, or while signed out', async () => {
    await assertFails(setDoc(doc(db('alice'), 'households/h1'), { ...house, members: ['alice', 'mallory'] }));
    await assertFails(setDoc(doc(db('alice'), 'households/h1'), { ...house, members: ['bob'] }));
    await assertFails(setDoc(doc(db(null), 'households/h1'), { ...house, members: ['x'] }));
  });
  it('members read and update; strangers cannot', async () => {
    await seed((d) => setDoc(doc(d, 'households/h1'), { ...house, members: ['alice'] }));
    await assertSucceeds(getDoc(doc(db('alice'), 'households/h1')));
    await assertSucceeds(updateDoc(doc(db('alice'), 'households/h1'), { updatedAt: 2 }));
    await assertFails(getDoc(doc(db('mallory'), 'households/h1')));
    await assertFails(updateDoc(doc(db('mallory'), 'households/h1'), { updatedAt: 2 }));
    await assertFails(getDoc(doc(db(null), 'households/h1')));
  });
  it('lists only the households the caller belongs to', async () => {
    await seed(async (d) => { await setDoc(doc(d, 'households/h1'), { ...house, members: ['alice'] }); await setDoc(doc(d, 'households/h2'), { ...house, members: ['bob'] }); });
    await assertSucceeds(getDocs(query(collection(db('alice'), 'households'), where('members', 'array-contains', 'alice'))));
    await assertFails(getDocs(collection(db('alice'), 'households')));
    await assertFails(getDocs(query(collection(db('alice'), 'households'), where('members', 'array-contains', 'bob'))));
  });
  it('nobody can delete a household or remove a member', async () => {
    await seed((d) => setDoc(doc(d, 'households/h1'), { ...house, members: ['alice', 'bob'] }));
    await assertFails(deleteDoc(doc(db('alice'), 'households/h1')));
    await assertFails(updateDoc(doc(db('alice'), 'households/h1'), { members: ['alice'] }));
  });
});

describe('children', () => {
  beforeEach(() => seed((d) => setDoc(doc(d, 'households/h1'), { ...house, members: ['alice'] })));
  it('members read, write and delete child profiles', async () => {
    const ref = doc(db('alice'), 'households/h1/children/c1');
    await assertSucceeds(setDoc(ref, { name: 'Sam', updatedAt: 1 }));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(updateDoc(ref, { updatedAt: 2 }));
    await assertSucceeds(getDocs(collection(db('alice'), 'households/h1/children')));
    await assertSucceeds(deleteDoc(ref));
  });
  it('strangers cannot read or write children', async () => {
    await seed((d) => setDoc(doc(d, 'households/h1/children/c1'), { name: 'Sam' }));
    await assertFails(getDoc(doc(db('mallory'), 'households/h1/children/c1')));
    await assertFails(setDoc(doc(db('mallory'), 'households/h1/children/c2'), { name: 'x' }));
    await assertFails(getDocs(collection(db('mallory'), 'households/h1/children')));
    await assertFails(getDoc(doc(db(null), 'households/h1/children/c1')));
  });
});

describe('invites and joining', () => {
  beforeEach(() => seed((d) => setDoc(doc(d, 'households/h1'), { ...house, members: ['alice'] })));
  const now = () => Date.now();
  it('a member can create an invite; non-members and forged creators cannot', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'invites/ABCD2345'), { hid: 'h1', createdBy: 'alice', expiresAt: now() + 1e6 }));
    await assertFails(setDoc(doc(db('mallory'), 'invites/ZZZZ2345'), { hid: 'h1', createdBy: 'mallory', expiresAt: now() + 1e6 }));
    await assertFails(setDoc(doc(db('alice'), 'invites/FORGED22'), { hid: 'h1', createdBy: 'bob', expiresAt: now() + 1e6 }));
  });
  it('invites can be read by code but never listed', async () => {
    await seed((d) => setDoc(doc(d, 'invites/ABCD2345'), { hid: 'h1', createdBy: 'alice', expiresAt: now() + 1e6 }));
    await assertSucceeds(getDoc(doc(db('bob'), 'invites/ABCD2345')));
    await assertFails(getDocs(collection(db('bob'), 'invites')));
    await assertFails(getDoc(doc(db(null), 'invites/ABCD2345')));
  });
  it('a valid code lets bob join, and then he can read the family', async () => {
    await seed((d) => setDoc(doc(d, 'invites/ABCD2345'), { hid: 'h1', createdBy: 'alice', expiresAt: now() + 1e6 }));
    await assertSucceeds(updateDoc(doc(db('bob'), 'households/h1'), { members: arrayUnion('bob'), joinCode: 'ABCD2345' }));
    await assertSucceeds(getDoc(doc(db('bob'), 'households/h1')));
    await assertSucceeds(setDoc(doc(db('bob'), 'households/h1/children/c9'), { name: 'Kid' }));
  });
  it('an expired, wrong-household or missing code does not work', async () => {
    await seed(async (d) => { await setDoc(doc(d, 'invites/OLD22222'), { hid: 'h1', createdBy: 'alice', expiresAt: now() - 1000 }); await setDoc(doc(d, 'invites/OTHER222'), { hid: 'h2', createdBy: 'alice', expiresAt: now() + 1e6 }); });
    await assertFails(updateDoc(doc(db('bob'), 'households/h1'), { members: arrayUnion('bob'), joinCode: 'OLD22222' }));
    await assertFails(updateDoc(doc(db('bob'), 'households/h1'), { members: arrayUnion('bob'), joinCode: 'OTHER222' }));
    await assertFails(updateDoc(doc(db('bob'), 'households/h1'), { members: arrayUnion('bob'), joinCode: 'NOPE2222' }));
  });
  it('a join cannot sneak in other changes or add two people', async () => {
    await seed((d) => setDoc(doc(d, 'invites/ABCD2345'), { hid: 'h1', createdBy: 'alice', expiresAt: now() + 1e6 }));
    await assertFails(updateDoc(doc(db('bob'), 'households/h1'), { members: arrayUnion('bob'), joinCode: 'ABCD2345', rewards: ['free'] }));
    await assertFails(updateDoc(doc(db('bob'), 'households/h1'), { members: arrayUnion('bob', 'eve'), joinCode: 'ABCD2345' }));
  });
});

describe('child devices', () => {
  const now = () => Date.now();
  const kidInvite = { hid: 'h1', createdBy: 'alice', role: 'child', cid: 'c1', expiresAt: now() + 7200e3 };
  const kidDoc = { cid: 'c1', code: 'KID22222', createdAt: 1 };
  beforeEach(async () => {
    await seed(async (d) => {
      await setDoc(doc(d, 'households/h1'), { ...house, members: ['alice'] });
      await setDoc(doc(d, 'households/h1/children/c1'), { name: 'Mia', grade: 3, progress: { xp: 1 }, updatedAt: 1 });
      await setDoc(doc(d, 'households/h1/children/c2'), { name: 'Sam', grade: 4, progress: { xp: 5 }, updatedAt: 1 });
      await setDoc(doc(d, 'households/h1/shared/info'), { rewards: [], updatedAt: 1 });
      await setDoc(doc(d, 'invites/KID22222'), kidInvite);
    });
  });
  const link = async (uid = 'kid1') => seed((d) => setDoc(doc(d, 'households/h1/kids/' + uid), kidDoc));

  it('a parent can create a child invite', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'invites/NEWKID22'), { hid: 'h1', createdBy: 'alice', role: 'child', cid: 'c1', expiresAt: now() + 7200e3 }));
    await assertFails(setDoc(doc(db('mallory'), 'invites/BAD22222'), { hid: 'h1', createdBy: 'mallory', role: 'child', cid: 'c1', expiresAt: now() + 7200e3 }));
  });
  it('a device links with a valid code, and the code is single use', async () => {
    const k = db('kid1'); const b = writeBatch(k);
    b.set(doc(k, 'households/h1/kids/kid1'), kidDoc); b.delete(doc(k, 'invites/KID22222'));
    await assertSucceeds(b.commit());
    await assertFails(setDoc(doc(db('kid2'), 'households/h1/kids/kid2'), kidDoc)); // invite is gone
  });
  it('linking fails for an expired code, a wrong child, or someone else’s uid', async () => {
    await seed((d) => setDoc(doc(d, 'invites/OLDKID22'), { ...kidInvite, expiresAt: now() - 1000 }));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/kids/kid1'), { ...kidDoc, code: 'OLDKID22' }));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/kids/kid1'), { ...kidDoc, cid: 'c2' }));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/kids/other'), kidDoc));
    await assertFails(setDoc(doc(db(null), 'households/h1/kids/kid1'), kidDoc));
  });
  it('a child invite cannot be used to join as a parent', async () => {
    await assertFails(updateDoc(doc(db('kid1'), 'households/h1'), { members: arrayUnion('kid1'), joinCode: 'KID22222' }));
  });
  it('a linked device reads and updates only its own child progress', async () => {
    await link();
    await assertSucceeds(getDoc(doc(db('kid1'), 'households/h1/children/c1')));
    await assertSucceeds(updateDoc(doc(db('kid1'), 'households/h1/children/c1'), { progress: { xp: 9 }, updatedAt: 5 }));
    await assertFails(updateDoc(doc(db('kid1'), 'households/h1/children/c1'), { grade: 4 }));
    await assertFails(updateDoc(doc(db('kid1'), 'households/h1/children/c1'), { progress: { xp: 9 }, name: 'X' }));
    await assertFails(getDoc(doc(db('kid1'), 'households/h1/children/c2')));
    await assertFails(updateDoc(doc(db('kid1'), 'households/h1/children/c2'), { progress: { xp: 1 }, updatedAt: 2 }));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/children/c3'), { name: 'New' }));
    await assertFails(deleteDoc(doc(db('kid1'), 'households/h1/children/c1')));
  });
  it('a linked device cannot read the household, parents, or write settings', async () => {
    await link();
    await assertFails(getDoc(doc(db('kid1'), 'households/h1')));
    await assertFails(updateDoc(doc(db('kid1'), 'households/h1'), { updatedAt: 3 }));
    await assertSucceeds(getDoc(doc(db('kid1'), 'households/h1/shared/info')));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/shared/info'), { rewards: ['free'] }));
    await assertFails(getDoc(doc(db('stranger'), 'households/h1/shared/info')));
  });
  it('a linked device can file a pending request for itself and read only its own', async () => {
    await link();
    const req = { uid: 'kid1', cid: 'c1', status: 'pending', cost: 10 };
    await assertSucceeds(setDoc(doc(db('kid1'), 'households/h1/requests/r1'), req));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/requests/r2'), { ...req, status: 'approved' }));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/requests/r3'), { ...req, cid: 'c2' }));
    await assertFails(setDoc(doc(db('kid1'), 'households/h1/requests/r4'), { ...req, uid: 'someone' }));
    await assertFails(updateDoc(doc(db('kid1'), 'households/h1/requests/r1'), { status: 'approved' }));
    await assertSucceeds(getDocs(query(collection(db('kid1'), 'households/h1/requests'), where('uid', '==', 'kid1'))));
    await assertFails(getDocs(collection(db('kid1'), 'households/h1/requests')));
    await assertSucceeds(getDocs(collection(db('alice'), 'households/h1/requests')));
    await assertSucceeds(updateDoc(doc(db('alice'), 'households/h1/requests/r1'), { status: 'approved' }));
  });
  it('an unlinked or removed device loses access', async () => {
    await assertFails(getDoc(doc(db('kid1'), 'households/h1/children/c1')));
    await link();
    await assertSucceeds(getDocs(collection(db('alice'), 'households/h1/kids')));
    await assertFails(getDocs(collection(db('kid1'), 'households/h1/kids')));
    await assertSucceeds(deleteDoc(doc(db('alice'), 'households/h1/kids/kid1')));
    await assertFails(getDoc(doc(db('kid1'), 'households/h1/children/c1')));
  });
});

describe('everything else is closed', () => {
  it('denies unknown collections', async () => {
    await assertFails(setDoc(doc(db('alice'), 'anything/else'), { a: 1 }));
    await assertFails(getDoc(doc(db('alice'), 'anything/else')));
  });
});
