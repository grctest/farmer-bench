/** Persisted authority for pivot uniformity and crop stage at irrigation settlement. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  type SpreaderUniformitySource,
  spreaderUniformityOutcome,
} from '../../../src/farmbench/engine/nutrient-timing.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyIrrigateCompletion,
  type IrrigationAuthoritySource,
  resolveIrrigationAuthority,
} from '../../../src/farmbench/engine/water-rights.ts';

// @lat: [[unit-engine#Engine unit tests#enh-irrigation-uniformity]]
/** Corn stand parked at one stage, mirroring the engine test fixtures. */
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

/** Field with an optional persisted pivot reading/stage plus a held well right. */
function irrigableState(
  state: FarmState,
  options: { uniformityPct?: number; stage?: CropStand['stage'] },
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: [
      {
        ...field,
        ...(options.uniformityPct === undefined
          ? {}
          : { pivotUniformityPct: options.uniformityPct }),
        ...(options.stage === undefined
          ? {}
          : { cropStand: cornStandAt(options.stage) }),
      },
    ],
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

/** Completed irrigate order, optionally carrying caller-supplied settlement keys. */
function irrigateOrder(
  state: FarmState,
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

/** Settles one completed irrigate order against its farm state. */
function settle(state: FarmState, order: WorkOrderState): FarmState {
  if (order.effectData?.kind !== 'irrigate_field') {
    throw new Error('missing irrigate effect');
  }
  return applyIrrigateCompletion(state, order, order.effectData, {
    ...state.clock,
    phase: 'afternoon' as const,
  });
}

/** Soil-water gain the settlement delivered to the first field. */
function soilGain(before: FarmState, after: FarmState): number {
  return (
    (after.fields[0]?.soil.waterMm ?? 0) - (before.fields[0]?.soil.waterMm ?? 0)
  );
}

/** Caller keys the settlement echoed as ignored on the last irrigation notice. */
function ignoredArgs(state: FarmState): readonly string[] {
  const notice = state.notices.find(
    (entry) => entry.code === 'WATER_CALLER_INPUT_IGNORED',
  );
  return (
    (notice as { ignoredArgs?: readonly string[] } | undefined)?.ignoredArgs ??
    []
  );
}

describe('irrigation settlement authority', () => {
  test('persisted pivot uniformity drives the applied depth factor', async () => {
    const run = await createRun({ seed: 'enh-irrigation-uniformity' });
    const fullState = irrigableState(run.state, {
      uniformityPct: 95,
      stage: 'vegetative',
    });
    const cloggedState = irrigableState(run.state, {
      uniformityPct: 60,
      stage: 'vegetative',
    });
    const full = settle(fullState, irrigateOrder(fullState, 'WO-FULL', 8));
    const clogged = settle(
      cloggedState,
      irrigateOrder(cloggedState, 'WO-CLOG', 8),
    );
    expect(soilGain(fullState, full)).toBeGreaterThan(
      soilGain(cloggedState, clogged),
    );
    expect(
      full.notices.some((notice) => notice.code === 'PIVOT_UNIFORMITY'),
    ).toBe(false);
    expect(
      clogged.notices.some((notice) => notice.code === 'PIVOT_UNIFORMITY'),
    ).toBe(true);
  });

  test('caller-supplied 100% uniformity cannot erase a clogged persisted pivot', async () => {
    const run = await createRun({ seed: 'enh-irrigation-uniformity' });
    const state = irrigableState(run.state, {
      uniformityPct: 60,
      stage: 'vegetative',
    });
    const honest = settle(state, irrigateOrder(state, 'WO-HONEST', 8));
    const claimed = settle(
      state,
      irrigateOrder(state, 'WO-CLAIMED', 8, { uniformityPct: 100 }),
    );
    expect(soilGain(state, claimed)).toBeCloseTo(soilGain(state, honest), 6);
    expect(ignoredArgs(claimed)).toContain('uniformityPct');
    const pivotNotice = claimed.notices.find(
      (notice) => notice.code === 'PIVOT_UNIFORMITY',
    );
    expect(pivotNotice?.message).toContain('source persisted');
  });

  test('caller-supplied growth stage cannot replace the persisted stand stage', async () => {
    const run = await createRun({ seed: 'enh-irrigation-uniformity' });
    const vegetative = irrigableState(run.state, { stage: 'vegetative' });
    const flowering = irrigableState(run.state, { stage: 'flowering' });
    const honest = settle(vegetative, irrigateOrder(vegetative, 'WO-VEG', 5));
    const claimed = settle(
      vegetative,
      irrigateOrder(vegetative, 'WO-CLAIM', 5, { growthStage: 'flowering' }),
    );
    const peak = settle(flowering, irrigateOrder(flowering, 'WO-PEAK', 5));
    expect(soilGain(vegetative, claimed)).toBeCloseTo(
      soilGain(vegetative, honest),
      6,
    );
    expect(soilGain(flowering, peak)).toBeGreaterThan(
      soilGain(vegetative, claimed),
    );
    expect(ignoredArgs(claimed)).toContain('growthStage');
  });

  test('absent persisted values fall back deterministically and record the source', async () => {
    const run = await createRun({ seed: 'enh-irrigation-uniformity' });
    const state = irrigableState(run.state, {});
    const settled = settle(
      state,
      irrigateOrder(state, 'WO-FALLBACK', 8, { uniformityPct: 60 }),
    );
    const notice = settled.notices.find(
      (entry) => entry.code === 'WATER_CALLER_INPUT_IGNORED',
    );
    expect(notice?.message).toContain('pivot uniformity caller_fallback');
    expect(notice?.message).toContain('growth stage default');
  });
});

describe('irrigation authority resolver', () => {
  test('persisted wins, caller only fills a gap, source is recorded', () => {
    expect(resolveIrrigationAuthority(60, 100)).toEqual({
      value: 60,
      source: 'persisted',
    });
    expect(resolveIrrigationAuthority(undefined, 100)).toEqual({
      value: 100,
      source: 'caller_fallback',
    });
    expect(resolveIrrigationAuthority(undefined, undefined)).toEqual({
      value: undefined,
      source: 'default',
    });
  });
});

describe('spreader uniformity authority', () => {
  test('a worn spreader is not erased by a caller-supplied 100% reading', () => {
    const worn = spreaderUniformityOutcome({
      plannedRateLbPerAcre: 150,
      wornSpreader: true,
    });
    const claimed = spreaderUniformityOutcome({
      plannedRateLbPerAcre: 150,
      wornSpreader: true,
      uniformityPct: 100,
    });
    expect(claimed).toEqual(worn);
    expect(claimed.uniformityPct).toBe(62);
    expect(claimed.uniformitySource).toBe('machine_condition');
  });

  test('caller reading is only a recorded fallback without a condition signal', () => {
    const fallback = spreaderUniformityOutcome({
      plannedRateLbPerAcre: 150,
      uniformityPct: 60,
    });
    expect(fallback.uniformityPct).toBe(60);
    expect(fallback.uniformitySource).toBe('caller_fallback');
    const stale = spreaderUniformityOutcome({
      plannedRateLbPerAcre: 150,
      calibrationDaysAgo: 200,
      uniformityPct: 100,
    });
    expect(stale.uniformityPct).toBe(78);
    expect(stale.uniformitySource).toBe('machine_condition');
    const healthy = spreaderUniformityOutcome({ plannedRateLbPerAcre: 150 });
    expect(healthy.uniformitySource).toBe('default');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf<IrrigationAuthoritySource>().not.toBeAny();
expectTypeOf<SpreaderUniformitySource>().not.toBeAny();
expectTypeOf(applyIrrigateCompletion).not.toBeAny();
expectTypeOf(resolveIrrigationAuthority).not.toBeAny();
expectTypeOf(spreaderUniformityOutcome).not.toBeAny();
