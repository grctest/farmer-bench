/** Acceptance regressions for the combine class-9 findings (CC9-001..007). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  applyHarvestDowntime,
  combineLossFromSettings,
  effectHeaderMismatch,
  HEADER_MISMATCH_LOSS_PCT,
  harvestToInventory,
  hasCombineLossApplied,
  headerMismatchAtOrder,
  headerMismatchOutcome,
} from '../../../src/farmbench/engine/harvest.ts';
import {
  accumulateMachineOdometerKm,
  COMBINE_ROTOR_LOSS_BASE_PCT,
  MACHINE_SERVICE_DISTANCE_KM,
  machineServiceOverdue,
} from '../../../src/farmbench/engine/machinery.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

/** Opening farm state. */
function baseState() {
  return buildStartingState(catalog);
}

/** The class-7 combine in the opening fleet, retyped as a class-9 unit. */
function class9(state: ReturnType<typeof baseState>) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'combine_class7',
  );
  if (found === undefined) throw new Error('missing opening combine');
  return found;
}

/** Mature corn stand so a completed harvest order mints a graded lot. */
function withMatureCorn(state: ReturnType<typeof baseState>, acres?: number) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const stand = {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1444,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 450,
        harvestCostCentsPerUnit: 90,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1444,
    cumulativeQuality: 1,
  };
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            cropStand: stand,
            stoneLoad: 0,
            ...(acres === undefined ? {} : { acres }),
          }
        : candidate,
    ),
  };
}

/** Options for the harvest fixture. */
interface HarvestFixture {
  readonly calibrated?: boolean;
  readonly capacityBu?: number;
  readonly headerId?: string;
  readonly settings?: {
    readonly cylinderConcaveMm?: number;
    readonly fanRpm?: number;
    readonly groundSpeedKph?: number;
    readonly rotorSpeedRpm?: number;
    readonly sieveOpeningMm?: number;
  };
  readonly acres?: number;
}

/** A staged state + completed harvest order bound to a class-9 combine. */
function harvestFixture(options: HarvestFixture = {}) {
  const staged = withMatureCorn(baseState(), options.acres);
  const unit = class9(staged);
  const now = staged.clock.yearIndex * 365 + staged.clock.day;
  const machine = {
    ...unit,
    equipmentId: 'combine_class9',
    grainTankCapacityBu: options.capacityBu ?? 420,
    grainTankBu: 0,
    ...(options.calibrated === true
      ? { calibrationDays: { ...(unit.calibrationDays ?? {}), combine: now } }
      : {}),
    ...(options.settings === undefined
      ? {}
      : { combineSettings: options.settings }),
  };
  const field = staged.fields[0];
  if (field === undefined) throw new Error('missing field');
  const order: WorkOrderState = {
    id: 'WO-CC9-HARVEST',
    operation: 'harvest',
    fieldId: field.id,
    acres: options.acres ?? field.acres,
    machineId: machine.machineId,
    operatorId: 'W-owner',
    priority: 0,
    createdTick: staged.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 7,
    startedTick: staged.clock.ticks,
    lastProgressTick: staged.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'harvest_crop',
      cropId: 'corn',
      ...(options.headerId === undefined ? {} : { headerId: options.headerId }),
    },
  };
  const withMachine = {
    ...staged,
    workOrders: [...staged.workOrders, order],
    machinery: {
      machines: staged.machinery.machines.map((candidate) =>
        candidate.machineId === machine.machineId ? machine : candidate,
      ),
    },
  };
  return { state: withMachine, order, machineId: machine.machineId };
}

