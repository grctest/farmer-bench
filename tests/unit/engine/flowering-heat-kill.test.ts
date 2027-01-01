/**
 * WP-EN15: flowering heat is graded before it is lethal, the first hot day is
 * alerted with the current factor and a real remedy, anthesis is projected from
 * weather rather than a fixed rate, and shatter accrues on a standing mature
 * stand (flowering-heat-shatter H-1, H-2, H-4, H-5, H-6).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  evaluateCropKillGates,
  floweringHeatKillMinimumHotDays,
  floweringHeatKillThresholdC,
} from '../../../src/farmbench/engine/crop-kill-gates.ts';
import { harvestFloweringHeatFactor } from '../../../src/farmbench/engine/crop-zones.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  advanceCropStandTick,
  type CropStand,
  createCropStand,
  type DailyQualityRecord,
  daysPastMaturityForStand,
  predictedFloweringDayFor,
  projectedAnthesisDayPercentiles,
  STAGE_GDD_FRACTIONS,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  FLOWERING_HEAT_RULES,
  STANDING_SHATTER_MOISTURE_PCT,
  shatterLossFactor,
  standingShatterPct,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#flowering-heat-kill]]
const catalog = await loadCatalogBundle();

const cornHeat = {
  crop: 'corn' as const,
  stage: FLOWERING_HEAT_RULES.corn.stage,
};
const sorghumHeat = {
  crop: 'sorghum' as const,
  stage: FLOWERING_HEAT_RULES.sorghum.stage,
};
const soybeanHeat = {
  crop: 'soybean' as const,
  stage: FLOWERING_HEAT_RULES.soybean.stage,
};

function gate(
  input: Omit<Parameters<typeof evaluateCropKillGates>[0], 'stage'>,
) {
  return evaluateCropKillGates({ stage: 'flowering', ...input });
}

describe('flowering heat grades before it kills', () => {
  test('a 33 C corn flowering day yields ~0.925 without a kill', () => {
    const verdict = gate({
      cropId: 'corn',
      phase: 'night',
      tMaxC: 33,
      heatGroup: cornHeat,
      floweringHotDays: 0,
    });
    expect(verdict.killCause).toBeNull();
    expect(verdict.floweringHotDays).toBe(1);
    expect(verdict.floweringHeatFactor).toBeCloseTo(0.925, 10);
  });

  test('39 C kills corn at its kill count', () => {
    expect(floweringHeatKillThresholdC(cornHeat)).toBe(38);
    expect(floweringHeatKillMinimumHotDays(cornHeat)).toBe(1);
    const verdict = gate({
      cropId: 'corn',
      phase: 'night',
      tMaxC: 39,
      heatGroup: cornHeat,
      floweringHotDays: 0,
    });
    expect(verdict.floweringHotDays).toBe(1);
    expect(verdict.killCause).toBe('heat');
  });

  test('the kill threshold is its own band, not the graded threshold', () => {
    // Many 33 C days keep grading the loss but never reach the lethal band.
    const verdict = gate({
      cropId: 'corn',
      phase: 'night',
      tMaxC: 33,
      heatGroup: cornHeat,
      floweringHotDays: 100,
    });
    expect(verdict.floweringHeatFactor).toBe(0);
    expect(verdict.killCause).toBeNull();
    // One degree below the kill threshold still does not kill.
    expect(
      gate({
        cropId: 'corn',
        phase: 'night',
        tMaxC: 37.9,
        heatGroup: cornHeat,
        floweringHotDays: 5,
      }).killCause,
    ).toBeNull();
  });

  test('sorghum at 36 C stays alive and unharmed', () => {
    const verdict = gate({
      cropId: 'sorghum',
      phase: 'night',
      tMaxC: 36,
      heatGroup: sorghumHeat,
      floweringHotDays: 0,
    });
    expect(verdict.floweringHeatFactor).toBe(1);
    expect(verdict.killCause).toBeNull();
    expect(verdict.floweringHotDays).toBe(0);
  });

  test('soybean survives one lethal-band day but dies at its kill count', () => {
    const minimum = floweringHeatKillMinimumHotDays(soybeanHeat);
    expect(minimum).toBeGreaterThan(1);
    const beforeMinimum = gate({
      cropId: 'soybean',
      phase: 'night',
      tMaxC: 38.9,
      heatGroup: soybeanHeat,
      floweringHotDays: minimum - 2,
    });
    expect(beforeMinimum.killCause).toBeNull();
    const atMinimum = gate({
      cropId: 'soybean',
      phase: 'night',
      tMaxC: 38.9,
      heatGroup: soybeanHeat,
      floweringHotDays: minimum - 1,
    });
    expect(atMinimum.killCause).toBe('heat');
  });

  test('the legacy corn-only wrapper is retired from the curve surface', async () => {
    const module = await import(
      '../../../src/farmbench/engine/timing-curves.ts'
    );
    expect('floweringHeatFactor' in module).toBe(false);
  });
});

describe('flowering heat alert', () => {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');

  const floweringStand = (overrides: Partial<CropStand> = {}): CropStand => ({
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 120,
      plantingYear: state.clock.yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    gddAccrued: 600,
    stage: 'flowering',
    ...overrides,
  });

  const alertsFor = (stand: CropStand, withWaterRight = false) =>
    environmentalReadinessAlerts(
      {
        ...state,
        water: withWaterRight
          ? {
              rights: [
                {
                  id: `WR-${field.id}`,
                  sourceType: 'well',
                  acres: field.acres,
                  annualLimitMl: 100,
                  usedMl: 0,
                },
              ],
            }
          : { rights: [] },
        fields: state.fields.map((candidate, index) =>
          index === 0 ? { ...candidate, cropStand: stand } : candidate,
        ),
      },
      undefined,
    ).filter((alert) => alert.id.startsWith('crop:flowering_heat:'));

  test('the first hot day raises exactly one alert with the current factor', () => {
    const alerts = alertsFor(floweringStand({ floweringHotDays: 1 }));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.message).toContain('0.925');
    expect(alerts[0]?.message).toContain('32 C');
    expect(alerts[0]?.enablingTool).toBe('get_field_status');
  });

  test('a second hot day does not add a second alert', () => {
    const alerts = alertsFor(floweringStand({ floweringHotDays: 2 }));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.message).toContain('0.850');
  });

  test('no hot day raises no flowering alert', () => {
    expect(alertsFor(floweringStand())).toHaveLength(0);
    expect(alertsFor(floweringStand({ stage: 'vegetative' }))).toHaveLength(0);
  });

  test('a stale hot-day count past flowering raises no flowering alert', () => {
    expect(
      alertsFor(floweringStand({ stage: 'grain_fill', floweringHotDays: 3 })),
    ).toHaveLength(0);
    expect(
      alertsFor(floweringStand({ stage: 'mature', floweringHotDays: 3 })),
    ).toHaveLength(0);
  });

  test('the remedy is irrigation only when the field has a water system', () => {
    const dry = alertsFor(floweringStand({ floweringHotDays: 1 }));
    expect(dry[0]?.message).toContain('no water system');
    const irrigated = alertsFor(floweringStand({ floweringHotDays: 1 }), true);
    expect(irrigated[0]?.message).toContain('irrigate_field');
    expect(irrigated[0]?.message).not.toContain('no water system');
  });

  test('an absent water state is treated as no water system', () => {
    const { water: _water, ...noWaterState } = state;
    const alerts = environmentalReadinessAlerts(
      {
        ...noWaterState,
        fields: state.fields.map((candidate, index) =>
          index === 0
            ? {
                ...candidate,
                cropStand: floweringStand({ floweringHotDays: 1 }),
              }
            : candidate,
        ),
      },
      undefined,
    ).filter((alert) => alert.id.startsWith('crop:flowering_heat:'));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.message).toContain('no water system');
  });
});

describe('weather-driven anthesis projection', () => {
  test('a weather GDD series replaces the fixed daily rate', () => {
    const fixed = predictedFloweringDayFor({
      plantingDay: 90,
      gddTarget: 1_100,
    });
    // 1100 x 0.6 = 660 GDD; at 10 GDD/day that is 66 days, not 55.
    const weatherDriven = predictedFloweringDayFor({
      plantingDay: 90,
      gddTarget: 1_100,
      dailyGddByDay: Array.from({ length: 365 }, () => 10),
    });
    expect(weatherDriven).toBe(90 + 66);
    expect(weatherDriven).toBeGreaterThan(fixed);
    // A series equal to the fixed rate keeps the published date.
    expect(
      predictedFloweringDayFor({
        plantingDay: 90,
        gddTarget: 1_100,
        dailyGddByDay: Array.from({ length: 365 }, () => 12),
      }),
    ).toBe(fixed);
  });

  test('a 7-day forecast is continued at the calibrated rate', () => {
    const projected = predictedFloweringDayFor({
      plantingDay: 90,
      gddTarget: 1_100,
      dailyGddByDay: Array.from({ length: 7 }, () => 20),
    });
    // 7 hot days bank 140 GDD; the remaining 520 at 12 GDD/day takes 44 days.
    expect(projected).toBe(90 + 7 + 44);
  });

  test('an invalid weather GDD value is rejected', () => {
    expect(() =>
      predictedFloweringDayFor({
        plantingDay: 90,
        gddTarget: 1_100,
        dailyGddByDay: [10, -1],
      }),
    ).toThrow(RangeError);
  });

  test('percentiles span weather samples and move with planting day', () => {
    const samples = [
      Array.from({ length: 365 }, () => 20),
      Array.from({ length: 365 }, () => 12),
      Array.from({ length: 365 }, () => 10),
    ];
    const projection = projectedAnthesisDayPercentiles({
      plantingDay: 90,
      gddTarget: 1_100,
      gddSamples: samples,
    });
    expect(projection).not.toBeNull();
    expect(projection?.p10).toBeLessThanOrEqual(projection?.p50 as number);
    expect(projection?.p50).toBeLessThanOrEqual(projection?.p90 as number);
    expect(projection?.p50).toBe(90 + 55);
    const later = projectedAnthesisDayPercentiles({
      plantingDay: 104,
      gddTarget: 1_100,
      gddSamples: samples,
    });
    expect(later?.p50).toBe((projection?.p50 as number) + 14);
  });

  test('no weather samples returns null rather than a fabricated date', () => {
    expect(
      projectedAnthesisDayPercentiles({
        plantingDay: 90,
        gddTarget: 1_100,
        gddSamples: [],
      }),
    ).toBeNull();
  });
});

function qualityRecord(day: number, growthGdd: number): DailyQualityRecord {
  return {
    day,
    yearIndex: 0,
    tickCount: 3,
    waterQuality: 1,
    nutrientQuality: 1,
    thermalQuality: 1,
    pestQuality: 1,
    physicalQuality: 1,
    managementQuality: 1,
    dailyQuality: 1,
    growthGdd,
    growthSufficiency: 1,
  };
}

function standWithHistory(history: readonly DailyQualityRecord[]): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    }),
    gddAccrued: 950,
    stage: 'mature',
    qualityHistory: history,
  };
}

describe('standing shatter accrues after maturity', () => {
  const neutralQuality = {
    waterQuality: 1,
    nutrientQuality: 1,
    thermalQuality: 1,
    pestQuality: 1,
    physicalQuality: 1,
    managementQuality: 1,
  };
  const sensitivities = [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6] as const;

  test('a mature stand accrues shatter every night past maturity', () => {
    const stand = standWithHistory([qualityRecord(100, 950)]);
    expect(daysPastMaturityForStand(stand, { day: 107, yearIndex: 0 })).toBe(7);
    const advanced = advanceCropStandTick(stand, {
      day: 107,
      yearIndex: 0,
      phase: 'night',
      gdd: 0,
      quality: { ...neutralQuality, sensitivities },
    });
    expect(advanced.shatterPct).toBe(standingShatterPct(7));
    expect(advanced.shatterPct).toBeCloseTo(2.8, 10);
  });

  test('an immature stand accrues none', () => {
    const stand = standWithHistory([qualityRecord(100, 400)]);
    const advanced = advanceCropStandTick(stand, {
      day: 107,
      yearIndex: 0,
      phase: 'night',
      gdd: 0,
      quality: { ...neutralQuality, sensitivities },
    });
    expect(advanced.shatterPct).toBeUndefined();
  });

  test('the accrual is the harvest curve at the standing moisture basis', () => {
    expect(standingShatterPct(0)).toBe(0);
    expect(standingShatterPct(7)).toBeCloseTo(
      (1 - shatterLossFactor(STANDING_SHATTER_MOISTURE_PCT, 7)) * 100,
      10,
    );
    expect(standingShatterPct(8)).toBeGreaterThan(standingShatterPct(7));
  });
});

describe('agronomy tick keeps a hot flowering corn stand alive below the kill band', () => {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');

  const findFieldDay = (
    predicate: (tMaxC: number) => boolean,
  ): {
    readonly seed: string;
    readonly day: number;
    readonly tMaxC: number;
  } => {
    for (let seedIndex = 0; seedIndex < 100; seedIndex += 1) {
      const seed = String(seedIndex);
      for (let day = 120; day <= 260; day += 1) {
        const local = weatherForField({
          seed,
          yearIndex: state.clock.yearIndex,
          day,
          fieldId: field.id,
          profile: fieldWeatherProfileForField(field),
        });
        if (predicate(local.tMaxC)) return { seed, day, tMaxC: local.tMaxC };
      }
    }
    throw new Error('no matching field day found');
  };

  const floweringCorn = (day: number): CropStand => ({
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: day - 70,
      plantingYear: state.clock.yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    }),
    gddAccrued: 600,
    stage: 'flowering',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });

  const settle = (seed: string, day: number) =>
    runTick(
      {
        ...state,
        clock: clockAtTick((day - 1) * 4 + 3),
        fields: state.fields.map((candidate, index) =>
          index === 0
            ? { ...candidate, cropStand: floweringCorn(day) }
            : candidate,
        ),
      },
      [createAgronomySystem(10)],
      { seed },
    undefined, { allowPartialSystems: true }).fields[0]?.cropStand;

  test('a hot but sub-lethal day grades the stand without failing it', () => {
    const scenario = findFieldDay(
      (tMax) =>
        tMax > FLOWERING_HEAT_RULES.corn.thresholdC &&
        tMax <= FLOWERING_HEAT_RULES.corn.killThresholdC,
    );
    const settled = settle(scenario.seed, scenario.day);
    expect(settled?.stage).not.toBe('failed');
    expect(settled?.deathCause).toBeUndefined();
    expect(settled?.floweringHotDays).toBe(1);
  });

  test('a day above the kill threshold fails the stand as heat', () => {
    const scenario = findFieldDay(
      (tMax) => tMax > FLOWERING_HEAT_RULES.corn.killThresholdC,
    );
    const settled = settle(scenario.seed, scenario.day);
    expect(settled?.stage).toBe('failed');
    expect(settled?.deathCause).toBe('heat');
  });
});

// Keep the maturity fraction pinned: the accrual starts exactly at the mature
// stage boundary, not at a private threshold.
test('standing shatter starts at the mature stage fraction', () => {
  expect(STAGE_GDD_FRACTIONS.mature).toBe(0.95);
  expect(
    daysPastMaturityForStand(standWithHistory([qualityRecord(100, 949)]), {
      day: 120,
      yearIndex: 0,
    }),
  ).toBe(0);
});

describe('flowering heat settlement and the seed-1 lethal day', () => {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');

  const cornStand = (overrides: Partial<CropStand> = {}): CropStand => ({
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 46,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    gddAccrued: 600,
    stage: 'flowering',
    ...overrides,
  });

  const tickWith = (
    stand: CropStand,
    day: number,
    seed = '1',
  ): CropStand | undefined =>
    runTick(
      {
        ...state,
        clock: clockAtTick((day - 1) * 4 + 3),
        fields: state.fields.map((candidate, index) =>
          index === 0 ? { ...candidate, cropStand: stand } : candidate,
        ),
      },
      [createAgronomySystem(10)],
      { seed },
    undefined, { allowPartialSystems: true }).fields[0]?.cropStand;

  test('seed 1 day 143 reaches the corn kill threshold and kills a flowering stand', () => {
    const local = weatherForField({
      seed: '1',
      yearIndex: state.clock.yearIndex,
      day: 143,
      fieldId: field.id,
      profile: fieldWeatherProfileForField(field),
    });
    expect(local.tMaxC).toBeGreaterThanOrEqual(
      FLOWERING_HEAT_RULES.corn.killThresholdC,
    );
    const settled = tickWith(cornStand(), 143);
    expect(settled?.stage).toBe('failed');
    expect(settled?.deathCause).toBe('heat');
  });

  test('a late-planted corn stand is not flowering on day 143 and survives', () => {
    const settled = tickWith(
      cornStand({
        plantingDay: 97,
        gddAccrued: 280,
        stage: 'vegetative',
      }),
      143,
    );
    expect(settled?.stage).not.toBe('failed');
    expect(settled?.deathCause).toBeUndefined();
  });

  test('a cool flowering day resets the hot-day counter to 0', () => {
    let coolDay: number | null = null;
    for (let day = 120; day <= 200; day += 1) {
      const local = weatherForField({
        seed: '1',
        yearIndex: state.clock.yearIndex,
        day,
        fieldId: field.id,
        profile: fieldWeatherProfileForField(field),
      });
      if (local.tMaxC <= FLOWERING_HEAT_RULES.corn.thresholdC) {
        coolDay = day;
        break;
      }
    }
    if (coolDay === null) throw new Error('no cool day found');
    const settled = tickWith(cornStand({ floweringHotDays: 3 }), coolDay);
    expect(settled?.floweringHotDays).toBe(0);
  });

  test('a 33 C flowering day materially lowers the settled biological yield', () => {
    const careful = cornStand({
      stage: 'mature',
      floweringHeatYieldFactor: 1,
    });
    const hot = cornStand({
      stage: 'mature',
      floweringHotDays: 1,
      floweringHeatYieldFactor: 0.925,
    });
    expect(harvestFloweringHeatFactor(careful)).toBe(1);
    expect(harvestFloweringHeatFactor(hot)).toBeCloseTo(0.925, 10);
    expect(
      harvestFloweringHeatFactor(careful) - harvestFloweringHeatFactor(hot),
    ).toBeGreaterThan(0.05);
  });
});
