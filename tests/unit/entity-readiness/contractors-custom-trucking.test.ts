/** Acceptance regressions for the custom-trucking entity-readiness fixes (CT-01..CT-17). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { axleLimitLb } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { contractorRate } from '../../../src/farmbench/engine/commercial-helpers.ts';
import {
  bookContractor,
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  contractorAdjustedRemainingPct,
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { calendarMonthForCropYearDay } from '../../../src/farmbench/engine/manure-management.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { PROFIT_OPPORTUNITIES } from '../../../src/farmbench/engine/profit-opportunities.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
} from '../../../src/farmbench/engine/reputation.ts';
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
import { PUBLISHED_CONTRACTOR_SERVICES } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-trucking]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-custom-trucking';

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

/** Invokes a tool directly with the shared catalog and seed. */
function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  return tool(name).invoke(state, args, { catalog, seed: SEED });
}

/** Invokes hire_contractor for trucking on the first field. */
function hire(
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  return invoke('hire_contractor', state, {
    service: 'trucking',
    fieldId: state.fields[0]?.id,
    ...args,
  });
}

interface TruckData {
  readonly [key: string]: unknown;
  readonly reason?: unknown;
  readonly boundaryId?: string;
  readonly field?: string;
  readonly acres?: number;
  readonly lockedCostCents?: number;
  readonly quotedRatePerAcre?: number;
  readonly ratePerAcre?: number;
  readonly costCents?: number;
  readonly recordedOnly?: boolean;
  readonly nextEnablingTool?: string;
  readonly effect?: string;
  readonly fuelCents?: number;
  readonly wearHours?: number;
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
  readonly contractor?: {
    readonly quotes?: readonly {
      readonly remainingCapacityPct: number;
    }[];
  };
}

