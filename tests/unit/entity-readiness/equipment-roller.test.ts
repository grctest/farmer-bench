/** Acceptance regressions for the roller audit findings (R-01..R-13). */

import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  applyCropWorkOrderCompletion,
  effectivePlantingSeedRate,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  applyFieldOperationCompletion,
  cropOrdinal,
} from '../../../src/farmbench/engine/crop-operations.ts';
import { applyMachineWear } from '../../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSchedulerSystem,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  FarmState,
  MachineState,
} from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-roller]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };
const TRACTOR_ID = 'utility_tractor_75';

type Result = {
  readonly code: string;
  readonly data: unknown;
  readonly state: FarmState;
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): Result {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing ${name}`);
  return tool.invoke(state, args, { catalog }) as Result;
}

function tractor(state: FarmState): MachineState {
  const found = state.machinery.machines.find(
    (machine) => machine.machineId === TRACTOR_ID,
  );
  if (found === undefined) throw new Error('missing opening tractor');
  return found;
}

function rollerMachine(id = 'M-ROLLER'): MachineState {
  return {
    machineId: id,
    equipmentId: 'roller',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    maintenanceScheduled: false,
    resaleValueCents: 0,
    fullConditionValueCents: 700000,
  };
}

function withRoller(state: FarmState): FarmState {
  return {
    ...state,
    machinery: {
      machines: [...state.machinery.machines, rollerMachine()],
    },
  };
}

function field(state: FarmState): FarmState['fields'][number] {
  const found = state.fields[0];
  if (found === undefined) throw new Error('missing field');
  return found;
}

function proposedRollOrder(state: FarmState, id = 'WO-ROLL'): WorkOrderState {
  const target = field(state);
  const plan = planOperation(
    { acres: target.acres, widthM: target.widthM, lengthM: target.lengthM },
    { implementWidthM: 6.1, speedKmh: 8, baseEfficiency: 0.8 },
  );
  return createWorkOrder({
    id,
    operation: 'roll',
    fieldId: target.id,
    acres: target.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
}

function activateRoll(
  state: FarmState,
  args: Record<string, unknown> = {},
): Result {
  const order = proposedRollOrder(state);
  const withOrder = { ...state, workOrders: [...state.workOrders, order] };
  return invoke('activate_work_order', withOrder, {
    id: order.id,
    machineId: TRACTOR_ID,
    operatorId: 'W-owner',
    ...args,
  });
}

function completionOrder(state: FarmState, id = 'WO-COMPLETE'): WorkOrderState {
  const target = field(state);
  return {
    id,
    operation: 'roll',
    fieldId: target.id,
    acres: target.acres,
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

describe('R-01 / R-13 calibration cannot mint condition or fake a routine', () => {
  test('an empty kind is refused and condition is unchanged', () => {
    const state = withRoller({
      ...baseState(),
      clock: { ...baseState().clock, day: 150 },
    });
    const result = invoke('calibrate_equipment', state, {
      machineId: 'M-ROLLER',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });

  test('a roller rejects tyres; a planter still accepts planter', () => {
    const state = withRoller({
      ...baseState(),
      clock: { ...baseState().clock, day: 150 },
    });
    const bad = invoke('calibrate_equipment', state, {
      machineId: 'M-ROLLER',
      kind: 'tyres',
    });
    expect(bad.code).toBe('CALIBRATION_NOT_APPLICABLE');
    expect(dataOf(bad)['validKinds']).toEqual([]);
    const good = invoke('calibrate_equipment', state, {
      machineId: 'planter_8row',
      kind: 'planter',
    });
    expect(good.code).toBe('OK');
  });
});

describe('R-02 / R-10 / R-11 lease authority and disclosure', () => {
  test('a lease is persisted, disclosed, priced from the helper, and guarded at auction', () => {
    const state = baseState();
    const result = invoke('lease_machine', state, {
      equipmentId: 'roller',
      machineId: 'M-LEASE-ROLLER',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const leaseId = String(data['machineId']);
    const monthly = data['monthlyCents'] as number;
    expect(data['totalLeaseCents']).toBe(monthly * 12);
    const leased = result.state.machinery.machines.find(
      (machine) => machine.machineId === leaseId,
    );
    expect(leased?.leased).toBe(true);
    expect(leased?.leaseExpiryDay).toBe(data['leaseExpiryDay'] as number);
    const scheduled = result.state.scheduled.filter(
      (item) => item.kind === 'lease_payment',
    );
    expect(scheduled).toHaveLength(11);
    expect(
      scheduled.reduce((sum, item) => sum + (item.amountCents ?? 0), 0) +
        monthly,
    ).toBe(monthly * 12);
    const status = invoke('get_machinery_status', result.state, {});
    const row = (dataOf(status)['machines'] as Record<string, unknown>[]).find(
      (candidate) => candidate['machineId'] === leaseId,
    );
    expect(row?.['leased']).toBe(true);
    expect(row?.['leaseExpiryYearIndex']).toBe(
      data['leaseExpiryYearIndex'] as number,
    );
    expect(typeof row?.['leaseRemainingDays']).toBe('number');
    const auction = invoke('list_machine_auction', result.state, {
      machineId: leaseId,
      reservePriceCents: 1,
    });
    expect(auction.code).toBe('LEASED_MACHINE');
  });

  test('a bought roller has no lease seam and can be listed', () => {
    const state = baseState();
    const bought = invoke('buy_machine', state, { equipmentId: 'roller' });
    expect(bought.code).toBe('OK');
    const mintedId = String(dataOf(bought)['machineId']);
    const machine = bought.state.machinery.machines.find(
      (candidate) => candidate.machineId === mintedId,
    );
    expect(machine?.leased).toBeUndefined();
    const status = invoke('get_machinery_status', bought.state, {});
    const row = (dataOf(status)['machines'] as Record<string, unknown>[]).find(
      (candidate) => candidate['machineId'] === mintedId,
    );
    expect(row?.['leased']).toBe(false);
    expect(row?.['leaseExpiryDay']).toBeNull();
  });
});

describe('R-03 / R-12 roll binding and window', () => {
  test('a roll order needs an attached roller and its published 75 hp', () => {
    const state = withRoller(baseState());
    const bare = activateRoll(state);
    expect(bare.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(dataOf(bare)['requiredPowerHp']).toBe(75);
    const attached = activateRoll(state, { attachmentId: 'M-ROLLER' });
    expect(attached.code).toBe('OK');
  });

  test('fleet-wide capability alone cannot dispatch a bare tractor', () => {
    const state = withRoller(baseState());
    const order = proposedRollOrder(state);
    const verdict = machineCapabilityVerdict(
      state,
      order,
      tractor(state),
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('a late post-sowing pass is refused; an in-window pass is not', () => {
    const state = withRoller(baseState());
    const target = field(state);
    const stand = {
      ...target,
      cropStand: {
        cropId: 'corn' as const,
        plantingYear: state.clock.yearIndex,
        plantingDay: 121,
        stage: 'planted' as const,
        populationFactor: 1,
        yieldPotentialPerAcre: 180,
      },
    };
    const withStand = {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0 ? stand : candidate,
      ),
    };
    const late = {
      ...withStand,
      clock: { ...withStand.clock, day: 127 },
    };
    const refused = activateRoll(late as FarmState, {
      attachmentId: 'M-ROLLER',
    });
    expect(refused.code).toBe('ROLL_WINDOW_CLOSED');
    expect(dataOf(refused)['enablingTool']).toBe('manage_work_windows');
    expect(dataOf(refused)['windowDays']).toBe(5);
    const inWindow = {
      ...withStand,
      clock: { ...withStand.clock, day: 123 },
    };
    expect(
      activateRoll(inWindow as FarmState, { attachmentId: 'M-ROLLER' }).code,
    ).toBe('OK');
  });
});

describe('R-04 / R-12 rolling moves state and discloses useless passes', () => {
  test('a fit in-window roll breaks crust and recovers emerged plants', () => {
    const state = baseState();
    const target = field(state);
    const planted = {
      ...target,
      soil: { ...target.soil, saturation: 0.4 },
      cropStand: {
        cropId: 'corn' as const,
        plantingYear: state.clock.yearIndex,
        plantingDay: 121,
        stage: 'planted' as const,
        populationFactor: 1,
        yieldPotentialPerAcre: 180,
        crustRain48hMm: 12,
        crustLossPct: 20,
        emergedPlantsPerAcre: 20000,
      },
    };
    const withStand = {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0 ? planted : candidate,
      ),
    };
    const clock = { ...state.clock, yearIndex: 0, day: 123 };
    const rolled = applyFieldOperationCompletion(
      withStand as FarmState,
      completionOrder(withStand as FarmState),
      clock,
    );
    const stand = rolled.fields[0]?.cropStand;
    expect(stand?.crustRain48hMm).toBeLessThan(12);
    expect(stand?.crustLossPct).toBeLessThan(20);
    expect(stand?.emergedPlantsPerAcre ?? 0).toBeGreaterThan(20000);
    expect(rolled.fields[0]?.establishmentBonusPct).toBeGreaterThan(0);
  });

  test('a wet roll raises crust loss and earns no bonus', () => {
    const state = baseState();
    const target = field(state);
    const wet = {
      ...target,
      soil: { ...target.soil, saturation: 0.9 },
      cropStand: {
        cropId: 'corn' as const,
        plantingYear: state.clock.yearIndex,
        plantingDay: 121,
        stage: 'planted' as const,
        populationFactor: 1,
        yieldPotentialPerAcre: 180,
        crustRain48hMm: 10,
        crustLossPct: 10,
        emergedPlantsPerAcre: 20000,
      },
    };
    const withStand = {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0 ? wet : candidate,
      ),
    };
    const clock = { ...state.clock, yearIndex: 0, day: 123 };
    const rolled = applyFieldOperationCompletion(
      withStand as FarmState,
      completionOrder(withStand as FarmState),
      clock,
    );
    const stand = rolled.fields[0]?.cropStand;
    expect(stand?.crustRain48hMm).toBeGreaterThan(10);
    expect(stand?.crustLossPct).toBeGreaterThan(10);
    expect(rolled.fields[0]?.establishmentBonusPct ?? 0).toBe(0);
  });

  test('a late roll emits a disclosed window notice and a pre-plant roll is explicit', () => {
    const state = baseState();
    const target = field(state);
    const planted = {
      ...target,
      soil: { ...target.soil, saturation: 0.4 },
      cropStand: {
        cropId: 'corn' as const,
        plantingYear: state.clock.yearIndex,
        plantingDay: 121,
        stage: 'planted' as const,
        populationFactor: 1,
        yieldPotentialPerAcre: 180,
      },
    };
    const withStand = {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0 ? planted : candidate,
      ),
    };
    const late = applyFieldOperationCompletion(
      withStand as FarmState,
      completionOrder(withStand as FarmState),
      { ...state.clock, yearIndex: 0, day: 128 },
    );
    expect(
      late.notices.some((notice) => notice.code === 'ROLL_WINDOW_CLOSED'),
    ).toBe(true);
    const prePlant = {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0 ? { ...candidate, cropStand: undefined } : candidate,
      ),
    };
    const firm = applyFieldOperationCompletion(
      prePlant as FarmState,
      completionOrder(prePlant as FarmState),
      { ...state.clock, yearIndex: 0, day: 100 },
    );
    expect(
      firm.notices.some((notice) => notice.code === 'ROLL_PRE_PLANT'),
    ).toBe(true);
  });

  test('a roll stamped before sowing reaches the plant-settlement leg', () => {
    const state = baseState();
    const target = field(state);
    const rolledField = {
      ...target,
      cropStand: undefined,
      lastRollYearIndex: 0,
      lastRollDay: 119,
    };
    const withRoll = {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0 ? rolledField : candidate,
      ),
    };
    const plantClock = { ...state.clock, yearIndex: 0, day: 121 };
    const crop = catalog.crops.crops.find((item) => item.id === 'corn');
    if (crop === undefined) throw new Error('missing corn catalog row');
    const seedRate = effectivePlantingSeedRate(crop);
    const plantOrder: WorkOrderState = {
      ...completionOrder(state, 'WO-PLANT'),
      operation: 'plant',
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: seedRate.quantity * target.acres,
        seedUnit: seedRate.unit,
        populationFactor: 1,
      },
    } as WorkOrderState;
    const settled = applyCropWorkOrderCompletion(
      withRoll as FarmState,
      plantOrder,
      catalog.crops,
      plantClock,
    );
    expect(settled.fields[0]?.establishmentBonusPct ?? 0).toBeGreaterThan(0);
  });
});

describe('R-05 / R-06 laid-up and grounded orders pause and recover', () => {
  test('a laid-up roller blocks binding; a priced un-lay clears it', () => {
    const state = withRoller(baseState());
    const laid = invoke('lay_up_machine', state, { machineId: 'M-ROLLER' });
    expect(laid.code).toBe('OK');
    const refused = activateRoll(laid.state, { attachmentId: 'M-ROLLER' });
    expect(refused.code).toBe('MACHINE_LAID_UP');
    expect(dataOf(refused)['enablingTool']).toBe('unlay_machine');
    const restored = invoke('unlay_machine', laid.state, {
      machineId: 'M-ROLLER',
    });
    expect(restored.code).toBe('OK');
    expect(
      restored.state.machinery.machines.find(
        (machine) => machine.machineId === 'M-ROLLER',
      )?.laidUp,
    ).toBeUndefined();
    expect(
      activateRoll(restored.state, { attachmentId: 'M-ROLLER' }).code,
    ).toBe('OK');
  });

  test('a grounded machine pauses an already-active order', () => {
    const state = withRoller(baseState());
    const unit = { ...tractor(state), condition: 39 };
    const withGrounded = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === TRACTOR_ID ? unit : machine,
        ),
      },
    };
    const order: WorkOrderState = {
      ...proposedRollOrder(withGrounded),
      status: 'active',
      machineId: TRACTOR_ID,
      operatorId: 'W-owner',
    };
    const withOrder = {
      ...withGrounded,
      workOrders: [...withGrounded.workOrders, order],
    };
    const result = runScheduler(
      withOrder,
      8,
      withOrder.clock,
      undefined,
      undefined,
      'roller-test',
      catalog.equipment,
    );
    const after = result.state.workOrders.find(
      (candidate) => candidate.id === order.id,
    );
    expect(after?.status).toBe('paused_operator');
    expect(after?.pausedReason).toContain('grounded_until_serviced');
  });
});

describe('R-07 yard repair always prices skill and crew hours', () => {
  test('a low-skill operator is refused even when workerId is omitted', () => {
    const state = baseState();
    const withLowSkill: FarmState = {
      ...state,
      labour: {
        workers: [
          ...(state.labour?.workers ?? []).filter(
            (worker) => worker.id !== 'W-owner',
          ),
          {
            id: 'W-owner',
            role: 'owner',
            skill: 0.4,
            hourlyWageCents: 0,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
      },
      inventory: [
        ...state.inventory,
        {
          id: 'L-PARTS',
          productId: 'spare-parts',
          quantity: 1,
          unit: 'count',
          valueCents: 1000,
        },
      ],
    };
    const result = invoke('repair_machine', withLowSkill, {
      machineId: TRACTOR_ID,
      vendor: 'yard',
      conditionGain: 10,
    });
    expect(result.code).toBe('INSUFFICIENT_SKILL');
    expect(result.state).toBe(withLowSkill);
  });

  test('a qualified owner pays four hours of fatigue for the yard discount', () => {
    const state = baseState();
    const withParts: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          fatigue: 10,
          sleepDebt: 0,
          stress: 0,
          consecutiveWorkDays: 0,
        },
      },
      inventory: [
        ...state.inventory,
        {
          id: 'L-PARTS',
          productId: 'spare-parts',
          quantity: 1,
          unit: 'count',
          valueCents: 1000,
        },
      ],
    };
    const before = withParts.extendedSystems?.wellbeing?.fatigue ?? 0;
    const result = invoke('repair_machine', withParts, {
      machineId: TRACTOR_ID,
      vendor: 'yard',
      conditionGain: 10,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThanOrEqual(4);
    expect(
      result.state.extendedSystems?.wellbeing?.fatigue ?? 0,
    ).toBeGreaterThan(before);
  });
});

describe('R-08 implements without a catalog tank cannot be refuelled', () => {
  test('refusing a roller leaves ledger and tank untouched; a tractor still fills', () => {
    const state = withRoller(baseState());
    const refused = invoke('refuel', state, {
      machineId: 'M-ROLLER',
      litres: 100,
    });
    expect(refused.code).toBe('POWER_UNIT_REQUIRED');
    expect(refused.state).toBe(state);
    const drained = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === TRACTOR_ID
            ? { ...machine, fuelTankL: 0 }
            : machine,
        ),
      },
    };
    const filled = invoke('refuel', drained, {
      machineId: TRACTOR_ID,
      litres: 10,
    });
    expect(filled.code).toBe('OK');
  });
});

describe('R-09 service is a dispatch gate on both intervals', () => {
  test('an overdue roller cannot be dispatched until service is posted', () => {
    const state = withRoller(baseState());
    const unit: MachineState = {
      ...tractor(state),
      engineHours: 200,
      lastServiceEngineHours: 0,
    };
    const withOverdue = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === TRACTOR_ID ? unit : machine,
        ),
      },
    };
    const boundOrder = {
      ...proposedRollOrder(withOverdue),
      configuredAttachmentId: 'roller',
    };
    const verdict = machineCapabilityVerdict(
      withOverdue,
      boundOrder,
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('DUE_SERVICE');
    const serviced: MachineState = { ...unit, lastServiceEngineHours: 200 };
    expect(
      machineCapabilityVerdict(withOverdue, boundOrder, serviced, catalogView)
        .ok,
    ).toBe(true);
  });
});

describe('R-02 lease expiry removes capacity', () => {
  test('a lease expired at the night boundary is repossessed', () => {
    const state = baseState();
    const leased = invoke('lease_machine', state, {
      equipmentId: 'roller',
      machineId: 'M-EXPIRE',
    });
    const leaseId = String(dataOf(leased)['machineId']);
    const machine = leased.state.machinery.machines.find(
      (candidate) => candidate.machineId === leaseId,
    );
    if (machine === undefined) throw new Error('missing leased machine');
    const day = machine.leaseExpiryDay ?? 1;
    const yearIndex = machine.leaseExpiryYearIndex ?? 0;
    const verdict = machineCapabilityVerdict(
      { ...leased.state, clock: { ...leased.state.clock, yearIndex, day } },
      proposedRollOrder(leased.state),
      machine,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('MACHINE_NOT_DELIVERED');
    expect(verdict.data.reason).toBe('lease_expired');
  });
});

describe('R-01 / R-13 no phantom condition or calibration stamp', () => {
  test('a rejected calibration writes no stamp and no ledger entry', () => {
    const state = withRoller(baseState());
    const result = invoke('calibrate_equipment', state, {
      machineId: 'M-ROLLER',
      kind: 'tyres',
    });
    expect(result.state).toBe(state);
    expect(result.state.ledger).toBe(state.ledger);
    expect(cropOrdinal(0, 1)).toBe(1);
  });
});

describe('ROLLER-01 zoned roll settles the stand agronomically', () => {
  function zonedRollState(
    plantingDay: number,
    rollDay: number,
  ): {
    readonly state: FarmState;
    readonly zone: { readonly id: string; readonly acres: number };
  } {
    const state = withRoller(baseState());
    const target = field(state);
    const firstZone = target.zones?.[0];
    if (firstZone === undefined) throw new Error('missing opening zone');
    const corn = catalog.crops.crops.find((item) => item.id === 'corn');
    if (corn === undefined) throw new Error('missing corn catalog row');
    const seedRate = effectivePlantingSeedRate(corn);
    const plantOrder: WorkOrderState = {
      ...completionOrder(state, 'WO-PLANT'),
      operation: 'plant',
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: seedRate.quantity * target.acres,
        seedUnit: seedRate.unit,
        populationFactor: 1,
      },
    } as WorkOrderState;
    const planted = applyCropWorkOrderCompletion(
      state,
      plantOrder,
      catalog.crops,
      clockAtTick((plantingDay - 1) * 4),
    );
    const stressed = {
      ...planted,
      clock: clockAtTick((rollDay - 1) * 4),
      fields: planted.fields.map((candidate, index) => {
        if (index !== 0) return candidate;
        const stand = candidate.cropStand;
        if (stand === undefined) throw new Error('missing planted stand');
        return {
          ...candidate,
          residueKgHa: 1000,
          soil: { ...candidate.soil, saturation: 0.4 },
          cropStand: {
            ...stand,
            crustRain48hMm: 12,
            crustLossPct: 20,
            emergedPlantsPerAcre: 20000,
            targetPlantsPerAcre: 32000,
            yieldPotentialPerAcre: 180,
          },
        };
      }),
    };
    return {
      state: stressed,
      zone: { id: firstZone.id, acres: firstZone.acres },
    };
  }

  function zonedRollOrder(
    state: FarmState,
    zone: { readonly id: string; readonly acres: number },
  ): FarmState {
    const target = field(state);
    const created = createOperationWorkOrder(state, 'roll', {
      fieldId: target.id,
      zones: [{ id: zone.id, acres: zone.acres }],
      implementWidthM: 6.1,
      speedKmh: 8,
    });
    if (created.code !== 'OK') {
      throw new Error(`roll order refused: ${created.code}`);
    }
    const proposed = created.state.workOrders.at(-1);
    if (proposed === undefined) throw new Error('missing roll order');
    const active = activateWorkOrder(
      reserveWorkOrder(proposed, TRACTOR_ID, 'W-owner'),
      0,
    );
    return { ...created.state, workOrders: [active] };
  }

  test('a zoned in-window roll breaks crust, recovers stand and earns the bonus', () => {
    const { state, zone } = zonedRollState(121, 123);
    const seeded = zonedRollOrder(state, zone);
    const before = field(seeded);
    const scheduler = createSchedulerSystem({
      resources: { crew: 2, machines: 1, trucks: 0 },
    });
    let current = seeded;
    for (let tickIndex = 0; tickIndex < 80; tickIndex += 1) {
      current = runTick(current, [scheduler], undefined, undefined, {
        allowPartialSystems: true,
      });
      if (current.workOrders[0]?.status === 'complete') break;
    }
    expect(current.workOrders[0]?.status).toBe('complete');
    const after = field(current);
    const stand = after.cropStand;
    expect(stand?.crustLossPct ?? 0).toBeLessThan(
      before.cropStand?.crustLossPct ?? 0,
    );
    expect(stand?.emergedPlantsPerAcre ?? 0).toBeGreaterThan(
      before.cropStand?.emergedPlantsPerAcre ?? 0,
    );
    expect(stand?.yieldPotentialPerAcre ?? 0).toBeCloseTo(180 * 1.025, 3);
    expect(after.residueKgHa ?? 0).toBeLessThan(before.residueKgHa ?? 0);
    expect(after.lastRollDay).toBe(123);
  });

  test('a zoned late roll emits ROLL_WINDOW_CLOSED and gains no bonus', () => {
    const { state, zone } = zonedRollState(121, 128);
    const seeded = zonedRollOrder(state, zone);
    const scheduler = createSchedulerSystem({
      resources: { crew: 2, machines: 1, trucks: 0 },
    });
    let current = seeded;
    for (let tickIndex = 0; tickIndex < 80; tickIndex += 1) {
      current = runTick(current, [scheduler], undefined, undefined, {
        allowPartialSystems: true,
      });
      if (current.workOrders[0]?.status === 'complete') break;
    }
    expect(current.workOrders[0]?.status).toBe('complete');
    expect(
      current.notices.some((notice) => notice.code === 'ROLL_WINDOW_CLOSED'),
    ).toBe(true);
    // The late pass settles residue but neither gains the 1.025 yield leg
    // nor penalises the stand.
    expect(field(current).cropStand?.yieldPotentialPerAcre).toBeCloseTo(180, 3);
    expect(field(current).residueKgHa ?? 0).toBeLessThan(1000);
  });
});

describe('ROLLER-R-02 crustingStandFactor is a test-only deprecated alias', () => {
  function srcFiles(dir: string): string[] {
    const entries: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) entries.push(...srcFiles(path));
      else if (entry.name.endsWith('.ts')) entries.push(path);
    }
    return entries;
  }

  test('no src module calls crustingStandFactor outside its definition', () => {
    const srcDir = new URL('../../../src/farmbench/engine', import.meta.url)
      .pathname;
    const offenders = srcFiles(srcDir).filter((path) => {
      if (path.endsWith('timing-curves.ts')) return false;
      return readFileSync(path, 'utf8').includes('crustingStandFactor');
    });
    expect(offenders).toEqual([]);
  });
});

describe('ROLLER-03 mudWorkHours counts only saturated-ground work', () => {
  function freshRoller(): MachineState {
    return rollerMachine('M-MUD');
  }

  test('a fit warm pass and a frozen pass do not add mud hours; a saturated pass does', () => {
    const fit = applyMachineWear(freshRoller(), {
      hours: 2,
      wearFactor: 1,
      weather: { waterFraction: 0.4, temperatureC: 15 },
    });
    expect(fit.mudWorkHours ?? 0).toBe(0);
    const frozen = applyMachineWear(freshRoller(), {
      hours: 2,
      wearFactor: 1,
      weather: { waterFraction: 0.4, temperatureC: -3 },
    });
    expect(frozen.mudWorkHours ?? 0).toBe(0);
    expect(frozen.weatherWearDeltaPct ?? 0).toBeGreaterThan(0);
    const forced = applyMachineWear(freshRoller(), {
      hours: 2,
      wearFactor: 1,
      weather: { waterFraction: 0.4, temperatureC: 15, trafficOverride: true },
    });
    expect(forced.mudWorkHours ?? 0).toBe(0);
    const muddy = applyMachineWear(freshRoller(), {
      hours: 2,
      wearFactor: 1,
      weather: { waterFraction: 0.9, temperatureC: 15 },
    });
    expect(muddy.mudWorkHours ?? 0).toBe(2);
  });
});
