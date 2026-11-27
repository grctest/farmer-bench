/** T2 planting windows: all 17 crops priced early/late on both paths. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runDayFromJanDayOfYear } from '../../../src/farmbench/core/calendar.ts';
import {
  chillingHoursSincePlanting,
  dayLengthHours,
} from '../../../src/farmbench/engine/agronomy.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';

import {
  buildStripField,
  plantZone,
  validateZonePlant,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { effectiveGddForDay } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  calibratedPlantingCropForCrop,
  PLANTING_SLOPES,
  plantingDateYieldFactor,
  timingSlopeForCrop,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

/** All 17 catalog crops resolve a timing slope (corn_early via alias; cover_mix
 * carries a slope but no final date by design — non-insured, slope-only). */
const ALL_CROPS = [...Object.keys(PLANTING_SLOPES), 'corn_early'];

/** Plant one zone stand in a fresh two-zone field. */
function plantInZone(
  cropId: string,
  day: number,
  soilTempC: number,
  yieldPotentialPct = 100,
  catalogMaxYield = 200,
): ZoneWithCrop | undefined {
  const { zones } = buildStripField({
    fieldId: 'F-T2',
    fieldAcres: 80,
    strips: [{ acres: 40 }, { acres: 40 }],
  });
  const planted = plantZone(zones, {
    fieldId: 'F-T2',
    zoneId: 'Z-01',
    cropId,
    day: ((((day - 1) % 365) + 365) % 365) + 1,
    yearIndex: 0,
    zoneAcres: 40,
    soilTempC,
    catalogMaxYield,
    yieldPotentialPct,
  });
  return planted.find((zone) => zone.id === 'Z-01');
}

