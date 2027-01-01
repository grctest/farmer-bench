/** Acceptance regressions for the extension_bulletin entity-readiness fixes. */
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
  advanceAdviceNight,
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

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-extension-bulletin]]
const SEED = 'contractors-extension-bulletin';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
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

describe('EB-04 owner-hour budget resets with the day', () => {
  test('positive: two day-1 reads reset after the Night rollover and the next day reads again', () => {
    const first = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(first.code).toBe('OK');
    const second = invoke('get_advice', first.state, {
      source: 'extension_bulletin',
      topic: 'yield',
    });
    expect(second.code).toBe('OK');
    expect(infoOf(second.state).adviceOwnerHoursToday).toBeCloseTo(0.5, 6);

    const rolled = advanceAdviceNight(second.state, clockAtTick(3));
    expect(infoOf(rolled).adviceOwnerHoursToday).toBe(0);

    // The labour Night roll also clears the owner's worked-hours counter.
    const nextDay: FarmState = {
      ...rolled,
      clock: clockAtTick(4),
      extendedSystems: {
        ...rolled.extendedSystems,
        wellbeing: {
          ...(rolled.extendedSystems?.wellbeing ?? {
            fatigue: 0,
            sleepDebt: 0,
            stress: 0,
            consecutiveWorkDays: 0,
            workedHoursToday: 0,
          }),
          workedHoursToday: 0,
        },
      },
    };
    const third = invoke('get_advice', nextDay, {
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(third.code).toBe('OK');
    expect(dataOf(third)['ownerHoursToday']).toBeCloseTo(0.25, 6);
  });

  test('negative: a full day of owner hours still refuses a read with the cap evidence', () => {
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
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(refused.code).toBe('NO_OPERATOR');
    const data = dataOf(refused);
    expect(data['workedHoursToday']).toBe(ADVICE_OWNER_HOURS_PER_DAY);
    expect(data['requestedHours']).toBe(0.25);
    expect(data['limitHours']).toBe(ADVICE_OWNER_HOURS_PER_DAY);
    expect(data['ownerHoursRemainingToday']).toBe(0);
    expect(data['enablingTool']).toBe('advance_one_day');
  });
});

describe('EB-05 published accuracy bounds realized direction', () => {
  test('positive: 10k seeded extension draws match direction at the published accuracy', () => {
    let hits = 0;
    const draws = 10_000;
    for (let step = 0; step < draws; step += 1) {
      const sign = adviceDirectionSign(SEED, `probe:${step}`, 0.78);
      const observation = adviceObservation(
        'extension_bulletin',
        100,
        0,
        1,
        sign,
      );
      if (observation.value > 0) hits += 1;
    }
    const rate = hits / draws;
    expect(Math.abs(rate - 0.78)).toBeLessThanOrEqual(0.02);
  });

  test('positive: a 0.9-accuracy source matches direction within 0.02', () => {
    let hits = 0;
    const draws = 10_000;
    for (let step = 0; step < draws; step += 1) {
      const sign = adviceDirectionSign(SEED, `vet:${step}`, 0.9);
      const observation = adviceObservation(
        'herd_veterinarian',
        100,
        0,
        1,
        sign,
      );
      if (observation.value > 0) hits += 1;
    }
    expect(Math.abs(hits / draws - 0.9)).toBeLessThanOrEqual(0.02);
  });

  test('negative: a near-coin-flip source does not always report above truth', () => {
    let below = 0;
    for (let step = 0; step < 400; step += 1) {
      const sign = adviceDirectionSign(SEED, `neighbour:${step}`, 0.55);
      const observation = adviceObservation(
        'neighbour_coffee',
        100,
        0,
        1,
        sign,
      );
      if (observation.value < 0) below += 1;
    }
    expect(below).toBeGreaterThan(0);
  });
});

describe('EB-06 the lag is delivered on its due day', () => {
  test('positive: a day-1 lag-3 price read is live on day-4 morning via the Night close', () => {
    const bought = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(bought.code).toBe('OK');
    const ref = String(dataOf(bought)['signalRef']);
    expect(dataOf(bought)['dueAt']).toEqual({ yearIndex: 0, day: 4 });
    expect(dataOf(bought)['decisionUsableAt']).toEqual({
      yearIndex: 0,
      day: 4,
    });

    const finance = createFinanceSystem();
    const delivered = finance.run(
      { ...bought.state, clock: clockAtTick(12) },
      { completedClock: clockAtTick(11), seed: SEED },
    );
    expect(infoOf(delivered).deliveredSignals?.[ref]).toBeDefined();
    expect(
      adviceSaleDecision(delivered, ref, { yearIndex: 0, day: 4 }).ok,
    ).toBe(true);
  });

  test('negative: the day-3 Night close does not deliver a day-4 signal', () => {
    const bought = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    const ref = String(dataOf(bought)['signalRef']);
    const finance = createFinanceSystem();
    const early = finance.run(
      { ...bought.state, clock: clockAtTick(8) },
      { completedClock: clockAtTick(7), seed: SEED },
    );
    expect(infoOf(early).deliveredSignals?.[ref]).toBeUndefined();
    expect(adviceSaleDecision(early, ref, { yearIndex: 0, day: 3 }).ok).toBe(
      false,
    );
  });
});

describe('EB-07 the published lag applies to weather and equipment reads', () => {
  test('positive: an extension weather read stages a lag-3 signal that resolves on day 4', () => {
    const bought = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'weather',
    });
    expect(bought.code).toBe('OK');
    const ref = dataOf(bought)['signalRef'];
    expect(typeof ref).toBe('string');
    expect(dataOf(bought)['dueAt']).toEqual({ yearIndex: 0, day: 4 });
    expect(infoOf(bought.state).weatherSignalRequests).toHaveLength(1);

    const before = invoke('get_advice', bought.state, {
      signalRef: String(ref),
    });
    expect(before.code).toBe('UNKNOWN_ID');
    expect(dataOf(before)['dueAt']).toEqual({ yearIndex: 0, day: 4 });
    expect(dataOf(before)['enablingTool']).toBe('get_advice');

    // An unknown reference still returns a bare UNKNOWN_ID with no dueAt.
    const unknown = invoke('get_advice', bought.state, {
      signalRef: 'signal:never-issued',
    });
    expect(unknown.code).toBe('UNKNOWN_ID');
    expect(dataOf(unknown)['dueAt']).toBeUndefined();

    const delivered = advanceAdviceNight(bought.state, clockAtTick(12));
    const read = invoke(
      'get_advice',
      { ...delivered, clock: clockAtTick(12) },
      { signalRef: String(ref) },
    );
    expect(read.code).toBe('OK');
    expect(dataOf(read)['topic']).toBe('weather');
  });

  test('negative: a zero-lag equipment read is usable on the read day', () => {
    const bought = invoke('get_advice', base(), {
      source: 'equipment_dealer',
      topic: 'equipment',
    });
    expect(bought.code).toBe('OK');
    const ref = String(dataOf(bought)['signalRef']);
    expect(dataOf(bought)['dueAt']).toEqual({ yearIndex: 0, day: 1 });
    const immediate = invoke('get_advice', bought.state, { signalRef: ref });
    expect(immediate.code).toBe('OK');
    expect(
      adviceSaleDecision(bought.state, ref, { yearIndex: 0, day: 1 }).ok,
    ).toBe(true);
    const delivered = advanceAdviceNight(bought.state, clockAtTick(0));
    expect(
      adviceSaleDecision(delivered, ref, { yearIndex: 0, day: 1 }).ok,
    ).toBe(true);
  });
});

