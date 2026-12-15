import { describe, expect, test } from 'bun:test';
import {
  type DraftStorage,
  clearDraft,
  draftKey,
  loadDraft,
  saveDraft,
} from '../src/game/drafts.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#drafts]]
function memoryStorage(): DraftStorage & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('action drafts', () => {
  test('round-trips a draft under the action key', () => {
    const storage = memoryStorage();
    saveDraft(storage, 'order-input', {
      targetId: 'F-1',
      values: { product: 'seed-corn', quantity: 25 },
    });
    expect(storage.map.has(draftKey('order-input'))).toBe(true);
    expect(loadDraft(storage, 'order-input')).toEqual({
      targetId: 'F-1',
      values: { product: 'seed-corn', quantity: 25 },
    });
    clearDraft(storage, 'order-input');
    expect(loadDraft(storage, 'order-input')).toBeUndefined();
  });

  test('keeps drafts per action', () => {
    const storage = memoryStorage();
    saveDraft(storage, 'plant', { values: { seed_units: 800 } });
    saveDraft(storage, 'spray', { values: { rate_l_ac: 2 } });
    expect(loadDraft(storage, 'plant')?.values['seed_units']).toBe(800);
    expect(loadDraft(storage, 'spray')?.values['rate_l_ac']).toBe(2);
    clearDraft(storage, 'plant');
    expect(loadDraft(storage, 'plant')).toBeUndefined();
    expect(loadDraft(storage, 'spray')?.values['rate_l_ac']).toBe(2);
  });

  test('survives corrupt stored text', () => {
    const storage = memoryStorage();
    storage.map.set(draftKey('order-input'), '{not json');
    expect(loadDraft(storage, 'order-input')).toBeUndefined();
  });

  test('a full or blocked storage never throws', () => {
    const broken: DraftStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() =>
      saveDraft(broken, 'plant', { values: { seed_units: 1 } }),
    ).not.toThrow();
    expect(() => clearDraft(broken, 'plant')).not.toThrow();
  });
});
