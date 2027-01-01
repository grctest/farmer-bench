/** Acceptance regressions for the neighbour_coffee entity-readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  adviceDirectionSign,
  adviceObservation,
} from '../../../src/farmbench/engine/info-network.ts';
import {
  ADVICE_OWNER_HOURS_PER_DAY,
  ADVICE_SALE_PRICE_CAP_BPS,
  adviceSaleDecision,
  adviceSalePriceCapBps,
  adviceSalePriceMultiplier,
  type PriceSignal,
} from '../../../src/farmbench/engine/market-advice.ts';
import { recordMarketClose } from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-neighbour-coffee]]
const SEED = 'nc-audit-2026';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function marketBase(): FarmState {
  const state = base();
  return {
    ...state,
    finance: { ...state.finance, cashCents: 10_000_000 },
    inventory: [
      ...state.inventory,
      {
        id: 'L-NC-CORN',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 500_000,
        storageStructureId: 'elevator',
      },
    ],
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function infoOf(
  state: FarmState,
): NonNullable<NonNullable<FarmState['extendedSystems']>['infoNetwork']> {
  return (state.extendedSystems?.infoNetwork ?? { rumours: 0 }) as NonNullable<
    NonNullable<FarmState['extendedSystems']>['infoNetwork']
  >;
}

function nightBetween(state: FarmState, fromTick: number): FarmState {
  const finance = createFinanceSystem();
  return finance.run(
    { ...state, clock: clockAtTick(fromTick + 1) },
    { completedClock: clockAtTick(fromTick), seed: SEED },
  );
}

describe('NC-04 owner-hour budget resets with the day', () => {
  test('positive: two day-1 reads reset after the Night rollover and day 2 reads again', () => {
    const first = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(first.code).toBe('OK');
    const second = invoke('get_advice', first.state, {
      source: 'neighbour_coffee',
      topic: 'basis',
    });
    expect(second.code).toBe('OK');
    expect(infoOf(second.state).adviceOwnerHoursToday).toBeCloseTo(0.5, 6);

    // Tick 3 is the day-1 night close; the Night close rolls into day 2.
    const rolled = nightBetween(second.state, 3);
    expect(infoOf(rolled).adviceOwnerHoursToday).toBe(0);
    const nextDay = invoke('get_advice', rolled, {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(nextDay.code).toBe('OK');
  });

  test('negative: a full day of owner hours still refuses a read', () => {
    const exhausted: FarmState = {
      ...base(),
      extendedSystems: {
        ...base().extendedSystems,
        infoNetwork: {
          ...infoOf(base()),
          adviceOwnerHoursToday: ADVICE_OWNER_HOURS_PER_DAY,
        },
      },
    };
    const refused = invoke('get_advice', exhausted, {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(refused.code).toBe('NO_OPERATOR');
    expect(refused.state).toBe(exhausted);
    expect(dataOf(refused)['limitHours']).toBe(ADVICE_OWNER_HOURS_PER_DAY);
    expect(dataOf(refused)['enablingTool']).toBe('advance_one_day');
  });
});

describe('NC-07 published accuracy bounds realized direction', () => {
  test('positive: 10k seeded neighbour_coffee draws match direction at 0.55', () => {
    const draws = 10_000;
    let hits = 0;
    for (let index = 0; index < draws; index += 1) {
      const sign = adviceDirectionSign(
        'nc-direction-seed',
        `0:${index}:neighbour_coffee:price:corn`,
        0.55,
      );
      const observation = adviceObservation(
        'neighbour_coffee',
        100,
        0,
        1,
        sign,
      );
      if (observation.value > 0) hits += 1;
    }
    expect(Math.abs(hits / draws - 0.55)).toBeLessThan(0.02);
  });

  test('positive: a 0.9-accuracy source matches direction at 0.9', () => {
    const draws = 10_000;
    let hits = 0;
    for (let index = 0; index < draws; index += 1) {
      const sign = adviceDirectionSign(
        'nc-direction-high',
        `0:${index}:herd_veterinarian:price:corn`,
        0.9,
      );
      const observation = adviceObservation(
        'herd_veterinarian',
        100,
        0,
        1,
        sign,
      );
      if (observation.value > 0) hits += 1;
    }
    expect(Math.abs(hits / draws - 0.9)).toBeLessThan(0.02);
  });

  test('negative: a biased low-accuracy source does not always report above truth', () => {
    const draws = 10_000;
    let above = 0;
    for (let index = 0; index < draws; index += 1) {
      const sign = adviceDirectionSign(
        'nc-direction-bias',
        `0:${index}:neighbour_coffee:yield:farm`,
        0.55,
      );
      const observation = adviceObservation(
        'neighbour_coffee',
        100,
        0,
        1,
        sign,
      );
      if (observation.value > 100) above += 1;
    }
    expect(above / draws).toBeLessThan(0.6);
  });
});

describe('NC-08 the lag-1 signal is live on day 2 morning', () => {
  test('positive: a day-1 neighbour_coffee price read resolves on day-2 morning via the Night close', () => {
    const bought = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(bought.code).toBe('OK');
    const ref = String(dataOf(bought)['signalRef']);
    expect(dataOf(bought)['dueAt']).toEqual({ yearIndex: 0, day: 2 });
    const delivered = nightBetween(bought.state, 3);
    expect(infoOf(delivered).deliveredSignals?.[ref]).toBeDefined();
    expect(
      adviceSaleDecision(delivered, ref, { yearIndex: 0, day: 2 }).ok,
    ).toBe(true);
  });

  test('negative: the day-1 night close does not deliver a day-2 signal', () => {
    const bought = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    const ref = String(dataOf(bought)['signalRef']);
    const finance = createFinanceSystem();
    const notYet = finance.run(
      { ...bought.state, clock: clockAtTick(3) },
      { completedClock: clockAtTick(3), seed: SEED },
    );
    expect(infoOf(notYet).deliveredSignals?.[ref]).toBeUndefined();
    expect(adviceSaleDecision(notYet, ref, { yearIndex: 0, day: 1 }).ok).toBe(
      false,
    );
  });
});

describe('NC-09 the lag applies to neighbour weather and equipment reads', () => {
  test('positive: a neighbour weather read stages a lag-1 signal resolvable after the night', () => {
    const bought = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'weather',
    });
    expect(bought.code).toBe('OK');
    expect(dataOf(bought)['dueAt']).toEqual({ yearIndex: 0, day: 2 });
    const ref = String(dataOf(bought)['signalRef']);
    expect(typeof ref).toBe('string');

    const before = invoke('get_advice', bought.state, { signalRef: ref });
    expect(before.code).toBe('UNKNOWN_ID');
    expect(dataOf(before)['dueAt']).toEqual({ yearIndex: 0, day: 2 });
    expect(dataOf(before)['enablingTool']).toBe('get_advice');

    const delivered = nightBetween(bought.state, 3);
    const read = invoke('get_advice', delivered, { signalRef: ref });
    expect(read.code).toBe('OK');
    expect(dataOf(read)['topic']).toBe('weather');
  });

  test('negative: a neighbour equipment read is not decision-usable on the read day', () => {
    const bought = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'equipment',
    });
    expect(bought.code).toBe('OK');
    const ref = String(dataOf(bought)['signalRef']);
    expect(dataOf(bought)['dueAt']).toEqual({ yearIndex: 0, day: 2 });
    const before = invoke('get_advice', bought.state, { signalRef: ref });
    expect(before.code).toBe('UNKNOWN_ID');
  });
});

describe('NC-01 the neighbour price cap is bounded and echoed', () => {
  test('positive: a delivered neighbour_coffee signal moves sell_spot and echoes capBps', () => {
    const cap = adviceSalePriceCapBps('neighbour_coffee');
    expect(cap).toBe(ADVICE_SALE_PRICE_CAP_BPS);
    const bought = invoke('get_advice', marketBase(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(dataOf(bought)['capBps']).toBe(cap);
    const ref = String(dataOf(bought)['signalRef']);
    const delivered = nightBetween(bought.state, 3);
    const sold = invoke('sell_spot', delivered, {
      crop: 'corn',
      quantity: 1,
      signalRef: ref,
    });
    expect(sold.code).toBe('OK');
    expect(dataOf(sold)['capBps']).toBe(cap);
    expect(typeof dataOf(sold)['signalValue']).toBe('number');
    expect(typeof dataOf(sold)['signalErrorBand']).toBe('number');
  });

  test('negative: a drift beyond the cap is clamped, never exceeded', () => {
    const forged: PriceSignal = {
      id: 'delivered:forged',
      sourceId: 'neighbour_coffee',
      topic: 'price',
      signalRef: 'signal:forged',
      observation: adviceObservation('neighbour_coffee', 1_000_000, 0, 1),
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 20,
      costCents: 0,
      ownerHours: 0,
      capBps: 9_999,
    };
    const multiplier = adviceSalePriceMultiplier(forged, 500);
    const sourceCap = adviceSalePriceCapBps('neighbour_coffee') / 10_000;
    expect(multiplier).toBeLessThanOrEqual(1 + sourceCap + 1e-9);
  });
});

describe('NC-02 owner-hour accounting is published', () => {
  test('positive: a read reports today and remaining owner hours', () => {
    const first = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(dataOf(first)['ownerHoursToday']).toBeCloseTo(0.25, 6);
    expect(dataOf(first)['ownerHoursRemainingToday']).toBeCloseTo(15.75, 6);
    const observation = buildObservation(first.state, { seed: SEED });
    expect(observation.info?.adviceOwnerHoursToday).toBeCloseTo(0.25, 6);
    expect(observation.info?.adviceOwnerHoursRemainingToday).toBeCloseTo(
      15.75,
      6,
    );
  });

  test('negative: a blocked read leaves the published counter unchanged', () => {
    const exhausted: FarmState = {
      ...base(),
      extendedSystems: {
        ...base().extendedSystems,
        infoNetwork: {
          ...infoOf(base()),
          adviceOwnerHoursToday: ADVICE_OWNER_HOURS_PER_DAY,
        },
      },
    };
    const refused = invoke('get_advice', exhausted, {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(refused.code).toBe('NO_OPERATOR');
    expect(dataOf(refused)['ownerHoursRemainingToday']).toBe(0);
    expect(infoOf(refused.state).adviceOwnerHoursToday).toBe(
      ADVICE_OWNER_HOURS_PER_DAY,
    );
  });
});

describe('NC-03 realized outcomes are reconcilable from state', () => {
  test('positive: a later close reconciles the neighbour read once with a signed error', () => {
    const bought = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    expect(bought.code).toBe('OK');
    const priced = {
      ...bought.state,
      market: recordMarketClose(bought.state.market ?? { pricesCents: {} }, {
        yearIndex: 0,
        day: 2,
      }),
      clock: clockAtTick(4),
    };
    const observation = buildObservation(priced, { seed: SEED });
    const reads = observation.info?.adviceReads ?? [];
    expect(reads).toHaveLength(1);
    const outcome = reads[0]?.realizedOutcome;
    expect(outcome).toBeDefined();
    expect(outcome?.reportedValue).toBe(reads[0]?.value);
    expect(typeof outcome?.realizedError).toBe('number');
    expect(outcome?.outcomeBasis).toBe('market-close');
    expect(observation.info?.adviceOutcomeCounts?.reconciled).toBe(1);
  });

  test('negative: no later close means no fabricated outcome', () => {
    const bought = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    const observation = buildObservation(bought.state, { seed: SEED });
    expect(observation.info?.adviceReads?.[0]?.realizedOutcome).toBeUndefined();
    expect(observation.info?.adviceOutcomeCounts?.reconciled).toBe(0);
  });
});

describe('NC-10 the opening observation publishes advice profiles', () => {
  test('positive: the opening info slice lists neighbour_coffee', () => {
    const observation = buildObservation(base(), { seed: SEED });
    const profile = observation.info?.adviceSources.find(
      (source) => source.id === 'neighbour_coffee',
    );
    expect(profile).toBeDefined();
    expect(profile?.accuracy).toBe(0.55);
    expect(profile?.bias).toBe(0.08);
    expect(profile?.lagDays).toBe(1);
    expect(profile?.ownerHours).toBe(0.25);
    expect(profile?.costCents).toBe(0);
  });

  test('negative: a farm without an infoNetwork seam does not throw', () => {
    const bare = base();
    const withoutSeam: FarmState = {
      ...bare,
      extendedSystems: bare.extendedSystems
        ? { ...bare.extendedSystems, infoNetwork: undefined }
        : bare.extendedSystems,
    };
    const observation = buildObservation(withoutSeam, { seed: SEED });
    expect(observation.info?.adviceSources).toHaveLength(8);
  });
});

describe('NC-11 a pre-delivery signalRef discloses its pending dueAt', () => {
  test('positive: sell_spot names dueAt and enablingTool for a staged signal', () => {
    const bought = invoke('get_advice', marketBase(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    const ref = String(dataOf(bought)['signalRef']);
    const pending = invoke('sell_spot', bought.state, {
      crop: 'corn',
      quantity: 1,
      signalRef: ref,
    });
    expect(pending.code).toBe('UNKNOWN_ID');
    expect(pending.state).toBe(bought.state);
    expect(dataOf(pending)['dueAt']).toEqual({ yearIndex: 0, day: 2 });
    expect(dataOf(pending)['enablingTool']).toBe('get_advice');
    expect(dataOf(pending)['pending']).toBe(true);
  });

  test('negative: an unknown reference still returns a bare UNKNOWN_ID', () => {
    const state = marketBase();
    const unknown = invoke('sell_spot', state, {
      crop: 'corn',
      quantity: 1,
      signalRef: 'signal:never-issued',
    });
    expect(unknown.code).toBe('UNKNOWN_ID');
    expect(dataOf(unknown)['dueAt']).toBeUndefined();
  });
});

describe('NC-12 the advice source and topic schema keys are typed', () => {
  test('positive: the schema types the source, topic and crop keys', () => {
    const tool = findTool('get_advice');
    const properties = (tool?.inputSchema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect((properties['source'] as { type?: string }).type).toBe('string');
    expect((properties['sourceId'] as { type?: string }).type).toBe('string');
    expect((properties['topic'] as { type?: string }).type).toBe('string');
    expect((properties['crop_id'] as { type?: string }).type).toBe('string');
  });

  test('negative: a non-string source is refused at the tool boundary', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const refused = await invokeTool(session, 'get_advice', { source: 123 });
    expect(refused.code).toBe('VALIDATION_ERROR');
  });
});

describe('NC-13 noise is day-keyed, not phase-keyed', () => {
  test('positive: the same day reads the same neighbour value in morning and afternoon', () => {
    const morning = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    const afternoon = invoke(
      'get_advice',
      { ...base(), clock: clockAtTick(1) },
      { source: 'neighbour_coffee', topic: 'price' },
    );
    expect(dataOf(afternoon)['observation']).toEqual(
      dataOf(morning)['observation'],
    );
  });

  test('negative: a different day still draws a different value', () => {
    const day1 = invoke('get_advice', base(), {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    const day2 = invoke(
      'get_advice',
      { ...base(), clock: clockAtTick(4) },
      { source: 'neighbour_coffee', topic: 'price' },
    );
    expect(dataOf(day2)['observation']).not.toEqual(
      dataOf(day1)['observation'],
    );
  });
});
