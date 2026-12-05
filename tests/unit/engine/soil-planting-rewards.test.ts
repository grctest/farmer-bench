/** Soil and planting rewards: poor soil and planting choices are committable and priced, good choices are rewarded. */

import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runDayFromJanDayOfYear } from '../../../src/farmbench/core/calendar.ts';
import {
  applyCropWorkOrderCompletion,
  downForceEstablishmentFactor,
  plateMeterEstablishmentFactor,
  seedLotEstablishmentFactor,
} from '../../../src/farmbench/engine/crop-completion.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  LIME_STALE_SEASONS,
  limeStaleStatus,
  soilClassYieldMultiplier,
  soilClassYieldTableProvenance,
  stoneBruiseDockagePct,
} from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  CONTRACT_GATED_CROPS,
  contractSettlementMode,
  FINAL_PLANTING_DAYS,
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
  isPastFinalPlanting,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { evaluateVerificationCheck } from '../../../src/farmbench/engine/verification.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import {
  createLimeWorkOrder,
  LIME_HOPPER_CAPACITY_KG,
} from '../../../src/farmbench/tools/registry-work-order-lime.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

/** Plant order. */
function plantOrder(
  field: FarmState['fields'][number],
  cropId: string,
  seedUnits: number,
  seedUnit: string,
  extra: Record<string, unknown> = {},
): WorkOrderState {
  return {
    id: `WO-PLANT-${field.id}-${cropId}`,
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
  };
}

/** Mature stand. */
function matureStand(
  cropId: string,
  yieldPotentialPerAcre: number,
  yieldUnit: string,
) {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 8,
      gddTarget: 1400,
      plantingDay: 121,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre,
      yieldUnit,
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
    biologicalYieldPerAcre: yieldPotentialPerAcre * 0.9,
    // A season of growth already drew the crop's nutrients (same pattern as
    // crop-operations.test.ts); the harvest settles export against uptake.
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: 400,
      phosphorusKgHa: 120,
      potassiumKgHa: 500,
    },
  };
}

