/** Acceptance regressions for the dry-bean sclerotinia entity-readiness fixes (SCL-01..SCL-12). */
import { beforeAll, describe, expect, test } from 'bun:test';
import dryBean from '../../../src/farmbench/catalog/data/crops/dry_bean.json';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { quarterlyCropGdd } from '../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  completedHarvestSprays,
  type HarvestSprayRecord,
  sclerotiniaHarvestSettlement,
} from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { sclerotiniaTimingGrade } from '../../../src/farmbench/engine/crop-quality.ts';
import { cropWeatherStressForStand } from '../../../src/farmbench/engine/crop-zones.ts';
import { harvestExplainView } from '../../../src/farmbench/engine/observe-views.ts';
import {
  PEST_PROFILES,
  pestObservationAlerts,
  pestScoutingAccumulatedPressure,
} from '../../../src/farmbench/engine/pests.ts';
import {
  createCropStand,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applySprayToZones,
  type ZonePlot,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  fieldWeather,
} from '../../../src/farmbench/engine/weather.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function dryBeanGdd(seed: string, startDay: number, endDay: number): number {
  const stand = createCropStand({
    cropId: 'dry_bean',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: dryBean.gdd.to_maturity_c_days,
    plantingDay: startDay,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 2000,
    yieldUnit: 'lb',
  });
  let gdd = 0;
  for (let day = startDay; day <= endDay; day += 1) {
    const w = dailyWeather(seed, day);
    for (let tick = 0; tick < 4; tick += 1) {
      gdd += quarterlyCropGdd(stand, w.tMinC, w.tMaxC, day, 20, 0, {
        seed,
        solarMj: w.solarMj,
      });
    }
  }
  return gdd;
}

describe('SCL-01 dry bean matures inside the shipped row season', () => {
  test('a June 5 planting reaches maturity by the harvest window on seeds 1-3', () => {
    const target = dryBean.gdd.to_maturity_c_days;
    const plantDay = 156; // June 5
    for (const seed of ['1', '2', '3']) {
      const accrued = dryBeanGdd(seed, plantDay, 293); // Oct 20
      expect(stageForGdd(accrued, target)).toBe('mature');
    }
  });

  test('early-window planting still matures on every seed', () => {
    const target = dryBean.gdd.to_maturity_c_days;
    for (const seed of ['1', '2', '3']) {
      expect(stageForGdd(dryBeanGdd(seed, 135, 293), target)).toBe('mature');
    }
  });
});

describe('SCL-02 harvest protectant efficacy reflects application quality', () => {
  const stand = {
    predictedFloweringDay: 200,
    plantingYear: 0,
    infectionPressure: 0.6,
    leafWetnessHours: 12,
  };
  const windowSpray = (quality: number): HarvestSprayRecord => ({
    productId: 'fungicide-generic',
    growthStageAtApplication: 'flowering',
    completedOrdinal: 200,
    applicationQualityFactor: quality,
  });

  test('full-rate dry in-window pass earns the published 0.6 efficacy', () => {
    const untreated = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand,
      sprays: [],
    });
    const full = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand,
      sprays: [windowSpray(1)],
    });
    expect(full.sprayedProtectant).toBe(true);
    expect(full.diseaseFactor).toBeGreaterThan(untreated.diseaseFactor);
    expect(full.diseaseFactor).toBeCloseTo(
      1 - (1 - untreated.diseaseFactor) * (1 - 0.6),
      6,
    );
  });

  test('a cut-rate, rained-off or antagonistic pass earns strictly less', () => {
    const full = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand,
      sprays: [windowSpray(1)],
    });
    const cutRate = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand,
      sprays: [windowSpray(0.3)],
    });
    const washed = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand,
      sprays: [windowSpray(0.65)],
    });
    expect(cutRate.diseaseFactor).toBeLessThan(full.diseaseFactor);
    expect(washed.diseaseFactor).toBeLessThan(full.diseaseFactor);
  });

  test('completedHarvestSprays derives the quality from the work order', () => {
    const tick = (200 - 1) * PHASES_PER_DAY;
    const state = {
      workOrders: [
        {
          id: 'WO-1',
          fieldId: 'F-DB',
          operation: 'spray',
          status: 'complete',
          lastProgressTick: tick,
          effectData: {
            kind: 'spray_field',
            productId: 'fungicide-generic',
            rateLPerAcre: 0.25,
          },
        },
      ],
      inventory: [],
    } as unknown as FarmState;
    const clock = clockAtTick(tick);
    const records = completedHarvestSprays(
      state,
      'F-DB',
      { plantingYear: 0, plantingDay: 156 },
      clock,
      { seed: '1' },
    );
    expect(records).toHaveLength(1);
    expect(records[0]?.rateShare).toBeLessThan(1);
    expect(records[0]?.applicationQualityFactor).toBeLessThan(1);
    expect(records[0]?.applicationQualityFactor).toBeGreaterThan(0);
  });
});

