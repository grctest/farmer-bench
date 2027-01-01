/** Acceptance regressions for the tiling tile-drainage-installer readiness fixes. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  BASE_POOL_CREW_DAYS,
  BASE_RATE_CENTS,
  bookedCrewDaysForWeek,
  CONTRACTOR_QUOTE_WEEKS,
  CONTRACTOR_SERVICE_IDS,
  contractorQuotedRateCents,
  nextWeekWithCapacity,
  PEAK_WEEK,
  SEASON_SPREAD_WEEKS,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  adjustReputation,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { slopePctForField } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  contractorTileWaterloggingRelief,
  DEFAULT_TILE_SYSTEM,
  derivedDrainageGeometry,
  effectiveDrainageCoefficientMmPerDay,
  fieldTileDrainageValueCents,
  tileDrainageForSoilWater,
  tileInstallationCostCents,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import { PUBLISHED_CONTRACTOR_SERVICES } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import {
  CONTRACTOR_SERVICE_LABELS,
  CONTRACTOR_SERVICES,
  contractorMarketView,
  getContractorMarketToolEntry,
  hireContractorToolEntry,
} from '../../../src/farmbench/tools/registry/machinery.ts';
import {
  hireContractorToolEntry as hireFromRegistry,
  getContractorMarketToolEntry as marketFromRegistry,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-tile-drainage-installer]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-tile-drainage-installer';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed: string = SEED,
) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

type CapacityRow = {
  readonly service: string;
};

type StatusQuoteRow = CapacityRow & {
  readonly quotedRateCents: number;
  readonly quotedRateCentsPerAcre: number;
  readonly label: string;
  readonly bookedCrewDays: number;
  readonly seededBookedCrewDays: number;
  readonly poolCrewDays: number;
  readonly remainingCapacityPct: number;
};

type MarketWeekRow = {
  readonly remainingCapacityPct: number;
  readonly quotedRateCents: number;
};

type MarketQuoteRow = CapacityRow & {
  readonly weeks: readonly [MarketWeekRow, ...MarketWeekRow[]];
};

function statusQuotesOf(
  data: Record<string, unknown>,
): readonly StatusQuoteRow[] {
  const contractor = data['contractor'] as
    | { readonly quotes: readonly StatusQuoteRow[] }
    | undefined;
  if (contractor === undefined) throw new Error('missing contractor status');
  return contractor.quotes;
}

function firstField(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('run has no field');
  return field;
}

function dueBooking(
  state: FarmState,
  service: string,
  amountCents: number,
): FarmState {
  const field = firstField(state);
  return {
    ...state,
    scheduled: [
      ...state.scheduled,
      {
        id: `CONTRACTOR-${service}-TEST-1`,
        kind: CONTRACTOR_BOOKING_KIND,
        dueDay: state.clock.day,
        dueYearIndex: state.clock.yearIndex,
        amountCents,
        productId: service,
        supplierId: field.id,
        quantity: 4,
        unit: 'crew-days',
      },
    ],
  };
}

describe('TDI-C1 - tiling hire installs the drainage asset', () => {
  test('immediate tiling installs tile, posts structures, and drains soil water', () => {
    const state = baseState();
    const field = firstField(state);
    const structuresBefore = accountBalanceCents(state.ledger, 'structures');
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: 10,
    });
    expect(result.code).toBe('OK');
    const next = result.state as FarmState;
    const drainage = next.fields.find(
      (candidate) => candidate.id === field.id,
    )?.drainage;
    expect(drainage?.tileInstalled).toBe(true);
    expect(drainage?.tile?.drainageCoefficientMmPerDay).toBe(
      DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
    );
    expect(effectiveDrainageCoefficientMmPerDay(drainage!)).toBeGreaterThan(0);
    expect(accountBalanceCents(next.ledger, 'structures')).toBeGreaterThan(
      structuresBefore,
    );
    expect(dataOf(result)['effect']).toBe('tile_installed');
    expect(Number(dataOf(result)['tileWaterloggingRelief'])).toBeGreaterThan(0);

    const drained = tileDrainageForSoilWater({
      field: drainage!,
      waterMm: 60,
      fieldCapacityMm: 30,
    });
    const undrained = tileDrainageForSoilWater({
      field: {
        acres: field.acres,
        tileInstalled: false,
        tile: null,
        wetSpotFraction: 0,
        waterwayFraction: 0,
      },
      waterMm: 60,
      fieldCapacityMm: 30,
    });
    expect(drained).toBeGreaterThan(undrained);
  });

  test('plain till never installs tile and a second tiling hire does not double-post', () => {
    const state = baseState();
    const field = firstField(state);
    const till = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 10,
    });
    expect(till.code).toBe('OK');
    const tilled = till.state as FarmState;
    expect(
      tilled.fields.find((candidate) => candidate.id === field.id)?.drainage
        ?.tileInstalled ?? false,
    ).toBe(false);
    expect(accountBalanceCents(tilled.ledger, 'structures')).toBe(
      accountBalanceCents(state.ledger, 'structures'),
    );

    const tiled = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: 10,
    }).state as FarmState;
    const structuresAfter = accountBalanceCents(tiled.ledger, 'structures');
    const again = invoke('hire_contractor', tiled, {
      service: 'tiling',
      fieldId: field.id,
      acres: 10,
    });
    expect(again.code).not.toBe('OK');
    expect(String(dataOf(again)['reason'])).toContain('already tiled');
    expect(
      accountBalanceCents((again.state as FarmState).ledger, 'structures'),
    ).toBe(structuresAfter);
  });

  test('a booked tiling hire settles to a structures asset with persisted relief', () => {
    const state = baseState();
    const field = firstField(state);
    const cost = tileInstallationCostCents(field.acres);
    const due = dueBooking(state, 'tiling', cost);
    const next = settleDueContractorBookings(
      due,
      { ...state.clock, phase: 'night' },
      SEED,
    );
    const drainage = next.fields.find(
      (candidate) => candidate.id === field.id,
    )?.drainage;
    expect(drainage?.tileInstalled).toBe(true);
    expect(accountBalanceCents(next.ledger, 'structures')).toBeGreaterThan(
      accountBalanceCents(state.ledger, 'structures'),
    );
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_SETTLED' &&
          notice.message.includes('relief'),
      ),
    ).toBe(true);
    expect(contractorTileWaterloggingRelief(drainage!)).toBeGreaterThan(0);
  });
});

describe('TDI-H1 - acres are whole and reach the ledger as integers', () => {
  test('integer acres settle with an integer charge', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 10,
    });
    expect(result.code).toBe('OK');
    expect(Number.isSafeInteger(dataOf(result)['costCents'])).toBe(true);
  });

  test('fractional acres are rejected without mutating state or ledger', () => {
    const state = baseState();
    const field = firstField(state);
    let rejected: ReturnType<typeof invoke> | undefined;
    expect(() => {
      rejected = invoke('hire_contractor', state, {
        service: 'till',
        fieldId: field.id,
        acres: 10.5,
      });
    }).not.toThrow();
    const result = rejected!;
    expect(result.code).not.toBe('OK');
    expect(['VALIDATION_ERROR', 'CAPACITY_EXCEEDED']).toContain(result.code);
    expect(result.state).toBe(state);
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
    expect(result.state.ledger).toBe(state.ledger);
  });
});

describe('TDI-H2 - honouring a booked window awards +2 once', () => {
  test('settlement credits +2 and replaying the notice does not double-credit', () => {
    const state = dueBooking(baseState(), 'till', 4_000);
    const before = getReputationScore(state, 'contractor');
    const next = settleDueContractorBookings(
      state,
      { ...state.clock, phase: 'night' },
      SEED,
    );
    expect(getReputationScore(next, 'contractor')).toBe(before + 2);
    const replay = settleDueContractorBookings(
      next,
      { ...state.clock, phase: 'night' },
      SEED,
    );
    expect(getReputationScore(replay, 'contractor')).toBe(before + 2);
  });

  test('cancelling loses 3 and never credits the honour bonus', () => {
    const state = dueBooking(baseState(), 'till', 4_000);
    const before = getReputationScore(state, 'contractor');
    const booking = state.scheduled.at(-1)!;
    const result = invoke('cancel_contractor_booking', state, {
      bookingId: booking.id,
    });
    expect(result.code).toBe('OK');
    expect(getReputationScore(result.state as FarmState, 'contractor')).toBe(
      before - 3,
    );
  });
});

describe('TDI-H3 / TDI-H4 / TDI-M4 - price ceiling and discovery', () => {
  test('the per-acre charge is state-derived and cannot be undercut by the caller', () => {
    const state = baseState();
    const field = firstField(state);
    const quotes = statusQuotesOf(
      dataOf(invoke('get_machinery_status', state, {})),
    );
    const tilingQuote = quotes.find((quote) => quote['service'] === 'tiling');
    if (tilingQuote === undefined) throw new Error('missing tiling quote');
    const undercut = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
      rateCentsPerAcre: 1,
    });
    expect(undercut.code).toBe('VALIDATION_ERROR');
    expect(undercut.state).toBe(state);
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ratePerAcre']).toBe(
      tilingQuote['quotedRateCentsPerAcre'],
    );
    expect(dataOf(result)['costCents']).toBe(
      Math.round(tilingQuote['quotedRateCentsPerAcre'] * field.acres),
    );
    expect(tilingQuote['quotedRateCentsPerAcre']).toBeGreaterThan(
      BASE_RATE_CENTS.till,
    );
  });

  test('published per-acre rate equals the amount debited at settlement', () => {
    const state = baseState();
    const status = dataOf(invoke('get_machinery_status', state, {}));
    const quotes = statusQuotesOf(status);
    const tiling = quotes.find((quote) => quote['service'] === 'tiling');
    if (tiling === undefined) throw new Error('missing tiling quote');
    const till = quotes.find((quote) => quote['service'] === 'till');
    if (till === undefined) throw new Error('missing till quote');
    expect(tiling['quotedRateCentsPerAcre']).toBeGreaterThan(0);
    expect(tiling['quotedRateCentsPerAcre']).toBeGreaterThan(
      till['quotedRateCentsPerAcre'],
    );
    expect(tiling['label']).toBe('Tile drainage installation');
    const hire = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: firstField(state).id,
      acres: firstField(state).acres,
    });
    expect(hire.code).toBe('OK');
    expect(dataOf(hire)['ratePerAcre']).toBe(tiling['quotedRateCentsPerAcre']);
    expect(
      contractorQuotedRateCents(BASE_RATE_CENTS.till, 0.0001),
    ).toBeLessThanOrEqual(BASE_RATE_CENTS.till * 2.5);
  });

  test('shared and competitor market surfaces publish tiling and a market source', () => {
    const state = baseState();
    const competitors = dataOf(invoke('get_competitors', state, {}));
    const shared = dataOf(invoke('get_shared_market', state, {}));
    expect(PUBLISHED_CONTRACTOR_SERVICES).toContain('tiling');
    expect(
      (competitors['contractorCapacity'] as readonly CapacityRow[]).some(
        (row) => row['service'] === 'tiling',
      ),
    ).toBe(true);
    expect(shared['contractorSource']).toBe('seeded_regional_market');
    expect(
      (shared['contractorCapacity'] as readonly CapacityRow[]).some(
        (row) => row['service'] === 'tiling',
      ),
    ).toBe(true);
  });

  test('an empty arena flips the source without removing tiling', () => {
    const state = {
      ...baseState(),
      competitors: undefined,
    } as unknown as FarmState;
    const shared = dataOf(invoke('get_shared_market', state, {}));
    expect(shared['contractorSource']).toBe('seeded_regional_market');
    expect(
      (shared['contractorCapacity'] as readonly CapacityRow[]).some(
        (row) => row['service'] === 'tiling',
      ),
    ).toBe(true);
  });
});

describe('TDI-M1 / TDI-L2 / TDI-L3 - coherent read surfaces', () => {
  test('status and market quote identical adjusted capacity and rate at high standing', () => {
    const state = adjustReputation(
      baseState(),
      'contractor',
      50,
      'test trusted installer',
    );
    const status = dataOf(invoke('get_machinery_status', state, {}));
    const market = dataOf(invoke('get_contractor_market', state, {}));
    const statusTiling = statusQuotesOf(status).find(
      (quote) => quote['service'] === 'tiling',
    );
    if (statusTiling === undefined)
      throw new Error('missing tiling status quote');
    const marketQuotes = market['quotes'] as readonly MarketQuoteRow[];
    const marketTiling = marketQuotes.find(
      (quote) => quote['service'] === 'tiling',
    );
    if (marketTiling === undefined)
      throw new Error('missing tiling market quote');
    expect(statusTiling['remainingCapacityPct']).toBe(
      marketTiling['weeks'][0]['remainingCapacityPct'],
    );
    expect(statusTiling['quotedRateCents']).toBe(
      marketTiling['weeks'][0]['quotedRateCents'],
    );
    expect(marketTiling['weeks'].length).toBe(9);
  });

  test('neutral standing reproduces seeded booked crew-days and consistent share', () => {
    const state = baseState();
    const status = dataOf(invoke('get_machinery_status', state, {}));
    const quotes = statusQuotesOf(status);
    for (const quote of quotes) {
      expect(quote['bookedCrewDays']).toBe(quote['seededBookedCrewDays']);
      const implied = Math.round(
        quote['poolCrewDays'] * (1 - quote['remainingCapacityPct'] / 100),
      );
      expect(Math.abs(quote['bookedCrewDays'] - implied)).toBeLessThanOrEqual(
        1,
      );
    }
  });

  test('nine-week scan publishes a slot and fails closed when every week is full', () => {
    const state = baseState();
    const market = dataOf(invoke('get_contractor_market', state, {}));
    expect(market['weekCount']).toBe(9);
    const quotes = market['quotes'] as readonly MarketQuoteRow[];
    for (const quote of quotes) expect(quote['weeks'].length).toBe(9);
    const allFull = Array.from({ length: 9 }, () => 0);
    expect(nextWeekWithCapacity(allFull, 0)).toBeNull();
    const withSlot = Array.from({ length: 9 }, (_, index) =>
      index === 8 ? 100 : 0,
    );
    expect(nextWeekWithCapacity(withSlot, 0)).toBe(8);
  });
});

describe('TDI-M2 - observation carries booking and outlet detail', () => {
  test('a due tiling booking exposes field, week, crew, cost and standing', () => {
    const state = adjustReputation(
      dueBooking(baseState(), 'tiling', 5_000),
      'contractor',
      10,
      'test standing',
    );
    const observation = buildObservation(state);
    const booking = observation.contractor.bookings[0]!;
    expect(booking.service).toBe('tiling');
    expect(booking.fieldId).toBe(firstField(state).id);
    expect(booking.weekIndex).toBeGreaterThanOrEqual(0);
    expect(booking.crewDays).toBe(4);
    expect(booking.lockedCostCents).toBe(5_000);
    expect(observation.contractor.contractorScore).toBe(60);
    expect(
      observation.contractor.bookingsRemainingCapacityPct,
    ).toBeGreaterThanOrEqual(0);
  });

  test('field view publishes outlet state and an unbooked farm stays empty', () => {
    const base = baseState();
    const field = firstField(base);
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          drainage: {
            acres: field.acres,
            tileInstalled: true,
            tile: DEFAULT_TILE_SYSTEM,
            wetSpotFraction: 0,
            waterwayFraction: 0,
            outletBlocked: true,
            outletControl: 'controlled',
          },
        },
      ],
    };
    const observation = buildObservation(state);
    const observed = observation.fields[0]!;
    expect(observed.outletBlocked).toBe(true);
    expect(observed.outletControl).toBe('controlled');

    const empty = buildObservation(base);
    expect(empty.contractor.bookings.length).toBe(0);
    expect(empty.contractor.bookingsRemainingCapacityPct).toBe(100);
  });
});

describe('TDI-M3 - a contractor job does not wear or fuel owned kit', () => {
  test('tiling leaves machine condition and fuel untouched', () => {
    const state = baseState();
    const field = firstField(state);
    const before = state.machinery.machines.map((machine) => ({
      id: machine.machineId,
      condition: machine.condition,
      hours: machine.engineHours,
    }));
    const fuelBefore = accountBalanceCents(state.ledger, 'fuel');
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: 10,
    });
    expect(result.code).toBe('OK');
    const next = result.state as FarmState;
    expect(dataOf(result)['fuelCents']).toBe(0);
    expect(dataOf(result)['wearHours']).toBe(0);
    expect(dataOf(result)['machineId']).toBeNull();
    for (const original of before) {
      const after = next.machinery.machines.find(
        (machine) => machine.machineId === original.id,
      );
      expect(after?.condition).toBe(original.condition);
      expect(after?.engineHours).toBe(original.hours);
    }
    expect(accountBalanceCents(next.ledger, 'fuel')).toBe(fuelBefore);
  });
});

describe('TDI-L1 - named entry points and constants are published', () => {
  test('named tool entries and capacity constants resolve', () => {
    expect(hireContractorToolEntry.tool.name).toBe('hire_contractor');
    expect(getContractorMarketToolEntry.tool.name).toBe(
      'get_contractor_market',
    );
    expect(hireFromRegistry).toBe(hireContractorToolEntry);
    expect(marketFromRegistry).toBe(getContractorMarketToolEntry);
    expect(CONTRACTOR_SERVICE_LABELS.tiling).toBe('Tile drainage installation');
    expect(BASE_RATE_CENTS.tiling).toBeGreaterThan(0);
    expect(PEAK_WEEK.tiling).toBeGreaterThan(0);
    expect(SEASON_SPREAD_WEEKS).toBeGreaterThan(0);
    expect(BASE_POOL_CREW_DAYS.tiling).toBeGreaterThan(0);
    expect(CONTRACTOR_SERVICE_IDS).toContain('tiling');
    expect(
      TOOL_REGISTRY.filter((entry) => entry.name === 'hire_contractor').length,
    ).toBe(1);
    expect(
      TOOL_REGISTRY.filter((entry) => entry.name === 'get_contractor_market')
        .length,
    ).toBe(1);
  });
});

describe('TDI-H1 - a tiling booking with no installable effect never charges', () => {
  test('positive: a frozen field defers the booking with no debit, cash change or standing gain', () => {
    const state = baseState();
    const field = firstField(state);
    const frozen: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, soil: { ...candidate.soil, temperatureC: 0 } }
          : candidate,
      ),
    };
    const due = dueBooking(frozen, 'tiling', 500_000);
    const cashBefore = due.finance.cashCents;
    const structuresBefore = accountBalanceCents(due.ledger, 'structures');
    const expenseBefore = accountBalanceCents(due.ledger, 'contractor_expense');
    const standingBefore = getReputationScore(due, 'contractor');
    const next = settleDueContractorBookings(
      due,
      { ...due.clock, phase: 'night' },
      SEED,
    );
    const booking = next.scheduled.find(
      (item) => item.id === 'CONTRACTOR-tiling-TEST-1',
    );
    expect(booking?.dueDay).toBe(Math.min(365, due.clock.day + 1));
    expect(next.finance.cashCents).toBe(cashBefore);
    expect(accountBalanceCents(next.ledger, 'structures')).toBe(
      structuresBefore,
    );
    expect(accountBalanceCents(next.ledger, 'contractor_expense')).toBe(
      expenseBefore,
    );
    expect(getReputationScore(next, 'contractor')).toBe(standingBefore);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_DEFERRED',
      ),
    ).toBe(true);
  });

  test('negative: a thawed untiled field installs tile, charges once and awards +2 once', () => {
    const state = baseState();
    const field = firstField(state);
    const cost = 500_000;
    const due = dueBooking(state, 'tiling', cost);
    const cashBefore = due.finance.cashCents;
    const structuresBefore = accountBalanceCents(due.ledger, 'structures');
    const standingBefore = getReputationScore(due, 'contractor');
    const once = settleDueContractorBookings(
      due,
      { ...due.clock, phase: 'night' },
      SEED,
    );
    expect(
      once.fields.find((item) => item.id === field.id)?.drainage?.tileInstalled,
    ).toBe(true);
    expect(accountBalanceCents(once.ledger, 'structures')).toBe(
      structuresBefore + cost,
    );
    expect(once.finance.cashCents).toBe(cashBefore - cost);
    expect(getReputationScore(once, 'contractor')).toBe(standingBefore + 2);
    expect(
      once.scheduled.some((item) => item.id === 'CONTRACTOR-tiling-TEST-1'),
    ).toBe(false);
    const again = settleDueContractorBookings(
      once,
      { ...once.clock, phase: 'night' },
      SEED,
    );
    expect(again).toBe(once);
  });
});

describe('TDI-F01 - the capitalised tile asset reconciles to the cash paid', () => {
  test('immediate hire float: NAV tile basis equals the structures debit', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(result.code).toBe('OK');
    const next = result.state as FarmState;
    const drainage = next.fields.find((f) => f.id === field.id)!.drainage!;
    expect(fieldTileDrainageValueCents(drainage)).toBe(
      dataOf(result)['costCents'],
    );
    expect(drainage.tile?.installCostCentsPerAcre).toBe(
      dataOf(result)['ratePerAcre'],
    );
    // One pricing authority: the contractor tiling rate is the catalog tile
    // rate scaled by market capacity/standing, so a contractor never undercuts
    // the public `install_tile` catalog price for the same asset.
    expect(BASE_RATE_CENTS.tiling).toBe(
      DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
    );
    expect(drainage.tile?.installCostCentsPerAcre).toBeGreaterThanOrEqual(
      DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
    );
  });

  test('booked hire settles at the locked paid rate, not the catalog default', () => {
    const state = baseState();
    const field = firstField(state);
    const ratePerAcre = 12_000;
    const cost = ratePerAcre * field.acres;
    const due: FarmState = {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: 'CONTRACTOR-tiling-F01',
          kind: CONTRACTOR_BOOKING_KIND,
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          amountCents: cost,
          productId: 'tiling',
          supplierId: field.id,
          quantity: 4,
          unit: 'crew-days',
          acres: field.acres,
          ratePerAcreCents: ratePerAcre,
          contractorSpec: {
            service: 'tiling',
            fieldId: field.id,
            weekIndex: 0,
            crewDays: 4,
            acres: field.acres,
            startDay: state.clock.day,
            endDay: state.clock.day,
            ratePerAcreCents: ratePerAcre,
          },
        },
      ],
    };
    const next = settleDueContractorBookings(
      due,
      { ...due.clock, phase: 'night' },
      SEED,
    );
    const drainage = next.fields.find((f) => f.id === field.id)!.drainage!;
    expect(fieldTileDrainageValueCents(drainage)).toBe(cost);
    expect(drainage.tile?.installCostCentsPerAcre).toBe(ratePerAcre);
  });
});

describe('TDI-F04 - contractor install carries geometry and install year', () => {
  test('install yields positive waterway/wet-spot fractions and stamps installYearIndex', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(result.code).toBe('OK');
    const drainage = (result.state as FarmState).fields.find(
      (f) => f.id === field.id,
    )!.drainage!;
    const derived = derivedDrainageGeometry({
      slopePct: slopePctForField(field),
      soilClass: field.soilClass,
    });
    expect(drainage.wetSpotFraction).toBe(derived.wetSpotFraction);
    expect(drainage.waterwayFraction).toBe(derived.waterwayFraction);
    expect(drainage.wetSpotFraction).toBeGreaterThan(0);
    expect(drainage.waterwayFraction).toBeGreaterThan(0);
    expect(drainage.installYearIndex).toBe(state.clock.yearIndex);
  });
});

describe('TDI-F03 - settled bookings keep their crew-day drawdown', () => {
  test('settlement writes the crew marker and a same-week quote sees the drawdown', () => {
    const state = baseState();
    const field = firstField(state);
    const week = Math.floor((state.clock.day - 1) / 7);
    const due = dueBooking(state, 'tiling', 480_000);
    const settled = settleDueContractorBookings(
      due,
      { ...due.clock, phase: 'night' },
      SEED,
    );
    expect(bookedCrewDaysForWeek(settled, 'tiling', week)).toBe(4);
    expect(
      settled.programsState?.funds?.[
        `hire_contractor_crew:${settled.clock.yearIndex}:${week}:tiling`
      ],
    ).toBe(4);
  });

  test('a cancelled booking still consumes no crew-days', () => {
    const state = baseState();
    const due = dueBooking(state, 'tiling', 480_000);
    const booking = due.scheduled.at(-1)!;
    const cancelled = invoke('cancel_contractor_booking', due, {
      bookingId: booking.id,
    });
    const next = cancelled.state as FarmState;
    const week = Math.floor((state.clock.day - 1) / 7);
    expect(bookedCrewDaysForWeek(next, 'tiling', week)).toBe(0);
  });
});

describe('TDI-F05 - shared market shares the booking gate drawdown', () => {
  test('an immediate tiling hire reduces get_shared_market tiling capacity', () => {
    const state = baseState();
    const field = firstField(state);
    const before = dataOf(
      invoke('get_shared_market', state, {
        service: 'tiling',
      }),
    ) as {
      contractorCapacity: readonly {
        service: string;
        bookedCrewDays: number;
        availableCrewDays: number;
      }[];
    };
    const beforeRow = before.contractorCapacity.find(
      (row) => row.service === 'tiling',
    )!;
    const hired = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: 10,
    });
    expect(hired.code).toBe('OK');
    const after = dataOf(
      invoke('get_shared_market', hired.state as FarmState, {
        service: 'tiling',
      }),
    ) as typeof before;
    const afterRow = after.contractorCapacity.find(
      (row) => row.service === 'tiling',
    )!;
    expect(afterRow.bookedCrewDays).toBe(beforeRow.bookedCrewDays + 4);
    expect(afterRow.availableCrewDays).toBeLessThan(
      beforeRow.availableCrewDays,
    );
  });
});

describe('TDI-F06 - a pending tiling booking raises an actionable alert', () => {
  test('the alert names cancel_contractor_booking and the 25% penalty', () => {
    const state = dueBooking(baseState(), 'tiling', 48_000);
    const observation = buildObservation(state);
    const alert = observation.alerts?.find((candidate) =>
      String(candidate.id).includes('tiling'),
    );
    expect(alert).toBeDefined();
    expect(alert!.message).toContain('cancel_contractor_booking');
    expect(alert!.message).toContain('12000c');
    expect(alert!.message).toContain('25%');
  });

  test('after settlement no tiling booking alert remains', () => {
    const state = dueBooking(baseState(), 'tiling', 48_000);
    const settled = settleDueContractorBookings(
      state,
      { ...state.clock, phase: 'night' },
      SEED,
    );
    const observation = buildObservation(settled);
    expect(
      observation.alerts?.some((candidate) =>
        String(candidate.id).includes('tiling'),
      ),
    ).toBe(false);
  });
});

describe('TDI-F07 - a tiling booking enforces the offered rate', () => {
  test('a below-quote offer is refused without mutating state', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
      startDay: 8,
      rateCentsPerAcre: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });

  test('an over-market offer is accepted at the quote and echoed as ignored', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
      startDay: 8,
      rateCentsPerAcre: 99_999,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ratePerAcre']).not.toBe(99_999);
    expect(
      (dataOf(result)['ignoredArgs'] as { rateCentsPerAcre: number })
        .rateCentsPerAcre,
    ).toBe(99_999);
  });
});

describe('TDI-F02 - the nine-week horizon is published', () => {
  test('market, status and observation strips all publish nine weeks', () => {
    const state = baseState();
    const market = dataOf(invoke('get_contractor_market', state, {}));
    expect(market['weekCount']).toBe(CONTRACTOR_QUOTE_WEEKS);
    const statusQuotes = statusQuotesOf(
      dataOf(invoke('get_machinery_status', state, {})),
    );
    for (const quote of statusQuotes) {
      expect((quote as unknown as { weeks: unknown[] }).weeks.length).toBe(
        CONTRACTOR_QUOTE_WEEKS,
      );
    }
    const observation = buildObservation(state);
    expect(observation.contractor.quotes?.tiling?.weeks.length).toBe(
      CONTRACTOR_QUOTE_WEEKS,
    );
  });
});

describe('TDI-F10 - one canonical contractor service list', () => {
  test('the tool registry list is the capacity authority and every service quotes', () => {
    expect(CONTRACTOR_SERVICES).toBe(CONTRACTOR_SERVICE_IDS);
    for (const service of PUBLISHED_CONTRACTOR_SERVICES) {
      expect(CONTRACTOR_SERVICE_IDS).toContain(service);
    }
    const view = contractorMarketView(
      baseState(),
      SEED,
      CONTRACTOR_QUOTE_WEEKS,
    );
    for (const service of CONTRACTOR_SERVICE_IDS) {
      expect(view.rows.some((row) => row.service === service)).toBe(true);
    }
  });
});

describe('TDI-F11 - tiling records a tile-specific work-order effect', () => {
  test('the hire order is custom_hire with a tile_install effect marker', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(result.code).toBe('OK');
    const next = result.state as FarmState;
    const order = next.workOrders
      .filter((candidate) => candidate.fieldId === field.id)
      .at(-1)!;
    expect(order.operation).toBe('custom_hire');
    expect(order.effectData?.kind).toBe('tile_install');
  });

  test('the till service does not record a tile_install effect', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(result.code).toBe('OK');
    const next = result.state as FarmState;
    const orders = next.workOrders.filter(
      (candidate) => candidate.fieldId === field.id,
    );
    expect(
      orders.some((order) => order.effectData?.kind === 'tile_install'),
    ).toBe(false);
    expect(
      next.fields.find((candidate) => candidate.id === field.id)?.drainage
        ?.tileInstalled ?? false,
    ).toBe(false);
  });
});

describe('TDI-F12 - tiling requires trafficable ground', () => {
  test('a saturated field is refused with FIELD_NOT_TRAFFICABLE and no charge', () => {
    const state = baseState();
    const field = firstField(state);
    const saturated: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: {
                ...candidate.soil,
                waterMm: candidate.soil.fieldCapacityMm,
              },
            }
          : candidate,
      ),
    };
    const result = invoke('hire_contractor', saturated, {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(result.code).toBe('FIELD_NOT_TRAFFICABLE');
    expect(result.state).toBe(saturated);
    expect(
      accountBalanceCents((result.state as FarmState).ledger, 'structures'),
    ).toBe(accountBalanceCents(state.ledger, 'structures'));
  });

  test('a saturated booked tiling hire defers instead of charging', () => {
    const state = baseState();
    const field = firstField(state);
    const saturated: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: {
                ...candidate.soil,
                waterMm: candidate.soil.fieldCapacityMm,
              },
            }
          : candidate,
      ),
    };
    const due = dueBooking(saturated, 'tiling', 480_000);
    const next = settleDueContractorBookings(
      due,
      { ...due.clock, phase: 'night' },
      SEED,
    );
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_DEFERRED',
      ),
    ).toBe(true);
    expect(
      next.fields.find((candidate) => candidate.id === field.id)?.drainage
        ?.tileInstalled ?? false,
    ).toBe(false);
  });
});
