/** Acceptance regressions for the custom-spraying contractor entity-readiness fixes (CS-01..CS-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sharedAjv } from '../../../src/farmbench/catalog/validate.ts';
import {
  type ApplicationConditions,
  applicationViolationReasons,
  CROP_PROTECTION_LABELS,
  checkApplicationLabel,
  protectionProductLabel,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  contractorRate,
} from '../../../src/farmbench/engine/commercial-helpers.ts';
import { competitorArenaSummary } from '../../../src/farmbench/engine/competitor-arena.ts';
import { contractorWeekQuote } from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  contractorBookingWorkOrder,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  adjustReputation,
  COUNTERPARTY,
} from '../../../src/farmbench/engine/reputation.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { ScheduledItemState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { contractorMarketView } from '../../../src/farmbench/tools/registry/machinery.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-spraying]]
const run = await createRun({ seed: 'contractors-custom-spraying' });
const base = run.state;
const maybeField = base.fields.find(
  (candidate) => candidate.energyUse === undefined,
);
if (maybeField === undefined) throw new Error('run has no hireable field');
const field = maybeField;

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function invoke(name: string, args: Record<string, unknown>, state = base) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: 'contractors-custom-spraying' });
}

const catalog = await loadCatalogBundle();

function invokeWithCatalog(
  name: string,
  args: Record<string, unknown>,
  state = base,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, {
    seed: 'contractors-custom-spraying',
    catalog,
  });
}

function withStand(state: FarmState, fieldId: string): FarmState {
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === fieldId
        ? {
            ...candidate,
            cropStand: {
              ...createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                upperTempC: 30,
                gddTarget: 1_000,
                plantingDay: 100,
                plantingYear: state.clock.yearIndex,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 200,
                yieldUnit: 'bu',
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 100,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 0,
                },
              }),
              stage: 'vegetative' as const,
            },
            scoutingHistory: [
              {
                id: 'SC-CS-STAND',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                focus: 'weed' as const,
                pressure: 0.5,
                uncertainty: 0.1,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.2,
                  currentPressure: 0.5,
                  profileId: 'scouting:weed',
                },
              },
            ],
          }
        : candidate,
    ),
  };
}

function noRigState(): FarmState {
  return {
    ...base,
    machinery: {
      ...base.machinery,
      machines: base.machinery.machines.filter(
        (machine) =>
          !String(machine.equipmentId ?? machine.machineId).includes('spray'),
      ),
    },
    inventory: [
      ...base.inventory,
      {
        id: 'L-CS-HERB',
        productId: 'herbicide-broadleaf',
        quantity: 1_000,
        unit: 'L',
        valueCents: 100_000,
      },
    ],
  };
}

function scoreOf(state: FarmState): number {
  return state.reputation?.counterparties['contractor']?.score ?? 50;
}

function dueSprayBooking(
  dueYearIndex = base.clock.yearIndex,
  amountCents = 4_000,
): ScheduledItemState {
  return {
    id: 'CONTRACTOR-spraying-100-1',
    kind: CONTRACTOR_BOOKING_KIND,
    productId: 'spraying',
    supplierId: field.id,
    amountCents,
    dueDay: 100,
    dueYearIndex,
    quantity: 4,
    unit: 'crew-days',
  };
}

function sprayClock() {
  return clockAtTick(
    (base.clock.yearIndex * 365 + 100 - 1) * 4 + PHASES.indexOf('night'),
  );
}

function boundOrderFor(item: ScheduledItemState, fieldId = field.id) {
  return contractorBookingWorkOrder(item, fieldId, field.acres, sprayClock(), {
    kind: 'spray_field',
    productId: 'crop-protection-herbicide',
    rateLPerAcre: 1,
    bookingId: item.id,
  });
}

function sprayingWeekQuote(state: FarmState) {
  const market = dataOf(invoke('get_contractor_market', {}, state));
  const quotes = market['quotes'] as readonly {
    readonly service: string;
    readonly weeks: readonly { readonly remainingCapacityPct: number }[];
  }[];
  const row = quotes.find((entry) => entry.service === 'spraying');
  if (row === undefined) throw new Error('no spraying market quote');
  return row.weeks[0]?.remainingCapacityPct ?? 0;
}

describe('custom-spraying contractor readiness', () => {
  test('CS-01 fulfilled spray settles full cost once and adds no second application', () => {
    const item = dueSprayBooking();
    const clock = sprayClock();
    const state: FarmState = {
      ...base,
      clock,
      scheduled: [item],
      workOrders: [...base.workOrders, boundOrderFor(item)],
    };
    const beforeWorkOrders = state.workOrders.length;
    const beforeScore = scoreOf(state);
    const next = settleDueContractorBookings(state, clock);
    expect(next.finance.cashCents).toBe(state.finance.cashCents - 4_000);
    expect(scoreOf(next)).toBe(beforeScore + 2);
    expect(next.workOrders.length).toBe(beforeWorkOrders);
    expect(next.scheduled.some((entry) => entry.id === item.id)).toBe(false);
    assertStateInvariants(next);
  });

  test('CS-01 unbound or cross-field spray forfeits only the penalty', () => {
    const item = dueSprayBooking();
    const clock = sprayClock();
    const unbound: FarmState = { ...base, clock, scheduled: [item] };
    const missing = settleDueContractorBookings(unbound, clock);
    expect(missing.finance.cashCents).toBe(unbound.finance.cashCents - 1_000);
    expect(scoreOf(missing)).toBe(scoreOf(unbound) - 3);
    expect(
      missing.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_FORFEITED',
      ),
    ).toBe(true);
    const otherField = base.fields.find(
      (candidate) =>
        candidate.id !== field.id && candidate.energyUse === undefined,
    );
    if (otherField !== undefined) {
      const crossed: FarmState = {
        ...unbound,
        workOrders: [...base.workOrders, boundOrderFor(item, otherField.id)],
      };
      const result = settleDueContractorBookings(crossed, clock);
      expect(result.finance.cashCents).toBe(crossed.finance.cashCents - 1_000);
      expect(result.scheduled.some((entry) => entry.id === item.id)).toBe(
        false,
      );
    }
  });

  test('CS-02 integer acres book; fractional acres are rejected without a scheduled item', () => {
    const whole = invoke('hire_contractor', {
      service: 'spraying',
      fieldId: field.id,
      acres: 10,
      bookOnly: true,
      startDay: 30,
    });
    expect(whole.code).toBe('OK');
    expect(Number.isSafeInteger(dataOf(whole)['lockedCostCents'])).toBe(true);
    assertStateInvariants(whole.state);
    const fractional = invoke('hire_contractor', {
      service: 'spraying',
      fieldId: field.id,
      acres: 10.5,
      bookOnly: true,
      startDay: 30,
    });
    expect(fractional.code).toBe('VALIDATION_ERROR');
    expect(fractional.state.scheduled.length).toBe(base.scheduled.length);
  });

  test('CS-03 exported schema exposes the spraying booking controls', () => {
    const keys = fallbackArgKeysFor('hire_contractor');
    for (const key of [
      'service',
      'operation',
      'fieldId',
      'bookOnly',
      'book_only',
      'startDay',
      'start_day',
      'endDay',
      'end_day',
      'cancellationPct',
      'rateCentsPerAcre',
      'boundaryId',
      'boundary_id',
    ]) {
      expect(keys).toContain(key);
    }
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('missing hire_contractor');
    expect(
      validateToolArgs(tool, {
        service: 'spraying',
        fieldId: field.id,
        bookOnly: true,
        startDay: 100,
        rateCentsPerAcre: 1_000,
      }).ok,
    ).toBe(true);
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'hire_contractor',
    )?.inputSchema;
    if (schema === undefined)
      throw new Error('no exported hire_contractor schema');
    const validator = sharedAjv.compile(schema);
    expect(
      validator({
        service: 'spraying',
        fieldId: field.id,
        bookOnly: true,
        startDay: 100,
        rateCentsPerAcre: 1_000,
      }),
    ).toBe(true);
    expect(
      validator({
        service: 'spraying',
        fieldId: field.id,
        not_an_argument: 1,
      }),
    ).toBe(false);
  });

  test('CS-04 settling raises standing by two exactly once; cancellation lowers by three', () => {
    const item = dueSprayBooking();
    const clock = sprayClock();
    const state: FarmState = {
      ...base,
      clock,
      scheduled: [item],
      workOrders: [...base.workOrders, boundOrderFor(item)],
    };
    const settled = settleDueContractorBookings(state, clock);
    expect(scoreOf(settled)).toBe(scoreOf(state) + 2);
    expect(scoreOf(settleDueContractorBookings(settled, clock))).toBe(
      scoreOf(settled),
    );
    const cancelled = invoke(
      'cancel_contractor_booking',
      {
        bookingId: item.id,
      },
      { ...base, clock, scheduled: [item] },
    );
    expect(cancelled.code).toBe('OK');
    expect(scoreOf(cancelled.state)).toBe(scoreOf(base) - 3);
  });

  test('CS-05 market quote mirrors reputation-adjusted bookable capacity', () => {
    const damaged = adjustReputation(
      base,
      COUNTERPARTY.contractor,
      -50,
      'test damage',
      base.clock,
    );
    const market = dataOf(invoke('get_contractor_market', {}, damaged));
    const status = dataOf(invoke('get_machinery_status', {}, damaged));
    const quotes = market['quotes'] as readonly {
      readonly service: string;
      readonly weeks: readonly {
        readonly remainingCapacityPct: number;
        readonly quotedRateCents: number;
      }[];
    }[];
    const statusQuotes = (
      status['contractor'] as {
        readonly quotes: readonly {
          readonly service: string;
          readonly remainingCapacityPct: number;
          readonly quotedRateCents: number;
        }[];
      }
    ).quotes;
    const marketRow = quotes.find((row) => row.service === 'spraying');
    const statusRow = statusQuotes.find((row) => row.service === 'spraying');
    expect(marketRow).toBeDefined();
    expect(statusRow).toBeDefined();
    expect(marketRow?.weeks[0]?.remainingCapacityPct).toBe(
      statusRow?.remainingCapacityPct,
    );
    expect(marketRow?.weeks[0]?.quotedRateCents).toBe(
      statusRow?.quotedRateCents,
    );
  });

  test('CS-06 shared market publishes the same contractor authority as competitors', () => {
    expect(competitorArenaSummary(undefined).contractorSource).toBe(
      'seeded_regional_market',
    );
    const populated = {
      competitors: [
        { acres: 0, labourCrew: 0, contractorCapacityPct: 0 } as never,
      ],
    };
    expect(competitorArenaSummary(populated).contractorSource).toBe(
      'npc_arena',
    );
    const shared = dataOf(invoke('get_shared_market', {}, base));
    const competitors = dataOf(invoke('get_competitors', {}, base));
    expect(shared['contractorSource']).toBe(competitors['contractorSource']);
  });

  test('CS-07 refusals emit actionable alerts and observation exposes spraying data', () => {
    expect(noticeEnablingTool('ENABLING_TOOL_REQUIRED')).toBe('spray_field');
    expect(noticeEnablingTool('CONTRACTOR_UNAVAILABLE')).toBe(
      'get_contractor_market',
    );
    expect(noticeEnablingTool('NOT_A_CODE')).toBeUndefined();
    const refused = invoke('hire_contractor', {
      service: 'spraying',
      fieldId: field.id,
      acres: 10,
    });
    expect(refused.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(dataOf(refused)['enablingTool']).toBe('spray_field');
    expect(String(dataOf(refused)['reason'])).toContain('productId');
    expect(refused.state.notices.length).toBe(base.notices.length);
    const beyondHorizon = invoke('hire_contractor', {
      service: 'spraying',
      fieldId: field.id,
      acres: 10,
      bookOnly: true,
      startDay: 100,
    });
    expect(beyondHorizon.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(
      beyondHorizon.state.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_UNAVAILABLE' &&
          notice.message.includes('get_contractor_market'),
      ),
    ).toBe(true);
    const item = dueSprayBooking();
    const observed = buildObservation({
      ...base,
      scheduled: [item],
      workOrders: [...base.workOrders, boundOrderFor(item)],
    });
    const contractor = observed.contractor as {
      readonly bookings: readonly { readonly enablingApplied?: boolean }[];
      readonly quotes?: {
        readonly spraying: {
          readonly weeks: readonly unknown[];
          readonly nextAction: string;
        };
      };
    };
    expect(contractor.bookings[0]?.enablingApplied).toBe(true);
    expect(contractor.quotes?.spraying.weeks.length).toBe(9);
    expect(contractor.quotes?.spraying.nextAction).toBe('spray_field');
    const unfulfilled = buildObservation({
      ...base,
      scheduled: [item],
    });
    expect(
      (
        unfulfilled.contractor as {
          readonly bookings: readonly { readonly enablingApplied?: boolean }[];
        }
      ).bookings[0]?.enablingApplied,
    ).toBe(false);
  });

  test('CS-08 only same-year bookings suppress the current week', () => {
    const booking = (dueYearIndex: number): ScheduledItemState => ({
      ...dueSprayBooking(dueYearIndex),
      quantity: 30,
      dueDay: base.clock.day,
    });
    const thisYear = sprayingWeekQuote({
      ...base,
      scheduled: [booking(base.clock.yearIndex)],
    });
    const nextYear = sprayingWeekQuote({
      ...base,
      scheduled: [booking(base.clock.yearIndex + 1)],
    });
    expect(thisYear).toBeLessThan(nextYear);
  });

  test('CS-10 published ceiling is shared and zero capacity still throws', () => {
    expect(contractorRate(100, 100)).toBe(100);
    expect(contractorRate(100, 1)).toBeLessThanOrEqual(
      100 * CONTRACTOR_RATE_CEILING_MULTIPLE,
    );
    expect(() => contractorRate(100, 0)).toThrow('CONTRACTOR_UNAVAILABLE');
  });
});

describe('custom-spraying implementation fixes', () => {
  test('F0 booked spraying completes without an owned sprayer and settles', () => {
    const noRig = withStand(noRigState(), field.id);
    const startDay = noRig.clock.day + 2;
    const booked = invoke(
      'hire_contractor',
      {
        service: 'spraying',
        fieldId: field.id,
        acres: 10,
        bookOnly: true,
        startDay,
      },
      noRig,
    );
    expect(booked.code).toBe('OK');
    const bookingId = String(dataOf(booked)['bookingId']);
    const morning = {
      ...booked.state,
      clock: clockAtTick(
        (noRig.clock.yearIndex * 365 + startDay - 1) * 4 +
          PHASES.indexOf('morning'),
      ),
    };
    const sprayed = invokeWithCatalog(
      'spray_field',
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1,
        bookingId,
      },
      morning,
    );
    expect(sprayed.code).toBe('OK');
    const bound = sprayed.state.workOrders.find(
      (order) =>
        order.effectData?.kind === 'spray_field' &&
        order.effectData.bookingId === bookingId,
    );
    expect(bound?.status).toBe('complete');
    const night = clockAtTick(
      (noRig.clock.yearIndex * 365 + startDay - 1) * 4 +
        PHASES.indexOf('night'),
    );
    const settled = settleDueContractorBookings(sprayed.state, night);
    expect(
      settled.notices.some(
        (notice) =>
          notice.id.includes(bookingId) &&
          notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_FORFEITED',
      ),
    ).toBe(false);
  });

  test('F0 an unbound spray order cannot bind contractor capacity', () => {
    const noRig = withStand(noRigState(), field.id);
    const morning = {
      ...noRig,
      clock: clockAtTick(
        (noRig.clock.yearIndex * 365 + 1) * 4 + PHASES.indexOf('morning'),
      ),
    };
    const attempted = invokeWithCatalog(
      'spray_field',
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1,
      },
      morning,
    );
    expect(['QUEUED', 'NO_CAPABLE_EQUIPMENT']).toContain(attempted.code);
    expect(
      attempted.state.workOrders.some(
        (order) =>
          order.status === 'complete' &&
          order.effectData?.kind === 'spray_field',
      ),
    ).toBe(false);
  });

  test('F1 immediate contractor spray shares the spray_field threshold gate', () => {
    const planted: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-CS-HERB',
          productId: 'herbicide-broadleaf',
          quantity: 1_000,
          unit: 'L',
          valueCents: 100_000,
        },
      ],
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              cropStand: {
                cropId: 'corn',
                plantingYear: 0,
                plantingDay: 1,
                stage: 'vegetative',
                gddAccrued: 200,
                gddTarget: 1200,
                baseTempC: 10,
              } as never,
            }
          : candidate,
      ),
    };
    const morning = {
      ...planted,
      clock: clockAtTick(
        (planted.clock.yearIndex * 365 + 2) * 4 + PHASES.indexOf('morning'),
      ),
    };
    const immediate = invokeWithCatalog(
      'hire_contractor',
      {
        service: 'spraying',
        fieldId: field.id,
        acres: 10,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
      morning,
    );
    const booked = invokeWithCatalog(
      'spray_field',
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1,
      },
      morning,
    );
    expect(immediate.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(immediate.code).toBe(booked.code);
    expect(dataOf(immediate)['code']).toBe('SCOUT_REQUIRED');
  });

  test('F3 booked spraying alerts with spray_field and exposes nextAvailableWeek', () => {
    const clock = sprayClock();
    const item: ScheduledItemState = { ...dueSprayBooking(), dueDay: 100 };
    const observed = buildObservation(
      { ...base, clock, scheduled: [item] },
      {
        seed: 'contractors-custom-spraying',
      },
    );
    const contractor = observed.contractor as {
      readonly bookings: readonly {
        readonly enablingTool: string | null;
        readonly nextEnablingTool: string | null;
      }[];
      readonly quotes?: {
        readonly spraying: { readonly nextAvailableWeek: number | null };
      };
    };
    expect(contractor.bookings[0]?.enablingTool).toBe('spray_field');
    expect(contractor.bookings[0]?.nextEnablingTool).toBe('spray_field');
    const alert = observed.alerts.find(
      (candidate) => candidate.id === `contractor:spraying:${item.id}`,
    );
    expect(alert?.enablingTool).toBe('spray_field');
    expect(contractor.quotes?.spraying.nextAvailableWeek).not.toBeUndefined();
    const applied = buildObservation(
      {
        ...base,
        clock,
        scheduled: [item],
        workOrders: [...base.workOrders, boundOrderFor(item)],
      },
      { seed: 'contractors-custom-spraying' },
    );
    expect(
      applied.alerts.some(
        (candidate) => candidate.id === `contractor:spraying:${item.id}`,
      ),
    ).toBe(false);
  });

  test('F4 spray_field rejects unknown or cross-field booking ids before consuming stock', () => {
    const state = noRigState();
    const stockBefore =
      state.inventory.find((lot) => lot.id === 'L-CS-HERB')?.quantity ?? 0;
    const typo = invokeWithCatalog(
      'spray_field',
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1,
        bookingId: 'NOT-A-REAL-BOOKING',
      },
      state,
    );
    expect(typo.code).toBe('UNKNOWN_BOOKING');
    expect(
      typo.state.inventory.find((lot) => lot.id === 'L-CS-HERB')?.quantity ?? 0,
    ).toBe(stockBefore);
    expect(typo.state.workOrders.length).toBe(state.workOrders.length);
    const otherField = base.fields.find(
      (candidate) =>
        candidate.id !== field.id && candidate.energyUse === undefined,
    );
    if (otherField !== undefined) {
      const booked = invoke(
        'hire_contractor',
        {
          service: 'spraying',
          fieldId: otherField.id,
          acres: 10,
          bookOnly: true,
          startDay: state.clock.day + 2,
        },
        state,
      );
      if (booked.code === 'OK') {
        const crossed = invokeWithCatalog(
          'spray_field',
          {
            fieldId: field.id,
            productId: 'herbicide-broadleaf',
            rateLPerAc: 1,
            bookingId: String(dataOf(booked)['bookingId']),
          },
          booked.state,
        );
        expect(crossed.code).toBe('UNKNOWN_BOOKING');
        expect(crossed.state.scheduled.length).toBe(
          booked.state.scheduled.length,
        );
      }
    }
  });

  test('F8 humidity and leaf-wetness conditions cut as label reasons', () => {
    const rawLabel = CROP_PROTECTION_LABELS['herbicide-broadleaf'];
    if (rawLabel === undefined) throw new Error('missing label');
    const label = protectionProductLabel('herbicide-broadleaf', rawLabel);
    const baseConditions: ApplicationConditions = {
      windMph: 2,
      hoursSinceRain: 24,
      temperatureF: 70,
      day: 10,
      rateLbPerAcre: 1,
      cropId: 'corn',
    };
    expect(
      applicationViolationReasons(label, {
        ...baseConditions,
        relativeHumidityPct: 98,
      }),
    ).toContain('HUMIDITY_HIGH');
    expect(
      applicationViolationReasons(label, {
        ...baseConditions,
        leafWetnessHours: 8,
      }),
    ).toContain('LEAF_WET');
    const check = checkApplicationLabel(label, {
      ...baseConditions,
      relativeHumidityPct: 98,
    });
    expect(check.allowed).toBe(false);
    expect(check.reason).toBe('HUMIDITY_HIGH');
  });

  test('F9 hire_contractor schema accepts handler-read override and combine keys', () => {
    const tool = findTool('hire_contractor');
    if (tool === undefined) throw new Error('missing hire_contractor');
    expect(
      validateToolArgs(tool, {
        service: 'spraying',
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        expiredStockOverride: true,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        service: 'combine_harvest',
        fieldId: field.id,
        headerId: 'corn_header_8row',
        cylinderConcaveMm: 10,
        fanRpm: 700,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        service: 'spraying',
        fieldId: field.id,
        not_an_argument: 1,
      }).ok,
    ).toBe(false);
  });

  test('F10 a spraying booking with an in-flight spray_field defers instead of forfeiting', () => {
    const item = dueSprayBooking();
    const clock = sprayClock();
    const pending = { ...boundOrderFor(item), status: 'queued' as const };
    const state: FarmState = {
      ...base,
      clock,
      scheduled: [item],
      workOrders: [...base.workOrders, pending],
    };
    const deferred = settleDueContractorBookings(state, clock);
    expect(deferred.finance.cashCents).toBe(state.finance.cashCents);
    expect(
      deferred.scheduled.find((entry) => entry.id === item.id)?.dueDay,
    ).toBe(101);
    expect(
      deferred.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_AWAITING_ENABLEMENT' &&
          notice.message.includes('spray_field'),
      ),
    ).toBe(true);
    const completed: FarmState = {
      ...deferred,
      workOrders: deferred.workOrders.map((order) =>
        order.id === pending.id
          ? { ...order, status: 'complete' as const }
          : order,
      ),
    };
    const nextNight = clockAtTick(
      (base.clock.yearIndex * 365 + 101 - 1) * 4 + PHASES.indexOf('night'),
    );
    const settled = settleDueContractorBookings(completed, nextNight);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
    expect(settled.finance.cashCents).toBe(state.finance.cashCents - 4_000);
  });

  test('F11 nextAvailableWeek fits the requested field crew-days', () => {
    const poolCrewDays = contractorWeekQuote(
      'contractors-custom-spraying',
      'spraying',
      0,
      base.clock.yearIndex,
    ).poolCrewDays;
    const years = base.clock.yearIndex;
    const markerDays = Math.max(0, poolCrewDays - 5);
    const constrained: FarmState = {
      ...base,
      programsState: {
        ...(base.programsState ?? { applications: [] }),
        funds: {
          ...(base.programsState?.funds ?? {}),
          [`hire_contractor_crew:${years}:0:spraying`]: markerDays,
        },
      },
    };
    const view = contractorMarketView(
      constrained,
      'contractors-custom-spraying',
      8,
      { fieldId: field.id },
    );
    const row = view.rows.find((candidate) => candidate.service === 'spraying');
    const required = Math.max(1, Math.ceil(field.acres / 10));
    expect(row?.weeks[0]?.availableCrewDays ?? 0).toBeLessThan(required);
    expect(row?.weeks[0]?.availableCrewDays ?? 0).toBeGreaterThanOrEqual(1);
    expect(row?.nextAvailableWeek).toBe(view.firstWeek + 1);
  });

  test('F5/F6 observation and shared-market spraying quotes agree with get_contractor_market', () => {
    const observed = buildObservation(base, {
      seed: 'contractors-custom-spraying',
      catalog,
    });
    const contractor = observed.contractor as {
      readonly quotes?: {
        readonly spraying: {
          readonly weeks: readonly {
            readonly remainingCapacityPct: number;
            readonly quotedRateCents: number;
            readonly availableCrewDays: number;
          }[];
        };
      };
    };
    const market = dataOf(invoke('get_contractor_market', {}, base));
    const marketQuotes = market['quotes'] as readonly {
      readonly service: string;
      readonly weeks: readonly {
        readonly remainingCapacityPct: number;
        readonly quotedRateCents: number;
        readonly availableCrewDays: number;
      }[];
    }[];
    const sprayingMarket = marketQuotes.find(
      (row) => row.service === 'spraying',
    );
    expect(contractor.quotes?.spraying.weeks[0]?.remainingCapacityPct).toBe(
      sprayingMarket?.weeks[0]?.remainingCapacityPct,
    );
    expect(contractor.quotes?.spraying.weeks[0]?.quotedRateCents).toBe(
      sprayingMarket?.weeks[0]?.quotedRateCents,
    );
    expect(contractor.quotes?.spraying.weeks[0]?.availableCrewDays).toBe(
      sprayingMarket?.weeks[0]?.availableCrewDays,
    );
    const shared = dataOf(invoke('get_shared_market', {}, base));
    const sharedCapacity = shared['contractorCapacity'] as readonly {
      readonly service: string;
      readonly remainingCapacityPct: number;
      readonly quotedRateCents: number;
      readonly availableCrewDays: number;
    }[];
    const sharedSpraying = sharedCapacity.find(
      (row) => row.service === 'spraying',
    );
    expect(sharedSpraying?.remainingCapacityPct).toBe(
      sprayingMarket?.weeks[0]?.remainingCapacityPct,
    );
    expect(sharedSpraying?.quotedRateCents).toBe(
      sprayingMarket?.weeks[0]?.quotedRateCents,
    );
    expect(sharedSpraying?.availableCrewDays).toBe(
      sprayingMarket?.weeks[0]?.availableCrewDays,
    );
  });
});