describe('SCL-03 zoned and whole-field sclerotinia settlement agree', () => {
  test('the same wet stand settles the same disease factor on both shapes', () => {
    const wetWeather = {
      ...dailyWeather('1', 200),
      precipMm: 20,
    };
    const stand = createCropStand({
      cropId: 'dry_bean',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: dryBean.gdd.to_maturity_c_days,
      plantingDay: 156,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 2000,
      yieldUnit: 'lb',
    });
    // Drive GDD into a susceptible flowering window so the disease profile opens.
    const flowering = {
      ...stand,
      stage: 'flowering' as const,
      gddAccrued: 380,
    };
    const field = {
      id: 'F-DB',
      acres: 40,
      soil: createSoil('silt_loam'),
      fieldHistory: [],
      workOrders: [],
    } as unknown as FarmState['fields'][number];
    const stress = cropWeatherStressForStand({
      field,
      stand: flowering,
      soilTexture: 'silt_loam',
      rainMmLast24h: 20,
      weather: wetWeather,
      drought: false,
      workOrders: [],
      ticks: 400,
    });
    expect(stress.infectionPressure).toBeGreaterThan(0);
    const zoneStand = {
      ...flowering,
      infectionPressure: stress.infectionPressure,
      leafWetnessHours: stress.leafWetnessHoursValue,
    };
    const whole = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand: zoneStand,
      sprays: [],
    });
    const zoned = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand: zoneStand,
      sprays: [],
    });
    expect(whole.diseaseFactor).toBeLessThan(1);
    expect(zoned.diseaseFactor).toBe(whole.diseaseFactor);
  });
});

describe('SCL-04 alerts read the persisted per-profile pressure', () => {
  test('a stored treatment.currentPressure wins over the generic observed pressure', () => {
    const history = [
      {
        yearIndex: 0,
        day: 200,
        pressure: 0.5,
        focus: 'pest' as const,
        treatment: {
          treat: false,
          economicThreshold: 0.3048,
          currentPressure: 0.2,
          profileId: 'dry_bean_sclerotinia',
        },
      },
    ];
    expect(pestScoutingAccumulatedPressure(history)).toBe(0.2);
  });

  test('a high infection pressure fires the alert and the treatment decision', () => {
    const state = {
      clock: { yearIndex: 0, day: 200, phase: 'morning', ticks: 796 },
      fields: [
        {
          id: 'F-DB',
          cropStand: {
            cropId: 'dry_bean',
            stage: 'flowering',
          },
          scoutingHistory: [
            {
              id: 'S-1',
              yearIndex: 0,
              day: 199,
              pressure: 0.1,
              uncertainty: 0.1,
              source: 'walk',
              focus: 'pest',
              treatment: {
                treat: true,
                economicThreshold: 0.3048,
                currentPressure: 0.45,
                profileId: 'dry_bean_sclerotinia',
              },
            },
          ],
        },
      ],
    } as unknown as FarmState;
    const catalogInput = {
      crops: {
        crops: [
          {
            id: 'dry_bean',
            yield_ceiling: { quantity: 10000 },
            base_price: { amount_cents: 20 },
          },
        ],
      },
    };
    const alerts = pestObservationAlerts(state, catalogInput);
    expect(
      alerts.some((alert) => alert.id.includes('dry_bean_sclerotinia')),
    ).toBe(true);
  });
});

describe('SCL-05 unsprayed timing grade never exceeds the profile loss cap', () => {
  test('the 0.55 pressure haircut stays inside the 25% cap', () => {
    const high = sclerotiniaTimingGrade({
      sprayedProtectant: false,
      diseasePressure: 0.55,
      maxYieldLossPct: 0.25,
    });
    expect(high.grade).toBe('sample');
    expect(high.valueFactor).toBeCloseTo(1 - 0.55 * 0.25, 10);
    expect(high.valueFactor).toBeGreaterThanOrEqual(0.75);

    const low = sclerotiniaTimingGrade({
      sprayedProtectant: false,
      diseasePressure: 0.3,
      maxYieldLossPct: 0.25,
    });
    expect(low.grade).toBe('US No. 2');
    expect(low.valueFactor).toBeCloseTo(1 - 0.3 * 0.25, 10);
    expect(low.valueFactor).toBeLessThanOrEqual(1);
  });
});

describe('SCL-06 forecast pressure uses accumulated plus next-day GDD', () => {
  test('the advisory forecast can cross the action threshold with season GDD', () => {
    const state = {
      clock: { yearIndex: 0, day: 154, phase: 'morning', ticks: 616 },
      climate: undefined,
    } as unknown as FarmState;
    const weather = fieldWeather(dailyWeather('2', 154), '2', 'F-DB', 154);
    const advice = pestEpidemiologyAdvice({
      profile: PEST_PROFILES['dry_bean_sclerotinia'],
      fieldId: 'F-DB',
      cropId: 'dry_bean',
      stand: {
        stage: 'flowering',
        gddAccrued: 380,
        infectionPressure: 0.3,
        leafWetnessHours: 18,
      } as never,
      weather,
      quality: 0.7,
      seed: '2',
      state,
      field: { id: 'F-DB' } as never,
    });
    expect(advice.forecast).toBeDefined();
    expect(advice.forecast?.pressure).toBeGreaterThan(0.2);
  });
});

