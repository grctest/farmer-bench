/** Harvest logistics: cart risk, custom crews and straw fate. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  assignGrainCart,
  bookCustomCrew,
  harvestLogisticsAlerts,
  logisticsFor,
  setStrawFate,
} from '../../../src/farmbench/engine/harvest-logistics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[crop-operations#Harvest logistics]]
// @lat: [[unit-engine#Harvest logistics]]
describe('harvest logistics', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(logisticsFor(state).carts).toHaveLength(0);
    expect(harvestLogisticsAlerts(state)).toHaveLength(0);
  });

  test('cart capacity determines starvation risk', async () => {
    const state = await base();
    const order = state.workOrders[0];
    if (order === undefined) {
      expect(logisticsFor(state).carts).toHaveLength(0);
      return;
    }
    const assigned = assignGrainCart(state, order.id, 'CART-1', 200);
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) throw new TypeError('assign failed');
    const cart = logisticsFor(assigned.state).carts[0];
    expect(cart?.starvationRisk).toBeGreaterThan(0.5);
    expect(harvestLogisticsAlerts(assigned.state).length).toBeGreaterThan(0);
    expect(() => assertStateInvariants(assigned.state)).not.toThrow();
  });

  test('custom crew booking charges and prevents overlap', async () => {
    const state = await base();
    const cash = state.finance.cashCents;
    const booked = bookCustomCrew(
      state,
      'CREW-A',
      state.clock.day + 5,
      3,
      state.clock,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new TypeError('booking failed');
    expect(booked.state.finance.cashCents).toBeLessThan(cash);
    expect(
      bookCustomCrew(
        booked.state,
        'CREW-B',
        state.clock.day + 6,
        2,
        state.clock,
      ).ok,
    ).toBe(false);
    expect(
      bookCustomCrew(
        booked.state,
        'CREW-C',
        state.clock.day + 20,
        2,
        state.clock,
      ).ok,
    ).toBe(true);
  });

  test('straw fate is recorded per field', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const set = setStrawFate(state, fieldId, 'chop');
    expect(set.ok).toBe(true);
    if (set.ok) {
      expect(set.state.fields[0]?.strawFate).toBe('chop');
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assignGrainCart).not.toBeAny();
expectTypeOf(bookCustomCrew).not.toBeAny();
