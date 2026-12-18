/** W2 soil-water/nutrient physics: dynamic WFPS, drainage, runoff and drift seams. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { settleFieldWeatherAndSoil } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { fertilizerNutrientApplication } from '../../../src/farmbench/engine/fertilizer.ts';
import { nutrientUptakeProfile } from '../../../src/farmbench/engine/nutrient-demand.ts';
import { fallNitrogenAssessmentFromState } from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import {
  precipMmBeforeDay,
  ureaIncorporationEfficacyFromHistory,
  wetSpringRetentionFromHistory,
} from '../../../src/farmbench/engine/nutrient-timing.ts';
import {
  accumulateNitrogenProcessFlux,
  acidificationPhDelta,
  applyErosionSoilDebit,
  applyLime,
  applyNutrients,
  assertNutrientMassBalance,
  createSoil,
  dailyDenitrificationLossKgHa,
  emptyNitrogenProcessLedger,
  PHOSPHORUS_RUNOFF_THRESHOLD_KGHA,
  phosphorusPotassiumRunoffKgHa,
  phQualityFactor,
  plantAvailableWaterFraction,
  pondingMmFromRunoff,
  preDrainWaterFilledPoreSpace,
  soilTrafficabilityReason,
  updateSoil,
  updateSoilWithFlux,
  waterFilledPoreSpace,
} from '../../../src/farmbench/engine/soil.ts';
import {
  compactionYieldFactor,
  initialStoneLoadForTexture,
  limeStaleStatus,
  soilGradingQualityFactor,
  stoneQualityFactor,
} from '../../../src/farmbench/engine/soil-grading.ts';
import { assessSoilTestSamplingConditions } from '../../../src/farmbench/engine/soil-test.ts';
import {
  applySprayToZones,
  sprayDriftTransport,
  waterloggingFactorForSoilCell,
  type ZonePlot,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import {
  DEFAULT_TILE_SYSTEM,
  dailyTileDrainageMm,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
  installTile,
  tileDrainageForSoilWater,
  waterwaySedimentLossForField,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#w2-soil-water-nutrient-physics]]
/** Bare drainage record. */
function noDrainage() {
  return {
    acres: 40,
    tileInstalled: false,
    tile: null,
    wetSpotFraction: 0.2,
    waterwayFraction: 0.05,
  };
}

describe('dynamic water-filled pore space', () => {
  test('derives pore filling from water, not a static saturation constant', () => {
    const clay = createSoil('clay');
    expect(waterFilledPoreSpace(clay)).toBeCloseTo(
      clay.waterMm / (clay.saturation * 1000),
      10,
    );
    expect(waterFilledPoreSpace(clay, 250)).toBeGreaterThan(0.6);
    expect(preDrainWaterFilledPoreSpace(clay, 50, 100)).toBeGreaterThan(0.6);
    expect(waterFilledPoreSpace(clay, 10_000)).toBe(1);
  });

  test('transient ponding makes denitrification fire on a warm soil', () => {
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
    expect(soaked.waterFlux.preDrainWaterFilledPoreSpace).toBeGreaterThan(0.6);
    expect(
      dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: 100,
        soilTemperatureC: 20,
        waterFilledPoreSpace: 0.9,
      }),
    ).toBeGreaterThan(0);
  });

  test('starting loam can cross the anaerobic onset on a capped rain day', () => {
    const loam = createSoil('loam');
    const atFieldCapacity = { ...loam, waterMm: loam.fieldCapacityMm };
    const result = updateSoilWithFlux(atFieldCapacity, {
      precipMm: 50,
      et0Mm: 0,
      airTempC: 25,
    });
    expect(result.waterFlux.preDrainWaterFilledPoreSpace).toBeGreaterThan(0.6);
    expect(result.nitrogenProcessFlux.denitrificationKgHa).toBeGreaterThan(0);
  });

  test('texture and duration replace the flat infiltration cap', () => {
    const sand = createSoil('sand');
    const clay = createSoil('clay');
    const sandy = updateSoilWithFlux(sand, {
      precipMm: 100,
      et0Mm: 0,
      airTempC: 15,
      hours: 1,
    });
    const clayey = updateSoilWithFlux(clay, {
      precipMm: 100,
      et0Mm: 0,
      airTempC: 15,
      hours: 1,
    });
    expect(sandy.waterFlux.infiltrationMm).toBeGreaterThan(
      clayey.waterFlux.infiltrationMm,
    );
    expect(clayey.waterFlux.runoffMm).toBeGreaterThan(sandy.waterFlux.runoffMm);
    expect(clayey.waterFlux.pondedMm).toBeGreaterThan(0);
    expect(pondingMmFromRunoff(30, 12)).toBe(18);
  });

  test('trafficability reason uses the same wet/frozen thresholds as the gate', () => {
    const base = createSoil('loam');
    expect(soilTrafficabilityReason({ ...base, temperatureC: 1 })).toBe(
      'frozen',
    );
    const wet = {
      ...base,
      waterMm:
        base.wiltingPointMm +
        0.96 * (base.fieldCapacityMm - base.wiltingPointMm),
    };
    expect(plantAvailableWaterFraction(wet)).toBeGreaterThan(0.95);
    expect(soilTrafficabilityReason(wet)).toBe('saturated');
    expect(soilTrafficabilityReason(base)).toBe('trafficable');
  });
});

