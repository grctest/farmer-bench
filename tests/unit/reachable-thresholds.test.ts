/** Reachable wired-physics thresholds: swaths, wetness, drainage, crust, heat and mites. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  DROWN_WFPS,
  HAIL_BACKGROUND_INTENSITY_SHARE,
  HAIL_KILL_THRESHOLD,
} from '../../src/farmbench/engine/agronomy.ts';
import { settleFieldWeatherAndSoil } from '../../src/farmbench/engine/agronomy-field-weather.ts';
import { varroaSeasonFactor } from '../../src/farmbench/engine/apiary-quality.ts';
import {
  createApiarySystem,
  MITE_HEALTH_DEBIT_PER_TICK,
  updateColony,
} from '../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../src/farmbench/engine/clock.ts';
import {
  cropWeatherStress,
  HAIL_EVENT_INTENSITY,
} from '../../src/farmbench/engine/crop-zones.ts';
import {
  HEAT_DOME_TRIGGER_BAND_C,
  HEAT_DOME_TRIGGER_TEMP_C,
  heatDomeHotDayThresholdC,
  heatDomeTriggerBand,
  hotDayStreak,
} from '../../src/farmbench/engine/events.ts';
import {
  heatStressDanger,
  heatStressThresholdForHumidity,
} from '../../src/farmbench/engine/livestock-depth.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  createSoil,
  DENITRIFICATION_FULL_WFPS,
  DENITRIFICATION_ONSET_WFPS,
  dailyDenitrificationLossKgHa,
  infiltrationCapacityMm,
  isTrafficable,
  TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
  updateSoilWithFlux,
} from '../../src/farmbench/engine/soil.ts';
import { hailSwathForDay } from '../../src/farmbench/engine/spatial/weather-field.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  drainedWaterloggingFactor,
  installTile,
  pondDepthMmForField,
  tileDrainageForSoilWater,
} from '../../src/farmbench/engine/tile-drainage.ts';
import { frostKillFactor } from '../../src/farmbench/engine/timing-curves.ts';
import {
  dailyWeather,
  hailDamageForField,
  hailSwathIntensity,
  weatherForRunDay,
} from '../../src/farmbench/engine/weather.ts';
import {
  WATERLOGGING_FULL_WFPS,
  WATERLOGGING_ONSET_WFPS,
  waterloggingStressFactor,
} from '../../src/farmbench/engine/yield.ts';

// @lat: [[unit#Unit test suite#reachable-thresholds]]
describe('reachable wired physics thresholds', () => {
  test('hail swath placement diverges two seeded fields across the kill gate', () => {
    const seed = 'reachable-hail';
    const day = 10;
    const windDirectionDeg = 225;
    const inside = hailSwathIntensity({
      seed,
      day,
      fieldId: 'F-001',
      windDirectionDeg,
    });
    const outside = hailSwathIntensity({
      seed,
      day,
      fieldId: 'F-000',
      windDirectionDeg,
    });
    expect(inside).toBeGreaterThan(0);
    expect(outside).toBe(0);
    const regional = HAIL_EVENT_INTENSITY['high'] ?? 1;
    const fieldIntensity = (swath: number): number =>
      swath > 0
        ? hailDamageForField({
            regionalIntensity: regional,
            swathIntensity: swath,
          })
        : regional * HAIL_BACKGROUND_INTENSITY_SHARE;
    expect(fieldIntensity(inside)).toBeGreaterThanOrEqual(HAIL_KILL_THRESHOLD);
    expect(fieldIntensity(outside)).toBeLessThan(HAIL_KILL_THRESHOLD);
    expect(fieldIntensity(inside)).toBeGreaterThan(fieldIntensity(outside));
  });

  test('grid swath centre follows the published wind direction', () => {
    const east = hailSwathForDay('reachable-hail', 'F-001', 10, 1, 0);
    const west = hailSwathForDay('reachable-hail', 'F-001', 10, 1, 180);
    expect(east.active).toBe(true);
    expect(west.active).toBe(true);
    expect(east.centreU).not.toBe(west.centreU);
  });

  test('dynamic wetness fires denitrification and graded waterlogging', () => {
    const soil = createSoil('clay');
    const dry = updateSoilWithFlux(soil, {
      precipMm: 20,
      et0Mm: 2,
      airTempC: 20,
    });
    const soaked = updateSoilWithFlux(soil, {
      precipMm: 20,
      et0Mm: 2,
      airTempC: 20,
      pondedWaterMm: 220,
    });
    expect(dry.nitrogenProcessFlux.denitrificationKgHa).toBe(0);
    expect(soaked.nitrogenProcessFlux.denitrificationKgHa).toBeGreaterThan(0);
    expect(
      dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: 100,
        soilTemperatureC: 20,
        waterFilledPoreSpace: 0.6,
        onsetWfps: DENITRIFICATION_ONSET_WFPS,
        fullWfps: DENITRIFICATION_FULL_WFPS,
      }),
    ).toBeGreaterThan(0);
    expect(
      waterloggingStressFactor(
        0.7,
        WATERLOGGING_ONSET_WFPS,
        WATERLOGGING_FULL_WFPS,
      ),
    ).toBeLessThan(1);
    expect(
      waterloggingStressFactor(
        0.45,
        WATERLOGGING_ONSET_WFPS,
        WATERLOGGING_FULL_WFPS,
      ),
    ).toBe(1);
    const drained = drainedWaterloggingFactor(
      0.7,
      installTile({
        acres: 10,
        tileInstalled: false,
        tile: null,
        wetSpotFraction: 0,
        waterwayFraction: 0,
      }),
      WATERLOGGING_ONSET_WFPS,
      WATERLOGGING_FULL_WFPS,
    );
    expect(drained).toBeGreaterThanOrEqual(
      waterloggingStressFactor(
        0.7,
        WATERLOGGING_ONSET_WFPS,
        WATERLOGGING_FULL_WFPS,
      ),
    );
    expect(
      drainedWaterloggingFactor(
        0.7,
        {
          acres: 10,
          tileInstalled: false,
          tile: null,
          wetSpotFraction: 0,
          waterwayFraction: 0,
        },
        WATERLOGGING_ONSET_WFPS,
        WATERLOGGING_FULL_WFPS,
      ),
    ).toBeLessThan(drained);
    expect(DROWN_WFPS).toBeLessThan(1);
  });

  test('wet trafficability gate fires on the reachable plant-available band', () => {
    const soil = createSoil('loam');
    const span = soil.fieldCapacityMm - soil.wiltingPointMm;
    const wet = {
      ...soil,
      waterMm:
        soil.wiltingPointMm +
        span * TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
      temperatureC: 12,
    };
    expect(isTrafficable(soil)).toBe(true);
    expect(isTrafficable(wet)).toBe(false);
  });

  test('tile drainage and pond depth reach the live soil update', () => {
    const bare = {
      acres: 10,
      tileInstalled: false,
      tile: null,
      wetSpotFraction: 0.2,
      waterwayFraction: 0,
    };
    const tiled = installTile(bare, DEFAULT_TILE_SYSTEM);
    expect(
      tileDrainageForSoilWater({
        field: bare,
        waterMm: 300,
        fieldCapacityMm: 200,
      }),
    ).toBe(0);
    const removed = tileDrainageForSoilWater({
      field: tiled,
      waterMm: 300,
      fieldCapacityMm: 200,
    });
    expect(removed).toBeGreaterThan(0);
    const soil = createSoil('loam');
    const undrained = updateSoilWithFlux(soil, {
      precipMm: 30,
      et0Mm: 0,
      airTempC: 18,
    });
    const drained = updateSoilWithFlux(soil, {
      precipMm: 30,
      et0Mm: 0,
      airTempC: 18,
      tileDrainageMm: removed,
    });
    expect(drained.soil.waterMm).toBeLessThan(undrained.soil.waterMm);
    expect(drained.waterFlux.tileDrainageMm).toBeGreaterThan(0);
    const infiltration = infiltrationCapacityMm('loam', 3);
    expect(pondDepthMmForField(tiled, 50, infiltration)).toBeLessThan(
      pondDepthMmForField(bare, 50, infiltration),
    );
    expect(pondDepthMmForField(bare, 50, infiltration)).toBeGreaterThan(0);
  });

  test('live soil settlement applies tile flux and persists pond depth', async () => {
    const catalog = await loadCatalogBundle();
    const state = buildStartingState(catalog);
    const base = state.fields[0];
    if (base === undefined) throw new Error('starting state has no field');
    const field = {
      ...base,
      soil: { ...base.soil, waterMm: base.soil.fieldCapacityMm },
      drainage: installTile({
        acres: base.acres,
        tileInstalled: false,
        tile: null,
        wetSpotFraction: 0.2,
        waterwayFraction: 0,
      }),
    };
    const result = settleFieldWeatherAndSoil({
      state,
      field,
      weather: {
        day: 180,
        tMinC: 18,
        tMaxC: 26,
        precipMm: 100,
        et0Mm: 3,
        solarMj: 20,
        windMs: 3,
        windDirectionDeg: 225,
        relativeHumidityPct: 80,
      } as never,
      seed: 'reachable-drain',
      context: {
        completedClock: {
          yearIndex: 0,
          day: 180,
          phase: 'night',
          ticks: 719,
        },
      },
      drought: false,
      frost: false,
      notices: [],
      repairOrders: [],
      burstRepairs: [],
      nextWorkOrderNumber: 1,
    });
    expect(result.tileDrainageMm).toBeGreaterThan(0);
    expect(result.soilWeatherFlux.waterFlux.tileDrainageMm).toBeGreaterThan(0);
    expect(result.drainage?.pondDepthMm).toBeGreaterThanOrEqual(0);
    expect(result.pondDepthMm).toBe(result.drainage?.pondDepthMm ?? 0);
  });

  test('cumulative crusting crosses the replant trigger and prices emerged plants', () => {
    const makeStand = (lossPct: number, emerged: number, rain48h: number) =>
      ({
        id: 'f1',
        soilClass: 'loam',
        soil: {
          texture: 'clay_loam',
          waterMm: 120,
          saturation: 0.45,
          phosphorusKgHa: 20,
          potassiumKgHa: 150,
          nitrogenKgHa: 60,
        },
        cropStand: {
          cropId: 'corn',
          stage: 'emergence',
          plantingDay: 60,
          plantingYear: 0,
          gddTarget: 1200,
          gddAccrued: 0,
          baseTempC: 10,
          populationFactor: 1,
          sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
          yieldPotentialPerAcre: 180,
          yieldUnit: 'bu',
          qualityAccumulator: null,
          qualityHistory: [],
          cumulativeQuality: 1,
          dailyQuality: 1,
          targetPlantsPerAcre: 32_000,
          crustLossPct: lossPct,
          crustRain48hMm: rain48h,
          emergedPlantsPerAcre: emerged,
        },
      }) as unknown as FarmState['fields'][number];
    const first = cropWeatherStress({
      field: makeStand(0, 32_000, 60),
      weather: { day: 120, precipMm: 60, tMinC: 12, tMaxC: 20 } as never,
      drought: false,
      workOrders: [],
      ticks: 480,
    });
    expect(first.crustLossFraction).toBeGreaterThanOrEqual(0.3);
    expect(first.emergedPlants ?? 0).toBeLessThan(32_000);
    expect(first.replantRecommended).toBe(false);
    const second = cropWeatherStress({
      field: makeStand(35, 20_800, 60),
      weather: { day: 121, precipMm: 60, tMinC: 12, tMaxC: 20 } as never,
      drought: false,
      workOrders: [],
      ticks: 484,
    });
    expect(second.crustLossFraction).toBeGreaterThan(0);
    expect(second.emergedPlants ?? 0).toBeLessThan(18_000);
    expect(second.replantRecommended).toBe(true);
    expect(second.crustEmergenceFactor).toBeLessThan(1);
  });

  test('heat and frost gates use the calibrated live bands', () => {
    expect(frostKillFactor(-2.2, 0, false)).toBeLessThanOrEqual(0);
    expect(heatStressDanger(32, 30)).toBe(true);
    expect(heatStressDanger(28, 30)).toBe(false);
    expect(heatStressThresholdForHumidity(30)).toBeLessThan(
      heatStressThresholdForHumidity(90),
    );
    expect(
      dailyWeather('reachable-heat', 200).relativeHumidityPct,
    ).toBeGreaterThan(0);
  });

  test('an untreated seeded colony crosses the mite damage gate within a year', async () => {
    const catalog = await loadCatalogBundle();
    const initial = buildStartingState(catalog);
    const apiary = createApiarySystem(catalog.apiary);
    let state = {
      ...initial,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.02,
          },
          valueCents: 26_800,
          syrupReserveKg: 15,
          syrupReserveValueCents: 1_800,
        },
      ],
    } as unknown as FarmState;
    let crossedDay = 0;
    for (let day = 1; day <= 365; day += 1) {
      for (let phaseIndex = 0; phaseIndex < PHASES.length; phaseIndex += 1) {
        state = apiary.run(state, {
          completedClock: {
            yearIndex: 0,
            day,
            phase: PHASES[phaseIndex] ?? 'morning',
            ticks: (day - 1) * PHASES.length + phaseIndex,
          },
          seed: '1',
        });
      }
      if ((state.apiary[0]?.colony.miteLevel ?? 0) > 0.5) {
        crossedDay = day;
        break;
      }
    }
    expect(crossedDay).toBeGreaterThan(0);
    expect(crossedDay).toBeLessThanOrEqual(365);
    expect(MITE_HEALTH_DEBIT_PER_TICK).toBeGreaterThan(0);
    const moved = updateColony(
      {
        id: 'B',
        healthPct: 100,
        population: 20_000,
        honeyKg: 0,
        miteLevel: 0.49,
      },
      {
        nectarFlow: 0,
        miteGrowth: 0.1 * varroaSeasonFactor(200, 30),
        mortalityRate: 0,
      },
    );
    expect(moved.miteLevel).toBeGreaterThan(0.5);
    expect(moved.healthPct).toBeLessThan(100);
  });

  test('heat-dome trigger is a seeded reachable band with Math.max as a floor only', () => {
    const band = heatDomeTriggerBand();
    expect(band.requiredHotDays).toBeGreaterThan(0);
    expect(band.minC).toBe(HEAT_DOME_TRIGGER_BAND_C.minC);
    expect(band.maxC).toBe(HEAT_DOME_TRIGGER_BAND_C.maxC);
    expect(HEAT_DOME_TRIGGER_TEMP_C).toBeGreaterThanOrEqual(band.minC);
    expect(HEAT_DOME_TRIGGER_TEMP_C).toBeLessThanOrEqual(band.maxC);
    expect(heatDomeHotDayThresholdC()).toBe(
      Math.max(HEAT_DOME_TRIGGER_BAND_C.minC, HEAT_DOME_TRIGGER_TEMP_C),
    );

    let hotDay = 0;
    for (let day = 1; day <= 365; day += 1) {
      const tMaxC = weatherForRunDay({ seed: '1', yearIndex: 0, day }).tMaxC;
      if (tMaxC >= heatDomeHotDayThresholdC()) {
        hotDay = day;
        break;
      }
    }
    expect(hotDay).toBeGreaterThan(0);
    expect(hotDayStreak('1', undefined, 0, hotDay)).toBeGreaterThanOrEqual(1);

    const controlPeak = Math.max(
      ...Array.from(
        { length: 365 },
        (_, index) =>
          weatherForRunDay({ seed: '187', yearIndex: 0, day: index + 1 }).tMaxC,
      ),
    );
    expect(controlPeak).toBeLessThan(heatDomeHotDayThresholdC());
    expect(hotDayStreak('187', undefined, 0, 365)).toBe(0);
  });
});
