/** Soil, tillage and nutrients: soil-class ceilings, plough flags, compaction, nutrient demand and credits. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  nitrogenFruitSetFactor,
  nutrientCalibrationHooks,
} from '../../../src/farmbench/engine/crop-nutrients.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  type SplitNStage,
  splitNitrogenEfficacy,
} from '../../../src/farmbench/engine/nutrient-timing.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  compactionUplift,
  limeStaleStatus,
  SOIL_CLASS_YIELD_MULT,
  soilClassYieldMultiplier,
  soilClassYieldTableProvenance,
  stoneBruiseDockagePct,
  stoneDamageProbability,
} from '../../../src/farmbench/engine/soil.ts';
import { LIME_STALE_DAYS_WITHIN_HORIZON } from '../../../src/farmbench/engine/soil-grading.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  establishmentBonusPct,
  MAX_ESTABLISHMENT_BONUS,
} from '../../../src/farmbench/engine/yield.ts';
import { createLimeWorkOrder } from '../../../src/farmbench/tools/registry-work-order-lime.ts';

const SOIL_CLASSES = ['A+', 'A', 'B+', 'B', 'C'] as const;

/** Plant order. */
function plantOrder(
  field: FarmState['fields'][number],
  cropId: string,
  seedUnits: number,
  seedUnit: string,
  extra: Record<string, unknown> = {},
): WorkOrderState {
  return {
    id: `WO-B-PLANT-${field.id}-${cropId}`,
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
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
      seedUnits,
      seedUnit,
      populationFactor: 1,
      ...extra,
    },
  };
}

/** Field op. */
function fieldOp(
  field: FarmState['fields'][number],
  operation: WorkOrderState['operation'],
  id: string,
  effectData?: WorkOrderState['effectData'],
): WorkOrderState {
  return {
    id,
    operation,
    fieldId: field.id,
    acres: field.acres,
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
    ...(effectData === undefined ? {} : { effectData }),
  };
}