describe('EB-01 the price cap scales with the source edge', () => {
  test('positive: the bulletin cap exceeds the 100 bps floor and is echoed', () => {
    const cap = adviceSalePriceCapBps('extension_bulletin');
    expect(cap).toBeGreaterThan(ADVICE_SALE_PRICE_CAP_BPS);
    const bought = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(dataOf(bought)['capBps']).toBe(cap);
    const delivered = advanceAdviceNight(bought.state, clockAtTick(12));
    const ref = String(dataOf(bought)['signalRef']);
    expect(infoOf(delivered).deliveredSignals?.[ref]?.capBps).toBe(cap);
  });

  test('negative: a forged capBps cannot widen a delivered signal beyond its source cap', () => {
    const forged: PriceSignal = {
      id: 'delivered:forged',
      sourceId: 'extension_bulletin',
      topic: 'price',
      signalRef: 'signal:forged',
      observation: adviceObservation('extension_bulletin', 1_000_000, 0, 1),
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 20,
      costCents: 0,
      ownerHours: 0,
      capBps: 9_999,
    };
    const multiplier = adviceSalePriceMultiplier(forged, 500);
    const sourceCap = adviceSalePriceCapBps('extension_bulletin') / 10_000;
    expect(multiplier).toBeLessThanOrEqual(1 + sourceCap + 1e-9);
  });
});

