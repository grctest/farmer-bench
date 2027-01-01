/** Spatial weather and climate regimes. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  cropYieldBand,
  isSpecialtyCrop,
  loadCropCatalog,
  withinPlantingWindow,
} from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  loadVarietyCatalog,
  rankCatalogVarieties,
  stripTrialVarietyPair,
  varietyOrderAvailability,
  varietySeedCostCentsPerAcre,
} from '../../../src/farmbench/catalog/varieties.ts';
import {
  loadWaterCatalog,
  selectWaterSource,
  waterSourceDroughtAvailability,
} from '../../../src/farmbench/catalog/water.ts';
import {
  createAgronomySystem,
  cropSolarForDay,
  photoperiodResponseClassForStand,
  quarterlyCropGdd,
} from '../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  diseaseIntervalInoculum,
  maltingBarleyQuality,
  ROTATION_INTERVAL_YEARS,
  refinedRotationQualityFactor,
  rotationPathogenPressure,
  specialtyCropEconomicsBand,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { HEAT_DOME_TRIGGER_TEMP_C } from '../../../src/farmbench/engine/events.ts';
import {
  cropHistorySequence,
  rotationAcceptance,
  rotationDiversityIndex,
  withFieldHistory,
} from '../../../src/farmbench/engine/field-history.ts';
import {
  diseaseInfectionPressure,
  economicThresholdPressure,
  leafWetnessHours,
  PEST_PROFILES,
  pestDegreeDaysForDay,
  pestTreatmentDecision,
} from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  applyVariableRatePrescription,
  buildManagementZones,
  managementZoneYieldFactor,
  phosphorusRecommendationKgHa,
  potassiumRecommendationKgHa,
  variableRatePrescription,
} from '../../../src/farmbench/engine/soil.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  applyTileBlowout,
  dailyTileDrainageMm,
  drainedWaterloggingFactor,
  effectiveDrainageCoefficientMmPerDay,
  repairTileBlowout,
  tileBlowoutProbability,
  waterwayConveyanceShare,
  waterwaySedimentLossKgHa,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  FLOWERING_HEAT_RULES,
  planterDepthFactor,
  populationYieldFactor,
  replantEconomics,
  replantFeasible,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  activeCompoundDisasters,
  applyClimateRegime,
  applyClimateRegimeState,
  climateRegimeForYear,
  climateRegimeSequence,
  compoundDisasterSchedule,
  dailyWeather,
  driftDepositionFactor,
  driftSetbackDistanceM,
  fieldWeather,
  fieldWeatherProfileForField,
  hailSwathIntensity,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';
import {
  centralBand,
  hailDamageFactor,
} from '../../../src/farmbench/engine/yield.ts';

const catalogBundle = await loadCatalogBundle();

const fieldDrainage = {
  acres: 160,
  tileInstalled: true,
  tile: {
    spacingM: 15,
    depthM: 1.1,
    drainageCoefficientMmPerDay: 12,
    installCostCentsPerAcre: 95_000,
  },
  wetSpotFraction: 0.1,
  waterwayFraction: 0.08,
};

// @lat: [[unit-engine#Engine unit tests#spatial weather and climate regimes]]
describe('spatial weather and climate regimes', () => {
  test('field microclimate makes low pockets colder and wetter than ridges', () => {
    const regional = dailyWeather('spatial-profile', 120);
    const ridge = fieldWeather(regional, 'spatial-profile', 'F-001', 120, {
      relativeElevationM: 8,
    });
    const pocket = fieldWeather(regional, 'spatial-profile', 'F-002', 120, {
      relativeElevationM: -8,
      frostPocketOffsetC: -2,
    });
    expect(pocket.tMinC).toBeLessThan(ridge.tMinC);
    expect(pocket.precipMm).toBeGreaterThanOrEqual(ridge.precipMm);
  });

  test('field offsets conserve the regional mean in expectation', () => {
    const regional = dailyWeather('mean-conservation', 150);
    const temps = Array.from(
      { length: 400 },
      (_, index) =>
        fieldWeather(regional, 'mean-conservation', `F-${index}`, 150).tMaxC,
    );
    const mean = temps.reduce((sum, value) => sum + value, 0) / temps.length;
    expect(Math.abs(mean - regional.tMaxC)).toBeLessThan(0.2);
  });

  test('climate regimes report a real scored-year regime and shift later weather', () => {
    const scoredRegime = climateRegimeForYear('regime-seed', 0);
    expect(scoredRegime).not.toBe('neutral');
    expect(['drought', 'wet', 'heat', 'cool']).toContain(scoredRegime);
    const sequence = climateRegimeSequence('regime-seed', 12);
    expect(sequence[0]).toBe(scoredRegime);
    expect(sequence.some((regime) => regime !== 'neutral')).toBe(true);
    const weather = { ...dailyWeather('regime-weather', 200), precipMm: 10 };
    const drought = applyClimateRegime(weather, 'drought');
    const heat = applyClimateRegime(weather, 'heat');
    expect(drought.precipMm).toBeLessThan(weather.precipMm);
    expect(heat.tMaxC).toBeGreaterThan(weather.tMaxC);
    const persisted = applyClimateRegimeState(weather, {
      precipitationMultiplier: 0.7,
      temperatureDeltaC: 2,
      severity: 1,
    });
    expect(persisted.precipMm).toBeLessThan(weather.precipMm);
    expect(persisted.tMaxC).toBeGreaterThan(weather.tMaxC);
  });

  test('compound disaster campaigns phase shocks and recover', () => {
    const schedule = compoundDisasterSchedule('derecho_recovery', 150);
    expect(schedule.length).toBeGreaterThan(3);
    expect(schedule[0]?.startDay).toBe(150);
    expect(schedule.at(-1)?.endDay).toBeGreaterThan(schedule[0]?.startDay ?? 0);
    const day0 = activeCompoundDisasters('derecho_recovery', 150, 150);
    const day2 = activeCompoundDisasters('derecho_recovery', 150, 152);
    expect(day0.map((step) => step.kind)).toContain('derecho');
    expect(day0.map((step) => step.kind)).toContain('power_outage');
    expect(day2.map((step) => step.kind)).toContain('price_spike');
    expect(() => compoundDisasterSchedule('missing-campaign', 150)).toThrow();
  });

  test('hail swaths hit some fields and spare others', () => {
    const hits = Array.from({ length: 60 }, (_, index) =>
      hailSwathIntensity({
        seed: 'hail-swath',
        day: 200,
        fieldId: `F-${index}`,
        windDirectionDeg: 90,
      }),
    );
    expect(hits.some((value) => value > 0.1)).toBe(true);
    expect(hits.some((value) => value === 0)).toBe(true);
    expect(hailDamageFactor({ intensity: 1, stage: 'emergence' })).toBeLessThan(
      hailDamageFactor({ intensity: 0.2, stage: 'mature' }),
    );
  });

  test('drift geometry follows wind, distance and buffer', () => {
    const sourceM = { xM: 0, yM: 0 };
    const downwind = { xM: 120, yM: 0 };
    const upwind = { xM: -120, yM: 0 };
    const nearBuffer = { xM: 10, yM: 0 };
    const far = { xM: 800, yM: 0 };
    const base = {
      windMs: 8,
      windDirectionDeg: 90,
      sourceM,
      bufferM: 20,
    };
    const near = driftDepositionFactor({ ...base, targetM: downwind });
    const distant = driftDepositionFactor({ ...base, targetM: far });
    expect(near).toBeGreaterThan(distant);
    expect(distant).toBeGreaterThan(0);
    expect(driftDepositionFactor({ ...base, targetM: upwind })).toBe(0);
    expect(driftDepositionFactor({ ...base, targetM: nearBuffer })).toBe(0);
    expect(
      driftSetbackDistanceM({ baseBufferM: 20, windMs: 15 }),
    ).toBeGreaterThan(20);
  });
});

// @lat: [[unit-engine#Engine unit tests#pest and disease epidemiology]]
describe('pest and disease epidemiology', () => {
  test('degree days cap at the upper temperature and wetness follows rain', () => {
    const hot = pestDegreeDaysForDay(10, 30, 25, 40);
    const capped = pestDegreeDaysForDay(10, 30, 25, 30);
    expect(hot).toBeCloseTo(capped);
    expect(
      leafWetnessHours({ precipMm: 12, tMinC: 8, tMaxC: 20 }),
    ).toBeGreaterThan(leafWetnessHours({ precipMm: 0, tMinC: 18, tMaxC: 28 }));
  });

  test('disease pressure climbs with degree days, wetness and inoculum', () => {
    const profile = PEST_PROFILES['potato_late_blight'];
    if (profile === undefined) throw new Error('missing blight profile');
    const dry = diseaseInfectionPressure({
      profile,
      degreeDays: 500,
      leafWetnessHours: 2,
      inoculum: 0,
    });
    const wet = diseaseInfectionPressure({
      profile,
      degreeDays: 500,
      leafWetnessHours: 16,
      inoculum: 0,
    });
    const inoculated = diseaseInfectionPressure({
      profile,
      degreeDays: 500,
      leafWetnessHours: 16,
      inoculum: 1,
    });
    expect(wet).toBeGreaterThan(dry);
    expect(inoculated).toBeGreaterThan(wet);
  });

  test('treatment economics order untreated above threshold and treat below it', () => {
    const profile = PEST_PROFILES['gray_leaf_spot'];
    if (profile === undefined) throw new Error('missing disease profile');
    const below = pestTreatmentDecision({
      profile,
      pressure: 0.02,
      cropValueCentsPerAcre: 100_000,
    });
    const above = pestTreatmentDecision({
      profile,
      pressure: 0.9,
      cropValueCentsPerAcre: 100_000,
    });
    expect(below.treat).toBe(false);
    expect(above.treat).toBe(true);
    expect(above.netBenefitCentsPerAcre).toBeGreaterThan(
      below.netBenefitCentsPerAcre,
    );
    expect(above.netBenefitCentsPerAcre).toBeGreaterThan(0);
    expect(
      economicThresholdPressure({
        cropValueCentsPerAcre: 100_000,
        maxYieldLossPct: 0.2,
        treatmentCostCentsPerAcre: 3_000,
        treatmentEfficacy: 0.6,
      }),
    ).toBeLessThan(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#planter depth, population and replant economics]]
describe('planter depth, population and replant economics', () => {
  test('planter depth and population respond around their optima', () => {
    expect(planterDepthFactor('corn', 2)).toBeGreaterThan(
      planterDepthFactor('corn', 4),
    );
    expect(
      populationYieldFactor({
        populationPerAcre: 33_000,
        optimalPopulationPerAcre: 33_000,
      }),
    ).toBe(1);
    expect(
      populationYieldFactor({
        populationPerAcre: 12_000,
        optimalPopulationPerAcre: 33_000,
      }),
    ).toBeLessThan(1);
  });

  test('replanting needs enough season and must beat its cost', () => {
    expect(
      replantFeasible({ remainingSeasonGdd: 300, cropGddToMaturity: 1_400 }),
    ).toBe(false);
    const replant = replantEconomics({
      remainingSeasonGdd: 1_600,
      cropGddToMaturity: 1_400,
      expectedYieldPerAcre: 200,
      survivingStandFraction: 0.2,
      replantYieldFraction: 0.75,
      priceCentsPerUnit: 500,
      replantCostCentsPerAcre: 8_000,
    });
    const hold = replantEconomics({
      remainingSeasonGdd: 300,
      cropGddToMaturity: 1_400,
      expectedYieldPerAcre: 200,
      survivingStandFraction: 0.6,
      replantYieldFraction: 0.75,
      priceCentsPerUnit: 500,
      replantCostCentsPerAcre: 8_000,
    });
    expect(replant.recommendation).toBe('replant');
    expect(replant.netBenefitCentsPerAcre).toBeGreaterThan(0);
    expect(hold.feasible).toBe(false);
    expect(hold.recommendation).not.toBe('replant');
  });

  test('yield bands and hail damage stay ordered', () => {
    const band = centralBand(100, 0.2);
    expect(band.p10).toBeLessThan(band.p50);
    expect(band.p90).toBeGreaterThan(band.p50);
    expect(
      hailDamageFactor({ intensity: 1, stage: 'grain_fill' }),
    ).toBeLessThan(hailDamageFactor({ intensity: 0.1, stage: 'grain_fill' }));
  });
});

// @lat: [[unit-engine#Engine unit tests#tile drainage, blowouts and waterways]]
describe('tile drainage, blowouts and waterways', () => {
  test('degraded and blown tile drains less than healthy tile', () => {
    const healthy = effectiveDrainageCoefficientMmPerDay(fieldDrainage);
    const degraded = effectiveDrainageCoefficientMmPerDay({
      ...fieldDrainage,
      tileCondition: 0.5,
    });
    const blown = effectiveDrainageCoefficientMmPerDay({
      ...fieldDrainage,
      tileBlowout: true,
    });
    expect(degraded).toBeLessThan(healthy);
    expect(blown).toBeLessThan(degraded);
    expect(dailyTileDrainageMm(fieldDrainage, 100)).toBe(healthy);
    expect(
      drainedWaterloggingFactor(0.95, fieldDrainage),
    ).toBeGreaterThanOrEqual(
      drainedWaterloggingFactor(0.95, {
        ...fieldDrainage,
        tileInstalled: false,
      }),
    );
  });

  test('blowout probability and repair flows are ordered', () => {
    const good = tileBlowoutProbability({
      rainMm: 40,
      slopePct: 2,
      tileCondition: 0.95,
    });
    const poor = tileBlowoutProbability({
      rainMm: 40,
      slopePct: 2,
      tileCondition: 0.2,
      outletBlocked: true,
    });
    expect(poor).toBeGreaterThan(good);
    const blown = applyTileBlowout(fieldDrainage);
    expect(blown.repairCostCents).toBeGreaterThan(0);
    expect(blown.field.tileBlowout).toBe(true);
    expect(repairTileBlowout(blown.field).tileBlowout).toBe(false);
  });

  test('healthy waterways convey more and lose less sediment', () => {
    const healthy = { ...fieldDrainage, waterwayCondition: 1 };
    const degraded = { ...fieldDrainage, waterwayCondition: 0.2 };
    expect(waterwayConveyanceShare(healthy)).toBeGreaterThan(
      waterwayConveyanceShare(degraded),
    );
    expect(
      waterwaySedimentLossKgHa({
        rainMm: 60,
        slopePct: 6,
        waterwayFraction: 0.1,
        waterwayCondition: 1,
      }),
    ).toBeLessThan(
      waterwaySedimentLossKgHa({
        rainMm: 60,
        slopePct: 6,
        waterwayFraction: 0.1,
        waterwayCondition: 0.2,
      }),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#rotation, field history and specialty quality]]
describe('rotation, field history and specialty quality', () => {
  const history = [
    { cropId: 'corn', yearIndex: 0 },
    { cropId: 'corn', yearIndex: 1 },
    { cropId: 'corn', yearIndex: 2 },
  ];

  test('pathogen pressure and interval inoculum rise with tight rotations', () => {
    expect(
      rotationPathogenPressure(
        [
          { cropId: 'potato', yearIndex: 1 },
          { cropId: 'potato', yearIndex: 2 },
        ],
        'potato',
      ),
    ).toBeGreaterThan(0);
    const tight = diseaseIntervalInoculum({
      history: [{ cropId: 'potato', yearIndex: 2 }],
      cropId: 'potato',
      currentYearIndex: 3,
      intervalYears: ROTATION_INTERVAL_YEARS['potato'] ?? 3,
    });
    const rotated = diseaseIntervalInoculum({
      history: [{ cropId: 'potato', yearIndex: 0 }],
      cropId: 'potato',
      currentYearIndex: 3,
      intervalYears: ROTATION_INTERVAL_YEARS['potato'] ?? 3,
    });
    expect(tight).toBeGreaterThan(rotated);
    expect(refinedRotationQualityFactor(history, 'corn')).toBeLessThan(
      refinedRotationQualityFactor(
        [{ cropId: 'soybean', yearIndex: 2 }],
        'corn',
      ),
    );
  });

  test('field history exposes sequence, diversity and acceptance reasons', () => {
    expect(cropHistorySequence(history)).toEqual(['corn', 'corn', 'corn']);
    expect(rotationDiversityIndex(history)).toBe(0);
    const acceptance = rotationAcceptance({
      history: [{ cropId: 'potato', yearIndex: 2 }],
      cropId: 'potato',
      currentYearIndex: 3,
    });
    expect(acceptance.accepted).toBe(true);
    expect(acceptance.reasons.length).toBeGreaterThan(0);
    expect(acceptance.penaltyFactor).toBeLessThan(1);
    const extended = withFieldHistory(
      { fieldHistory: history },
      'soybean',
      3,
      60,
    );
    expect(extended.fieldHistory.at(-1)?.cropId).toBe('soybean');
  });

  test('specialty yield/cost bands and malting rules stay ordered', () => {
    const band = specialtyCropEconomicsBand({
      cropId: 'potato',
      centralYieldPerAcre: 500,
      priceCentsPerUnit: 1_200,
      costCentsPerAcre: 250_000,
    });
    expect(band.yieldPerAcre.p10).toBeLessThan(band.yieldPerAcre.p90);
    expect(band.marginCentsPerAcre.p90).toBeGreaterThan(
      band.marginCentsPerAcre.p10,
    );
    expect(
      maltingBarleyQuality({
        proteinPct: 11,
        moisturePct: 12,
        germinationPct: 98,
      }).accepted,
    ).toBe(true);
    expect(
      maltingBarleyQuality({
        proteinPct: 14,
        moisturePct: 16,
        germinationPct: 80,
      }).accepted,
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#management zones and variable-rate prescriptions]]
describe('management zones and variable-rate prescriptions', () => {
  const samples = [
    { id: 'S1', phosphorusKgHa: 8, potassiumKgHa: 80, ph: 6.1 },
    { id: 'S2', phosphorusKgHa: 14, potassiumKgHa: 110, ph: 6.3 },
    { id: 'S3', phosphorusKgHa: 20, potassiumKgHa: 140, ph: 6.5 },
    { id: 'S4', phosphorusKgHa: 40, potassiumKgHa: 210, ph: 6.8 },
  ];

  test('zones split by soil test and prescriptions aggregate by acres', () => {
    const zones = buildManagementZones({ acres: 160, samples, maxZones: 3 });
    expect(zones.length).toBe(3);
    expect(zones[0]?.phosphorusKgHa).toBeLessThan(
      zones.at(-1)?.phosphorusKgHa ?? 0,
    );
    expect(phosphorusRecommendationKgHa(8)).toBeGreaterThan(
      phosphorusRecommendationKgHa(50),
    );
    expect(potassiumRecommendationKgHa(80)).toBeGreaterThan(
      potassiumRecommendationKgHa(250),
    );
    const prescription = variableRatePrescription({
      zones,
      nutrient: 'phosphorus',
    });
    expect(prescription.totalKg).toBeGreaterThan(0);
    expect(prescription.zones.length).toBe(3);
    const applied = applyVariableRatePrescription({ prescription });
    expect(applied.errorPct).toBeCloseTo(0, 6);
    const clogged = applyVariableRatePrescription({
      prescription,
      controller: { cloggedZoneId: zones[0]?.id ?? '' },
    });
    expect(clogged.errorPct).toBeLessThan(0);
    expect(clogged.faults).toContain('clogged_zone');
  });

  test('zone yield potential weights by acres', () => {
    expect(
      managementZoneYieldFactor([
        { acres: 80, yieldPotentialPct: 80 },
        { acres: 80, yieldPotentialPct: 120 },
      ]),
    ).toBeCloseTo(1);
    expect(
      managementZoneYieldFactor([{ acres: 160, yieldPotentialPct: 80 }]),
    ).toBeCloseTo(0.8);
  });
});

// @lat: [[unit-engine#Engine unit tests#crop, variety and water catalogs]]
describe('crop, variety and water catalogs', () => {
  test('catalog crops expose windows, specialty flags and yield bands', async () => {
    const crops = await loadCropCatalog();
    const corn = crops.crops.find((crop) => crop.id === 'corn');
    if (corn === undefined) throw new Error('missing corn');
    expect(isSpecialtyCrop('potato')).toBe(true);
    expect(isSpecialtyCrop('corn')).toBe(false);
    expect(cropYieldBand(corn)?.p10).toBeLessThan(
      cropYieldBand(corn)?.p90 ?? 0,
    );
    expect(withinPlantingWindow(corn, 60)).toBe(true);
    expect(withinPlantingWindow(corn, 30)).toBe(false);
  });

  test('variety ordering and maturity tradeoffs are priced', async () => {
    const catalog = await loadVarietyCatalog();
    const long = rankCatalogVarieties({
      catalog,
      cropId: 'corn',
      remainingGdd: 1_600,
      frostRisk: 0.05,
    });
    const late = rankCatalogVarieties({
      catalog,
      cropId: 'corn',
      remainingGdd: 1_000,
      frostRisk: 0.6,
      latePlantingDays: 20,
    });
    expect(long[0]?.variety.id).toBe('corn_full_110rm');
    expect(late[0]?.variety.id).toBe('corn_early_95rm');
    const full = catalog.varieties.find(
      (variety) => variety.id === 'corn_full_110rm',
    );
    const early = catalog.varieties.find(
      (variety) => variety.id === 'corn_early_95rm',
    );
    if (full === undefined || early === undefined)
      throw new Error('missing corn varieties');
    expect(
      varietySeedCostCentsPerAcre({
        variety: full,
        baseSeedCostCentsPerAcre: 10_000,
      }),
    ).toBeGreaterThan(
      varietySeedCostCentsPerAcre({
        variety: early,
        baseSeedCostCentsPerAcre: 10_000,
      }),
    );
    expect(
      varietyOrderAvailability({ varietyId: full.id, orderDay: 30 })
        .discountPct,
    ).toBeGreaterThan(0);
    const pair = stripTrialVarietyPair(catalog, 'corn');
    expect(pair.treatment?.id).not.toBe(pair.control?.id);
  });

  test('water sources pay for energy and shut off in drought', async () => {
    const catalog = await loadWaterCatalog();
    const surface = catalog.sources.find(
      (source) => source.source_type === 'surface',
    );
    const well = catalog.sources.find(
      (source) => source.source_type === 'well',
    );
    if (surface === undefined || well === undefined)
      throw new Error('missing water sources');
    expect(waterSourceDroughtAvailability(well, 0.9)).toBeGreaterThan(0);
    expect(waterSourceDroughtAvailability(surface, 0.9)).toBe(0);
    expect(
      selectWaterSource({ catalog, requiredMl: 10, droughtSeverity: 0.5 })?.id,
    ).toBe(well.id);
  });
});

describe('crop-specific flowering heat thresholds', () => {
  const seed = 'e19-cool-0';
  const day = 174;
  const state = buildStartingState(catalogBundle);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const local = weatherForField({
    seed,
    yearIndex: state.clock.yearIndex,
    day,
    fieldId: field.id,
    profile: fieldWeatherProfileForField(field),
  });
  const floweringStand = (cropId: string) => ({
    ...createCropStand({
      cropId,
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
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    gddAccrued: 600,
    stage: 'flowering' as const,
  });

  test('the seeded flowering day sits inside the crop-specific band', () => {
    expect(local.tMaxC).toBeGreaterThan(FLOWERING_HEAT_RULES.canola.thresholdC);
    expect(local.tMaxC).toBeLessThan(HEAT_DOME_TRIGGER_TEMP_C);
    expect(local.tMaxC).toBeLessThan(FLOWERING_HEAT_RULES.corn.thresholdC);
    expect(local.tMaxC).toBeLessThan(FLOWERING_HEAT_RULES.sorghum.thresholdC);
  });

  test('the hot flowering day kills canola but spares corn', () => {
    const settle = (cropId: string) => {
      const fields = state.fields.map((candidate, index) =>
        index === 0
          ? { ...candidate, cropStand: floweringStand(cropId) }
          : candidate,
      );
      return runTick(
        { ...state, clock: clockAtTick((day - 1) * 4 + 3), fields },
        [createAgronomySystem(10)],
        { seed },
      undefined, { allowPartialSystems: true }).fields[0]?.cropStand;
    };
    const canola = settle('canola');
    const corn = settle('corn');
    expect(canola?.deathCause).toBe('heat');
    expect(corn?.deathCause).toBeUndefined();
    expect(corn?.stage).toBe('flowering');
  });
});

// @lat: [[crops#Crop development]]
describe('solar-paced live crop development', () => {
  const standFor = (
    cropId: string,
    baseTempC: number,
    upperTempC: number,
    gddTarget: number,
    vernalizationHours?: number,
  ) =>
    createCropStand({
      cropId,
      baseTempC,
      upperTempC,
      gddTarget,
      plantingDay: 120,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 100,
      yieldUnit: 'bu/ac',
      ...(vernalizationHours === undefined
        ? {}
        : { vernalizationIncluded: true, vernalizationHours }),
    });

  test('identical solar inputs replay identically and sunny days outpace cloudy days', () => {
    const corn = standFor('corn', 10, 30, 100);
    const solar = { seed: 'solar-seed', solarMj: 20, baselineSolarMj: 15.3 };
    const first = quarterlyCropGdd(corn, 15, 25, 150, 20, 0, solar);
    expect(first).toBe(quarterlyCropGdd(corn, 15, 25, 150, 20, 0, solar));
    expect(first).toBeGreaterThan(
      quarterlyCropGdd(corn, 15, 25, 150, 20, 0, {
        ...solar,
        solarMj: 8,
      }),
    );
  });

  test('solar-only difference moves the flowering day while temperature still governs GDD', () => {
    const firstFlowerDay = (solarMj: number) => {
      const stand = standFor('corn', 10, 30, 100);
      let accrued = 0;
      for (let day = 121; day <= 200; day += 1) {
        for (let tick = 0; tick < 4; tick += 1) {
          accrued += quarterlyCropGdd(stand, 15, 25, day, 20, 0, {
            seed: 'solar-seed',
            solarMj,
          });
        }
        if (accrued >= 60) return day;
      }
      return Number.POSITIVE_INFINITY;
    };
    expect(firstFlowerDay(20)).not.toBe(firstFlowerDay(8));

    const corn = standFor('corn', 10, 30, 100);
    const solar = { seed: 'solar-seed', solarMj: 20 };
    expect(quarterlyCropGdd(corn, 18, 28, 150, 20, 0, solar)).toBeGreaterThan(
      quarterlyCropGdd(corn, 12, 22, 150, 20, 0, solar),
    );
  });

  test('catalog response class gates allowCeiling without muting day-neutral solar', () => {
    const corn = standFor('corn', 10, 30, 100);
    const wheat = standFor('winter_wheat', 0, 25, 1650, 1000);
    expect(photoperiodResponseClassForStand(corn)).toBe('day_neutral');
    expect(photoperiodResponseClassForStand(wheat)).toBe('long_day');

    expect(quarterlyCropGdd(corn, 15, 25, 150, 20)).toBe(
      quarterlyCropGdd(corn, 15, 25, 20, 20),
    );
    expect(
      quarterlyCropGdd(wheat, 15, 25, 150, 20, 0, {
        seed: 'solar-seed',
        solarMj: 20,
      }),
    ).toBeGreaterThan(quarterlyCropGdd(wheat, 15, 25, 150, 20));
  });

  test('isolated weather stream derives a seeded solar value', () => {
    const sunny = cropSolarForDay('seed-a', 150, 'day_neutral');
    expect(sunny).toEqual(cropSolarForDay('seed-a', 150, 'day_neutral'));
    expect(sunny.solarMj).not.toBe(
      cropSolarForDay('seed-b', 150, 'day_neutral').solarMj,
    );
    expect(dailyWeather('seed-a', 150).solarMj).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PEST_PROFILES).not.toBeAny();
expectTypeOf(cropSolarForDay).not.toBeAny();
expectTypeOf(photoperiodResponseClassForStand).not.toBeAny();
expectTypeOf(quarterlyCropGdd).not.toBeAny();
expectTypeOf(ROTATION_INTERVAL_YEARS).not.toBeAny();
expectTypeOf(activeCompoundDisasters).not.toBeAny();
expectTypeOf(applyClimateRegime).not.toBeAny();
expectTypeOf(applyClimateRegimeState).not.toBeAny();
expectTypeOf(applyTileBlowout).not.toBeAny();
expectTypeOf(applyVariableRatePrescription).not.toBeAny();
expectTypeOf(buildManagementZones).not.toBeAny();
expectTypeOf(centralBand).not.toBeAny();
expectTypeOf(climateRegimeForYear).not.toBeAny();
expectTypeOf(climateRegimeSequence).not.toBeAny();
expectTypeOf(compoundDisasterSchedule).not.toBeAny();
expectTypeOf(cropHistorySequence).not.toBeAny();
expectTypeOf(cropYieldBand).not.toBeAny();
expectTypeOf(dailyTileDrainageMm).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(diseaseInfectionPressure).not.toBeAny();
expectTypeOf(diseaseIntervalInoculum).not.toBeAny();
expectTypeOf(drainedWaterloggingFactor).not.toBeAny();
expectTypeOf(driftDepositionFactor).not.toBeAny();
expectTypeOf(driftSetbackDistanceM).not.toBeAny();
expectTypeOf(economicThresholdPressure).not.toBeAny();
expectTypeOf(effectiveDrainageCoefficientMmPerDay).not.toBeAny();
expectTypeOf(fieldWeather).not.toBeAny();
expectTypeOf(hailDamageFactor).not.toBeAny();
expectTypeOf(hailSwathIntensity).not.toBeAny();
expectTypeOf(isSpecialtyCrop).not.toBeAny();
expectTypeOf(leafWetnessHours).not.toBeAny();
expectTypeOf(loadCropCatalog).not.toBeAny();
expectTypeOf(loadVarietyCatalog).not.toBeAny();
expectTypeOf(loadWaterCatalog).not.toBeAny();
expectTypeOf(maltingBarleyQuality).not.toBeAny();
expectTypeOf(managementZoneYieldFactor).not.toBeAny();
expectTypeOf(pestDegreeDaysForDay).not.toBeAny();
expectTypeOf(pestTreatmentDecision).not.toBeAny();
expectTypeOf(phosphorusRecommendationKgHa).not.toBeAny();
expectTypeOf(planterDepthFactor).not.toBeAny();
expectTypeOf(populationYieldFactor).not.toBeAny();
expectTypeOf(potassiumRecommendationKgHa).not.toBeAny();
expectTypeOf(rankCatalogVarieties).not.toBeAny();
expectTypeOf(refinedRotationQualityFactor).not.toBeAny();
expectTypeOf(repairTileBlowout).not.toBeAny();
expectTypeOf(replantEconomics).not.toBeAny();
expectTypeOf(replantFeasible).not.toBeAny();
expectTypeOf(rotationAcceptance).not.toBeAny();
expectTypeOf(rotationDiversityIndex).not.toBeAny();
expectTypeOf(rotationPathogenPressure).not.toBeAny();
expectTypeOf(selectWaterSource).not.toBeAny();
expectTypeOf(specialtyCropEconomicsBand).not.toBeAny();
expectTypeOf(stripTrialVarietyPair).not.toBeAny();
expectTypeOf(tileBlowoutProbability).not.toBeAny();
expectTypeOf(variableRatePrescription).not.toBeAny();
expectTypeOf(varietyOrderAvailability).not.toBeAny();
expectTypeOf(varietySeedCostCentsPerAcre).not.toBeAny();
expectTypeOf(waterSourceDroughtAvailability).not.toBeAny();
expectTypeOf(waterwayConveyanceShare).not.toBeAny();
expectTypeOf(waterwaySedimentLossKgHa).not.toBeAny();
expectTypeOf(withFieldHistory).not.toBeAny();
expectTypeOf(withinPlantingWindow).not.toBeAny();
