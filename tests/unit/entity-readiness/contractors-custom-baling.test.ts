/** Acceptance regressions for the custom-baling contractor fixes (CB-01..CB-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  bookContractor,
  bookedCrewDaysForWeek,
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_SERVICE_FOR_OPERATION,
  cancellationPenaltyCents,
  contractorPoolCrewDays,
  contractorPriceRateCents,
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  CONTRACTOR_SERVICES,
  contractorMarketView,
} from '../../../src/farmbench/tools/registry/machinery.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-baling]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-custom-baling';
const FIELD_ID = 'F-001';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = SEED,
) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed });
}

function baseState(): FarmState {
  return buildStartingState(catalog);
}

type CapacityRow = { service: string; remainingCapacityPct: number };
type MarketData = {
  quotes: (CapacityRow & {
    weeks: CapacityRow[];
    nextWeekWithCapacity: number | null;
  })[];
};
type StatusData = { contractor: { quotes: CapacityRow[] } };
type CapacityListData = { contractorCapacity: CapacityRow[] };

function marketData(result: { data: unknown }): MarketData {
  return result.data as MarketData;
}

function statusData(result: { data: unknown }): StatusData {
  return result.data as StatusData;
}

function capacityListData(result: { data: unknown }): CapacityListData {
  return result.data as CapacityListData;
}

function bookingItem(state: FarmState): ScheduledItemState {
  const item = state.scheduled.find(
    (candidate) => candidate.kind === 'contractor_booking',
  );
  if (item === undefined) throw new Error('missing contractor booking');
  return item;
}

function futureBalingBooking(startDay = 5): FarmState {
  const result = invoke('hire_contractor', baseState(), {
    service: 'baling',
    fieldId: FIELD_ID,
    acres: 40,
    startDay,
    cancellationPct: CONTRACTOR_CANCELLATION_PCT,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function atNight(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      phase: 'night',
      ticks: state.clock.ticks + 1,
    },
  };
}

describe('CB-01 fractional acres never reach a ledger posting', () => {
  test('integer acres book safely and settle with a balanced posting', () => {
    const booked = futureBalingBooking();
    const item = bookingItem(booked);
    expect(Number.isSafeInteger(item.amountCents)).toBe(true);
    expect(item.amountCents ?? 0).toBeGreaterThan(0);

    const settled = settleDueContractorBookings(
      booked,
      atNight(booked, 5).clock,
      SEED,
    );
    expect(
      settled.scheduled.some((candidate) => candidate.id === item.id),
    ).toBe(false);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('fractional acres are rejected without mutating state or throwing', () => {
    const state = baseState();
    expect(() =>
      invoke('hire_contractor', state, {
        service: 'baling',
        fieldId: FIELD_ID,
        acres: 40.5,
        startDay: 5,
      }),
    ).not.toThrow();
    const rejected = invoke('hire_contractor', state, {
      service: 'baling',
      fieldId: FIELD_ID,
      acres: 40.5,
      startDay: 5,
    });
    expect(['VALIDATION_ERROR', 'CAPACITY_EXCEEDED']).toContain(rejected.code);
    expect(rejected.state).toBe(state);
    expect(rejected.state.scheduled).toHaveLength(0);
    expect(() =>
      settleDueContractorBookings(state, atNight(state, 5).clock, SEED),
    ).not.toThrow();
  });

  test('a legacy fractional payable is skipped and fails the state invariant', () => {
    const state = baseState();
    const legacy: FarmState = {
      ...state,
      scheduled: [
        {
          id: 'LEGACY-BALING',
          kind: 'contractor_booking',
          dueDay: 5,
          amountCents: 100.5,
          productId: 'baling',
          supplierId: FIELD_ID,
          quantity: 1,
        },
      ],
    };
    expect(() =>
      settleDueContractorBookings(legacy, atNight(legacy, 5).clock, SEED),
    ).not.toThrow();
    expect(() => assertStateInvariants(legacy)).toThrow(/amountCents/);
  });
});

describe('CB-02 honoured future bookings grant +2 exactly once', () => {
  test('settlement raises contractor standing by two once', () => {
    const booked = futureBalingBooking();
    expect(getCounterpartyReputation(booked, 'contractor').score).toBe(50);
    const settled = settleDueContractorBookings(
      booked,
      atNight(booked, 5).clock,
      SEED,
    );
    expect(getCounterpartyReputation(settled, 'contractor').score).toBe(52);
    const again = settleDueContractorBookings(
      settled,
      atNight(settled, 6).clock,
      SEED,
    );
    expect(getCounterpartyReputation(again, 'contractor').score).toBe(52);
  });

  test('cancelled bookings lose three and never credit honour', () => {
    const booked = futureBalingBooking();
    const cancelled = invoke('cancel_contractor_booking', booked, {
      bookingId: bookingItem(booked).id,
    });
    expect(cancelled.code).toBe('OK');
    expect(getCounterpartyReputation(cancelled.state, 'contractor').score).toBe(
      47,
    );
    const settled = settleDueContractorBookings(
      cancelled.state,
      atNight(cancelled.state, 5).clock,
      SEED,
    );
    expect(getCounterpartyReputation(settled, 'contractor').score).toBe(47);
  });
});

describe('CB-03 hired baling does not wear or fuel owned machines', () => {
  test('immediate bale hire leaves machines and fuel postings unchanged', () => {
    const before = baseState();
    const hired = invoke('hire_contractor', before, {
      service: 'baling',
      fieldId: FIELD_ID,
      acres: 40,
    });
    expect(hired.code).toBe('OK');
    expect(hired.state.machinery.machines).toEqual(before.machinery.machines);
    const fuelPostings = hired.state.ledger.postings.filter((posting) =>
      posting.entries.some((entry) => entry.accountId === 'fuel'),
    );
    expect(fuelPostings).toHaveLength(0);
    expect(hired.data).toMatchObject({ fuelCents: 0, wearHours: 0 });
    expect(
      hired.state.ledger.postings.some((posting) =>
        posting.entries.some(
          (entry) => entry.accountId === 'contractor_expense',
        ),
      ),
    ).toBe(true);
  });
});

describe('CB-04 observation discloses recorded-only bale costs', () => {
  test('a live baling booking exposes its service, field, crew-days and penalty', () => {
    const booked = futureBalingBooking();
    const item = bookingItem(booked);
    const observation = buildObservation(booked, { seed: SEED });
    const view = observation.contractor.bookings.find(
      (candidate) => candidate.id === item.id,
    );
    expect(view).toBeDefined();
    expect(view).toMatchObject({
      service: 'baling',
      fieldId: FIELD_ID,
      crewDays: 4,
      recordedOnly: true,
    });
    expect(view?.cancellationPenaltyCents).toBe(
      Math.round((item.amountCents ?? 0) * CONTRACTOR_CANCELLATION_PCT),
    );
    const alerts = domainObservationAlerts(booked, SEED);
    expect(
      alerts.some(
        (alert) =>
          alert.id.includes(item.id) &&
          alert.message.includes('records cost only') &&
          alert.message.includes('curing/moisture risk'),
      ),
    ).toBe(true);
  });

  test('a farm with no contractor booking emits no contractor alert', () => {
    const state = baseState();
    expect(
      domainObservationAlerts(state, SEED).some((alert) =>
        alert.id.startsWith('contractor:baling:'),
      ),
    ).toBe(false);
    expect(buildObservation(state, { seed: SEED }).contractor.bookings).toEqual(
      [],
    );
  });
});

describe('CB-05 contractor capacity reads agree', () => {
  test('status, market, competitors and shared market report the same pct', () => {
    const state = baseState();
    const status = invoke('get_machinery_status', state, {});
    const market = invoke('get_contractor_market', state, {});
    const competitors = invoke('get_competitors', state, {});
    const shared = invoke('get_shared_market', state, {});
    const statusRow = statusData(status).contractor.quotes.find(
      (quote) => quote.service === 'baling',
    );
    const marketWeeks =
      marketData(market).quotes.find((quote) => quote.service === 'baling')
        ?.weeks ?? [];
    expect(statusRow?.remainingCapacityPct).toBe(
      marketWeeks[0]?.remainingCapacityPct,
    );
    const published = 'till';
    const publishedStatus = statusData(status).contractor.quotes.find(
      (quote) => quote.service === published,
    );
    const publishedMarket = marketData(market).quotes.find(
      (quote) => quote.service === published,
    )?.weeks[0];
    const competitorRow = capacityListData(competitors).contractorCapacity.find(
      (quote) => quote.service === published,
    );
    const sharedRow = capacityListData(shared).contractorCapacity.find(
      (quote) => quote.service === published,
    );
    expect(publishedStatus?.remainingCapacityPct).toBe(
      publishedMarket?.remainingCapacityPct,
    );
    expect(competitorRow?.remainingCapacityPct).toBe(
      publishedMarket?.remainingCapacityPct,
    );
    expect(sharedRow?.remainingCapacityPct).toBe(
      publishedMarket?.remainingCapacityPct,
    );
  });

  test('after a current-week booking every read sees the same drawdown', () => {
    const state = baseState();
    const clean = invoke('get_contractor_market', state, {});
    const cleanPct = marketData(clean).quotes.find(
      (quote) => quote.service === 'baling',
    )?.weeks[0]?.remainingCapacityPct as number;
    const booked = futureBalingBooking(2);
    const market = invoke('get_contractor_market', booked, {});
    const status = invoke('get_machinery_status', booked, {});
    const weeks =
      marketData(market).quotes.find((quote) => quote.service === 'baling')
        ?.weeks ?? [];
    const statusRow = statusData(status).contractor.quotes.find(
      (quote) => quote.service === 'baling',
    );
    expect(weeks[0]?.remainingCapacityPct).toBe(
      statusRow?.remainingCapacityPct,
    );
    expect(weeks[0]?.remainingCapacityPct).toBeLessThan(cleanPct);
  });
});

describe('CB-06 expiry collects the 25% forfeiture once', () => {
  test('an expired baling booking posts one penalty, drops cash and standing', () => {
    const booked = futureBalingBooking(5);
    const item = bookingItem(booked);
    const late = atNight(booked, 13);
    const expired = settleDueContractorBookings(late, late.clock, SEED);
    expect(
      expired.scheduled.some((candidate) => candidate.id === item.id),
    ).toBe(false);
    expect(getCounterpartyReputation(expired, 'contractor').score).toBe(47);
    expect(expired.finance.cashCents).toBeLessThan(late.finance.cashCents);
    expect(
      expired.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_EXPIRED',
      ),
    ).toBe(true);
    const forfeitures = expired.ledger.postings.filter((posting) =>
      posting.memo.includes('forfeiture'),
    );
    expect(forfeitures).toHaveLength(1);
    expect(forfeitures[0]?.entries).toEqual(
      expect.arrayContaining([
        {
          accountId: 'contractor_expense',
          direction: 'debit',
          amountCents: Math.round((item.amountCents ?? 0) * 0.25),
        },
      ]),
    );
    const second = settleDueContractorBookings(
      expired,
      atNight(expired, 20).clock,
      SEED,
    );
    expect(
      second.ledger.postings.filter((posting) =>
        posting.memo.includes('forfeiture'),
      ),
    ).toHaveLength(1);
    expect(getCounterpartyReputation(second, 'contractor').score).toBe(47);
  });
});

describe('CB-07 booking seams cannot be bought or mischarged', () => {
  test('a high offer changes neither rate, crew-days nor the disclosed penalty', () => {
    const options = {
      seed: 'cb07',
      service: 'baling' as const,
      weekIndex: 2,
      crewDays: 1,
    };
    const cheap = bookContractor(options);
    const rich = bookContractor({
      ...options,
      offeredRateCents: 99_999_999,
    });
    expect(cheap.ok).toBe(true);
    expect(rich.ok).toBe(true);
    if (cheap.ok && rich.ok) {
      expect(rich.booking.rateCents).toBe(cheap.booking.rateCents);
      expect(rich.booking.crewDays).toBe(cheap.booking.crewDays);
      expect(
        cancellationPenaltyCents(
          rich.booking.rateCents * rich.booking.crewDays,
          1,
        ),
      ).toBeGreaterThan(0);
    }
  });

  test('cancellation charges a quarter of the locked cost, not the offer', () => {
    const booked = futureBalingBooking();
    const item = bookingItem(booked);
    const cancelled = invoke('cancel_contractor_booking', booked, {
      bookingId: item.id,
      offeredRateCents: 99_999_999,
    });
    expect(cancelled.code).toBe('OK');
    expect((cancelled.data as { penaltyCents: number }).penaltyCents).toBe(
      Math.round((item.amountCents ?? 0) * CONTRACTOR_CANCELLATION_PCT),
    );
  });
});

describe('CB-08 capacity is keyed by crop year', () => {
  test('year zero remains the seeded baseline for the scored horizon', () => {
    const seed = 'cb08';
    expect(contractorPoolCrewDays(seed, 'baling', 24)).toBe(
      contractorPoolCrewDays(seed, 'baling', 24, 0),
    );
    expect(contractorWeekQuote(seed, 'baling', 24).poolCrewDays).toBe(
      contractorPoolCrewDays(seed, 'baling', 24),
    );
  });

  test('a year-one booking does not suppress the same week in year two', () => {
    const state = baseState();
    const yearTwo: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 168 },
    };
    const staleBooking: ScheduledItemState = {
      id: 'OLD-BALING',
      kind: 'contractor_booking',
      dueDay: 168,
      dueYearIndex: 0,
      amountCents: 10_000,
      productId: 'baling',
      supplierId: FIELD_ID,
      quantity: 20,
    };
    const clean = invoke('get_contractor_market', yearTwo, {});
    const withStale = invoke(
      'get_contractor_market',
      {
        ...yearTwo,
        scheduled: [staleBooking],
      },
      {},
    );
    const withCurrent = invoke(
      'get_contractor_market',
      {
        ...yearTwo,
        scheduled: [{ ...staleBooking, id: 'NEW-BALING', dueYearIndex: 1 }],
      },
      {},
    );
    const pct = (result: { data: unknown }) =>
      marketData(result).quotes.find((quote) => quote.service === 'baling')
        ?.weeks[0]?.remainingCapacityPct as number;
    expect(pct(withStale)).toBe(pct(clean));
    expect(pct(withCurrent)).toBeLessThan(pct(clean));
  });
});

describe('CB-AUD-01 quote and charge share one pricing basis', () => {
  test('standing changes capacity but not the published price or charged rate', () => {
    const quote = contractorWeekQuote(SEED, 'baling', 0);
    const low = contractorPriceRateCents(quote, {
      bookedCrewDays: 0,
      contractorScore: 0,
    });
    const high = contractorPriceRateCents(quote, {
      bookedCrewDays: 0,
      contractorScore: 100,
    });
    expect(low).toBe(high);
    expect(low).toBeGreaterThan(0);
    const lowBooked = bookContractor({
      seed: SEED,
      service: 'baling',
      weekIndex: 0,
      crewDays: 1,
      contractorScore: 0,
    });
    const highBooked = bookContractor({
      seed: SEED,
      service: 'baling',
      weekIndex: 0,
      crewDays: 1,
      contractorScore: 100,
    });
    expect(lowBooked.ok).toBe(true);
    expect(highBooked.ok).toBe(true);
    if (lowBooked.ok && highBooked.ok) {
      expect(lowBooked.booking.rateCents).toBe(highBooked.booking.rateCents);
    }
  });

  test('the market quote equals the rate hire_contractor charges that week', () => {
    const state = baseState();
    const market = invoke('get_contractor_market', state, {});
    const quote = marketData(market).quotes.find(
      (row) => row.service === 'baling',
    )?.weeks[0] as { quotedRateCents: number } | undefined;
    expect(quote?.quotedRateCents ?? 0).toBeGreaterThan(0);
    const below = invoke('hire_contractor', state, {
      service: 'baling',
      fieldId: FIELD_ID,
      rateCentsPerAcre: (quote?.quotedRateCents ?? 0) - 1,
    });
    expect(below.code).toBe('VALIDATION_ERROR');
    const hired = invoke('hire_contractor', state, {
      service: 'baling',
      fieldId: FIELD_ID,
      rateCentsPerAcre: quote?.quotedRateCents,
    });
    expect(hired.code).toBe('OK');
    expect((hired.data as { ratePerAcre: number }).ratePerAcre).toBe(
      quote?.quotedRateCents,
    );
  });
});

describe('CB-AUD-02 immediate hire obeys the NPC arena share', () => {
  test('a full NPC share refuses an immediate baling hire without spending', () => {
    const state = baseState();
    const arenaState: FarmState = {
      ...state,
      contractorCapacityPct: 0,
      competitors: {
        competitors: [
          {
            id: 'npc-1',
            contractorCapacityPct: 100,
          },
        ],
      } as unknown as FarmState['competitors'],
    };
    const result = invoke('hire_contractor', arenaState, {
      service: 'baling',
      fieldId: FIELD_ID,
    });
    expect(result.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(result.state.finance.cashCents).toBe(arenaState.finance.cashCents);
  });

  test('a partial arena share lowers capacity in quote, hire and observation alike', () => {
    const state = baseState();
    const arenaState: FarmState = {
      ...state,
      contractorCapacityPct: 50,
      competitors: {
        competitors: [
          {
            id: 'npc-1',
            contractorCapacityPct: 50,
          },
        ],
      } as unknown as FarmState['competitors'],
    };
    const clean = invoke('get_contractor_market', state, {});
    const market = invoke('get_contractor_market', arenaState, {});
    const cleanPct = marketData(clean).quotes.find(
      (row) => row.service === 'baling',
    )?.weeks[0]?.remainingCapacityPct as number;
    const arenaPct = marketData(market).quotes.find(
      (row) => row.service === 'baling',
    )?.weeks[0]?.remainingCapacityPct as number;
    expect(arenaPct).toBeLessThan(cleanPct);
    const observation = buildObservation(arenaState, { seed: SEED });
    expect(
      observation.contractor.quotes?.baling?.weeks[0]?.remainingCapacityPct,
    ).toBe(arenaPct);
  });
});

describe('CB-AUD-03 observation quote strip matches the booking context', () => {
  test('an immediate baling hire reduces the observation quote and matches the market', () => {
    const state = baseState();
    const before = buildObservation(state, { seed: SEED }).contractor.quotes
      ?.baling?.weeks[0]?.remainingCapacityPct as number;
    const hired = invoke('hire_contractor', state, {
      service: 'baling',
      fieldId: FIELD_ID,
    });
    expect(hired.code).toBe('OK');
    const observation = buildObservation(hired.state, { seed: SEED });
    const after =
      observation.contractor.quotes?.baling?.weeks[0]?.remainingCapacityPct;
    expect(after).toBeLessThan(before);
    const market = invoke('get_contractor_market', hired.state, {});
    const marketPct = marketData(market).quotes.find(
      (row) => row.service === 'baling',
    )?.weeks[0]?.remainingCapacityPct;
    expect(after).toBe(marketPct);
    expect(
      observation.contractor.quotes?.baling?.weeks[0]?.quotedRateCents,
    ).toBe(
      (
        marketData(market).quotes.find((row) => row.service === 'baling')
          ?.weeks[0] as { quotedRateCents: number } | undefined
      )?.quotedRateCents,
    );
  });
});

describe('CB-AUD-04 settlement keeps the crew-day drawdown', () => {
  test('an honoured booking keeps its week drawn down after settlement', () => {
    const booked = futureBalingBooking(5);
    const settled = settleDueContractorBookings(
      booked,
      atNight(booked, 5).clock,
      SEED,
    );
    // The settled booking writes the per-week consumption marker and the
    // control state with the same reputation sees a less drawn-down market.
    expect(bookedCrewDaysForWeek(settled, 'baling', 0)).toBe(2);
    const afterSettlement = invoke('get_contractor_market', settled, {});
    const afterPct = marketData(afterSettlement).quotes.find(
      (row) => row.service === 'baling',
    )?.weeks[0]?.remainingCapacityPct as number;
    const control: FarmState = {
      ...settled,
      programsState: { applications: [], funds: {} },
    };
    const controlPct = marketData(
      invoke('get_contractor_market', control, {}),
    ).quotes.find((row) => row.service === 'baling')?.weeks[0]
      ?.remainingCapacityPct as number;
    expect(afterPct).toBeLessThan(controlPct);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });
});

describe('CB-AUD-05 baling hire joins the swath curing window', () => {
  test('a curing windrow refuses an early baling hire until manage_forage cures it', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withCuring: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        forage: {
          fields: [
            {
              fieldId: field.id,
              cropId: 'alfalfa',
              cutYearIndex: state.clock.yearIndex,
              cutDay: Math.max(0, state.clock.day - 1),
              moisturePct: 32,
              qualityPct: 90,
              rainHits: 0,
              status: 'curing',
            },
          ],
          lots: [],
          tests: [],
        },
      },
    };
    const refused = invoke('hire_contractor', withCuring, {
      service: 'baling',
      fieldId: FIELD_ID,
    });
    expect(refused.code).toBe('CURING_WINDOW_NOT_MET');
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_forage',
    );
    expect(refused.state).toBe(withCuring);
    expect(
      buildObservation(withCuring, { seed: SEED }).contractor.quotes?.baling
        ?.curingWindow?.windrows.length,
    ).toBe(1);
  });

  test('a ready windrow publishes the safe window and still mints no hay', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withReady: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        forage: {
          fields: [
            {
              fieldId: field.id,
              cropId: 'alfalfa',
              cutYearIndex: state.clock.yearIndex,
              cutDay: Math.max(0, state.clock.day - 5),
              moisturePct: 18,
              qualityPct: 90,
              rainHits: 0,
              status: 'ready',
            },
          ],
          lots: [],
          tests: [],
        },
      },
    };
    const hired = invoke('hire_contractor', withReady, {
      service: 'baling',
      fieldId: FIELD_ID,
    });
    expect(hired.code).toBe('OK');
    const data = hired.data as {
      daysToBaleWindow?: number | null;
      rainRiskDays?: number | null;
      curingWindow?: { earliestDaysToBaleWindow: number | null };
    };
    expect(data.daysToBaleWindow).toBe(0);
    expect(data.curingWindow?.earliestDaysToBaleWindow).toBe(0);
    expect(hired.state.extendedSystems?.forage?.lots ?? []).toHaveLength(0);
  });
});

describe('CB-AUD-06 bale_straw shortfall names the contractor fallback', () => {
  test('CONTRACTOR_SERVICE_FOR_OPERATION maps bale_straw to baling', () => {
    expect(CONTRACTOR_SERVICE_FOR_OPERATION['bale_straw']).toBe('baling');
  });

  test('a queued bale_straw order emits hire_contractor on capacity shortfall', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = {
      ...createWorkOrder({
        id: 'WO-BALE',
        operation: 'till',
        fieldId: field.id,
        acres: 10,
        plan: planOperation(
          { acres: 10, widthM: 100, lengthM: 100 },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
        ),
        createdTick: 0,
      }),
      operation: 'bale_straw' as const,
      status: 'queued' as const,
    };
    const state: FarmState = { ...base, workOrders: [order] };
    const result = runScheduler(
      state,
      4,
      state.clock,
      { crew: 3, machines: 0, trucks: 1, overheadReserveHours: 0 },
      catalog.crops,
      'cb-aud-06',
      catalog.equipment,
    );
    const notice = result.state.notices.find(
      (candidate) =>
        candidate.code === 'CAPACITY_SHORTFALL' &&
        candidate.message.startsWith('WO-BALE '),
    );
    expect(notice?.enablingTool).toBe('hire_contractor');
    expect(notice?.message.includes('baling')).toBe(true);
  });
});

describe('CB-AUD-07 public discovery anchors', () => {
  test('the published service list exposes baling parameters', () => {
    expect(CONTRACTOR_SERVICES).toContain('baling');
    expect(
      contractorMarketView(baseState(), SEED, 1).rows.some(
        (row) => row.service === 'baling',
      ),
    ).toBe(true);
    const baling = CONTRACTOR_SERVICES.includes('baling')
      ? contractorWeekQuote(SEED, 'baling', 0)
      : undefined;
    expect(baling?.baseRateCents).toBe(1400);
  });
});

describe('CB-AUD-08 crew-day markers are bounded and validated', () => {
  test('a new-year hire prunes earlier-year markers', () => {
    const state = baseState();
    const booked = invoke('hire_contractor', state, {
      service: 'baling',
      fieldId: FIELD_ID,
    });
    expect(booked.code).toBe('OK');
    const oldKey = Object.keys(booked.state.programsState?.funds ?? {}).find(
      (key) => key.startsWith('hire_contractor_crew:'),
    );
    expect(oldKey).toBeDefined();
    const yearTwo: FarmState = {
      ...booked.state,
      clock: { ...booked.state.clock, yearIndex: 3 },
    };
    const hired = invoke('hire_contractor', yearTwo, {
      service: 'baling',
      fieldId: FIELD_ID,
    });
    expect(hired.code).toBe('OK');
    const funds = hired.state.programsState?.funds ?? {};
    expect(oldKey && oldKey in funds).toBe(false);
    expect(
      Object.keys(funds).some((key) =>
        key.startsWith('hire_contractor_crew:3:'),
      ),
    ).toBe(true);
  });

  test('a valid crew marker passes the state invariant', () => {
    const booked = invoke('hire_contractor', baseState(), {
      service: 'baling',
      fieldId: FIELD_ID,
    });
    expect(booked.code).toBe('OK');
    expect(() => assertStateInvariants(booked.state)).not.toThrow();
  });

  test('a negative crew-day marker fails the state invariant', () => {
    const state = baseState();
    const broken: FarmState = {
      ...state,
      programsState: {
        applications: [],
        funds: { ['hire_contractor_crew:0:0:baling']: -1 },
      },
    };
    expect(() => assertStateInvariants(broken)).toThrow();
  });
});

describe('CB-AUD-09 baling quote next action matches the recorded-only contract', () => {
  test('the baling quote tells the agent to manage_forage', () => {
    const observation = buildObservation(baseState(), { seed: SEED });
    const baling = observation.contractor.quotes?.baling;
    expect(baling?.nextAction).toBe('manage_forage');
    expect(baling?.recordedOnly).toBe(true);
    expect(baling?.nextEnablingTool).toBe('manage_forage');
  });
});
