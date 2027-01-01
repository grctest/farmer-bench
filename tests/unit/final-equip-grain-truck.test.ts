/** Final equipment regressions: distinct grain receiving keys and capacities. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  canonicalDeliveryDest,
  receivingCapacityBu,
  receivingDestinationCapacities,
  remainingReceivingBu,
  scheduleHaulBooking,
} from '../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#final-equip-grain-truck]]
const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = { catalog };
const BUYERS = [
  'spot_elevator',
  'coop_contract',
  'processor',
  'feed_mill',
  'food_hub',
  'direct_csa',
];

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
  ctx?: ToolInvocationContext,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, ctx);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('each buyer owns a receiving key and capacity', () => {
  test('canonical destinations preserve distinct buyers', () => {
    const keys = BUYERS.map((buyer) => canonicalDeliveryDest(buyer));
    expect(new Set(keys).size).toBe(BUYERS.length);
    expect(canonicalDeliveryDest('processor')).toBe('processor');
    expect(canonicalDeliveryDest('spot_elevator')).toBe('spot_elevator');
  });

  test('processor and elevator capacities come from distinct receiving bands', () => {
    expect(receivingCapacityBu(catalog, 'spot_elevator')).toBe(5_000);
    expect(receivingCapacityBu(catalog, 'processor')).toBe(8_000);
    expect(receivingCapacityBu(catalog, 'direct_csa')).toBe(2_000);
  });
});

describe('a full elevator no longer blocks a different receiver', () => {
  test('a booked elevator day leaves processor capacity untouched and bookable', () => {
    const state = baseState();
    const elevator = invoke(
      'schedule_delivery',
      state,
      { dest: 'spot_elevator', bushels: 5_000 },
      context,
    );
    expect(elevator.code).toBe('OK');
    expect(remainingReceivingBu(elevator.state, 'spot_elevator', catalog)).toBe(
      0,
    );
    expect(remainingReceivingBu(elevator.state, 'coop_contract', catalog)).toBe(
      6_000,
    );

    const secondTruck = invoke(
      'schedule_delivery',
      elevator.state,
      { dest: 'coop_contract', bushels: 6_000 },
      context,
    );
    expect(secondTruck.code).toBe('OK');
    expect(remainingReceivingBu(secondTruck.state, 'coop_contract', catalog)).toBe(
      0,
    );

    const overElevator = invoke(
      'schedule_delivery',
      secondTruck.state,
      { dest: 'spot_elevator', bushels: 1 },
      context,
    );
    expect(overElevator.code).toBe('SLOT_FULL');
    expect(dataOf(overElevator)['capacityBu']).toBe(5_000);
  });

  test('a haul to a free receiver is booked while the elevator key is full', () => {
    const state = baseState();
    const elevator = invoke(
      'schedule_delivery',
      state,
      { dest: 'elevator', bushels: 5_000 },
      context,
    );
    expect(elevator.code).toBe('OK');
    const haul = scheduleHaulBooking(
      elevator.state,
      { deliveryDay: state.clock.day, fieldId: 'F-001' },
      'L-SECOND-TRUCK',
      1_000,
      'processor',
      context,
    );
    expect(haul.code).toBe('DELIVERY_SCHEDULED');
    expect(
      haul.state.scheduled.some(
        (item) => item.productId === 'processor' && item.quantity === 1_000,
      ),
    ).toBe(true);
  });

  test('every destination full returns a deferred-style refusal, not a new lot', () => {
    const state = baseState();
    const full = invoke(
      'schedule_delivery',
      state,
      { dest: 'coop_contract', bushels: 6_000 },
      context,
    );
    expect(full.code).toBe('OK');
    const over = invoke(
      'schedule_delivery',
      full.state,
      { dest: 'coop_contract', bushels: 1 },
      context,
    );
    expect(over.code).toBe('SLOT_FULL');
    expect(dataOf(over)['capacityBu']).toBe(6_000);
    expect(over.state.inventory).toBe(full.state.inventory);
  });
});

describe('the elevator matrix exposes per-destination remaining capacity', () => {
  test('each published receiver has its own capacity readout', () => {
    const state = baseState();
    const result = invoke(
      'get_elevator_matrix',
      state,
      { cropId: 'corn', bushels: 1_000 },
      context,
    );
    expect(result.code).toBe('OK');
    const rows = receivingDestinationCapacities(state, catalog);
    expect(rows).toHaveLength(BUYERS.length + 1);
    const byDest = new Map(rows.map((row) => [row.dest, row]));
    expect(byDest.get('spot_elevator')?.remainingBu).toBe(5_000);
    expect(byDest.get('processor')?.remainingBu).toBe(8_000);
    expect(dataOf(result)['receivingDestinations']).toEqual(
      rows as unknown as Record<string, unknown>[],
    );
  });
});
