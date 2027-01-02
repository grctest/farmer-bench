/**
 * Regression tests for the equipment-operator entity-readiness findings
 * OPE-01, OPE-04, OPE-07, OPE-08 and OPE-09
 * (report: prompt_results/entity-readiness/workers/equipment-operator).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import {
  injuryRiskFor,
  rollInjury,
} from '../../../src/farmbench/engine/labor-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const SEED = 'workers-equipment-operator-findings';
const catalog = await loadCatalogBundle();

/** Tool invocation context shared by the registry-level checks. */
const context = { catalog, seed: SEED };

/** Invokes a registered tool the same way the dispatcher does. */
function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context as never);
}

/** Minimal hired operator with published baseline terms. */
function worker(overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id: 'W-1',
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

/** Starting state with one hired operator and an optional worker seam. */
function withWorker(
  overrides: Partial<WorkerState> = {},
  seam: Record<string, unknown> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: { workers: [worker(overrides)], wagesPayableCents: 0 },
    workerSeams: [{ workerId: 'W-1', ...seam }],
  };
}

/** A simple till order bound to the yard tractor and the named operator. */
function boundOrder(state: FarmState, operatorId: string): WorkOrderState {
  const field = state.fields[0];
  const machine = state.machinery.machines[0];
  if (field === undefined || machine === undefined) {
    throw new TypeError('missing field or machine fixture');
  }
  const plan = planOperation(
    { acres: 10, widthM: 100, lengthM: 100 },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-EO',
    operation: 'till',
    fieldId: field.id,
    acres: 10,
    plan,
    createdTick: 0,
  });
  return activateWorkOrder(
    {
      ...proposed,
      status: 'reserved' as const,
      machineId: machine.machineId,
      operatorId,
    },
    0,
  );
}

/** Scheduler resources with no overhead holdback, so one order can dispatch. */
const RESOURCES = {
  crew: 3,
  machines: 3,
  trucks: 2,
  overheadReserveHours: 0,
};

describe('OPE-07 work-order no-show is a day-level draw', () => {
  const certified = {
    certifications: ['equipment_training'],
  } as Partial<WorkerState>;

  test('phase ticks of the same day return the same attendance outcome', () => {
    const state = withWorker(certified, {
      noShowProb: 0.35,
      specialty: 'machine_operator',
      spendLimitCents: 10_000_000,
    });
    const base: FarmState = { ...state, workOrders: [boundOrder(state, 'W-1')] };
    const phases = ['morning', 'afternoon', 'evening'] as const;
    for (let i = 0; i < 40; i += 1) {
      const seed = `eo-ope07-${i}`;
      const outcomes = phases.map((phase) => {
        const result = runScheduler(
          base,
          2,
          { ...state.clock, phase },
          RESOURCES,
          undefined,
          seed,
        );
        return result.state.workOrders[0]?.status === 'paused_operator';
      });
      expect(new Set(outcomes).size).toBe(1);
    }
  });

  test('a zero no-show probability never pauses the order', () => {
    const state = withWorker(certified, {
      noShowProb: 0,
      specialty: 'machine_operator',
      spendLimitCents: 10_000_000,
    });
    const result = runScheduler(
      { ...state, workOrders: [boundOrder(state, 'W-1')] },
      2,
      state.clock,
      RESOURCES,
      undefined,
      'eo-ope07-zero',
    );
    expect(result.state.workOrders[0]?.status).not.toBe('paused_operator');
    expect(result.progressed).toHaveLength(1);
  });
});

