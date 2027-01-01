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
import { handHarvestCrewCovers } from '../../../src/farmbench/tools/harvest-gates.ts';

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
    const withOrder = {
      ...state,
      workOrders: [
        { id: 'WO-HARVEST-1', operation: 'harvest', status: 'active' },
      ],
    } as unknown as FarmState;
    const assigned = assignGrainCart(withOrder, 'WO-HARVEST-1', 'CART-1');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) throw new TypeError('assign failed');
    const cart = logisticsFor(assigned.state).carts[0];
    expect(cart?.starvationRisk).toBeGreaterThan(0.5);
    const alerts = harvestLogisticsAlerts(assigned.state);
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts[0]?.enablingTool).toBe('manage_harvest');
  });

  test('overlapping crew windows raise an enabling alert', async () => {
    const state = await base();
    const seeded = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        harvestLogistics: {
          carts: [],
          crews: [
            {
              id: 'CREW-A',
              crewId: 'A',
              startDay: 10,
              days: 3,
              costCents: 100,
            },
            {
              id: 'CREW-B',
              crewId: 'B',
              startDay: 11,
              days: 3,
              costCents: 100,
            },
          ],
        },
      },
    } as FarmState;
    const alerts = harvestLogisticsAlerts(seeded);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.id).toBe('harvestlog:crew-overlap:CREW-A:CREW-B');
    expect(alerts[0]?.enablingTool).toBe('manage_harvest');
  });

  test('overlap alert ids order crew ids by code unit, not locale', async () => {
    const state = await base();
    const seeded = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        harvestLogistics: {
          carts: [],
          crews: [
            { id: 'a', crewId: 'a', startDay: 10, days: 3, costCents: 100 },
            { id: 'B', crewId: 'B', startDay: 11, days: 3, costCents: 100 },
          ],
        },
      },
    } as FarmState;
    const alerts = harvestLogisticsAlerts(seeded);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.id).toBe('harvestlog:crew-overlap:B:a');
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

  test('crew coverage requires the booked acres, not just the crew size', async () => {
    const state = await base();
    const requirement = {
      cropId: 'pumpkin',
      crewSize: 4,
      hoursPerAcre: 8,
      costCentsPerAcre: 12_000,
      basis: 'hand harvest',
    };
    const small = bookCustomCrew(
      state,
      'CREW-1',
      state.clock.day,
      1,
      state.clock,
      requirement,
      1,
    );
    expect(small.ok).toBe(true);
    if (!small.ok) throw new TypeError('booking failed');
    // A one-acre booking must not gate a whole-field hand harvest.
    expect(
      handHarvestCrewCovers(small.state, 'pumpkin', state.clock.day, 4, 40),
    ).toBe(false);
    expect(
      handHarvestCrewCovers(small.state, 'pumpkin', state.clock.day, 4, 1),
    ).toBe(true);
    // A crew booked for a different crop never covers.
    expect(
      handHarvestCrewCovers(small.state, 'flowers', state.clock.day, 4, 1),
    ).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assignGrainCart).not.toBeAny();
expectTypeOf(bookCustomCrew).not.toBeAny();
