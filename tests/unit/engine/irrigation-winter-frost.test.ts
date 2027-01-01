/** Growth-stage irrigation weighting. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyIrrigateCompletion,
  BURST_PIPE_REPAIR_COST_CENTS,
  burstPipeOutcome,
  frostPlantingGate,
  frostProtectionOutcome,
  irrigationStageWeight,
  irrigationWindowAdvice,
  pivotUniformityFactor,
  WINTERISATION_DEADLINE_DAY,
  walkPivotInspection,
  winterisationStatus,
} from '../../../src/farmbench/engine/water-rights.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

const catalog = await loadCatalogBundle();

/** Corn stand at. */
function cornStandAt(stage: CropStand['stage']): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_400,
      plantingDay: 120,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
    }),
    stage,
  };
}

/** Irrigate order. */
function irrigateOrder(
  state: Awaited<ReturnType<typeof createRun>>['state'],
  id: string,
  mm: number,
  extra?: { uniformityPct?: number; growthStage?: string },
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id,
    operation: 'irrigate_run',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'irrigate_field',
      mm,
      ...(extra?.uniformityPct === undefined
        ? {}
        : { uniformityPct: extra.uniformityPct }),
      ...(extra?.growthStage === undefined
        ? {}
        : { growthStage: extra.growthStage }),
    },
  };
}

/** Watered state. */
function wateredState(
  state: Awaited<ReturnType<typeof createRun>>['state'],
  stand: CropStand,
) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: [{ ...field, cropStand: stand }],
    water: {
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType: 'well' as const,
          acres: field.acres,
          annualLimitMl: 25,
          usedMl: 0,
          priorityYear: 0,
        },
      ],
      wells: [
        {
          id: `WELL-${field.id}`,
          waterRightId: `WR-${field.id}`,
          capacityLpm: 3_000,
          pumpEfficiency: 0.65,
          energyKwhPerMl: 1.8,
          condition: 100,
        },
      ],
      irrigationEvents: [],
    },
  };
}

