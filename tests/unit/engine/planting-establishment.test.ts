/** Planting establishment: named seed lots, planter setup, down-force, final planting and contract decisions. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runDayFromJanDayOfYear } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  applyCropWorkOrderCompletion,
  seedLotEstablishmentFactor,
} from '../../../src/farmbench/engine/crop-completion.ts';
import { plantingSeedbedFactor } from '../../../src/farmbench/engine/crop-interventions.ts';

import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  deliverDueInputOrders,
  relicenseSeedLot,
} from '../../../src/farmbench/engine/input-market.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  contractSettlementMode,
  FINAL_PLANTING_DAYS,
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { evaluateVerificationCheck } from '../../../src/farmbench/engine/verification.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

const catalog = await loadCatalogBundle();

const BOUND_PLANTER = {
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
};

function withPlanter(state: FarmState): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === BOUND_PLANTER.machineId
          ? { ...machine, attachmentId: 'planter_8row' }
          : machine,
      ),
    },
  };
}

/** Trusted supplier: the availability gate fills every ordered seed unit. */
function trustedSupplier(state: FarmState): FarmState {
  return {
    ...state,
    reputation: {
      ...(state.reputation ?? { counterparties: {} }),
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        input_supplier: {
          score: 100,
          defaults: 0,
          violations: 0,
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
          lastReason: 'trusted supplier fixture',
        },
      },
    },
  };
}

/** Invoke. */
function invoke(name: string, state: FarmState, args: unknown, seed: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed });
}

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
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: 400,
      phosphorusKgHa: 120,
      potassiumKgHa: 500,
    },
  };
}

/** Order seed for next-day delivery and return the delivered inventory lot. */
async function orderedSeedLot(
  state: FarmState,
  seed: string,
  args: Record<string, unknown>,
) {
  const ordered = invoke('order_input', trustedSupplier(state), args, seed);
  expect(ordered.code).toBe('OK');
  const scheduled = ordered.state.scheduled.at(-1);
  if (scheduled?.dueDay === undefined || scheduled.dueYearIndex === undefined) {
    throw new Error('missing delivery schedule');
  }
  const morning: FarmState = {
    ...ordered.state,
    clock: {
      ...ordered.state.clock,
      yearIndex: scheduled.dueYearIndex,
      day: scheduled.dueDay,
      phase: 'morning',
    },
  };
  const delivered = deliverDueInputOrders(morning);
  const lot = delivered.inventory.find(
    (candidate) => candidate.id === scheduled.inventoryLotId,
  );
  if (lot === undefined) throw new Error('seed lot was not delivered');
  return { state: delivered, lot, ordered };
}

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