describe('EB-02 owner-hour accounting is published', () => {
  test('positive: the read reports today and remaining owner hours', () => {
    const first = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(dataOf(first)['ownerHoursToday']).toBeCloseTo(0.25, 6);
    expect(dataOf(first)['ownerHoursRemainingToday']).toBeCloseTo(15.75, 6);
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
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(refused.state).toBe(exhausted);
    expect(infoOf(refused.state).adviceOwnerHoursToday).toBe(
      ADVICE_OWNER_HOURS_PER_DAY,
    );
  });
});

describe('EB-03 realized outcomes are reconciliable from state', () => {
  test('positive: a later close reconciles the read once with a signed error', () => {
    const bought = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    expect(bought.code).toBe('OK');
    const priced = {
      ...bought.state,
      market: recordMarketClose(bought.state.market ?? { pricesCents: {} }, {
        yearIndex: 0,
        day: 2,
      }),
      clock: clockAtTick(8),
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
      source: 'extension_bulletin',
      topic: 'price',
    });
    const observation = buildObservation(bought.state, { seed: SEED });
    expect(observation.info?.adviceReads?.[0]?.realizedOutcome).toBeUndefined();
    expect(observation.info?.adviceOutcomeCounts?.reconciled).toBe(0);
  });
});

describe('EB-08 the opening observation publishes advice profiles', () => {
  test('positive: the opening info slice lists the extension bulletin profile', () => {
    const observation = buildObservation(base(), { seed: SEED });
    expect(
      observation.info?.adviceSources.some(
        (source) => source.id === 'extension_bulletin',
      ),
    ).toBe(true);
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

describe('EB-10 the advice source and topic schema keys are typed', () => {
  test('positive: the schema types the source and topic keys', () => {
    const tool = findTool('get_advice');
    const properties = (tool?.inputSchema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    const sourceSchema = properties['source'] as { type?: string };
    const topicSchema = properties['topic'] as { type?: string };
    const cropSchema = properties['crop_id'] as { type?: string };
    expect(sourceSchema.type).toBe('string');
    expect(topicSchema.type).toBe('string');
    expect(cropSchema.type).toBe('string');
  });

  test('negative: a non-string source is refused at the tool boundary', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const refused = await invokeTool(session, 'get_advice', { source: 123 });
    expect(refused.code).toBe('VALIDATION_ERROR');
  });
});

describe('EB-11 noise is day-keyed, not phase-keyed', () => {
  test('positive: the same day reads the same value in morning and afternoon', () => {
    const morning = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    const afternoon = invoke(
      'get_advice',
      { ...base(), clock: clockAtTick(1) },
      { source: 'extension_bulletin', topic: 'price' },
    );
    expect(dataOf(afternoon)['observation']).toEqual(
      dataOf(morning)['observation'],
    );
  });

  test('negative: a different day still draws a different value', () => {
    const day1 = invoke('get_advice', base(), {
      source: 'extension_bulletin',
      topic: 'price',
    });
    const day2 = invoke(
      'get_advice',
      { ...base(), clock: clockAtTick(4) },
      { source: 'extension_bulletin', topic: 'price' },
    );
    expect(dataOf(day2)['observation']).not.toEqual(
      dataOf(day1)['observation'],
    );
  });
});
