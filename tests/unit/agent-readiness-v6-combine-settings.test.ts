/** Regressions for the agent-readiness v6 combine-settings-farmer findings. */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import {
  COMBINE_SETTING_SAFE_WINDOW,
  COMBINE_UNTUNED_ROTOR_LOSS_PCT,
  combineLossFromSettings,
} from '../../src/farmbench/engine/harvest.ts';
import { createMachinerySystem } from '../../src/farmbench/engine/machinery-system.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../src/farmbench/engine/scheduler/capacity.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { activateOperationWorkOrder } from '../../src/farmbench/tools/registry-work-order-activation.ts';
import { createHarvestWorkOrder } from '../../src/farmbench/tools/registry-work-order-harvest.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-combine-settings';

function matureCornState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  const crop = catalog.crops.crops.find((candidate) => candidate.id === 'corn');
  if (field === undefined || crop === undefined || crop.base_price === null) {
    throw new Error('missing harvest fixtures');
  }
  const stand = {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: crop.gdd.base_c ?? 8,
      gddTarget: crop.gdd.to_maturity_c_days ?? 1400,
      plantingDay: 110,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 900,
      yieldUnit: crop.base_price.unit,
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: crop.base_price.amount_cents,
        harvestCostCentsPerUnit: 10,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    cumulativeQuality: 0.9,
    biologicalYieldPerAcre: crop.yield_ceiling?.quantity ?? 810,
  };
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            cropStand: stand,
            zones: candidate.zones?.map((zone) => ({
              ...zone,
              cropStand: stand,
              standStatus: 'active' as const,
            })),
          }
        : candidate,
    ),
  };
}

function harvestCompletionOrder(
  fieldId: string,
  effectData: Partial<
    Extract<WorkOrderState['effectData'], { kind: 'harvest_crop' }>
  >,
): WorkOrderState {
  return {
    id: 'WO-V6-COMBINE',
    operation: 'harvest',
    fieldId,
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 4,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId: 'corn', ...effectData },
  } as WorkOrderState;
}

describe('C32-F1/F5 rock trap observation and protection', () => {
  test('configure_machine persists rockTrap and get_machinery_status publishes it', () => {
    const base = buildStartingState(catalog);
    const configure = findTool('configure_machine');
    if (configure === undefined) throw new Error('configure_machine missing');
    const configured = configure.invoke(
      base,
      { machineId: 'row_crop_tractor_150', rockTrapEngaged: true },
      { catalog },
    );
    expect(configured.code).toBe('OK');
    const status = findTool('get_machinery_status');
    if (status === undefined) throw new Error('get_machinery_status missing');
    const result = status.invoke(configured.state, {}, { catalog });
    expect(result.code).toBe('OK');
    const rows = (result.data as { machines: Record<string, unknown>[] })
      .machines;
    const trapped = rows.find(
      (row) => row['machineId'] === 'row_crop_tractor_150',
    );
    expect(trapped?.['rockTrap']).toMatchObject({ engaged: true });
    const untrapped = rows.find((row) => row['machineId'] === 'combine_class7');
    expect(untrapped?.['rockTrap']).toBeNull();
    const invalid = configure.invoke(
      base,
      { machineId: 'row_crop_tractor_150', rockTrapEngaged: 'yes' },
      { catalog },
    );
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });
});

