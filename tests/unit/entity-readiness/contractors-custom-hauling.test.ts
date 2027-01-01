/** Acceptance regressions for the custom-hauling entity-readiness fixes (CH-01..CH-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { axleLimitLb } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { contractorRate } from '../../../src/farmbench/engine/commercial-helpers.ts';
import {
  bookContractor,
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorContext,
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { calendarMonthForCropYearDay } from '../../../src/farmbench/engine/manure-management.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { PROFIT_OPPORTUNITIES } from '../../../src/farmbench/engine/profit-opportunities.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { scoreFarmRun } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-hauling]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-custom-hauling';

/** Fresh state; tests never share mutable state. */
function starter(): FarmState {
  return buildStartingState(catalog);
}

/** Looks up a registered tool or fails loudly. */
function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found;
}

/** Invokes hire_contractor for the first field. */
function hire(
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  return tool('hire_contractor').invoke(
    state,
    { service: 'hauling', fieldId: state.fields[0]?.id, ...args },
    { catalog, seed: SEED },
  );
}

/** Data payload shared by the hire, market and cancellation tools. */
interface HaulResultData {
  readonly [key: string]: unknown;
  readonly field?: string;
  readonly acres?: number;
  readonly lockedCostCents?: number;
  readonly quotedRatePerAcre?: number;
  readonly ratePerAcre?: number;
  readonly recordedOnly?: boolean;
  readonly penaltyCents?: number;
  readonly cancellationPenaltyCents?: number;
  readonly contractorSource?: string;
  readonly contractorCapacity?: readonly unknown[];
  readonly firstWeek?: number;
  readonly quotes?: readonly {
    readonly service: string;
    readonly weeks: readonly {
      readonly remainingCapacityPct: number;
      readonly quotedRateCents: number;
    }[];
    readonly nextWeekWithCapacity: number | null;
  }[];
}

/** Reads a successful result's data payload. */
function dataOf(result: ToolInvocationResult): HaulResultData {
  const data = result.data as HaulResultData | undefined;
  if (data === undefined) throw new Error('result has no data');
  return data;
}

/** Finds the contractor booking created by a hire, or fails loudly. */
function bookingOf(state: FarmState): ScheduledItemState {
  const item = state.scheduled.find(
    (candidate) => candidate.kind === 'contractor_booking',
  );
  if (item === undefined) throw new Error('no contractor booking');
  return item;
}

/** Books a future hauling window due on `day`. */
function booked(day = 5): ToolInvocationResult {
  const result = hire(starter(), { startDay: day, bookOnly: true });
  expect(result.code).toBe('OK');
  return result;
}

/** Settles a booking on its due day through the Night system. */
function settle(state: FarmState, day = 5): FarmState {
  return settleDueContractorBookings(
    state,
    { ...state.clock, day, phase: 'night' },
    SEED,
  );
}

describe('CH-01 / CH-02 — whole acres and cents-per-acre pricing', () => {
  test('fractional acres are rejected without persisting a booking', () => {
    const before = starter();
    const result = hire(before, {
      acres: 10.5,
      startDay: 11,
      bookOnly: true,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result).field).toBe('acres');
    expect(
      result.state.scheduled.filter((i) => i.kind === 'contractor_booking'),
    ).toHaveLength(0);
  });

  test('integer booking settles once with an integer ledger amount', () => {
    const result = hire(starter(), { acres: 10, startDay: 5, bookOnly: true });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(Number.isSafeInteger(data.lockedCostCents)).toBe(true);
    const settled = settle(result.state);
    expect(
      settled.notices.some((n) => n.code === 'CONTRACTOR_BOOKING_SETTLED'),
    ).toBe(true);
    expect(accountBalanceCents(settled.ledger, 'cash')).toBe(
      settled.finance.cashCents,
    );
  });

  test('default quote is the same cents-per-acre rate that is charged', () => {
    const result = booked();
    const data = dataOf(result);
    expect(data.quotedRatePerAcre).toBe(700);
    expect(data.lockedCostCents).toBe(
      (data.ratePerAcre as number) * (data.acres as number),
    );
    expect(tool('hire_contractor').description).toContain('cents per acre');
  });

  test('an offered rate below the published quote is rejected', () => {
    const before = starter();
    const result = hire(before, {
      startDay: 5,
      bookOnly: true,
      rateCentsPerAcre: 69,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result).quotedRatePerAcre).toBeGreaterThan(69);
    expect(before.scheduled).toHaveLength(result.state.scheduled.length);
  });
});

