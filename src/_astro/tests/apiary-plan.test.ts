import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  apiaryChannel,
  apiaryHives,
  apiarySummary,
  bloomWindows,
  fieldBloomRows,
  foragePct,
  forageWeather,
  hiveNeedRank,
  hiveNeeds,
  nextBloomWindow,
  pollinationRows,
  ticksToDays,
  winterRiskTone,
} from '../src/game/apiary-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#apiary-plan]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 100, yearIndex: 1 },
    weather: {
      today: {
        tMaxC: 24,
        tMinC: 12,
        windMs: 3,
        precipMm: 0,
        relativeHumidityPct: 55,
      },
    },
    fields: [],
    records: [],
    desks: {},
    ...overrides,
  } as unknown as TurnContext;
}

const HIVE_A = {
  colonyId: 'B-001',
  healthPct: 82,
  population: 24_000,
  honeyKg: 12.5,
  miteLevel: 3,
  varroaSeasonFactor: 1.2,
  queenStatus: 'queenright',
  feedEtaTicks: 40,
  withdrawalActive: false,
  buyerStanding: 'reliable',
  placement: 'near_bloom',
  inBloom: true,
  forageIndex: 0.65,
  waterL: 18,
  waterStressed: false,
  storedGrade: 'A',
  winterRisk: 'low',
  splitReady: true,
  splitBlockers: ['population is below 10,000'],
  bloomCalendar: [
    { startDay: 105, endDay: 140, active: false },
    { startDay: 60, endDay: 80, active: true },
  ],
  nectarWindow: {
    bloomActive: true,
    cutBlackoutUntilDay: null,
    basis: 'blooming stand',
  },
  driftGeometry: {
    placement: 'near_bloom',
    nearestTargetDistanceKm: 2.5,
    exposureFactor: 0.8,
    basis: 'stock-proof siting',
  },
};

const HIVE_B = {
  colonyId: 'B-002',
  healthPct: 40,
  honeyKg: 2,
  starvationTicks: 12,
  withdrawalActive: true,
  waterStressed: true,
  winterRisk: 'high',
  inBloom: false,
  forageIndex: 0.2,
  holdCountdown: { holdUntilTick: 480, ticksRemaining: 8 },
  bloomCalendar: [{ startDay: 60, endDay: 80, active: true }],
};

describe('apiary hives', () => {
  test('parses colony rows and drops rows without a colony id', () => {
    const hives = apiaryHives(
      context({
        desks: { apiary: [HIVE_A, { healthPct: 3 }, HIVE_B] },
      }),
    );
    expect(hives.map((hive) => hive.colonyId)).toEqual(['B-001', 'B-002']);
    expect(hives[0]).toMatchObject({
      healthPct: 82,
      healthBand: 'fair',
      honeyKg: 12.5,
      queenStatus: 'queenright',
      inBloom: true,
      winterRisk: 'low',
      splitReady: true,
    });
    expect(hives[0]?.drift?.nearestTargetDistanceKm).toBe(2.5);
    expect(hives[0]?.nectarWindow?.basis).toBe('blooming stand');
    expect(hives[1]?.hold?.ticksRemaining).toBe(8);
  });

  test('accepts a hives object and tolerates a missing slice', () => {
    expect(
      apiaryHives(context({ desks: { apiary: { hives: [HIVE_A] } } })).length,
    ).toBe(1);
    expect(apiaryHives(context())).toEqual([]);
    expect(apiaryHives(undefined)).toEqual([]);
  });

  test('forage percent rounds the engine index', () => {
    const hive = apiaryHives(context({ desks: { apiary: [HIVE_A] } }))[0];
    expect(hive === undefined ? undefined : foragePct(hive)).toBe(65);
  });
});

describe('apiary summary and needs', () => {
  const hives = apiaryHives(context({ desks: { apiary: [HIVE_A, HIVE_B] } }));

  test('summarizes hives, honey and attention', () => {
    const summary = apiarySummary(hives);
    expect(summary.hives).toBe(2);
    expect(summary.inBloom).toBe(1);
    expect(summary.honeyKg).toBe(14.5);
    expect(summary.withdrawals).toBe(1);
    expect(summary.waterStressed).toBe(1);
    expect(summary.winterHighRisk).toBe(1);
    expect(summary.needsAttention).toBe(1);
    expect(summary.forageMeanPct).toBe(43);
  });

  test('ranks the most urgent need first', () => {
    const needs = hiveNeeds(hives[1] as NonNullable<(typeof hives)[1]>);
    const ids = needs.map((need) => need.id);
    expect(ids).toContain('starvation');
    expect(ids).toContain('withdrawal');
    expect(ids).toContain('water');
    expect(ids).toContain('winter-high');
    expect(ids).toContain('health-critical');
    expect(needs[0]?.rank).toBe(3);
    expect(hiveNeedRank(hives[1] as NonNullable<(typeof hives)[1]>)).toBe(3);
    expect(hiveNeedRank(hives[0] as NonNullable<(typeof hives)[0]>)).toBe(1);
  });

  test('tones winter risk by band', () => {
    expect(winterRiskTone('high')).toBe('danger');
    expect(winterRiskTone('medium')).toBe('warning');
    expect(winterRiskTone('low')).toBe('success');
    expect(winterRiskTone(undefined)).toBe('muted');
  });

  test('converts feed ticks at four phases per day', () => {
    expect(ticksToDays(8)).toBe(2);
    expect(ticksToDays(2)).toBe(0.5);
  });
});

