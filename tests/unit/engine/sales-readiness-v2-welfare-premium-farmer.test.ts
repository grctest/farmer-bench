/** Agent sales-readiness v2 (welfare-premium-farmer): band, thresholds and settlement. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  herdWelfare,
  WELFARE_MINIMUM_STANDARD,
  WELFARE_PREMIUM_FLOOR,
} from '../../../src/farmbench/engine/livestock-welfare.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();

type Rec = Record<string, unknown>;

function rec(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

function recList(value: unknown): readonly Rec[] {
  return Array.isArray(value)
    ? value.map((item) => rec(item))
    : ([] as readonly Rec[]);
}

function layerHerd(state: FarmState) {
  const herd = state.livestock.find(
    (candidate) => candidate.speciesId === 'layer',
  );
  if (herd === undefined) throw new Error('missing layer herd');
  return herd;
}

function withEggLot(state: FarmState) {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-BAND-EGGS',
        productId: 'eggs',
        quantity: 240,
        unit: 'egg',
        valueCents: 6400,
        grade: 'A',
        storageQuality: { storedYearIndex: 0, storedDay: 1 },
        origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
      },
    ],
  };
}

function belowStandardHerds(state: FarmState) {
  const baseHerd = layerHerd(state);
  return [
    {
      ...baseHerd,
      head: 1400,
      healthPct: 40,
      care: {
        recentTasks: [],
        lastFedYearIndex: 0,
        lastFedDay: 1,
        lastWaterCheckYearIndex: 0,
        lastWaterCheckDay: 1,
        lastBeddingYearIndex: 0,
        lastBeddingDay: 1,
      },
    },
  ];
}

describe('F1 the herd welfare detail publishes both numeric thresholds', () => {
  test('get_observation and get_herd_status carry premiumFloor 60 and minimumStandard 50', async () => {
    const run = await createRun({ seed: 'wpf-thresholds' });
    const session = createSession(run);
    const observation = await invokeTool(session, 'get_observation', {});
    const observedWelfare = rec(
      recList(rec(observation.data)['herds'])[0]?.['welfare'],
    );
    expect(observedWelfare['band']).toBeDefined();
    expect(observedWelfare['premiumFloor']).toBe(WELFARE_PREMIUM_FLOOR);
    expect(observedWelfare['minimumStandard']).toBe(WELFARE_MINIMUM_STANDARD);

    const status = await invokeTool(session, 'get_herd_status', {
      herdId: 'H-001',
    });
    const statusWelfare = rec(
      recList(rec(status.data)['herds'])[0]?.['welfare'],
    );
    expect(statusWelfare['premiumFloor']).toBe(WELFARE_PREMIUM_FLOOR);
    expect(statusWelfare['minimumStandard']).toBe(WELFARE_MINIMUM_STANDARD);
  });
});

describe('F3 deterministic two-band welfare fixture', () => {
  test('a ~80 herd pays more than a ~40 herd on the same egg sale and publishes the discount', async () => {
    const run = await createRun({ seed: 'wpf-two-band' });
    const baseHerd = layerHerd(run.state);
    const highState = withEggLot(run.state);
    const lowState = {
      ...highState,
      clock: clockAtTick(19 * 4),
      livestock: belowStandardHerds(highState),
    };
    expect(herdWelfare(highState, baseHerd).score).toBeGreaterThanOrEqual(75);
    expect(herdWelfare(lowState, layerHerd(lowState)).score).toBeLessThan(
      WELFARE_MINIMUM_STANDARD,
    );

    const highSale = sellLivestockProduct(
      highState,
      { product: 'eggs', quantity: 12 },
      { catalog, seed: 'wpf-two-band' },
    );
    const lowSale = sellLivestockProduct(
      lowState,
      { product: 'eggs', quantity: 12 },
      { catalog, seed: 'wpf-two-band' },
    );
    expect(highSale.code).toBe('OK');
    expect(lowSale.code).toBe('OK');
    const highData = rec(highSale.data);
    const lowData = rec(lowSale.data);

    expect(Number(highData['welfareMultiplier'])).toBeGreaterThan(1);
    expect(Number(lowData['welfareMultiplier'])).toBeLessThan(1);
    expect(Number(lowData['welfareDiscountPct'])).toBeGreaterThan(0);
    expect(highData['welfareBand']).toBe('good');
    expect(lowData['welfareBand']).toBe('poor');
    expect(highData['welfareMeetsMinimumStandard']).toBe(true);
    expect(lowData['welfareMeetsMinimumStandard']).toBe(false);
    expect(Number(highData['revenueCents'])).toBeGreaterThan(
      Number(lowData['revenueCents']),
    );
    expect(Number(highData['revenueCents'])).toBe(339);
    expect(Number(lowData['revenueCents'])).toBe(303);
  });

  test('the processor accepts the ~80 herd and refuses the ~40 herd for welfare', async () => {
    const run = await createRun({ seed: 'wpf-processor-band' });
    const highSession = createSession(run);
    const accepted = await invokeTool(highSession, 'send_to_processing', {
      herdId: 'H-001',
      headCount: 10,
    });
    expect(accepted.code).toBe('OK');
    expect(rec(accepted.data)['welfareBand']).toBe('good');
    expect(Number(rec(accepted.data)['welfareMultiplier'])).toBeGreaterThan(1);
    expect(rec(rec(accepted.data)['deliveryAcceptance'])['accepted']).toBe(
      true,
    );

    const lowSession = createSession(
      await createRun({ seed: 'wpf-processor-band' }),
    );
    lowSession.run = {
      ...lowSession.run,
      state: {
        ...withEggLot(lowSession.run.state),
        clock: clockAtTick(19 * 4),
        livestock: belowStandardHerds(lowSession.run.state),
      },
    };
    const refused = await invokeTool(lowSession, 'send_to_processing', {
      herdId: 'H-001',
      headCount: 10,
    });
    expect(refused.code).toBe('DELIVERY_REJECTED');
    const reasons = rec(refused.data)['reasons'];
    expect(Array.isArray(reasons)).toBe(true);
    expect(reasons).toContain('welfare below processor floor');
  });
});
