/**
 * Regression coverage for the haul-booking-queue sales-readiness lens:
 * trafficability refusal registration, multi-load 5,000 bu hauls, day-varying
 * NPC elevator occupancy, destination-scoped receiving queues, dry-grain matrix
 * defaults, elevator standing alias resolution, destination validation, partial
 * lot quantity ranking and delivery-miss notice wiring.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { recordBuyerSale } from '../../src/farmbench/engine/buyer-standing.ts';
import { createCompetitorArenaState } from '../../src/farmbench/engine/competitor-arena.ts';
import { applyDeliveryWindowMisses } from '../../src/farmbench/engine/market-system.ts';
import { scheduledDeadline } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { deriveBuyerTerms } from '../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { toolStatusForCode } from '../../src/farmbench/tools/registry-types.ts';
import {
  CANONICAL_TOOL_ERROR_CODES,
  TOOL_RESULT_CODES,
} from '../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();
const SEED = 'haul-booking-queue-readiness';
const context = { catalog, seed: SEED };

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context) as {
    state: FarmState;
    code: string;
    data: Record<string, unknown>;
  };
}

function withCornLot(state: FarmState, quantity = 5_000): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day: 200 },
    inventory: [
      ...state.inventory,
      {
        id: 'L-QUEUE-PROBE',
        productId: 'corn',
        quantity,
        unit: 'bu',
        valueCents: 2_500_000,
        grade: 'US No. 1',
        moisturePct: 15,
        storageStructureId: 'grain_bin_hopper',
      } as FarmState['inventory'][number],
    ],
    structures: state.structures.map((structure) =>
      structure.id === 'grain_bin_hopper'
        ? { ...structure, capacity: 20_000 }
        : structure,
    ),
  };
}

function withArena(state: FarmState): FarmState {
  const competitors = catalog.competitors;
  if (competitors === undefined) throw new Error('missing competitors');
  return {
    ...state,
    competitors:
      state.competitors ?? createCompetitorArenaState(competitors, SEED),
  };
}

describe('haul queue readiness regressions', () => {
  test('TRAFFICABILITY is a registered result code and haul refuses a wet field', () => {
    expect(TOOL_RESULT_CODES).toContain('TRAFFICABILITY');
    const base = withArena(withCornLot(buildStartingState(catalog)));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const booked = invoke('schedule_delivery', base, {
      dest: 'coop_contract',
      deliveryDay: base.clock.day,
      bushels: 500,
    });
    expect(booked.code).toBe('OK');
    const saturated: FarmState = {
      ...booked.state,
      fields: booked.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              trafficable: true,
              soil: { ...candidate.soil, temperatureC: 15, waterMm: 1_000 },
            }
          : candidate,
      ),
    };
    const haul = invoke('haul_load', saturated, {
      fieldId: field.id,
      lotId: 'L-QUEUE-PROBE',
      bushels: 500,
      dest: 'coop_contract',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(haul.code).toBe('PRECONDITION_FAILED');
    expect(haul.data['reason']).toBe('TRAFFICABILITY');
    expect(CANONICAL_TOOL_ERROR_CODES).toContain(haul.code);
    expect(TOOL_RESULT_CODES).toContain('TRAFFICABILITY');
  });

  test('a 5,000 bu booking can be hauled in one multi-load call', () => {
    const state = withArena(withCornLot(buildStartingState(catalog)));
    const booked = invoke('schedule_delivery', state, {
      dest: 'coop_contract',
      deliveryDay: state.clock.day,
      bushels: 5_000,
    });
    expect(booked.code).toBe('OK');
    const cashBefore = booked.state.finance.cashCents;
    const haul = invoke('haul_load', booked.state, {
      fieldId: 'F-001',
      lotId: 'L-QUEUE-PROBE',
      bushels: 5_000,
      dest: 'coop_contract',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(haul.code).toBe('OK');
    expect(haul.data['truckLoads']).toBe(6);
    expect(haul.data['truckCapacityBu']).toBe(893);
    expect(haul.data['deferredBu']).toBe(0);
    expect(haul.state.finance.cashCents).toBeLessThan(cashBefore);
    const order = haul.state.workOrders.find(
      (candidate) => candidate.operation === 'haul',
    );
    expect(
      order?.effectData?.kind === 'haul_grain'
        ? order.effectData.truckLoads
        : undefined,
    ).toBe(6);
  });

  test('NPC elevator occupancy varies by day and exposes a quiet booking day', () => {
    const state = withArena(buildStartingState(catalog));
    const busy = invoke('schedule_delivery', state, {
      dest: 'elevator',
      deliveryDay: 1,
      bushels: 5_000,
    });
    expect(busy.code).toBe('SLOT_FULL');
    const nextDay = busy.data['nextAvailableDay'];
    expect(typeof nextDay).toBe('number');
    const quietDay = nextDay as number;
    expect(
      invoke('schedule_delivery', state, {
        dest: 'elevator',
        deliveryDay: quietDay,
        bushels: 5_000,
      }).code,
    ).toBe('OK');
  });

  test('the shared-elevator NPC queue is not charged to coop destinations', () => {
    const state = withArena(withCornLot(buildStartingState(catalog)));
    const booked = invoke('schedule_delivery', state, {
      dest: 'coop_contract',
      deliveryDay: state.clock.day,
      bushels: 5_000,
    });
    expect(booked.code).toBe('OK');
    const haul = invoke('haul_load', booked.state, {
      fieldId: 'F-001',
      lotId: 'L-QUEUE-PROBE',
      bushels: 5_000,
      dest: 'coop_contract',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(haul.code).toBe('OK');
    expect(haul.data['acceptedBu']).toBe(5_000);
    expect(haul.data['queuedBu']).toBe(0);
  });

  test('the crop-only matrix defaults to dry grain and accepts moisturePct', () => {
    const state = withArena(buildStartingState(catalog));
    const matrix = invoke('get_elevator_matrix', state, {
      crop: 'corn',
      bushels: 5_000,
    });
    expect(matrix.code).toBe('OK');
    expect(matrix.data['moisturePct']).toBe(15);
    const destinations = matrix.data['destinations'] as {
      buyerId: string;
      disposition: string;
    }[];
    expect(destinations.length).toBeGreaterThan(0);
    expect(destinations.every((row) => row.disposition !== 'reject')).toBe(
      true,
    );
    expect(
      invoke('get_elevator_matrix', state, {
        crop: 'corn',
        bushels: 5_000,
        moisturePct: 15,
      }).code,
    ).toBe('OK');
    const schema = findTool('get_elevator_matrix')?.inputSchema;
    expect(
      (schema?.['properties'] as Record<string, unknown> | undefined)?.[
        'moisturePct'
      ],
    ).toBeDefined();
  });

  test('lot-form matrix ranks the caller bushels, not the whole lot', () => {
    const state = withArena(withCornLot(buildStartingState(catalog), 500));
    const matrix = invoke('get_elevator_matrix', state, {
      lotId: 'L-QUEUE-PROBE',
      bushels: 100,
    });
    expect(matrix.code).toBe('OK');
    expect(matrix.data['quantityBu']).toBe(100);
  });

  test('the elevator matrix excludes direct channels', () => {
    const state = withArena(buildStartingState(catalog));
    const matrix = invoke('get_elevator_matrix', state, {
      crop: 'corn',
      bushels: 5_000,
    });
    const rows = matrix.data['destinations'] as { buyerId: string }[];
    expect(rows.map((row) => row.buyerId)).not.toContain('direct_csa');
  });

  test('delivery standing under elevator lowers spot_elevator basis', () => {
    const base = withArena(buildStartingState(catalog));
    const missed: FarmState = {
      ...base,
      clock: { ...base.clock, day: 3, phase: 'night' },
      scheduled: [
        {
          id: 'DELIVERY-MISS-REG',
          dueDay: 1,
          dueYearIndex: 0,
          kind: 'delivery',
          amountCents: null,
          productId: 'elevator',
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const after = applyDeliveryWindowMisses(missed, missed.clock);
    const terms = deriveBuyerTerms(after, context as never, 500);
    expect(terms['spot_elevator']?.basisCentsPerBu ?? 0).toBeLessThan(0);
    const notice = after.notices.find(
      (candidate) => candidate.code === 'DELIVERY_WINDOW_MISSED',
    );
    expect(notice?.enablingTool).toBe('schedule_delivery');
  });

  test('schedule_delivery rejects destinations with no delivery channel', () => {
    const state = buildStartingState(catalog);
    const refused = invoke('schedule_delivery', state, {
      dest: 'processor',
      bushels: 500,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.data['field']).toBe('dest');
    expect(refused.state).toBe(state);
  });

  test('haul_load refuses a queue that cannot accept the offered load', () => {
    const state = withArena(withCornLot(buildStartingState(catalog)));
    const overloaded: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'DELIVERY-OVERFLOW',
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          kind: 'delivery',
          amountCents: null,
          productId: 'elevator',
          quantity: 5_000,
          unit: 'bu',
        },
      ],
    };
    const haul = invoke('haul_load', overloaded, {
      fieldId: 'F-001',
      lotId: 'L-QUEUE-PROBE',
      bushels: 5_000,
      dest: 'elevator',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(haul.code).toBe('DELIVERY_DEFERRED');
    expect(haul.data['deferredBu']).toBeGreaterThan(0);
  });

  test('get_elevator_slots accepts day and dayIndex through its schema', () => {
    const tool = findTool('get_elevator_slots');
    const properties = tool?.inputSchema?.['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['day']).toBeDefined();
    expect(properties?.['dayIndex']).toBeDefined();
    const state = withArena(buildStartingState(catalog));
    expect(invoke('get_elevator_slots', state, { day: 200 }).code).toBe('OK');
  });

  test('DELIVERY_SCHEDULED is classified as an accepted tool status', () => {
    expect(toolStatusForCode('DELIVERY_SCHEDULED')).toBe('ok');
  });

  test('a 6,000 bu coop load books and hauls in one pass', () => {
    const state = withArena(withCornLot(buildStartingState(catalog), 6_000));
    const booked = invoke('schedule_delivery', state, {
      dest: 'coop_contract',
      deliveryDay: state.clock.day,
      bushels: 6_000,
    });
    expect(booked.code).toBe('OK');
    const haul = invoke('haul_load', booked.state, {
      fieldId: 'F-001',
      lotId: 'L-QUEUE-PROBE',
      bushels: 6_000,
      dest: 'coop_contract',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(haul.code).toBe('OK');
    expect(haul.data['deferredBu']).toBe(0);
  });

  test('sell_spot scheduleHaul books the next receiving day and names activation', () => {
    const state = withCornLot(buildStartingState(catalog), 500);
    const evening: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'evening' },
    };
    const result = invoke('sell_spot', evening, {
      lotId: 'L-QUEUE-PROBE',
      crop: 'corn',
      quantity: 500,
      scheduleHaul: true,
    });
    expect(result.code).toBe('DELIVERY_SCHEDULED');
    expect(result.data['enablingTool']).toBe('activate_work_order');
    expect(result.data['workOrderStatus']).toBe('proposed');
    expect(result.data['deliveryDay']).toBe(201);
    const activationArgs = result.data['activationArgs'] as {
      id?: unknown;
      operatorId?: unknown;
    };
    expect(typeof activationArgs.id).toBe('string');
    expect(typeof activationArgs.operatorId).toBe('string');
  });

  test('a delivery booking deadline names haul_load as its enabling tool', () => {
    const state = withCornLot(buildStartingState(catalog), 500);
    const deadline = scheduledDeadline(
      {
        id: 'DELIVERY-EM10',
        dueDay: state.clock.day,
        dueYearIndex: state.clock.yearIndex,
        kind: 'delivery',
        amountCents: null,
        productId: 'elevator',
        quantity: 500,
        unit: 'bu',
      },
      state.clock.yearIndex,
      state.clock.day,
    );
    expect(deadline.enablingTool).toBe('haul_load');
  });

  test('get_market_standing publishes one effective standing row per buyer', () => {
    const base = withCornLot(buildStartingState(catalog), 500);
    const state = recordBuyerSale(base, 'spot_elevator', 100_000);
    const result = invoke('get_market_standing', state, {});
    expect(result.code).toBe('OK');
    const buyers = result.data['buyers'] as Record<
      string,
      { score: number; band: string; priceMultiplier: number }
    >;
    const row = buyers['spot_elevator'] ?? buyers['elevator'];
    expect(row).toBeDefined();
    expect(typeof row?.score).toBe('number');
    expect(typeof row?.priceMultiplier).toBe('number');
    expect(typeof row?.band).toBe('string');
  });
});
