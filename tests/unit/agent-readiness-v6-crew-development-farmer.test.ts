/** Regression coverage for agent-readiness v6 crew-development-farmer CW-04..CW-12. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { delegateWorkOrder } from '../../src/farmbench/engine/delegation.ts';
import type { WorkerState } from '../../src/farmbench/engine/labor.ts';
import { recordOperatorHoursWorked } from '../../src/farmbench/engine/labor.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../../src/farmbench/engine/scheduler/capacity.ts';
import { operatorQualifiedForOperation } from '../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  type WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  delegatedJobCostCents,
  delegatedJobCostCentsForOrder,
  estimatedWorkOrderCostCents,
  MAX_SPEND_AUTHORITY_CENTS,
  runDutyRound,
  setSpendLimit,
  setStandingDuty,
  standingDutiesFor,
  withinSpendAuthority,
  workerSkillFactor,
} from '../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

const SEED = 'crew-development-farmer-v6';
const catalog = await loadCatalogBundle();

// @lat: [[machinery-labor#Worker skill, authority, and standing rosters]]

function base(): FarmState {
  return buildStartingState(catalog);
}

function hand(id: string, overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id,
    role: 'operator',
    skill: 0.9,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    morale: 75,
    certifications: ['equipment_training'],
    ...overrides,
  };
}

function withWorkers(
  state: FarmState,
  workers: readonly WorkerState[],
  seams: FarmState['workerSeams'] = [],
): FarmState {
  return {
    ...state,
    labour: { workers: [...workers], wagesPayableCents: 0 },
    workerSeams: seams,
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function tillOrder(state: FarmState, id: string, acres = 10): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return queueWorkOrder(
    createWorkOrder({
      id,
      operation: 'till',
      fieldId: field.id,
      acres,
      createdTick: 0,
      plan: planOperation(
        { acres, widthM: 100, lengthM: 100 },
        { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
      ),
    }),
    'test',
  );
}

describe('CW-04 APPROVAL_REQUIRED names the real recovery action', () => {
  test('hint points at manage_workforce action=spend_limit and clears the gate', () => {
    const baseState = base();
    const state = withWorkers(
      baseState,
      [hand('W-CW04')],
      [
        {
          workerId: 'W-CW04',
          specialty: 'machine_operator',
          spendLimitCents: 1,
        },
      ],
    );
    const order = tillOrder(state, 'WO-CW04');
    const seeded: FarmState = { ...state, workOrders: [order] };
    const refused = invoke('delegate_work_order', seeded, {
      work_order_id: order.id,
      worker_id: 'W-CW04',
    });
    expect(refused.code).toBe('APPROVAL_REQUIRED');
    expect(refused.data).toMatchObject({
      enablingTool: 'manage_workforce',
      argument: 'action=spend_limit',
      workerId: 'W-CW04',
    });
    const costCents = (refused.data as { costCents: number }).costCents;
    // An autonomy policy alone cannot change spend authority.
    const autonomy = invoke('set_autonomy_policy', seeded, {
      workerId: 'W-CW04',
      reviewThreshold: 0.5,
    });
    expect(autonomy.code).toBe('FOREMAN_NOT_AUTHORISED');
    const stillRefused = invoke('delegate_work_order', autonomy.state, {
      workOrderId: order.id,
      workerId: 'W-CW04',
    });
    expect(stillRefused.code).toBe('APPROVAL_REQUIRED');
    // Following the hint clears the gate.
    const raised = invoke('manage_workforce', seeded, {
      action: 'spend_limit',
      worker_id: 'W-CW04',
      limit_cents: costCents,
    });
    expect(raised.code).toBe('OK');
    const accepted = invoke('delegate_work_order', raised.state, {
      workOrderId: order.id,
      workerId: 'W-CW04',
    });
    expect(accepted.code).toBe('OK');
  });
});

describe('CW-05 spend authority compares the order cost estimate', () => {
  test('a real cost estimate replaces the area proxy at delegation', () => {
    const state = withWorkers(
      base(),
      [hand('W-CW05')],
      [
        {
          workerId: 'W-CW05',
          specialty: 'machine_operator',
          spendLimitCents: 1,
        },
      ],
    );
    const order = tillOrder(state, 'WO-CW05', 40);
    const estimate = delegatedJobCostCentsForOrder(state, order, 'W-CW05');
    expect(estimate).toBeGreaterThan(5_000);
    expect(estimate).not.toBe(40 * 1_800);
    const below: FarmState = {
      ...state,
      workerSeams: [
        {
          workerId: 'W-CW05',
          specialty: 'machine_operator',
          spendLimitCents: estimate - 1,
        },
      ],
      workOrders: [order],
    };
    const refused = delegateWorkOrder(below, order.id, 'W-CW05');
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.code).toBe('APPROVAL_REQUIRED');
      expect(refused.data?.['costCents']).toBe(estimate);
    }
    const above: FarmState = {
      ...below,
      workerSeams: [
        {
          workerId: 'W-CW05',
          specialty: 'machine_operator',
          spendLimitCents: estimate,
        },
      ],
    };
    const accepted = delegateWorkOrder(above, order.id, 'W-CW05');
    expect(accepted.ok).toBe(true);
  });

  test('a cheap order binds and a rate-less order keeps the base floor', () => {
    const state = withWorkers(
      base(),
      [hand('W-CW05B')],
      [
        {
          workerId: 'W-CW05B',
          specialty: 'machine_operator',
          spendLimitCents: 5_000,
        },
      ],
    );
    const small = tillOrder(state, 'WO-CW05-SMALL', 1);
    const smallEstimate = delegatedJobCostCentsForOrder(
      state,
      small,
      'W-CW05B',
    );
    expect(smallEstimate).toBeLessThan(5_000);
    const smallState: FarmState = { ...state, workOrders: [small] };
    const smallResult = delegateWorkOrder(smallState, small.id, 'W-CW05B');
    expect(smallResult.ok).toBe(true);

    const noRate: WorkOrderState = {
      ...small,
      id: 'WO-CW05-NORATE',
      areaRateAcH: 0,
    };
    expect(
      estimatedWorkOrderCostCents(state, noRate, 'W-CW05B'),
    ).toBeUndefined();
    expect(delegatedJobCostCentsForOrder(state, noRate, 'W-CW05B')).toBe(5_000);
    expect(delegatedJobCostCents(0)).toBe(5_000);
  });
});

describe('CW-06 manual run_round is cadence- and shift-idempotent', () => {
  test('a repeated round in one phase is refused and charged once', () => {
    const baseState = base();
    const herd = baseState.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const state = withWorkers(
      baseState,
      [hand('W-CW06', { skill: 1 })],
      [{ workerId: 'W-CW06' }],
    );
    const booked = setStandingDuty(
      state,
      'water',
      ['W-CW06'],
      1,
      state.clock,
      herd.id,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new Error('booking failed');
    const cashBefore = booked.state.finance.cashCents;
    const first = invoke('manage_workforce', booked.state, {
      action: 'run_round',
      duty_id: booked.data.id,
      worker_id: 'W-CW06',
    });
    expect(first.code).toBe('OK');
    const second = invoke('manage_workforce', first.state, {
      action: 'run_round',
      dutyId: booked.data.id,
      workerId: 'W-CW06',
    });
    expect(second.code).toBe('NOT_DUE');
    expect(second.state).toBe(first.state);
    expect(first.state.finance.cashCents).toBe(cashBefore);
    expect(standingDutiesFor(first.state)?.completions).toHaveLength(1);
    const nextDay = invoke(
      'manage_workforce',
      {
        ...first.state,
        clock: { ...first.state.clock, day: first.state.clock.day + 1 },
      },
      {
        action: 'run_round',
        dutyId: booked.data.id,
        workerId: 'W-CW06',
      },
    );
    expect(nextDay.code).toBe('OK');
    expect(
      standingDutiesFor(nextDay.state)?.completions.filter(
        (entry) => entry.dutyId === booked.data.id,
      ),
    ).toHaveLength(2);
  });

  test('a hand already at its daily shift cap is refused with end_day', () => {
    const state = withWorkers(
      base(),
      [hand('W-CW06B', { skill: 1 })],
      [{ workerId: 'W-CW06B' }],
    );
    const booked = setStandingDuty(state, 'clean', ['W-CW06B'], 1, state.clock);
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new Error('booking failed');
    const absoluteDay = state.clock.yearIndex * 365 + state.clock.day - 1;
    const loaded = recordOperatorHoursWorked(
      booked.state,
      'W-CW06B',
      12,
      absoluteDay,
    );
    const refused = runDutyRound(
      loaded,
      booked.data.id,
      'W-CW06B',
      loaded.clock,
    );
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.code).toBe('OPERATOR_EXHAUSTED');
      expect(refused.data?.['enablingTool']).toBe('advance_one_day');
    }
  });
});

describe('CW-07 specialty reaches harvest settlement quality', () => {
  test('matching specialty lifts workerSkillFactor inside the band', () => {
    const state = withWorkers(
      base(),
      [hand('W-SPEC'), hand('W-PLAIN')],
      [
        { workerId: 'W-SPEC', specialty: 'machine_operator' },
        { workerId: 'W-PLAIN' },
      ],
    );
    const matched = workerSkillFactor(state, 'W-SPEC', 'harvest');
    const plain = workerSkillFactor(state, 'W-PLAIN', 'harvest');
    expect(matched).toBeGreaterThan(plain);
    expect(matched).toBeLessThanOrEqual(1.1);
    expect(matched).toBeGreaterThan(workerSkillFactor(state, 'W-SPEC'));
    expect(operatorQualifiedForOperation(state, 'W-SPEC', 'harvest')).toBe(
      true,
    );
    expect(operatorQualifiedForOperation(state, 'W-PLAIN', 'harvest')).toBe(
      false,
    );
    // Capacity stays a headcount effect, not a specialty effect.
    expect(capacityResourcesForState(state).crew).toBe(3);
    expect(
      capacityResourcesForState(
        withWorkers(
          base(),
          [hand('W-SPEC')],
          [{ workerId: 'W-SPEC', specialty: 'machine_operator' }],
        ),
      ).crew,
    ).toBe(2);
  });
});

describe('CW-08 train_worker cert branch is consistent and correctly priced', () => {
  test('training-only debits $125 and leaves certifications unchanged', () => {
    const state = withWorkers(base(), [hand('W-CW08', { certifications: [] })]);
    const cash = state.finance.cashCents;
    const result = invoke('train_worker', state, { workerId: 'W-CW08' });
    expect(result.code).toBe('OK');
    const worker = result.state.labour?.workers.find(
      (entry) => entry.id === 'W-CW08',
    );
    expect(worker?.skill).toBeCloseTo(1.0, 5);
    expect(worker?.certifications ?? []).toEqual([]);
    expect(result.state.finance.cashCents).toBe(cash - 12_500);
  });

  test('a max-skill hand can still sit a $60 exam with only $70 cash', () => {
    const state = withWorkers(
      base(),
      [hand('W-CW08B', { skill: 2, certifications: [] })],
      [],
    );
    const broke: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 7_000 },
    };
    const result = invoke('train_worker', broke, {
      workerId: 'W-CW08B',
      certification: 'equipment_training',
    });
    expect(['OK', 'CERT_EXAM_FAILED']).toContain(result.code);
    expect(result.code).not.toBe('SKILL_CAPPED');
    expect(result.code).not.toBe('INSUFFICIENT_FUNDS');
    expect(result.data?.['costCents']).toBe(6_000);
  });

  test('an already-held certificate returns ALREADY_CONTAINED with no charge', () => {
    const state = withWorkers(base(), [
      hand('W-CW08C', { certifications: ['equipment_training'] }),
    ]);
    const cash = state.finance.cashCents;
    const result = invoke('train_worker', state, {
      workerId: 'W-CW08C',
      certification: 'equipment_training',
    });
    expect(result.code).toBe('ALREADY_CONTAINED');
    expect(result.state.finance.cashCents).toBe(cash);
  });
});

describe('CW-09 re-delegation re-validates the stale binding', () => {
  test('a lowered limit surfaces APPROVAL_REQUIRED on re-delegation', () => {
    const state = withWorkers(
      base(),
      [hand('W-CW09')],
      [{ workerId: 'W-CW09', specialty: 'machine_operator' }],
    );
    const order = tillOrder(state, 'WO-CW09');
    const estimate = delegatedJobCostCentsForOrder(state, order, 'W-CW09');
    const funded: FarmState = {
      ...state,
      workerSeams: [
        {
          workerId: 'W-CW09',
          specialty: 'machine_operator',
          spendLimitCents: estimate,
        },
      ],
      workOrders: [{ ...order, operatorId: 'W-CW09' }],
    };
    const ok = delegateWorkOrder(funded, order.id, 'W-CW09');
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.state).toBe(funded);
    const lowered: FarmState = {
      ...funded,
      workerSeams: [
        {
          workerId: 'W-CW09',
          specialty: 'machine_operator',
          spendLimitCents: estimate - 1,
        },
      ],
    };
    const refused = delegateWorkOrder(lowered, order.id, 'W-CW09');
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('APPROVAL_REQUIRED');
  });

  test('a lost specialty surfaces OPERATOR_NOT_QUALIFIED', () => {
    const state = withWorkers(
      base(),
      [hand('W-CW09B')],
      [{ workerId: 'W-CW09B' }],
    );
    const order = tillOrder(state, 'WO-CW09B');
    const seeded: FarmState = {
      ...state,
      workerSeams: [{ workerId: 'W-CW09B', spendLimitCents: 10_000_000 }],
      workOrders: [{ ...order, operatorId: 'W-CW09B' }],
    };
    const result = delegateWorkOrder(
      seeded,
      order.id,
      'W-CW09B',
      'W-owner',
      (candidate, operation, candidateOrder) =>
        operatorQualifiedForOperation(
          seeded,
          candidate,
          operation,
          candidateOrder,
        ),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
  });
});

describe('CW-10 spend limit clears and stays bounded', () => {
  test('a limit can be set and cleared without weakening fail-closed', () => {
    const state = withWorkers(
      base(),
      [hand('W-CW10')],
      [{ workerId: 'W-CW10' }],
    );
    const set = setSpendLimit(state, 'W-CW10', 50_000);
    expect(set.ok).toBe(true);
    if (!set.ok) throw new Error('set failed');
    expect(
      set.state.workerSeams?.find((seam) => seam.workerId === 'W-CW10')
        ?.spendLimitCents,
    ).toBe(50_000);
    expect(withinSpendAuthority(set.state, 'W-CW10', 1)).toBe(true);
    const cleared = setSpendLimit(set.state, 'W-CW10', null);
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) throw new Error('clear failed');
    const seam = cleared.state.workerSeams?.find(
      (entry) => entry.workerId === 'W-CW10',
    );
    expect(seam?.spendLimitCents).toBeUndefined();
    expect(withinSpendAuthority(cleared.state, 'W-CW10', 1)).toBe(false);
    const toolClear = invoke('manage_workforce', set.state, {
      action: 'spend_limit',
      workerId: 'W-CW10',
      clear: true,
    });
    expect(toolClear.code).toBe('OK');
    expect(
      toolClear.state.workerSeams?.find((seam) => seam.workerId === 'W-CW10')
        ?.spendLimitCents,
    ).toBeUndefined();
    const over = setSpendLimit(state, 'W-CW10', MAX_SPEND_AUTHORITY_CENTS + 1);
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.code).toBe('AUTHORITY_EXCEEDED');
    const missing = setSpendLimit(state, 'W-NOPE', 100);
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.code).toBe('UNKNOWN_WORKER');
  });
});

describe('CW-11 herd-less roster is an explicit labour reservation', () => {
  test('herd scope records care and reports careScope', () => {
    const baseState = base();
    const herd = baseState.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const state = withWorkers(
      baseState,
      [hand('W-CW11', { skill: 1 })],
      [{ workerId: 'W-CW11', specialty: 'stockperson' }],
    );
    const booked = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'vaccinate',
      assignees: ['W-CW11'],
      intervalDays: 1,
      herdId: herd.id,
    });
    expect(booked.code).toBe('OK');
    expect(booked.data?.['careScope']).toBe('herd');
    const round = invoke('manage_workforce', booked.state, {
      action: 'run_round',
      dutyId: `DUTY-vaccinate-${herd.id}`,
      workerId: 'W-CW11',
    });
    expect(round.code).toBe('OK');
    expect(round.data?.['careScope']).toBe('herd');
    expect(
      round.state.livestock[0]?.care?.recentTasks?.some(
        (entry) => entry.task === 'vaccinate',
      ),
    ).toBe(true);
  });

  test('a farm-level duty marks reservation_only and leaves care untouched', () => {
    const baseState = base();
    const state = withWorkers(
      baseState,
      [hand('W-CW11B', { skill: 1 })],
      [{ workerId: 'W-CW11B' }],
    );
    const before = JSON.stringify(state.livestock[0]?.care ?? null);
    const booked = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'clean',
      assignees: ['W-CW11B'],
      intervalDays: 1,
    });
    expect(booked.code).toBe('OK');
    expect(booked.data?.['careScope']).toBe('reservation_only');
    const round = invoke('manage_workforce', booked.state, {
      action: 'run_round',
      dutyId: 'DUTY-clean-farm',
      workerId: 'W-CW11B',
    });
    expect(round.code).toBe('OK');
    expect(round.data?.['careScope']).toBe('reservation_only');
    expect(JSON.stringify(round.state.livestock[0]?.care ?? null)).toBe(before);
  });
});

describe('CW-12 set_worker_schedule preserves timeOffDays when omitted', () => {
  test('editing shiftHours keeps approved leave; explicit 0 clears it', () => {
    const state = withWorkers(base(), [
      hand('W-CW12', { shiftHours: 8, timeOffDays: 5 }),
    ]);
    const edited = invoke('set_worker_schedule', state, {
      workerId: 'W-CW12',
      shiftHours: 6,
    });
    expect(edited.code).toBe('OK');
    const preserved = edited.state.labour?.workers.find(
      (worker) => worker.id === 'W-CW12',
    );
    expect(preserved?.shiftHours).toBe(6);
    expect(preserved?.timeOffDays).toBe(5);
    const cleared = invoke('set_worker_schedule', edited.state, {
      workerId: 'W-CW12',
      timeOffDays: 0,
    });
    expect(cleared.code).toBe('OK');
    expect(
      cleared.state.labour?.workers.find((worker) => worker.id === 'W-CW12')
        ?.timeOffDays,
    ).toBe(0);
  });
});
