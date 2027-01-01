/** Regression coverage for the chore-capacity-bypass testing-readiness audit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { CareTask } from '../../../src/farmbench/engine/care.ts';
import { delegateWorkOrder } from '../../../src/farmbench/engine/delegation.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { schedulableCrewSlots } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  createWorkOrder,
  queueWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { planChore } from '../../../src/farmbench/engine/task-assignments.ts';
import {
  delegatedJobCostCentsForOrder,
  dutyHoursRequestedForState,
  dutyHoursReservedForState,
  setSpendLimit,
  setStandingDuty,
  withinSpendAuthority,
} from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function worker(id: string, overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id,
    role: 'operator',
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    ...overrides,
  };
}

function baseWith(workers: readonly WorkerState[]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: { workers: [...workers], wagesPayableCents: 0 },
  };
}

function qualifiedWorker(id: string): WorkerState {
  return worker(id, { certifications: ['equipment_training'] });
}

function queuedTillOrder(state: FarmState, id = 'WO-REG', acres = 10) {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return queueWorkOrder(
    createWorkOrder({
      id,
      operation: 'till',
      fieldId: field.id,
      acres,
      plan: planOperation(
        { acres, widthM: 100, lengthM: 100 },
        { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
      ),
      createdTick: 0,
    }),
    'regression',
  );
}

describe('F1: unset spend limit is fail-closed', () => {
  test('a fresh hire with no seam cannot be delegated to', () => {
    const state = baseWith([qualifiedWorker('W-REG')]);
    expect(withinSpendAuthority(state, 'W-REG', 10)).toBe(false);
    expect(withinSpendAuthority(state, 'W-owner', 10)).toBe(true);
    const seeded = {
      ...state,
      workerSeams: [{ workerId: 'W-REG', specialty: 'machine_operator' }],
      workOrders: [queuedTillOrder(state)],
    };
    const refused = delegateWorkOrder(seeded, 'WO-REG', 'W-REG');
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('APPROVAL_REQUIRED');
  });

  test('setting a bounded limit permits an in-budget delegation', () => {
    const state = baseWith([qualifiedWorker('W-REG')]);
    const seeded = {
      ...state,
      workerSeams: [
        { workerId: 'W-REG', specialty: 'machine_operator' as const },
      ],
      workOrders: [queuedTillOrder(state)],
    };
    const limited = setSpendLimit(seeded, 'W-REG', 100_000);
    expect(limited.ok).toBe(true);
    if (!limited.ok) throw new Error(limited.code);
    const delegated = delegateWorkOrder(limited.state, 'WO-REG', 'W-REG');
    expect(delegated.ok).toBe(true);
  });
});

describe('F2: APPROVAL_REQUIRED payload is actionable', () => {
  test('names manage_workforce and carries limit, cost and approver', () => {
    const state = baseWith([qualifiedWorker('W-REG')]);
    const seeded = {
      ...state,
      workerSeams: [
        {
          workerId: 'W-REG',
          specialty: 'machine_operator' as const,
          spendLimitCents: 100,
        },
      ],
      workOrders: [queuedTillOrder(state)],
    };
    const tool = findTool('delegate_work_order');
    if (tool === undefined) throw new TypeError('missing delegate tool');
    const result = tool.invoke(seeded, {
      workOrderId: 'WO-REG',
      workerId: 'W-REG',
    });
    expect(result.code).toBe('APPROVAL_REQUIRED');
    expect(result.data).toMatchObject({
      enablingTool: 'manage_workforce',
      argument: 'action=spend_limit',
      workerId: 'W-REG',
      limitCents: 100,
      costCents: delegatedJobCostCentsForOrder(
        seeded,
        seeded.workOrders[0],
        'W-REG',
      ),
      approverId: 'W-REG',
    });
    expect(result.state).toBe(seeded);
  });
});

describe('F3: schedulableCrewSlots respects the reserve magnitude', () => {
  test('a reserve below the crew-day budget keeps the crew', () => {
    expect(schedulableCrewSlots(3, 0)).toBe(3);
    expect(schedulableCrewSlots(3, 3.36)).toBe(3);
    expect(schedulableCrewSlots(1, 3.36)).toBe(1);
  });

  test('a reserve above the crew-day budget zeroes the slots', () => {
    expect(schedulableCrewSlots(3, 203.36)).toBe(0);
    expect(schedulableCrewSlots(2, 100)).toBe(0);
    expect(schedulableCrewSlots(0, 3.36)).toBe(0);
  });
});

describe('F4: standing duties reject duplicates and cap reserved hours', () => {
  test('duplicate assignees are refused without mutating state', () => {
    const state = baseWith([worker('W-REG')]);
    const result = setStandingDuty(
      state,
      'clean',
      ['W-REG', 'W-REG'],
      1,
      state.clock,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });

  test('reserved duty hours are capped at the assignee daily shift cap', () => {
    const state = baseWith([worker('W-REG')]);
    const duties = (
      [
        'vet',
        'shear',
        'foot_trim',
        'clean',
        'pen_cleaning',
        'vaccinate',
        'deworm',
        'feed',
        'bedding',
        'dispose',
        'milking',
        'pond',
        'breeding',
        'water',
        'inspect',
        'tank_check',
      ] as readonly CareTask[]
    ).map((task, index) => ({
      id: `DUTY-${index}`,
      task,
      assignees: ['W-REG'],
      intervalDays: 1,
      lastDoneYearIndex: 0,
      lastDoneDay: 0,
      phase: 'morning' as const,
    }));
    const oversubscribed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        standingDuties: {
          duties,
          completions: [],
        },
      },
    };
    expect(dutyHoursRequestedForState(oversubscribed)).toBeGreaterThan(12);
    expect(dutyHoursReservedForState(oversubscribed)).toBe(12);
    const tool = findTool('get_action_capacity');
    if (tool === undefined) throw new TypeError('missing capacity tool');
    const capacity = tool.invoke(oversubscribed, {});
    expect(capacity.data).toMatchObject({
      dutyHoursReserved: 12,
      dutyHoursReservedRaw: dutyHoursRequestedForState(oversubscribed),
    });
  });
});

describe('F5: spend limits require an employed worker', () => {
  test('an unemployed worker is refused', () => {
    const state = baseWith([worker('W-REG', { employed: false })]);
    const result = setSpendLimit(state, 'W-REG', 1000);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('WORKER_NOT_EMPLOYED');
    expect(result.state).toBe(state);
  });
});

describe('F6: planChore refuses an unavailable hand at the engine', () => {
  test('an injured worker cannot be planned onto a chore', () => {
    const injury = {
      kind: 'sprain' as const,
      severity: 'minor' as const,
      daysRemaining: 2,
    };
    const injured = worker('W-REG', { injury });
    const result = planChore({
      state: baseWith([injured]),
      worker: injured,
      kind: 'fence_patrol',
      hours: 4,
      instructionText: 'Patrol the north fence on F-001 and report gaps today',
      targetId: 'F-001',
      seed: 'regression',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('OPERATOR_EXHAUSTED');
      expect(result.data.enablingTool).toBe('rest_worker');
    }
  });
});
