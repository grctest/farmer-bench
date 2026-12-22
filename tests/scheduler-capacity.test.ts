/** Scheduler capacity and verify_field routing under the standard ruleset. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  ONBOARDING_HOURS_MULTIPLIER,
  onboardingHoursFactorForWorker,
} from '../src/farmbench/engine/labour-ramp.ts';
import { planOperation } from '../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../src/farmbench/engine/scheduler/capacity.ts';
import type {
  WorkOrderState,
  WorkOrderStatus,
} from '../src/farmbench/engine/scheduler/work-orders.ts';
import { createWorkOrder } from '../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  onboardingPhaseForDay,
  VAGUE_HOURS_MULTIPLIER,
} from '../src/farmbench/engine/task-assignments.ts';
import { schedulerToolEntries } from '../src/farmbench/tools/registry/scheduler.ts';
import type { ToolInvocationResult } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#scheduler-capacity]]
const catalog = await loadCatalogBundle();
const SEED = 't02-04-fixed-seed';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invokeVerify(state: FarmState, args: unknown): ToolInvocationResult {
  const entry = schedulerToolEntries.find(
    (candidate) => candidate.tool.name === 'verify_field',
  );
  if (entry === undefined) throw new Error('missing verify_field tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function workOrder(
  state: FarmState,
  id: string,
  status: WorkOrderStatus,
  machineId: string | null,
  operatorId: string | null,
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const order = createWorkOrder({
    id,
    operation: 'plant',
    fieldId: field.id,
    acres: Math.min(10, field.acres),
    plan: planOperation(
      {
        acres: Math.min(10, field.acres),
        widthM: field.widthM,
        lengthM: field.lengthM,
      },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
    effectData: {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
      planterDepthIn: 2,
      targetPopulationPerAcre: 32000,
      seedPlateId: 'corn-plate-1',
      tenderCleanoutVerified: true,
    },
  });
  return {
    ...order,
    status,
    progressPct: status === 'complete' ? 100 : 0,
    machineId,
    operatorId,
    lastProgressHours: status === 'complete' ? 1 : 0,
  };
}

describe('scheduler capacity consumes ramp and instruction clarity', () => {
  test('the crew-hours factor multiplies the onboarding ramp by persisted clarity', () => {
    const state = baseState();
    const worker = {
      id: 'W-RAMP',
      role: 'field',
      skill: 0.6,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
      hiredYearIndex: state.clock.yearIndex,
      hiredDay: state.clock.day,
    };
    const withRamp: FarmState = {
      ...state,
      labour: { workers: [worker], wagesPayableCents: 0 },
    };
    const ramp =
      1 /
      onboardingHoursFactorForWorker(
        worker,
        onboardingPhaseForDay(state.clock.day),
        state.clock,
      );
    expect(
      onboardingHoursFactorForWorker(
        worker,
        onboardingPhaseForDay(state.clock.day),
        state.clock,
      ),
    ).toBe(ONBOARDING_HOURS_MULTIPLIER);
    const plain =
      capacityResourcesForState(withRamp).effectiveCrewHoursFactor ?? 1;
    expect(plain).toBeCloseTo(ramp, 6);

    const audit = (id: string, vagueFlag: boolean) => ({
      id,
      instructionText: 'instruction',
      issuedYearIndex: state.clock.yearIndex,
      issuedDay: state.clock.day,
      vagueFlag,
    });
    const vague =
      capacityResourcesForState({
        ...withRamp,
        instructionAudits: [audit('IA-VAGUE', true)],
      }).effectiveCrewHoursFactor ?? 1;
    expect(vague).toBeCloseTo(ramp / VAGUE_HOURS_MULTIPLIER, 6);
    expect(vague).toBeLessThan(plain);

    const specific =
      capacityResourcesForState({
        ...withRamp,
        instructionAudits: [audit('IA-SPECIFIC', false)],
      }).effectiveCrewHoursFactor ?? 1;
    expect(specific).toBeCloseTo(plain, 6);
    expect(capacityResourcesForState(withRamp)).toEqual(
      capacityResourcesForState(withRamp),
    );
  });

  test('an old vague audit does not tax a different day', () => {
    const state = baseState();
    const withOldAudit: FarmState = {
      ...state,
      instructionAudits: [
        {
          id: 'IA-OLD',
          instructionText: 'instruction',
          issuedYearIndex: state.clock.yearIndex,
          issuedDay: state.clock.day - 1,
          vagueFlag: true,
        },
      ],
    };
    expect(
      capacityResourcesForState(withOldAudit).effectiveCrewHoursFactor,
    ).toBe(capacityResourcesForState(state).effectiveCrewHoursFactor);
  });
});

describe('verify_field binds through capacity-aware activation', () => {
  test('a qualified free machine and operator produce a real bound verify order', () => {
    const state = baseState();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const prior = workOrder(state, 'WO-T02-04-PRIOR', 'complete', null, null);
    const result = invokeVerify(
      { ...state, workOrders: [prior] },
      {
        workOrderId: prior.id,
        checkKind: 'dig_check',
        machineId: machine.machineId,
        operatorId: 'W-owner',
      },
    );
    expect(result.code).toBe('OK');
    const recorded = result.state.workOrders.find(
      (order) => order.operation === 'verify_field',
    );
    expect(recorded).toBeDefined();
    expect(recorded?.lastMachineId).toBe(machine.machineId);
    expect(
      result.state.workOrders.some(
        (order) => order.machineId === 'STANDALONE-AUDIT',
      ),
    ).toBe(false);
    expect(result.state.workOrders).toHaveLength(2);
    expect(
      result.state.workOrders.filter((order) => order.id === recorded?.id),
    ).toHaveLength(1);
  });

  test('a machine already bound to another order refuses instead of auditing', () => {
    const state = baseState();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const prior = workOrder(state, 'WO-T02-04-PRIOR', 'complete', null, null);
    const busy = workOrder(
      state,
      'WO-T02-04-BUSY',
      'active',
      machine.machineId,
      'W-owner',
    );
    const result = invokeVerify(
      { ...state, workOrders: [prior, busy] },
      {
        workOrderId: prior.id,
        checkKind: 'dig_check',
        machineId: machine.machineId,
        operatorId: 'W-owner',
      },
    );
    expect(result.code).toBe('MACHINE_BUSY');
    expect(result.state.workOrders).toHaveLength(2);
    expect(
      result.state.workOrders.some(
        (order) => order.operation === 'verify_field',
      ),
    ).toBe(false);
  });

  test('a vague instruction persists an audit that lowers the same-day crew factor', () => {
    const state = baseState();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const prior = workOrder(state, 'WO-T02-04-PRIOR', 'complete', null, null);
    const result = invokeVerify(
      { ...state, workOrders: [prior] },
      {
        workOrderId: prior.id,
        checkKind: 'dig_check',
        machineId: machine.machineId,
        operatorId: 'W-owner',
        instructionText: 'check it',
      },
    );
    expect(result.code).toBe('OK');
    const vague = result.state.instructionAudits ?? [];
    expect(vague.some((audit) => audit.vagueFlag === true)).toBe(true);
    expect(
      capacityResourcesForState(result.state).effectiveCrewHoursFactor,
    ).toBeLessThan(
      capacityResourcesForState(state).effectiveCrewHoursFactor ?? 1,
    );
  });
});

describe('bindable crew', () => {
  test('unavailable hands are excluded from bindable crew, not the hours basis', () => {
    const hand = (id: string, fatigue: number) => ({
      id,
      role: 'hand' as const,
      skill: 0.6,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue,
      payAccruedCents: 0,
      employed: true,
    });
    const state: FarmState = {
      ...baseState(),
      labour: {
        workers: [
          hand('W-1', 0),
          hand('W-2', 0),
          hand('W-3', 0),
          hand('W-4', 95),
          hand('W-5', 95),
        ],
        wagesPayableCents: 0,
      },
    };
    const resources = capacityResourcesForState(state);
    expect(resources.crew).toBe(6);
    expect(resources.bindableCrew).toBe(4);
    const exhausted: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: (state.labour?.workers ?? []).map((worker) => ({
          ...worker,
          fatigue: 95,
        })),
      },
    };
    expect(capacityResourcesForState(exhausted).crew).toBe(6);
    // The owner remains the one bindable slot.
    expect(capacityResourcesForState(exhausted).bindableCrew).toBe(1);
  });
});