// @lat: [[unit-engine#Engine unit tests#seed-lot identity at order time]]
describe('seed-lot identity at order time', () => {
  test('order_input mints a named certified lot carried through delivery', async () => {
    const run = await createRun({ seed: 'chunk-a-lot-cert' });
    const { lot } = await orderedSeedLot(run.state, run.seed, {
      product: 'seed-corn',
      quantity: 1000,
    });
    expect(lot.productId).toBe('seed-corn');
    expect(lot.seedLot?.lotKey).toBe(lot.id);
    expect(lot.seedLot?.certified).toBe(true);
    expect(lot.seedLot?.germinationPct).toBe(92);
    expect(lot.seedLot?.vigor).toBe(0.92);
    expect(lot.seedLot?.purity).toBe(0.99);
    expect(lot.seedLot?.storageCondition).toBe('climate_controlled');
    expect(lot.seedLot?.harvestYear).toBe(run.state.clock.yearIndex);
    // Certified dealer seed ships with a germination test on the tag.
    expect(lot.seedLot?.germTestYearIndex).toBeDefined();
  });

  test('farm-saved seed mints an uncertified lot at cleaning cost', async () => {
    const run = await createRun({ seed: 'chunk-a-lot-saved' });
    const { lot, state } = await orderedSeedLot(run.state, run.seed, {
      product: 'seed-corn',
      quantity: 1000,
      savedSeed: true,
      germinationPct: 70,
    });
    expect(lot.seedLot?.certified).toBe(false);
    expect(lot.seedLot?.germinationPct).toBe(70);
    expect(lot.seedLot?.storageCondition).toBe('ambient_shed');
    // No germination test stamped: the 0.8 bin-run factor applies downstream.
    expect(lot.seedLot?.germTestYearIndex).toBeUndefined();
    const certified = await orderedSeedLot(state, run.seed, {
      product: 'seed-corn',
      quantity: 1000,
    });
    expect(lot.valueCents).toBeLessThan(certified.lot.valueCents);
  });

  test('out-of-range seed-lot options are rejected', async () => {
    const run = await createRun({ seed: 'chunk-a-lot-bad' });
    const bad = invoke(
      'order_input',
      run.state,
      {
        product: 'seed-corn',
        quantity: 100,
        germinationPct: 200,
      },
      run.seed,
    );
    expect(bad.code).toBe('VALIDATION_ERROR');
  });

  test('planting consumes the named lot, not provisional seed', async () => {
    const run = await createRun({ seed: 'chunk-a-lot-consume' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const need = Math.ceil(33500 * base.acres);
    const { state, lot } = await orderedSeedLot(run.state, run.seed, {
      product: 'seed-corn',
      quantity: need,
    });
    const planted = invoke(
      'plant_field',
      withPlanter({
        ...state,
        clock: clockOn(state.clock.yearIndex, 121, state.clock.phase),
      }),
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: lot.id,
        tenderCleanoutVerified: true,
        ...BOUND_PLANTER,
      },
      run.seed,
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    expect((planted.data as { seedSource: string }).seedSource).toBe(
      'inventory',
    );
    expect(
      planted.state.inventory.find((candidate) => candidate.id === lot.id),
    ).toBeUndefined();
  });
});

// @lat: [[unit-engine#Engine unit tests#farm-saved seed and trait licence]]
describe('farm-saved seed and trait licence', () => {
  test('untested bin-run seed warns but stays committable; tested seed is quiet', async () => {
    const run = await createRun({ seed: 'chunk-a-germ' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = clockOn(
      run.state.clock.yearIndex,
      121,
      run.state.clock.phase,
    );
    const binFactor = seedLotEstablishmentFactor(
      {
        lotKey: 'bin-run',
        germinationPct: 70,
        vigor: 0.8,
        purity: 0.95,
        storageCondition: 'ambient_shed',
        certified: false,
        harvestYear: clock.yearIndex - 1,
      },
      clock,
    );
    const testedFactor = seedLotEstablishmentFactor(
      {
        lotKey: 'tested-saved',
        germinationPct: 88,
        vigor: 0.9,
        purity: 0.98,
        storageCondition: 'ambient_shed',
        certified: false,
        harvestYear: clock.yearIndex,
        germTestYearIndex: clock.yearIndex,
        germTestDay: clock.day,
      },
      clock,
    );
    expect(binFactor).toBeLessThan(testedFactor);

    const need = Math.ceil(33500 * base.acres);
    const bin: FarmState = withPlanter({
      ...run.state,
      clock,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-BIN-RUN',
          productId: 'seed-corn',
          quantity: need,
          unit: 'seeds',
          valueCents: 1000,
          seedLot: { lotKey: 'bin-run', certified: false },
        },
      ],
    });
    const warned = createPlantingWorkOrder(
      bin,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: 'L-BIN-RUN',
        ...BOUND_PLANTER,
      },
      { catalog, seed: 'chunk-a-germ' },
    );
    expect(['OK', 'QUEUED']).toContain(warned.code);
    const warnings = (warned.data as { warnings?: string[] }).warnings ?? [];
    expect(
      warnings.some((warning) => warning.startsWith('untested_saved_seed')),
    ).toBe(true);
  });

  test('saved patented-trait seed is blocked with LICENSE_REQUIRED', async () => {
    const run = await createRun({ seed: 'chunk-a-trait' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const need = Math.ceil(33500 * base.acres);
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-TRAIT-SAVED',
          productId: 'seed-corn',
          quantity: need,
          unit: 'seeds',
          valueCents: 1000,
          seedLot: {
            lotKey: 'saved-trait',
            certified: false,
            traitLicensed: false,
          },
        },
      ],
    };
    const direct = createPlantingWorkOrder(
      state,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: 'L-TRAIT-SAVED',
      },
      { catalog, seed: 'chunk-a-trait' },
    );
    expect(direct.code).toBe('LICENSE_REQUIRED');
    const viaDispatcher = invoke(
      'plant_field',
      state,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: 'L-TRAIT-SAVED',
      },
      run.seed,
    );
    expect(viaDispatcher.code).toBe('LICENSE_REQUIRED');
  });
});