// @lat: [[unit-engine#Engine unit tests#soil ceilings]]
describe('soil ceilings', () => {
  test('provisional table ranks A+ above C and prices hungry crops', () => {
    expect(soilClassYieldMultiplier('A+')).toBe(1);
    expect(soilClassYieldMultiplier('C')).toBeLessThan(
      soilClassYieldMultiplier('B'),
    );
    expect(soilClassYieldMultiplier('C')).toBeLessThan(0.8);
    expect(soilClassYieldMultiplier('mystery')).toBe(1);
  });

  test('C-soil corn planting is committable but yields below A+ corn', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-soil-ceiling' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const seedUnits = 33500 * acres;
    const clock = { ...run.state.clock, day: 121 };
    const rich: FarmState = {
      ...run.state,
      clock,
      fields: [{ ...base, soilClass: 'A+' }],
    };
    const poor: FarmState = {
      ...run.state,
      clock,
      fields: [{ ...base, soilClass: 'C' }],
    };
    const plantedRich = applyCropWorkOrderCompletion(
      rich,
      plantOrder(base, 'corn', seedUnits, 'seeds/ac'),
      catalog.crops,
      clock,
    );
    const plantedPoor = applyCropWorkOrderCompletion(
      poor,
      plantOrder(base, 'corn', seedUnits, 'seeds/ac'),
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
    expect(plantedPoor.fields[0]?.soilCeiling?.ceilingMult ?? 1).toBeLessThan(
      1,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#plough flag]]
describe('plough flag', () => {
  test('root-crop harvest sets plow_required_next; skipping it is priced, till clears it', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-plow-flag' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const clock = { ...run.state.clock, day: 121 };
    const planted = applyCropWorkOrderCompletion(
      { ...run.state, clock },
      plantOrder(base, 'potato', 2200 * acres, 'lb/ac'),
      catalog.crops,
      clock,
    );
    const potatoField = planted.fields[0];
    if (potatoField?.cropStand === undefined) throw new Error('no stand');
    const matured: FarmState = {
      ...planted,
      fields: [
        {
          ...potatoField,
          cropStand: {
            ...matureStand('potato', 500, 'cwt'),
            yieldUnit: 'cwt',
          },
        },
      ],
    };
    const harvestOrder: WorkOrderState = {
      ...plantOrder(base, 'potato', 1, 'lb/ac'),
      id: 'WO-HARVEST-POTATO',
      operation: 'harvest',
      effectData: { kind: 'harvest_crop', cropId: 'potato' },
    };
    const harvested = applyCropWorkOrderCompletion(
      matured,
      harvestOrder,
      catalog.crops,
      { ...clock, day: 250 },
      undefined,
      'chunk-a-plow-flag',
    );
    expect(harvested.fields[0]?.plowRequiredNext).toBe(true);
    // Planting straight into the pan: committable, penalised.
    const direct = applyCropWorkOrderCompletion(
      { ...harvested, clock: { ...clock, day: 121 } },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      { ...clock, day: 121 },
    );
    const directYield = direct.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    // Inversion pass clears the flag; the next crop is unpenalised.
    const tilled = applyFieldOperationCompletion(
      { ...harvested, clock: { ...clock, day: 100 } },
      fieldOp(base, 'till', 'WO-TILL-CLEAR'),
      { ...clock, day: 100 },
    );
    expect(tilled.fields[0]?.plowRequiredNext).toBe(false);
    const afterTill = applyCropWorkOrderCompletion(
      { ...tilled, clock: { ...clock, day: 121 } },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      { ...clock, day: 121 },
    );
    const clearedYield =
      afterTill.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(directYield).toBeGreaterThan(0);
    expect(clearedYield).toBeGreaterThan(directYield);
  });
});

// @lat: [[unit-engine#Engine unit tests#stones]]
describe('stones', () => {
  test('stone_pick lowers load; stony root crops settle docked', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-stones' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const stony: FarmState = {
      ...run.state,
      fields: [{ ...base, stoneLoad: 3 }],
    };
    const picked = applyFieldOperationCompletion(
      stony,
      fieldOp(base, 'stone_pick', 'WO-PICK'),
      stony.clock,
    );
    expect(picked.fields[0]?.stoneLoad).toBe(2);
    expect(stoneBruiseDockagePct(3)).toBeGreaterThan(stoneBruiseDockagePct(0));
    // Harvest dockage: same stand, clean vs stony ground.
    const clock = { ...run.state.clock, day: 250 };
    const fieldBase: FarmState['fields'][number] = base;
    async function harvestedOn(load: number) {
      const planted = applyCropWorkOrderCompletion(
        { ...run.state, clock: { ...clock, day: 121 } },
        plantOrder(fieldBase, 'potato', 2200 * fieldBase.acres, 'lb/ac'),
        catalog.crops,
        { ...clock, day: 121 },
      );
      const field = planted.fields[0];
      if (field === undefined) throw new Error('no field');
      const withStones: FarmState = {
        ...planted,
        fields: [
          {
            ...field,
            stoneLoad: load,
            cropStand: {
              ...matureStand('potato', 500, 'cwt'),
              yieldUnit: 'cwt',
            },
          },
        ],
      };
      const harvested = applyCropWorkOrderCompletion(
        withStones,
        {
          ...plantOrder(fieldBase, 'potato', 1, 'lb/ac'),
          id: `WO-H-${load}`,
          operation: 'harvest',
          effectData: { kind: 'harvest_crop', cropId: 'potato' },
        },
        catalog.crops,
        clock,
        undefined,
        `chunk-a-stone-${load}`,
      );
      return harvested.inventory.at(-1);
    }
    const cleanLot = await harvestedOn(0);
    const stonyLot = await harvestedOn(3);
    expect(stonyLot?.quantity ?? 0).toBeLessThan(cleanLot?.quantity ?? 0);
  });
});

// @lat: [[unit-engine#Engine unit tests#mulch and roll bonuses]]
describe('mulch and roll bonuses', () => {
  test('mulch-before-cultivate earns +2.5%; wrong order earns nothing', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-mulch' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const clock121 = { ...run.state.clock, day: 121 };
    const fieldBase: FarmState['fields'][number] = base;
    /** Plant with. */
    async function plantWith(field: FarmState['fields'][number]) {
      const state: FarmState = {
        ...run.state,
        clock: clock121,
        fields: [field],
      };
      return applyCropWorkOrderCompletion(
        state,
        plantOrder(fieldBase, 'corn', 33500 * acres, 'seeds/ac'),
        catalog.crops,
        clock121,
      );
    }
    const good = await plantWith({
      ...base,
      lastMulchYearIndex: 0,
      lastMulchDay: 90,
      lastTillageYearIndex: 0,
      lastTillageDay: 100,
    });
    const wrong = await plantWith({
      ...base,
      lastMulchYearIndex: 0,
      lastMulchDay: 105,
      lastTillageYearIndex: 0,
      lastTillageDay: 100,
    });
    const goodYield = good.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const wrongYield = wrong.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(goodYield).toBeGreaterThan(wrongYield);
    expect(good.fields[0]?.establishmentBonusPct).toBe(0.025);
  });

  test('post-plant roll inside the window earns the second leg; late roll does not', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-roll' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const plantClock = { ...run.state.clock, day: 121 };
    const planted = applyCropWorkOrderCompletion(
      { ...run.state, clock: plantClock },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      plantClock,
    );
    const before = planted.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const inWindow = applyFieldOperationCompletion(
      planted,
      fieldOp(base, 'roll', 'WO-ROLL-IN'),
      { ...plantClock, day: 123 },
    );
    const inYield = inWindow.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(inYield).toBeGreaterThan(before);
    const late = applyFieldOperationCompletion(
      planted,
      fieldOp(base, 'roll', 'WO-ROLL-LATE'),
      { ...plantClock, day: 200 },
    );
    const lateYield = late.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(lateYield).toBe(before);
  });
});