describe('reachable nutrient runoff and real topsoil debit', () => {
  test('high-test P/K fields lose nutrients in a heavy rain', () => {
    const high = phosphorusPotassiumRunoffKgHa({
      phosphorusKgHa: PHOSPHORUS_RUNOFF_THRESHOLD_KGHA + 30,
      potassiumKgHa: 200,
      precipMm: 40,
      runoffMm: 30,
      slopePct: 6,
      coverPct: 0.1,
    });
    const low = phosphorusPotassiumRunoffKgHa({
      phosphorusKgHa: 10,
      potassiumKgHa: 90,
      precipMm: 40,
      runoffMm: 30,
      slopePct: 6,
      coverPct: 0.1,
    });
    expect(high.phosphorusKgHa).toBeGreaterThan(0);
    expect(high.potassiumKgHa).toBeGreaterThan(0);
    expect(low.phosphorusKgHa).toBe(0);
    expect(low.potassiumKgHa).toBe(0);
  });

  test('erosion debits topsoil organic matter and bound nutrients', () => {
    const soil = {
      ...createSoil('loam'),
      phosphorusKgHa: 40,
      potassiumKgHa: 200,
      nitrateNitrogenKgHa: 30,
      ammoniumNitrogenKgHa: 20,
      nitrogenKgHa: 50,
    };
    const debit = applyErosionSoilDebit(soil, 12_000);
    expect(debit.soilLostKgHa).toBe(12_000);
    expect(debit.soil.organicMatterPct).toBeLessThan(soil.organicMatterPct);
    expect(debit.soil.phosphorusKgHa).toBeLessThan(soil.phosphorusKgHa);
    expect(debit.soil.potassiumKgHa).toBeLessThan(soil.potassiumKgHa);
    expect(debit.losses.nitrogenKgHa ?? 0).toBeGreaterThan(0);
  });

  test('acidifying N has a reachable pH consequence', () => {
    expect(acidificationPhDelta(150)).toBeGreaterThan(0.1);
    expect(acidificationPhDelta(0)).toBe(0);
  });

  test('process ledger and mass-balance assertion close a soil update', () => {
    const soil = createSoil('clay');
    const result = updateSoilWithFlux(
      { ...soil, waterMm: soil.fieldCapacityMm },
      { precipMm: 100, et0Mm: 0, airTempC: 20 },
    );
    assertNutrientMassBalance(soil, result.soil, result.nutrientFlux);
    const ledger = accumulateNitrogenProcessFlux(
      emptyNitrogenProcessLedger(),
      result.nitrogenProcessFlux,
    );
    expect(ledger.events).toBe(1);
    expect(ledger.denitrifiedKgHa).toBeGreaterThan(0);
    expect(
      updateSoil(soil, { precipMm: 0, et0Mm: 0, airTempC: 10 }),
    ).toBeDefined();
  });

  test('fertilizer N application honors a wet-spring retention factor', () => {
    const full = fertilizerNutrientApplication('fertilizer-n', 100);
    const retained = fertilizerNutrientApplication('fertilizer-n', 100, 1, 0.7);
    expect(retained.nitrogenKgHa ?? 0).toBeCloseTo(
      (full.nitrogenKgHa ?? 0) * 0.7,
      10,
    );
  });

  test('opening soil starts below the pH sufficiency band so lime pays', () => {
    const loam = createSoil('loam');
    expect(phQualityFactor(loam.ph)).toBeLessThan(1);
    const limed = applyLime(loam, 2);
    expect(limed.ph).toBeGreaterThan(loam.ph);
    expect(phQualityFactor(limed.ph)).toBeGreaterThan(phQualityFactor(loam.ph));
  });
});