describe('bloom windows', () => {
  test('dedupes and sorts windows across hives', () => {
    const hives = apiaryHives(context({ desks: { apiary: [HIVE_A, HIVE_B] } }));
    expect(bloomWindows(hives)).toEqual([
      { startDay: 60, endDay: 80, active: true },
      { startDay: 105, endDay: 140, active: false },
    ]);
  });

  test('picks the next window that has not opened', () => {
    const windows = [
      { startDay: 60, endDay: 80, active: true },
      { startDay: 105, endDay: 140, active: false },
    ];
    expect(nextBloomWindow(windows, 100)?.startDay).toBe(105);
    expect(nextBloomWindow(windows, 150)).toBeUndefined();
  });

  test('reads field nectar windows and blackout countdown', () => {
    const rows = fieldBloomRows(
      context({
        fields: [
          {
            id: 'F-001',
            cropId: 'alfalfa',
            nectarWindow: {
              bloomActive: false,
              cutBlackoutUntilDay: 112,
              basis: 'cut window',
            },
          },
          { id: 'F-002' },
        ],
      }),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      fieldId: 'F-001',
      cropId: 'alfalfa',
      bloomActive: false,
      cutBlackoutUntilDay: 112,
      blackoutDaysLeft: 12,
    });
  });
});

describe('forage weather and pollination', () => {
  test('reads only finite numeric weather inputs', () => {
    expect(forageWeather(context())).toEqual({
      tMaxC: 24,
      tMinC: 12,
      windMs: 3,
      precipMm: 0,
      relativeHumidityPct: 55,
    });
    expect(
      forageWeather(
        context({ weather: { today: { tMaxC: 'hot', windMs: 4 } } }),
      ),
    ).toEqual({ windMs: 4 });
  });

  test('keeps only hives with a contract readout', () => {
    const hives = apiaryHives(
      context({
        desks: {
          apiary: [
            HIVE_A,
            {
              ...HIVE_B,
              bloomOverlapDays: 9,
              deliveryBasis: 'bloom overlap',
              settlementRisk: 'medium',
            },
          ],
        },
      }),
    );
    expect(pollinationRows(hives)).toEqual([
      {
        colonyId: 'B-002',
        bloomOverlapDays: 9,
        deliveryBasis: 'bloom overlap',
        settlementRisk: 'medium',
      },
    ]);
  });
});

describe('apiary channel', () => {
  test('reads published colony data and never invents supply pressure', () => {
    const channel = apiaryChannel(
      context({
        desks: { apiary: [HIVE_A] },
        products: [
          {
            productId: 'honey_extracted',
            basePriceCents: 500,
            unit: 'lb',
          },
        ],
        marketPrices: [],
      }),
    );
    expect(channel.summary.hives).toBe(1);
    expect(channel.price).toMatchObject({
      productId: 'honey_extracted',
      catalogBaseCents: 500,
      unit: 'lb',
      basis: 'catalog_base',
    });
    expect(channel.price.quoteCents).toBeUndefined();
    expect(channel.supplyPressure.modelled).toBe(false);
    expect(channel.supplyPressure.label).toContain(
      'No modelled supply pressure',
    );
  });

  test('uses the exchange quote when the market publishes one', () => {
    const channel = apiaryChannel(
      context({
        marketPrices: [
          { productId: 'honey_extracted', priceCents: 640, changeCents: -12 },
        ],
      }),
    );
    expect(channel.price).toMatchObject({
      quoteCents: 640,
      changeCents: -12,
      basis: 'exchange_quote',
    });
  });

  test('reports an unpublished price honestly', () => {
    const channel = apiaryChannel(context());
    expect(channel.price.basis).toBe('unpublished');
    expect(channel.price.quoteCents).toBeUndefined();
    expect(channel.price.catalogBaseCents).toBeUndefined();
  });
});