describe('CH-03 / CH-07 — standing and booked liability', () => {
  test('Night settlement honours standing exactly once', () => {
    const result = booked();
    const before = getCounterpartyReputation(result.state, 'contractor').score;
    const settled = settle(result.state);
    expect(getCounterpartyReputation(settled, 'contractor').score).toBe(
      before + 2,
    );
    const again = settle(settled);
    expect(getCounterpartyReputation(again, 'contractor').score).toBe(
      before + 2,
    );
  });

  test('cancellation forfeits standing and posts no +2 later', () => {
    const result = booked();
    const before = getCounterpartyReputation(result.state, 'contractor').score;
    const cancelled = tool('cancel_contractor_booking').invoke(result.state, {
      bookingId: bookingOf(result.state).id,
    });
    expect(cancelled.code).toBe('OK');
    expect(getCounterpartyReputation(cancelled.state, 'contractor').score).toBe(
      before - 3,
    );
    expect(
      getCounterpartyReputation(settle(cancelled.state), 'contractor').score,
    ).toBe(before - 3);
  });

  test('pending booked cost is a NAV liability until settlement', () => {
    const before = starter();
    const result = booked();
    const locked = dataOf(result).lockedCostCents as number;
    const navBefore = scoreFarmRun(before, before).terminal.total;
    const navBooked = scoreFarmRun(result.state, result.state).terminal.total;
    expect(navBefore - navBooked).toBe(locked);
    const settled = settle(result.state);
    expect(scoreFarmRun(settled, settled).terminal.total).toBe(navBooked);
    expect(settled.scheduled.some((i) => i.kind === 'contractor_booking')).toBe(
      false,
    );
  });
});

describe('CH-04 / CH-13 — recorded-only disclosure and persistence', () => {
  test('tool and observation disclose recordedOnly and the delivery path', () => {
    const result = booked();
    expect(dataOf(result).recordedOnly).toBe(true);
    expect(tool('hire_contractor').description).toContain('schedule_delivery');
    const observation = buildObservation(result.state);
    const booking = observation.contractor.bookings[0] as
      | Record<string, unknown>
      | undefined;
    expect(booking?.['recordedOnly']).toBe(true);
    expect(booking?.['service']).toBe('hauling');
  });

  test('settlement notice names the real delivery tools for hauling', () => {
    const notice = settle(booked().state).notices.find(
      (n) => n.code === 'CONTRACTOR_BOOKING_SETTLED',
    );
    expect(notice?.message).toContain('scheduleHaul');
    expect(notice?.message).toContain('no grain moved');
  });

  test('opportunity no longer claims field work for a recorded booking', () => {
    const opportunity = PROFIT_OPPORTUNITIES.find(
      (entry) => entry.id === 'custom_capacity',
    );
    expect(opportunity?.label).not.toContain('field work');
    expect(opportunity?.label).toContain('no grain movement');
  });

  test('effect kind is persisted and a recorded booking moves no grain', () => {
    const base = starter();
    const mature: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: {
                cropId: 'corn',
                stage: 'mature',
                plantedDay: 1,
                acres: field.acres,
                population: 30000,
              } as never,
            }
          : field,
      ),
    };
    const result = hire(mature, { startDay: 5, bookOnly: true });
    expect(result.code).toBe('OK');
    const item = bookingOf(result.state);
    expect(item.effectKind).toBe('recorded_only');
    expect(item.acres).toBeGreaterThan(0);
    expect(item.weekIndex).toBeGreaterThanOrEqual(0);
    const settled = settle(result.state);
    expect(settled.fields[0]?.cropStand?.stage).toBe('mature');

    const other = starter();
    const fieldWork = tool('hire_contractor').invoke(
      other,
      {
        service: 'till',
        fieldId: other.fields[0]?.id,
        startDay: 5,
        bookOnly: true,
      },
      { catalog, seed: SEED },
    );
    expect(fieldWork.code).toBe('OK');
    expect(bookingOf(fieldWork.state).effectKind).toBe('field_effect');
  });
});

