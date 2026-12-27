import { describe, it, expect } from 'vitest';
import { mergeRedemptions } from '../shared/cloud.js';
import * as store from '../shared/store.js';

describe('reward requests merge by id', () => {
  const a = { id: 'r1', childId: 'c1', status: 'approved', ts: 1 };
  it('keeps a request filed on another device even when this device is newer', () => {
    const local = [a]; const remote = [{ id: 'r2', childId: 'c1', status: 'pending', ts: 2 }, a];
    const m = mergeRedemptions(local, remote);
    expect(m.map((x) => x.id)).toEqual(['r2', 'r1']);
  });
  it('a decision beats pending, in either direction', () => {
    expect(mergeRedemptions([{ id: 'r1', status: 'pending' }], [{ id: 'r1', status: 'declined' }])[0].status).toBe('declined');
    expect(mergeRedemptions([{ id: 'r1', status: 'declined' }], [{ id: 'r1', status: 'pending' }])[0].status).toBe('declined');
  });
});

describe('parents', () => {
  it('cannot remove the only parent, or a parent who is the only guardian of a child', () => {
    store.setState({ ...store.emptyState() }, { silent: true });
    const p1 = store.createHousehold({ name: 'F', parentName: 'A', parentPin: null });
    store.addChild({ name: 'K', species: 'blob', buddyName: null, guardianIds: [p1] });
    expect(store.removeParent(p1)).toBe(false);
    const p2 = store.addParent({ name: 'B', pin: null });
    expect(store.removeParent(p1)).toBe(false);             // p1 is K's only guardian
    expect(store.removeParent(p2)).toBe(true);
    expect(store.getState().parents).toHaveLength(1);
  });
});
