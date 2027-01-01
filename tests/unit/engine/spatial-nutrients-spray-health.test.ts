/**
 * Agent E fixtures: half-field truth for nutrients, spray and health.
 *
 * Proves the legacy whole-field mean bug is gone: a burnt/sprayed half
 * degrades while the clean half stays within legacy tolerance, and 1-zone
 * uniform input reproduces the legacy scalar.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { applyCropNutrientUptake } from '../../../src/farmbench/engine/crop-nutrients.ts';
import { fertilizerNutrientApplication } from '../../../src/farmbench/engine/fertilizer.ts';
import { cropPotentialNutrientUptakeKgHa } from '../../../src/farmbench/engine/nutrient-demand.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  createSoil,
  updateSoil,
  waterStress,
} from '../../../src/farmbench/engine/soil.ts';
import { sprayDepositCell } from '../../../src/farmbench/engine/spatial/kernels.ts';
import {
  applyCropNutrientUptakeToCell,
  applyFertilizerToZones,
  applyLimeToZones,
  applyManureToZones,
  applySprayToZones,
  bufferMaskBlocked,
  burnFactorsForSoil,
  cellSoilAfterWeather,
  coverageCappedRate,
  moaForProduct,
  N_BURN_FLOOR,
  N_BURN_RATIO_TRIGGER,
  PK_BURN_FLOOR,
  PK_BURN_MIN_SOIL_KGHA,
  PK_BURN_RATIO_TRIGGER,
  qDayForCell,
  qDayRollup,
  SPRAY_DAMAGE_CAP,
  SPRAY_OVER_RATE_TRIGGER,
  spatialNutrientSprayThresholdTable,
  sprayDamageForDeposit,
  sprayDepositLPerAcre,
  sprayOutcomeForCell,
  spreadPestZoneToZone,
  waterloggingFactorForCell,
  waterStressForCell,
  type ZonePlot,
  zoneLabelCheck,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { waterloggingStressFactor } from '../../../src/farmbench/engine/yield.ts';

/** Corn stand. */
function cornStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1425,
    plantingDay: 100,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
  });
}

/** Zone. */
function zone(
  id: string,
  acres: number,
  overrides?: Partial<ZonePlot>,
): ZonePlot {
  return {
    id,
    acres,
    soil: createSoil('silt_loam'),
    weedSeedbank: 0.15,
    sprayDamage: 0,
    ...overrides,
  };
}

// @lat: [[unit-engine#Engine unit tests#threshold table (V1 locked, identical to legacy)]]
describe('threshold table (V1 locked, identical to legacy)', () => {
  test('publishes every scoped threshold with legacy provenance', () => {
    const table = spatialNutrientSprayThresholdTable();
    const byName = new Map(table.map((row) => [row.name, row]));
    expect(byName.get('N burn trigger')?.value).toContain(
      String(N_BURN_RATIO_TRIGGER),
    );
    expect(byName.get('P/K burn trigger')?.value).toContain(
      String(PK_BURN_RATIO_TRIGGER),
    );
    expect(byName.get('Spray damage trigger')?.value).toContain(
      String(SPRAY_OVER_RATE_TRIGGER),
    );
    expect(N_BURN_RATIO_TRIGGER).toBe(1.4);
    expect(N_BURN_FLOOR).toBe(0.3);
    expect(PK_BURN_RATIO_TRIGGER).toBe(25);
    expect(PK_BURN_MIN_SOIL_KGHA).toBe(1_500);
    expect(PK_BURN_FLOOR).toBe(0.7);
    expect(SPRAY_OVER_RATE_TRIGGER).toBe(1.5);
    expect(SPRAY_DAMAGE_CAP).toBe(0.7);
  });
});