describe('live drainage and waterway sediment seams', () => {
  test('installed tile removes water and a blowout cuts capacity', () => {
    const bare = noDrainage();
    const tiled = installTile(bare);
    expect(
      tileDrainageForSoilWater({
        field: bare,
        waterMm: 300,
        fieldCapacityMm: 200,
      }),
    ).toBe(0);
    const drained = tileDrainageForSoilWater({
      field: tiled,
      waterMm: 300,
      fieldCapacityMm: 200,
    });
    expect(drained).toBeGreaterThan(0);
    expect(drained).toBeLessThanOrEqual(
      DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
    );
    const blown = { ...tiled, tileBlowout: true };
    expect(dailyTileDrainageMm(blown, 100)).toBeLessThan(
      dailyTileDrainageMm(tiled, 100),
    );
    expect(effectiveDrainageCoefficientMmPerDay(blown)).toBeLessThan(
      effectiveDrainageCoefficientMmPerDay(tiled),
    );
  });

  test('degraded waterway loses more sediment than a sound one', () => {
    const field = { ...noDrainage(), waterwayFraction: 0.1 };
    const sound = waterwaySedimentLossForField({
      field,
      runoffMm: 40,
      slopePct: 8,
    });
    const degraded = waterwaySedimentLossForField({
      field: { ...field, waterwayCondition: 0.2 },
      runoffMm: 40,
      slopePct: 8,
    });
    expect(sound).toBeGreaterThan(0);
    expect(degraded).toBeGreaterThan(sound);
  });
});

describe('quarter-day field settlement', () => {
  function settlementField() {
    const soil = createSoil('loam');
    return {
      id: 'F-TILE',
      soilClass: 'A+',
      acres: 40,
      widthM: 400,
      lengthM: 400,
      soil: { ...soil, waterMm: soil.fieldCapacityMm },
      drainage: installTile(noDrainage()),
    };
  }

  const settlementState = { notices: [], workOrders: [] };

  test('tile drainage settles one quarter-day of capacity per tick', () => {
    const result = settleFieldWeatherAndSoil({
      state: settlementState as never,
      field: settlementField() as never,
      weather: { ...dailyWeather('tile-hours', 180), precipMm: 100 },
      seed: 'tile-hours',
      context: {
        completedClock: { yearIndex: 0, day: 180, phase: 'night', ticks: 719 },
      } as never,
      drought: false,
      frost: false,
      notices: [],
      repairOrders: [],
      burstRepairs: [],
    });
    expect(result.tileDrainageMm).toBeGreaterThan(0);
    expect(result.tileDrainageMm).toBeLessThanOrEqual(
      DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay / 4,
    );
  });

  test('tile blowout is rolled once on the Night tick', () => {
    const field = {
      ...settlementField(),
      drainage: {
        ...installTile(noDrainage()),
        tileCondition: 0.05,
        outletBlocked: true,
      },
    };
    const seed = 'tile-blowout-night';
    const day = Array.from({ length: 365 }, (_, index) => index + 1).find(
      (candidate) =>
        uniform(seed, 'weather', candidate, `tile-blowout:${field.id}`, 0) <
        0.2,
    );
    if (day === undefined) throw new Error('missing low tile-blowout roll');
    const settle = (
      phase: 'morning' | 'night',
      drainage: FieldDrainage = field.drainage,
    ) =>
      settleFieldWeatherAndSoil({
        state: settlementState as never,
        field: { ...field, drainage } as never,
        weather: { ...dailyWeather(seed, day), precipMm: 100, windMs: 20 },
        seed,
        context: {
          completedClock: {
            yearIndex: 0,
            day,
            phase,
            ticks: (day - 1) * 4 + (phase === 'night' ? 3 : 0),
          },
        } as never,
        drought: false,
        frost: false,
        notices: [],
        repairOrders: [],
        burstRepairs: [],
      });
    expect(settle('morning').drainage?.tileBlowout).not.toBe(true);
    const night = settle('night');
    expect(night.drainage?.tileBlowout).toBe(true);
    expect(
      settle('night', night.drainage ?? field.drainage).drainage?.tileBlowout,
    ).toBe(true);
  });
});

