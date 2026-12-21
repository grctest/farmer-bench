/** Acceptance regressions for the custom-drilling entity-readiness fixes (CD-01..CD-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sharedAjv } from '../../../src/farmbench/catalog/validate.ts';
import {
  clockAtTick,
  PHASES,
  type Phase,
} from '../../../src/farmbench/engine/clock.ts';
import { contractorWeekQuote } from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { ScheduledItemState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-drilling]]
const SEED = 'contractors-custom-drilling';
const run = await createRun({ seed: SEED });
const base = run.state;
const catalog = await loadCatalogBundle();
const maybeField = base.fields[0];
if (maybeField === undefined) throw new Error('run has no hireable field');
const field: FarmState['fields'][number] = maybeField;

function clockOn(
  state: FarmState,
  day: number,
  phase: Phase = state.clock.phase,
) {
  return clockAtTick(
    (state.clock.yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase),
  );
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function invoke(
  name: string,
  args: Record<string, unknown>,
  state: FarmState = base,
  context: { seed?: string; catalog?: typeof catalog } = { seed: SEED },
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function scoreOf(state: FarmState): number {
  return state.reputation?.counterparties['contractor']?.score ?? 50;
}

function bookDrill(
  state: FarmState = base,
  args: Record<string, unknown> = {},
) {
  const result = invoke(
    'hire_contractor',
    {
      service: 'drill',
      fieldId: field.id,
      startDay: 43,
      endDay: 50,
      acres: 10,
      ...args,
    },
    state,
  );
  expect(result.code).toBe('OK');
  return result;
}

function bookingIdOf(result: { readonly data: unknown }): string {
  const id = dataOf(result)['bookingId'];
  if (typeof id !== 'string' || id.length === 0) {
    throw new Error('booking did not return an id');
  }
  return id;
}

function withSeedInventory(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-DRILL-SEED',
        productId: 'seed-corn',
        quantity: 2_000_000,
        unit: 'seeds',
        valueCents: 1_000_000,
      },
    ],
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === 'row_crop_tractor_150'
          ? { ...machine, attachmentId: 'planter_8row' }
          : machine,
      ),
    },
  };
}

function plantWithBooking(booked: FarmState, bookingId: string, day = 45) {
  const state = {
    ...withSeedInventory(booked),
    clock: clockOn(booked, day),
  };
  const result = invoke(
    'plant_field',
    {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      contractorBookingId: bookingId,
    },
    state,
    { seed: SEED, catalog },
  );
  expect(result.code).toBe('OK');
  return result;
}

function completedPlantState(planted: FarmState, day = 50): FarmState {
  return {
    ...planted,
    clock: clockOn(planted, day, 'night'),
    workOrders: planted.workOrders.map((order) =>
      order.effectData?.kind === 'plant_crop'
        ? { ...order, status: 'complete' as const }
        : order,
    ),
  };
}

function unrelatedPlantOrder(fieldId: string, seedUnits = 1_340_000) {
  return {
    id: 'WO-UNRELATED-PLANT',
    operation: 'plant' as const,
    fieldId,
    acres: field.acres,
    machineId: 'CONTRACTOR',
    operatorId: 'CONTRACTOR',
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete' as const,
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'plant_crop' as const,
      cropId: 'corn',
      seedUnits,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    },
  };
}

describe('custom-drilling contractor readiness', () => {
  test('CD-01/CD-07 a bound, completed plant fulfils the booked drill exactly once', () => {
    const booked = bookDrill();
    const bookingId = bookingIdOf(booked);
    const planted = plantWithBooking(booked.state, bookingId);
    const order = planted.state.workOrders.at(-1);
    expect(order?.effectData?.kind).toBe('plant_crop');
    expect(
      order?.effectData?.kind === 'plant_crop'
        ? order.effectData.bookingId
        : undefined,
    ).toBe(bookingId);
    const night = completedPlantState(planted.state);
    const settled = settleDueContractorBookings(night, night.clock, SEED, {
      crops: catalog.crops,
    });
    const item = booked.state.scheduled.find((entry) => entry.id === bookingId);
    const cost = item?.amountCents ?? 0;
    expect(night.finance.cashCents - settled.finance.cashCents).toBe(cost);
    expect(scoreOf(settled)).toBe(scoreOf(night) + 2);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
    expect(settled.scheduled.some((entry) => entry.id === bookingId)).toBe(
      false,
    );
    expect(
      settled.fields.find((candidate) => candidate.id === field.id)?.cropStand,
    ).toBeUndefined();
    assertStateInvariants(settled);
  });

  test('CD-01 an unrelated plant order never mints a stand or charges the booking', () => {
    const booked = bookDrill();
    const bookingId = bookingIdOf(booked);
    const night: FarmState = {
      ...booked.state,
      clock: clockOn(booked.state, 50, 'night'),
      workOrders: [...booked.state.workOrders, unrelatedPlantOrder('F-999')],
    };
    const settled = settleDueContractorBookings(night, night.clock, SEED);
    expect(settled.finance.cashCents).toBe(night.finance.cashCents);
    expect(
      settled.fields.find((candidate) => candidate.id === field.id)?.cropStand,
    ).toBeUndefined();
    expect(
      settled.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_AWAITING_ENABLEMENT' &&
          notice.message.includes(bookingId),
      ),
    ).toBe(true);
    expect(settled.scheduled.some((entry) => entry.id === bookingId)).toBe(
      true,
    );
    expect(scoreOf(settled)).toBe(scoreOf(night));
    assertStateInvariants(settled);
  });

  test('CD-01 inconsistent seed inputs cannot throw at Night', () => {
    const booked = bookDrill();
    const night: FarmState = {
      ...booked.state,
      clock: clockOn(booked.state, 50, 'night'),
      workOrders: [
        ...booked.state.workOrders,
        unrelatedPlantOrder(field.id, 0),
      ],
    };
    let settled: FarmState | undefined;
    expect(() => {
      settled = settleDueContractorBookings(night, night.clock, SEED);
    }).not.toThrow();
    expect(settled?.finance.cashCents).toBe(night.finance.cashCents);
    expect(
      settled?.fields.find((candidate) => candidate.id === field.id)?.cropStand,
    ).toBeUndefined();
  });

  test('CD-07 a booking is bound only to its own field and window', () => {
    expect(fallbackArgKeysFor('plant_field')).toContain('contractorBookingId');
    const booked = bookDrill();
    const bookingId = bookingIdOf(booked);
    const atDay = (day: number): FarmState => ({
      ...withSeedInventory(booked.state),
      clock: clockOn(booked.state, day),
      fields: [...booked.state.fields, { ...field, id: 'F-002' }],
    });
    const crossed = invoke(
      'plant_field',
      {
        fieldId: 'F-002',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        contractorBookingId: bookingId,
      },
      atDay(45),
      { seed: SEED, catalog },
    );
    expect(crossed.code).toBe('UNKNOWN_BOOKING');
    const tooLate = invoke(
      'plant_field',
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        contractorBookingId: bookingId,
      },
      atDay(60),
      { seed: SEED, catalog },
    );
    expect(tooLate.code).toBe('BOOKING_WINDOW_CLOSED');
    const unknown = invoke(
      'plant_field',
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        contractorBookingId: 'CONTRACTOR-drill-99-1',
      },
      atDay(45),
      { seed: SEED, catalog },
    );
    expect(unknown.code).toBe('UNKNOWN_BOOKING');
    expect(
      [crossed, tooLate, unknown].every(
        (result) =>
          result.state.finance.cashCents === booked.state.finance.cashCents &&
          result.state.scheduled.some((entry) => entry.id === bookingId),
      ),
    ).toBe(true);
  });

  test('CD-02 honouring adds two standing; cancelling subtracts three', () => {
    const booked = bookDrill();
    const cancelled = invoke(
      'cancel_contractor_booking',
      { bookingId: bookingIdOf(booked) },
      booked.state,
    );
    expect(cancelled.code).toBe('OK');
    expect(scoreOf(cancelled.state)).toBe(scoreOf(booked.state) - 3);
    expect(dataOf(cancelled)['penaltyCents']).toBeGreaterThan(0);
    const honoured = bookDrill();
    const planted = plantWithBooking(honoured.state, bookingIdOf(honoured));
    const night = completedPlantState(planted.state);
    const settled = settleDueContractorBookings(night, night.clock, SEED);
    expect(scoreOf(settled)).toBe(scoreOf(night) + 2);
  });

  test('CD-03 get_shared_market publishes the source and eight drill weeks', () => {
    const withArena: FarmState = {
      ...base,
      competitors: {
        competitors: [{ id: 'npc-1', name: 'NPC farm', acres: 100 }],
      },
    };
    const arena = dataOf(invoke('get_shared_market', {}, withArena));
    expect(arena['contractorSource']).toBe('npc_arena');
    const block = arena['contractor'] as {
      readonly weeks: readonly unknown[];
    };
    expect(block.weeks).toHaveLength(8);
    const regional: FarmState = {
      ...base,
      competitors: { ...base.competitors, competitors: [] },
    };
    const seeded = dataOf(invoke('get_shared_market', {}, regional));
    expect(seeded['contractorSource']).toBe('seeded_regional_market');
    expect(
      (seeded['contractor'] as { readonly weeks: readonly unknown[] }).weeks,
    ).toHaveLength(8);
  });

  test('CD-04 read publishers agree on adjusted remaining capacity', () => {
    const market = dataOf(invoke('get_contractor_market', {}));
    const status = dataOf(invoke('get_machinery_status', {}));
    const row = (
      market['quotes'] as readonly {
        readonly service: string;
        readonly weeks: readonly {
          readonly remainingCapacityPct: number;
          readonly quotedRateCents: number;
        }[];
      }[]
    ).find((entry) => entry.service === 'drill');
    const statusRow = (
      status['contractor'] as {
        readonly quotes: readonly {
          readonly service: string;
          readonly remainingCapacityPct: number;
          readonly quotedRateCents: number;
        }[];
      }
    ).quotes.find((entry) => entry.service === 'drill');
    expect(row).toBeDefined();
    expect(statusRow).toBeDefined();
    expect(row?.weeks[0]?.remainingCapacityPct).toBe(
      statusRow?.remainingCapacityPct,
    );
    expect(row?.weeks[0]?.quotedRateCents).toBe(statusRow?.quotedRateCents);
  });

  test('CD-05 whole acres book; fractional acres change nothing', () => {
    const whole = bookDrill(base, { acres: 10 });
    expect(Number.isSafeInteger(dataOf(whole)['lockedCostCents'])).toBe(true);
    const fractional = invoke(
      'hire_contractor',
      {
        service: 'drill',
        fieldId: field.id,
        startDay: 43,
        acres: 10.5,
      },
      base,
    );
    expect(fractional.code).toBe('VALIDATION_ERROR');
    expect(fractional.state.scheduled.length).toBe(base.scheduled.length);
    expect(fractional.state.finance.cashCents).toBe(base.finance.cashCents);
  });

  test('CD-06 cancel aliases validate and charge the penalty exactly once', () => {
    const tool = findTool('cancel_contractor_booking');
    if (tool === undefined) throw new Error('missing cancel tool');
    expect(validateToolArgs(tool, { id: 'X' }).ok).toBe(true);
    expect(validateToolArgs(tool, { booking_id: 'X' }).ok).toBe(true);
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'cancel_contractor_booking',
    )?.inputSchema;
    if (schema === undefined) throw new Error('no cancel schema');
    expect(sharedAjv.compile(schema)({ booking_id: 'X' })).toBe(true);
    const booked = bookDrill();
    const cancelled = invoke(
      'cancel_contractor_booking',
      { id: bookingIdOf(booked) },
      booked.state,
    );
    expect(cancelled.code).toBe('OK');
    expect(scoreOf(cancelled.state)).toBe(scoreOf(booked.state) - 3);
    const repeated = invoke(
      'cancel_contractor_booking',
      { id: bookingIdOf(booked) },
      cancelled.state,
    );
    expect(repeated.code).toBe('UNKNOWN_BOOKING');
  });

  test('CD-08 observation names the booked service/field and publishes drill quotes', () => {
    const booked = bookDrill(base, { boundaryId: 'north-4', grade: 'A' });
    const observed = buildObservation(booked.state, { seed: SEED });
    const booking = observed.contractor.bookings.find(
      (entry) => entry.id === bookingIdOf(booked),
    );
    expect(booking?.service).toBe('drill');
    expect(booking?.fieldId).toBe(field.id);
    expect(booking?.weekIndex).toBe(6);
    expect(booking?.quotedRatePerAcre).toBeGreaterThan(0);
    expect(observed.contractor.quotes?.drill?.weeks).toHaveLength(8);
    const empty = buildObservation(base, { seed: SEED });
    expect(empty.contractor.bookings).toHaveLength(0);
    expect(empty.contractor.quotes?.drill?.weeks).toHaveLength(8);
  });

  test('CD-09 caller-supplied rate inputs cannot create a below-market quote', () => {
    const quote = contractorWeekQuote(SEED, 'drill', 6);
    const result = invoke('get_contractor_rate', {
      service: 'drill',
      weekIndex: 6,
      baseCents: 1,
      remainingCapacityPct: 100,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['rateCents']).toBe(quote.quotedRateCents);
    expect(dataOf(result)['baseRateCents']).toBe(2800);
  });

  test('CD-10 a bare acres/rate hire cannot burn cash', () => {
    const result = invoke('hire_contractor', {
      acres: 10,
      rateCentsPerAcre: 280,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state.finance.cashCents).toBe(base.finance.cashCents);
    expect(result.state.ledger).toEqual(base.ledger);
    expect(result.state.scheduled).toEqual(base.scheduled);
  });

  test('CD-13 written terms persist on the booking and are not invented', () => {
    const booked = bookDrill(base, {
      boundaryId: 'north-4',
      grade: 'A',
      endDay: 50,
    });
    const item = booked.state.scheduled.find(
      (entry) => entry.id === bookingIdOf(booked),
    ) as ScheduledItemState | undefined;
    expect(item?.kind).toBe(CONTRACTOR_BOOKING_KIND);
    expect(item?.contractorSpec?.boundaryId).toBe('north-4');
    expect(item?.contractorSpec?.grade).toBe('A');
    expect(item?.contractorSpec?.endDay).toBe(50);
    expect(item?.contractorSpec?.ratePerAcreCents).toBe(item?.ratePerAcreCents);
    const bare: FarmState = {
      ...base,
      clock: clockOn(base, 50, 'night'),
      scheduled: [
        {
          id: 'CONTRACTOR-drill-legacy-1',
          kind: CONTRACTOR_BOOKING_KIND,
          productId: 'drill',
          supplierId: field.id,
          dueDay: 43,
          amountCents: 10_000,
          quantity: 1,
          unit: 'crew-days',
        },
      ],
    };
    const settled = settleDueContractorBookings(bare, bare.clock, SEED);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_AWAITING_ENABLEMENT',
      ),
    ).toBe(true);
    expect(settled.finance.cashCents).toBe(bare.finance.cashCents);
  });
});