describe('CH-05 / CH-09 — adjusted capacity and published ceiling', () => {
  test('booking scan skips weeks whose reputation-adjusted capacity is short', () => {
    const result = bookContractor({
      seed: SEED,
      service: 'hauling',
      weekIndex: 31,
      crewDays: 20,
      contractorScore: 0,
      yearIndex: 0,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.nextAvailableWeek).not.toBeNull();
    const week = result.nextAvailableWeek ?? 0;
    const quote = contractorWeekQuote(SEED, 'hauling', week, 0);
    const adjusted = contractorAdjustedRemainingPct(quote, {
      contractorScore: 0,
    });
    expect(
      Math.floor((adjusted / 100) * quote.poolCrewDays),
    ).toBeGreaterThanOrEqual(20);
  });

  test('market view reports the same adjusted capacity as booking', () => {
    const state = starter();
    const result = tool('get_contractor_market').invoke(
      state,
      {},
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const quotes = data.quotes ?? [];
    const hauling = quotes.find((entry) => entry.service === 'hauling');
    expect(hauling).toBeDefined();
    const week = hauling?.weeks[0];
    if (week === undefined) throw new Error('missing first market week');
    const raw = contractorWeekQuote(
      SEED,
      'hauling',
      data.firstWeek as number,
      0,
    );
    expect(week.remainingCapacityPct).toBe(
      contractorAdjustedRemainingPct(raw, { contractorScore: 50 }),
    );
    expect(week.quotedRateCents).toBeGreaterThan(0);
  });

  test('contractorRate honours the published ceiling constant', () => {
    const ceiling = 700 * CONTRACTOR_RATE_CEILING_MULTIPLE;
    expect(contractorRate(700, 0.01)).toBe(ceiling);
    expect(contractorRate(700, 20)).toBeLessThanOrEqual(ceiling);
  });
});

describe('CH-06 / CH-08 / CH-10 — discovery, phase and schema', () => {
  test('shared market and competitors agree on contractor source', () => {
    const base = starter();
    const withoutArena = tool('get_shared_market').invoke(
      base,
      {},
      { catalog, seed: SEED },
    );
    const competitors = tool('get_competitors').invoke(
      base,
      {},
      { catalog, seed: SEED },
    );
    expect(dataOf(withoutArena).contractorSource).toBe(
      dataOf(competitors).contractorSource,
    );
    expect(dataOf(withoutArena).contractorSource).toBe(
      'seeded_regional_market',
    );
    expect(
      (dataOf(withoutArena).contractorCapacity as readonly unknown[]).some(
        (row) => (row as { service: string }).service === 'hauling',
      ),
    ).toBe(true);

    const withArena: FarmState = {
      ...base,
      competitors: {
        ...(base.competitors as object),
        competitors: [{ id: 'NPC-1', name: 'NPC', acres: 100 }],
      },
    } as FarmState;
    expect(
      dataOf(
        tool('get_shared_market').invoke(
          withArena,
          {},
          { catalog, seed: SEED },
        ),
      ).contractorSource,
    ).toBe('npc_arena');
  });

  test('dispatcher rejects a phase-exclusive tool at Night without mutation', async () => {
    const run = await createRun({ seed: `${SEED}-phase` });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { ...run.state.clock, phase: 'night' },
      },
    });
    const scheduledBefore = JSON.stringify(session.run.state.scheduled);
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'hire_contractor', {
      service: 'hauling',
      fieldId: session.run.state.fields[0]?.id,
      startDay: 20,
      bookOnly: true,
    });
    expect(result.code).toBe('PHASE_NOT_ALLOWED');
    expect(result.data).toMatchObject({
      tool: 'hire_contractor',
      phase: 'night',
      declaredPhase: 'M/A/E',
      enablingTool: 'advance_one_day',
    });
    expect(JSON.stringify(session.run.state.scheduled)).toBe(scheduledBefore);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  }, 180_000);

  test('booking_id alias is in the closed schema and works at the handler', () => {
    const properties = (
      tool('cancel_contractor_booking').inputSchema as {
        properties?: Record<string, unknown>;
      }
    ).properties;
    expect(properties?.['booking_id']).toBeDefined();
    const booking = booked();
    const id = bookingOf(booking.state).id;
    const cancelled = tool('cancel_contractor_booking').invoke(booking.state, {
      booking_id: id,
    });
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled).penaltyCents).toBe(
      CONTRACTOR_CANCELLATION_PCT * (dataOf(booking).lockedCostCents as number),
    );
    for (const key of ['bookingId', 'booking_id']) {
      const unknown = tool('cancel_contractor_booking').invoke(booking.state, {
        [key]: 'CONTRACTOR-hauling-999-1',
      });
      expect(unknown.code).toBe('UNKNOWN_BOOKING');
      expect(unknown.state).toBe(booking.state);
    }
  });
});

