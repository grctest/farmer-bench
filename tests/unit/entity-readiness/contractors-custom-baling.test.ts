/** Acceptance regressions for the custom-baling contractor fixes (CB-01..CB-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  bookContractor,
  CONTRACTOR_CANCELLATION_PCT,
  cancellationPenaltyCents,
  contractorPoolCrewDays,
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';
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
      acres: 40,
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
