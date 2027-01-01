/** Regressions for the paid-information-portfolio farmer (v6) findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { ForecastSubmission } from '../../src/farmbench/engine/info-state.ts';
import {
  ADVICE_SALE_PRICE_CAP_BPS,
  type PriceSignal,
} from '../../src/farmbench/engine/market-advice.ts';
import {
  createMarketState,
  marketPrice,
} from '../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createStripTrialRecord,
  settleStripTrialsNight,
  stripTrialEstimate,
  stripTrialVarietyDecision,
} from '../../src/farmbench/engine/strip-trials.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { createPlantingWorkOrder } from '../../src/farmbench/tools/registry-work-order-planting.ts';

const SEED = '1';
const catalog = await loadCatalogBundle();
const context = { catalog, seed: SEED };

function seededCornState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing field');
  const seedRate = catalog.crops.crops.find((crop) => crop.id === 'corn')
    ?.planting.seed_rates[0];
  if (seedRate === undefined) throw new Error('missing corn seed rate');
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'T-SEED-CORN',
        productId: 'seed-corn',
        quantity: seedRate.quantity * field.acres,
        unit: 'seeds',
        valueCents: 1_000_000,
      },
    ],
  };
}

function priceSignal(
  value: number,
  overrides: Partial<PriceSignal> = {},
): PriceSignal {
  return {
    id: 'delivered:price',
    sourceId: 'market_analyst',
    topic: 'price',
    signalRef: 'signal:paid-info-price',
    subjectId: 'corn',
    observation: {
      sourceId: 'market_analyst',
      kind: 'analyst',
      value,
      errorBand: 1,
      accuracy: 0.6,
      bias: 0,
      conflictOfInterest: false,
    },
    observedAt: { yearIndex: 0, day: 1 },
    dueAt: { yearIndex: 0, day: 1 },
    expiresYearIndex: 0,
    expiresDay: 10,
    costCents: 0,
    ownerHours: 0,
    expiresAt: { yearIndex: 0, day: 10 },
    signalExpiry: { yearIndex: 0, day: 10 },
    capBps: ADVICE_SALE_PRICE_CAP_BPS,
    accuracy: 0.6,
    standingEffect: 'advice-error-band',
    ...overrides,
  };
}

async function sessionWithState(mutate: (state: FarmState) => FarmState) {
  const run = await createRun({ seed: SEED });
  return createSession({ ...run, state: mutate(run.state) });
}

async function buyWeatherStation(session: ReturnType<typeof createSession>) {
  const installed = await invokeTool(session, 'buy_sensor', {
    sensorId: 'farm_weather_station',
  });
  expect(installed.code).toBe('OK');
}

// @lat: [[unit-tools#Tool unit tests#agent-readiness-v6-paid-information-portfolio-farmer]]
describe('F110-03 get_sensors publishes per-focus noise multipliers', () => {
  test('with no sensors every focus multiplier is 1', async () => {
    const session = await sessionWithState((state) => state);
    const result = await invokeTool(session, 'get_sensors', {});
    expect(result.code).toBe('OK');
    const noise = (result.data as { noiseByFocus?: Record<string, number> })
      .noiseByFocus;
    expect(noise).toBeDefined();
    expect(noise?.pest).toBe(1);
    expect(noise?.weed).toBe(1);
    expect(noise?.nutrient).toBe(1);
    expect(noise?.moisture).toBe(1);
    expect(noise?.stand).toBe(1);
    expect(noise?.weather).toBe(1);
    expect(noise?.market).toBe(1);
  });

  test('an installed farm weather station tightens moisture and weather', async () => {
    const session = await sessionWithState((state) => state);
    await buyWeatherStation(session);
    const result = await invokeTool(session, 'get_sensors', {});
    const noise = (result.data as { noiseByFocus: Record<string, number> })
      .noiseByFocus;
    expect(noise.moisture).toBeLessThan(1);
    expect(noise.weather).toBeLessThan(1);
    expect(noise.pest).toBe(1);
  });
});

describe('INF-02 duplicate strip trials are refused', () => {
  test('an identical in-flight design returns DUPLICATE_TRIAL with no charge', async () => {
    const session = await sessionWithState((state) => state);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const first = await invokeTool(session, 'run_strip_trial', {
      fieldId,
      cropId: 'corn_early',
      varietyA: 'corn_early_95rm',
      varietyB: 'corn_full_110rm',
      durationYears: 1,
      replicates: 2,
    });
    expect(first.code).toBe('OK');
    const cashAfterFirst = session.run.state.finance.cashCents;
    const ledgerCount = session.run.state.ledger.length;
    const second = await invokeTool(session, 'run_strip_trial', {
      fieldId,
      cropId: 'corn_early',
      varietyA: 'corn_early_95rm',
      varietyB: 'corn_full_110rm',
      durationYears: 1,
      replicates: 2,
    });
    expect(second.code).toBe('DUPLICATE_TRIAL');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    expect(session.run.state.ledger.length).toBe(ledgerCount);
    const data = second.data as {
      existingTrialId: string;
      enablingTool: string;
    };
    expect(data.existingTrialId).toBeTruthy();
    expect(data.enablingTool).toBe('get_trial_results');
  });

  test('a completed design can be repeated in a later season', async () => {
    const session = await sessionWithState((state) => state);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const first = await invokeTool(session, 'run_strip_trial', {
      fieldId,
      cropId: 'corn_early',
      durationYears: 1,
      replicates: 2,
    });
    expect(first.code).toBe('OK');
    // Advance past the trial's harvest year so the design is no longer in flight.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(365 * 4 + 1),
      },
    };
    const repeat = await invokeTool(session, 'run_strip_trial', {
      fieldId,
      cropId: 'corn_early',
      durationYears: 1,
      replicates: 2,
    });
    expect(repeat.code).toBe('OK');
  });
});

describe('F110-04 a two-year strip trial reaches a variety decision', () => {
  test('a completed 2-year trial whose CI excludes zero sets a recommendation', async () => {
    const run = await createRun({ seed: SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const trial = createStripTrialRecord({
      id: 'TRIAL-2Y',
      field,
      cropId: 'corn',
      varietyA: 'corn_early_95rm',
      varietyB: 'corn_full_110rm',
      clock: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      durationYears: 2,
      replicates: 3,
      noiseMultiplier: 0.5,
    });
    const state: FarmState = {
      ...run.state,
      clock: clockAtTick((365 + 364) * 4),
      extendedSystems: {
        ...run.state.extendedSystems,
        infoNetwork: {
          ...(run.state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          stripTrials: [trial],
        },
      },
      stripTrials: [
        {
          id: trial.id,
          fieldId: trial.fieldId,
          cropId: trial.cropId,
          treatment: trial.varietyB,
          controlTreatment: trial.varietyA,
          stripAcres: field.acres,
          startedYearIndex: 0,
          startedDay: 1,
          status: 'running',
        },
      ],
    };
    const estimate = stripTrialEstimate(trial, state.clock, SEED);
    expect(estimate.completedYears).toBe(2);
    const decision = stripTrialVarietyDecision(estimate);
    expect(decision).not.toBeNull();
    const settled = settleStripTrialsNight(state, SEED);
    expect(settled.stripTrials?.[0]?.varietyId).toBe(decision?.varietyId);
    expect(settled.stripTrials?.[0]?.status).toBe('complete');
  });
});

describe('F110-05 a verified price forecast seeds the marketing plan target', () => {
  test('an in-tolerance verified forecast seeds an unset crop target', async () => {
    const session = await sessionWithState((state) => {
      const submission: ForecastSubmission = {
        id: 'FC-PRICE-1',
        submittedAt: { yearIndex: 0, day: 1 },
        targetYearIndex: 0,
        targetDay: 1,
        variable: 'price',
        value: 1_000,
        subjectId: 'corn',
      };
      return {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          infoNetwork: {
            ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
            forecastSubmissions: [submission],
          },
        },
        market: {
          ...(state.market ?? { pricesCents: {} }),
          ...(state.market === undefined
            ? {}
            : {
                closeHistory: [
                  ...(state.market.closeHistory ?? []),
                  {
                    yearIndex: 0,
                    day: 1,
                    pricesCents: {
                      ...state.market.pricesCents,
                      corn: 1_000,
                    },
                  },
                ],
              }),
        },
      } as FarmState;
    });
    const plan = await invokeTool(session, 'record_marketing_plan', {
      strategy: 'spot',
      crops: [{ cropId: 'corn', plannedAcres: 10, plannedSalePct: 100 }],
    });
    expect(plan.code).toBe('OK');
    const data = plan.data as {
      plan: {
        crops: readonly { cropId: string; targetPriceCentsPerUnit?: number }[];
      };
    };
    expect(data.plan.crops[0]?.targetPriceCentsPerUnit).toBe(1_000);
  });

  test('no forecast leaves the crop target unset', async () => {
    const session = await sessionWithState((state) => state);
    const plan = await invokeTool(session, 'record_marketing_plan', {
      strategy: 'spot',
      crops: [{ cropId: 'corn', plannedAcres: 10, plannedSalePct: 100 }],
    });
    expect(plan.code).toBe('OK');
    const data = plan.data as {
      plan: { crops: readonly { targetPriceCentsPerUnit?: number }[] };
    };
    expect(data.plan.crops[0]?.targetPriceCentsPerUnit).toBeUndefined();
  });
});

describe('F110-01 decision bridge', () => {
  test('get_value_of_information names consumers and stays advisory', async () => {
    const session = await sessionWithState((state) => state);
    const result = await invokeTool(session, 'get_value_of_information', {
      crop: 'corn',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      decision?: {
        settlementInput: boolean;
        priceSignal: unknown;
        consumers: readonly { tool: string; arg: string }[];
      };
    };
    expect(data.decision?.settlementInput).toBe(false);
    expect(data.decision?.priceSignal).toBeNull();
    expect(data.decision?.consumers.map((consumer) => consumer.tool)).toContain(
      'sell_spot',
    );
  });

  test('a fresh price signal reports a bounded expected-return delta', async () => {
    const signal = priceSignal(10_000);
    const session = await sessionWithState((state) => {
      const quote = marketPrice(
        state.market ?? { pricesCents: {}, priceProfiles: {} },
        'corn',
      );
      return {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          infoNetwork: {
            ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
            deliveredSignals: { [signal.signalRef]: signal },
            lastPriceSignal: signal,
          },
        },
        market:
          state.market === undefined
            ? state.market
            : {
                ...state.market,
                pricesCents: { ...state.market.pricesCents, corn: quote },
              },
      } as FarmState;
    });
    const result = await invokeTool(session, 'get_value_of_information', {
      crop: 'corn',
    });
    const decision = (
      result.data as {
        decision?: {
          priceSignal?: {
            signalRef: string;
            priceMultiplier: number;
            expectedPriceDeltaCentsPerUnit: number;
            saleSharePct: number;
          } | null;
        };
      }
    ).decision;
    expect(decision?.priceSignal?.signalRef).toBe(signal.signalRef);
    expect(decision?.priceSignal?.priceMultiplier).toBeGreaterThan(1);
    expect(decision?.priceSignal?.priceMultiplier).toBeLessThanOrEqual(1.01);
    expect(
      decision?.priceSignal?.expectedPriceDeltaCentsPerUnit,
    ).toBeGreaterThan(0);
  });

  test('plant_field refuses useTrialRecommendation when no trial exists', async () => {
    const session = await sessionWithState((state) => state);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const result = await invokeTool(session, 'plant_field', {
      fieldId,
      cropId: 'corn',
      seedUnits: 1,
      useTrialRecommendation: true,
    });
    expect(result.code).toBe('NO_TRIAL_RECOMMENDATION');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'get_trial_results',
    );
  });

  test('sell_spot holds back a bounded share on a below-quote fresh signal', async () => {
    const signal = priceSignal(1);
    const session = await sessionWithState((state) => {
      const quote = marketPrice(state.market ?? createMarketState(), 'corn');
      return {
        ...state,
        clock: clockAtTick(2),
        inventory: [
          ...state.inventory,
          {
            id: 'L-PAIDINFO-CORN',
            productId: 'corn',
            quantity: 1000,
            unit: 'bu',
            valueCents: 500_000,
            moisturePct: 15,
            grade: 'US No. 1',
            storageStructureId: 'elevator',
            harvestReport: {
              fieldId: 'F-001',
              cropId: 'corn',
              harvestYearIndex: 0,
              day: 1,
              yieldBu: 1000,
            },
          },
        ],
        extendedSystems: {
          ...state.extendedSystems,
          infoNetwork: {
            ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
            deliveredSignals: {
              [signal.signalRef]: {
                ...signal,
                observation: {
                  ...signal.observation,
                  value: Math.max(1, quote * 0.5),
                },
              },
            },
            lastPriceSignal: {
              ...signal,
              observation: {
                ...signal.observation,
                value: Math.max(1, quote * 0.5),
              },
            },
          },
        },
      } as FarmState;
    });
    const result = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-PAIDINFO-CORN',
      signalRef: signal.signalRef,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      grossQuantity?: number;
      saleSharePct?: number;
      sellTiming?: string;
    };
    expect(data.saleSharePct).toBeLessThan(100);
    expect(data.sellTiming).toBe('partial_lot');
    expect(data.grossQuantity).toBeLessThan(1000);
  });

  test('plant_field plants the trial winner and echoes the ignored variety', () => {
    const base = seededCornState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seedRate = catalog.crops.crops.find((crop) => crop.id === 'corn')
      ?.planting.seed_rates[0];
    if (seedRate === undefined) throw new Error('missing corn seed rate');
    const state: FarmState = {
      ...base,
      stripTrials: [
        {
          id: 'TRIAL-WINNER',
          fieldId: field.id,
          cropId: 'corn',
          varietyId: 'corn-105rm',
          treatment: 'corn-105rm',
          controlTreatment: 'corn-95rm',
          stripAcres: field.acres,
          startedYearIndex: 0,
          startedDay: 1,
          completedYearIndex: 0,
          completedDay: 300,
          seasonsObserved: 2,
          resultYieldPerAcre: 0.5,
          resultError: 0.1,
          status: 'complete',
        },
      ],
    };
    const result = createPlantingWorkOrder(
      state,
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: seedRate.quantity * field.acres,
        variety: 'corn-95rm',
        useTrialRecommendation: true,
        frostOverride: true,
      },
      context,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const data = result.data as {
      effectData?: { varietyId?: string };
      ignoredArgs?: readonly string[];
    };
    expect(data.effectData?.varietyId).toBe('corn-105rm');
    expect(data.ignoredArgs).toContain('variety');
  });
});
