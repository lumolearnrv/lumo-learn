// Run with: npm run test:rules  (starts the Firestore emulator; needs Java)
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where, arrayUnion } from 'firebase/firestore';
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

describe('everything else is closed', () => {
  it('denies unknown collections', async () => {
    await assertFails(setDoc(doc(db('alice'), 'anything/else'), { a: 1 }));
    await assertFails(getDoc(doc(db('alice'), 'anything/else')));
  });
});