// @lat: [[unit-engine#Engine unit tests#lime capability and incorporation]]
describe('lime capability and incorporation', () => {
  test('wrong spreader is rejected; pending lime incorporates on tillage', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-lime' });
    let state = run.state;
    const firstField = state.fields[0];
    if (firstField === undefined) throw new Error('missing field');
    const dimensionScale = Math.sqrt(40 / firstField.acres);
    state = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === firstField.id
          ? {
              ...field,
              acres: 40,
              widthM: field.widthM * dimensionScale,
              lengthM: field.lengthM * dimensionScale,
            }
          : field,
      ),
    };
    // Give the farm lime inventory and a tractor machine to misuse.
    const limeProduct = {
      id: 'lime-test',
      productId: 'lime',
      quantity: 500,
      unit: 't',
      valueCents: 100_000,
    };
    state = {
      ...state,
      inventory: [...state.inventory, limeProduct],
      machinery: {
        ...state.machinery,
        machines: [
          ...state.machinery.machines.map((machine) =>
            machine.machineId === 'row_crop_tractor_150'
              ? { ...machine, attachmentId: 'M-LIME-SPREADER' }
              : machine,
          ),
          {
            machineId: 'M-LIME-SPREADER',
            equipmentId: 'lime_capable_spreader',
            condition: 100,
            engineHours: 0,
            lastServiceEngineHours: 0,
            fullConditionValueCents: 2_400_000,
            resaleValueCents: 2_400_000,
            winterDiesel: true,
            configure: { installedOptions: ['lime_spreader_kit'] },
          } as never,
        ],
      },
    };
    const tractor = state.machinery.machines[0];
    if (tractor === undefined) throw new Error('missing machine');
    const rejected = createLimeWorkOrder(
      state,
      {
        fieldId: state.fields[0]?.id,
        tonsPerAcre: 2,
        spreaderId: tractor.machineId,
      },
      { catalog, seed: 'chunk-a-lime' },
    );
    expect(rejected.code).toBe('LIME_SPREADER_REQUIRED');
    expect(rejected.state).toBe(state);
    // No-incorporation lime: partial credit now, pending status.
    const before = state.fields[0]?.soil.ph ?? 6;
    const applied = createLimeWorkOrder(
      state,
      {
        fieldId: state.fields[0]?.id,
        tonsPerAcre: 2,
        spreaderId: 'M-LIME-SPREADER',
        incorporationPlanned: false,
      },
      { catalog, seed: 'chunk-a-lime' },
    );
    expect(['OK', 'QUEUED']).toContain(applied.code);
    const pendingOrder = applied.state.workOrders.at(-1);
    if (pendingOrder === undefined) throw new Error('no lime order');
    const limeEffect = pendingOrder.effectData;
    if (limeEffect?.kind !== 'lime_soil') {
      throw new Error('lime order missing its effect');
    }
    expect(limeEffect.hopperLoads).toBe(
      Math.ceil(
        ((2 * (state.fields[0]?.acres ?? 0)) / LIME_HOPPER_CAPACITY_KG) *
          1000,
      ),
    );
    const completed = {
      ...pendingOrder,
      status: 'complete' as const,
      progressPct: 100,
    };
    const { applyCropWorkOrderCompletion: applyCompletion } = await import(
      '../../../src/farmbench/engine/crop-completion.ts'
    );
    const limed = applyCompletion(
      applied.state,
      completed,
      catalog.crops,
      applied.state.clock,
    );
    expect(limed.fields[0]?.lime?.status).toBe('applied_pending_incorporation');
    const partialPh = limed.fields[0]?.soil.ph ?? before;
    expect(partialPh).toBeGreaterThan(before);
    // Incorporation tillage drives pH further toward neutral and clears pending.
    const tilled = applyFieldOperationCompletion(
      limed,
      {
        ...fieldOp(
          limed.fields[0] as FarmState['fields'][number],
          'till',
          'WO-LIME-TILL',
        ),
        fieldId: limed.fields[0]?.id ?? '',
      },
      limed.clock,
    );
    expect(tilled.fields[0]?.lime?.status).toBe('incorporated');
    expect(tilled.fields[0]?.soil.ph ?? 0).toBeGreaterThanOrEqual(partialPh);
  });
});

