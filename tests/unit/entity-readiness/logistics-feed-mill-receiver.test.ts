/**
 * Feed-mill receiving destination regressions (FM-01..FM-06).
 *
 * The feed mill is a distinct receiving key with its own 6,000 bu/day band. It
 * must be a ranked market channel, its day band must stay charged after a haul
 * completes, its queue must read only its own booking, and its slots,
 * provenance and arena handling must be the destination's own rather than
 * spot_elevator's.
 */
import { describe, expect, test } from 'bun:test';
import { parseReceivingCatalog } from '../../../src/farmbench/catalog/grain-handling.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createCompetitorArenaState } from '../../../src/farmbench/engine/competitor-arena.ts';
import { applyHaulWorkOrder } from '../../../src/farmbench/engine/crop-haul.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  deliverySlotsForDest,
  receivedReceivingBu,
  remainingReceivingBu,
  scheduleHaulBooking,
} from '../../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#logistics feed mill receiver]]
const catalog = await loadCatalogBundle();
const SEED = 'logistics-feed-mill-receiver';
const context = { catalog, seed: SEED };

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, context as never);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function stateWithCornLot(
  quantity = 6_000,
  overrides: Partial<FarmState> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    ...overrides,
    inventory: [
      ...base.inventory,
      {
        id: 'L-FEED-MILL',
        productId: 'corn',
        quantity,
        unit: 'bu',
        valueCents: quantity * 460,
        grade: 'US No. 1',
        moisturePct: 14,
      },
    ],
  };
}

describe('FM-01 feed mill is a ranked market channel', () => {
  test('get_elevator_matrix ranks and quotes the feed mill by name', () => {
    const state = stateWithCornLot(6_000);
    const matrix = invoke('get_elevator_matrix', state, {
      cropId: 'corn',
      bushels: 1_000,
      dest: 'feed_mill',
    });
    expect(matrix.code).toBe('OK');
    expect(dataOf(matrix)['dest']).toBe('feed_mill');
    expect(dataOf(matrix)['buyerId']).toBe('feed_mill');
    const destinations = dataOf(matrix)['destinations'] as {
      buyerId: string;
    }[];
    expect(destinations.map((entry) => entry.buyerId)).toContain('feed_mill');
    const definition = findTool('get_elevator_matrix');
    if (definition === undefined) throw new Error('matrix tool missing');
    expect(
      validateToolArgs(definition, {
        cropId: 'corn',
        bushels: 1_000,
        dest: 'feed_mill',
      }).ok,
    ).toBe(true);
  });

  test('schedule_delivery accepts the feed mill destination', () => {
    const state = stateWithCornLot(6_000);
    const booked = invoke('schedule_delivery', state, {
      dest: 'feed_mill',
      bushels: 1_000,
    });
    expect(booked.code).toBe('OK');
  });

  test('an unknown destination is still refused', () => {
    const state = stateWithCornLot(6_000);
    const matrix = invoke('get_elevator_matrix', state, {
      cropId: 'corn',
      bushels: 1_000,
      dest: 'not_a_buyer',
    });
    expect(matrix.code).toBe('VALIDATION_ERROR');
  });
});

describe('FM-02 the delivered day band stays charged', () => {
  test('a completed feed-mill haul fills the day and blocks a second booking', () => {
    const state = stateWithCornLot(6_000, {
      clock: { ...buildStartingState(catalog).clock, day: 180 },
    });
    const scheduled = invoke('schedule_delivery', state, {
      dest: 'feed_mill',
      bushels: 6_000,
    });
    expect(scheduled.code).toBe('OK');
    const hauled = invoke('haul_load', scheduled.state, {
      fieldId: state.fields[0]?.id,
      lotId: 'L-FEED-MILL',
      bushels: 6_000,
      dest: 'feed_mill',
    });
    expect(hauled.code).toBe('OK');
    const order = [...hauled.state.workOrders]
      .reverse()
      .find((candidate) => candidate.operation === 'haul');
    if (order === undefined) throw new Error('haul work order missing');
    const after = applyHaulWorkOrder(
      hauled.state,
      order,
      {
        kind: 'haul_grain',
        lotId: 'L-FEED-MILL',
        bushels: 6_000,
        dest: 'feed_mill',
      },
      { ...hauled.state.clock },
    );
    expect(
      receivedReceivingBu(
        after,
        'feed_mill',
        after.clock.day,
        after.clock.yearIndex,
      ),
    ).toBe(6_000);
    expect(remainingReceivingBu(after, 'feed_mill', catalog)).toBe(0);
    // The other receiver's band is untouched by the feed-mill delivery.
    expect(remainingReceivingBu(after, 'spot_elevator', catalog)).toBe(5_000);
    const second = invoke('schedule_delivery', after, {
      dest: 'feed_mill',
      bushels: 1,
    });
    expect(second.code).toBe('SLOT_FULL');
    expect(dataOf(second)['booked']).toBe(6_000);
    expect(dataOf(second)['deliveredBu']).toBe(6_000);
  });

  test('the band resets on the next day', () => {
    const state = stateWithCornLot(6_000);
    const after: FarmState = {
      ...state,
      elevator: {
        tickets: 0,
        receivingDeliveries: [
          {
            dest: 'feed_mill',
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            bushels: 6_000,
            workOrderId: 'WO-FEED-DAY',
          },
        ],
      },
    };
    expect(remainingReceivingBu(after, 'feed_mill', catalog)).toBe(0);
    const nextDay: FarmState = {
      ...after,
      clock: { ...after.clock, day: after.clock.day + 1 },
    };
    expect(remainingReceivingBu(nextDay, 'feed_mill', catalog)).toBe(6_000);
  });
});

