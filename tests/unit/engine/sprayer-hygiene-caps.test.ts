/** Hygiene record caps prune FIFO instead of bricking later actions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  disposeRinsate,
  hygieneFor,
  inventoryPesticide,
  notifyPollinators,
  pollinatorNoticeActive,
  registerSprayer,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function base(): FarmState {
  const state = buildStartingState(catalog);
  const withApiary: FarmState = {
    ...state,
    apiary: [
      {
        colony: {
          id: 'A-1',
          population: 20_000,
          healthPct: 80,
          honeyKg: 0,
          miteLevel: 0.1,
        },
        valueCents: 25_000,
      },
    ],
    inventory: [
      ...state.inventory,
      ...Array.from({ length: 25 }, (_, index) => ({
        id: `L-CAP-${index}`,
        productId: 'herbicide-broadleaf',
        quantity: 1,
        unit: 'L',
        valueCents: 100,
      })),
    ],
  } as FarmState;
  const registered = registerSprayer(
    withApiary,
    'sprayer_pull_60ft',
    withApiary.clock,
  );
  if (!registered.ok) throw new TypeError('register failed');
  return registered.state;
}

// @lat: [[unit-engine#Engine unit tests#sprayer hygiene record caps]]
describe('sprayer hygiene record caps', () => {
  test('a full notice list still accepts a new notice and drops the oldest', () => {
    let state = base();
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');
    for (let index = 0; index < 13; index++) {
      const notified = notifyPollinators(state, fieldId, 'A-1', state.clock);
      expect(notified.ok).toBe(true);
      if (!notified.ok) return;
      state = notified.state;
    }
    const notices = hygieneFor(state)?.notices ?? [];
    expect(notices).toHaveLength(12);
    expect(new Set(notices.map((notice) => notice.id)).size).toBe(12);
    expect(pollinatorNoticeActive(state, fieldId, state.clock)).toBe(true);
  });

  test('a full storage list still accepts new stock and drops the oldest', () => {
    let state = base();
    for (let index = 0; index < 25; index++) {
      const stored = inventoryPesticide(
        state,
        'herbicide-broadleaf',
        1,
        180,
        state.clock,
        undefined,
        `L-CAP-${index}`,
      );
      expect(stored.ok).toBe(true);
      if (!stored.ok) return;
      state = stored.state;
    }
    expect(hygieneFor(state)?.storage).toHaveLength(24);
  });

  test('a full rinsate list still disposes and drops the oldest record', () => {
    let state = base();
    for (let day = 1; day <= 25; day++) {
      const clock = { ...state.clock, day };
      const disposed = disposeRinsate(
        state,
        'sprayer_pull_60ft',
        true,
        clock,
        'caps',
      );
      expect(disposed.ok).toBe(true);
      if (!disposed.ok) return;
      state = disposed.state;
    }
    expect(hygieneFor(state)?.rinsate).toHaveLength(24);
  });
});