// @lat: [[unit-engine#Engine unit tests#soil-class table home]]
describe('soil-class table home', () => {
  test('grading.json hosts the ceiling table and matches the engine', async () => {
    const raw: unknown = await Bun.file(
      new URL(
        '../../../src/farmbench/catalog/data/realism/grading.json',
        import.meta.url,
      ),
    ).json();
    const catalog = raw as {
      readonly domain: string;
      readonly rules: readonly {
        readonly id: string;
        readonly value: number;
      }[];
      readonly provenance: { readonly source: string };
    };
    expect(catalog.domain).toBe('grading');
    const byId = new Map(catalog.rules.map((rule) => [rule.id, rule.value]));
    expect(byId.get('soil_class_yield_mult_A_plus')).toBe(
      SOIL_CLASS_YIELD_MULT['A+'],
    );
    expect(byId.get('soil_class_yield_mult_C')).toBe(
      SOIL_CLASS_YIELD_MULT['C'],
    );
    expect(catalog.rules.length).toBeGreaterThanOrEqual(5);
    expect(soilClassYieldTableProvenance()).toMatchObject({
      home: 'catalog/data/realism/grading.json',
      evidenceStatus: 'provisional',
      review: 'external-review-pending',
    });
  });

  test('property: A+ > A > B+ > B > C strictly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }),
        fc.integer({ min: 0, max: 4 }),
        (left, right) => {
          if (left === right) return;
          const [lo, hi] =
            left < right
              ? [SOIL_CLASSES[left], SOIL_CLASSES[right]]
              : [SOIL_CLASSES[right], SOIL_CLASSES[left]];
          if (lo === undefined || hi === undefined) return;
          const loMult = soilClassYieldMultiplier(lo);
          const hiMult = soilClassYieldMultiplier(hi);
          // lo is always the better-ranked class after the swap above.
          expect(loMult).toBeGreaterThan(hiMult);
        },
      ),
      { numRuns: 50 },
    );
  });

  test('C-soil corn/potato/beet ceilings sit below A+ ceilings', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-b-soil-ceilings' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = { ...run.state.clock, day: 121 };
    const seeds: Record<string, [number, string]> = {
      corn: [33500 * base.acres, 'seeds/ac'],
      potato: [2200 * base.acres, 'lb/ac'],
      sugar_beet: [55000 * base.acres, 'seeds/ac'],
    };
    for (const [cropId, [units, unit]] of Object.entries(seeds)) {
      const plantedRich = applyCropWorkOrderCompletion(
        {
          ...run.state,
          clock,
          fields: [{ ...base, soilClass: 'A+' }],
        },
        plantOrder(base, cropId, units, unit),
        catalog.crops,
        clock,
      );
      const plantedPoor = applyCropWorkOrderCompletion(
        {
          ...run.state,
          clock,
          fields: [{ ...base, soilClass: 'C' }],
        },
        plantOrder(base, cropId, units, unit),
        catalog.crops,
        clock,
      );
      const richYield =
        plantedRich.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
      const poorYield =
        plantedPoor.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
      expect(richYield).toBeGreaterThan(0);
      expect(poorYield).toBeGreaterThan(0);
      expect(poorYield).toBeLessThan(richYield);
      expect(poorYield / richYield).toBeCloseTo(
        (SOIL_CLASS_YIELD_MULT['C'] ?? 1) / (SOIL_CLASS_YIELD_MULT['A+'] ?? 1),
        5,
      );
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#plough-flag lifecycle]]
describe('plough-flag lifecycle', () => {
  test('skipped plough penalises the next planting exactly 0.85x', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-b-plow-ratio' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const clock = { ...run.state.clock, day: 121 };
    const flagged: FarmState = {
      ...run.state,
      clock,
      fields: [{ ...base, plowRequiredNext: true }],
    };
    const direct = applyCropWorkOrderCompletion(
      flagged,
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      clock,
    );
    const tilled = applyFieldOperationCompletion(
      flagged,
      fieldOp(base, 'till', 'WO-B-TILL'),
      clock,
    );
    expect(tilled.fields[0]?.plowRequiredNext).toBe(false);
    const cleared = applyCropWorkOrderCompletion(
      { ...tilled, clock },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      clock,
    );
    const directYield = direct.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const clearedYield =
      cleared.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(directYield).toBeGreaterThan(0);
    expect(directYield / clearedYield).toBeCloseTo(0.85, 5);
  });
});

// @lat: [[unit-engine#Engine unit tests#compaction uplift properties]]
describe('compaction uplift properties', () => {
  test('property: heavier irons and higher pressures uplift more on wet ground; lanes confine it', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 20_000 }),
        fc.integer({ min: 0, max: 20_000 }),
        fc.integer({ min: 0, max: 300 }),
        (lightKg, extraKg, pressureKpa) => {
          const heavy = compactionUplift({
            implementWeightKg: lightKg + extraKg,
            tyrePressureKpa: pressureKpa,
            saturation: 0.9,
          });
          const light = compactionUplift({
            implementWeightKg: lightKg,
            tyrePressureKpa: pressureKpa,
            saturation: 0.9,
          });
          expect(heavy).toBeGreaterThanOrEqual(light);
          const laned = compactionUplift({
            implementWeightKg: lightKg + extraKg,
            tyrePressureKpa: pressureKpa,
            trafficLaneId: 'tramline-a',
            saturation: 0.9,
          });
          expect(laned).toBeLessThanOrEqual(heavy);
          expect(heavy).toBeLessThanOrEqual(0.25);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#stone properties]]
describe('stone properties', () => {
  test('property: dockage and damage risk rise monotonically with stone load 0-3', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 3 }),
        fc.integer({ min: 0, max: 3 }),
        (left, right) => {
          if (left <= right) {
            expect(stoneBruiseDockagePct(left)).toBeLessThanOrEqual(
              stoneBruiseDockagePct(right),
            );
            expect(stoneDamageProbability(left)).toBeLessThanOrEqual(
              stoneDamageProbability(right),
            );
          }
        },
      ),
      { numRuns: 30 },
    );
    expect(stoneBruiseDockagePct(3)).toBeCloseTo(0.12, 5);
    expect(stoneDamageProbability(3)).toBeCloseTo(0.3, 5);
    expect(stoneBruiseDockagePct(0)).toBe(0);
  });

  test('stony root-crop harvest prices repair cost per load', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-b-stone-repair' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = { ...run.state.clock, day: 250 };
    const planted = applyCropWorkOrderCompletion(
      { ...run.state, clock: { ...clock, day: 121 } },
      plantOrder(base, 'potato', 2200 * base.acres, 'lb/ac'),
      catalog.crops,
      { ...clock, day: 121 },
    );
    const field = planted.fields[0];
    if (field?.cropStand === undefined) throw new Error('no stand');
    const matured: FarmState = {
      ...planted,
      fields: [
        {
          ...field,
          stoneLoad: 3,
          cropStand: {
            ...createCropStand({
              cropId: 'potato',
              baseTempC: 8,
              gddTarget: 1400,
              plantingDay: 121,
              plantingYear: 0,
              populationFactor: 1,
              seedQuality: 1,
              soilClassMultiplier: 1,
              plantingFitness: 1,
              yieldPotentialPerAcre: 500,
              yieldUnit: 'cwt',
              valuation: {
                kind: 'annual' as const,
                referencePriceCentsPerUnit: 460,
                harvestCostCentsPerUnit: 10,
                expectedCutsPerYear: 1,
                standLifeYears: 1,
                establishmentCostCentsPerAcre: 0,
              },
            }),
            stage: 'mature' as const,
            cumulativeQuality: 0.9,
            biologicalYieldPerAcre: 450,
            soilNutrientUptakeKgHa: {
              nitrogenKgHa: 400,
              phosphorusKgHa: 120,
              potassiumKgHa: 500,
            },
          },
        },
      ],
    };
    const harvested = applyCropWorkOrderCompletion(
      matured,
      {
        ...plantOrder(base, 'potato', 1, 'lb/ac'),
        id: 'WO-B-STONE-H',
        operation: 'harvest',
        effectData: { kind: 'harvest_crop', cropId: 'potato' },
      },
      catalog.crops,
      clock,
      undefined,
      'chunk-b-stone-repair',
    );
    const lot = harvested.inventory.at(-1);
    expect(lot?.quantity ?? 0).toBeGreaterThan(0);
    // Bruise dockage is priced into the lot; repair posts only when the
    // seeded damage roll hits (probability 0.3 at load 3).
    const repairs = harvested.ledger.postings.filter((posting) =>
      posting.memo.includes('Harvester stone damage'),
    );
    for (const repair of repairs) {
      expect(repair.entries[0]?.amountCents).toBe(8_500 * 3);
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#establishment bonus legs]]
describe('establishment bonus legs', () => {
  test('property: bonus legs add +2.5% each and never exceed the +5% cap', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.boolean(),
        fc.double({ min: 0, max: 0.05, noNaN: true }),
        (mulch, roll, prior) => {
          const total = establishmentBonusPct({
            mulchBeforeTill: mulch,
            rollInWindow: roll,
            priorBonusPct: prior,
          });
          expect(total).toBeLessThanOrEqual(MAX_ESTABLISHMENT_BONUS);
          // The legs round to 4dp, so the floor holds up to rounding.
          expect(total).toBeGreaterThanOrEqual(
            Math.min(MAX_ESTABLISHMENT_BONUS, prior) - 0.0001,
          );
          // Engine-level single-use lives in the roll/till paths (a repeat
          // in-window roll earns nothing); the pure adder only caps.
          expect(
            establishmentBonusPct({
              mulchBeforeTill: false,
              rollInWindow: false,
              priorBonusPct: total,
            }),
          ).toBe(total);
        },
      ),
      { numRuns: 60 },
    );
  });

  test('full mulch→till→plant→roll-in-window earns both legs exactly once', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-b-bonus-legs' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const day = (d: number) => ({ ...run.state.clock, day: d });
    let state: FarmState = {
      ...run.state,
      clock: day(90),
      fields: [{ ...base }],
    };
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'mulch', 'WO-B-MULCH'),
      day(90),
    );
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'till', 'WO-B-TILL'),
      day(100),
    );
    state = {
      ...state,
      clock: day(121),
    };
    state = applyCropWorkOrderCompletion(
      state,
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      day(121),
    );
    expect(state.fields[0]?.establishmentBonusPct).toBe(0.025);
    const beforeRoll = state.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'roll', 'WO-B-ROLL'),
      day(123),
    );
    expect(state.fields[0]?.establishmentBonusPct).toBe(0.05);
    expect(
      state.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0,
    ).toBeGreaterThan(beforeRoll);
    // A second roll cannot double-dip.
    const rerolled = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'roll', 'WO-B-ROLL-2'),
      day(124),
    );
    expect(rerolled.fields[0]?.establishmentBonusPct).toBe(0.05);
    expect(rerolled.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0).toBe(
      state.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0,
    );
  });

  test('wrong-order mulch and out-of-window roll earn nothing', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-b-bonus-miss' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const day = (d: number) => ({ ...run.state.clock, day: d });
    let state: FarmState = {
      ...run.state,
      clock: day(100),
      fields: [{ ...base }],
    };
    // Till first, mulch after: wrong order.
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'till', 'WO-B-TILL-W'),
      day(100),
    );
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'mulch', 'WO-B-MULCH-W'),
      day(105),
    );
    state = { ...state, clock: day(121) };
    state = applyCropWorkOrderCompletion(
      state,
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      day(121),
    );
    expect(state.fields[0]?.establishmentBonusPct ?? 0).toBe(0);
    const before = state.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const late = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'roll', 'WO-B-ROLL-LATE'),
      day(200),
    );
    expect(late.fields[0]?.establishmentBonusPct ?? 0).toBe(0);
    expect(late.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0).toBe(before);
  });
});