// @lat: [[unit-engine#Engine unit tests#growth-stage irrigation weighting]]
describe('growth-stage irrigation weighting', () => {
  test('peak windows outrank ordinary stages', () => {
    expect(irrigationStageWeight('corn', 'flowering')).toBe(1.5);
    expect(irrigationStageWeight('soybean', 'grain_fill')).toBe(1.4);
    expect(irrigationStageWeight('potato', 'grain_fill')).toBe(1.4);
    expect(irrigationStageWeight('sugar_beet', 'vegetative')).toBe(1.3);
    expect(irrigationStageWeight('canola', 'flowering')).toBe(1.4);
    expect(irrigationStageWeight('corn', 'vegetative')).toBe(1);
    expect(irrigationStageWeight('corn', 'planted')).toBe(0.7);
    expect(irrigationStageWeight(undefined, undefined)).toBe(1);
  });

  test('same mm inside vs outside the peak window', async () => {
    const run = await createRun({ seed: 'chunk-b-irrigation-peak' });
    const before = run.state.fields[0]?.soil.waterMm ?? 0;
    const peakState = wateredState(run.state, cornStandAt('flowering'));
    const offState = wateredState(run.state, cornStandAt('vegetative'));
    const peakOrder = irrigateOrder(peakState, 'WO-PEAK', 5);
    const offOrder = irrigateOrder(offState, 'WO-OFF', 5);
    if (peakOrder.effectData?.kind !== 'irrigate_field') {
      throw new Error('missing peak effect');
    }
    if (offOrder.effectData?.kind !== 'irrigate_field') {
      throw new Error('missing off effect');
    }
    const peak = applyIrrigateCompletion(
      peakState,
      peakOrder,
      peakOrder.effectData,
      {
        ...peakState.clock,
        phase: 'afternoon' as const,
      },
    );
    const off = applyIrrigateCompletion(
      offState,
      offOrder,
      offOrder.effectData,
      {
        ...offState.clock,
        phase: 'afternoon' as const,
      },
    );
    const peakGain = (peak.fields[0]?.soil.waterMm ?? 0) - before;
    const offGain = (off.fields[0]?.soil.waterMm ?? 0) - before;
    // The stage weight is an advisory water-value weight, not a physical
    // depth multiplier: the same ordered mm lands the same soil water.
    expect(peakGain).toBeCloseTo(5, 6);
    expect(offGain).toBeCloseTo(5, 6);
    expect(irrigationWindowAdvice('corn', 'flowering').weight).toBeGreaterThan(
      irrigationWindowAdvice('corn', 'vegetative').weight,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#pivot uniformity failures]]
describe('pivot uniformity failures', () => {
  test('clogged nozzles water half the circle', () => {
    expect(pivotUniformityFactor(undefined)).toMatchObject({
      factor: 1,
      clogged: false,
    });
    expect(pivotUniformityFactor(95)).toMatchObject({
      clogged: false,
    });
    expect(pivotUniformityFactor(95).factor).toBeGreaterThan(1);
    expect(pivotUniformityFactor(85)).toMatchObject({
      factor: 1,
      clogged: false,
    });
    expect(pivotUniformityFactor(100).factor).toBeCloseTo(1.1, 3);
    const clogged = pivotUniformityFactor(60);
    expect(clogged.clogged).toBe(true);
    expect(clogged.factor).toBeLessThan(1);
    expect(clogged.factor).toBeGreaterThanOrEqual(0.5);
    expect(() => pivotUniformityFactor(140)).toThrow(RangeError);
  });

  test('walk-the-pivot finds the half-watered arc', () => {
    const clean = walkPivotInspection(92);
    expect(clean.clogged).toBe(false);
    expect(clean.underWateredShare).toBe(0);
    const found = walkPivotInspection(60);
    expect(found.clogged).toBe(true);
    expect(found.underWateredShare).toBeGreaterThan(0);
    expect(found.recommendation).toContain('nozzles');
  });

  test('uniformity failure reduces the completed pass', async () => {
    const run = await createRun({ seed: 'chunk-b-pivot-uniformity' });
    const before = run.state.fields[0]?.soil.waterMm ?? 0;
    const fullState = wateredState(run.state, cornStandAt('vegetative'));
    const cloggedState = wateredState(run.state, cornStandAt('vegetative'));
    const fullOrder = irrigateOrder(fullState, 'WO-FULL', 8);
    const cloggedOrder = irrigateOrder(cloggedState, 'WO-CLOG', 8, {
      uniformityPct: 60,
    });
    if (
      fullOrder.effectData?.kind !== 'irrigate_field' ||
      cloggedOrder.effectData?.kind !== 'irrigate_field'
    ) {
      throw new Error('missing irrigate effects');
    }
    const full = applyIrrigateCompletion(
      fullState,
      fullOrder,
      fullOrder.effectData,
      {
        ...fullState.clock,
        phase: 'afternoon' as const,
      },
    );
    const clogged = applyIrrigateCompletion(
      cloggedState,
      cloggedOrder,
      cloggedOrder.effectData,
      { ...cloggedState.clock, phase: 'afternoon' as const },
    );
    const fullGain = (full.fields[0]?.soil.waterMm ?? 0) - before;
    const cloggedGain = (clogged.fields[0]?.soil.waterMm ?? 0) - before;
    expect(cloggedGain).toBeLessThan(fullGain);
  });
});

// @lat: [[unit-engine#Engine unit tests#irrigation winterisation deadlines]]
describe('irrigation winterisation deadlines', () => {
  test('deadline and burst-pipe consequence', () => {
    expect(WINTERISATION_DEADLINE_DAY).toBe(280);
    const overdue = winterisationStatus({ yearIndex: 0, day: 290 });
    expect(overdue.winterised).toBe(false);
    expect(overdue.overdue).toBe(true);
    const done = winterisationStatus({
      winterisedYearIndex: 0,
      winterisedDay: 270,
      yearIndex: 0,
      day: 290,
    });
    expect(done.winterised).toBe(true);
    expect(done.overdue).toBe(false);
    const burst = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
    });
    expect(burst.failed).toBe(true);
    expect(burst.repairCostCents).toBe(BURST_PIPE_REPAIR_COST_CENTS);
    expect(
      burstPipeOutcome({ winterised: true, overdue: false, coldSnap: true })
        .failed,
    ).toBe(false);
    expect(
      burstPipeOutcome({ winterised: false, overdue: true, coldSnap: false })
        .failed,
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#frost planting gates]]
describe('frost planting gates', () => {
  test('tender crops gate on forecast frost; others pass', () => {
    const gated = frostPlantingGate({ cropId: 'pumpkin', forecastMinC: -1 });
    expect(gated.gated).toBe(true);
    expect(gated.requiresOverride).toBe(true);
    expect(gated.failedStandRisk).toBeCloseTo(0.65);
    const overridden = frostPlantingGate({
      cropId: 'pumpkin',
      forecastMinC: -1,
      override: true,
    });
    expect(overridden.requiresOverride).toBe(false);
    expect(overridden.warnings).toHaveLength(1);
    expect(
      frostPlantingGate({ cropId: 'pumpkin', forecastMinC: 5 }).gated,
    ).toBe(false);
    expect(frostPlantingGate({ cropId: 'corn', forecastMinC: -3 }).gated).toBe(
      true,
    );
    expect(
      frostPlantingGate({ cropId: 'winter_wheat', forecastMinC: -3 }).gated,
    ).toBe(false);
    const cover = frostProtectionOutcome({
      forecastMinC: -2,
      protectedCrop: true,
    });
    expect(cover.survivalFactor).toBeLessThanOrEqual(1);
    expect(cover.costCents).toBe(18_000);
  });

  test('planting into forecast frost requires explicit override', async () => {
    const run = await createRun({ seed: 'chunk-b-frost-gate' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const pumpkin = catalog.crops.crops.find((crop) => crop.id === 'pumpkin');
    if (pumpkin === undefined) throw new Error('missing pumpkin');
    const seedRate = pumpkin.planting.seed_rates[0];
    if (seedRate === undefined) throw new Error('missing pumpkin seed rate');
    const seedUnits = seedRate.quantity * field.acres;
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SEED-PUMPKIN-FROST',
          productId: 'seed-pumpkin',
          unit: seedRate.unit.replace(/\/ac$/, ''),
          quantity: seedUnits,
          valueCents: 1_000_000,
        },
      ],
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, soil: { ...candidate.soil, temperatureC: 15 } }
          : candidate,
      ),
      machinery: {
        ...run.state.machinery,
        machines: run.state.machinery.machines.map((machine) =>
          machine.machineId === 'row_crop_tractor_150'
            ? {
                ...machine,
                attachmentId: 'planter_8row',
                configure: {
                  ...machine.configure,
                  attachmentId: 'planter_8row',
                },
              }
            : machine,
        ),
      },
    };
    const gated = createPlantingWorkOrder(
      state,
      {
        field_id: field.id,
        crop_id: 'pumpkin',
        seed_units: seedUnits,
        forecast_min_c: -2,
        machine_id: 'row_crop_tractor_150',
        operator: 'W-owner',
      },
      { catalog, seed: run.seed },
    );
    // Gate, not warning: blocked until the override is explicit.
    expect(gated.code).toBe('FROST_RISK');
    const overridden = createPlantingWorkOrder(
      state,
      {
        field_id: field.id,
        crop_id: 'pumpkin',
        seed_units: seedUnits,
        forecast_min_c: -2,
        frost_override: true,
        machine_id: 'row_crop_tractor_150',
        operator: 'W-owner',
      },
      { catalog, seed: run.seed },
    );
    expect(overridden.code).toBe('OK');
    expect(overridden.state.fields[0]?.frostRiskFlag).toBe(true);
    const warnings = (overridden.data as { warnings?: readonly string[] })
      .warnings;
    expect(
      warnings?.some((warning) => warning.includes('frost_override')),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BURST_PIPE_REPAIR_COST_CENTS).not.toBeAny();
expectTypeOf(WINTERISATION_DEADLINE_DAY).not.toBeAny();
expectTypeOf(applyIrrigateCompletion).not.toBeAny();
expectTypeOf(burstPipeOutcome).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createPlantingWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(frostPlantingGate).not.toBeAny();
expectTypeOf(frostProtectionOutcome).not.toBeAny();
expectTypeOf(irrigationStageWeight).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(pivotUniformityFactor).not.toBeAny();
expectTypeOf(walkPivotInspection).not.toBeAny();
expectTypeOf(winterisationStatus).not.toBeAny();