describe('grading gates reach yield', () => {
  test('compaction, stones and stale lime all carry a factor', () => {
    expect(compactionYieldFactor(0.5)).toBeLessThan(compactionYieldFactor(0));
    const load = initialStoneLoadForTexture('sand', 0.95);
    expect(load).toBeGreaterThanOrEqual(0);
    expect(load).toBeLessThanOrEqual(3);
    expect(stoneQualityFactor(3, 'potato')).toBeLessThan(
      stoneQualityFactor(0, 'potato'),
    );
    const stale = limeStaleStatus({
      status: 'applied',
      appliedYearIndex: 0,
      appliedDay: 10,
      clockYearIndex: 0,
      clockDay: 340,
      staleAfterDays: 120,
    });
    expect(stale.stale).toBe(true);
    expect(
      soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0.5,
        stoneLoad: 2,
        lime: stale,
      }),
    ).toBeLessThan(
      soilGradingQualityFactor({
        soilClass: 'A+',
        compaction: 0,
        stoneLoad: 0,
      }),
    );
  });
});

describe('soil-test waterlogging uses consistent units', () => {
  test('explicit WFPS flags a soaked sample', () => {
    const warnings = assessSoilTestSamplingConditions({
      waterFilledPoreSpace: 0.95,
    });
    expect(warnings.map((warning) => warning.cause)).toContain('waterlogging');
  });
});

describe('nutrient timing sees real rain', () => {
  test('observed spring rain and pre-application rain drive retention', () => {
    const wet = [
      { day: 100, precipMm: 200 },
      { day: 101, precipMm: 100 },
    ];
    const dry = [{ day: 100, precipMm: 5 }];
    expect(precipMmBeforeDay(wet, 110, 20)).toBe(300);
    const application = {
      form: 'anhydrous' as const,
      rateLbNPerAcre: 150,
      applicationDay: 110,
      soilTempC: 8,
      inhibitorUsed: false,
    };
    expect(wetSpringRetentionFromHistory(application, wet)).toBeLessThan(
      wetSpringRetentionFromHistory(application, dry),
    );
    const assessment = fallNitrogenAssessmentFromState({
      ...application,
      springPrecipMm: 300,
    });
    expect(assessment.plan.rateLbNPerAcre).toBe(150);
    expect(assessment.retentionFactor).toBeLessThan(1);
  });

  test('urea ahead of observed heavy rain loses efficacy', () => {
    const outcome = ureaIncorporationEfficacyFromHistory({
      form: 'urea',
      incorporationPlanned: false,
      applicationDay: 120,
      history: [{ day: 116, precipMm: 22 }],
    });
    expect(outcome.efficacyFactor).toBe(0.55);
    expect(outcome.warnings.join(' ')).toContain('volatilisation');
  });

  test('sufficiency profile names the limiting nutrient', () => {
    const profile = nutrientUptakeProfile({
      cropId: 'corn',
      actualUptakeKgHa: { nitrogen: 100, phosphorus: 1, potassium: 10 },
      gddAccrued: 50,
      gddTarget: 100,
      soilPh: 6.5,
    });
    expect(profile).not.toBeNull();
    expect(profile?.limitingNutrient).toBe('phosphorus');
    expect(profile?.nutrientQuality).toBeLessThan(1);
    expect(profile?.rows).toHaveLength(3);
  });
});

