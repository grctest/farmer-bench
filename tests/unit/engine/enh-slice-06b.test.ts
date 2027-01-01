/** Enhanced audit slice 06b: history ordering, chill years, pest weather, canopy stage, stone-pick conditions, weed notices, replant assumptions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  chillingHoursSincePlanting,
  pestPressureComponents,
  pestWeatherInputFor,
  quarterlyCropGdd,
} from '../../../src/farmbench/engine/agronomy.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { WARM_NIGHT_CHILL_SHARE } from '../../../src/farmbench/engine/chill-photoperiod.ts';
import { rotationWeedPressure } from '../../../src/farmbench/engine/crop-quality.ts';
import { cropWeatherStress } from '../../../src/farmbench/engine/crop-zones.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { DailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { replantAssumptionsFor } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-06b]]
const catalog = await loadCatalogBundle();

function withField(
  state: FarmState,
  fieldId: string,
  patch: (field: FarmState['fields'][number]) => FarmState['fields'][number],
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId ? patch(field) : field,
    ),
  };
}

function sampleStand(overrides: Partial<CropStand> = {}): CropStand {
  const stand: CropStand = {
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1_200,
    plantingDay: 130,
    plantingYear: 0,
    stage: 'vegetative',
    gddAccrued: 400,
    dailyQuality: 1,
    cumulativeQuality: 1,
    qualityAccumulator: null,
    qualityHistory: [],
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    sensitivities: [1, 1, 1, 1, 1, 1] as const,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
  };
  return { ...stand, ...overrides } as CropStand;
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new Error('starting farm has no field');
  return field;
}

describe('rotation weed pressure reads history chronologically', () => {
  const history = [
    { cropId: 'corn', yearIndex: 1 },
    { cropId: 'corn', yearIndex: 3 },
    { cropId: 'soybean', yearIndex: 2 },
  ];

  test('shuffled history yields the same pressure as sorted history', () => {
    const sorted = [...history].sort(
      (left, right) => left.yearIndex - right.yearIndex,
    );
    expect(rotationWeedPressure(history, 'corn')).toBeCloseTo(
      rotationWeedPressure(sorted, 'corn'),
      10,
    );
  });

  test('the latest season drives the legume-before credit', () => {
    const sorted = [...history].sort(
      (left, right) => left.yearIndex - right.yearIndex,
    );
    // Sorted: corn, soybean, corn -> last crop is corn, two corn seasons.
    expect(rotationWeedPressure(sorted, 'corn')).toBeCloseTo(0.28, 10);
  });
});

describe('chill hours count whole years', () => {
  test('a multi-year stand keeps its chill instead of wrapping at 365 days', () => {
    expect(chillingHoursSincePlanting(100, 120, 5, 0, 2)).toBe(750 * 24);
    expect(chillingHoursSincePlanting(100, 120, 5, 0, 0)).toBe(20 * 24);
  });

  test('same-year wrap and the warm-soil rate are unchanged', () => {
    expect(chillingHoursSincePlanting(300, 60, 5)).toBe(125 * 24);
    expect(chillingHoursSincePlanting(100, 120, 12)).toBe(
      20 * 24 * WARM_NIGHT_CHILL_SHARE,
    );
  });

  test('a current year before the planting year is refused', () => {
    expect(() => chillingHoursSincePlanting(100, 120, 5, 2, 1)).toThrow();
  });
});

describe('quarterly GDD uses the year-aware chill fallback', () => {
  const wheat = sampleStand({
    cropId: 'winter_wheat',
    plantingDay: 100,
    plantingYear: 0,
    vernalizationIncluded: true,
  });

  test('a stand without a persisted counter vernalizes after a known year boundary', () => {
    const sameYear = quarterlyCropGdd(wheat, 10, 20, 120, 5, 0);
    const afterYears = quarterlyCropGdd(wheat, 10, 20, 120, 5, 0, undefined, 2);
    expect(afterYears).toBeGreaterThan(sameYear);
  });
});

describe('settlement pest pressure is weather-aware', () => {
  test('the adapter forwards the daily weather fields', () => {
    expect(
      pestWeatherInputFor({
        tMinC: 18,
        tMaxC: 30,
        precipMm: 8,
        relativeHumidityPct: 90,
      }),
    ).toEqual({
      tMinC: 18,
      tMaxC: 30,
      precipMm: 8,
      relativeHumidityPct: 90,
    });
  });

  test('a wet day grows more disease pressure than a dry one', () => {
    const wet = pestWeatherInputFor({
      tMinC: 18,
      tMaxC: 30,
      precipMm: 8,
      relativeHumidityPct: 90,
    });
    const dry = pestWeatherInputFor({
      tMinC: 18,
      tMaxC: 30,
      precipMm: 0,
      relativeHumidityPct: 30,
    });
    const wetPressure = pestPressureComponents(
      'seed',
      130,
      'F-001',
      'corn',
      60,
      undefined,
      undefined,
      { weather: wet },
    );
    const dryPressure = pestPressureComponents(
      'seed',
      130,
      'F-001',
      'corn',
      60,
      undefined,
      undefined,
      { weather: dry },
    );
    expect(wetPressure.disease).toBeGreaterThan(dryPressure.disease);
  });
});

describe('disease infection follows canopy stage susceptibility', () => {
  const weather: DailyWeather = {
    day: 130,
    tMinC: 12,
    tMaxC: 28,
    precipMm: 10,
    et0Mm: 3,
    solarMj: 20,
    windMs: 2,
    windDirectionDeg: 90,
    relativeHumidityPct: 95,
  };

  function infectionAt(stage: CropStand['stage']): number {
    const base = buildStartingState(catalog);
    const field = firstField(base);
    return cropWeatherStress({
      field: {
        ...field,
        cropStand: sampleStand({ stage, gddAccrued: 1_000 }),
        fieldHistory: [{ cropId: 'corn', yearIndex: 0 }],
      },
      weather,
      drought: false,
      workOrders: [],
      ticks: 100,
    }).infectionPressure;
  }

  test('a flowering canopy intercepts more infection than a vegetative one', () => {
    expect(infectionAt('flowering')).toBeGreaterThan(infectionAt('grain_fill'));
    expect(infectionAt('grain_fill')).toBeGreaterThan(
      infectionAt('vegetative'),
    );
  });

  test('a stand with no live canopy carries no infection', () => {
    expect(infectionAt('failed')).toBe(0);
  });
});

describe('stone picking prices wet and frozen ground', () => {
  function stoneOrder(fieldId: string): WorkOrderState {
    return {
      id: `WO-STONE-${fieldId}`,
      operation: 'stone_pick',
      fieldId,
      acres: 40,
      status: 'complete',
    } as unknown as WorkOrderState;
  }

  test('a saturated frozen pass clears a stone class but adds compaction and a notice', () => {
    const base = buildStartingState(catalog);
    const field = firstField(base);
    const harsh = withField(base, field.id, (candidate) => ({
      ...candidate,
      stoneLoad: 3,
      compaction: 0.1,
      soil: { ...candidate.soil, saturation: 0.95, temperatureC: -2 },
    }));
    const after = applyFieldOperationCompletion(
      harsh,
      stoneOrder(field.id),
      base.clock,
    );
    const settled = after.fields.find((candidate) => candidate.id === field.id);
    expect(settled?.stoneLoad).toBe(2);
    expect(settled?.compaction ?? 0).toBeGreaterThan(0.1);
    expect(
      after.notices.some(
        (notice) => notice.code === 'STONE_PICK_POOR_CONDITION',
      ),
    ).toBe(true);
  });

  test('a dry pass clears a stone class with no compaction and no notice', () => {
    const base = buildStartingState(catalog);
    const field = firstField(base);
    const dry = withField(base, field.id, (candidate) => ({
      ...candidate,
      stoneLoad: 3,
      compaction: 0.1,
      soil: { ...candidate.soil, saturation: 0.5, temperatureC: 15 },
    }));
    const after = applyFieldOperationCompletion(
      dry,
      stoneOrder(field.id),
      base.clock,
    );
    const settled = after.fields.find((candidate) => candidate.id === field.id);
    expect(settled?.stoneLoad).toBe(2);
    expect(settled?.compaction).toBe(0.1);
    expect(
      after.notices.some(
        (notice) => notice.code === 'STONE_PICK_POOR_CONDITION',
      ),
    ).toBe(false);
  });
});

describe('weed passes disclose booked injury', () => {
  function weedOrder(fieldId: string): WorkOrderState {
    return {
      id: `WO-WEED-${fieldId}`,
      operation: 'weed',
      fieldId,
      acres: 40,
      status: 'complete',
    } as unknown as WorkOrderState;
  }

  function fieldWithWeeds(
    base: FarmState,
    fieldId: string,
    input: {
      readonly stage: CropStand['stage'];
      readonly rowSpacingM: number;
      readonly seedbank: number;
    },
  ): FarmState {
    return withField(
      base,
      fieldId,
      (candidate) =>
        ({
          ...candidate,
          weedSeedbank: input.seedbank,
          cropStand: sampleStand({ stage: input.stage }) as NonNullable<
            FarmState['fields'][number]['cropStand']
          >,
          zones: [
            {
              id: 'Z-01',
              acres: candidate.acres,
              rowSpacingM: input.rowSpacingM,
            },
          ] as unknown as FarmState['fields'][number]['zones'],
        }) as FarmState['fields'][number],
    );
  }

  test('a late pass through tight rows books injury and says why', () => {
    const base = buildStartingState(catalog);
    const field = firstField(base);
    const prepared = fieldWithWeeds(base, field.id, {
      stage: 'flowering',
      rowSpacingM: 0.2,
      seedbank: 0.15,
    });
    const after = applyFieldOperationCompletion(
      prepared,
      weedOrder(field.id),
      base.clock,
    );
    const settled = after.fields.find((candidate) => candidate.id === field.id);
    expect(settled?.sprayDamage ?? 0).toBeGreaterThan(0);
    expect(
      after.notices.some((notice) => notice.code === 'WEED_PASS_INJURY'),
    ).toBe(true);
  });

  test('an ideal pass books no injury notice', () => {
    const base = buildStartingState(catalog);
    const field = firstField(base);
    const prepared = fieldWithWeeds(base, field.id, {
      stage: 'vegetative',
      rowSpacingM: 0.8,
      seedbank: 0.15,
    });
    const after = applyFieldOperationCompletion(
      prepared,
      weedOrder(field.id),
      base.clock,
    );
    expect(
      after.notices.some((notice) => notice.code === 'WEED_PASS_INJURY'),
    ).toBe(false);
  });

  test('a refused tool still discloses the seed spread and stand damage', () => {
    const base = buildStartingState(catalog);
    const field = firstField(base);
    const prepared = fieldWithWeeds(base, field.id, {
      stage: 'vegetative',
      rowSpacingM: 0.8,
      seedbank: 0.9,
    });
    const after = applyFieldOperationCompletion(
      prepared,
      weedOrder(field.id),
      base.clock,
    );
    expect(
      after.notices.some(
        (notice) => notice.code === 'WEED_TOO_LARGE_FOR_MECHANICAL',
      ),
    ).toBe(true);
  });
});

describe('replant quote reads stand truth', () => {
  test('surviving share is the emerged fraction of the target population', () => {
    const assumptions = replantAssumptionsFor({
      stand: sampleStand({
        emergedPlantsPerAcre: 6_000,
        targetPlantsPerAcre: 30_000,
      }),
      remainingSeasonGdd: 600,
      cropGddToMaturity: 1_200,
    });
    expect(assumptions.survivingStandFraction).toBeCloseTo(0.2, 10);
    expect(assumptions.replantYieldFraction).toBeCloseTo(0.5, 10);
  });

  test('missing population readings fall back to the planted population factor', () => {
    expect(
      replantAssumptionsFor({
        stand: sampleStand({ populationFactor: 0.8 }),
        remainingSeasonGdd: 600,
        cropGddToMaturity: 1_200,
      }).survivingStandFraction,
    ).toBeCloseTo(0.8, 10);
  });

  test('the late yield share is capped at one when the season has GDD to spare', () => {
    expect(
      replantAssumptionsFor({
        stand: undefined,
        remainingSeasonGdd: 2_000,
        cropGddToMaturity: 1_200,
      }).replantYieldFraction,
    ).toBe(1);
  });
});