describe('P/K burn band is reachable and leaves normal soil alone', () => {
  const cornTotals = {
    totalNitrogen: cropPotentialNutrientUptakeKgHa('corn', 'nitrogen', 1) ?? 0,
    totalPhosphorus:
      cropPotentialNutrientUptakeKgHa('corn', 'phosphorus', 1) ?? 0,
    totalPotassium:
      cropPotentialNutrientUptakeKgHa('corn', 'potassium', 1) ?? 0,
  };

  test('over-applied P/K pools burn while nitrogen stays clean', () => {
    const burns = burnFactorsForSoil({
      soilNitrogenKgHa: 0,
      soilPhosphorusKgHa: 2_000,
      soilPotassiumKgHa: 6_000,
      ...cornTotals,
    });
    expect(burns.phosphorusBurn).toBe(PK_BURN_FLOOR);
    expect(burns.potassiumBurn).toBe(PK_BURN_FLOOR);
    expect(burns.burnFactor).toBe(1);
  });

  test('normal calibrated soil is not penalised by the new band', () => {
    const burns = burnFactorsForSoil({
      soilNitrogenKgHa: 0,
      soilPhosphorusKgHa: 1_000,
      soilPotassiumKgHa: 1_000,
      ...cornTotals,
    });
    expect(burns.phosphorusBurn).toBe(1);
    expect(burns.potassiumBurn).toBe(1);
    expect(burns.burnFactor).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#half-burn fixture: 3xN half / 1x half]]
describe('half-burn fixture: 3xN half / 1x half', () => {
  test('burnt half degrades, clean half matches legacy scalar', () => {
    const stand = cornStand();
    const totalN = cropPotentialNutrientUptakeKgHa('corn', 'nitrogen', 1) ?? 0;
    expect(totalN).toBeGreaterThan(0);
    const base = createSoil('silt_loam');
    // Scale the N pools proportionally so the nitrate+ammonium invariant holds.
    const burnFactorN = (totalN * 3) / base.nitrogenKgHa;
    const burntSoil = {
      ...base,
      nitrogenKgHa: totalN * 3,
      nitrateNitrogenKgHa: base.nitrateNitrogenKgHa * burnFactorN,
      ammoniumNitrogenKgHa: base.ammoniumNitrogenKgHa * burnFactorN,
    };
    const burnt = applyCropNutrientUptakeToCell(burntSoil, stand, 10);
    const clean = applyCropNutrientUptakeToCell(base, stand, 10);
    const legacyClean = applyCropNutrientUptake(base, stand, 10);
    // Burnt half degrades via the reachable 1.4x trigger: 1-(3-1.4)*0.25 = 0.6.
    expect(burnt.nutrientQuality).toBeLessThan(clean.nutrientQuality - 0.05);
    expect(burnt.nutrientQuality).toBeCloseTo(clean.nutrientQuality * 0.6, 6);
    // Clean half is within legacy tolerance (identical math, same input).
    expect(clean.nutrientQuality).toBeCloseTo(legacyClean.nutrientQuality, 9);
    expect(clean.soil.nitrogenKgHa).toBeCloseTo(
      legacyClean.soil.nitrogenKgHa,
      9,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#partial fertilize no longer dilutes the clean half]]
describe('partial fertilize no longer dilutes the clean half', () => {
  test('full rate lands on covered zones only', () => {
    const zones = [zone('Z-01', 20), zone('Z-02', 20)];
    const beforeB = zones[1]?.soil.nitrogenKgHa ?? NaN;
    const { zones: next } = applyFertilizerToZones(zones, {
      fieldId: 'F-001',
      workOrderId: 'WO-001',
      productId: 'fertilizer-n',
      rateLbPerAcre: 150,
      targetZoneIds: ['Z-01'],
      yearIndex: 0,
      day: 100,
    });
    const fullRate = fertilizerNutrientApplication('fertilizer-n', 150, 1);
    const diluted = fertilizerNutrientApplication('fertilizer-n', 150, 0.5);
    const gainA =
      (next[0]?.soil.nitrogenKgHa ?? 0) - (zones[0]?.soil.nitrogenKgHa ?? 0);
    expect(gainA).toBeCloseTo(fullRate.nitrogenKgHa ?? 0, 9);
    expect(gainA).not.toBeCloseTo(diluted.nitrogenKgHa ?? -1, 6);
    // Clean half untouched — the old mean-dilution bug would have moved it.
    expect(next[1]?.soil.nitrogenKgHa).toBeCloseTo(beforeB, 12);
  });

  test('application log records product, rate and date per zone', () => {
    const { log } = applyFertilizerToZones([zone('Z-01', 20)], {
      fieldId: 'F-001',
      workOrderId: 'WO-002',
      productId: 'fertilizer-n',
      rateLbPerAcre: 150,
      targetZoneIds: ['Z-01'],
      yearIndex: 0,
      day: 100,
    });
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      zoneId: 'Z-01',
      productId: 'fertilizer-n',
      ratePerAcre: 150,
      rateUnit: 'lb/ac',
      day: 100,
    });
  });

  test('workedFraction caps direct callers; a completed zone applies full rate', () => {
    // Direct engine caller: 2x over half coverage deposits the full-rate equivalent.
    expect(coverageCappedRate(2, 0.5)).toBe(1);
    expect(coverageCappedRate(2, 1)).toBe(2);
    expect(coverageCappedRate(2)).toBe(2);
    // Live zone commits fire from `newlyCompletedZones` at zoneProgress >= 100
    // (locked in work-orders-zones tests), so the committed fraction is 1 and
    // the zone receives the caller's full rate.
    const zones = [zone('Z-01', 20), zone('Z-02', 20)];
    const { log } = applyFertilizerToZones(zones, {
      fieldId: 'F-001',
      workOrderId: 'WO-003',
      productId: 'fertilizer-n',
      rateLbPerAcre: 150,
      targetZoneIds: ['Z-01'],
      workedFraction: 1,
      yearIndex: 0,
      day: 100,
    });
    expect(log[0]?.ratePerAcre).toBe(150);
    expect(log[0]?.workedFraction).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#half-spray fixture: 2x label on one half]]
describe('half-spray fixture: 2x label on one half', () => {
  test('damage isolates to the sprayed half', () => {
    const zones = [zone('Z-01', 20), zone('Z-02', 20)];
    const { zones: next, log } = applySprayToZones(zones, {
      fieldId: 'F-001',
      workOrderId: 'WO-010',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 5.0,
      targetZoneIds: ['Z-01'],
      yearIndex: 0,
      day: 120,
      scouted: true,
    });
    // 5.0/2.5 = 2.0x label → (2.0-1.5)*0.4 = 0.2 damage on Z-01 only.
    expect(next[0]?.sprayDamage).toBeCloseTo(0.2, 6);
    expect(next[1]?.sprayDamage).toBe(0);
    expect(next[1]?.weedSeedbank).toBe(zones[1]?.weedSeedbank);
    expect(log[0]).toMatchObject({
      zoneId: 'Z-01',
      productId: 'herbicide-broadleaf',
      rateUnit: 'L/ac',
      moa: moaForProduct('herbicide-broadleaf'),
    });
    expect(log[0]?.phiUntilDay).toBe(120 + 30);
    expect(log[0]?.reiUntilTick).toBeDefined();
  });

  test('the annual rate counter resets when its stamped year differs', () => {
    const stamped = (yearIndex: number) => [
      {
        ...zone('Z-01', 20),
        sprayRateByProduct: { 'herbicide-broadleaf': 4 },
        sprayRateYearIndex: yearIndex,
      },
    ];
    const input = {
      fieldId: 'F-001',
      workOrderId: 'WO-011',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2.5,
      targetZoneIds: ['Z-01'],
      yearIndex: 2,
      day: 120,
      scouted: true,
    };
    // Same year: the prior 4 L/ac accumulates.
    const sameYear = applySprayToZones(stamped(2), input);
    expect(sameYear.zones[0]?.sprayRateByProduct?.['herbicide-broadleaf']).toBe(
      6.5,
    );
    // Prior year: the ceiling resets, so only this pass is counted.
    const priorYear = applySprayToZones(stamped(1), input);
    expect(
      priorYear.zones[0]?.sprayRateByProduct?.['herbicide-broadleaf'],
    ).toBe(2.5);
    expect(priorYear.zones[0]?.sprayRateYearIndex).toBe(2);
  });

  test('deposit = rate x calib x drift at nominal equals the rate', () => {
    expect(sprayDepositLPerAcre({ rateLPerAcre: 2.0 })).toBeCloseTo(2.0, 12);
    expect(
      sprayDepositLPerAcre({
        rateLPerAcre: 2.0,
        calibrationErrorPct: 0.1,
        setupFactor: 0.9,
        driftLossFactor: 0.2,
      }),
    ).toBeCloseTo(2.0 * 1.1 * 0.9 * 0.8, 12);
  });

  test('per-cell damage matches the legacy trigger and curve', () => {
    expect(
      sprayDamageForDeposit({
        depositLPerAcre: 2.5,
        labelMaxRateLPerAcre: 2.5,
      }),
    ).toBe(0);
    expect(
      sprayDamageForDeposit({
        depositLPerAcre: 5.0,
        labelMaxRateLPerAcre: 2.5,
      }),
    ).toBeCloseTo(0.2, 12);
  });

  test('per-cell kernel and zone helper agree on the spray damage cap', () => {
    for (const rateVsLabel of [1, 2, 2.5, 3, 5]) {
      expect(
        sprayDepositCell({
          rateVsLabel,
          nozzleCoverage: 1,
          driftRetention: 1,
        }).damage,
      ).toBeCloseTo(
        sprayDamageForDeposit({
          depositLPerAcre: rateVsLabel,
          labelMaxRateLPerAcre: 1,
        }),
        12,
      );
    }
    expect(
      sprayDepositCell({
        rateVsLabel: 3,
        nozzleCoverage: 1,
        driftRetention: 1,
      }).damage,
    ).toBeCloseTo(0.6, 12);
    expect(
      sprayDepositCell({
        rateVsLabel: 10,
        nozzleCoverage: 1,
        driftRetention: 1,
      }).damage,
    ).toBe(SPRAY_DAMAGE_CAP);
  });
});

// @lat: [[unit-engine#Engine unit tests#missed-window half: weed-stage efficacy per cell]]
describe('missed-window half: weed-stage efficacy per cell', () => {
  test('small weeds suit steel, large weeds force herbicide', () => {
    const small = sprayOutcomeForCell({
      rateLPerAcre: 0,
      productId: 'herbicide-broadleaf',
      seedbank: 0.1,
      cropId: 'corn',
      tool: 'weeder',
    });
    expect(small.weedStage).toBe('small');
    const missed = sprayOutcomeForCell({
      rateLPerAcre: 2.5,
      productId: 'herbicide-broadleaf',
      seedbank: 0.8,
      cropId: 'corn',
      tool: 'weeder',
    });
    expect(missed.weedStage).toBe('large');
    // Steel over large weeds is off-label: efficacy collapses vs herbicide.
    const rescued = sprayOutcomeForCell({
      rateLPerAcre: 2.5,
      productId: 'herbicide-broadleaf',
      seedbank: 0.8,
      cropId: 'corn',
      tool: 'herbicide',
    });
    expect(missed.efficacyFactor).toBeLessThan(rescued.efficacyFactor);
    expect(missed.efficacyFactor).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#REI/PHI/buffers/MOA per zone]]
describe('REI/PHI/buffers/MOA per zone', () => {
  test('annual-rate ceiling binds the sprayed zone only', () => {
    // herbicide-broadleaf annual max 5.0 L/ac; Z-01 already at 5.0.
    const refused = zoneLabelCheck({
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1.0,
      zoneAnnualAppliedLPerAcre: 5.0,
      windMph: 3,
      hoursSinceRain: 24,
      temperatureF: 70,
      day: 130,
      plantBackElapsedDays: 30,
    });
    expect(refused.allowed).toBe(false);
    expect(refused.reason).toBe('ANNUAL_RATE');
    const clean = zoneLabelCheck({
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1.0,
      zoneAnnualAppliedLPerAcre: 0,
      windMph: 3,
      hoursSinceRain: 24,
      temperatureF: 70,
      day: 130,
      plantBackElapsedDays: 30,
    });
    expect(clean.allowed).toBe(true);
  });

  test('buffer masks block only the riparian zone', () => {
    expect(bufferMaskBlocked(10, 15)).toBe(true);
    expect(bufferMaskBlocked(30, 15)).toBe(false);
    expect(bufferMaskBlocked(undefined, 15)).toBe(false);
  });

  test('resistance tracks per zone x MOA', () => {
    const { zones: next } = applySprayToZones(
      [zone('Z-01', 20), zone('Z-02', 20)],
      {
        fieldId: 'F-001',
        workOrderId: 'WO-011',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1.0,
        targetZoneIds: ['Z-01'],
        yearIndex: 0,
        day: 121,
        scouted: true,
      },
    );
    // 1.0/2.5 = 0.4x label → under-dosed → +0.15 resistance on Z-01 only.
    expect(next[0]?.resistanceByMoa?.['herbicide']).toBeCloseTo(0.15, 9);
    expect(next[1]?.resistanceByMoa?.['herbicide'] ?? 0).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#manure/lime per zone with setbacks and winter ban]]
describe('manure/lime per zone with setbacks and winter ban', () => {
  test('manure N-P-K lands on covered zones; breach and ban cut efficacy', () => {
    const zones = [zone('Z-01', 20), zone('Z-02', 20)];
    const beforeB = zones[1]?.soil.nitrogenKgHa ?? NaN;
    const ok = applyManureToZones(zones, {
      fieldId: 'F-001',
      workOrderId: 'WO-020',
      speciesId: 'dairy_cow',
      manureKg: 5000,
      targetZoneIds: ['Z-01'],
      targetAcres: 20,
      fieldAcres: 40,
      applicationMethod: 'immediate_incorporation',
      yearIndex: 0,
      day: 100,
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    expect(ok.setbackBreach).toBe(false);
    expect(ok.winterBan).toBe(false);
    expect(ok.efficacyFactor).toBe(1);
    expect(ok.zones[0]?.soil.nitrogenKgHa).toBeGreaterThan(
      zones[0]?.soil.nitrogenKgHa ?? 0,
    );
    expect(ok.zones[1]?.soil.nitrogenKgHa).toBeCloseTo(beforeB, 12);
    // N credit flows to the covered zone: OM ticks up there only.
    expect(ok.zones[0]?.soil.organicMatterPct).toBeGreaterThan(
      zones[0]?.soil.organicMatterPct ?? 0,
    );

    const banned = applyManureToZones(zones, {
      fieldId: 'F-001',
      workOrderId: 'WO-021',
      speciesId: 'dairy_cow',
      manureKg: 5000,
      targetZoneIds: ['Z-01'],
      targetAcres: 20,
      fieldAcres: 40,
      applicationMethod: 'surface_broadcast',
      yearIndex: 0,
      day: 300,
      distanceToWaterM: 5,
      distanceToWellM: 100,
      distanceToHouseM: 200,
      hoursToIncorporation: 200,
    });
    expect(banned.setbackBreach).toBe(true);
    expect(banned.winterBan).toBe(true);
    expect(banned.efficacyFactor).toBeLessThan(1);
  });

  test('lime pH correction scopes to covered zones', () => {
    const before = createSoil('silt_loam').ph;
    const { zones: next } = applyLimeToZones(
      [zone('Z-01', 20), zone('Z-02', 20)],
      {
        fieldId: 'F-001',
        workOrderId: 'WO-022',
        tonsPerAcre: 2,
        targetZoneIds: ['Z-01'],
        incorporationPlanned: true,
        yearIndex: 0,
        day: 90,
      },
    );
    expect(next[0]?.soil.ph).toBeGreaterThan(before);
    expect(next[1]?.soil.ph).toBeCloseTo(before, 12);
  });
});

// @lat: [[unit-engine#Engine unit tests#health per cell/zone (24 Section 7)]]
describe('health per cell/zone (24 Section 7)', () => {
  test('zone q_day is the cell mean; field is zone-weighted', () => {
    const qualityForValue = (cellValue: number) =>
      qDayForCell({
        water: cellValue,
        nutrient: cellValue,
        thermal: cellValue,
        pest: cellValue,
        physical: cellValue,
        management: cellValue,
      });
    // Uniform value across six accumulators with uniform weights → q_day = value.
    expect(qualityForValue(0.5)).toBeCloseTo(0.5, 12);
    const rolled = qDayRollup({
      cellsByZone: { 'Z-01': [0.5, 0.5], 'Z-02': [1.0, 1.0] },
      zoneAcres: { 'Z-01': 20, 'Z-02': 20 },
    });
    expect(rolled.byZone['Z-01']).toBeCloseTo(0.5, 9);
    expect(rolled.byZone['Z-02']).toBeCloseTo(1.0, 9);
    expect(rolled.field).toBeCloseTo(0.75, 9);
  });

  test('inter-zone spillover is capped and seeded', () => {
    const calm = spreadPestZoneToZone({
      fromPressure: 1,
      toPressure: 0.2,
      seededDraw01: 0.99,
      windAlignment01: 1,
    });
    expect(calm - 0.2).toBeLessThanOrEqual(0.05 + 1e-9);
    const still = spreadPestZoneToZone({
      fromPressure: 0,
      toPressure: 0.2,
      seededDraw01: 0.01,
    });
    expect(still).toBeCloseTo(0.2, 12);
  });
});

// @lat: [[unit-engine#Engine unit tests#1-zone equivalence with legacy]]
describe('1-zone equivalence with legacy', () => {
  test('single uniform zone reproduces the scalar within tolerance', () => {
    const stand = cornStand();
    const soil = createSoil('silt_loam');
    const cell = applyCropNutrientUptakeToCell(soil, stand, 5);
    const scalar = applyCropNutrientUptake(soil, stand, 5);
    expect(cell.nutrientQuality).toBeCloseTo(scalar.nutrientQuality, 9);
    expect(cell.soil.nitrogenKgHa).toBeCloseTo(scalar.soil.nitrogenKgHa, 9);
  });

  test('per-cell water/leaching matches updateSoil; tile modifier scopes per cell', () => {
    const soil = createSoil('silt_loam');
    const update = { precipMm: 10, et0Mm: 2, airTempC: 15 };
    expect(cellSoilAfterWeather(soil, update).waterMm).toBeCloseTo(
      updateSoil(soil, update).waterMm,
      12,
    );
    // Undrained saturations stress; a drained cell with the same saturation
    // takes the legacy tile-relief path instead of the raw curve.
    expect(waterloggingFactorForCell(0.5)).toBe(1);
    expect(waterloggingFactorForCell(0.5)).toBe(waterloggingStressFactor(0.5));
    expect(waterStressForCell(soil)).toBeCloseTo(waterStress(soil), 12);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(N_BURN_FLOOR).not.toBeAny();
expectTypeOf(N_BURN_RATIO_TRIGGER).not.toBeAny();
expectTypeOf(PK_BURN_FLOOR).not.toBeAny();
expectTypeOf(PK_BURN_RATIO_TRIGGER).not.toBeAny();
expectTypeOf(PK_BURN_MIN_SOIL_KGHA).not.toBeAny();
expectTypeOf(SPRAY_DAMAGE_CAP).not.toBeAny();
expectTypeOf(SPRAY_OVER_RATE_TRIGGER).not.toBeAny();
expectTypeOf(applyCropNutrientUptake).not.toBeAny();
expectTypeOf(applyCropNutrientUptakeToCell).not.toBeAny();
expectTypeOf(applyFertilizerToZones).not.toBeAny();
expectTypeOf(applyLimeToZones).not.toBeAny();
expectTypeOf(applyManureToZones).not.toBeAny();
expectTypeOf(applySprayToZones).not.toBeAny();
expectTypeOf(bufferMaskBlocked).not.toBeAny();
expectTypeOf(cellSoilAfterWeather).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(cropPotentialNutrientUptakeKgHa).not.toBeAny();
expectTypeOf(fertilizerNutrientApplication).not.toBeAny();
expectTypeOf(moaForProduct).not.toBeAny();
expectTypeOf(qDayForCell).not.toBeAny();
expectTypeOf(qDayRollup).not.toBeAny();
expectTypeOf(spatialNutrientSprayThresholdTable).not.toBeAny();
expectTypeOf(sprayDamageForDeposit).not.toBeAny();
expectTypeOf(sprayDepositLPerAcre).not.toBeAny();
expectTypeOf(sprayOutcomeForCell).not.toBeAny();
expectTypeOf(spreadPestZoneToZone).not.toBeAny();
expectTypeOf(updateSoil).not.toBeAny();
expectTypeOf(waterStress).not.toBeAny();
expectTypeOf(waterStressForCell).not.toBeAny();
expectTypeOf(waterloggingFactorForCell).not.toBeAny();
expectTypeOf(waterloggingStressFactor).not.toBeAny();
expectTypeOf(zoneLabelCheck).not.toBeAny();
