/** Slice-11 batch fixes: workforce, delegation and labour regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  NIGHT_FATIGUE_RECOVERY_POINTS,
  type WorkerState,
} from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { upsertWorkerSeam } from '../../../src/farmbench/engine/task-assignments.ts';
import {
  advanceSprayStandingDuties,
  advanceStandingDuties,
  attemptCertification,
  CERT_EXAM_BASE_PASS_PROB,
  certExamPassProbability,
  setSprayStandingDuty,
  setStandingDuty,
  standingDutyAlerts,
} from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-11]]
const SEED = 'enh-slice-11';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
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

function workerOf(state: FarmState, id: string): WorkerState {
  const worker = state.labour?.workers.find((candidate) => candidate.id === id);
  if (worker === undefined) throw new Error(`missing worker ${id}`);
  return worker;
}

function seamOf(state: FarmState, id: string) {
  return state.workerSeams?.find((seam) => seam.workerId === id);
}

function withWorker(
  state: FarmState,
  id: string,
  patch: Partial<WorkerState>,
): FarmState {
  return {
    ...state,
    labour: {
      workers: (state.labour?.workers ?? []).map((worker) =>
        worker.id === id ? { ...worker, ...patch } : worker,
      ),
      wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    },
  };
}

function hire(
  state: FarmState,
  id: string,
  patch: Record<string, unknown> = {},
): FarmState {
  const result = invoke('hire_worker', state, {
    workerId: id,
    role: 'field',
    skill: 1,
    ...patch,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function sprayHand(state: FarmState, id: string): FarmState {
  const hired = hire(state, id, { skill: 0.8 });
  return upsertWorkerSeam(hired, { workerId: id, specialty: 'spray_hand' });
}

function nightTick(state: FarmState, day?: number): FarmState {
  const at: FarmState = {
    ...state,
    clock: {
      ...state.clock,
      phase: 'night',
      ...(day === undefined ? {} : { day }),
    },
  };
  return createLaborSystem().run(at, { completedClock: at.clock, seed: SEED });
}

describe('certification authority', () => {
  test('an unemployed hand is refused before any exam fee is charged', () => {
    const hired = hire(base(), 'W-CERT');
    const unemployed = withWorker(hired, 'W-CERT', { employed: false });
    const cash = unemployed.finance.cashCents;
    const result = attemptCertification(
      unemployed,
      'W-CERT',
      'sprayer_applicator',
      unemployed.clock,
      SEED,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('WORKER_NOT_EMPLOYED');
    expect(result.state.finance.cashCents).toBe(cash);
  });

  test('exam difficulty keys off the certification specialty floor', () => {
    expect(certExamPassProbability('sprayer_applicator', 0.6)).toBeCloseTo(
      CERT_EXAM_BASE_PASS_PROB,
      8,
    );
    expect(certExamPassProbability('sprayer_applicator', 0.3)).toBeCloseTo(
      CERT_EXAM_BASE_PASS_PROB * 0.5,
      8,
    );
    expect(certExamPassProbability('livestock_safety', 0.5)).toBeCloseTo(
      CERT_EXAM_BASE_PASS_PROB,
      8,
    );
    expect(certExamPassProbability('livestock_safety', 0.25)).toBeCloseTo(
      CERT_EXAM_BASE_PASS_PROB * 0.5,
      8,
    );
    expect(certExamPassProbability('equipment_training', 0.3)).toBeCloseTo(
      CERT_EXAM_BASE_PASS_PROB * 0.5,
      8,
    );
    expect(certExamPassProbability('cdl', 5)).toBe(CERT_EXAM_BASE_PASS_PROB);
  });
});

describe('spray roster capacity', () => {
  test('a short-shift hand is refused because a spray order needs two hours', () => {
    const short = withWorker(sprayHand(base(), 'W-SHORT'), 'W-SHORT', {
      shiftHours: 1,
    });
    const result = setSprayStandingDuty(short, ['W-SHORT'], 7, short.clock);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('OPERATOR_EXHAUSTED');
      expect(result.data?.enablingTool).toBe('rest_worker');
    }
  });

  test('the daily shift cap, not just the shift band, bounds roster booking', () => {
    const ready = sprayHand(base(), 'W-CAP');
    const day = absoluteRunDay(ready.clock.yearIndex, ready.clock.day);
    const capped = upsertWorkerSeam(ready, {
      workerId: 'W-CAP',
      hoursWorkedTodayDay: day,
      hoursWorkedToday: 11,
    });
    const refused = setSprayStandingDuty(capped, ['W-CAP'], 7, capped.clock);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('OPERATOR_EXHAUSTED');

    const withRoom = upsertWorkerSeam(ready, {
      workerId: 'W-CAP',
      hoursWorkedTodayDay: day,
      hoursWorkedToday: 9,
    });
    const accepted = setSprayStandingDuty(
      withRoom,
      ['W-CAP'],
      7,
      withRoom.clock,
    );
    expect(accepted.ok).toBe(true);
  });
});

describe('standing duty retry', () => {
  test('a blocked round stays overdue instead of consuming the interval', () => {
    const hired = hire(base(), 'W-DUTY');
    const herdId = hired.livestock[0]?.id;
    const booked = setStandingDuty(
      hired,
      'water',
      ['W-DUTY'],
      1,
      hired.clock,
      herdId,
    );
    if (!booked.ok) throw new Error('could not book duty');
    const blocked = withWorker(booked.state, 'W-DUTY', { fatigue: 95 });
    const due: FarmState = {
      ...blocked,
      clock: { ...blocked.clock, day: booked.state.clock.day + 2 },
    };
    const next = advanceStandingDuties(due, SEED);
    const duty = next.extendedSystems?.standingDuties?.duties[0];
    expect(duty?.lastDoneDay).toBe(booked.state.clock.day);
    expect(
      next.extendedSystems?.standingDuties?.completions.some(
        (entry) => entry.status === 'no_show',
      ),
    ).toBe(true);
    expect(
      next.notices.some((notice) => notice.code === 'DUTY_UNAVAILABLE'),
    ).toBe(true);
    expect(standingDutyAlerts(next)[0]?.id).toBe(`rosters:${duty?.id ?? ''}`);
  });

  test('a rolled no-show keeps the duty due; a present round advances it', () => {
    const hired = hire(base(), 'W-ROLL');
    const herdId = hired.livestock[0]?.id;
    const booked = setStandingDuty(
      hired,
      'water',
      ['W-ROLL'],
      1,
      hired.clock,
      herdId,
    );
    if (!booked.ok) throw new Error('could not book duty');
    const dueClock = {
      ...booked.state.clock,
      day: booked.state.clock.day + 2,
    };
    const unreliable = upsertWorkerSeam(booked.state, {
      workerId: 'W-ROLL',
      noShowProb: 1,
    });
    const missed = advanceStandingDuties(
      { ...unreliable, clock: dueClock },
      SEED,
    );
    expect(missed.extendedSystems?.standingDuties?.duties[0]?.lastDoneDay).toBe(
      booked.state.clock.day,
    );
    expect(
      missed.notices.some((notice) => notice.code === 'DUTY_NO_SHOW'),
    ).toBe(true);

    const reliable = upsertWorkerSeam(booked.state, {
      workerId: 'W-ROLL',
      noShowProb: 0,
    });
    const worked = advanceStandingDuties(
      { ...reliable, clock: dueClock },
      SEED,
    );
    expect(worked.extendedSystems?.standingDuties?.duties[0]?.lastDoneDay).toBe(
      dueClock.day,
    );
  });

  test('a missed spray round rotates without consuming the window', () => {
    const ready = sprayHand(base(), 'W-SPROLL');
    const booked = setSprayStandingDuty(ready, ['W-SPROLL'], 1, ready.clock);
    if (!booked.ok) throw new Error('could not book spray duty');
    const due: FarmState = {
      ...booked.state,
      clock: { ...booked.state.clock, day: booked.state.clock.day + 2 },
    };
    const unreliable = upsertWorkerSeam(due, {
      workerId: 'W-SPROLL',
      noShowProb: 1,
    });
    const missed = advanceSprayStandingDuties(unreliable, SEED);
    const missedDuty = missed.extendedSystems?.sprayStandingDuties?.duties[0];
    expect(missedDuty?.lastDoneDay).toBe(booked.state.clock.day);
    expect(missedDuty?.roundCount).toBe(1);

    const reliable = upsertWorkerSeam(due, {
      workerId: 'W-SPROLL',
      noShowProb: 0,
    });
    const worked = advanceSprayStandingDuties(reliable, SEED);
    const workedDuty = worked.extendedSystems?.sprayStandingDuties?.duties[0];
    expect(workedDuty?.lastDoneDay).toBe(due.clock.day);
    expect(workedDuty?.roundCount).toBe(1);
  });
});

function workOrder(): WorkOrderState {
  return createWorkOrder({
    id: 'WO-SLICE',
    operation: 'plant',
    fieldId: 'F-001',
    acres: 10,
    plan: planOperation(
      { acres: 10, widthM: 100, lengthM: 400 },
      { implementWidthM: 3, speedKmh: 8, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
  });
}

function operator(id: string): WorkerState {
  return {
    id,
    role: 'operator',
    skill: 0.9,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: ['equipment_training'],
    morale: 75,
  };
}

describe('delegation spend authority', () => {
  function state(): FarmState {
    return {
      ...base(),
      labour: { workers: [operator('W-OP')], wagesPayableCents: 0 },
      workOrders: [workOrder()],
    };
  }

  test('an operator over its limit returns APPROVAL_REQUIRED, not a qualification error', () => {
    const limited = upsertWorkerSeam(state(), {
      workerId: 'W-OP',
      spendLimitCents: 0,
    });
    const result = invoke('delegate_work_order', limited, {
      workOrderId: 'WO-SLICE',
      workerId: 'W-OP',
    });
    expect(result.code).toBe('APPROVAL_REQUIRED');
  });

  test('an unqualified hand still reports OPERATOR_NOT_QUALIFIED once in budget', () => {
    const inBudget = upsertWorkerSeam(state(), {
      workerId: 'W-OP',
      spendLimitCents: 10_000_000,
    });
    const result = invoke('delegate_work_order', inBudget, {
      workOrderId: 'WO-SLICE',
      workerId: 'W-OP',
    });
    expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
  });

  test('a qualified hand needs an explicit spend limit before delegating', () => {
    const qualified = upsertWorkerSeam(state(), {
      workerId: 'W-OP',
      specialty: 'machine_operator',
    });
    const refused = invoke('delegate_work_order', qualified, {
      workOrderId: 'WO-SLICE',
      workerId: 'W-OP',
    });
    expect(refused.code).toBe('APPROVAL_REQUIRED');
    const inBudget = upsertWorkerSeam(qualified, {
      workerId: 'W-OP',
      spendLimitCents: 10_000_000,
    });
    const result = invoke('delegate_work_order', inBudget, {
      workOrderId: 'WO-SLICE',
      workerId: 'W-OP',
    });
    expect(result.code).toBe('OK');
    expect(result.state.workOrders[0]?.operatorId).toBe('W-OP');
  });
});

describe('night exposure recovery', () => {
  test('a recovery night clears both exposure counters and stops the debit', () => {
    const hired = hire(base(), 'W-NIGHT');
    const prepared = upsertWorkerSeam(
      withWorker(hired, 'W-NIGHT', { fatigue: 60 }),
      { workerId: 'W-NIGHT', specialty: 'stockperson', noShowProb: 0 },
    );
    const lit: FarmState = {
      ...prepared,
      extendedSystems: {
        ...prepared.extendedSystems,
        security: {
          controls: [
            {
              id: 'SEC-yard-lighting',
              siteId: 'yard',
              controlId: 'lighting',
              installedYearIndex: prepared.clock.yearIndex,
              installedDay: prepared.clock.day,
              conditionPct: 100,
            },
          ],
          alarms: [],
        },
      },
    };
    const assigned = invoke('assign_task', lit, {
      kind: 'night_check',
      workerId: 'W-NIGHT',
      hours: 2,
      targetId: 'H-001',
      instructionText: 'Check the stock at dusk and note any lame animal',
      stopRule: 'call the owner if a ewe is down',
    });
    expect(assigned.code).toBe('OK');
    expect(workerOf(assigned.state, 'W-NIGHT').nightWorkExposure).toBe(1);
    expect(seamOf(assigned.state, 'W-NIGHT')?.nightExposureCount).toBe(1);

    const afterNight = nightTick(assigned.state);
    expect(workerOf(afterNight, 'W-NIGHT').nightWorkRecoveryDays).toBe(0);
    expect(workerOf(afterNight, 'W-NIGHT').nightWorkExposure).toBe(0);
    expect(seamOf(afterNight, 'W-NIGHT')?.nightExposureCount).toBe(0);

    const beforeSecond = workerOf(afterNight, 'W-NIGHT').fatigue;
    const afterSecond = nightTick(afterNight, afterNight.clock.day + 1);
    expect(workerOf(afterSecond, 'W-NIGHT').fatigue).toBe(
      Math.max(0, beforeSecond - NIGHT_FATIGUE_RECOVERY_POINTS),
    );
  });
});