// @lat: [[unit-engine#Engine unit tests#lime legacy path and stale status]]
describe('lime legacy path and stale status', () => {
  test('omitted spreader is refused; a kitted spreader books the surface pass', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-b-lime-legacy' });
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'lime-b',
          productId: 'lime',
          quantity: 500,
          unit: 't',
          valueCents: 100_000,
        },
      ],
    };
    const args = {
      fieldId: state.fields[0]?.id,
      tonsPerAcre: 2,
      incorporationPlanned: false,
    };
    const refused = createLimeWorkOrder(state, args, {
      catalog,
      seed: 'chunk-b-lime-legacy',
    });
    expect(refused.code).toBe('LIME_SPREADER_REQUIRED');
    expect(refused.state).toBe(state);
    const firstMachine = run.state.machinery.machines[0];
    if (firstMachine === undefined) throw new Error('missing machine');
    const spreader: MachineState = {
      ...firstMachine,
      machineId: 'M-LIME',
      equipmentId: 'lime_capable_spreader',
      configure: { installedOptions: ['lime_spreader_kit'] },
    };
    const kitted: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [...state.machinery.machines, spreader],
      },
    };
    const applied = createLimeWorkOrder(
      kitted,
      { ...args, spreaderId: spreader.machineId },
      { catalog, seed: 'chunk-b-lime-legacy' },
    );
    expect(['OK', 'QUEUED']).toContain(applied.code);
    const data = applied.data as {
      warnings?: readonly string[];
      incorporationPlanned?: boolean;
    };
    expect(data.incorporationPlanned).toBe(false);
    expect(
      data.warnings?.some((warning) => warning.includes('surface credit only')),
    ).toBe(true);
  });

  test('property: lime goes stale exactly at three seasons without a re-test', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 6 }),
        fc.boolean(),
        (gapYears, retested) => {
          const appliedYear = 10;
          const outcome = limeStaleStatus({
            status: 'incorporated',
            appliedYearIndex: appliedYear,
            appliedDay: 100,
            ...(retested
              ? { lastSoilTestYearIndex: appliedYear + 1, lastSoilTestDay: 110 }
              : {}),
            clockYearIndex: appliedYear + gapYears,
            clockDay: 100,
          });
          expect(outcome.seasonsSinceApplication).toBe(gapYears);
          const pastWindow =
            gapYears * 365 >= LIME_STALE_DAYS_WITHIN_HORIZON || gapYears >= 3;
          if (pastWindow && !retested) {
            expect(outcome.stale).toBe(true);
            expect(outcome.ceilingDragRetained).toBe(true);
          } else {
            expect(outcome.stale).toBe(false);
            expect(outcome.ceilingDragRetained).toBe(false);
          }
        },
      ),
      { numRuns: 60 },
    );
  });

  test('lime applied three seasons ago without re-test keeps its ceiling drag', () => {
    const stale = limeStaleStatus({
      status: 'incorporated',
      appliedYearIndex: 7,
      appliedDay: 100,
      clockYearIndex: 10,
      clockDay: 100,
    });
    expect(stale.stale).toBe(true);
    expect(stale.ceilingDragRetained).toBe(true);
    expect(stale.reason).toContain('without_retest');
    const verified = limeStaleStatus({
      status: 'incorporated',
      appliedYearIndex: 7,
      appliedDay: 100,
      lastSoilTestYearIndex: 9,
      lastSoilTestDay: 110,
      clockYearIndex: 10,
      clockDay: 100,
    });
    expect(verified.stale).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#split-N growth-stage properties]]
describe('split-N growth-stage properties', () => {
  test('property: efficacy is 0.67 / 0.75 / 1.0 and genuine exactly for two distinct stages', () => {
    const stages: SplitNStage[] = ['pre_plant', 'side_dress', 'top_dress'];
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom(...stages), { minLength: 1, maxLength: 4 }),
        (picked) => {
          const outcome = splitNitrogenEfficacy(picked);
          expect([0.67, 0.75, 1]).toContain(outcome.efficacyFactor);
          const distinct = new Set(picked).size >= 2;
          expect(outcome.genuineSplit).toBe(picked.length > 1 && distinct);
          if (outcome.genuineSplit) expect(outcome.efficacyFactor).toBe(1);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#P/K response and MRTN calibration hooks]]
describe('P/K response and MRTN calibration hooks', () => {
  test('hooks stay provisional while P/K response and MRTN bands stay live', () => {
    const hooks = nutrientCalibrationHooks();
    expect(hooks.phosphorusResponse.mechanism).toBe('liebig_sufficiency');
    expect(hooks.potassiumResponse.mechanism).toBe('liebig_sufficiency');
    expect(hooks.phosphorusResponse.evidenceStatus).toBe('provisional');
    expect(hooks.potassiumResponse.evidenceStatus).toBe('provisional');
    expect(hooks.mrtnBand.evidenceStatus).toBe('provisional');
    expect(hooks.mrtnBand.review).toBe('external-review-pending');
  });

  test('property: excess N cuts fruit set only for pumpkin/dry bean past 1.25x demand', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('pumpkin', 'dry_bean', 'corn', 'soybean'),
        fc.integer({ min: 0, max: 400 }),
        (cropId, soilN) => {
          const factor = nitrogenFruitSetFactor(cropId, soilN, 100);
          if (cropId !== 'pumpkin' && cropId !== 'dry_bean') {
            expect(factor).toBe(1);
          } else if (soilN <= 125) {
            expect(factor).toBe(1);
          } else {
            expect(factor).toBeLessThan(1);
            expect(factor).toBeGreaterThanOrEqual(0.5);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MAX_ESTABLISHMENT_BONUS).not.toBeAny();
expectTypeOf(SOIL_CLASS_YIELD_MULT).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyFieldOperationCompletion).not.toBeAny();
expectTypeOf(compactionUplift).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createLimeWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(establishmentBonusPct).not.toBeAny();
expectTypeOf(limeStaleStatus).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(nitrogenFruitSetFactor).not.toBeAny();
expectTypeOf(nutrientCalibrationHooks).not.toBeAny();
expectTypeOf(soilClassYieldMultiplier).not.toBeAny();
expectTypeOf(soilClassYieldTableProvenance).not.toBeAny();
expectTypeOf(splitNitrogenEfficacy).not.toBeAny();
expectTypeOf(stoneBruiseDockagePct).not.toBeAny();
expectTypeOf(stoneDamageProbability).not.toBeAny();