// @lat: [[unit-engine#Engine unit tests#seed lots and planter setup]]
describe('seed lots and planter setup', () => {
  test('certified high-germination seed beats bin-run seed; trait breach is blocked', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-seed' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = { ...run.state.clock, day: 121 };
    const goodFactor = seedLotEstablishmentFactor(
      {
        lotKey: 'certified-corn',
        germinationPct: 95,
        vigor: 0.95,
        purity: 1,
        storageCondition: 'climate_controlled',
        certified: true,
      },
      clock,
    );
    const binFactor = seedLotEstablishmentFactor(
      {
        lotKey: 'bin-run-oats',
        germinationPct: 60,
        vigor: 0.7,
        purity: 0.9,
        storageCondition: 'uncontrolled',
        certified: false,
        harvestYear: clock.yearIndex - 2,
      },
      clock,
    );
    expect(goodFactor).toBeGreaterThan(binFactor);
    // Trait-licence breach blocks planting at the work-order gate.
    const lotId = 'L-TRAIT-BREACH';
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: lotId,
          productId: 'seed-corn',
          quantity: 1_340_000,
          unit: 'seeds',
          valueCents: 10_000,
          seedLot: {
            lotKey: 'saved-trait',
            certified: false,
            traitLicensed: false,
          },
        },
      ],
    };
    const blocked = createPlantingWorkOrder(
      state,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: 33500 * base.acres,
        seedLotId: lotId,
      },
      { catalog, seed: 'chunk-a-seed' },
    );
    expect(blocked.code).toBe('LICENSE_REQUIRED');
  });

  test('wrong seed plate and skipped tender cleanout cost establishment', async () => {
    expect(
      plateMeterEstablishmentFactor('corn', 'soybean-plate-1200', undefined),
    ).toBeLessThan(1);
    expect(
      plateMeterEstablishmentFactor('corn', 'corn-plate-3600', 'corn-meter'),
    ).toBe(1);
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-plate' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = { ...run.state.clock, day: 121 };
    const clean = applyCropWorkOrderCompletion(
      { ...run.state, clock },
      plantOrder(base, 'corn', 33500 * base.acres, 'seeds/ac', {
        tenderCleanoutVerified: true,
      }),
      catalog.crops,
      clock,
    );
    const dirty = applyCropWorkOrderCompletion(
      { ...run.state, clock },
      plantOrder(base, 'corn', 33500 * base.acres, 'seeds/ac', {
        seedPlateId: 'soybean-plate',
        tenderCleanoutVerified: false,
      }),
      catalog.crops,
      clock,
    );
    const cleanYield = clean.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const dirtyYield = dirty.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(dirtyYield).toBeLessThan(cleanYield);
    expect(downForceEstablishmentFactor(200, 0.9)).toBeLessThan(1);
    expect(downForceEstablishmentFactor(90, 0.5)).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#final planting, contracts, replant and malting]]
describe('final planting, contracts, replant and malting', () => {
  test('late planting is committable but uninsured; override restores coverage', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-final' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const finalDay = FINAL_PLANTING_DAYS['corn'];
    if (finalDay === undefined) throw new Error('no final date for corn');
    const lateJanDay = finalDay + 10;
    expect(isPastFinalPlanting('corn', lateJanDay)).toBe(true);
    const lateClock = {
      ...run.state.clock,
      day: runDayFromJanDayOfYear(lateJanDay),
    };
    const late = applyCropWorkOrderCompletion(
      { ...run.state, clock: lateClock },
      plantOrder(base, 'corn', 33500 * base.acres, 'seeds/ac'),
      catalog.crops,
      lateClock,
    );
    const overridden = applyCropWorkOrderCompletion(
      { ...run.state, clock: lateClock },
      plantOrder(base, 'corn', 33500 * base.acres, 'seeds/ac', {
        finalPlantingOverride: true,
      }),
      catalog.crops,
      lateClock,
    );
    const lateYield = late.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const coveredYield =
      overridden.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(lateYield).toBeGreaterThan(0);
    expect(coveredYield).toBeGreaterThan(lateYield);
    expect(CONTRACT_GATED_CROPS.has('sugar_beet')).toBe(true);
  });

  test('failed stands require the replant flag and price the rescue', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-replant' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const needsSeed = 33500 * base.acres;
    const failed: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SEED-CORN',
          productId: 'seed-corn',
          quantity: needsSeed * 2,
          unit: 'seeds',
          valueCents: 100_000,
        },
      ],
      fields: [
        {
          ...base,
          cropStand: {
            ...matureStand('corn', 200, 'bu'),
            stage: 'failed' as const,
          },
        },
      ],
    };
    const gated = createPlantingWorkOrder(
      failed,
      { fieldId: base.id, cropId: 'corn', seedUnits: 33500 * base.acres },
      { catalog, seed: 'chunk-a-replant' },
    );
    expect(gated.code).toBe('REPLANT_REQUIRED');
    expect(
      (gated.data as { replant?: { feasible?: boolean } })?.replant,
    ).toBeDefined();
    const rescue = createPlantingWorkOrder(
      failed,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: 33500 * base.acres,
        replant: true,
      },
      { catalog, seed: 'chunk-a-replant' },
    );
    expect(['OK', 'QUEUED']).toContain(rescue.code);
  });

  test('over-fed malting barley fails spec and settles as feed', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-malting' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const clock = { ...run.state.clock, day: 250 };
    const fieldBase: FarmState['fields'][number] = base;
    /** Harvest barley. */
    async function harvestBarley(nitrogenRateLbAc: number) {
      const planted = applyCropWorkOrderCompletion(
        { ...run.state, clock: { ...clock, day: 100 } },
        plantOrder(fieldBase, 'barley', 90 * acres, 'lb/ac'),
        catalog.crops,
        { ...clock, day: 100 },
      );
      const field = planted.fields[0];
      if (field === undefined) throw new Error('no field');
      const fed: FarmState = {
        ...planted,
        fields: [
          {
            ...field,
            cropStand: { ...matureStand('barley', 95, 'bu'), yieldUnit: 'bu' },
            proteinInputs: {
              nitrogenRateLbAc,
              nitrogenTiming: 'top_dress' as const,
              soilNSupplyLbAc: 20,
            },
          },
        ],
      };
      const harvested = applyCropWorkOrderCompletion(
        fed,
        {
          ...plantOrder(fieldBase, 'barley', 1, 'lb/ac'),
          id: `WO-BARLEY-${nitrogenRateLbAc}`,
          operation: 'harvest',
          effectData: { kind: 'harvest_crop', cropId: 'barley' },
        },
        catalog.crops,
        clock,
        undefined,
        `chunk-a-barley-${nitrogenRateLbAc}`,
      );
      return harvested.inventory.at(-1);
    }
    const fitLot = await harvestBarley(40);
    const fatLot = await harvestBarley(220);
    expect(fitLot?.grade).toBe('malting');
    expect(fatLot?.grade).not.toBe('malting');
    expect(fatLot?.valueCents ?? 0).toBeLessThan(fitLot?.valueCents ?? 0);
  });
});

