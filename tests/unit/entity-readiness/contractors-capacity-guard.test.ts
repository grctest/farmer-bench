/** Contractor-only capacity-guard regressions (zero owned machines). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  clockAtTick,
  PHASES,
  type Phase,
} from '../../../src/farmbench/engine/clock.ts';
import { contractorWeekQuote } from '../../../src/farmbench/engine/contractor-capacity.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-planting]]
const catalog = await loadCatalogBundle();
const SEED = 'contractor-capacity-guard';

function zeroFleet(state: FarmState): FarmState {
  return { ...state, machinery: { ...state.machinery, machines: [] } };
}

function hireableFieldId(state: FarmState): string {
  const field = state.fields.find(
    (candidate) =>
      candidate.energyUse === undefined &&
      candidate.enterpriseUse === undefined,
  );
  if (field === undefined) throw new Error('no hireable field');
  return field.id;
}

function clockOnDay(state: FarmState, day: number, phase: Phase = 'morning') {
  return clockAtTick(
    (state.clock.yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase),
  );
}

function withSeed(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-CAPACITY-GUARD-SEED',
        productId: 'seed-corn',
        quantity: 4_000_000,
        unit: 'seeds',
        valueCents: 1_000_000,
      },
    ],
  };
}

async function zeroMachineSession(seed = SEED) {
  const session = createSession(await createRun({ seed }));
  session.run = {
    ...session.run,
    state: zeroFleet(session.run.state),
  };
  return session;
}

function envelopeData(envelope: { data?: unknown }): Record<string, unknown> {
  return (envelope.data ?? {}) as Record<string, unknown>;
}

describe('contractor-only capacity guard: capacity readout', () => {
  test('a zero-machine farm reports zero machine slots and publishes contractor capacity', async () => {
    const session = await zeroMachineSession();
    const capacity = await invokeTool(session, 'get_action_capacity', {});
    expect(capacity.code).toBe('OK');
    const data = envelopeData(capacity);
    expect(data['machines']).toBe(0);
    expect(data['schedulableMachines']).toBe(0);
    expect(data['trucks']).toBe(0);
    const contractor = data['contractor'] as {
      weekIndex: number;
      availableCrewDays: number;
      services: Record<
        string,
        {
          availableCrewDays: number;
          remainingCapacityPct: number;
          quotedRateCentsPerAcre: number;
        }
      >;
    };
    expect(contractor.weekIndex).toBe(0);
    expect(contractor.availableCrewDays).toBeGreaterThan(0);
    for (const service of [
      'combine_harvest',
      'spraying',
      'plant',
      'drill',
      'till',
    ]) {
      const row = contractor.services[service];
      expect(row).toBeDefined();
      expect(row?.availableCrewDays).toBeGreaterThanOrEqual(0);
      expect(row?.remainingCapacityPct).toBeGreaterThanOrEqual(0);
    }
  });

  test('contractor availability matches the state-derived week quote', () => {
    const state = zeroFleet(buildStartingState(catalog));
    const capacity = findTool('get_action_capacity');
    if (capacity === undefined) throw new Error('missing get_action_capacity');
    const result = capacity.invoke(
      state,
      {},
      { catalog, seed: SEED },
    ) as ToolInvocationResult;
    const data = result.data as Record<string, unknown>;
    const contractor = data['contractor'] as {
      services: Record<
        string,
        { availableCrewDays: number; remainingCapacityPct: number }
      >;
    };
    const quote = contractorWeekQuote(SEED, 'combine_harvest', 0);
    expect(contractor.services['combine_harvest']?.availableCrewDays).toBe(
      Math.min(
        Math.floor((quote.remainingCapacityPct / 100) * quote.poolCrewDays),
        Math.floor((quote.remainingCapacityPct / 100) * quote.poolCrewDays),
      ),
    );
  });
});

describe('contractor-only capacity guard: quote equals charge', () => {
  test('published market quote equals the charged hire rate for till', async () => {
    const session = await zeroMachineSession();
    const fieldId = hireableFieldId(session.run.state);
    const market = await invokeTool(session, 'get_contractor_market', {});
    const rows = (market.data?.['quotes'] ?? []) as {
      service: string;
      weeks: { quotedRateCentsPerAcre?: number }[];
    }[];
    const quoted = rows.find((row) => row.service === 'till')?.weeks[0]
      ?.quotedRateCentsPerAcre;
    const hired = await invokeTool(session, 'hire_contractor', {
      service: 'till',
      fieldId,
    });
    expect(hired.code).toBe('OK');
    expect(envelopeData(hired)['ratePerAcre']).toBe(quoted);
  });

  test('get_contractor_rate accepts service and weekIndex through the dispatcher', async () => {
    const session = await zeroMachineSession();
    const result = await invokeTool(session, 'get_contractor_rate', {
      service: 'combine_harvest',
      weekIndex: 0,
    });
    expect(result.code).toBe('OK');
    const data = envelopeData(result);
    expect(data['quotedRatePerAcre']).toBe(data['rateCents']);
    expect(data['quotedRatePerAcre']).toBeGreaterThan(0);
  });
});

describe('contractor-only capacity guard: zero-machine planting', () => {
  test('a booked plant window completes planting with no owned machinery', async () => {
    const session = await zeroMachineSession();
    const fieldId = hireableFieldId(session.run.state);
    const seedUnits = 33_500 * 40;
    const booking = await invokeTool(session, 'hire_contractor', {
      service: 'plant',
      fieldId,
      startDay: 50,
      endDay: 57,
      bookOnly: true,
      cropId: 'corn',
      seedUnits,
      seedUnit: 'seeds',
    });
    expect(booking.code).toBe('OK');
    const bookingId = envelopeData(booking)['bookingId'] as string;
    const lockedCostCents = envelopeData(booking)['lockedCostCents'] as number;
    expect(typeof bookingId).toBe('string');
    expect(lockedCostCents).toBeGreaterThan(0);

    const ready = withSeed(session.run.state);
    session.run = {
      ...session.run,
      state: { ...ready, clock: clockOnDay(ready, 50) },
    };
    const plant = await invokeTool(session, 'plant_field', {
      fieldId,
      cropId: 'corn',
      seedUnits,
      contractorBookingId: bookingId,
      frostOverride: true,
    });
    expect(plant.code).toBe('OK');
    const planted = session.run.state;
    expect(planted.machinery.machines).toHaveLength(0);
    expect(
      planted.fields.find((field) => field.id === fieldId)?.cropStand,
    ).toBeDefined();
    const order = planted.workOrders.find(
      (candidate) => candidate.effectData?.kind === 'plant_crop',
    );
    expect(order?.status).toBe('complete');

    // Night settlement charges the locked cost exactly once.
    const nightClock = clockOnDay(planted, 50, 'night');
    const cashBefore = planted.finance.cashCents;
    const postingsBefore = planted.ledger.postings.length;
    const settled = settleDueContractorBookings(
      { ...planted, clock: nightClock },
      nightClock,
      SEED,
      { crops: catalog.crops },
    );
    expect(settled.finance.cashCents).toBe(cashBefore - lockedCostCents);
    expect(settled.ledger.postings.length).toBe(postingsBefore + 1);
    expect(settled.scheduled.some((item) => item.id === bookingId)).toBe(false);
  });

  test('written booking terms reject a mismatched planting crop', async () => {
    const session = await zeroMachineSession();
    const fieldId = hireableFieldId(session.run.state);
    const booking = await invokeTool(session, 'hire_contractor', {
      service: 'plant',
      fieldId,
      startDay: 50,
      endDay: 57,
      bookOnly: true,
      cropId: 'soybean',
    });
    expect(booking.code).toBe('OK');
    const bookingId = envelopeData(booking)['bookingId'] as string;
    const ready = withSeed(session.run.state);
    session.run = {
      ...session.run,
      state: { ...ready, clock: clockOnDay(ready, 50) },
    };
    const plant = await invokeTool(session, 'plant_field', {
      fieldId,
      cropId: 'corn',
      seedUnits: 33_500 * 40,
      contractorBookingId: bookingId,
      frostOverride: true,
    });
    expect(plant.code).toBe('BOOKING_TERM_MISMATCH');
  });

  test('a booking whose window has closed is refused', async () => {
    const session = await zeroMachineSession();
    const fieldId = hireableFieldId(session.run.state);
    const booking = await invokeTool(session, 'hire_contractor', {
      service: 'plant',
      fieldId,
      startDay: 50,
      endDay: 57,
      bookOnly: true,
      cropId: 'corn',
    });
    expect(booking.code).toBe('OK');
    const bookingId = envelopeData(booking)['bookingId'] as string;
    const ready = withSeed(session.run.state);
    session.run = {
      ...session.run,
      state: { ...ready, clock: clockOnDay(ready, 80) },
    };
    const plant = await invokeTool(session, 'plant_field', {
      fieldId,
      cropId: 'corn',
      seedUnits: 33_500 * 40,
      contractorBookingId: bookingId,
      frostOverride: true,
    });
    expect(plant.code).toBe('BOOKING_WINDOW_CLOSED');
  });

  test('plant_field accepts the seedUnit spelling through its schema', async () => {
    const session = await zeroMachineSession();
    const fieldId = hireableFieldId(session.run.state);
    const ready = withSeed(session.run.state);
    session.run = { ...session.run, state: ready };
    const plant = await invokeTool(session, 'plant_field', {
      fieldId,
      cropId: 'corn',
      seedUnits: 33_500 * 40,
      seedUnit: 'seeds',
      frostOverride: true,
    });
    expect(plant.code).not.toBe('VALIDATION_ERROR');
  });
});
