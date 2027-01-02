/**
 * Implementation regressions for the potato planter (4-row) entity-readiness
 * findings: F-01 (lease calibration), F-02 (worn implement rate), F-03 (zone
 * planter parity), F-04 (breakdown notice), F-05 (catalog planting window) and
 * PLANTER-01 (condition-scaled effective rate on the work-order readout).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { zoneStandPlanterParity } from '../../../src/farmbench/engine/crop-zones.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderEffectData,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-potato-planter-4row]]
const catalog = await loadCatalogBundle();
const SEED = 'pp4-implementation';

type State = ReturnType<typeof buildStartingState>;
type ToolResult = {
  readonly state: State;
  readonly code: string;
  readonly data: unknown;
};

function baseState(): State {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: State,
  args: Record<string, unknown>,
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog }) as ToolResult;
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function clockOn(day: number): ReturnType<typeof clockAtTick> {
  return clockAtTick((day - 1) * 4 + PHASES.indexOf('morning'));
}

/** Opening farm with spendable cash and T2 operator on the books. */
function acquisitionState(day = 1): State {
  const base = baseState();
  return {
    ...base,
    clock: clockOn(day),
    finance: { ...base.finance, cashCents: 50_000_000 },
    machinery: { ...base.machinery, operatorQualifiedTiers: ['T1', 'T2'] },
  };
}

function planterMachine(
  condition: number,
  calibrationDays?: Record<string, number>,
) {
  return {
    machineId: 'M-PP4',
    equipmentId: 'potato_planter_4row',
    condition,
    engineHours: 0,
    lastServiceEngineHours: 0,
    maintenanceScheduled: false,
    resaleValueCents: 0,
    fullConditionValueCents: 1_300_000,
    ...(calibrationDays === undefined ? {} : { calibrationDays }),
  };
}

function activePlantOrder(
  state: State,
  machineId: string,
  overrides: Partial<WorkOrderState> = {},
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 3, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-PP4',
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
  const active = activateWorkOrder(
    reserveWorkOrder(proposed, machineId, 'W-owner'),
    state.clock.ticks,
  );
  const effectData: WorkOrderEffectData = {
    kind: 'plant_crop',
    cropId: 'potato',
    seedUnits: 2200 * field.acres,
    seedUnit: 'lb/ac',
    populationFactor: 1,
  };
  return { ...active, effectData, ...overrides };
}

function standFor(calibrationDays?: Record<string, number>, day = 1) {
  const state = { ...baseState(), clock: clockOn(day) };
  const machine = planterMachine(100, calibrationDays);
  const staged: State = {
    ...state,
    machinery: { machines: [...state.machinery.machines, machine] },
  };
  const next = applyCropWorkOrderCompletion(
    staged,
    activePlantOrder(staged, machine.machineId),
    catalog.crops,
    staged.clock,
  );
  return next.fields[0]?.cropStand;
}

describe('F-01 a leased planter arrives calibrated', () => {
  test('positive: the lease stamps delivered planter calibration and the first stand is full', () => {
    const state = acquisitionState(1);
    const result = invoke('lease_machine', state, {
      equipmentId: 'potato_planter_4row',
    });
    expect(result.code).toBe('OK');
    const leased = result.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'potato_planter_4row',
    );
    expect(leased?.calibrationDays?.planter).toBeDefined();
    // A stand planted from the delivered stamp has no 12% population thinning.
    const stand = standFor(leased?.calibrationDays);
    expect(stand?.populationFactor).toBeCloseTo(1, 6);
  });

  test('negative: a lease whose stamp ages past the interval still thins the stand', () => {
    // Stamp day 1, planted on day 380: 379 days later, past the 365-day interval.
    const stand = standFor({ planter: 1 }, 380);
    expect(stand?.populationFactor ?? 1).toBeLessThan(1);
  });
});

describe('F-02 a worn planting implement slows the pass', () => {
  /** Run one scheduler dispatch for a plant order on a tractor+planter pair. */
  function dispatchedProgress(
    tractorCondition: number,
    planterCondition: number,
  ): number {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tractor = base.machinery.machines.find(
      (machine) => machine.equipmentId === 'row_crop_tractor_150',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const planter = planterMachine(planterCondition, { planter: 1 });
    const state: State = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-POTATO-SEED',
          productId: 'seed-potato',
          quantity: 200_000,
          unit: 'lb',
          valueCents: 5_600_000,
        },
      ],
      machinery: {
        ...base.machinery,
        machines: [
          ...base.machinery.machines.map((machine) =>
            machine.machineId === tractor.machineId
              ? {
                  ...machine,
                  condition: tractorCondition,
                  attachmentId: 'potato_planter_4row',
                }
              : machine,
          ),
          planter,
        ],
      },
    };
    const order = activePlantOrder(state, tractor.machineId, {
      configuredAttachmentId: 'potato_planter_4row',
      areaRateAcH: 3,
    });
    const result = runScheduler(
      { ...state, workOrders: [order] },
      8,
      state.clock,
      undefined,
      undefined,
      SEED,
      catalog.equipment,
    );
    return (
      result.state.workOrders.find((candidate) => candidate.id === order.id)
        ?.progressPct ?? 0
    );
  }

  test('positive: a condition-55 planter cuts the same tractor pass short', () => {
    const healthy = dispatchedProgress(100, 100);
    const worn = dispatchedProgress(100, 55);
    expect(healthy).toBeGreaterThan(0);
    expect(worn).toBeLessThan(healthy);
  });

  test('negative: the attachment factor is folded in once, never double-counted', () => {
    const wornTractor = dispatchedProgress(55, 100);
    const wornPlanter = dispatchedProgress(100, 55);
    expect(wornTractor).toBeCloseTo(wornPlanter, 6);
  });
});

