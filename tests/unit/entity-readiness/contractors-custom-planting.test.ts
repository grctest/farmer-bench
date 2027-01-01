/** Acceptance regressions for the custom-planting contractor entity-readiness fixes (CP-01..CP-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runDayFromJanDayOfYear } from '../../../src/farmbench/core/calendar.ts';
import {
  clockAtTick,
  PHASES,
  type Phase,
} from '../../../src/farmbench/engine/clock.ts';
import {
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  contractorRate,
} from '../../../src/farmbench/engine/commercial-helpers.ts';
import {
  bookContractor,
  CONTRACTOR_RATE_CEILING_MULTIPLE as CATALOG_RATE_CEILING,
  contractorAdjustedRemainingPct,
  contractorContext,
  contractorPriceRateCents,
  contractorWeekQuote,
  nextWeekWithCapacityFor,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  contractorBookingWorkOrder,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { zoneStandPlanterParity } from '../../../src/farmbench/engine/crop-zones.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  domainObservationAlerts,
  noticeEnablingTool,
  scheduledDeadline,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  plantingMinSoilTempC,
  plantingWindowAllowsWeek,
  plantingWindowGateForCrop,
} from '../../../src/farmbench/engine/planting-soil-forecast.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';
import { finalPlantingDayForCrop } from '../../../src/farmbench/engine/timing-curves.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';
import { EXTERNAL_LABOR_GATED_TOOLS } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-planting]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-custom-planting';

function clockOn(
  state: FarmState,
  day: number,
  phase: Phase = state.clock.phase,
) {
  return clockAtTick(
    (state.clock.yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase),
  );
}

function starter(): FarmState {
  return buildStartingState(catalog);
}

function hireField(state: FarmState) {
  const field = state.fields.find(
    (candidate) =>
      candidate.energyUse === undefined &&
      candidate.enterpriseUse === undefined,
  );
  if (field === undefined) throw new Error('no hireable field');
  return field;
}

function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found;
}

function invoke(
  name: string,
  args: Record<string, unknown>,
  state = starter(),
): ToolInvocationResult {
  return tool(name).invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function scoreOf(state: FarmState): number {
  return state.reputation?.counterparties['contractor']?.score ?? 50;
}

function plantBooking(item?: Partial<ScheduledItemState>): ScheduledItemState {
  const state = starter();
  const field = hireField(state);
  return {
    id: 'CONTRACTOR-plant-50-1',
    kind: CONTRACTOR_BOOKING_KIND,
    productId: 'plant',
    supplierId: field.id,
    amountCents: 4_000,
    dueDay: 50,
    dueYearIndex: state.clock.yearIndex,
    quantity: 4,
    unit: 'crew-days',
    acres: field.acres,
    effectKind: 'field_effect',
    ...item,
  };
}

function plantClock(state: FarmState) {
  return clockOn(state, 50, 'night');
}

function boundPlantOrder(
  item: ScheduledItemState,
  state = starter(),
  overrides: Record<string, unknown> = {},
) {
  const field = hireField(state);
  return contractorBookingWorkOrder(
    item,
    field.id,
    field.acres,
    plantClock(state),
    {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 100,
      seedUnit: 'seeds',
      populationFactor: 1,
      bookingId: item.id,
      ...overrides,
    },
  );
}

function marketRow(state: FarmState, service = 'plant') {
  const market = dataOf(invoke('get_contractor_market', {}, state));
  const rows = market['quotes'] as readonly {
    readonly service: string;
    readonly weeks: readonly Record<string, unknown>[];
    readonly nextWeekWithCapacity: number | null;
  }[];
  const row = rows.find((entry) => entry.service === service);
  if (row === undefined) throw new Error(`no ${service} market row`);
  return row;
}

describe('custom-planting contractor readiness', () => {
  test('CP-01 honoured plant settles once from the bound enabling order', () => {
    const base = starter();
    const item = plantBooking();
    const clock = plantClock(base);
    const state: FarmState = {
      ...base,
      clock,
      scheduled: [item],
      workOrders: [...base.workOrders, boundPlantOrder(item, base)],
    };
    const beforeScore = scoreOf(state);
    const postingsBefore = state.ledger.postings.length;
    const standsBefore = state.fields.filter(
      (candidate) => candidate.cropStand !== undefined,
    ).length;
    const next = settleDueContractorBookings(state, clock);
    expect(next.finance.cashCents).toBe(state.finance.cashCents - 4_000);
    expect(next.ledger.postings.length).toBe(postingsBefore + 1);
    expect(scoreOf(next)).toBe(beforeScore + 2);
    expect(
      state.fields.filter((candidate) => candidate.cropStand !== undefined)
        .length,
    ).toBe(standsBefore);
    expect(
      next.fields.filter((candidate) => candidate.cropStand !== undefined)
        .length,
    ).toBe(standsBefore);
    expect(next.scheduled.some((entry) => entry.id === item.id)).toBe(false);
    assertStateInvariants(next);
  });

  test('CP-01 an unbound or foreign plant order never posts full cost', () => {
    const base = starter();
    const item = plantBooking();
    const clock = plantClock(base);
    const unbound: FarmState = { ...base, clock, scheduled: [item] };
    const first = settleDueContractorBookings(unbound, clock);
    expect(first.finance.cashCents).toBe(unbound.finance.cashCents);
    expect(
      first.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_AWAITING_ENABLEMENT' &&
          notice.message.includes('plant_field'),
      ),
    ).toBe(true);
    const foreign = { ...item, id: 'CONTRACTOR-plant-50-9' };
    const crossed: FarmState = {
      ...base,
      clock,
      scheduled: [item],
      workOrders: [boundPlantOrder(foreign, base)],
    };
    const crossedNext = settleDueContractorBookings(crossed, clock);
    expect(crossedNext.finance.cashCents).toBe(crossed.finance.cashCents);
    expect(crossedNext.scheduled.some((entry) => entry.id === item.id)).toBe(
      true,
    );
  });

  test('CP-02 malformed and foreign bookings never throw through settlement', () => {
    const base = starter();
    const clock = plantClock(base);
    const malformed: FarmState = {
      ...base,
      clock,
      scheduled: [{ ...plantBooking(), amountCents: 10.5 }],
    };
    expect(() => settleDueContractorBookings(malformed, clock)).not.toThrow();
    const missingField: FarmState = {
      ...base,
      clock,
      scheduled: [{ ...plantBooking(), supplierId: 'F-MISSING' }],
    };
    expect(() =>
      settleDueContractorBookings(missingField, clock),
    ).not.toThrow();
    const settled = settleDueContractorBookings(missingField, clock);
    expect(settled.scheduled.some((entry) => entry.productId === 'plant')).toBe(
      true,
    );
  });

  test('CP-03 whole acres and cents book; fractional rates and over-market offers do not mint cash', () => {
    const base = starter();
    const field = hireField(base);
    const startDay = base.clock.day + 20;
    const whole = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      acres: field.acres,
      bookOnly: true,
      startDay,
    });
    expect(whole.code).toBe('OK');
    expect(Number.isSafeInteger(dataOf(whole)['lockedCostCents'])).toBe(true);
    assertStateInvariants(whole.state);
    const fractional = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      acres: field.acres + 0.5,
      bookOnly: true,
      startDay,
    });
    expect(fractional.code).toBe('VALIDATION_ERROR');
    const fractionalRate = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
      startDay,
      rateCentsPerAcre: 3_200.5,
    });
    expect(fractionalRate.code).toBe('VALIDATION_ERROR');
    const quoted = dataOf(whole)['quotedRatePerAcre'] as number;
    const overMarket = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
      startDay,
      rateCentsPerAcre: quoted * 10,
    });
    expect(overMarket.code).toBe('OK');
    expect(dataOf(overMarket)['ratePerAcre']).toBe(quoted);
    expect(
      (
        dataOf(overMarket)['ignoredArgs'] as Record<string, unknown> | undefined
      )?.['rateCentsPerAcre'],
    ).toBe(quoted * 10);
  });

  test('CP-04 honouring adds exactly two standing; a duplicate settlement does not', () => {
    const base = starter();
    const item = plantBooking();
    const clock = plantClock(base);
    const state: FarmState = {
      ...base,
      clock,
      scheduled: [item],
      workOrders: [...base.workOrders, boundPlantOrder(item, base)],
    };
    const settled = settleDueContractorBookings(state, clock);
    expect(scoreOf(settled)).toBe(scoreOf(state) + 2);
    expect(scoreOf(settleDueContractorBookings(settled, clock))).toBe(
      scoreOf(settled),
    );
    const cancelled = invoke(
      'cancel_contractor_booking',
      { bookingId: item.id },
      { ...base, clock, scheduled: [item] },
    );
    expect(cancelled.code).toBe('OK');
    expect(scoreOf(cancelled.state)).toBe(scoreOf(base) - 3);

    // A booking already fulfilled by the enabling plant settles in full at
    // Night; it cannot be cancelled for 25% after the stand exists.
    const alreadyEnabled = invoke(
      'cancel_contractor_booking',
      { bookingId: item.id },
      state,
    );
    expect(alreadyEnabled.code).toBe('BOOKING_ALREADY_ENABLED');
    expect(scoreOf(alreadyEnabled.state)).toBe(scoreOf(state));
  });

  test('CP-05 a lapsed booking forfeits 25% and three standing exactly once', () => {
    const base = starter();
    const clock = plantClock(base);
    const item = plantBooking({ dueDay: 20 });
    const state: FarmState = {
      ...base,
      clock,
      finance: { ...base.finance, cashCents: 0 },
      scheduled: [item],
    };
    const lapsed = settleDueContractorBookings(state, clock);
    expect(lapsed.scheduled.some((entry) => entry.id === item.id)).toBe(false);
    expect(scoreOf(lapsed)).toBe(scoreOf(state) - 3);
    expect(
      lapsed.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_EXPIRED' ||
          notice.code === 'CONTRACTOR_BOOKING_FORFEITED',
      ),
    ).toBe(true);
    const again = settleDueContractorBookings(lapsed, clock);
    expect(scoreOf(again)).toBe(scoreOf(lapsed));
    expect(again.ledger.postings.length).toBe(lapsed.ledger.postings.length);
  });

  test('CP-06 plant_field consumes only the matching booking id', () => {
    const base = starter();
    const field = hireField(base);
    const item = plantBooking();
    const scheduled = [item];
    const args = {
      fieldId: field.id,
      crop: 'corn_early',
      seedUnits: 300_000,
      contractorBookingId: item.id,
      frostOverride: true,
    };
    const mismatched = createPlantingWorkOrder(
      { ...base, scheduled },
      { ...args, contractorBookingId: 'CONTRACTOR-plant-50-9' },
      { catalog, seed: SEED },
    );
    expect(mismatched.code).toBe('UNKNOWN_BOOKING');
    expect(mismatched.state.scheduled).toEqual(scheduled);
    const seeded: FarmState = {
      ...base,
      clock: clockOn(base, 50),
      scheduled,
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED-CORN-EARLY-TEST',
          productId: 'seed-corn_early',
          quantity: 1_000_000,
          unit: 'seeds',
          valueCents: 1_000_000,
        },
      ],
    };
    const inWindow = createPlantingWorkOrder(seeded, args, {
      catalog,
      seed: SEED,
    });
    expect(['OK', 'QUEUED']).toContain(inWindow.code);
    expect(
      (
        inWindow.state.workOrders.at(-1)?.effectData as
          | { readonly bookingId?: string }
          | undefined
      )?.bookingId,
    ).toBe(item.id);
    expect(fallbackArgKeysFor('plant_field')).toContain('contractorBookingId');
    expect(fallbackArgKeysFor('plant_field')).toContain('bookingId');
  });

  test('CP-07 bookOnly requires a future startDay', () => {
    const base = starter();
    const field = hireField(base);
    const noDay = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
    });
    expect(noDay.code).toBe('VALIDATION_ERROR');
    expect(dataOf(noDay)['field']).toBe('startDay');
    const sameDay = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
      startDay: base.clock.day,
    });
    expect(sameDay.code).toBe('VALIDATION_ERROR');
    expect(sameDay.state.scheduled).toHaveLength(base.scheduled.length);
    const future = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
      startDay: base.clock.day + 14,
    });
    expect(future.code).toBe('OK');
    const immediate = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(immediate.code).toBe('ENABLING_TOOL_REQUIRED');
  });

  test('CP-08 both contractor read tools publish one adjusted market view', () => {
    const base = starter();
    const damaged = adjustReputation(
      base,
      COUNTERPARTY.contractor,
      -50,
      'test damage',
      base.clock,
    );
    const status = dataOf(invoke('get_machinery_status', {}, damaged));
    const statusQuotes = (
      status['contractor'] as {
        readonly quotes: readonly Record<string, unknown>[];
      }
    ).quotes;
    const statusPlant = statusQuotes.find((row) => row['service'] === 'plant');
    const market = marketRow(damaged);
    const marketWeek = market['weeks'][0] as Record<string, unknown>;
    for (const key of [
      'bookedCrewDays',
      'remainingCapacityPct',
      'quotedRateCents',
      'index',
      'availableCrewDays',
    ]) {
      expect(marketWeek[key]).toBe(statusPlant?.[key]);
    }
    expect(String(market['nextWeekWithCapacity'])).toBe(
      String(statusPlant?.['nextAvailableWeek']),
    );
  });

  test('CP-09 observation, alerts and shared market disclose the enabling path', () => {
    const base = starter();
    const item = plantBooking();
    const observed = buildObservation({ ...base, scheduled: [item] });
    const contractor = observed.contractor as {
      readonly bookings: readonly Record<string, unknown>[];
      readonly contractorBand?: string;
    };
    expect(contractor.bookings).toHaveLength(1);
    expect(contractor.bookings[0]?.['service']).toBe('plant');
    expect(contractor.bookings[0]?.['fieldId']).toBe(item.supplierId);
    expect(contractor.bookings[0]?.['enablingTool']).toBe('plant_field');
    expect(contractor.bookings[0]?.['quotedRatePerAcre']).toBeTypeOf('number');
    expect(contractor.contractorBand).toBeTypeOf('string');
    const alert = domainObservationAlerts({
      ...base,
      clock: clockOn(base, item.dueDay - 1),
      scheduled: [item],
    }).find((entry) => entry.id === `contractor:plant:${item.id}`);
    expect(alert?.message).toContain('plant_field');
    expect(scheduledDeadline(item, base.clock.yearIndex, 49).enablingTool).toBe(
      'plant_field',
    );
    expect(noticeEnablingTool('CONTRACTOR_BOOKING_AWAITING_ENABLEMENT')).toBe(
      'plant_field',
    );
    const empty = buildObservation(base).contractor as {
      readonly bookings: readonly unknown[];
    };
    expect(empty.bookings).toHaveLength(0);
    const shared = dataOf(invoke('get_shared_market', {}, base));
    expect(shared['contractorSource']).toBeTypeOf('string');
  });

  test('CP-10 the published ceiling and reputation-aware rebooking stay consistent', () => {
    expect(CONTRACTOR_RATE_CEILING_MULTIPLE).toBe(CATALOG_RATE_CEILING);
    expect(contractorRate(3200, 100)).toBeLessThanOrEqual(
      3200 * CATALOG_RATE_CEILING,
    );
    expect(() => contractorRate(3200, 0)).toThrow('CONTRACTOR_UNAVAILABLE');
    const base = starter();
    const zero = adjustReputation(
      base,
      COUNTERPARTY.contractor,
      -50,
      'damage',
      base.clock,
    );
    const row = marketRow(zero);
    const hint = row['nextWeekWithCapacity'] as number | null;
    if (hint !== null) {
      const quote = contractorWeekQuote(
        SEED,
        'plant',
        hint,
        zero.clock.yearIndex,
      );
      expect(
        contractorAdjustedRemainingPct(quote, {
          bookedCrewDays: 0,
          contractorScore: scoreOf(zero),
        }),
      ).toBeGreaterThan(0);
    }
    const offered = bookContractor({
      seed: SEED,
      service: 'plant',
      weekIndex: 0,
      crewDays: 1,
      offeredRateCents: 1_000_000,
    });
    expect(offered.ok).toBe(true);
    expect(
      offered.ok && offered.booking.rateCents <= 3200 * CATALOG_RATE_CEILING,
    ).toBe(true);
  });

  test('CP-11 enterprise fields, year scoping and written window are enforced', () => {
    const base = starter();
    const field = hireField(base);
    const enterprise: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, enterpriseUse: 'conservation_easement' as const }
          : candidate,
      ),
    };
    const refused = invoke(
      'hire_contractor',
      {
        service: 'plant',
        fieldId: field.id,
        bookOnly: true,
        startDay: base.clock.day + 10,
      },
      enterprise,
    );
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['enablingTool']).toBe('terminate_land_enterprise');

    const booking = (dueYearIndex: number): ScheduledItemState => ({
      ...plantBooking({ dueDay: base.clock.day, quantity: 30 }),
      dueYearIndex,
    });
    const thisYear = marketRow({
      ...base,
      scheduled: [booking(base.clock.yearIndex)],
    })['weeks'][0] as Record<string, unknown>;
    const nextYear = marketRow({
      ...base,
      scheduled: [booking(base.clock.yearIndex + 1)],
    })['weeks'][0] as Record<string, unknown>;
    expect(thisYear['remainingCapacityPct'] as number).toBeLessThan(
      nextYear['remainingCapacityPct'] as number,
    );

    const item = plantBooking({
      contractorSpec: {
        service: 'plant',
        fieldId: field.id,
        weekIndex: 7,
        crewDays: 4,
        acres: field.acres,
        endDay: 51,
        ratePerAcreCents: 1000,
      },
    });
    const clock = { ...base.clock, day: 54, phase: 'night' as const };
    const missed = settleDueContractorBookings(
      { ...base, clock, scheduled: [item] },
      clock,
    );
    expect(missed.scheduled.some((entry) => entry.id === item.id)).toBe(false);
    expect(
      missed.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_WINDOW_MISSED',
      ),
    ).toBe(true);
  });

  test('CP-12 no-service hires and external-labour gating are closed', () => {
    const base = starter();
    const bare = invoke(
      'hire_contractor',
      { acres: 3, rateCentsPerAcre: 1200 },
      base,
    );
    expect(bare.code).toBe('VALIDATION_ERROR');
    expect(String(dataOf(bare)['reason'])).toContain('service is required');
    expect(bare.state).toBe(base);
    expect(EXTERNAL_LABOR_GATED_TOOLS.has('cancel_contractor_booking')).toBe(
      false,
    );
    expect(EXTERNAL_LABOR_GATED_TOOLS.has('hire_contractor')).toBe(true);
    expect(tool('hire_contractor').description).toContain('plant_field');
    expect(tool('hire_contractor').description).not.toContain(
      'immediate use records the pass',
    );
    expect(getCounterpartyReputation(base, 'contractor').score).toBe(50);
  });

  test('CP-13 a planter-less farm fulfils its booked plant with the contractor crew', () => {
    const base = starter();
    const field = hireField(base);
    const planterless: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.filter(
          (machine) => !machine.machineId.includes('planter'),
        ),
      },
    };
    const startDay = base.clock.day + 40;
    const hired = tool('hire_contractor').invoke(
      planterless,
      {
        service: 'plant',
        fieldId: field.id,
        bookOnly: true,
        startDay,
        cropId: 'corn_early',
        seedUnits: 300_000,
      },
      { catalog, seed: SEED },
    );
    expect(hired.code).toBe('OK');
    const booking = hired.state.scheduled.find(
      (item) => item.kind === CONTRACTOR_BOOKING_KIND,
    );
    if (booking === undefined) throw new Error('booking was not created');
    const seeded: FarmState = {
      ...hired.state,
      clock: clockOn(planterless, startDay),
      inventory: [
        ...planterless.inventory,
        {
          id: 'L-SEED-CORN-EARLY-F01',
          productId: 'seed-corn_early',
          quantity: 1_000_000,
          unit: 'seeds',
          valueCents: 1_000_000,
        },
      ],
    };
    // Without the booking the planter-less farm still cannot execute.
    const unbooked = tool('plant_field').invoke(
      seeded,
      {
        fieldId: field.id,
        cropId: 'corn_early',
        seedUnits: 300_000,
      },
      { catalog, seed: SEED },
    );
    expect(unbooked.code).toBe('NO_CAPABLE_EQUIPMENT');
    const planted = tool('plant_field').invoke(
      seeded,
      {
        fieldId: field.id,
        cropId: 'corn_early',
        seedUnits: 300_000,
        contractorBookingId: booking.id,
        frostOverride: true,
      },
      { catalog, seed: SEED },
    );
    expect(planted.code).toBe('OK');
    const stand = planted.state.fields.find(
      (candidate) => candidate.id === field.id,
    )?.cropStand;
    expect(stand?.cropId).toBe('corn_early');
    const order = planted.state.workOrders.find(
      (candidate) => candidate.effectData?.kind === 'plant_crop',
    );
    expect(order?.status).toBe('complete');
    expect(order?.machineId).toBe('CONTRACTOR');
    expect(order?.operatorId).toBe('CONTRACTOR');
    expect(
      order?.effectData?.kind === 'plant_crop'
        ? order.effectData.bookingId
        : undefined,
    ).toBe(booking.id);
    const nightClock = clockOn(planterless, startDay, 'night');
    const settled = settleDueContractorBookings(
      { ...planted.state, clock: nightClock },
      nightClock,
    );
    expect(settled.finance.cashCents).toBe(
      planted.state.finance.cashCents - (booking.amountCents ?? 0),
    );
    expect(settled.scheduled.some((entry) => entry.id === booking.id)).toBe(
      false,
    );
    expect(scoreOf(settled)).toBe(scoreOf(planted.state) + 2);
    assertStateInvariants(settled);
  });

  test('CP-14 zoned plant_field carries the camelCase bookingId into effectData', () => {
    const base = starter();
    const field = hireField(base);
    expect(
      (field as { readonly zones?: readonly unknown[] }).zones?.length,
    ).toBeGreaterThan(0);
    const startDay = base.clock.day + 40;
    const hired = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
      startDay,
      cropId: 'corn_early',
      seedUnits: 300_000,
    });
    expect(hired.code).toBe('OK');
    const booking = hired.state.scheduled.find(
      (item) => item.kind === CONTRACTOR_BOOKING_KIND,
    );
    if (booking === undefined) throw new Error('booking was not created');
    const seeded: FarmState = {
      ...hired.state,
      clock: clockOn(hired.state, startDay),
      inventory: [
        ...hired.state.inventory,
        {
          id: 'L-SEED-CORN-EARLY-F02',
          productId: 'seed-corn_early',
          quantity: 1_000_000,
          unit: 'seeds',
          valueCents: 1_000_000,
        },
      ],
    };
    const planted = tool('plant_field').invoke(
      seeded,
      {
        fieldId: field.id,
        cropId: 'corn_early',
        seedUnits: 300_000,
        bookingId: booking.id,
        frostOverride: true,
      },
      { catalog, seed: SEED },
    );
    expect(planted.code).toBe('OK');
    const order = planted.state.workOrders.find(
      (candidate) =>
        candidate.effectData?.kind === 'plant_crop' &&
        candidate.effectData.bookingId === booking.id,
    );
    expect(order).toBeDefined();
    expect(
      order?.effectData?.kind === 'plant_crop'
        ? order.effectData.bookingId
        : undefined,
    ).toBe(booking.id);
    expect(
      planted.state.fields.find((candidate) => candidate.id === field.id)
        ?.cropStand?.cropId,
    ).toBe('corn_early');
  });

  test('CP-15 booking strips spread multi-week crew-days and stay year-scoped', () => {
    const base = starter();
    const field = hireField(base);
    const startDay = base.clock.day + 20;
    const endDay = startDay + 13;
    const startWeek = Math.floor((startDay - 1) / 7);
    const endWeek = Math.floor((endDay - 1) / 7);
    const multiWeek = plantBooking({
      id: 'CONTRACTOR-plant-multi',
      dueDay: startDay,
      dueYearIndex: base.clock.yearIndex,
      quantity: 6,
      contractorSpec: {
        service: 'plant',
        fieldId: field.id,
        weekIndex: startWeek,
        crewDays: 6,
        acres: field.acres,
        startDay,
        endDay,
        ratePerAcreCents: 3_200,
      },
    });
    const baseline = buildObservation(base, { seed: SEED }).contractor as {
      readonly quotes: {
        readonly plant: {
          readonly weeks: readonly Record<string, unknown>[];
        };
      };
    };
    const withBooking = buildObservation(
      {
        ...base,
        scheduled: [multiWeek],
      },
      { seed: SEED },
    ).contractor as {
      readonly quotes: {
        readonly plant: {
          readonly weeks: readonly Record<string, unknown>[];
        };
      };
      readonly bookings: readonly Record<string, unknown>[];
    };
    const bookingRow = withBooking.bookings[0];
    const perWeek = bookingRow?.['crewDaysByWeek'] as
      | readonly { readonly weekIndex: number; readonly crewDays: number }[]
      | undefined;
    expect(perWeek?.length).toBe(endWeek - startWeek + 1);
    let added = 0;
    for (const week of withBooking.quotes.plant.weeks) {
      const weekIndex = week['weekIndex'] as number;
      const baselineWeek = baseline.quotes.plant.weeks.find(
        (entry) => entry['weekIndex'] === weekIndex,
      );
      const diff =
        (week['bookedCrewDays'] as number) -
        (baselineWeek?.['bookedCrewDays'] as number);
      const expected =
        perWeek?.find((entry) => entry.weekIndex === weekIndex)?.crewDays ?? 0;
      expect(diff).toBe(expected);
      added += diff;
    }
    expect(added).toBe(6);

    const nextYear = plantBooking({
      id: 'CONTRACTOR-plant-next-year',
      dueDay: startDay,
      dueYearIndex: base.clock.yearIndex + 1,
      quantity: 30,
      contractorSpec: {
        service: 'plant',
        fieldId: field.id,
        weekIndex: startWeek,
        crewDays: 30,
        acres: field.acres,
        startDay,
        endDay: startDay + 6,
      },
    });
    const nextYearObs = buildObservation(
      {
        ...base,
        scheduled: [nextYear],
      },
      { seed: SEED },
    ).contractor as {
      readonly quotes: {
        readonly plant: { readonly weeks: readonly Record<string, unknown>[] };
      };
      readonly bookings: readonly Record<string, unknown>[];
    };
    for (const week of nextYearObs.quotes.plant.weeks) {
      const baselineWeek = baseline.quotes.plant.weeks.find(
        (entry) => entry['weekIndex'] === week['weekIndex'],
      );
      expect(week['bookedCrewDays']).toBe(baselineWeek?.['bookedCrewDays']);
    }
    const nextYearRow = nextYearObs.bookings[0];
    const expectedRate = contractorPriceRateCents(
      contractorWeekQuote(SEED, 'plant', startWeek, base.clock.yearIndex + 1),
      contractorContext(
        { ...base, scheduled: [nextYear] },
        'plant',
        startWeek,
        base.clock.yearIndex + 1,
      ),
    );
    expect(nextYearRow?.['quotedRatePerAcre']).toBe(expectedRate);
  });

  test('CP-16 observation publishes seed availability for a booked plant crop', () => {
    const base = starter();
    const field = hireField(base);
    const booking = plantBooking({
      id: 'CONTRACTOR-plant-seed',
      contractorSpec: {
        service: 'plant',
        fieldId: field.id,
        weekIndex: 0,
        crewDays: 4,
        acres: field.acres,
        cropId: 'corn_early',
        seedUnits: 300_000,
        seedUnit: 'seeds',
      },
    });
    const short = buildObservation({
      ...base,
      scheduled: [booking],
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED-SHORT',
          productId: 'seed-corn_early',
          quantity: 100_000,
          unit: 'seeds',
          valueCents: 100_000,
        },
      ],
    }).contractor as {
      readonly bookings: readonly Record<string, unknown>[];
    };
    const shortReadiness = short.bookings[0]?.['seedReadiness'] as
      | Record<string, unknown>
      | undefined;
    expect(shortReadiness?.['cropId']).toBe('corn_early');
    expect(shortReadiness?.['requiredSeedUnits']).toBe(300_000);
    expect(shortReadiness?.['seedAvailable']).toBe(false);
    expect(shortReadiness?.['enablingTool']).toBe('order_input');

    const enough = buildObservation({
      ...base,
      scheduled: [booking],
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED-ENOUGH',
          productId: 'seed-corn_early',
          quantity: 1_000_000,
          unit: 'seeds',
          valueCents: 1_000_000,
        },
      ],
    }).contractor as {
      readonly bookings: readonly Record<string, unknown>[];
    };
    const enoughReadiness = enough.bookings[0]?.['seedReadiness'] as
      | Record<string, unknown>
      | undefined;
    expect(enoughReadiness?.['seedAvailable']).toBe(true);
    expect(enoughReadiness?.['enablingTool']).toBeNull();

    const noCrop = buildObservation({
      ...base,
      scheduled: [plantBooking()],
    }).contractor as { readonly bookings: readonly Record<string, unknown>[] };
    expect(noCrop.bookings[0]?.['seedReadiness']).toBeUndefined();
  });

  test('CP-17 the capacity scan honours soil temperature and the final planting window', () => {
    const quote = contractorWeekQuote(SEED, 'plant', 0, 0);
    const quotes = [quote, quote, quote];
    expect(
      nextWeekWithCapacityFor(quotes, 0, 1, {}, undefined, (week) => week > 0),
    ).toBe(1);

    const finalDay = finalPlantingDayForCrop('corn');
    expect(finalDay).not.toBeNull();
    const finalDayValue = finalDay as number;
    const lastWeek = Math.floor((finalDayValue - 1) / 7);
    expect(plantingWindowAllowsWeek('corn', lastWeek)).toBe(true);
    expect(plantingWindowAllowsWeek('corn', lastWeek + 1)).toBe(false);
    expect(plantingWindowAllowsWeek(undefined, lastWeek + 100)).toBe(true);

    const base = starter();
    const field = hireField(base);
    const market = dataOf(
      tool('get_contractor_market').invoke(
        base,
        { fieldId: field.id, cropId: 'corn' },
        { catalog, seed: SEED },
      ),
    );
    const rows = market['quotes'] as readonly Record<string, unknown>[];
    const plantRow = rows.find((row) => row['service'] === 'plant');
    const gate = plantingWindowGateForCrop('corn');
    expect(plantRow?.['minSoilTempC']).toBe(plantingMinSoilTempC('corn'));
    expect(plantRow?.['finalPlantingRunDay']).toBe(
      runDayFromJanDayOfYear(finalDayValue),
    );
    const weeks = plantRow?.['weeks'] as
      | readonly Record<string, unknown>[]
      | undefined;
    const week0 = weeks?.[0];
    expect(week0?.['minSoilTempC']).toBe(plantingMinSoilTempC('corn'));
    expect(week0?.['finalPlantingRunDay']).toBe(gate.finalPlantingRunDay);
    expect(week0?.['soilTempEligible']).toBeTypeOf('boolean');
    expect(week0?.['plantingWindowEligible']).toBeTypeOf('boolean');

    const lateSeason: FarmState = {
      ...base,
      clock: clockOn(base, 300, 'morning'),
    };
    const lateMarket = dataOf(
      tool('get_contractor_market').invoke(
        lateSeason,
        { fieldId: field.id, cropId: 'corn' },
        { catalog, seed: SEED },
      ),
    );
    const lateRows = lateMarket['quotes'] as readonly Record<string, unknown>[];
    const latePlant = lateRows.find((row) => row['service'] === 'plant');
    expect(latePlant?.['nextWeekWithCapacity']).toBeNull();
    const lateTillage = lateRows.find((row) => row['service'] === 'till');
    expect(lateTillage?.['nextWeekWithCapacity']).not.toBeNull();
  });

  test('CP-18 the booking horizon is nine weeks and names the agronomic gate', () => {
    const base = starter();
    const field = hireField(base);
    const currentWeek = Math.floor((base.clock.day - 1) / 7);
    const tooFar = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
      startDay: (currentWeek + 9) * 7 + 1,
      cropId: 'corn',
    });
    expect(tooFar.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(dataOf(tooFar)['horizonEndWeek']).toBe(currentWeek + 9);
    expect(dataOf(tooFar)['minSoilTempC']).toBe(plantingMinSoilTempC('corn'));
    const inside = invoke('hire_contractor', {
      service: 'plant',
      fieldId: field.id,
      bookOnly: true,
      startDay: (currentWeek + 8) * 7 + 1,
      cropId: 'corn',
    });
    expect(String(dataOf(inside)['reason'] ?? '')).not.toContain('horizon');
  });

  test('CP-19 zoned planter parity accepts matching values and rejects drift', () => {
    const stand = {
      targetPlantsPerAcre: 33_500,
      planterDepthIn: 1.75,
      downForcePsi: 45,
    };
    expect(
      zoneStandPlanterParity({
        stand,
        expected: {
          targetPopulationPerAcre: 33_500,
          planterDepthIn: 1.75,
          downForcePsi: 45,
        },
      }),
    ).toBe(true);
    expect(
      zoneStandPlanterParity({
        stand,
        expected: { targetPopulationPerAcre: 30_000 },
      }),
    ).toBe(false);
    expect(zoneStandPlanterParity({ stand, expected: {} })).toBe(true);

    const base = starter();
    const field = hireField(base);
    const startDay = base.clock.day + 40;
    const seeded: FarmState = {
      ...base,
      clock: clockOn(base, startDay),
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED-CORN-EARLY-F07',
          productId: 'seed-corn_early',
          quantity: 1_000_000,
          unit: 'seeds',
          valueCents: 1_000_000,
        },
      ],
    };
    const planted = tool('plant_field').invoke(
      seeded,
      {
        fieldId: field.id,
        cropId: 'corn_early',
        seedUnits: 300_000,
        planterDepthIn: 1.75,
        downForcePsi: 45,
        targetPopulationPerAcre: 45_000,
        frostOverride: true,
      },
      { catalog, seed: SEED },
    );
    expect(planted.code).toBe('OK');
    const order = planted.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no zoned planting order');
    const zoneIds = (
      (planted.state.fields.find((candidate) => candidate.id === field.id)
        ?.zones as readonly { readonly id: string }[] | undefined) ?? []
    ).map((zone) => zone.id);
    let committed = planted.state;
    for (const zoneId of zoneIds) {
      committed = applyZoneDECommit(
        committed,
        order,
        zoneId,
        seeded.clock,
        catalog.crops,
        SEED,
      );
    }
    const zones = committed.fields.find(
      (candidate) => candidate.id === field.id,
    )?.zones as
      | readonly {
          readonly cropStand?: {
            readonly targetPlantsPerAcre?: number;
            readonly planterDepthIn?: number;
            readonly downForcePsi?: number;
          };
        }[]
      | undefined;
    expect(zones?.some((zone) => zone.cropStand !== undefined)).toBe(true);
    const plantedZone = zones?.find((zone) => zone.cropStand !== undefined);
    expect(plantedZone?.cropStand?.targetPlantsPerAcre).toBe(45_000);
    expect(plantedZone?.cropStand?.planterDepthIn).toBe(1.75);
    expect(plantedZone?.cropStand?.downForcePsi).toBe(45);
    expect(
      zoneStandPlanterParity({
        stand: plantedZone?.cropStand ?? {},
        expected: {
          targetPopulationPerAcre: 45_000,
          planterDepthIn: 1.75,
          downForcePsi: 45,
        },
      }),
    ).toBe(true);
    expect(
      zoneStandPlanterParity({
        stand: plantedZone?.cropStand ?? {},
        expected: { targetPopulationPerAcre: 30_000 },
      }),
    ).toBe(false);
  });
});