// @lat: [[unit-engine#Engine unit tests#soil ceilings per crop and guide surfacing]]
describe('soil ceilings per crop and guide surfacing', () => {
  test('C-soil ceilings sit below A+ for corn, potato and beets; unknown stays neutral', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-soil-per-crop' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = { ...run.state.clock, day: 121 };
    const cases = [
      { cropId: 'corn', seedUnits: 33500 * base.acres, seedUnit: 'seeds/ac' },
      { cropId: 'potato', seedUnits: 2200 * base.acres, seedUnit: 'lb/ac' },
      {
        cropId: 'sugar_beet',
        seedUnits: 55000 * base.acres,
        seedUnit: 'seeds/ac',
      },
    ] as const;
    for (const entry of cases) {
      const plantedRich = applyCropWorkOrderCompletion(
        {
          ...run.state,
          clock,
          fields: [{ ...base, soilClass: 'A+' }],
        },
        plantOrder(base, entry.cropId, entry.seedUnits, entry.seedUnit),
        catalog.crops,
        clock,
      );
      const plantedPoor = applyCropWorkOrderCompletion(
        {
          ...run.state,
          clock,
          fields: [{ ...base, soilClass: 'C' }],
        },
        plantOrder(base, entry.cropId, entry.seedUnits, entry.seedUnit),
        catalog.crops,
        clock,
      );
      const richYield =
        plantedRich.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
      const poorYield =
        plantedPoor.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
      expect(richYield).toBeGreaterThan(poorYield);
      expect(plantedPoor.fields[0]?.soilCeiling?.ceilingMult ?? 1).toBeLessThan(
        plantedRich.fields[0]?.soilCeiling?.ceilingMult ?? 1,
      );
    }
    expect(soilClassYieldMultiplier('mystery')).toBe(1);
    expect(soilClassYieldMultiplier(undefined)).toBe(1);
    expect(soilClassYieldTableProvenance().evidenceStatus).toBe('provisional');
  });

  test('get_soil_report surfaces the applied multiplier and provenance', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-soil-report' });
    const tool = findTool('get_soil_report');
    if (tool === undefined) throw new Error('missing get_soil_report');
    for (const soilClass of ['A+', 'C'] as const) {
      const first = run.state.fields[0];
      if (first === undefined) throw new Error('missing field');
      const state: FarmState = {
        ...run.state,
        fields: [{ ...first, soilClass }],
      };
      const res = tool.invoke(
        state,
        { fieldId: state.fields[0]?.id },
        { catalog, seed: 'chunk-a-soil-report' },
      );
      expect(res.code).toBe('OK');
      const row = (res.data as Array<{ soilClassYieldMultiplier: number }>)[0];
      expect(row?.soilClassYieldMultiplier).toBe(
        soilClassYieldMultiplier(soilClass),
      );
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#lime legacy warning and stale drag]]
describe('lime legacy warning and stale drag', () => {
  test('missing spreader is refused before any lime is committed', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-lime-legacy' });
    let state = run.state;
    state = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'lime-legacy',
          productId: 'lime',
          quantity: 500,
          unit: 't',
          valueCents: 100_000,
        },
      ],
    };
    const applied = createLimeWorkOrder(
      state,
      { fieldId: state.fields[0]?.id, tonsPerAcre: 2 },
      { catalog, seed: 'chunk-a-lime-legacy' },
    );
    expect(applied.code).toBe('LIME_SPREADER_REQUIRED');
    expect(applied.state).toBe(state);
    expect((applied.data as { enablingTool?: string }).enablingTool).toBe(
      'buy_machine',
    );
  });

  test('lime three seasons old without re-test stays stale and keeps drag', async () => {
    expect(LIME_STALE_SEASONS).toBe(3);
    const stale = limeStaleStatus({
      status: 'incorporated',
      appliedYearIndex: 0,
      appliedDay: 100,
      clockYearIndex: 3,
      clockDay: 100,
    });
    expect(stale.stale).toBe(true);
    expect(stale.ceilingDragRetained).toBe(true);
    expect(stale.seasonsSinceApplication).toBe(3);
    const fresh = limeStaleStatus({
      status: 'incorporated',
      appliedYearIndex: 0,
      appliedDay: 100,
      lastSoilTestYearIndex: 2,
      lastSoilTestDay: 120,
      clockYearIndex: 3,
      clockDay: 100,
    });
    expect(fresh.stale).toBe(false);
    expect(fresh.ceilingDragRetained).toBe(false);
    // get_soil_report surfaces the same stale lifecycle for audit.
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-lime-stale-report' });
    const tool = findTool('get_soil_report');
    if (tool === undefined) throw new Error('missing get_soil_report');
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 3, day: 100 },
      fields: [
        {
          ...base,
          lime: {
            status: 'incorporated',
            appliedYearIndex: 0,
            appliedDay: 100,
          },
        },
      ],
    };
    const res = tool.invoke(
      state,
      { fieldId: base.id },
      { catalog, seed: 'chunk-a-lime-stale-report' },
    );
    expect(res.code).toBe('OK');
    const row = (
      res.data as Array<{
        lime: { stale: boolean; ceilingDragRetained: boolean };
      }>
    )[0];
    expect(row?.lime.stale).toBe(true);
    expect(row?.lime.ceilingDragRetained).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#full mulch-till-plant-roll sequence single-use]]
describe('full mulch-till-plant-roll sequence single-use', () => {
  test('mulch→till→plant→roll-in-window earns both legs exactly once', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-bonus-full' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    let state = run.state;
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'mulch', 'WO-M-FULL'),
      { ...state.clock, day: 90 },
    );
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'till', 'WO-T-FULL'),
      { ...state.clock, day: 100 },
    );
    const plantClock = { ...state.clock, day: 121 };
    const planted = applyCropWorkOrderCompletion(
      { ...state, clock: plantClock },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      plantClock,
    );
    expect(planted.fields[0]?.establishmentBonusPct).toBe(0.025);
    const before = planted.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const rolled = applyFieldOperationCompletion(
      planted,
      fieldOp(base, 'roll', 'WO-R-FULL'),
      { ...plantClock, day: 123 },
    );
    expect(rolled.fields[0]?.establishmentBonusPct).toBe(0.05);
    const after = rolled.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(after).toBeGreaterThan(before);
    // Second in-window pass settles residue but cannot double-dip the leg.
    const rolledTwice = applyFieldOperationCompletion(
      rolled,
      fieldOp(base, 'roll', 'WO-R-FULL-2'),
      { ...plantClock, day: 124 },
    );
    expect(rolledTwice.fields[0]?.establishmentBonusPct).toBe(0.05);
    expect(rolledTwice.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0).toBe(
      after,
    );
  });

  test('wrong order and out-of-window roll earn nothing', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-bonus-miss' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    let state = run.state;
    // Till before mulch: wrong order for the first leg.
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'till', 'WO-T-MISS'),
      { ...state.clock, day: 100 },
    );
    state = applyFieldOperationCompletion(
      state,
      fieldOp(base, 'mulch', 'WO-M-MISS'),
      { ...state.clock, day: 105 },
    );
    const plantClock = { ...state.clock, day: 121 };
    const planted = applyCropWorkOrderCompletion(
      { ...state, clock: plantClock },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalog.crops,
      plantClock,
    );
    expect(planted.fields[0]?.establishmentBonusPct ?? 0).toBe(0);
    const late = applyFieldOperationCompletion(
      planted,
      fieldOp(base, 'roll', 'WO-R-MISS'),
      { ...plantClock, day: 200 },
    );
    expect(late.fields[0]?.establishmentBonusPct ?? 0).toBe(0);
    expect(late.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0).toBe(
      planted.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#compaction wiring through plant physics]]
describe('compaction wiring through plant physics', () => {
  test('heavy implement on saturated soil compacts more; lanes confine it', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-compact-plant' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const clock = { ...run.state.clock, day: 121 };
    const saturated: FarmState = {
      ...run.state,
      clock,
      fields: [
        { ...base, soil: { ...base.soil, saturation: 0.9 }, compaction: 0 },
      ],
    };
    const heavy = applyCropWorkOrderCompletion(
      saturated,
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac', {
        implementWeightKg: 8000,
        tyrePressureKpa: 180,
        saturation: 0.9,
      }),
      catalog.crops,
      clock,
    );
    const light = applyCropWorkOrderCompletion(
      saturated,
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac', {
        implementWeightKg: 2500,
        tyrePressureKpa: 100,
        saturation: 0.9,
      }),
      catalog.crops,
      clock,
    );
    const laned = applyCropWorkOrderCompletion(
      saturated,
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac', {
        implementWeightKg: 8000,
        tyrePressureKpa: 180,
        trafficLaneId: 'tramline-a',
        saturation: 0.9,
      }),
      catalog.crops,
      clock,
    );
    expect(heavy.fields[0]?.compaction ?? 0).toBeGreaterThan(
      light.fields[0]?.compaction ?? 0,
    );
    expect(laned.fields[0]?.compaction ?? 0).toBeLessThan(
      heavy.fields[0]?.compaction ?? 0,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#contract fallback and final-planting void]]
describe('contract fallback and final-planting void', () => {
  test('gated crops without a contract settle at the visible 0.8x fallback', async () => {
    expect(CONTRACT_FALLBACK_FACTOR).toBe(0.8);
    expect(contractSettlementMode('potato', false)).toBe('spot_fallback');
    expect(contractSettlementMode('potato', true)).toBe('contract');
    const catalogBundle = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-contract-pin' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const fieldBase: FarmState['fields'][number] = base;
    const clock = { ...run.state.clock, day: 250 };
    /** Harvest potato. */
    async function harvestPotato(withContract: boolean) {
      const planted = applyCropWorkOrderCompletion(
        { ...run.state, clock: { ...clock, day: 110 } },
        plantOrder(fieldBase, 'potato', 2200 * fieldBase.acres, 'lb/ac'),
        catalogBundle.crops,
        { ...clock, day: 110 },
      );
      const field = planted.fields[0];
      if (field === undefined) throw new Error('no field');
      const market = planted.market;
      const state: FarmState = {
        ...planted,
        fields: [
          {
            ...field,
            cropStand: {
              ...matureStand('potato', 500, 'cwt'),
              yieldUnit: 'cwt',
            },
          },
        ],
        ...(withContract && market !== undefined
          ? {
              market: {
                ...market,
                contracts: [
                  {
                    id: 'C-POTATO',
                    cropId: 'potato',
                    buyer: 'coop',
                    quantity: 1000,
                    unit: 'cwt',
                    priceCentsPerUnit: 1000,
                    deliveryYearIndex: 0,
                    deliveryDay: 260,
                    status: 'open' as const,
                    deliveredQuantity: 0,
                    shortfallQuantity: 0,
                    settlementCents: null,
                  },
                ],
              },
            }
          : {}),
      };
      const harvested = applyCropWorkOrderCompletion(
        state,
        {
          ...plantOrder(fieldBase, 'potato', 1, 'lb/ac'),
          id: `WO-POT-${withContract ? 'c' : 's'}-pin`,
          operation: 'harvest',
          effectData: { kind: 'harvest_crop', cropId: 'potato' },
        },
        catalogBundle.crops,
        clock,
        undefined,
        `chunk-a-pot-pin-${withContract ? 'c' : 's'}`,
      );
      return harvested.inventory.at(-1);
    }
    const spot = await harvestPotato(false);
    const contracted = await harvestPotato(true);
    expect(spot?.valueCents ?? 0).toBeGreaterThan(0);
    expect(contracted?.valueCents ?? 0).toBeGreaterThan(spot?.valueCents ?? 0);
    expect((spot?.valueCents ?? 0) / (contracted?.valueCents ?? 1)).toBeCloseTo(
      0.8,
      1,
    );
  });

  test('post-deadline planting without override voids coverage at 0.7x', async () => {
    const finalDay = FINAL_PLANTING_DAYS['corn'];
    if (finalDay === undefined) throw new Error('no final date for corn');
    const lateJanDay = finalDay + 10;
    expect(FINAL_PLANTING_VOID_FACTOR).toBe(0.7);
    expect(finalPlantingCoverage('corn', lateJanDay)).toBe('void_uninsured');
    expect(finalPlantingCoverage('corn', lateJanDay, true)).toBe('covered');
    expect(finalPlantingCoverage('corn', finalDay)).toBe('covered');
    const catalogBundle = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-final-pin' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const lateClock = {
      ...run.state.clock,
      day: runDayFromJanDayOfYear(lateJanDay),
    };
    const late = applyCropWorkOrderCompletion(
      { ...run.state, clock: lateClock },
      plantOrder(base, 'corn', 33500 * base.acres, 'seeds/ac'),
      catalogBundle.crops,
      lateClock,
    );
    const covered = applyCropWorkOrderCompletion(
      { ...run.state, clock: lateClock },
      plantOrder(base, 'corn', 33500 * base.acres, 'seeds/ac', {
        finalPlantingOverride: true,
      }),
      catalogBundle.crops,
      lateClock,
    );
    const lateYield = late.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const coveredYield =
      covered.fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(lateYield).toBeGreaterThan(0);
    expect(coveredYield).toBeGreaterThan(lateYield);
  });
});

