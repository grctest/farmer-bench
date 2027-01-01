/** Acceptance regressions for the custom-tillage (`till`) readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  contractorRate,
  CONTRACTOR_RATE_CEILING_MULTIPLE as RATE_CEILING,
} from '../../../src/farmbench/engine/commercial-helpers.ts';
import {
  BASE_RATE_CENTS,
  bookContractor,
  bookedCrewDaysForWeek,
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  type ContractorWeekQuote,
  contractorAdjustedRemainingPct,
  contractorRemainingCapacityPct,
  contractorWeekQuote,
  nextWeekWithCapacityFor,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  adjustReputation,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { soilTrafficabilityReason } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { enableWorkWindows } from '../../../src/farmbench/engine/work-windows.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import fallbacks from '../../../src/farmbench/tools/input-schema-fallbacks.json';
import {
  exportToolSchemas,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';
import {
  normalizeToolArgKeys,
  TOOL_ARG_ALIASES,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-tillage]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-custom-tillage';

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

type RequiredAlternatives = {
  readonly allOf: readonly {
    readonly anyOf: readonly { readonly required: readonly string[] }[];
  }[];
};

type ContractorQuoteRow = {
  readonly service: string;
  readonly quotedRateCents: number;
};

type MarketWeekRow = {
  readonly remainingCapacityPct: number;
  readonly quotedRateCents: number;
};

type MarketQuoteRow = ContractorQuoteRow & {
  readonly weeks: readonly [MarketWeekRow, ...MarketWeekRow[]];
};

function firstField(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('run has no field');
  return field;
}

function fieldOf(state: FarmState, fieldId: string) {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) throw new Error(`missing field ${fieldId}`);
  return field;
}

function withField(
  state: FarmState,
  fieldId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId ? ({ ...field, ...patch } as typeof field) : field,
    ),
  };
}

function dueBooking(
  state: FarmState,
  service: string,
  amountCents: number,
  overrides: Record<string, unknown> = {},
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
        acres: 4,
        ratePerAcreCents: Math.round(amountCents / 4),
        ...overrides,
      },
    ],
  };
}

function night(state: FarmState): FarmState {
  return settleDueContractorBookings(
    state,
    { ...state.clock, phase: 'night' },
    SEED,
  );
}

describe('CT-01 - contractor till obeys the field tillage policy', () => {
  test('no_till refuses the hire without posting cash, ledger or field effect', () => {
    const state = baseState();
    const field = firstField(state);
    const noTill = withField(state, field.id, { tillageSystem: 'no_till' });
    const result = invoke('hire_contractor', noTill, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('TILLAGE_SYSTEM_CONFLICT');
    expect(dataOf(result)['tillageSystem']).toBe('no_till');
    expect(dataOf(result)['enablingTool']).toBe('set_tillage_system');
    expect(result.state).toBe(noTill);
    expect(accountBalanceCents(result.state.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(noTill.ledger, 'contractor_expense'),
    );
    expect(result.state.workOrders.length).toBe(noTill.workOrders.length);
  });

  test('a conventional field still completes a real till pass', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['effect']).toBe('tilled');
    expect(
      accountBalanceCents(result.state.ledger, 'contractor_expense'),
    ).toBeGreaterThan(accountBalanceCents(state.ledger, 'contractor_expense'));
    expect((result.state as FarmState).workOrders.length).toBeGreaterThan(
      state.workOrders.length,
    );
  });
});

describe('CT-02 - honoured bookings earn standing, cancellation does not', () => {
  test('settlement grants +2 with a settled notice', () => {
    const state = dueBooking(baseState(), 'till', 4_000);
    const before = getReputationScore(state, 'contractor');
    const next = night(state);
    expect(getReputationScore(next, 'contractor')).toBe(before + 2);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
  });

  test('cancelling instead drops standing by three and forfeits 25 percent', () => {
    const state = dueBooking(baseState(), 'till', 4_000);
    const before = getReputationScore(state, 'contractor');
    const cashBefore = state.finance.cashCents;
    const id = state.scheduled[state.scheduled.length - 1]?.id ?? '';
    const result = invoke('cancel_contractor_booking', state, {
      bookingId: id,
    });
    expect(result.code).toBe('OK');
    expect(getReputationScore(result.state, 'contractor')).toBe(before - 3);
    expect(dataOf(result)['penaltyCents']).toBe(1_000);
    expect((result.state as FarmState).finance.cashCents).toBe(
      cashBefore - 1_000,
    );
    expect(
      (result.state as FarmState).scheduled.some((item) => item.id === id),
    ).toBe(false);
  });
});

describe('CT-03 - trafficability gates the hire and Night settlement', () => {
  test('a frozen field refuses the hire without a charge', () => {
    const state = baseState();
    const field = firstField(state);
    const frozen = withField(state, field.id, {
      soil: { ...field.soil, temperatureC: 0 },
    });
    const result = invoke('hire_contractor', frozen, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('FIELD_NOT_TRAFFICABLE');
    expect(dataOf(result)['reason']).toBe('frozen');
    expect(dataOf(result)['enablingTool']).toBe('advance_one_day');
    expect(result.state).toBe(frozen);
    expect(accountBalanceCents(result.state.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(frozen.ledger, 'contractor_expense'),
    );
  });

  test('a trafficable field completes the hire', () => {
    const state = baseState();
    const field = firstField(state);
    expect(field.soil.temperatureC).toBeGreaterThanOrEqual(2);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['effect']).toBe('tilled');
  });

  test('a due till booking on frozen ground is deferred, not charged', () => {
    const state = baseState();
    const field = firstField(state);
    const frozen = withField(state, field.id, {
      soil: { ...field.soil, temperatureC: 0 },
    });
    const due = dueBooking(frozen, 'till', 4_000);
    const next = night(due);
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_DEFERRED' &&
          notice.message.includes('frozen'),
      ),
    ).toBe(true);
    expect(accountBalanceCents(next.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(due.ledger, 'contractor_expense'),
    );
    expect(
      next.scheduled.some((item) => item.id === 'CONTRACTOR-till-TEST-1'),
    ).toBe(true);
  });
});

describe('CT-04 - tiling installs drainage, till stays a field pass', () => {
  test('tiling a field installs tile and never posts a till expense', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['effect']).toBe('tile_installed');
    expect(fieldOf(result.state, field.id).drainage?.tileInstalled).toBe(true);
    expect(accountBalanceCents(result.state.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(state.ledger, 'contractor_expense'),
    );
  });

  test('till alone does not install tile', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
    expect(
      fieldOf(result.state, field.id).drainage?.tileInstalled ?? false,
    ).toBe(false);
  });
});

describe('CT-05 - nextAvailableWeek fits the requested crew', () => {
  const quote = (
    weekIndex: number,
    poolCrewDays: number,
    bookedCrewDays: number,
  ): ContractorWeekQuote => ({
    service: 'till',
    weekIndex,
    poolCrewDays,
    bookedCrewDays,
    remainingCapacityPct: contractorRemainingCapacityPct(
      poolCrewDays,
      bookedCrewDays,
    ),
    baseRateCents: BASE_RATE_CENTS.till ?? 2500,
    quotedRateCents: 2_500,
    index: 0,
  });

  test('skips a week whose physical pool cannot hold the crew', () => {
    const quotes = [quote(0, 30, 28), quote(1, 30, 10)];
    expect(nextWeekWithCapacityFor(quotes, 0, 4)).toBe(1);
  });

  test('returns null when no week fits and rejects invalid crew sizes', () => {
    expect(nextWeekWithCapacityFor([quote(0, 30, 29)], 0, 4)).toBeNull();
    expect(() => nextWeekWithCapacityFor([quote(0, 30, 0)], 0, 0)).toThrow();
  });
});

describe('CT-06 - hire_contractor schema requires a service and a field', () => {
  test('exported provider schema declares named required alternatives', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'hire_contractor',
    );
    expect(schema).toBeDefined();
    if (schema === undefined) throw new Error('missing hire_contractor schema');
    const alternatives = (schema.inputSchema as RequiredAlternatives).allOf;
    expect(
      alternatives.some((group) =>
        group.anyOf.some((option) => option.required.includes('service')),
      ),
    ).toBe(true);
    expect(
      alternatives.some((group) =>
        group.anyOf.some((option) => option.required.includes('fieldId')),
      ),
    ).toBe(true);
  });

  test('dispatcher validation rejects empty args but accepts a real hire', () => {
    const tool = TOOL_REGISTRY.find(
      (entry) => entry.name === 'hire_contractor',
    );
    if (tool === undefined) throw new Error('missing hire_contractor');
    expect(validateToolArgs(tool, {}).ok).toBe(false);
    expect(
      validateToolArgs(tool, { service: 'till', fieldId: 'F-001' }).ok,
    ).toBe(true);
  });
});

describe('CT-07 - booking_id is expressible by a provider', () => {
  test('snake alias is normalized and listed in the fallback schema', () => {
    expect(TOOL_ARG_ALIASES['booking_id']).toBe('bookingId');
    expect(normalizeToolArgKeys({ booking_id: 'CONTRACTOR-till-1' })).toEqual({
      booking_id: 'CONTRACTOR-till-1',
      bookingId: 'CONTRACTOR-till-1',
    });
    const keys = (fallbacks.tools as Record<string, string[]>)[
      'cancel_contractor_booking'
    ];
    expect(keys).toContain('booking_id');
  });

  test('the snake alias cancels a real booking', () => {
    const state = dueBooking(baseState(), 'till', 4_000);
    const id = state.scheduled[state.scheduled.length - 1]?.id ?? '';
    const result = invoke('cancel_contractor_booking', state, {
      booking_id: id,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['bookingId']).toBe(id);
  });
});

describe('CT-08 - one ceiling constant drives the rate cap', () => {
  test('the published ceiling caps the till curve at 6250 cents', () => {
    expect(CONTRACTOR_RATE_CEILING_MULTIPLE).toBe(RATE_CEILING);
    expect(CONTRACTOR_RATE_CEILING_MULTIPLE).toBe(2.5);
    expect(contractorRate(BASE_RATE_CENTS.till ?? 2500, 0.0001)).toBe(
      (BASE_RATE_CENTS.till ?? 2500) * CONTRACTOR_RATE_CEILING_MULTIPLE,
    );
  });
});

describe('CT-09 - standing cannot buy crews beyond the physical pool', () => {
  test('a high-score farm is capped at the physically free crew-days', () => {
    const quote = contractorWeekQuote(SEED, 'till', 5);
    const physical = Math.floor(
      (contractorRemainingCapacityPct(
        quote.poolCrewDays,
        quote.bookedCrewDays,
      ) /
        100) *
        quote.poolCrewDays,
    );
    expect(physical).toBeGreaterThan(0);
    const result = bookContractor({
      seed: SEED,
      service: 'till',
      weekIndex: 5,
      crewDays: physical + 1,
      contractorScore: 100,
    });
    expect(result.ok).toBe(false);
  });

  test('neutral standing leaves the physical percentage unchanged', () => {
    const quote = contractorWeekQuote(SEED, 'till', 5);
    expect(
      contractorAdjustedRemainingPct(quote, { contractorScore: 50 }),
    ).toBeCloseTo(Math.round(quote.remainingCapacityPct * 100) / 100, 6);
  });
});

describe('CT-10 - the nine-week booking horizon is enforced', () => {
  test('a far-future window is refused with a rebooking hint', () => {
    const state = baseState();
    const field = firstField(state);
    const currentWeek = Math.floor((state.clock.day - 1) / 7);
    const farDay = (currentWeek + 10) * 7 + 1;
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      bookOnly: true,
      startDay: farDay,
    });
    expect(result.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(dataOf(result)['horizonEndWeek']).toBe(currentWeek + 9);
    expect('nextAvailableWeek' in dataOf(result)).toBe(true);
  });

  test('a window inside the horizon books', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      bookOnly: true,
      startDay: state.clock.day + 7,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['booked']).toBe(true);
  });
});

describe('CT-11 - observation names the pending hire and next tool', () => {
  test('booking detail and a cancel alert are observable', () => {
    const state = baseState();
    const field = firstField(state);
    const booked = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      bookOnly: true,
      startDay: state.clock.day + 7,
    });
    expect(booked.code).toBe('OK');
    const next = booked.state as FarmState;
    const view = buildObservation(next, { seed: SEED });
    const booking = view.contractor.bookings.find(
      (item) => item.service === 'till',
    );
    expect(booking).toBeDefined();
    expect(booking?.fieldId).toBe(field.id);
    expect(booking?.crewDays).toBeGreaterThan(0);
    expect(booking?.weekIndex).toBeGreaterThanOrEqual(0);
    expect(booking?.status).toBe('locked');
    expect(
      domainObservationAlerts(next, SEED).some(
        (alert) =>
          alert.id.startsWith('contractor:till:') &&
          alert.enablingTool === 'cancel_contractor_booking',
      ),
    ).toBe(true);
  });
});

describe('CT-12 - the daily observation carries the till quote surface', () => {
  test('observation till quotes agree with the market read', () => {
    const state = baseState();
    const view = buildObservation(state, { seed: SEED });
    const quotes = view.contractor.quotes?.till;
    expect(quotes).toBeDefined();
    expect(quotes?.weeks.length).toBe(9);
    const market = dataOf(invoke('get_contractor_market', state, {}));
    const marketQuotes = market['quotes'] as readonly MarketQuoteRow[];
    const tillMarket = marketQuotes.find(
      (candidate) => candidate.service === 'till',
    );
    if (tillMarket === undefined) throw new Error('missing till market quote');
    expect(tillMarket.weeks[0].remainingCapacityPct).toBeCloseTo(
      quotes?.weeks[0]?.remainingCapacityPct ?? -1,
      6,
    );
    const observedRate = quotes?.weeks[0]?.quotedRateCents;
    if (observedRate === undefined)
      throw new Error('missing observed till rate');
    expect(tillMarket.weeks[0].quotedRateCents).toBe(observedRate);
  });
});

describe('CT-13 - both market reads quote the adjusted rate', () => {
  test('a low standing changes both published rates together', () => {
    const state = baseState();
    const low = adjustReputation(state, 'contractor', -50, 'read parity test');
    const market = dataOf(invoke('get_contractor_market', low, {}));
    const status = dataOf(invoke('get_machinery_status', low, {}));
    const marketQuotes = market['quotes'] as readonly MarketQuoteRow[];
    const marketTill = marketQuotes.find(
      (candidate) => candidate.service === 'till',
    );
    if (marketTill === undefined) throw new Error('missing till market quote');
    const statusQuotes = (
      status['contractor'] as { readonly quotes: readonly ContractorQuoteRow[] }
    ).quotes;
    const statusTill = statusQuotes.find(
      (candidate) => candidate.service === 'till',
    );
    if (statusTill === undefined) throw new Error('missing till status quote');
    expect(marketTill.weeks[0].quotedRateCents).toBe(
      statusTill.quotedRateCents,
    );
    expect(market['contractorScore']).toBe(0);
  });
});

describe('CT-14 - booked acres are persisted and used at settlement', () => {
  test('booked acres and rate are persisted and settlement charges the locked cost once', () => {
    const state = baseState();
    const field = firstField(state);
    const booked = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      bookOnly: true,
      startDay: state.clock.day + 7,
    });
    expect(booked.code).toBe('OK');
    const bookedState = booked.state as FarmState;
    const id = dataOf(booked)['bookingId'] as string;
    const item = bookedState.scheduled.find((candidate) => candidate.id === id);
    expect(item?.acres).toBe(field.acres);
    expect(item?.ratePerAcreCents).toBeGreaterThan(0);
    const expenseBefore = accountBalanceCents(
      state.ledger,
      'contractor_expense',
    );
    const settled = settleDueContractorBookings(
      bookedState,
      {
        ...bookedState.clock,
        day: item?.dueDay ?? bookedState.clock.day,
        phase: 'night',
      },
      SEED,
    );
    expect(accountBalanceCents(settled.ledger, 'contractor_expense')).toBe(
      expenseBefore + (item?.amountCents ?? 0),
    );
    expect(settled.scheduled.some((candidate) => candidate.id === id)).toBe(
      false,
    );
  });
});

describe('CT-15 - shared market publishes the contractor authority', () => {
  test('get_shared_market returns a source label and capacity', () => {
    const result = invoke('get_shared_market', baseState(), {});
    expect(result.code).toBe('OK');
    expect(['npc_arena', 'seeded_regional_market']).toContain(
      String(dataOf(result)['contractorSource']),
    );
    expect(Array.isArray(dataOf(result)['contractorCapacity'])).toBe(true);
  });
});

describe('CT-16 - acres must be a positive safe integer', () => {
  test('fractional acres are rejected without mutating state', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 1.5,
    });
    expect(result.code).not.toBe('OK');
    expect(result.state).toBe(state);
    expect(accountBalanceCents(result.state.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(state.ledger, 'contractor_expense'),
    );
  });

  test('integer acres charge safe-integer cash', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
    expect(Number.isSafeInteger(dataOf(result)['costCents'])).toBe(true);
  });
});

describe('CT-17 - a pure crew hire leaves owned machines and fuel untouched', () => {
  test('no machine is worn and no fuel expense is posted', () => {
    const state = baseState();
    const field = firstField(state);
    const fuelBefore = accountBalanceCents(state.ledger, 'fuel');
    const machinesBefore = state.machinery.machines.map(
      (machine) => machine.engineHours,
    );
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['wearHours']).toBe(0);
    expect(dataOf(result)['fuelCents']).toBe(0);
    expect(dataOf(result)['machineId']).toBeNull();
    expect(
      (result.state as FarmState).machinery.machines.map(
        (machine) => machine.engineHours,
      ),
    ).toEqual(machinesBefore);
    expect(
      accountBalanceCents((result.state as FarmState).ledger, 'fuel'),
    ).toBe(fuelBefore);
  });
});

describe('hire description reflects the real field effects', () => {
  test('tiling is named as an installation, not a tillage pass', () => {
    const tool = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'hire_contractor',
    );
    if (tool === undefined) throw new Error('missing hire_contractor');
    expect(tool.description).toContain('tiling');
    expect(tool.description).toContain('installs the tile system');
    expect(tool.description).toContain('completed hire');
  });
});

function withClosedWorkWindow(
  state: FarmState,
  smokeIndex = 80,
  lightningWindow = false,
): FarmState {
  const enabled = enableWorkWindows(state, SEED);
  const today = enabled.extendedSystems?.workWindow?.today;
  if (today === undefined) throw new Error('missing work window seam');
  return {
    ...enabled,
    extendedSystems: {
      ...enabled.extendedSystems,
      workWindow: {
        today: { ...today, smokeIndex, lightningWindow },
      },
    },
  };
}

describe('CT-18 - the published quote is the rate that is charged', () => {
  test('a standing rise or fall leaves the published quote equal to the charge', () => {
    for (const delta of [20, -20]) {
      const state = adjustReputation(
        baseState(),
        'contractor',
        delta,
        'published-quote parity',
      );
      const field = firstField(state);
      const market = dataOf(invoke('get_contractor_market', state, {}));
      const marketQuotes = market['quotes'] as readonly MarketQuoteRow[];
      const marketTill = marketQuotes.find(
        (candidate) => candidate.service === 'till',
      );
      if (marketTill === undefined) throw new Error('missing till quote');
      const futureQuote = marketTill.weeks[1];
      const booked = invoke('hire_contractor', state, {
        service: 'till',
        fieldId: field.id,
        bookOnly: true,
        startDay: state.clock.day + 7,
        rateCentsPerAcre: futureQuote.quotedRateCents,
      });
      expect(booked.code).toBe('OK');
      expect(dataOf(booked)['ratePerAcre']).toBe(futureQuote.quotedRateCents);
      expect(dataOf(booked)['quotedRatePerAcre']).toBe(
        futureQuote.quotedRateCents,
      );
      expect(dataOf(booked)['ignoredArgs']).toBeUndefined();
    }
  });

  test('machinery status, observation and market publish the same till rate', () => {
    const state = adjustReputation(
      baseState(),
      'contractor',
      30,
      'published-quote surfaces',
    );
    const market = dataOf(invoke('get_contractor_market', state, {}));
    const marketTill = (market['quotes'] as readonly MarketQuoteRow[]).find(
      (candidate) => candidate.service === 'till',
    );
    if (marketTill === undefined) throw new Error('missing till quote');
    const status = dataOf(invoke('get_machinery_status', state, {}));
    const statusTill = (
      status['contractor'] as {
        readonly quotes: readonly ContractorQuoteRow[];
      }
    ).quotes.find((candidate) => candidate.service === 'till');
    if (statusTill === undefined) throw new Error('missing status quote');
    expect(statusTill.quotedRateCents).toBe(
      marketTill.weeks[0].quotedRateCents,
    );
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.contractor.quotes?.till?.weeks[0]?.quotedRateCents).toBe(
      marketTill.weeks[0].quotedRateCents,
    );
    const competitors = dataOf(invoke('get_competitors', state, {}));
    const competitorTill = (
      competitors['contractorCapacity'] as
        | readonly {
            readonly service: string;
            readonly quotedRateCents: number;
          }[]
        | undefined
    )?.find((candidate) => candidate.service === 'till');
    expect(competitorTill?.quotedRateCents).toBe(
      marketTill.weeks[0].quotedRateCents,
    );
  });
});

describe('CT-19 - contractor till stamps the prepared-seedbed seam', () => {
  test('an immediate hire stamps seedbedPrepared for the current year', () => {
    const state = baseState();
    const field = firstField(state);
    expect(field.seedbedPrepared ?? false).toBe(false);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
    const after = fieldOf(result.state, field.id);
    expect(after.seedbedPrepared).toBe(true);
    expect(after.seedbedYearIndex).toBe(
      (result.state as FarmState).clock.yearIndex,
    );
    expect(after.seedbedQuality ?? 0).toBeGreaterThan(0);
  });

  test('a booked till stamps the seam at Night settlement', () => {
    const state = dueBooking(baseState(), 'till', 4_000);
    const field = firstField(state);
    expect(field.seedbedPrepared ?? false).toBe(false);
    const next = night(state);
    const after = fieldOf(next, field.id);
    expect(after.seedbedPrepared).toBe(true);
    expect(after.seedbedYearIndex).toBe(next.clock.yearIndex);
    expect(after.seedbedQuality ?? 0).toBeGreaterThan(0);
  });

  test('depthCm and passes are validated and applied', () => {
    const state = baseState();
    const field = firstField(state);
    const shallow = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
      depthCm: 5,
    });
    expect(shallow.code).toBe('OK');
    expect(fieldOf(shallow.state, field.id).seedbedPrepared).toBe(false);
    const rejected = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
      depthCm: 50,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.state).toBe(state);
  });

  test('a no-till refusal leaves the seedbed unprepared', () => {
    const state = baseState();
    const field = firstField(state);
    const noTill = withField(state, field.id, { tillageSystem: 'no_till' });
    const result = invoke('hire_contractor', noTill, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('TILLAGE_SYSTEM_CONFLICT');
    expect(fieldOf(result.state, field.id).seedbedPrepared ?? false).toBe(
      false,
    );
  });
});

describe('CT-20 - contractor till obeys the outdoor work-window gate', () => {
  test('an immediate till is refused during a smoke restriction', () => {
    const state = withClosedWorkWindow(baseState(), 80, false);
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(result)['code']).toBe('WORK_WINDOW_CLOSED');
    expect(dataOf(result)['reason']).toBe('SMOKE_RESTRICTED');
    expect(result.state).toBe(state);
    expect(accountBalanceCents(result.state.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(state.ledger, 'contractor_expense'),
    );
    expect(fieldOf(result.state, field.id).seedbedPrepared ?? false).toBe(
      false,
    );
  });

  test('a lightning window also refuses an immediate till', () => {
    const state = withClosedWorkWindow(baseState(), 0, true);
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(result)['reason']).toBe('LIGHTNING_WINDOW');
  });

  test('a due till booking on a closed window is deferred, not charged', () => {
    const state = withClosedWorkWindow(
      dueBooking(baseState(), 'till', 4_000),
      80,
      false,
    );
    const next = night(state);
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_DEFERRED' &&
          notice.message.includes('outdoor work window'),
      ),
    ).toBe(true);
    expect(accountBalanceCents(next.ledger, 'contractor_expense')).toBe(
      accountBalanceCents(state.ledger, 'contractor_expense'),
    );
    expect(
      next.scheduled.some((item) => item.id === 'CONTRACTOR-till-TEST-1'),
    ).toBe(true);
  });

  test('an open window still completes the hire', () => {
    const state = baseState();
    const field = firstField(state);
    const result = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('OK');
  });
});

describe('CT-21 - settled bookings keep their crew-days drawn down', () => {
  test('a settled till booking leaves the weekly marker behind', () => {
    const state = dueBooking(baseState(), 'till', 4_000);
    const weekIndex = Math.floor((state.clock.day - 1) / 7);
    const before = bookedCrewDaysForWeek(
      state,
      'till',
      weekIndex,
      state.clock.yearIndex,
    );
    expect(before).toBe(4);
    const next = night(state);
    expect(
      next.scheduled.some((item) => item.id === 'CONTRACTOR-till-TEST-1'),
    ).toBe(false);
    expect(
      bookedCrewDaysForWeek(next, 'till', weekIndex, state.clock.yearIndex),
    ).toBe(before);
    expect(
      bookedCrewDaysForWeek(next, 'till', weekIndex + 1, state.clock.yearIndex),
    ).toBe(0);
  });
});

describe('CT-22 - till trafficability is tile-aware', () => {
  test('a tile-drained saturated field stays workable while a drainless one refuses', () => {
    const state = baseState();
    const field = firstField(state);
    const span = field.soil.fieldCapacityMm - field.soil.wiltingPointMm;
    const dampSoil = {
      ...field.soil,
      waterMm: field.soil.wiltingPointMm + 0.955 * span,
      pondDepthMm: undefined,
    };
    expect(soilTrafficabilityReason(dampSoil)).toBe('saturated');

    const tiled = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: 4,
    });
    expect(tiled.code).toBe('OK');
    const tiledState = withField(tiled.state as FarmState, field.id, {
      soil: dampSoil,
    });
    const drainless = withField(baseState(), field.id, { soil: dampSoil });
    const refused = invoke('hire_contractor', drainless, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(refused.code).toBe('FIELD_NOT_TRAFFICABLE');
    const allowed = invoke('hire_contractor', tiledState, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(allowed.code).toBe('OK');
  });

  test('frozen ground stays refused even with working tile', () => {
    const state = baseState();
    const field = firstField(state);
    const tiled = invoke('hire_contractor', state, {
      service: 'tiling',
      fieldId: field.id,
      acres: 4,
    });
    const frozen = withField(tiled.state as FarmState, field.id, {
      soil: { ...field.soil, temperatureC: 0 },
    });
    const result = invoke('hire_contractor', frozen, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(result.code).toBe('FIELD_NOT_TRAFFICABLE');
    expect(dataOf(result)['reason']).toBe('frozen');
  });
});

describe('CT-23 - shared market matches the contractor tools after an immediate hire', () => {
  test('shared market and contractor market agree on booked crew-days', () => {
    const state = baseState();
    const field = firstField(state);
    const hired = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field.id,
      acres: 4,
    });
    expect(hired.code).toBe('OK');
    const after = hired.state as FarmState;
    const shared = dataOf(
      invoke('get_shared_market', after, { service: 'till' }),
    );
    const sharedTill = (
      shared['contractorCapacity'] as readonly {
        readonly service: string;
        readonly bookedCrewDays: number;
      }[]
    ).find((candidate) => candidate.service === 'till');
    if (sharedTill === undefined) throw new Error('missing shared till row');
    expect(sharedTill.bookedCrewDays).toBeGreaterThan(0);

    const market = dataOf(invoke('get_contractor_market', after, {}));
    const marketTill = (
      market['quotes'] as readonly (ContractorQuoteRow & {
        readonly weeks: readonly { readonly bookedCrewDays: number }[];
      })[]
    ).find((candidate) => candidate.service === 'till');
    if (marketTill === undefined) throw new Error('missing market till row');
    expect(marketTill.weeks[0]?.bookedCrewDays).toBe(sharedTill.bookedCrewDays);

    const status = dataOf(invoke('get_machinery_status', after, {}));
    const statusTill = (
      status['contractor'] as {
        readonly quotes: readonly (ContractorQuoteRow & {
          readonly bookedCrewDays: number;
        })[];
      }
    ).quotes.find((candidate) => candidate.service === 'till');
    if (statusTill === undefined) throw new Error('missing status till row');
    expect(statusTill.bookedCrewDays).toBe(sharedTill.bookedCrewDays);

    expect(
      (
        shared['contractor'] as {
          readonly weeks: readonly { readonly bookedCrewDays: number }[];
        }
      ).weeks[0]?.bookedCrewDays,
    ).toBe(sharedTill.bookedCrewDays);
  });
});