describe('CH-11 / CH-12 — penalty consistency and delivery axle gate', () => {
  test('advertised penalty equals the enforced cancellation penalty', () => {
    const booking = booked();
    const advertised = dataOf(booking).cancellationPenaltyCents as number;
    const cancelled = tool('cancel_contractor_booking').invoke(booking.state, {
      bookingId: bookingOf(booking.state).id,
    });
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled).penaltyCents).toBe(advertised);
  });

  test('over-axle spring delivery is blocked; a light load still activates', () => {
    const base = starter();
    const month = calendarMonthForCropYearDay(base.clock.day);
    expect(axleLimitLb(month)).not.toBeNull();
    const makeOrder = (bushels: number): WorkOrderState =>
      ({
        id: 'WO-TEST-HAUL',
        operation: 'haul',
        fieldId: base.fields[0]?.id,
        acres: 10,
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
          kind: 'haul_grain',
          lotId: 'LOT-X',
          bushels,
          dest: 'elevator',
        },
      }) as unknown as WorkOrderState;

    const args = {
      id: 'WO-TEST-HAUL',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    };
    const heavy = activateOperationWorkOrder(
      { ...base, workOrders: [makeOrder(1000)] },
      args,
      undefined,
      catalog,
    );
    expect(heavy.code).toBe('AXLE_FROST_LIMIT');
    expect(JSON.stringify(heavy.data)).toContain('lighter loads');

    const light = activateOperationWorkOrder(
      { ...base, workOrders: [makeOrder(100)] },
      args,
      undefined,
      catalog,
    );
    expect(light.code).toBe('OK');

    const hireResult = hire(base, { startDay: 5, bookOnly: true });
    expect(hireResult.code).toBe('OK');
  });
});