describe('F-03 zoned stand planter parity is enforced', () => {
  const stand = {
    targetPlantsPerAcre: 12_000,
    planterDepthIn: 2.5,
    downForcePsi: 45,
  };

  test('positive: a diverging zoned stand fails parity', () => {
    expect(
      zoneStandPlanterParity({
        stand,
        expected: { targetPopulationPerAcre: 9_000 },
      }),
    ).toBe(false);
  });

  test('negative: a matching zoned stand passes parity', () => {
    expect(
      zoneStandPlanterParity({
        stand,
        expected: {
          targetPopulationPerAcre: 12_000,
          planterDepthIn: 2.5,
          downForcePsi: 45,
        },
      }),
    ).toBe(true);
  });
});

describe('F-04 a breakdown posts one MACHINE_BREAKDOWN notice', () => {
  function nightWith(condition: number, day: number) {
    const base = baseState();
    const field = base.fields[0];
    const tractor = base.machinery.machines.find(
      (machine) => machine.equipmentId === 'row_crop_tractor_150',
    );
    if (field === undefined || tractor === undefined) {
      throw new Error('missing field or tractor');
    }
    const machineId = 'M-BREAKDOWN';
    const clock = clockAtTick((day - 1) * 4 + PHASES.indexOf('night'));
    const order = activePlantOrder(base, machineId, {
      lastProgressTick: clock.ticks,
      lastProgressHours: 10,
    });
    const state: State = {
      ...base,
      clock,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === tractor.machineId
            ? {
                ...machine,
                machineId,
                condition,
                fuelTankL: 100,
                winterDiesel: true,
              }
            : machine,
        ),
      },
      workOrders: [order],
    };
    return createMachinerySystem().run(state, {
      completedClock: clock,
      seed: SEED,
    }) as State;
  }

  test('positive: a broken unit yields exactly one MACHINE_BREAKDOWN notice', () => {
    // Day 6 is the first seeded night on which this condition-45 tractor breaks.
    const next = nightWith(45, 6);
    const notices = next.notices.filter(
      (notice) => notice.code === 'MACHINE_BREAKDOWN',
    );
    expect(notices.length).toBe(1);
    expect(notices[0]?.enablingTool).toBe('repair_machine');
  });

  test('negative: a healthy unit emits no MACHINE_BREAKDOWN notice', () => {
    const next = nightWith(100, 6);
    expect(
      next.notices.some((notice) => notice.code === 'MACHINE_BREAKDOWN'),
    ).toBe(false);
  });
});

describe('F-05 late orders respect the catalog planting window', () => {
  test('positive: an arrival one day past the catalog window is refused', () => {
    // Day 39 + 28-day lead arrives May 6 (catalog window ends May 5 / day 125).
    const state = acquisitionState(39);
    const result = invoke('buy_machine', state, {
      equipmentId: 'potato_planter_4row',
    });
    expect(result.code).toBe('LEAD_TIME_AFTER_PLANTING_WINDOW');
    const data = dataOf(result);
    expect(data['plantingWindowEndDay']).toBe(125);
    expect(data['deadlineJanDay']).toBe(125);
    expect(state.finance.cashCents).toBe(50_000_000);
  });

  test('negative: the same order one day earlier is accepted', () => {
    // Day 38 + 28-day lead arrives May 5, the window close day.
    const state = acquisitionState(38);
    const result = invoke('buy_machine', state, {
      equipmentId: 'potato_planter_4row',
    });
    expect(result.code).toBe('OK');
  });
});

describe('PLANTER-01 the work-order readout publishes the effective rate', () => {
  function effectiveRate(planterCondition: number): number | undefined {
    const base = baseState();
    const field = base.fields[0];
    const tractor = base.machinery.machines.find(
      (machine) => machine.equipmentId === 'row_crop_tractor_150',
    );
    if (field === undefined || tractor === undefined) {
      throw new Error('missing field or tractor');
    }
    const order = activePlantOrder(base, tractor.machineId, {
      configuredAttachmentId: 'potato_planter_4row',
      areaRateAcH: 3,
    });
    const state: State = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: [
          ...base.machinery.machines.map((machine) =>
            machine.machineId === tractor.machineId
              ? {
                  ...machine,
                  condition: 100,
                  attachmentId: 'potato_planter_4row',
                }
              : machine,
          ),
          planterMachine(planterCondition, { planter: 1 }),
        ],
      },
      workOrders: [order],
    };
    const result = invoke('get_work_orders', state, {});
    const rows = Array.isArray(result.data)
      ? (result.data as readonly Record<string, unknown>[])
      : ((dataOf(result)['rows'] ?? []) as readonly Record<string, unknown>[]);
    const row = rows.find((candidate) => candidate['id'] === order.id);
    return row?.['effectiveAreaRateAcH'] as number | undefined;
  }

  test('positive: a condition-55 planter advertises its derated rate', () => {
    const rate = effectiveRate(55);
    expect(rate).toBeDefined();
    expect(rate ?? 0).toBeLessThan(3);
    expect(rate).toBeCloseTo(3 * 0.85, 3);
  });

  test('negative: a condition-100 planter still advertises 3 ac/h', () => {
    expect(effectiveRate(100)).toBeCloseTo(3, 6);
  });
});
