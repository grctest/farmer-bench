/** Contractor quote surface: eight weeks, dime rounding and state-derived authority. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { contractorRate } from '../src/farmbench/engine/commercial-helpers.ts';
import {
  bookContractor,
  cancellationPenaltyFromCostCents,
  contractorAllocationFactor,
  contractorWeekQuote,
} from '../src/farmbench/engine/contractor-capacity.ts';
import { contractorBookingCancellationCents } from '../src/farmbench/engine/coop-system.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#contractor-quote]]
const catalog = await loadCatalogBundle();
const SEED = 'contractor-quote-seed';
const FIELD_ID = 'F-001';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = SEED,
  withCatalog = true,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, {
    ...(withCatalog ? { catalog } : {}),
    seed,
  });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('published contractor quote surface', () => {
  test('market and machinery status publish exactly eight weeks', () => {
    const state = starter();
    const market = dataOf(invoke('get_contractor_market', state, {}));
    expect(market['weekCount']).toBe(8);
    const quotes = market['quotes'] as {
      readonly weeks: readonly unknown[];
    }[];
    expect(quotes).toHaveLength(9);
    for (const quote of quotes) expect(quote.weeks).toHaveLength(8);

    const status = dataOf(invoke('get_machinery_status', state, {}));
    const contractor = status['contractor'] as {
      readonly quotes: readonly { readonly weeks: readonly unknown[] }[];
    };
    for (const quote of contractor.quotes) expect(quote.weeks).toHaveLength(8);
  });

  test('the booking horizon matches the eight-week quote surface', () => {
    const state = starter();
    const currentWeek = Math.floor((state.clock.day - 1) / 7);
    const result = invoke('hire_contractor', state, {
      service: 'drill',
      fieldId: FIELD_ID,
      startDay: (currentWeek + 8) * 7 + 1,
      bookOnly: true,
    });
    expect(result.code).toBe('CONTRACTOR_UNAVAILABLE');
    const data = dataOf(result);
    expect(data['horizonEndWeek']).toBe(currentWeek + 8);
    expect(data['reason']).toBe(
      'booking window exceeds the eight-week horizon',
    );
  });

  test('quotes and rates are ceiled to whole dimes', () => {
    expect(contractorRate(100, 100)).toBe(100);
    expect(contractorRate(100, 50)).toBe(140);
    const quote = contractorWeekQuote(SEED, 'drill', 0);
    if (quote.quotedRateCents > 0) {
      expect(quote.quotedRateCents % 10).toBe(0);
    }
  });

  test('standing publishes the 0.8-1.2x allocation factor', () => {
    expect(contractorAllocationFactor(0)).toBeCloseTo(0.8, 5);
    expect(contractorAllocationFactor(50)).toBeCloseTo(1, 5);
    expect(contractorAllocationFactor(100)).toBeCloseTo(1.2, 5);
    expect(contractorAllocationFactor(150)).toBeCloseTo(1.2, 5);
    expect(contractorAllocationFactor(Number.NaN)).toBeCloseTo(1, 5);
    const observation = buildObservation(starter());
    const factor = observation.contractor.contractorAllocationFactor;
    expect(factor).toBeGreaterThanOrEqual(0.8);
    expect(factor).toBeLessThanOrEqual(1.2);
  });

  test('a non-default seed drives both observation and market quotes', () => {
    const state = starter();
    const first = dataOf(invoke('get_contractor_market', state, {}, 'seed-a'));
    const second = dataOf(invoke('get_contractor_market', state, {}, 'seed-b'));
    const drillOf = (data: Record<string, unknown>) =>
      (
        data['quotes'] as {
          readonly service: string;
          readonly weeks: readonly { readonly quotedRateCents: number }[];
        }[]
      ).find((quote) => quote.service === 'drill');
    const firstQuote = drillOf(first)?.weeks[0];
    const secondQuote = drillOf(second)?.weeks[0];
    expect(firstQuote?.quotedRateCents).not.toBe(secondQuote?.quotedRateCents);
    const observation = buildObservation(state, { seed: 'seed-a' });
    const drill = observation.contractor.quotes?.drill;
    expect(drill?.weeks[0]?.quotedRateCents).toBe(firstQuote?.quotedRateCents);
  });
});

describe('offered immediate rate is not a pricing authority', () => {
  function plainRate(): number {
    const result = invoke('hire_contractor', starter(), {
      service: 'till',
      fieldId: FIELD_ID,
    });
    expect(result.code).toBe('OK');
    return dataOf(result)['ratePerAcre'] as number;
  }

  test('below-quote and fractional offers are refused before pricing', () => {
    const quote = plainRate();
    const below = invoke('hire_contractor', starter(), {
      service: 'till',
      fieldId: FIELD_ID,
      rateCentsPerAcre: quote - 1,
    });
    expect(below.code).toBe('VALIDATION_ERROR');
    expect(dataOf(below)['quotedRatePerAcre'] as number).toBe(quote);

    const fractional = invoke('hire_contractor', starter(), {
      service: 'till',
      fieldId: FIELD_ID,
      rateCentsPerAcre: quote + 0.5,
    });
    expect(fractional.code).toBe('VALIDATION_ERROR');
  });

  test('an above-quote offer is ignored and the quote is still charged', () => {
    const quote = plainRate();
    const result = invoke('hire_contractor', starter(), {
      service: 'till',
      fieldId: FIELD_ID,
      rateCentsPerAcre: quote + 100,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['ratePerAcre']).toBe(quote);
    expect(data['ignoredArgs']).toEqual({ rateCentsPerAcre: quote + 100 });
  });
});

describe('cancellation and hint authority', () => {
  test('bookings carry no forfeiture field; locked cost is sole basis', () => {
    const result = invoke('hire_contractor', starter(), {
      service: 'hauling',
      fieldId: FIELD_ID,
      startDay: 5,
      bookOnly: true,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const locked = data['lockedCostCents'] as number;
    expect(data['cancellationPenaltyCents']).toBe(
      cancellationPenaltyFromCostCents(locked),
    );
    expect(contractorBookingCancellationCents(locked)).toBe(
      cancellationPenaltyFromCostCents(locked),
    );

    const week = Math.floor((starter().clock.day - 1) / 7);
    const bookable = bookContractor({
      seed: SEED,
      service: 'drill',
      weekIndex: week,
      crewDays: 1,
    });
    if (bookable.ok) {
      expect('cancellationPenaltyCents' in bookable.booking).toBe(false);
    }
  });

  test('the next-week hint uses per-candidate booked-day context', () => {
    const state = starter();
    const week = Math.floor((state.clock.day - 1) / 7);
    const free = [week, week + 1].every((index) => {
      const quote = contractorWeekQuote(SEED, 'drill', index);
      return (
        Math.floor((quote.remainingCapacityPct / 100) * quote.poolCrewDays) >= 1
      );
    });
    expect(free).toBe(true);
    const pool = contractorWeekQuote(SEED, 'drill', week).poolCrewDays;
    const result = bookContractor({
      seed: SEED,
      service: 'drill',
      weekIndex: week,
      crewDays: 1,
      contractorScore: 50,
      bookedCrewDays: pool * 4,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.nextAvailableWeek).toBe(week + 1);

    const explicit = bookContractor({
      seed: SEED,
      service: 'drill',
      weekIndex: week,
      crewDays: 1,
      contractorScore: 50,
      bookedCrewDaysForWeek: (index) => (index === week ? pool * 4 : 0),
    });
    expect(explicit.ok).toBe(false);
    if (explicit.ok) return;
    expect(explicit.nextAvailableWeek).toBe(week + 1);
  });
});

describe('shared market contractor block follows the requested service', () => {
  test('default stays plant; an explicit service selects its own eight weeks', () => {
    const state = starter();
    const defaultBlock = dataOf(
      invoke('get_shared_market', state, {}, SEED, false),
    )['contractor'] as {
      readonly service: string;
      readonly weeks: readonly { readonly service: string }[];
    };
    expect(defaultBlock.service).toBe('plant');
    expect(defaultBlock.weeks).toHaveLength(8);
    expect(defaultBlock.weeks[0]?.service).toBe('plant');

    const tilingBlock = dataOf(
      invoke('get_shared_market', state, { service: 'tiling' }, SEED, false),
    )['contractor'] as {
      readonly service: string;
      readonly weeks: readonly { readonly service: string }[];
    };
    expect(tilingBlock.service).toBe('tiling');
    expect(tilingBlock.weeks).toHaveLength(8);
    expect(tilingBlock.weeks[0]?.service).toBe('tiling');
  });
});

describe('contractor booking standing deltas and quote stamp', () => {
  test('a locked booking publishes its standing deltas before cancelling', () => {
    const result = invoke('hire_contractor', starter(), {
      service: 'hauling',
      fieldId: FIELD_ID,
      startDay: 5,
      bookOnly: true,
    });
    expect(result.code).toBe('OK');
    const observation = buildObservation(result.state);
    const booking = observation.contractor.bookings[0];
    expect(booking).toBeDefined();
    expect(booking?.standingOnSettle).toBe(2);
    expect(booking?.standingOnCancel).toBe(-3);
  });

  test('service quotes carry the day the engine stamped them', () => {
    const state = starter();
    const observation = buildObservation(state);
    expect(observation.contractor.quotes?.spraying?.quotedOnDay).toBe(
      state.clock.day,
    );
    expect(observation.contractor.quotes?.drill?.quotedOnDay).toBe(
      state.clock.day,
    );
  });
});