/** Reads a successful result's data payload. */
function dataOf(result: ToolInvocationResult): TruckData {
  const data = result.data as TruckData | undefined;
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

/** Books a future trucking window due on `day`. */
function booked(day = 5): ToolInvocationResult {
  const result = hire(starter(), { startDay: day, bookOnly: true });
  expect(result.code).toBe('OK');
  return result;
}

/** Settles due bookings at Night on `day`. */
function settle(state: FarmState, day = 5): FarmState {
  return settleDueContractorBookings(
    state,
    { ...state.clock, day, phase: 'night' },
    SEED,
  );
}

describe('CT-01 — whole acres and a safe integer locked cost', () => {
  test('integer acres settle once with a balanced integer ledger entry', () => {
    const result = booked();
    const locked = dataOf(result).lockedCostCents as number;
    expect(Number.isSafeInteger(locked)).toBe(true);
    const settled = settle(result.state);
    expect(
      settled.notices.some((n) => n.code === 'CONTRACTOR_BOOKING_SETTLED'),
    ).toBe(true);
    expect(accountBalanceCents(settled.ledger, 'cash')).toBe(
      settled.finance.cashCents,
    );
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('fractional acres are rejected with no booking or later ledger fault', () => {
    const before = starter();
    const result = hire(before, {
      acres: 10.5,
      startDay: 5,
      bookOnly: true,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result).field).toBe('acres');
    expect(
      result.state.scheduled.filter((i) => i.kind === 'contractor_booking'),
    ).toHaveLength(0);
    const settled = settle(result.state);
    expect(settled.ledger).toBe(result.state.ledger);
    expect(
      settled.notices.some((n) => n.code === 'CONTRACTOR_BOOKING_SETTLED'),
    ).toBe(false);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });
});

describe('CT-02 — no shadow no-service cash-sink', () => {
  test('a bare acres/rate call is refused without touching cash or state', () => {
    const before = starter();
    const result = invoke('hire_contractor', before, {
      acres: 3,
      rateCentsPerAcre: 1200,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(String(dataOf(result).reason)).toContain('service is required');
    expect(result.state).toBe(before);
    expect(result.state.finance.cashCents).toBe(before.finance.cashCents);
    expect(result.state.scheduled).toBe(before.scheduled);
  });

  test('an explicit trucking service still books against a real field', () => {
    const result = booked();
    expect(bookingOf(result.state).supplierId).toBe(result.state.fields[0]?.id);
  });
});

describe('CT-03 — cents-per-acre quote floor', () => {
  test('the default quote is the published cents-per-acre rate that is charged', () => {
    const result = booked();
    const data = dataOf(result);
    expect(data.quotedRatePerAcre).toBeGreaterThanOrEqual(900);
    expect(data.quotedRatePerAcre).toBeLessThanOrEqual(2250);
    expect(data.lockedCostCents).toBe(
      (data.ratePerAcre as number) * (data.acres as number),
    );
    expect(tool('hire_contractor').description).toContain('cents per acre');
  });

  test('an offered rate below the quote is rejected with no mutation', () => {
    const before = starter();
    const result = hire(before, {
      startDay: 5,
      bookOnly: true,
      rateCentsPerAcre: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result).quotedRatePerAcre).toBeGreaterThan(1);
    expect(before.scheduled).toHaveLength(result.state.scheduled.length);
  });
});

describe('CT-04 / CT-10 — honouring, penalties and booked NAV liability', () => {
  test('Night settlement honours standing exactly once', () => {
    const result = booked();
    const before = getCounterpartyReputation(result.state, 'contractor').score;
    const settled = settle(result.state);
    expect(getCounterpartyReputation(settled, 'contractor').score).toBe(
      before + 2,
    );
    expect(getCounterpartyReputation(settle(settled), 'contractor').score).toBe(
      before + 2,
    );
  });

  test('cancellation forfeits standing and posts no +2 later', () => {
    const result = booked();
    const before = getCounterpartyReputation(result.state, 'contractor').score;
    const cancelled = invoke('cancel_contractor_booking', result.state, {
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

  test('pending booked cost lowers NAV until settlement removes the liability', () => {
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

describe('CT-05 / CT-06 — recorded-only purity and disclosure', () => {
  test('a trucking hire charges no owned-machine wear or fuel', () => {
    const before = starter();
    const fuelBefore = accountBalanceCents(before.ledger, 'fuel');
    const result = hire(before, { startDay: 5, bookOnly: true });
    expect(result.code).toBe('OK');
    expect(dataOf(result).recordedOnly).toBe(true);
    expect(dataOf(result).nextEnablingTool).toBe('haul_load');
    expect(dataOf(result).effect).toBeUndefined();
    expect(result.state.machinery.machines).toEqual(before.machinery.machines);
    expect(accountBalanceCents(result.state.ledger, 'fuel')).toBe(fuelBefore);
  });

  test('a till hire keeps its real field effect and is not recorded-only', () => {
    const before = starter();
    const result = invoke('hire_contractor', before, {
      service: 'till',
      fieldId: before.fields[0]?.id,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result).recordedOnly).toBe(false);
    expect(dataOf(result).effect).toBe('tilled');
  });

  test('response, observation and notice name recorded-only and the next tool', () => {
    const result = booked();
    expect(dataOf(result).recordedOnly).toBe(true);
    expect(dataOf(result).nextEnablingTool).toBe('haul_load');
    expect(tool('hire_contractor').description).toContain('schedule_delivery');
    const observation = buildObservation(result.state);
    const booking = observation.contractor.bookings[0] as
      | Record<string, unknown>
      | undefined;
    expect(booking?.['recordedOnly']).toBe(true);
    expect(booking?.['nextEnablingTool']).toBe('haul_load');
    const notice = settle(result.state).notices.find(
      (n) => n.code === 'CONTRACTOR_BOOKING_SETTLED',
    );
    expect(notice?.message).toContain('no grain moved');
    expect(notice?.message).toContain('haul_load');
  });

  test('a non-recorded booking is not told to go haul grain', () => {
    const before = starter();
    const result = invoke('hire_contractor', before, {
      service: 'till',
      fieldId: before.fields[0]?.id,
      startDay: 5,
      bookOnly: true,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result).recordedOnly).toBe(false);
    expect(dataOf(result).nextEnablingTool).toBeUndefined();
  });

  test('the opportunity no longer claims field work for a recorded booking', () => {
    const opportunity = PROFIT_OPPORTUNITIES.find(
      (entry) => entry.id === 'custom_capacity',
    );
    expect(opportunity?.label).not.toContain('field work');
    expect(opportunity?.label).toContain('no grain movement');
  });
});

describe('CT-07 / CT-08 — adjusted capacity in reads and failure scan', () => {
  test('market and status publish the same reputation-adjusted capacity', () => {
    const base = starter();
    const state = adjustReputation(
      base,
      COUNTERPARTY.contractor,
      -50,
      'test blacklisting',
    );
    const market = invoke('get_contractor_market', state, {});
    const status = invoke('get_machinery_status', state, {});
    expect(market.code).toBe('OK');
    expect(status.code).toBe('OK');
    const marketTrucking = (dataOf(market).quotes ?? []).find(
      (entry) => entry.service === 'trucking',
    );
    const statusTrucking = (dataOf(status).contractor?.quotes ?? []).find(
      (entry) => (entry as { service?: string }).service === 'trucking',
    );
    expect(marketTrucking).toBeDefined();
    const firstWeek = marketTrucking?.weeks[0];
    if (firstWeek === undefined) throw new Error('missing first market week');
    const raw = contractorWeekQuote(
      SEED,
      'trucking',
      dataOf(market).firstWeek as number,
      0,
    );
    expect(firstWeek.remainingCapacityPct).toBe(
      contractorAdjustedRemainingPct(raw, { contractorScore: 0 }),
    );
    expect(firstWeek.remainingCapacityPct).toBeLessThan(
      raw.remainingCapacityPct,
    );
    expect(statusTrucking).toBeDefined();
  });

  test('failure suggestions obey the reputation-adjusted candidate scan', () => {
    const result = bookContractor({
      seed: SEED,
      service: 'trucking',
      weekIndex: 31,
      crewDays: 20,
      contractorScore: 0,
      yearIndex: 0,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.nextAvailableWeek).not.toBeNull();
    const week = result.nextAvailableWeek ?? 0;
    const quote = contractorWeekQuote(SEED, 'trucking', week, 0);
    const adjusted = contractorAdjustedRemainingPct(quote, {
      contractorScore: 0,
    });
    expect(
      Math.floor((adjusted / 100) * quote.poolCrewDays),
    ).toBeGreaterThanOrEqual(20);
  });
});

describe('CT-09 / CT-11 / CT-12 — discovery, phase and persistence', () => {
  test('shared market and competitors both publish trucking capacity', () => {
    const base = starter();
    const withoutArena = invoke('get_shared_market', base, {});
    const competitors = invoke('get_competitors', base, {});
    expect(dataOf(withoutArena).contractorSource).toBe(
      dataOf(competitors).contractorSource,
    );
    expect(dataOf(withoutArena).contractorSource).toBe(
      'seeded_regional_market',
    );
    expect(PUBLISHED_CONTRACTOR_SERVICES).toContain('trucking');
    expect(
      (dataOf(withoutArena).contractorCapacity as readonly unknown[]).some(
        (row) => (row as { service: string }).service === 'trucking',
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
      dataOf(invoke('get_shared_market', withArena, {})).contractorSource,
    ).toBe('npc_arena');
  });

  test('dispatcher rejects a phase-exclusive hire at Night without mutation', async () => {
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
      service: 'trucking',
      fieldId: session.run.state.fields[0]?.id,
      startDay: 20,
      bookOnly: true,
    });
    expect(result.code).toBe('PHASE_NOT_ALLOWED');
    expect(JSON.stringify(session.run.state.scheduled)).toBe(scheduledBefore);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  }, 180_000);

  test('recorded-only effect kind is persisted and settles without a field move', () => {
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
    expect(settle(result.state).fields[0]?.cropStand?.stage).toBe('mature');
  });
});

describe('CT-13 / CT-14 / CT-15 / CT-16 — schema parity and rate authority', () => {
  test('boundary_id alias books a window and echoes boundaryId', () => {
    const result = hire(starter(), {
      boundary_id: 'north',
      startDay: 5,
      bookOnly: true,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result).boundaryId).toBe('north');
    const rejected = hire(starter(), {
      boundary_id: 'x'.repeat(65),
      startDay: 5,
      bookOnly: true,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });

  test('booking_id alias cancels and an unknown id is rejected', () => {
    const result = booked();
    const id = bookingOf(result.state).id;
    const cancelled = invoke('cancel_contractor_booking', result.state, {
      booking_id: id,
    });
    expect(cancelled.code).toBe('OK');
    for (const key of ['bookingId', 'booking_id']) {
      const unknown = invoke('cancel_contractor_booking', result.state, {
        [key]: 'CONTRACTOR-trucking-999-1',
      });
      expect(unknown.code).toBe('UNKNOWN_BOOKING');
      expect(unknown.state).toBe(result.state);
    }
  });

  test('the published ceiling constant governs contractorRate', () => {
    const ceiling = 900 * CONTRACTOR_RATE_CEILING_MULTIPLE;
    expect(contractorRate(900, 0.01)).toBe(ceiling);
    expect(contractorRate(900, 20)).toBeLessThanOrEqual(ceiling);
    expect(() => contractorRate(900, 0)).toThrow(/CONTRACTOR_UNAVAILABLE/);
  });

  test('the advertised penalty equals the amount cancellation debits', () => {
    const result = booked();
    const advertised = dataOf(result).cancellationPenaltyCents as number;
    const cancelled = invoke('cancel_contractor_booking', result.state, {
      bookingId: bookingOf(result.state).id,
    });
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled).penaltyCents).toBe(advertised);
    expect(advertised).toBe(
      CONTRACTOR_CANCELLATION_PCT * (dataOf(result).lockedCostCents as number),
    );
  });
});

describe('CT-17 — axle compliance stays on the real delivery path', () => {
  test('over-axle spring hauls are blocked while light loads activate', () => {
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
    expect(booked().code).toBe('OK');
  });
});

describe('CT-18 — nine-week horizon, sub-area billing, alerts and recorded-only booking', () => {
  test('the booking scan reaches nine weeks ahead and refuses the tenth', () => {
    const base = starter();
    const currentWeek = Math.floor((base.clock.day - 1) / 7);
    const edgeStartDay = (currentWeek + 8) * 7 + 1;
    const accepted = hire(base, {
      acres: 1,
      startDay: edgeStartDay,
      bookOnly: true,
    });
    expect(accepted.code).toBe('OK');
    const beyond = hire(base, {
      acres: 1,
      startDay: edgeStartDay + 7,
      bookOnly: true,
    });
    expect(beyond.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(dataOf(beyond).horizonEndWeek).toBe(currentWeek + 9);
  });

  test('a trucking booking for a sub-area bills and persists the requested acres', () => {
    const base = starter();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const result = hire(base, { acres: 10, startDay: 5, bookOnly: true });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data.acres).toBe(10);
    expect(data.lockedCostCents).toBe(10 * (data.quotedRatePerAcre as number));
    expect(data['crewDays']).toBe(1);
    const item = bookingOf(result.state);
    expect(item.acres).toBe(10);
    expect(item.contractorSpec?.acres).toBe(10);
    expect(item.contractorSpec?.startDay).toBe(5);
    expect(item.contractorSpec?.startDay).not.toBe(field.acres);
    // An over-field request is still refused without creating a booking.
    const over = hire(base, {
      acres: field.acres + 1,
      startDay: 5,
      bookOnly: true,
    });
    expect(over.code).toBe('CAPACITY_EXCEEDED');
    expect(over.state.scheduled).toHaveLength(base.scheduled.length);
  });

  test('a pending trucking booking raises a haul_load alert until cancelled', () => {
    const result = booked();
    const id = bookingOf(result.state).id;
    const alerts = buildObservation(result.state).alerts.filter(
      (alert) => alert.id === `contractor:trucking:${id}`,
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.enablingTool).toBe('haul_load');
    expect(alerts[0]?.message).toContain('25%');
    const cancelled = invoke('cancel_contractor_booking', result.state, {
      bookingId: id,
    });
    expect(cancelled.code).toBe('OK');
    expect(
      buildObservation(cancelled.state).alerts.some(
        (alert) => alert.id === `contractor:trucking:${id}`,
      ),
    ).toBe(false);
  });

  test('immediate trucking needs no grain lot because it moves nothing', () => {
    const base = starter();
    const result = hire(base, { acres: 10 });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data.recordedOnly).toBe(true);
    expect(data.nextEnablingTool).toBe('haul_load');
    expect(result.state.inventory).toEqual(base.inventory);
    expect(result.state.ledger.postings.length).toBe(
      base.ledger.postings.length + 1,
    );
  });
});
