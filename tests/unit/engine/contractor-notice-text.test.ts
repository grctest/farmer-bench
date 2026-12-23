/**
 * Contractor responses and notices name the service that actually ran:
 * recorded-only hires never claim a hauled lot, and refusal/forfeiture/
 * settlement text points at that service's own enabling tool.
 */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CONTRACTOR_SERVICE_IDS,
  contractorServiceEnablingTool,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  settleBookingForfeiture,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  InventoryLotState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#contractor-notice-text]]
const catalog = await loadCatalogBundle();
const SEED = 'contractor-notice-text';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function grainLot(id: string, quantity: number): InventoryLotState {
  return {
    id,
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: quantity * 100,
  };
}

function bookingFor(
  state: FarmState,
  service: string,
  amountCents = 1000,
): ScheduledItemState {
  return {
    id: `CONTRACTOR-${service}-1-1`,
    dueDay: state.clock.day,
    dueYearIndex: state.clock.yearIndex,
    kind: 'contractor_booking',
    amountCents,
    productId: service,
    quantity: 1,
    unit: 'crew-days',
    supplierId: state.fields[0]?.id ?? 'F-001',
    effectKind: 'recorded_only',
  };
}

describe('recorded-only hire responses', () => {
  for (const service of ['hauling', 'trucking']) {
    test(`${service} reports a recorded lot, never a hauled one`, () => {
      const base = starter();
      const lot = grainLot('L-RECORDED', 1000);
      const state: FarmState = {
        ...base,
        inventory: [...base.inventory, lot],
      };
      const result = invoke('hire_contractor', state, {
        service,
        fieldId: state.fields[0]?.id,
        lotId: lot.id,
        bushels: 400,
        acres: 2,
      });
      expect(result.code).toBe('OK');
      const data = dataOf(result);
      expect(data['recordedOnly']).toBe(true);
      expect(data['hauledLotId']).toBeUndefined();
      expect(data['hauledBushels']).toBeUndefined();
      expect(data['recordedLotId']).toBe(lot.id);
      expect(data['recordedBushels']).toBe(400);
      expect(
        result.state.inventory.find((candidate) => candidate.id === lot.id)
          ?.quantity,
      ).toBe(1000);
    });
  }

  test('baling points at manage_forage instead of a delivery tool', () => {
    const base = starter();
    const result = invoke('hire_contractor', base, {
      service: 'baling',
      fieldId: base.fields[0]?.id,
      acres: 2,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['nextEnablingTool']).toBe('manage_forage');
  });

  test('a booked baling window also points at manage_forage', () => {
    const base = starter();
    const result = invoke('hire_contractor', base, {
      service: 'baling',
      fieldId: base.fields[0]?.id,
      acres: 2,
      startDay: base.clock.day + 1,
      bookOnly: true,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['nextEnablingTool']).toBe('manage_forage');
  });
});

describe('contractor refusal notices', () => {
  test('a drill refusal names plant_field, not spray_field', () => {
    const base = starter();
    const result = invoke('hire_contractor', base, {
      service: 'drill',
      fieldId: base.fields[0]?.id,
      acres: 2,
    });
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    const notice = result.state.notices.find((candidate) =>
      candidate.id.startsWith('NOTICE-CONTRACTOR-REFUSAL'),
    );
    expect(notice?.enablingTool).toBe('plant_field');
    expect(noticeEnablingTool(notice!).enablingTool).toBe('plant_field');
  });
});

describe('contractor forfeiture notices', () => {
  const cases = [
    ['baling', 'manage_forage'],
    ['drill', 'plant_field'],
    ['spraying', 'spray_field'],
    ['hauling', 'haul_load'],
  ] as const;
  for (const [service, expected] of cases) {
    test(`a ${service} forfeiture names ${expected}`, () => {
      const base = starter();
      const item = bookingFor(base, service);
      const settled = settleBookingForfeiture(
        base,
        item,
        base.clock,
        `${service} window missed`,
      );
      const notice = settled.state.notices.find(
        (candidate) => candidate.code === 'CONTRACTOR_BOOKING_FORFEITED',
      );
      expect(notice?.enablingTool).toBe(expected);
      expect(noticeEnablingTool(notice!).enablingTool).toBe(expected);
      const observation = buildObservation(settled.state) as unknown as {
        notices?: readonly { code: string; enablingTool?: string }[];
      };
      expect(
        observation.notices?.find(
          (candidate) => candidate.code === 'CONTRACTOR_BOOKING_FORFEITED',
        )?.enablingTool,
      ).toBe(expected);
    });
  }
});

describe('contractor settlement text', () => {
  test('baling settlement points at manage_forage, not grain delivery', () => {
    const base = starter();
    const item = bookingFor(base, 'baling', 500);
    const state: FarmState = {
      ...base,
      scheduled: [...base.scheduled, item],
    };
    const settled = settleDueContractorBookings(state, state.clock, SEED);
    const notice = settled.notices.find(
      (candidate) =>
        candidate.code === 'CONTRACTOR_BOOKING_SETTLED' &&
        candidate.id.includes(item.id),
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('manage_forage');
    expect(notice?.message).not.toContain('haul_load');
  });

  test('hauling settlement still names the delivery path', () => {
    const base = starter();
    const item = bookingFor(base, 'hauling', 500);
    const state: FarmState = {
      ...base,
      scheduled: [...base.scheduled, item],
    };
    const settled = settleDueContractorBookings(state, state.clock, SEED);
    const notice = settled.notices.find(
      (candidate) =>
        candidate.code === 'CONTRACTOR_BOOKING_SETTLED' &&
        candidate.id.includes(item.id),
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('haul_load');
  });
});

describe('service enabling-tool table', () => {
  test('every contractor service resolves a next tool', () => {
    for (const service of CONTRACTOR_SERVICE_IDS) {
      expect(contractorServiceEnablingTool(service)).toBeDefined();
    }
  });
});

describe('real haul_load regression', () => {
  test('a delivered haul still reports the moved lot on its work order', () => {
    const base = starter();
    const lot = grainLot('L-REAL-HAUL', 500);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'morning' },
      competitors: { ...base.competitors, elevatorSlots: [] },
      inventory: [...base.inventory, lot],
    };
    const matrix = dataOf(
      invoke('get_elevator_matrix', state, { lotId: lot.id }),
    );
    const top = matrix['rankedBuyerId'];
    const capacity = matrix['remainingCapacityBu'];
    if (typeof top !== 'string' || typeof capacity !== 'number') {
      throw new Error('elevator matrix must rank a buyer with capacity');
    }
    const booked = invoke('schedule_delivery', state, {
      dest: top,
      bushels: Math.max(500, capacity - 400),
      deliveryDay: state.clock.day,
    });
    expect(booked.code).toBe('OK');
    const truck = booked.state.machinery.machines.find((machine) =>
      machine.equipmentId?.startsWith('grain_truck'),
    );
    const hauled = invoke('haul_load', booked.state, {
      fieldId: booked.state.fields[0]?.id,
      lotId: lot.id,
      bushels: 500,
      ...(truck === undefined ? {} : { machine_id: truck.machineId }),
    });
    expect(hauled.code).toBe('OK');
    const order = hauled.state.workOrders.at(-1);
    expect(order?.effectData).toMatchObject({
      kind: 'haul_grain',
      lotId: lot.id,
      bushels: 500,
    });
  });
});
