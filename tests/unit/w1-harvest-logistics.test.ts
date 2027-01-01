/** Focused regressions for the w1 harvest-logistics validation fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  assignGrainCart,
  bookCustomCrew,
  logisticsFor,
} from '../../src/farmbench/engine/harvest-logistics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#w1-harvest-logistics]]
const catalog = await loadCatalogBundle();

function stateWithOrders(ids: readonly string[]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    workOrders: ids.map((id) => ({
      id,
      operation: 'harvest',
      status: 'queued',
    })),
  } as unknown as FarmState;
}

describe('bookCustomCrew input validation', () => {
  test('invalid startDay and days are rejected without state corruption', () => {
    const state = buildStartingState(catalog);
    const day = state.clock.day;
    const invalid: readonly (readonly [number, number])[] = [
      [day - 1, 1],
      [366, 1],
      [day + 0.5, 1],
      [Number.NaN, 1],
      [day, 0],
      [day, 1.5],
      [day, Number.NaN],
      [day, Number.POSITIVE_INFINITY],
    ];
    for (const [startDay, days] of invalid) {
      const result = bookCustomCrew(
        state,
        'CREW-X',
        startDay,
        days,
        state.clock,
      );
      expect(result.ok).toBe(false);
      if (result.ok) continue;
      expect(result.code).toBe('VALIDATION_ERROR');
      expect(result.state).toBe(state);
    }
    expect(logisticsFor(state).crews).toHaveLength(0);
  });

  test('a rejected booking leaves the run advancing cleanly', async () => {
    const run = await createRun({ seed: 'w1-hl-invalid-crew' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'manage_harvest', {
      action: 'crew',
      crewId: 'CREW-X',
      startDay: 999,
      days: 3,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(logisticsFor(session.run.state).crews).toHaveLength(0);
    const advanced = await invokeTool(session, 'advance_one_day');
    expect(advanced.code).toBe('OK');
  });
});

describe('assignGrainCart validation', () => {
  test('empty ids are rejected without state corruption', () => {
    const state = stateWithOrders(['WO-1']);
    for (const [orderId, cartId] of [
      ['', 'CART-A'],
      ['WO-1', ''],
    ] as const) {
      const result = assignGrainCart(state, orderId, cartId);
      expect(result.ok).toBe(false);
      if (result.ok) continue;
      expect(result.code).toBe('VALIDATION_ERROR');
      expect(result.state).toBe(state);
    }
    expect(logisticsFor(state).carts).toHaveLength(0);
    const valid = assignGrainCart(state, 'WO-1', 'CART-A');
    expect(valid.ok).toBe(true);
  });

  test('cart capacity is derived from state, not the caller', () => {
    const state = stateWithOrders(['WO-1']);
    const result = assignGrainCart(state, 'WO-1', 'CART-A');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const cart = logisticsFor(result.state).carts[0];
    expect(cart?.cartCapacityBu).toBeGreaterThanOrEqual(1);
    expect(cart?.cartCapacityBu).toBeLessThan(900);
  });

  test('duplicate assignment and non-live orders are refused', () => {
    const state = stateWithOrders(['WO-1']);
    const first = assignGrainCart(state, 'WO-1', 'CART-A');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const duplicate = assignGrainCart(first.state, 'WO-1', 'CART-A');
    expect(duplicate.ok).toBe(false);
    if (duplicate.ok) return;
    expect(duplicate.code).toBe('DUPLICATE_RECORD');
    const completed = {
      ...first.state,
      workOrders: first.state.workOrders.map((order) => ({
        ...order,
        status: 'complete' as const,
      })),
    } as FarmState;
    const refused = assignGrainCart(completed, 'WO-1', 'CART-B');
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('PRECONDITION_FAILED');
  });
});

describe('harvest-logistics ids', () => {
  test('repeated cart and crew assignments get distinct ids', () => {
    const carts = stateWithOrders(['WO-1']);
    const firstCart = assignGrainCart(carts, 'WO-1', 'CART-A');
    expect(firstCart.ok).toBe(true);
    if (!firstCart.ok) return;
    const secondCart = assignGrainCart(firstCart.state, 'WO-1', 'CART-B');
    expect(secondCart.ok).toBe(true);
    if (!secondCart.ok) return;
    const cartIds = logisticsFor(secondCart.state).carts.map((cart) => cart.id);
    expect(new Set(cartIds).size).toBe(cartIds.length);

    const crews = buildStartingState(catalog);
    const firstCrew = bookCustomCrew(crews, 'CREW-X', 1, 1, crews.clock);
    expect(firstCrew.ok).toBe(true);
    if (!firstCrew.ok) return;
    const secondCrew = bookCustomCrew(
      firstCrew.state,
      'CREW-X',
      2,
      1,
      firstCrew.state.clock,
    );
    expect(secondCrew.ok).toBe(true);
    if (!secondCrew.ok) return;
    const crewIds = logisticsFor(secondCrew.state).crews.map((crew) => crew.id);
    expect(new Set(crewIds).size).toBe(crewIds.length);
    assertStateInvariants(secondCrew.state);
  });

  test('the uniqueness invariant rejects duplicate harvest ids', () => {
    const state = stateWithOrders(['WO-1']);
    const duplicate = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        harvestLogistics: {
          carts: [
            {
              id: 'CART-WO-1',
              orderId: 'WO-1',
              cartId: 'A',
              cartCapacityBu: 250,
              starvationRisk: 0,
            },
            {
              id: 'CART-WO-1',
              orderId: 'WO-1',
              cartId: 'B',
              cartCapacityBu: 250,
              starvationRisk: 0,
            },
          ],
          crews: [],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(duplicate)).toThrow();
  });
});