describe('CH-23..CH-28 — capacity, horizon, alerting, recorded-only and invariants', () => {
  test('booking gate enforces the published NPC-arena capacity', async () => {
    const run = await createRun({ seed: `${SEED}-arena`, catalog });
    const state = run.state;
    const quote = contractorWeekQuote(
      SEED,
      'hauling',
      0,
      state.clock.yearIndex,
    );
    const context = contractorContext(state, 'hauling', 0);
    const published = contractorAvailableCrewDays(quote, context);
    expect(context.npcBookedSharePct).toBeGreaterThan(0);
    if (context.npcBookedSharePct === 0) return;
    const over = bookContractor({
      seed: SEED,
      service: 'hauling',
      weekIndex: 0,
      crewDays: published + 1,
      yearIndex: state.clock.yearIndex,
      ...context,
    });
    expect(over.ok).toBe(false);
    const exact = bookContractor({
      seed: SEED,
      service: 'hauling',
      weekIndex: 0,
      crewDays: published,
      yearIndex: state.clock.yearIndex,
      ...context,
    });
    expect(exact.ok).toBe(true);
  });

  test('advertised market quote equals the charged booking rate after standing moves', () => {
    const first = hire(starter(), {
      fieldId: starter().fields[0]?.id,
      acres: 10,
    });
    expect(first.code).toBe('OK');
    const market = tool('get_contractor_market').invoke(
      first.state,
      {},
      { catalog, seed: SEED },
    );
    expect(market.code).toBe('OK');
    const quotes = dataOf(market).quotes ?? [];
    const hauling = quotes.find((entry) => entry.service === 'hauling');
    const advertised = hauling?.weeks[0]?.quotedRateCents;
    const booked = tool('hire_contractor').invoke(
      first.state,
      {
        service: 'hauling',
        fieldId: first.state.fields[0]?.id,
        startDay: 5,
        bookOnly: true,
      },
      { catalog, seed: SEED },
    );
    expect(booked.code).toBe('OK');
    expect(dataOf(booked).ratePerAcre).toBe(advertised);
  });

  test('shared market and contractor market agree on all eight hauling weeks', () => {
    const state = starter();
    const market = dataOf(
      tool('get_contractor_market').invoke(state, {}, { catalog, seed: SEED }),
    );
    const shared = dataOf(
      tool('get_shared_market').invoke(
        state,
        { service: 'hauling' },
        { catalog, seed: SEED },
      ),
    );
    const hauling = (market.quotes ?? []).find(
      (entry) => entry.service === 'hauling',
    );
    expect(hauling).toBeDefined();
    for (let index = 0; index < 8; index += 1) {
      const expected = hauling?.weeks[index];
      const actual = (shared.contractor as Record<string, unknown>)
        .weeks as readonly Record<string, unknown>[];
      expect(actual[index]?.['remainingCapacityPct']).toBe(
        expected?.remainingCapacityPct,
      );
      expect(actual[index]?.['quotedRateCents']).toBe(
        expected?.quotedRateCents,
      );
    }
  });

  test('observation booking capacity matches the observation market quote', () => {
    const result = booked(3);
    const observation = buildObservation(result.state);
    const booking = observation.contractor.bookings[0] as
      | Record<string, unknown>
      | undefined;
    const quotes = observation.contractor.quotes?.hauling?.weeks ?? [];
    const weekIndex = booking?.['weekIndex'] as number;
    const marketWeek = quotes.find(
      (week) => (week as { weekIndex: number }).weekIndex === weekIndex,
    ) as { remainingCapacityPct: number } | undefined;
    expect(booking?.['remainingCapacityPct']).toBe(
      marketWeek?.remainingCapacityPct,
    );
  });

  test('an endDay past the booking horizon is refused without scheduling', () => {
    const state = starter();
    const before = state.scheduled.length;
    const result = hire(state, {
      startDay: 8,
      endDay: 120,
      acres: 40,
      bookOnly: true,
    });
    expect(result.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(dataOf(result).horizonEndWeek).toBe(9);
    expect(result.state.scheduled.length).toBe(before);
    const inside = hire(state, {
      startDay: 8,
      endDay: 15,
      acres: 40,
      bookOnly: true,
    });
    expect(inside.code).toBe('OK');
  });

  test('a hauling booking raises an alert naming delivery tools and penalty', () => {
    const result = booked(5);
    const id = bookingOf(result.state).id;
    const observation = buildObservation(result.state);
    const alert = observation.alerts.find(
      (candidate) => candidate.id === `contractor:hauling:${id}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('haul_load');
    expect(alert?.message).toContain('haul_load');
    expect(alert?.message).toContain('schedule_delivery');
    expect(alert?.message).toContain('25%');
    const cancelled = tool('cancel_contractor_booking').invoke(result.state, {
      bookingId: id,
    });
    expect(cancelled.code).toBe('OK');
    const after = buildObservation(cancelled.state);
    expect(
      after.alerts.some(
        (candidate) => candidate.id === `contractor:hauling:${id}`,
      ),
    ).toBe(false);
  });

  test('an immediate recorded-only hauling hire needs no grain lot', () => {
    const state = starter();
    const tickets = state.elevator?.tickets ?? 0;
    const inventoryBefore = JSON.stringify(state.inventory);
    const postings = state.ledger.postings.length;
    const result = hire(state, { acres: 10 });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data.recordedOnly).toBe(true);
    expect(data.nextEnablingTool).toBe('haul_load');
    expect(JSON.stringify(result.state.inventory)).toBe(inventoryBefore);
    expect(result.state.elevator?.tickets ?? 0).toBe(tickets);
    expect(result.state.ledger.postings.length - postings).toBe(1);
  });

  test('a supplied lot on a recorded-only hire still moves nothing', () => {
    const base = starter();
    const lot = {
      id: 'L-RECORDED-HAUL',
      productId: 'corn',
      quantity: 500,
      unit: 'bu',
      valueCents: 50_000,
    };
    const state: FarmState = { ...base, inventory: [...base.inventory, lot] };
    const result = hire(state, {
      acres: 10,
      lotId: lot.id,
      bushels: 400,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.inventory.find((row) => row.id === lot.id)?.quantity,
    ).toBe(500);
    expect(result.state.inventory.some((row) => row.id.endsWith('-ELEV'))).toBe(
      false,
    );
  });

  test('late-year quote scan normalizes week 52 to next year week 0', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 360 },
    };
    const market = dataOf(
      tool('get_contractor_market').invoke(state, {}, { catalog, seed: SEED }),
    );
    const quotes = market.quotes ?? [];
    const hauling = quotes.find((entry) => entry.service === 'hauling');
    expect(hauling).toBeDefined();
    const scanned = hauling?.weeks[1];
    const explicit = contractorWeekQuote(SEED, 'hauling', 0, 1);
    expect(scanned?.poolCrewDays).toBe(explicit.poolCrewDays);
    expect(scanned?.remainingCapacityPct).toBe(explicit.remainingCapacityPct);
  });

  test('invariants reject malformed contractor booking windows', () => {
    const result = booked(5);
    const item = bookingOf(result.state);
    const spec = item.contractorSpec as Record<string, unknown>;
    const badEnd: FarmState = {
      ...result.state,
      scheduled: result.state.scheduled.map((candidate) =>
        candidate.id === item.id
          ? {
              ...candidate,
              contractorSpec: { ...spec, endDay: 2 },
            }
          : candidate,
      ),
    };
    expect(() => assertStateInvariants(badEnd)).toThrow();
    const badWeek: FarmState = {
      ...result.state,
      scheduled: result.state.scheduled.map((candidate) =>
        candidate.id === item.id
          ? {
              ...candidate,
              contractorSpec: { ...spec, weekIndex: 20 },
            }
          : candidate,
      ),
    };
    expect(() => assertStateInvariants(badWeek)).toThrow();
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });
});