// @lat: [[unit-engine#Engine unit tests#planter dig-check and malting protein audit]]
describe('planter dig-check and malting protein audit', () => {
  test('first-pass dig check catches plate, meter, down-force and tender errors', () => {
    const dirty = evaluateVerificationCheck({
      checkKind: 'dig_check',
      machineCondition: 90,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 100,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
        planterDepthIn: 2,
        seedPlateId: 'soybean-plate',
        meterSetting: 'soybean-meter',
        downForcePsi: 200,
        tenderCleanoutVerified: false,
      },
      workerSkill: 1,
    });
    expect(dirty.finding).toBe('ISSUE_FOUND');
    expect(dirty.reasons).toContain('plate_mismatch');
    expect(dirty.reasons).toContain('meter_mismatch');
    const clean = evaluateVerificationCheck({
      checkKind: 'dig_check',
      machineCondition: 90,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 100,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
        planterDepthIn: 2,
        seedPlateId: 'corn-plate',
        downForcePsi: 90,
        tenderCleanoutVerified: true,
      },
      workerSkill: 1,
      loggedActions: ['plant'],
    });
    expect(clean.finding).toBe('PASS');
  });

  test('over-fed malting barley settles as feed with protein on the lot', async () => {
    const catalogBundle = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-malting-protein' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const fieldBase: FarmState['fields'][number] = base;
    const acres = fieldBase.acres;
    const clock = { ...run.state.clock, day: 250 };
    /** Harvest barley. */
    async function harvestBarley(nitrogenRateLbAc: number) {
      const planted = applyCropWorkOrderCompletion(
        { ...run.state, clock: { ...clock, day: 100 } },
        plantOrder(fieldBase, 'barley', 90 * acres, 'lb/ac'),
        catalogBundle.crops,
        { ...clock, day: 100 },
      );
      const field = planted.fields[0];
      if (field === undefined) throw new Error('no field');
      const fed: FarmState = {
        ...planted,
        fields: [
          {
            ...field,
            cropStand: { ...matureStand('barley', 95, 'bu'), yieldUnit: 'bu' },
            proteinInputs: {
              nitrogenRateLbAc,
              nitrogenTiming: 'top_dress' as const,
              soilNSupplyLbAc: 20,
            },
          },
        ],
      };
      const harvested = applyCropWorkOrderCompletion(
        fed,
        {
          ...plantOrder(fieldBase, 'barley', 1, 'lb/ac'),
          id: `WO-MALT-P-${nitrogenRateLbAc}`,
          operation: 'harvest',
          effectData: { kind: 'harvest_crop', cropId: 'barley' },
        },
        catalogBundle.crops,
        clock,
        undefined,
        `chunk-a-malt-p-${nitrogenRateLbAc}`,
      );
      return harvested.inventory.at(-1);
    }
    const fitLot = await harvestBarley(40);
    const fatLot = await harvestBarley(220);
    expect(fitLot?.grade).toBe('malting');
    expect(fatLot?.grade).not.toBe('malting');
    expect(fitLot?.harvestReport?.proteinPct).toBeDefined();
    expect(fatLot?.harvestReport?.proteinPct).toBeGreaterThan(
      fitLot?.harvestReport?.proteinPct ?? 0,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CONTRACT_FALLBACK_FACTOR).not.toBeAny();
expectTypeOf(CONTRACT_GATED_CROPS).not.toBeAny();
expectTypeOf(FINAL_PLANTING_DAYS).not.toBeAny();
expectTypeOf(FINAL_PLANTING_VOID_FACTOR).not.toBeAny();
expectTypeOf(LIME_STALE_SEASONS).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyFieldOperationCompletion).not.toBeAny();
expectTypeOf(contractSettlementMode).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createLimeWorkOrder).not.toBeAny();
expectTypeOf(createPlantingWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(downForceEstablishmentFactor).not.toBeAny();
expectTypeOf(evaluateVerificationCheck).not.toBeAny();
expectTypeOf(finalPlantingCoverage).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(isPastFinalPlanting).not.toBeAny();
expectTypeOf(limeStaleStatus).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(plateMeterEstablishmentFactor).not.toBeAny();
expectTypeOf(seedLotEstablishmentFactor).not.toBeAny();
expectTypeOf(soilClassYieldMultiplier).not.toBeAny();
expectTypeOf(soilClassYieldTableProvenance).not.toBeAny();
expectTypeOf(stoneBruiseDockagePct).not.toBeAny();
