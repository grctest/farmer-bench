/** Round-94 agent-2 sweep: expected noise narrowing for subscription plans. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createActiveSubscription } from '../../src/farmbench/engine/info-subscriptions.ts';

const catalog = await loadCatalogBundle();

function infoState(subscriptionRecords: readonly unknown[]) {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day: 10, phase: 'morning' as const, ticks: 36 },
    extendedSystems: {
      ...base.extendedSystems,
      infoNetwork: {
        ...(base.extendedSystems?.infoNetwork ?? {}),
        subscriptionRecords,
      },
    },
  };
}

type PlanRow = {
  id: string;
  noiseMultiplier: number;
  expectedNoiseMultiplier?: number;
  expectedNoiseReductionPct?: number;
};

function plansOf(state: unknown): readonly PlanRow[] | undefined {
  const observation = buildObservation(state as never, {});
  return (
    observation as unknown as {
      info?: { availableSubscriptions?: readonly PlanRow[] };
    }
  ).info?.availableSubscriptions;
}

describe('subscription expected noise narrowing', () => {
  test('publishes the expected multiplier and reduction for every plan', () => {
    const plans = plansOf(infoState([]));
    expect(plans?.length).toBeGreaterThan(0);
    for (const plan of plans ?? []) {
      expect(plan.expectedNoiseMultiplier).toBeCloseTo(
        plan.noiseMultiplier,
        3,
      );
      expect(plan.expectedNoiseReductionPct).toBe(
        Math.round((1 - plan.noiseMultiplier) * 100),
      );
    }
  });

  test('compounds the expected narrowing with an active subscription', () => {
    const active = createActiveSubscription({
      subscriptionId: 'market_news',
      startedAt: { yearIndex: 0, day: 1 },
    });
    const plans = plansOf(infoState([active]));
    const other = plans?.find((plan) => plan.id !== 'market_news');
    expect(other).toBeDefined();
    const current = 0.65;
    const expected = Math.round(current * (other?.noiseMultiplier ?? 0) * 1000) / 1000;
    expect(other?.expectedNoiseMultiplier).toBe(expected);
    expect(other?.expectedNoiseReductionPct).toBe(
      Math.round((1 - expected / current) * 100),
    );
  });
});

describe('pending soil test projection', () => {
  test('publishes the next unavailable soil test with its wait', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const withPending = {
      ...field,
      soilTests: [
        {
          id: 'SOIL-1',
          sampledAt: { yearIndex: 0, day: 1 },
          availableAt: { yearIndex: 0, day: 20 },
          zoneId: 'Z-1',
        },
      ],
    };
    const observation = buildObservation(
      {
        ...base,
        clock: { ...base.clock, day: 10 },
        fields: [withPending, ...base.fields.slice(1)],
      } as never,
      {},
    );
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          pendingSoilTest?: {
            testId: string;
            availableDay: number;
            daysUntilAvailable: number;
            zoneId?: string;
          };
        }
      | undefined;
    expect(row?.pendingSoilTest).toEqual({
      testId: 'SOIL-1',
      availableYearIndex: 0,
      availableDay: 20,
      daysUntilAvailable: 10,
      zoneId: 'Z-1',
    });
  });

  test('omits the pending readout when every test is available', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const observation = buildObservation(
      {
        ...base,
        clock: { ...base.clock, day: 10 },
        fields: [
          { ...field, soilTests: [] },
          ...base.fields.slice(1),
        ],
      } as never,
      {},
    );
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | { pendingSoilTest?: unknown }
      | undefined;
    expect(row?.pendingSoilTest).toBeUndefined();
  });
});
