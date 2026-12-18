/** Acceptance regressions for the custom-spraying contractor entity-readiness fixes (CS-01..CS-10). */
import { describe, expect, test } from 'bun:test';
import { sharedAjv } from '../../../src/farmbench/catalog/validate.ts';
import {
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  contractorRate,
} from '../../../src/farmbench/engine/commercial-helpers.ts';
import { competitorArenaSummary } from '../../../src/farmbench/engine/competitor-arena.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  contractorBookingWorkOrder,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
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
      state,
    );
    expect(cancelled.code).toBe('OK');
    expect(scoreOf(cancelled.state)).toBe(scoreOf(state) - 3);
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
    expect(contractor.quotes?.spraying.weeks.length).toBe(8);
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