// @lat: [[unit-engine#Engine unit tests#plate/meter and tender validation]]
describe('plate/meter and tender validation', () => {
  test('mismatched plate/meter warn and stay committable; matched setup is quiet', async () => {
    const run = await createRun({ seed: 'chunk-a-plate-warn' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const need = Math.ceil(33500 * base.acres);
    const args = {
      fieldId: base.id,
      cropId: 'corn',
      seedUnits: need,
      ...BOUND_PLANTER,
    };
    const seeded: FarmState = withPlanter({
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SEED-CORN',
          productId: 'seed-corn',
          quantity: need * 2,
          unit: 'seeds',
          valueCents: 100_000,
        },
      ],
    });
    const bad = createPlantingWorkOrder(
      seeded,
      {
        ...args,
        seedPlateId: 'soybean-plate-1200',
        meterSetting: 'soybean-meter',
        tenderCleanoutVerified: false,
      },
      { catalog, seed: 'chunk-a-plate-warn' },
    );
    expect(['OK', 'QUEUED']).toContain(bad.code);
    const warnings = (bad.data as { warnings?: string[] }).warnings ?? [];
    expect(
      warnings.some((warning) => warning.startsWith('plate_mismatch')),
    ).toBe(true);
    expect(
      warnings.some((warning) => warning.startsWith('meter_mismatch')),
    ).toBe(true);
    expect(warnings).toContain('tender_not_cleaned:contamination_risk');

    const good = createPlantingWorkOrder(
      seeded,
      {
        ...args,
        seedPlateId: 'corn-plate-3600',
        meterSetting: 'corn-meter',
        tenderCleanoutVerified: true,
      },
      { catalog, seed: 'chunk-a-plate-warn' },
    );
    const goodWarnings = (good.data as { warnings?: string[] }).warnings ?? [];
    expect(
      goodWarnings.some(
        (warning) =>
          warning.startsWith('plate_mismatch') ||
          warning.startsWith('meter_mismatch'),
      ),
    ).toBe(false);

    const unverified = createPlantingWorkOrder(seeded, args, {
      catalog,
      seed: 'chunk-a-plate-warn',
    });
    const unverifiedWarnings =
      (unverified.data as { warnings?: string[] }).warnings ?? [];
    expect(unverifiedWarnings).toContain('tender_unverified:verify_cleanout');
  });

  test('first-pass dig check catches plate, tender and down-force errors', () => {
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
    expect(dirty.reasons).toContain('down_force_out_of_band');
    expect(dirty.reasons).toContain('tender_not_verified');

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
});

// @lat: [[unit-engine#Engine unit tests#down-force emergence through the seedbed factor]]
describe('down-force emergence through the seedbed factor', () => {
  test('wrong depth plus wrong down-force on wet soil loses emergence', () => {
    const seedbed = (extra: Record<string, unknown>, saturation?: number) =>
      plantingSeedbedFactor({
        cropId: 'corn',
        acres: 40,
        effectData: {
          kind: 'plant_crop',
          cropId: 'corn',
          seedUnits: 33500 * 40,
          seedUnit: 'seeds/ac',
          populationFactor: 1,
          ...extra,
        },
        ...(saturation === undefined ? {} : { saturation }),
      });
    const correct = seedbed({ planterDepthIn: 2, downForcePsi: 90 }, 0.5);
    const soggyHeavy = seedbed({ planterDepthIn: 4, downForcePsi: 200 }, 0.9);
    expect(soggyHeavy).toBeLessThan(correct);
    // In-band down-force on fit soil costs nothing beyond depth.
    const depthOnly = seedbed({ planterDepthIn: 2 });
    expect(correct).toBe(depthOnly);
    expect(soggyHeavy).toBeGreaterThanOrEqual(0);
    expect(soggyHeavy).toBeLessThanOrEqual(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#final-planting and contract decisions]]
describe('final-planting and contract decisions', () => {
  test('post-deadline corn without override voids coverage; override restores it', async () => {
    const finalDay = FINAL_PLANTING_DAYS['corn'];
    if (finalDay === undefined) throw new Error('no final date for corn');
    const lateJanDay = finalDay + 10;
    expect(finalPlantingCoverage('corn', lateJanDay)).toBe('void_uninsured');
    expect(finalPlantingCoverage('corn', lateJanDay, true)).toBe('covered');
    expect(finalPlantingCoverage('corn', finalDay)).toBe('covered');
    expect(finalPlantingCoverage('corn', 121)).toBe('covered');
    expect(finalPlantingCoverage('mystery_crop', 200)).toBe(
      'no_deadline_priced',
    );
    expect(FINAL_PLANTING_VOID_FACTOR).toBe(0.7);

    const catalogBundle = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-final-decision' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const acres = base.acres;
    const lateClock = {
      ...run.state.clock,
      day: runDayFromJanDayOfYear(lateJanDay),
    };
    const late = applyCropWorkOrderCompletion(
      { ...run.state, clock: lateClock },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac'),
      catalogBundle.crops,
      lateClock,
    );
    const covered = applyCropWorkOrderCompletion(
      { ...run.state, clock: lateClock },
      plantOrder(base, 'corn', 33500 * acres, 'seeds/ac', {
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

  test('contract-gated crops keep the priced spot fallback; contracts restore full value', async () => {
    expect(contractSettlementMode('potato', false)).toBe('spot_fallback');
    expect(contractSettlementMode('potato', true)).toBe('contract');
    expect(contractSettlementMode('corn', false)).toBe('contract');
    expect(CONTRACT_FALLBACK_FACTOR).toBe(0.8);

    const catalogBundle = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-contract-spot' });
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
      if (withContract && market === undefined) {
        throw new Error('missing market');
      }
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
          id: `WO-POT-${withContract ? 'contract' : 'spot'}`,
          operation: 'harvest',
          effectData: { kind: 'harvest_crop', cropId: 'potato' },
        },
        catalogBundle.crops,
        clock,
        undefined,
        `chunk-a-pot-${withContract ? 'c' : 's'}`,
      );
      return harvested.inventory.at(-1);
    }
    const spot = await harvestPotato(false);
    const contracted = await harvestPotato(true);
    expect(spot).toBeDefined();
    expect(contracted).toBeDefined();
    expect(spot?.valueCents ?? 0).toBeGreaterThan(0);
    expect(contracted?.valueCents ?? 0).toBeGreaterThan(spot?.valueCents ?? 0);
    // Same stand, same quantity: the totals ratio is the 0.8× spot fallback.
    expect(spot?.quantity).toBe(contracted?.quantity);
    expect((spot?.valueCents ?? 0) / (contracted?.valueCents ?? 1)).toBeCloseTo(
      0.8,
      1,
    );
  });

  test('over-fed malting barley settles as feed with protein on the lot', async () => {
    const catalogBundle = await loadCatalogBundle();
    const run = await createRun({ seed: 'chunk-a-malting-audit' });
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
          id: `WO-MALT-${nitrogenRateLbAc}`,
          operation: 'harvest',
          effectData: { kind: 'harvest_crop', cropId: 'barley' },
        },
        catalogBundle.crops,
        clock,
        undefined,
        `chunk-a-malt-${nitrogenRateLbAc}`,
      );
      return harvested.inventory.at(-1);
    }
    const fitLot = await harvestBarley(40);
    const fatLot = await harvestBarley(220);
    expect(fitLot?.grade).toBe('malting');
    expect(fatLot?.grade).not.toBe('malting');
    expect(fatLot?.valueCents ?? 0).toBeLessThan(fitLot?.valueCents ?? 0);
    // The protein input rides the lot harvest report for audit.
    expect(fitLot?.harvestReport?.proteinPct).toBeDefined();
    expect(fatLot?.harvestReport?.proteinPct).toBeGreaterThan(
      fitLot?.harvestReport?.proteinPct ?? 0,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#dispatcher: late bin-run vs early tested planting]]
describe('dispatcher: late bin-run vs early tested planting', () => {
  test('late planting with bin-run seed degrades against early tested seed', async () => {
    const run = await createRun({ seed: 'chunk-a-dispatch-compare' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const need = Math.ceil(33500 * base.acres);
    // Certified tested lot and untested bin-run lot, both ordered and delivered.
    const certified = await orderedSeedLot(run.state, run.seed, {
      product: 'seed-corn',
      quantity: need,
    });
    const binRun = await orderedSeedLot(certified.state, run.seed, {
      product: 'seed-corn',
      quantity: need,
      savedSeed: true,
      germinationPct: 65,
      vigor: 0.7,
      purity: 0.9,
      storageCondition: 'uncontrolled',
    });
    const stocked = binRun.state;
    const certifiedLot = stocked.inventory.find(
      (candidate) => candidate.id === certified.lot.id,
    );
    const binLot = stocked.inventory.find(
      (candidate) => candidate.id === binRun.lot.id,
    );
    if (certifiedLot === undefined || binLot === undefined) {
      throw new Error('seed lots missing');
    }

    const early = invoke(
      'plant_field',
      {
        ...stocked,
        clock: { ...stocked.clock, day: 121 },
      },
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: certifiedLot.id,
        seedPlateId: 'corn-plate-3600',
        tenderCleanoutVerified: true,
      },
      run.seed,
    );
    expect(['OK', 'QUEUED']).toContain(early.code);

    const unlicensed = invoke(
      'plant_field',
      {
        ...stocked,
        clock: { ...stocked.clock, day: 160 },
      },
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: binLot.id,
        seedPlateId: 'soybean-plate',
        tenderCleanoutVerified: false,
      },
      run.seed,
    );
    expect(unlicensed.code).toBe('LICENSE_REQUIRED');
    const relicensedIndex = stocked.inventory.findIndex(
      (candidate) => candidate.id === binLot.id,
    );
    const relicensedInventory = [...stocked.inventory];
    const relicensedLot = relicensedInventory[relicensedIndex];
    if (relicensedLot?.seedLot === undefined) {
      throw new Error('missing seed lot');
    }
    relicensedInventory[relicensedIndex] = {
      ...relicensedLot,
      seedLot: relicenseSeedLot(relicensedLot.seedLot),
    };
    const late = invoke(
      'plant_field',
      withPlanter({
        ...stocked,
        inventory: relicensedInventory,
        clock: { ...stocked.clock, day: 160 },
      }),
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: binLot.id,
        seedPlateId: 'soybean-plate',
        tenderCleanoutVerified: false,
        ...BOUND_PLANTER,
      },
      run.seed,
    );
    expect(['OK', 'QUEUED']).toContain(late.code);
    const lateWarnings = (late.data as { warnings?: string[] }).warnings ?? [];
    expect(
      lateWarnings.some((lateWarning) =>
        lateWarning.startsWith('past_final_planting'),
      ),
    ).toBe(true);
    expect(
      lateWarnings.some((lateWarning) =>
        lateWarning.startsWith('untested_saved_seed'),
      ),
    ).toBe(true);

    const earlyOrder = early.state.workOrders.at(-1);
    const lateOrder = late.state.workOrders.at(-1);
    if (earlyOrder === undefined || lateOrder === undefined) {
      throw new Error('planting orders missing');
    }
    const earlyYield =
      applyCropWorkOrderCompletion(
        { ...stocked, clock: { ...stocked.clock, day: 121 } },
        { ...earlyOrder, status: 'complete' },
        catalog.crops,
        { ...stocked.clock, day: 121 },
      ).fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const lateYield =
      applyCropWorkOrderCompletion(
        { ...stocked, clock: { ...stocked.clock, day: 160 } },
        { ...lateOrder, status: 'complete' },
        catalog.crops,
        { ...stocked.clock, day: 160 },
      ).fields[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    expect(earlyYield).toBeGreaterThan(0);
    expect(lateYield).toBeGreaterThanOrEqual(0);
    expect(lateYield).toBeLessThan(earlyYield);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CONTRACT_FALLBACK_FACTOR).not.toBeAny();
expectTypeOf(FINAL_PLANTING_VOID_FACTOR).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(contractSettlementMode).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createPlantingWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(deliverDueInputOrders).not.toBeAny();
expectTypeOf(evaluateVerificationCheck).not.toBeAny();
expectTypeOf(finalPlantingCoverage).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(plantingSeedbedFactor).not.toBeAny();
expectTypeOf(seedLotEstablishmentFactor).not.toBeAny();
