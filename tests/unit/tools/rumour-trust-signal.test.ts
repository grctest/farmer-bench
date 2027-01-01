/** Rumour trust-signal consumers, source-scoped flags and attendance records. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  knowledgeFlagReadout,
  RUMOUR_RELIABILITY,
  RUMOUR_SALE_PRICE_CAP_BPS,
  resolveBriefingRumour,
  rumourSalePriceMultiplier,
  rumourTruthRate,
  seededBriefingRumours,
} from '../../../src/farmbench/engine/info-network.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
const catalog = await loadCatalogBundle();

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: '1', catalog });
}

function spotState(day: number): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: clockAtTick((day - 1) * 4 + 2),
    finance: { ...base.finance, cashCents: 10_000_000 },
    inventory: [
      ...base.inventory,
      {
        id: 'L-TEST-CORN',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 500_000,
      },
    ],
    market: {
      ...base.market,
      closeHistory: [
        { yearIndex: 0, day: 1, pricesCents: { corn: 450, wheat: 300 } },
        { yearIndex: 0, day: 2, pricesCents: { corn: 500, wheat: 310 } },
      ],
    },
  } as FarmState;
}

describe('rumour truth signal', () => {
  test('rumourTruthRate names the published tag band, not a draw clamp', () => {
    expect(rumourTruthRate('price')).toBe(RUMOUR_RELIABILITY.price);
    expect(rumourTruthRate('weather_claim')).toBe(
      RUMOUR_RELIABILITY.weather_claim,
    );
  });

  test('confidence is the calibrated reliability band, not a scaled draw', () => {
    const rumours = seededBriefingRumours('1', 0, 8, undefined, undefined);
    for (const item of rumours) {
      expect(item.confidence).toBe(item.reliability);
      expect(item.confidence).toBe(item.calibratedReliability);
      expect(item.id).toBe(`rumour:0:8:${item.tag}`);
    }
  });

  test('price-rumour subjects prefer the tradeable products and fall back', () => {
    const market = {
      closeHistory: [
        { yearIndex: 0, day: 1, pricesCents: { corn: 450, wheat: 300 } },
        { yearIndex: 0, day: 2, pricesCents: { corn: 500, wheat: 310 } },
      ],
    } as unknown as NonNullable<FarmState['market']>;
    for (let day = 3; day < 12; day += 1) {
      const claimed = seededBriefingRumours('1', 0, day, undefined, market, [
        'corn',
      ]).find((item) => item.tag === 'price');
      if (claimed?.claim !== undefined) {
        expect(claimed.claim.subjectId).toBe('corn');
      }
      const fallback = seededBriefingRumours('1', 0, day, undefined, market, [
        'millet',
      ]).find((item) => item.tag === 'price');
      if (fallback?.claim !== undefined) {
        expect(['corn', 'wheat']).toContain(fallback.claim.subjectId);
      }
    }
  });

  test('resolveBriefingRumour matches a generated id and rejects a forged one', () => {
    const market = spotState(8).market;
    const resolved = resolveBriefingRumour(
      '1',
      0,
      8,
      'rumour:0:8:price',
      market,
      ['corn'],
    );
    expect(resolved?.tag).toBe('price');
    expect(resolved?.claim?.subjectId).toBe('corn');
    expect(
      resolveBriefingRumour('1', 0, 8, 'rumour:0:8:bogus', market, ['corn']),
    ).toBeNull();
  });
});

describe('knowledge flags are scoped to the relevant advice sources', () => {
  test('a grain-rescue flag tightens extension advice, not the weather service', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: clockAtTick(0),
      finance: { ...base.finance, cashCents: 10_000_000 },
    };
    const flagged: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          knowledgeFlags: ['grain_rescue_training'],
        },
      },
    };
    const extensionBase = invoke('get_advice', state, {
      source: 'extension_bulletin',
      topic: 'yield',
    });
    const extensionFlagged = invoke('get_advice', flagged, {
      source: 'extension_bulletin',
      topic: 'yield',
    });
    expect(
      Number(dataOf(extensionFlagged)['observationFidelity']),
    ).toBeLessThan(Number(dataOf(extensionBase)['observationFidelity']));
    const weatherBase = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    const weatherFlagged = invoke('get_advice', flagged, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(Number(dataOf(weatherFlagged)['observationFidelity'])).toBe(
      Number(dataOf(weatherBase)['observationFidelity']),
    );
  });

  test('the readout publishes the scoped source kinds and the fidelity floor', () => {
    const readout = knowledgeFlagReadout('grain_rescue_training');
    expect(readout.appliesToSourceKinds).toEqual(['agronomist', 'extension']);
  });
});

describe('a fresh price rumour is a bounded settlement input', () => {
  test('sell_spot consumes a rumourRef inside the published cap', () => {
    const state = spotState(8);
    const rumour = resolveBriefingRumour(
      '1',
      0,
      8,
      'rumour:0:8:price',
      state.market,
      ['corn'],
    );
    if (rumour === undefined || rumour === null) {
      throw new TypeError('expected a corn price rumour');
    }
    const multiplier = rumourSalePriceMultiplier(rumour, 451);
    expect(multiplier).toBeGreaterThan(1);
    expect(multiplier).toBeLessThanOrEqual(
      1 + RUMOUR_SALE_PRICE_CAP_BPS / 10_000,
    );
    const plain = invoke('sell_spot', state, { crop: 'corn', quantity: 10 });
    const guided = invoke('sell_spot', state, {
      crop: 'corn',
      quantity: 10,
      rumourRef: 'rumour:0:8:price',
    });
    expect(plain.code).toBe('OK');
    expect(guided.code).toBe('OK');
    const plainData = dataOf(plain);
    const guidedData = dataOf(guided);
    expect(guidedData['rumourRef']).toBe('rumour:0:8:price');
    expect(Number(guidedData['rumourPriceMultiplier'])).toBeCloseTo(
      multiplier,
      6,
    );
    expect(Number(guidedData['effectivePriceCentsPerUnit'])).toBeGreaterThan(
      Number(plainData['effectivePriceCentsPerUnit']),
    );
    expect(Number(guidedData['revenueCents'])).toBeGreaterThan(
      Number(plainData['revenueCents']),
    );
  });

  test('an unknown rumourRef is refused', () => {
    const refused = invoke('sell_spot', spotState(8), {
      crop: 'corn',
      quantity: 10,
      rumourRef: 'rumour:0:8:bogus',
    });
    expect(refused.code).toBe('UNKNOWN_ID');
  });

  test('the dispatcher schema admits rumourRef on sell_spot', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = { ...session.run, state: spotState(8) };
    const observed = await invokeTool(session, 'get_observation', {});
    const rumours = dataOf(observed)['rumours'] as readonly Record<
      string,
      unknown
    >[];
    const price = rumours.find(
      (row) => row['tag'] === 'price' && row['claim'] !== undefined,
    );
    if (price === undefined) throw new TypeError('expected a price rumour');
    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
      rumourRef: price['id'],
    });
    expect(sold.code).toBe('OK');
    expect(dataOf(sold)['rumourRef']).toBe(price['id']);
  });
});

describe('event attendance and info-network reads', () => {
  test('attend_event persists an attendance record with day and phase', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const attended = await invokeTool(session, 'attend_event', {
      eventId: 'grain_rescue_training',
    });
    expect(attended.code).toBe('OK');
    const record = dataOf(attended)['attendanceRecord'] as Record<
      string,
      unknown
    >;
    expect(record['eventId']).toBe('grain_rescue_training');
    expect(record['flagId']).toBe('grain_rescue_training');
    expect(record['yearIndex']).toBe(0);
    expect(record['day']).toBe(1);
    expect(record['phase']).toBe('morning');
    const network = await invokeTool(session, 'get_info_network', {});
    const networkData = dataOf(network);
    expect((networkData['attendance'] as readonly unknown[]).length).toBe(1);
  });

  test('get_info_network publishes the seeded rumours, not a dead zero', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const network = await invokeTool(session, 'get_info_network', {});
    const data = dataOf(network);
    const rumours = data['rumours'] as readonly Record<string, unknown>[];
    expect(Array.isArray(rumours)).toBe(true);
    expect(rumours.length).toBeGreaterThan(0);
    expect(rumours[0]?.['tag']).toBe('price');
    expect(data['knowledgeFlagFidelityFloor']).toBeGreaterThan(0);
    expect(Array.isArray(data['eventOffers'])).toBe(true);
  });

  test('a fresh observation carries the info slice, rumours and event offers', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const observation = await invokeTool(session, 'get_observation', {});
    const data = dataOf(observation);
    const rumours = data['rumours'] as readonly Record<string, unknown>[];
    expect(rumours.length).toBe(7);
    expect(rumours[0]?.['confidence']).toBe(rumours[0]?.['reliability']);
    const info = data['info'] as {
      knowledgeFlags: readonly unknown[];
      eventOffers: readonly unknown[];
    };
    expect(info).toBeDefined();
    expect(info.eventOffers.length).toBeGreaterThan(0);
    const raw = buildObservation(run.state, { seed: '1' });
    expect(raw.rumours?.length).toBe(7);
  });
});