describe('spray drift transport and dynamic cell waterlogging', () => {
  test('wind drives off-target drift and reduces on-target deposit', () => {
    const calm = sprayDriftTransport({ windMs: 2, rateLPerAcre: 10 });
    const windy = sprayDriftTransport({ windMs: 12, rateLPerAcre: 10 });
    expect(windy.driftLossFactor).toBeGreaterThan(calm.driftLossFactor);
    expect(windy.downwindDepositLPerAcre).toBeGreaterThan(0);
    const zones: ZonePlot[] = [
      { id: 'Z1', acres: 10, soil: createSoil('loam'), weedSeedbank: 0.2 },
    ];
    const base = applySprayToZones(zones, {
      fieldId: 'F',
      workOrderId: 'W',
      productId: 'herbicide-a',
      rateLPerAcre: 10,
      targetZoneIds: ['Z1'],
      yearIndex: 0,
      day: 100,
      windMs: 2,
    });
    const drift = applySprayToZones(zones, {
      fieldId: 'F',
      workOrderId: 'W',
      productId: 'herbicide-a',
      rateLPerAcre: 10,
      targetZoneIds: ['Z1'],
      yearIndex: 0,
      day: 100,
      windMs: 12,
    });
    expect(drift.log[0]?.depositLPerAcre ?? 0).toBeLessThan(
      base.log[0]?.depositLPerAcre ?? 0,
    );
  });

  test('ponded cell waterlogging is relieved by installed tile', () => {
    const soil = { ...createSoil('clay'), waterMm: 260 };
    const undrained = waterloggingFactorForSoilCell(soil, undefined, 250);
    const tiled = waterloggingFactorForSoilCell(
      soil,
      installTile(noDrainage()),
      250,
    );
    expect(undrained).toBeLessThan(1);
    expect(tiled).toBeGreaterThanOrEqual(undrained);
  });
});

describe('quarter-day annual budgets', () => {
  const TICKS_PER_DAY = 4;

  function referenceNitrogenYear(hours: 6 | undefined) {
    let soil = createSoil('loam');
    let nitrogenLostKgHa = 0;
    let mineralizedKgHa = 0;
    for (let day = 1; day <= 365; day += 1) {
      soil = applyNutrients(soil, { nitrogenKgHa: 2 });
      const precipMm = 6 + (day % 7);
      const steps = hours === undefined ? 1 : TICKS_PER_DAY;
      for (let step = 0; step < steps; step += 1) {
        const result = updateSoilWithFlux(soil, {
          precipMm: precipMm / steps,
          et0Mm: 2 / steps,
          airTempC: 18,
          ...(hours === undefined ? {} : { hours }),
        });
        soil = result.soil;
        nitrogenLostKgHa += result.nutrientFlux.losses.nitrogenKgHa ?? 0;
        mineralizedKgHa += result.nitrogenProcessFlux.mineralizationKgHa;
      }
    }
    return { nitrogenLostKgHa, mineralizedKgHa };
  }

  test('a quarter-day year loses the nitrogen a daily-rate year loses', () => {
    const quarter = referenceNitrogenYear(6);
    const daily = referenceNitrogenYear(undefined);
    expect(quarter.nitrogenLostKgHa).toBeGreaterThan(0);
    expect(quarter.nitrogenLostKgHa / daily.nitrogenLostKgHa).toBeGreaterThan(
      0.9,
    );
    expect(quarter.nitrogenLostKgHa / daily.nitrogenLostKgHa).toBeLessThan(1.1);
    expect(quarter.mineralizedKgHa / daily.mineralizedKgHa).toBeGreaterThan(
      0.98,
    );
    expect(quarter.mineralizedKgHa / daily.mineralizedKgHa).toBeLessThan(1.02);
  });

  test('a quarter-day year drains one design day of tile water per day', () => {
    let soil = createSoil('loam');
    const field = installTile(noDrainage());
    let tileDrainedMm = 0;
    for (let day = 1; day <= 365; day += 1) {
      for (let step = 0; step < TICKS_PER_DAY; step += 1) {
        const tileDrainageMm = tileDrainageForSoilWater({
          field,
          waterMm: soil.waterMm + 10,
          fieldCapacityMm: soil.fieldCapacityMm,
          hours: 6,
        });
        const result = updateSoilWithFlux(soil, {
          precipMm: 10,
          et0Mm: 0,
          airTempC: 18,
          hours: 6,
          tileDrainageMm,
        });
        soil = result.soil;
        tileDrainedMm += result.waterFlux.tileDrainageMm;
      }
    }
    const designYearMm = DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay * 365;
    expect(tileDrainedMm).toBeGreaterThan(designYearMm * 0.99);
    expect(tileDrainedMm).toBeLessThan(designYearMm * 1.01);
  });
});

expectTypeOf(waterFilledPoreSpace).not.toBeAny();
expectTypeOf(phosphorusPotassiumRunoffKgHa).not.toBeAny();
expectTypeOf(tileDrainageForSoilWater).not.toBeAny();
expectTypeOf(sprayDriftTransport).not.toBeAny();