describe('FM-03 queue readout uses the feed mill own band', () => {
  test('the feed mill sees no shared-elevator NPC backlog but keeps its own bookings', () => {
    const state = stateWithCornLot(1_000, {
      competitors: createCompetitorArenaState(catalog.competitors!, SEED),
    });
    const feedMill = invoke('get_elevator_matrix', state, {
      cropId: 'corn',
      bushels: 500,
      dest: 'feed_mill',
    });
    expect(feedMill.code).toBe('OK');
    expect(dataOf(feedMill)['npcBookedBu']).toBe(0);
    const spot = invoke('get_elevator_matrix', state, {
      cropId: 'corn',
      bushels: 500,
      dest: 'spot_elevator',
    });
    expect(spot.code).toBe('OK');
    expect((dataOf(spot)['npcBookedBu'] as number) ?? 0).toBeGreaterThan(0);
    const booked = invoke('schedule_delivery', state, {
      dest: 'feed_mill',
      bushels: 1_000,
    });
    expect(booked.code).toBe('OK');
    const queued = invoke('get_elevator_matrix', booked.state, {
      cropId: 'corn',
      bushels: 500,
      dest: 'feed_mill',
    });
    expect(dataOf(queued)['farmBookedBu']).toBe(1_000);
  });
});

describe('FM-04 feed mill publishes its own delivery slots', () => {
  test('deliverySlotsForDest reads the feed-mill channel and refuses the evening', () => {
    expect(deliverySlotsForDest(catalog, 'feed_mill')).toEqual([
      'morning',
      'afternoon',
    ]);
    const state = stateWithCornLot(1_000, {
      clock: { ...buildStartingState(catalog).clock, phase: 'evening' },
    });
    const out = invoke('schedule_delivery', state, {
      dest: 'feed_mill',
      bushels: 100,
    });
    expect(out.code).toBe('OUT_OF_HOURS');
  });
});

describe('FM-05 receiving bands load through the validated catalog', () => {
  test('the catalog carries the receiving table with its provenance', () => {
    const receiving = catalog.grainHandling.receiving;
    expect(
      receiving?.receiving.some((band) => band.receiving_key === 'feed_mill'),
    ).toBe(true);
    expect(receiving?.provenance.length ?? 0).toBeGreaterThan(0);
    const matrix = invoke('get_elevator_matrix', stateWithCornLot(1_000), {
      cropId: 'corn',
      bushels: 500,
    });
    const rows = dataOf(matrix)['receivingDestinations'] as {
      dest: string;
      provenance?: string;
    }[];
    expect(rows.find((row) => row.dest === 'feed_mill')?.provenance).toBe(
      receiving?.provenance,
    );
  });

  test('a malformed receiving table is rejected at load', () => {
    expect(() =>
      parseReceivingCatalog({
        schema_version: 1,
        provenance: 'test',
        receiving: [
          {
            buyer_id: 'feed_mill',
            receiving_key: 'feed_mill',
            capacity_bu_per_day: 6_000,
          },
          {
            buyer_id: 'feed_mill',
            receiving_key: 'feed_mill',
            capacity_bu_per_day: 6_000,
          },
        ],
      }),
    ).toThrow(/Duplicate receiving key/);
    expect(() =>
      parseReceivingCatalog({
        schema_version: 1,
        provenance: 'test',
        receiving: [
          {
            buyer_id: 'feed_mill',
            receiving_key: 'feed_mill',
            capacity_bu_per_day: -1,
          },
        ],
      }),
    ).toThrow();
  });
});

describe('FM-06 a feed-mill booking does not stamp the shared arena', () => {
  test('the shared elevator slot only records shared-elevator bookings', () => {
    const arena = createCompetitorArenaState(catalog.competitors!, SEED);
    const state = stateWithCornLot(1_000, { competitors: arena });
    const slot = arena.elevatorSlots?.find(
      (row) => row.day === state.clock.day,
    );
    const before = slot?.farmBookedUnits ?? 0;
    const feedMill = scheduleHaulBooking(
      state,
      { deliveryDay: state.clock.day, fieldId: state.fields[0]?.id },
      'L-FEED-MILL',
      100,
      'feed_mill',
      context,
    );
    expect(feedMill.code).toBe('DELIVERY_SCHEDULED');
    const feedSlot = feedMill.state.competitors?.elevatorSlots?.find(
      (row) => row.day === state.clock.day,
    );
    expect(feedSlot?.farmBookedUnits ?? 0).toBe(before);
    const elevator = scheduleHaulBooking(
      feedMill.state,
      { deliveryDay: state.clock.day, fieldId: state.fields[0]?.id },
      'L-FEED-MILL',
      100,
      'spot_elevator',
      context,
    );
    expect(elevator.code).toBe('DELIVERY_SCHEDULED');
    const elevatorSlot = elevator.state.competitors?.elevatorSlots?.find(
      (row) => row.day === state.clock.day,
    );
    expect(elevatorSlot?.farmBookedUnits ?? 0).toBeGreaterThan(before);
  });
});