describe('C32-F3 configure_machine schema admits combine settings', () => {
  test('canonical and alias keys validate and persist; unknown keys fail closed', () => {
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    expect(
      validateToolArgs(tool, {
        machineId: 'combine_class7',
        cylinderConcaveMm: 10,
        fanRpm: 800,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        machineId: 'combine_class7',
        cylinder_concave_mm: 10,
        ground_speed_kph: 6,
        sieve_opening_mm: 10,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, { machineId: 'combine_class7', bogusKey: 1 }).ok,
    ).toBe(false);

    const base = buildStartingState(catalog);
    const configured = tool.invoke(
      base,
      { machineId: 'combine_class7', cylinderConcaveMm: 10, fanRpm: 800 },
      { catalog },
    );
    expect(configured.code).toBe('OK');
    const machine = configured.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    expect(machine?.combineSettings).toMatchObject({
      cylinderConcaveMm: 10,
      fanRpm: 800,
    });
    const outOfBounds = tool.invoke(
      base,
      { machineId: 'combine_class7', cylinderConcaveMm: 99 },
      { catalog },
    );
    expect(outOfBounds.code).toBe('VALIDATION_ERROR');
  });
});

describe('C32-F2 activation re-validates the smoke/lightning window', () => {
  test('a queued harvest cannot activate on a smoke-restricted day', () => {
    const state = matureCornState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const queued = createWorkOrder({
      id: 'WO-V6-WINDOW',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: state.clock.ticks,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    });
    const queuedState: FarmState = {
      ...state,
      workOrders: [...state.workOrders, queued],
    };
    const closed: FarmState = {
      ...queuedState,
      extendedSystems: {
        ...queuedState.extendedSystems,
        workWindow: {
          today: {
            yearIndex: queuedState.clock.yearIndex,
            day: queuedState.clock.day,
            smokeIndex: 80,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
    };
    const blocked = activateOperationWorkOrder(
      closed,
      {
        id: 'WO-V6-WINDOW',
        machineId: 'combine_class7',
        operatorId: 'W-owner',
        headerId: 'corn_header_8row',
      },
      DEFAULT_CAPACITY_RESOURCES,
      catalog,
      SEED,
    );
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    expect(blocked.data).toMatchObject({
      code: 'WORK_WINDOW_CLOSED',
      enablingTool: 'manage_work_windows',
      restartDelayHours: 0,
    });

    const open: FarmState = {
      ...queuedState,
      extendedSystems: {
        ...queuedState.extendedSystems,
        workWindow: {
          today: {
            yearIndex: queuedState.clock.yearIndex,
            day: queuedState.clock.day,
            smokeIndex: 10,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
    };
    const allowed = activateOperationWorkOrder(
      open,
      {
        id: 'WO-V6-WINDOW',
        machineId: 'combine_class7',
        operatorId: 'W-owner',
        headerId: 'corn_header_8row',
      },
      DEFAULT_CAPACITY_RESOURCES,
      catalog,
      SEED,
    );
    expect(allowed.code).toBe('OK');
  });
});

describe('C32-F4 header mismatch check is no longer tautological', () => {
  test('a tractor id as headerId is refused; the matching header is accepted', () => {
    const state = matureCornState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const refused = createHarvestWorkOrder(
      state,
      {
        fieldId: field.id,
        headerId: 'row_crop_tractor_150',
        frostOverride: true,
      },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    const accepted = createHarvestWorkOrder(
      state,
      { fieldId: field.id, headerId: 'corn_header_8row', frostOverride: true },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(accepted.code);
  });
});

describe('C32-R2 combine tuning carries a real trade-off', () => {
  test('tuned in-window settings beat the untuned default; speed trades grain for time', () => {
    expect(combineLossFromSettings({}).rotorLossPct).toBe(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT,
    );
    const safe = COMBINE_SETTING_SAFE_WINDOW;
    const tuned = combineLossFromSettings({
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 5,
    });
    expect(tuned.rotorLossPct).toBe(0);
    expect(tuned.rotorLossPct).toBeLessThan(
      combineLossFromSettings({}).rotorLossPct,
    );
    const faster = combineLossFromSettings({
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 8,
    });
    expect(faster.rotorLossPct).toBeGreaterThan(tuned.rotorLossPct);
    expect(safe.maxGroundSpeedKph).toBe(7);
  });

  test('a faster ground speed shortens the harvest order capacity plan', () => {
    const slowState = matureCornState();
    const fastState = matureCornState();
    const slowField = slowState.fields[0];
    const fastField = fastState.fields[0];
    if (slowField === undefined || fastField === undefined) {
      throw new Error('missing field');
    }
    const slow = createHarvestWorkOrder(
      slowState,
      { fieldId: slowField.id, groundSpeedKph: 5, frostOverride: true },
      { catalog, seed: SEED },
    );
    const fast = createHarvestWorkOrder(
      fastState,
      { fieldId: fastField.id, groundSpeedKph: 8, frostOverride: true },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(slow.code);
    expect(['OK', 'QUEUED']).toContain(fast.code);
    const slowRate = (slow.data as { areaRateAcH: number }).areaRateAcH;
    const fastRate = (fast.data as { areaRateAcH: number }).areaRateAcH;
    expect(fastRate).toBeGreaterThan(slowRate);
  });
});

describe('C32-R1 single combine-loss writer (no Night double count)', () => {
  test('a completion-settled harvest lot is not re-priced by the next machinery tick', () => {
    const state = matureCornState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withMachine: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === 'combine_class7'
            ? {
                ...machine,
                calibrationDays: { combine: 0 },
                combineSettings: {
                  cylinderConcaveMm: 12,
                  fanRpm: 900,
                  groundSpeedKph: 5,
                },
              }
            : machine,
        ),
      },
    };
    const machine = withMachine.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    if (machine === undefined) throw new Error('missing combine');
    const order = {
      ...harvestCompletionOrder(field.id, {
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 5,
      }),
      machineId: machine.machineId,
      lastMachineId: machine.machineId,
    };
    const clock = { ...withMachine.clock, day: 280 };
    const completed = applyCropWorkOrderCompletion(
      withMachine,
      order,
      catalog.crops,
      clock,
      catalog.grainHandling,
      SEED,
    );
    const lot = completed.inventory.at(-1);
    if (lot === undefined) throw new Error('missing harvested lot');
    expect(lot.combineLossApplied).toBe(true);
    // The combine was calibrated and tuned in-window, so its rotor loss is
    // strictly below the untuned default on the same day.
    const untunedState: FarmState = {
      ...withMachine,
      machinery: {
        ...withMachine.machinery,
        machines: withMachine.machinery.machines.map((candidate) => {
          if (candidate.machineId !== 'combine_class7') return candidate;
          const { combineSettings: _omitted, ...rest } = candidate;
          return rest;
        }),
      },
    };
    const untuned = applyCropWorkOrderCompletion(
      untunedState,
      { ...order, effectData: { kind: 'harvest_crop', cropId: 'corn' } },
      catalog.crops,
      clock,
      catalog.grainHandling,
      SEED,
    );
    const untunedLot = untuned.inventory.at(-1);
    expect(lot.harvestReport?.rotorLossPct ?? 0).toBeLessThan(
      untunedLot?.harvestReport?.rotorLossPct ?? 0,
    );
    expect(
      (untunedLot?.harvestReport?.rotorLossPct ?? 0) -
        (lot.harvestReport?.rotorLossPct ?? 0),
    ).toBeCloseTo(COMBINE_UNTUNED_ROTOR_LOSS_PCT, 5);

    const nextTick = createMachinerySystem().run(completed, {
      completedClock: { ...clock, ticks: clock.ticks + 1 },
      seed: SEED,
    });
    const after = nextTick.inventory.find(
      (candidate) => candidate.id === lot.id,
    );
    expect(after?.quantity).toBe(lot.quantity);
    expect(after?.valueCents).toBe(lot.valueCents);
    // The machinery pass adds no second combine-loss notice.
    const combineLossNotices = (state: FarmState) =>
      state.notices.filter((notice) => notice.code === 'COMBINE_SETTINGS_LOSS');
    expect(combineLossNotices(nextTick).length).toBe(
      combineLossNotices(completed).length,
    );
  });
});

describe('C32-R2/R1 untuned default is priced once at completion', () => {
  test('an untuned combine loses COMBINE_UNTUNED_ROTOR_LOSS_PCT at completion', () => {
    const state = matureCornState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withMachine: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === 'combine_class7'
            ? { ...machine, calibrationDays: { combine: 0 } }
            : machine,
        ),
      },
    };
    const order = {
      ...harvestCompletionOrder(field.id, {}),
      machineId: 'combine_class7',
      lastMachineId: 'combine_class7',
    };
    const completed = applyCropWorkOrderCompletion(
      withMachine,
      order,
      catalog.crops,
      { ...withMachine.clock, day: 280 },
      catalog.grainHandling,
      SEED,
    );
    const lot = completed.inventory.at(-1);
    expect(lot?.harvestReport?.rotorLossPct ?? 0).toBeGreaterThanOrEqual(
      COMBINE_UNTUNED_ROTOR_LOSS_PCT,
    );
  });
});