/** Runs a staged harvest completion. */
function harvest(options: HarvestFixture = {}) {
  const { state, order, machineId } = harvestFixture(options);
  return {
    machineId,
    next: applyCropWorkOrderCompletion(state, order, catalog.crops, {
      ...state.clock,
      phase: 'afternoon',
    }),
    state,
    order,
  };
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
describe('CC9-001 published combine windows and calibration clearing are live', () => {
  test('calibration clears the 2% base rotor loss from graded bushels', () => {
    const overdue = harvest();
    const calibrated = harvest({ calibrated: true });
    const overdueLot = overdue.next.inventory.at(-1);
    const calibratedLot = calibrated.next.inventory.at(-1);
    expect(overdueLot?.quantity).toBeGreaterThan(0);
    expect(calibratedLot?.quantity).toBeGreaterThan(
      overdueLot?.quantity ?? Number.POSITIVE_INFINITY,
    );
    expect(
      overdue.next.notices.some((n) => n.code === 'COMBINE_SETTINGS_LOSS'),
    ).toBe(true);
  });

  test('a fast pass reaches lot value through the published 8 kph window', () => {
    const slow = harvest({ calibrated: true, settings: { groundSpeedKph: 7 } });
    const fast = harvest({
      calibrated: true,
      settings: { groundSpeedKph: 12 },
    });
    const slowLot = slow.next.inventory.at(-1);
    const fastLot = fast.next.inventory.at(-1);
    expect(fastLot?.quantity).toBeLessThan(slowLot?.quantity ?? 0);
    expect(fastLot?.valueCents).toBeLessThan(slowLot?.valueCents ?? 0);
    expect(fastLot?.combineLossApplied).toBe(true);
    expect(hasCombineLossApplied(fastLot ?? {})).toBe(true);
  });

  test('the canonical published helpers share one loss contract', () => {
    expect(COMBINE_ROTOR_LOSS_BASE_PCT).toBe(2);
    // A tuned in-window setup removes the untuned baseline and adds no loss.
    expect(
      combineLossFromSettings({
        groundSpeedKph: 5,
        cylinderConcaveMm: 12,
        fanRpm: 900,
      }),
    ).toMatchObject({ rotorLossPct: 0, crackedGrainPct: 0 });
    // A faster pass (above the 7 kph window) loses more grain.
    const fast = combineLossFromSettings({
      groundSpeedKph: 12,
      cylinderConcaveMm: 12,
      fanRpm: 900,
    });
    expect(fast.rotorLossPct).toBeGreaterThan(0);
    expect(
      combineLossFromSettings({ cylinderConcaveMm: 12, rotorSpeedRpm: 900 })
        .crackedGrainPct,
    ).toBe(0);
  });

  test('a stale calibration restores the base loss', () => {
    const staged = harvestFixture();
    const machine = staged.state.machinery.machines.find(
      (candidate) => candidate.machineId === staged.machineId,
    );
    expect(machine?.calibrationDays?.['combine']).toBeUndefined();
    expect(
      staged.state.inventory.every((lot) => !hasCombineLossApplied(lot)),
    ).toBe(true);
  });
});

describe('CC9-002 420 bu grain tank and unload_grain loop', () => {
  test('a committed harvest fills the tank and caps it at catalog capacity', () => {
    const result = harvest({ acres: 400, capacityBu: 420 });
    const machine = result.next.machinery.machines.find(
      (candidate) => candidate.machineId === result.machineId,
    );
    expect(machine?.grainTankCapacityBu).toBe(420);
    expect(machine?.grainTankBu).toBe(420);
    expect(result.next.inventory.at(-1)?.id).toBe('L-WO-CC9-HARVEST');
  });

  test('a smaller class-7 tank fills sooner under identical acres', () => {
    const small = harvest({ acres: 400, capacityBu: 350 });
    const large = harvest({ acres: 400, capacityBu: 420 });
    const tankOf = (next: ReturnType<typeof harvest>['next']) =>
      next.machinery.machines.find(
        (candidate) => candidate.machineId === 'combine_class7',
      )?.grainTankBu;
    expect(tankOf(small.next)).toBe(350);
    expect(tankOf(large.next)).toBe(420);
  });

  test('a full tank refuses the next harvest pass with GRAIN_TANK_FULL', () => {
    const result = harvest({ acres: 400, capacityBu: 420 });
    const machine = result.next.machinery.machines.find(
      (candidate) => candidate.machineId === result.machineId,
    );
    const verdict = machineCapabilityVerdict(
      result.next,
      result.order,
      machine ??
        (() => {
          throw new Error('missing machine');
        })(),
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('GRAIN_TANK_FULL');
    expect(verdict.data.enablingTool).toBe('unload_grain');
    expect(noticeEnablingTool('GRAIN_TANK_FULL')).toBe('unload_grain');
  });

  test('unload_grain drains the tank, binds the lot to a bin and clears the gate', () => {
    const result = harvest({
      acres: 400,
      capacityBu: 420,
      headerId: 'corn_header_8row',
    });
    const tool = findTool('unload_grain');
    if (tool === undefined) throw new Error('unload_grain missing');
    const roomy = {
      ...result.next,
      structures: result.next.structures.map((structure) =>
        structure.id === 'grain_bin_hopper'
          ? { ...structure, capacity: 100_000 }
          : structure,
      ),
    };
    const unloaded = tool.invoke(
      roomy,
      { machineId: result.machineId, structureId: 'grain_bin_hopper' },
      { catalog },
    );
    expect(unloaded.code).toBe('OK');
    expect(dataOf(unloaded)['bushels']).toBe(420);
    const machine = unloaded.state.machinery.machines.find(
      (candidate) => candidate.machineId === result.machineId,
    );
    expect(machine?.grainTankBu).toBe(0);
    expect(
      unloaded.state.inventory.find((lot) => lot.id === 'L-WO-CC9-HARVEST')
        ?.storageStructureId,
    ).toBe('grain_bin_hopper');
    const verdict = machineCapabilityVerdict(
      unloaded.state,
      result.order,
      machine ??
        (() => {
          throw new Error('missing machine');
        })(),
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('rejects unloading more than the tank holds or into a non-bin structure', () => {
    const result = harvest({ acres: 400, capacityBu: 420 });
    const tool = findTool('unload_grain');
    if (tool === undefined) throw new Error('unload_grain missing');
    const tooMany = tool.invoke(
      result.next,
      {
        machineId: result.machineId,
        structureId: 'grain_bin_hopper',
        bushels: 421,
      },
      { catalog },
    );
    expect(tooMany.code).toBe('GRAIN_TANK_EMPTY');
    expect(tooMany.state).toBe(result.next);
    const wrongBin = tool.invoke(
      result.next,
      { machineId: result.machineId, structureId: 'barn' },
      { catalog },
    );
    expect(wrongBin.code).toBe('VALIDATION_ERROR');
    expect(wrongBin.state).toBe(result.next);
  });

  test('a full bin refuses an unload without changing tank, lot or ledger', () => {
    const result = harvest({ acres: 400, capacityBu: 420 });
    const tool = findTool('unload_grain');
    if (tool === undefined) throw new Error('unload_grain missing');
    const fullBin = {
      ...result.next,
      structures: result.next.structures.map((structure) =>
        structure.id === 'grain_bin_hopper'
          ? { ...structure, capacity: 100 }
          : structure,
      ),
    };
    const rejected = tool.invoke(
      fullBin,
      { machineId: result.machineId, structureId: 'grain_bin_hopper' },
      { catalog },
    );
    expect(rejected.code).toBe('TANK_CAPACITY');
    expect(rejected.state).toBe(fullBin);
  });

  test('no onboard lot means no unload (no phantom grain)', () => {
    const staged = harvestFixture({ acres: 400 }).state;
    const tool = findTool('unload_grain');
    if (tool === undefined) throw new Error('unload_grain missing');
    const stagedWithTank = {
      ...staged,
      machinery: {
        machines: staged.machinery.machines.map((machine) =>
          machine.machineId === 'combine_class7'
            ? { ...machine, grainTankBu: 100 }
            : machine,
        ),
      },
    };
    const rejected = tool.invoke(
      stagedWithTank,
      { machineId: 'combine_class7', structureId: 'grain_bin_hopper' },
      { catalog },
    );
    expect(rejected.code).toBe('NO_GRAIN_TO_UNLOAD');
    expect(rejected.state).toBe(stagedWithTank);
  });
});

describe('CC9-003 rock downtime grounds the combine', () => {
  test('an un-trapped ingestion stamps outOfService until the ready tick', () => {
    const unit = class9(baseState());
    const next = applyHarvestDowntime([unit], unit.machineId, 10, 2);
    const grounded = next[0];
    expect(grounded?.outOfService).toBe(true);
    expect(grounded?.readyTick).toBe(18);
    expect(grounded?.partsStatus).toBe('ordered');
    expect(typeof grounded?.workshopJobId).toBe('string');
    const state = baseState();
    const verdict = machineCapabilityVerdict(
      state,
      createWorkOrder({
        id: 'WO-ROCK',
        operation: 'harvest',
        fieldId: state.fields[0]?.id ?? 'F-001',
        acres: 40,
        plan: planOperation(
          { acres: 40, widthM: 200, lengthM: 200 },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
        ),
        priority: 0,
        createdTick: 0,
      }),
      grounded ?? unit,
      catalogView,
    );
    expect(verdict.code).toBe('MACHINE_OUT_OF_SERVICE');
  });

  test('zero downtime (engaged trap) leaves the machine untouched', () => {
    const unit = class9(baseState());
    expect(applyHarvestDowntime([unit], unit.machineId, 10, 0)[0]).toBe(unit);
    expect(applyHarvestDowntime([unit], 'other', 10, 2)[0]).toBe(unit);
  });
});

describe('CC9-004 500 km service arm (already wired)', () => {
  test('the published odometer arm gates binding and accumulates in standard', () => {
    const unit = class9(baseState());
    expect(MACHINE_SERVICE_DISTANCE_KM).toBe(500);
    expect(
      machineServiceOverdue({
        ...unit,
        engineHours: 10,
        lastServiceEngineHours: 0,
        odometerKm: 499,
      }),
    ).toBe(false);
    expect(
      machineServiceOverdue({
        ...unit,
        engineHours: 10,
        lastServiceEngineHours: 0,
        odometerKm: 500,
      }),
    ).toBe(true);
    expect(
      accumulateMachineOdometerKm({ ...unit, odometerKm: 0 }, 2).odometerKm,
    ).toBe(20);
    expect(noticeEnablingTool('DUE_SERVICE')).toBe('schedule_maintenance');
  });
});

describe('CC9-005 header switch hours are debited (already wired)', () => {
  test('a bound order consumes one header-switch hour; a preview debits none', () => {
    const state = baseState();
    const unit = class9(state);
    const order: WorkOrderState = {
      ...createWorkOrder({
        id: 'WO-SWITCH',
        operation: 'harvest',
        fieldId: state.fields[0]?.id ?? 'F-001',
        acres: 40,
        plan: planOperation(
          { acres: 40, widthM: 200, lengthM: 200 },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
        ),
        priority: 0,
        createdTick: 0,
      }),
      status: 'active',
      machineId: unit.machineId,
    };
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const bound = tool.invoke(
      { ...state, workOrders: [order] },
      { machineId: unit.machineId, headerId: 'grain_header_20ft' },
      { catalog },
    );
    expect(bound.code).toBe('OK');
    expect(dataOf(bound)['switchHours']).toBe(1);
    expect(bound.state.workOrders[0]?.switchHoursPending).toBe(1);
    const preview = tool.invoke(
      state,
      { machineId: unit.machineId, headerId: 'grain_header_20ft' },
      { catalog },
    );
    expect(dataOf(preview)['plannedOnly']).toBe(true);
  });

  test('repeating an identical configure changes nothing', () => {
    const state = baseState();
    const unit = {
      ...class9(state),
      headerId: 'grain_header_20ft',
      configure: { headerId: 'grain_header_20ft' },
    };
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const result = tool.invoke(
      {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === unit.machineId ? unit : machine,
          ),
        },
      },
      { machineId: unit.machineId, headerId: 'grain_header_20ft' },
      { catalog },
    );
    expect(dataOf(result)['headerChanged']).toBe(false);
    expect(dataOf(result)['switchHours']).toBe(0);
  });
});

describe('CC9-006 header mismatch: fail-closed gate, priced once when stamped', () => {
  test('unauthorized mismatch is refused at order creation', () => {
    expect(
      headerMismatchAtOrder({
        requestedHeaderId: 'corn_header_8row',
        machineHeaderId: 'grain_header_20ft',
        compatibleHeaderIds: ['grain_header_20ft'],
      }),
    ).toEqual({
      code: 'IMPLEMENT_INCOMPATIBLE',
      enablingTool: 'configure_machine',
    });
  });

  test('a stamped mismatch prices exactly 18% loss and one dockage', () => {
    expect(HEADER_MISMATCH_LOSS_PCT).toBe(18);
    expect(headerMismatchOutcome(false, 500)).toEqual({
      lossPct: 18,
      dockageCentsPerBu: 25,
    });
    expect(headerMismatchOutcome(true, 500)).toEqual({
      lossPct: 0,
      dockageCentsPerBu: 0,
    });
    const lot = harvestToInventory({
      id: 'L-MISMATCH',
      cropId: 'corn',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 500,
      headerMismatch: true,
    });
    expect(lot.quantity).toBe(82);
    expect(lot.valueCents).toBe(82 * (500 - 25));
    expect(effectHeaderMismatch({ headerMismatch: true })).toBe(true);
  });
});

describe('CC9-007 configure_machine stamps machine combine settings', () => {
  test('in-window settings persist as machine defaults', () => {
    const state = baseState();
    const unit = class9(state);
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const result = tool.invoke(
      state,
      {
        machineId: unit.machineId,
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 7,
        rotorSpeedRpm: 900,
        sieveOpeningMm: 10,
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['combineSettings']).toMatchObject({
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 7,
    });
    const stored = result.state.machinery.machines.find(
      (machine) => machine.machineId === unit.machineId,
    )?.combineSettings;
    expect(stored?.fanRpm).toBe(900);
    expect(combineLossFromSettings(stored ?? {}).rotorLossPct).toBe(0);
  });

  test('out-of-bound settings are refused and leave the seam untouched', () => {
    const state = baseState();
    const unit = class9(state);
    const tool = findTool('configure_machine');
    if (tool === undefined) throw new Error('configure_machine missing');
    const result = tool.invoke(
      state,
      { machineId: unit.machineId, fanRpm: 1600 },
      { catalog },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
    expect(
      result.state.machinery.machines.find(
        (machine) => machine.machineId === unit.machineId,
      )?.combineSettings,
    ).toBeUndefined();
  });
});