// @lat: [[unit-engine#Engine unit tests#T2 slope coverage: no neutral fallback]]
describe('T2 slope coverage: no neutral fallback', () => {
  test('all 17 catalog crops resolve a timing slope', () => {
    expect(ALL_CROPS).toHaveLength(17);
    for (const cropId of ALL_CROPS) {
      expect(
        timingSlopeForCrop(cropId),
        `${cropId} must be priced, not neutral`,
      ).not.toBeNull();
    }
  });

  test('optimum prices 1.0; off-optimum discounts both sides, monotonically', () => {
    for (const cropId of ALL_CROPS) {
      const timing = timingSlopeForCrop(cropId);
      if (timing === null) throw new Error(`missing slope for ${cropId}`);
      const { crop, slope } = timing;
      expect(plantingDateYieldFactor(crop, slope.optimalDay)).toBe(1);
      const early10 = plantingDateYieldFactor(crop, slope.optimalDay - 10);
      const early20 = plantingDateYieldFactor(crop, slope.optimalDay - 20);
      const late10 = plantingDateYieldFactor(crop, slope.optimalDay + 10);
      const late20 = plantingDateYieldFactor(crop, slope.optimalDay + 20);
      expect(early10, `${cropId} early`).toBeLessThan(1);
      expect(late10, `${cropId} late`).toBeLessThan(1);
      expect(early20, `${cropId} early monotonic`).toBeLessThan(early10);
      expect(late20, `${cropId} late monotonic`).toBeLessThan(late10);
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#T2 zone path: per-day pricing + warn-and-book]]
describe('T2 zone path: per-day pricing + warn-and-book', () => {
  test('all 17 crops price early/late through plantZone at neutral zone factor', () => {
    for (const cropId of ALL_CROPS) {
      const timing = timingSlopeForCrop(cropId);
      if (timing === null) throw new Error(`missing slope for ${cropId}`);
      // Tables are Jan-based; the zone input takes run days, so convert.
      const optDay = runDayFromJanDayOfYear(timing.slope.optimalDay);
      const opt = plantInZone(cropId, optDay, 20);
      const early = plantInZone(cropId, optDay - 10, 20);
      const late = plantInZone(cropId, optDay + 10, 20);
      expect(opt?.cropStand?.plantingFitness).toBe(1);
      expect(opt?.cropStand).toBeDefined();
      const earlyFit = early?.cropStand?.plantingFitness ?? 1;
      const lateFit = late?.cropStand?.plantingFitness ?? 1;
      expect(earlyFit, `${cropId} early`).toBeLessThan(1);
      expect(lateFit, `${cropId} late`).toBeLessThan(1);
      expect(
        early?.cropStand?.yieldPotentialPerAcre ?? 0,
        `${cropId} early yield`,
      ).toBeLessThan(opt?.cropStand?.yieldPotentialPerAcre ?? 0);
      expect(
        late?.cropStand?.yieldPotentialPerAcre ?? 0,
        `${cropId} late yield`,
      ).toBeLessThan(opt?.cropStand?.yieldPotentialPerAcre ?? 0);
    }
  });

  test('zone factor and timing factor compose multiplicatively', () => {
    const full = plantInZone('corn', 121, 20, 100);
    const half = plantInZone('corn', 121, 20, 50);
    const fullYield = full?.cropStand?.yieldPotentialPerAcre ?? 0;
    const halfYield = half?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(fullYield).toBeGreaterThan(0);
    expect(halfYield / fullYield).toBeCloseTo(0.5, 3);
  });

  test('cold seedbed warns-and-books with field-path vocabulary', () => {
    const { zones } = buildStripField({
      fieldId: 'F-T2',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    const input = {
      fieldId: 'F-T2',
      zoneId: 'Z-01',
      cropId: 'sorghum',
      day: 145,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 6,
      catalogMaxYield: 200,
    } as const;
    const cold = validateZonePlant(zones, { ...input });
    if (cold.error !== undefined) {
      throw new Error(`cold soil must book, saw ${cold.error}`);
    }
    expect(cold.warnings).toEqual(['cold_seedbed:6.0C']);
    const booked = plantZone(zones, { ...input });
    expect(booked.find((zone) => zone.id === 'Z-01')?.cropStand?.cropId).toBe(
      'sorghum',
    );
  });

  test('warm seedbed books silently; non-finite temp stays VALIDATION_ERROR', () => {
    const { zones } = buildStripField({
      fieldId: 'F-T2',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    const warm = validateZonePlant(zones, {
      fieldId: 'F-T2',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 20,
      catalogMaxYield: 220,
    });
    if (warm.error !== undefined) throw new Error(`unexpected ${warm.error}`);
    expect(warm.warnings ?? []).toEqual([]);
    for (const cropId of ['corn', 'potato', 'mystery_crop']) {
      const bad = validateZonePlant(zones, {
        fieldId: 'F-T2',
        zoneId: 'Z-01',
        cropId,
        day: 121,
        yearIndex: 0,
        zoneAcres: 40,
        soilTempC: Number.NaN,
        catalogMaxYield: 200,
      });
      expect(bad.error, `${cropId} NaN temp`).toBe('VALIDATION_ERROR');
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#T2 field path: per-day pricing + per-crop cold warning]]
describe('T2 field path: per-day pricing + per-crop cold warning', () => {
  test('off-optimum planting yields less via the shared completion path', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 't2-field-windows' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    // Warm seedbed neutralizes germination so the timing slope isolates.
    const warm = {
      ...run.state,
      fields: run.state.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, temperatureC: 20 },
      })),
    };
    const plantAt = (cropId: string, day: number): number => {
      const crop = catalog.crops.crops.find(
        (candidate) => candidate.id === cropId,
      );
      const rate = crop?.planting.seed_rates[0];
      if (rate === undefined) throw new Error(`no seed rate for ${cropId}`);
      const order: WorkOrderState = {
        id: `WO-T2-${cropId}-${day}`,
        operation: 'plant',
        fieldId: base.id,
        acres: base.acres,
        machineId: null,
        operatorId: null,
        priority: 0,
        createdTick: 0,
        dueDay: null,
        status: 'complete',
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 0,
        startedTick: 0,
        lastProgressTick: 0,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: {
          kind: 'plant_crop',
          cropId,
          seedUnits: rate.quantity * base.acres,
          seedUnit: rate.unit,
          populationFactor: 1,
        },
      };
      const clock = { ...run.state.clock, day };
      const done = applyCropWorkOrderCompletion(
        { ...warm, clock },
        order,
        catalog.crops,
        clock,
      );
      return done.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    };
    for (const cropId of ['corn', 'potato']) {
      const timing = timingSlopeForCrop(cropId);
      if (timing === null) throw new Error(`missing slope for ${cropId}`);
      // Tables are Jan-based; the completion clock takes run days, so convert.
      const optRunDay = runDayFromJanDayOfYear(timing.slope.optimalDay);
      const opt = plantAt(cropId, optRunDay);
      expect(opt, `${cropId} optimum yield`).toBeGreaterThan(0);
      const early = plantAt(cropId, optRunDay - 10);
      if (calibratedPlantingCropForCrop(cropId) === null) {
        expect(early, `${cropId} early`).toBeLessThan(opt);
      } else {
        expect(early, `${cropId} early inside window`).toBe(opt);
      }
      expect(plantAt(cropId, optRunDay + 20), `${cropId} late`).toBeLessThan(
        opt,
      );
    }
  });

  test('the per-crop germination gate refuses zero-quality seedbeds', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 't2-field-cold' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const plantAtSoilTemp = (
      cropId: string,
      soilTempC: number,
    ): {
      code: string;
      warnings: string[];
      minGerminationTempC?: number;
    } => {
      const crop = catalog.crops.crops.find(
        (candidate) => candidate.id === cropId,
      );
      const rate = crop?.planting.seed_rates[0];
      if (rate === undefined) throw new Error(`no seed rate for ${cropId}`);
      const state = {
        ...run.state,
        inventory: [
          ...run.state.inventory,
          {
            id: `L-SEED-${cropId.toUpperCase()}`,
            productId: `seed-${cropId}`,
            unit: rate.unit.replace(/\/ac$/, ''),
            quantity: rate.quantity * base.acres,
            valueCents: 1_000_000,
          },
        ],
        fields: run.state.fields.map((field) =>
          field.id === base.id
            ? { ...field, soil: { ...field.soil, temperatureC: soilTempC } }
            : field,
        ),
      };
      const result = createPlantingWorkOrder(
        state,
        {
          fieldId: base.id,
          cropId,
          seedUnits: rate.quantity * base.acres,
        },
        { catalog, seed: 't2-field-cold' },
      );
      const data = result.data as {
        warnings?: unknown;
        minGerminationTempC?: number;
      };
      const warnings = Array.isArray(data.warnings)
        ? data.warnings.filter(
            (entry): entry is string => typeof entry === 'string',
          )
        : [];
      return {
        code: result.code,
        warnings,
        ...(data.minGerminationTempC === undefined
          ? {}
          : { minGerminationTempC: data.minGerminationTempC }),
      };
    };
    // Sorghum gate is 12 C: below it germination is zero and the order is
    // refused at the planting tool, citing the per-crop minimum.
    const sorghumCold = plantAtSoilTemp('sorghum', 6);
    expect(sorghumCold.code).toBe('COLD_SEEDBED_ZERO_YIELD');
    expect(sorghumCold.minGerminationTempC).toBe(
      PLANTING_SLOPES.sorghum.minSoilTempC,
    );
    const sorghumWarm = plantAtSoilTemp('sorghum', 14);
    expect(['OK', 'QUEUED']).toContain(sorghumWarm.code);
    expect(
      sorghumWarm.warnings.some((warning) =>
        warning.startsWith('cold_seedbed:'),
      ),
    ).toBe(false);
    // Winter wheat gate is 4 C: 6 C soil germinates and stays silent.
    const wheatWarm = plantAtSoilTemp('winter_wheat', 6);
    expect(['OK', 'QUEUED']).toContain(wheatWarm.code);
    expect(
      wheatWarm.warnings.some((warning) => warning.startsWith('cold_seedbed:')),
    ).toBe(false);
    // Corn gate is 10 C: refused at 6 C, booked cleanly at 12 C.
    const cornCold = plantAtSoilTemp('corn', 6);
    expect(cornCold.code).toBe('COLD_SEEDBED_ZERO_YIELD');
    expect(cornCold.minGerminationTempC).toBe(
      PLANTING_SLOPES.corn.minSoilTempC,
    );
    const cornWarm = plantAtSoilTemp('corn', 12);
    expect(['OK', 'QUEUED']).toContain(cornWarm.code);
    expect(
      cornWarm.warnings.some((warning) => warning.startsWith('cold_seedbed:')),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#T2 vernalization throttle (pinned, no refusal)]]
describe('T2 vernalization throttle (pinned, no refusal)', () => {
  test('spring-planted winter wheat accrues less daily GDD than autumn-planted', () => {
    const thermal = 20;
    // Long-day input saturates the photoperiod gate so only vernalization differs.
    const photoperiod = {
      dayLengthHours: dayLengthHours(200, 42),
      criticalDayLengthHours: 12,
      sensitivity: 0.5,
    };
    const autumnChill = chillingHoursSincePlanting(274, 320, 3);
    const springChill = chillingHoursSincePlanting(100, 120, 12);
    expect(autumnChill).toBeGreaterThanOrEqual(600);
    expect(springChill).toBeLessThan(600);
    const autumn = effectiveGddForDay(
      thermal,
      { chillingHours: autumnChill, requiredChillingHours: 600 },
      photoperiod,
    );
    const spring = effectiveGddForDay(
      thermal,
      { chillingHours: springChill, requiredChillingHours: 600 },
      photoperiod,
    );
    expect(autumn).toBe(thermal);
    expect(spring).toBeLessThan(thermal);
    expect(spring).toBeLessThan(autumn);
    expect(spring).toBeGreaterThanOrEqual(0);
  });

  test('non-vernal crops pass thermal GDD through untouched', () => {
    expect(effectiveGddForDay(20)).toBe(20);
    expect(
      effectiveGddForDay(20, { chillingHours: 0, requiredChillingHours: 600 }),
    ).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PLANTING_SLOPES).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(buildStripField).not.toBeAny();
expectTypeOf(chillingHoursSincePlanting).not.toBeAny();
expectTypeOf(createPlantingWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(dayLengthHours).not.toBeAny();
expectTypeOf(effectiveGddForDay).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(plantZone).not.toBeAny();
expectTypeOf(plantingDateYieldFactor).not.toBeAny();
expectTypeOf(runDayFromJanDayOfYear).not.toBeAny();
expectTypeOf(timingSlopeForCrop).not.toBeAny();
expectTypeOf(validateZonePlant).not.toBeAny();
