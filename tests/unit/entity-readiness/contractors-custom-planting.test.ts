/** Acceptance regressions for the custom-planting contractor entity-readiness fixes (CP-01..CP-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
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
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  contractorBookingWorkOrder,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  domainObservationAlerts,
  noticeEnablingTool,
  scheduledDeadline,
} from '../../../src/farmbench/engine/observe-alerts.ts';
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
      state,
    );
    expect(cancelled.code).toBe('OK');
    expect(scoreOf(cancelled.state)).toBe(scoreOf(state) - 3);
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
      seedUnits: 10,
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
          quantity: 100_000,
          unit: 'seeds',
          valueCents: 100_000,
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
      true,
    );
    expect(EXTERNAL_LABOR_GATED_TOOLS.has('hire_contractor')).toBe(true);
    expect(tool('hire_contractor').description).toContain('plant_field');
    expect(tool('hire_contractor').description).not.toContain(
      'immediate use records the pass',
    );
    expect(getCounterpartyReputation(base, 'contractor').score).toBe(50);
  });
});
