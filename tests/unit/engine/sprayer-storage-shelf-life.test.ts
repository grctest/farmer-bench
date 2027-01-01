/** Pesticide storage shelf life spans the crop-year boundary. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  hygieneFor,
  inventoryPesticide,
  registerSprayer,
  storageEfficacyFactor,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#sprayer storage shelf life]]
describe('sprayer storage shelf life', () => {
  test('a lot stored late in the year keeps its full shelf life', () => {
    const state = buildStartingState(catalog);
    const registered = registerSprayer(state, 'sprayer_pull_60ft', state.clock);
    if (!registered.ok) throw new TypeError('register failed');
    const clock = { ...state.clock, yearIndex: 0, day: 300 };
    const stockedState = {
      ...registered.state,
      inventory: [
        ...registered.state.inventory,
        {
          id: 'L-HERB',
          productId: 'herbicide-broadleaf',
          quantity: 2,
          unit: 'L',
          valueCents: 1000,
        },
      ],
    };
    const stored = inventoryPesticide(
      stockedState,
      'herbicide-broadleaf',
      2,
      180,
      clock,
      undefined,
      'L-HERB',
    );
    if (!stored.ok) throw new TypeError('store failed');
    const record = hygieneFor(stored.state)?.storage.at(-1);
    // 300 + 180 lands on year 1 day 115, not day 365 of year 0.
    expect(record?.storedYearIndex).toBe(0);
    expect(record?.expiryYearIndex).toBe(1);
    expect(record?.expiryDay).toBe(115);
    // The efficacy read agrees at the boundary.
    expect(
      storageEfficacyFactor(stored.state, 'herbicide-broadleaf', {
        ...clock,
        yearIndex: 1,
        day: 100,
      }),
    ).toBe(1);
    expect(
      storageEfficacyFactor(stored.state, 'herbicide-broadleaf', {
        ...clock,
        yearIndex: 1,
        day: 120,
      }),
    ).toBeLessThan(1);
  });
});
