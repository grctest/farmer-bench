/** Regressions for the contractor-only capacity-guard farmer audit (F-01..F-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  clockAtTick,
  PHASES,
  type Phase,
} from '../../../src/farmbench/engine/clock.ts';
import { CONTRACTOR_SERVICE_FOR_OPERATION } from '../../../src/farmbench/engine/contractor-capacity.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import { contractorHireCents } from '../../../src/farmbench/engine/equipment-acquisition.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { capacityResourcesForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { rollbackFailedBookingProposal } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-contractor-only-capacity]]
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const base = run.state;
const FIELD_ID = base.fields[0]?.id ?? 'F-001';

const seedLot = {
  id: 'L-SEED-CORN-CONTRACTOR-TEST',
  productId: 'seed-corn',
  quantity: 1_000_000,
  unit: 'seeds',
  valueCents: 1_000_000,
};

function clockOn(state: FarmState, day: number, phase: Phase = 'morning') {
  return clockAtTick(
    (state.clock.yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase),
  );
}

function zeroFleetState(day = 50): FarmState {
  return {
    ...base,
    clock: clockOn(base, day),
    machinery: { ...base.machinery, machines: [] },
    inventory: [...base.inventory, seedLot],
  };
}

function sessionWith(state: FarmState) {
  return createSession({ ...run, state });
}

function invoke(
  session: ReturnType<typeof sessionWith>,
  name: string,
  args: Record<string, unknown> = {},
) {
  return invokeTool(session, name, args);
}

describe('contractor-only capacity-guard farmer regressions', () => {
  test('F-01 zero owned machines can plant through a booked contractor window', async () => {
    const session = sessionWith(zeroFleetState(50));
    const book = await invoke(session, 'hire_contractor', {
      service: 'plant',
      fieldId: FIELD_ID,
      acres: 40,
      bookOnly: true,
      startDay: 52,
    });
    expect(book.code).toBe('OK');
    const bookingId = book.data['bookingId'] as string;

    session.run.state = {
      ...session.run.state,
      clock: clockOn(session.run.state, 52),
    };
    const plant = await invoke(session, 'plant_field', {
      fieldId: FIELD_ID,
      cropId: 'corn',
      seedUnits: 300_000,
      frostOverride: true,
      contractorBookingId: bookingId,
    });
    expect(plant.code).toBe('OK');
    expect(plant.data['workOrderStatus']).toBe('complete');
    const stand = session.run.state.fields[0]?.cropStand;
    expect(stand?.cropId).toBe('corn');
    expect(
      session.run.state.workOrders.some((order) => order.status === 'complete'),
    ).toBe(true);
    const seedAfter = session.run.state.inventory.find(
      (lot) => lot.id === seedLot.id,
    );
    expect(seedAfter?.quantity).toBe(700_000);

    const cashBefore = session.run.state.finance.cashCents;
    const settled = settleDueContractorBookings(
      session.run.state,
      { ...session.run.state.clock, phase: 'night' },
      '1',
      { crops: catalog.crops, grainHandling: catalog.grainHandling },
    );
    expect(settled.finance.cashCents).toBe(
      cashBefore - (book.data['lockedCostCents'] as number),
    );
    expect(settled.scheduled.some((item) => item.id === bookingId)).toBe(false);

    const retry = await invoke(session, 'plant_field', {
      fieldId: FIELD_ID,
      cropId: 'corn',
      seedUnits: 300_000,
      frostOverride: true,
      contractorBookingId: bookingId,
    });
    expect(retry.code).toBe('BOOKING_ALREADY_USED');
    expect(
      session.run.state.workOrders.filter(
        (order) =>
          (order.effectData as { readonly bookingId?: string } | undefined)
            ?.bookingId === bookingId,
      ),
    ).toHaveLength(1);
  });

  test('F-01 an expired contractor window refuses planting', async () => {
    const session = sessionWith(zeroFleetState(50));
    const book = await invoke(session, 'hire_contractor', {
      service: 'plant',
      fieldId: FIELD_ID,
      acres: 40,
      bookOnly: true,
      startDay: 52,
    });
    expect(book.code).toBe('OK');
    session.run.state = {
      ...session.run.state,
      clock: clockOn(session.run.state, 70),
    };
    const plant = await invoke(session, 'plant_field', {
      fieldId: FIELD_ID,
      cropId: 'corn',
      seedUnits: 300_000,
      frostOverride: true,
      contractorBookingId: book.data['bookingId'] as string,
    });
    expect(plant.code).toBe('BOOKING_WINDOW_CLOSED');
  });

  test('F-02 published quote equals the charged rate for every service', async () => {
    const session = sessionWith(zeroFleetState(1));
    const market = await invoke(session, 'get_contractor_market');
    expect(market.code).toBe('OK');
    const quotes = market.data['quotes'] as readonly {
      readonly service: string;
      readonly weeks: readonly { readonly quotedRateCents: number }[];
    }[];
    for (const service of ['till', 'baling', 'tiling'] as const) {
      const row = quotes.find((quote) => quote.service === service);
      const quoted = row?.weeks[0]?.quotedRateCents;
      const hire = await invoke(session, 'hire_contractor', {
        service,
        fieldId: FIELD_ID,
        acres: 40,
      });
      expect(hire.code).toBe('OK');
      expect(hire.data['ratePerAcre']).toBe(quoted);
    }
  });

  test('F-03 get_contractor_rate accepts its service and week arguments', async () => {
    const session = sessionWith(zeroFleetState(1));
    const camel = await invoke(session, 'get_contractor_rate', {
      service: 'combine_harvest',
      weekIndex: 0,
    });
    expect(camel.code).toBe('OK');
    expect(camel.data['quotedRatePerAcre']).toBeTypeOf('number');
    const snake = await invoke(session, 'get_contractor_rate', {
      operation: 'till',
      week_index: 5,
    });
    expect(snake.code).toBe('OK');
    expect(snake.data['weekIndex']).toBe(5);
  });

  test('F-04 a zero-machine fleet has zero machine slots', async () => {
    const state = zeroFleetState(1);
    expect(capacityResourcesForState(state).machines).toBe(0);
    const session = sessionWith(state);
    const capacity = await invoke(session, 'get_action_capacity');
    expect(capacity.code).toBe('OK');
    expect(capacity.data['machines']).toBe(0);
    expect(capacity.data['schedulableMachines']).toBe(0);
    expect(buildObservation(state).capacity.machineSlots).toBe(0);
  });

  test('F-05 get_action_capacity publishes contractor crew-days', async () => {
    const session = sessionWith(zeroFleetState(1));
    const capacity = await invoke(session, 'get_action_capacity');
    const contractor = capacity.data['contractor'] as {
      readonly availableCrewDays: number;
      readonly services: Record<
        string,
        {
          readonly availableCrewDays: number;
          readonly remainingCapacityPct: number;
        }
      >;
    };
    expect(contractor.availableCrewDays).toBeGreaterThan(0);
    for (const service of ['till', 'plant', 'combine_harvest']) {
      expect(contractor.services[service]).toBeDefined();
      expect(
        contractor.services[service]?.remainingCapacityPct,
      ).toBeGreaterThanOrEqual(0);
    }
    const booked = await invoke(session, 'hire_contractor', {
      service: 'plant',
      fieldId: FIELD_ID,
      acres: 40,
      bookOnly: true,
      startDay: 2,
    });
    expect(booked.code).toBe('OK');
    const after = await invoke(session, 'get_action_capacity');
    const afterContractor = after.data['contractor'] as {
      readonly services: Record<string, { readonly availableCrewDays: number }>;
    };
    expect(afterContractor.services['plant']?.availableCrewDays).toBeLessThan(
      contractor.services['plant']?.availableCrewDays ??
        Number.POSITIVE_INFINITY,
    );
  });

  test('F-06 hire_contractor written crop/seed terms reach the booking', async () => {
    const session = sessionWith(zeroFleetState(50));
    const book = await invoke(session, 'hire_contractor', {
      service: 'plant',
      fieldId: FIELD_ID,
      acres: 40,
      bookOnly: true,
      startDay: 52,
      cropId: 'corn',
      seedUnits: 300_000,
      seedUnit: 'seeds',
    });
    expect(book.code).toBe('OK');
    session.run.state = {
      ...session.run.state,
      clock: clockOn(session.run.state, 52),
    };
    const mismatch = await invoke(session, 'plant_field', {
      fieldId: FIELD_ID,
      cropId: 'soybean',
      seedUnits: 300_000,
      frostOverride: true,
      contractorBookingId: book.data['bookingId'] as string,
    });
    expect(mismatch.code).toBe('BOOKING_TERM_MISMATCH');
    expect(session.run.state.workOrders).toHaveLength(base.workOrders.length);
  });

  test('F-07 owned-equipment-only operations have no contractor service', () => {
    expect(CONTRACTOR_SERVICE_FOR_OPERATION['fertilize']).toBeUndefined();
    expect(CONTRACTOR_SERVICE_FOR_OPERATION['lime']).toBeUndefined();
    expect(CONTRACTOR_SERVICE_FOR_OPERATION['irrigate']).toBeUndefined();
    expect(CONTRACTOR_SERVICE_FOR_OPERATION['plant']).toBe('plant');
    expect(CONTRACTOR_SERVICE_FOR_OPERATION['harvest']).toBe('combine_harvest');
  });

  test('F-08 a failed booking bind leaves no stale proposed order', () => {
    const proposedOrder = {
      id: 'WO-STALE',
      operation: 'plant',
      fieldId: FIELD_ID,
      acres: 40,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: base.clock.ticks,
      dueDay: null,
      status: 'proposed',
      progressPct: 0,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: null,
      lastProgressTick: null,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        bookingId: 'CONTRACTOR-plant-0-F-001-52-1',
      },
    };
    const state: FarmState = {
      ...base,
      workOrders: [...base.workOrders, proposedOrder],
    };
    const rolledBack = rollbackFailedBookingProposal(
      {
        state,
        code: 'NO_CAPABLE_EQUIPMENT',
        data: { workOrderId: proposedOrder.id },
      } as never,
      proposedOrder.id,
    );
    expect(
      rolledBack.state.workOrders.some(
        (order) => order.id === proposedOrder.id,
      ),
    ).toBe(false);
  });

  test('F-09 plant_field schema accepts seedUnit and seed_unit', () => {
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('missing plant_field');
    for (const key of ['seedUnit', 'seed_unit']) {
      expect(
        validateToolArgs(tool, {
          fieldId: FIELD_ID,
          cropId: 'corn',
          seedUnits: 1000,
          [key]: 'seeds',
        }).ok,
      ).toBe(true);
    }
  });

  test('F-10 hire_contractor charges contractorHireCents once', async () => {
    const session = sessionWith(zeroFleetState(50));
    const book = await invoke(session, 'hire_contractor', {
      service: 'plant',
      fieldId: FIELD_ID,
      acres: 40,
      bookOnly: true,
      startDay: 52,
    });
    expect(book.code).toBe('OK');
    expect(book.data['lockedCostCents']).toBe(
      contractorHireCents(40, book.data['ratePerAcre'] as number),
    );
  });
});