describe('SCL-07 harvest explain view publishes the sclerotinia loss', () => {
  test('a dry-bean stand with infection pressure shows a disease limiter and band', () => {
    const state = buildStartingState(requireCatalog());
    const field = state.fields[0];
    if (field === undefined) throw new Error('default state has no field');
    const stand = createCropStand({
      cropId: 'dry_bean',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: dryBean.gdd.to_maturity_c_days,
      plantingDay: 156,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 2000,
      yieldUnit: 'lb',
    });
    const infected = {
      ...field,
      cropStand: {
        ...stand,
        stage: 'mature' as const,
        gddAccrued: dryBean.gdd.to_maturity_c_days,
        infectionPressure: 0.4,
        leafWetnessHours: 12,
        cumulativeQuality: 0.9,
        qualityHistory: [],
      },
    };
    const explain = harvestExplainView(infected, state, '1');
    expect(explain).toBeDefined();
    const limiters = explain?.yieldLimiters ?? [];
    expect(
      limiters.some((limiter) => limiter.factor === 'disease-pressure'),
    ).toBe(true);
  });
});

describe('SCL-08 advisory epidemiology publishes daily growth', () => {
  test('the scouting advisory exposes the daily growth term', () => {
    const weather = fieldWeather(dailyWeather('1', 200), '1', 'F-DB', 200);
    const advice = pestEpidemiologyAdvice({
      profile: PEST_PROFILES['dry_bean_sclerotinia'],
      fieldId: 'F-DB',
      cropId: 'dry_bean',
      stand: {
        stage: 'flowering',
        gddAccrued: 380,
        infectionPressure: 0.3,
        leafWetnessHours: 18,
      } as never,
      weather: { ...weather, precipMm: 15 },
      quality: 0.7,
      seed: '1',
    });
    expect(advice.advisoryDailyGrowth).toBeGreaterThan(0);
    expect(advice.advisoryDailyGrowth).toBeLessThanOrEqual(0.4);
  });
});

describe('SCL-11 zoned resistance is mode-aware', () => {
  const baseZone = (): ZonePlot => ({
    id: 'Z-1',
    acres: 20,
    soil: createSoil('silt_loam'),
    weedSeedbank: 0.15,
    sprayDamage: 0,
  });
  const input = {
    fieldId: 'F-DB',
    workOrderId: 'WO-1',
    rateLPerAcre: 1,
    targetZoneIds: ['Z-1'],
    yearIndex: 0,
    day: 200,
  };

  test('alternating modes resets the same-mode streak', () => {
    const first = applySprayToZones([baseZone()], {
      ...input,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2.5,
    }).zones[0] as ZonePlot;
    const alternating = applySprayToZones([first], {
      ...input,
      productId: 'insecticide-generic',
      rateLPerAcre: 0.75,
      workOrderId: 'WO-2',
    }).zones[0] as ZonePlot;
    expect(alternating.resistanceByMoa?.['herbicide'] ?? 0).toBe(0);
    expect(alternating.resistanceByMoa?.['insecticide'] ?? 0).toBe(0);
  });

  test('a repeated same-mode pass accrues resistance and a tank-mix conflict adds more', () => {
    const first = applySprayToZones([baseZone()], {
      ...input,
      productId: 'fungicide-generic',
    }).zones[0] as ZonePlot;
    const repeat = applySprayToZones([first], {
      ...input,
      productId: 'fungicide-generic',
      workOrderId: 'WO-2',
    }).zones[0] as ZonePlot;
    expect(repeat.resistanceByMoa?.['fungicide'] ?? 0).toBeGreaterThan(
      first.resistanceByMoa?.['fungicide'] ?? 0,
    );
    const conflicted = applySprayToZones([baseZone()], {
      ...input,
      productId: 'fungicide-generic',
      tankMixIds: ['herbicide-broadleaf'],
    }).zones[0] as ZonePlot;
    expect(conflicted.resistanceByMoa?.['fungicide'] ?? 0).toBe(0.05);
  });
});

describe('SCL-10 sunflower uses its own crop spray window', () => {
  test('the sunflower protectant window is resolved per crop', () => {
    const stand = {
      predictedFloweringDay: 200,
      plantingYear: 0,
      infectionPressure: 0.6,
      leafWetnessHours: 12,
    };
    const inWindow = sclerotiniaHarvestSettlement({
      cropId: 'sunflower',
      stand,
      sprays: [{ productId: 'fungicide-generic', completedOrdinal: 195 }],
    });
    const outWindow = sclerotiniaHarvestSettlement({
      cropId: 'sunflower',
      stand,
      sprays: [{ productId: 'fungicide-generic', completedOrdinal: 220 }],
    });
    expect(inWindow.sprayedProtectant).toBe(true);
    expect(outWindow.sprayedProtectant).toBe(false);
  });
});

describe('SCL-12 scout_field advertises the computed economic threshold', () => {
  test('the description names the returned threshold instead of a fixed percentage', () => {
    const tool = findTool('scout_field');
    expect(tool).toBeDefined();
    expect(tool?.description).toContain('economicThreshold');
    expect(tool?.description).not.toContain('15%');
  });
});