describe('OPE-01 set_worker_schedule preserves approved leave', () => {
  test('editing shiftHours keeps a previously approved timeOffDays block', () => {
    const state = withWorker();
    const leave = invoke('set_worker_schedule', state, {
      workerId: 'W-1',
      timeOffDays: 14,
    });
    expect(leave.code).toBe('OK');
    expect(leave.state.labour?.workers[0]?.timeOffDays).toBe(14);
    const shift = invoke('set_worker_schedule', leave.state, {
      workerId: 'W-1',
      shiftHours: 10,
    });
    expect(shift.code).toBe('OK');
    expect(shift.state.labour?.workers[0]?.shiftHours).toBe(10);
    expect(shift.state.labour?.workers[0]?.timeOffDays).toBe(14);
    const cleared = invoke('set_worker_schedule', shift.state, {
      workerId: 'W-1',
      timeOffDays: 0,
    });
    expect(cleared.code).toBe('OK');
    expect(cleared.state.labour?.workers[0]?.timeOffDays).toBe(0);
  });

  test('an explicit out-of-range timeOffDays is still rejected', () => {
    const state = withWorker();
    const bad = invoke('set_worker_schedule', state, {
      workerId: 'W-1',
      timeOffDays: 70,
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });
});

describe('OPE-08 operator wage band invariant', () => {
  test('an out-of-band operator wage fails the invariant hub', () => {
    expect(() =>
      assertStateInvariants(withWorker({ hourlyWageCents: 1000 })),
    ).toThrow(/labour worker/);
    expect(() =>
      assertStateInvariants(withWorker({ hourlyWageCents: 5000 })),
    ).toThrow(/labour worker/);
  });

  test('the machinery band edges pass', () => {
    expect(() =>
      assertStateInvariants(withWorker({ hourlyWageCents: 1800 })),
    ).not.toThrow();
    expect(() =>
      assertStateInvariants(withWorker({ hourlyWageCents: 3200 })),
    ).not.toThrow();
  });
});

describe('OPE-04 injury roll is directly testable', () => {
  test('rollInjury is exported and no-ops below the hours threshold', () => {
    const state = withWorker();
    expect(
      rollInjury(state, worker(), 3, SEED, 1, 0),
    ).toBeUndefined();
  });

  test('fatigue raises and certification lowers the rolled injury rate', () => {
    const state = withWorker();
    const day = 40;
    const count = (overrides: Partial<WorkerState>) => {
      let injured = 0;
      for (let i = 0; i < 2000; i += 1) {
        if (
          rollInjury(
            state,
            worker({ ...overrides }),
            10,
            `eo-ope04-${i}`,
            day,
            0,
          ) !== undefined
        ) {
          injured += 1;
        }
      }
      return injured;
    };
    const tiredUncertified = count({ fatigue: 95 });
    const freshCertified = count({
      fatigue: 0,
      certifications: ['equipment_training'],
    });
    expect(tiredUncertified).toBeGreaterThan(freshCertified);
    expect(
      injuryRiskFor(state, worker({ fatigue: 95 }), 10),
    ).toBeGreaterThan(
      injuryRiskFor(
        state,
        worker({ fatigue: 0, certifications: ['equipment_training'] }),
        10,
      ),
    );
  });

  test('an already injured worker is never re-injured', () => {
    const state = withWorker();
    const injured = worker({
      fatigue: 95,
      injury: { kind: 'strain', severity: 'minor', daysRemaining: 2 },
    });
    for (let i = 0; i < 50; i += 1) {
      expect(
        rollInjury(state, injured, 12, `eo-ope04-inj-${i}`, 40, 0),
      ).toBeUndefined();
    }
  });
});

describe('OPE-09 bare-hire skill default matches the seeded market', () => {
  test('a bare hire takes the market-best skill and reports the clamp', () => {
    const base = buildStartingState(catalog);
    const market = invoke('get_hire_market', base, {});
    const candidates = (
      market.data as { candidates: { skill: number }[] }
    ).candidates;
    const ceiling = Math.max(...candidates.map((candidate) => candidate.skill));

    const bare = invoke('hire_worker', base, { workerId: 'W-OPE09' });
    expect(bare.code).toBe('OK');
    expect((bare.data as { skill: number }).skill).toBe(ceiling);

    const declared = invoke('hire_worker', base, {
      workerId: 'W-OPE09B',
      skill: 2,
    });
    expect(declared.code).toBe('OK');
    expect((declared.data as { skill: number }).skill).toBe(
      Math.min(2, ceiling),
    );
    if (ceiling < 2) {
      expect(
        (declared.data as { ignoredArgs?: { skill?: number } }).ignoredArgs
          ?.skill,
      ).toBe(2);
    }
  });
});
