/** Batch slice 27: worker performance and capital-automation fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  automationLoadKw,
  automationLoadWithinBackup,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import {
  installedAutomationLoadKw,
  powerAvailable,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWorkerPerformanceNight,
  setAutonomyPolicy,
  taskReviewScore,
} from '../../../src/farmbench/engine/worker-performance.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-27]]
const catalog = await loadCatalogBundle();

function opening(): FarmState {
  return buildStartingState(catalog);
}

function firstHerd(state: FarmState) {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('opening state has no livestock');
  return herd;
}

function hand(id: string, role: string): WorkerState {
  return {
    id,
    role,
    skill: 1,
    hourlyWageCents: 1500,
    shiftHours: 10,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  };
}

function task(
  id: string,
  workerId: string,
  status: 'verified' | 'failed' | 'refused' | 'done',
  reviewState?: 'reviewed_ok' | 'reviewed_bad',
  managerId?: string,
): TaskAssignmentState {
  return {
    id,
    kind: 'night_check',
    workerId,
    yearIndex: 0,
    day: 1,
    status,
    ...(reviewState === undefined ? {} : { reviewState }),
    ...(managerId === undefined ? {} : { managerId }),
  };
}

function staffed(tasks: readonly TaskAssignmentState[] = []): FarmState {
  return {
    ...opening(),
    labour: {
      workers: [hand('W-1', 'hand'), hand('W-2', 'foreman')],
      wagesPayableCents: 0,
    },
    taskAssignments: [...tasks],
  };
}

function seamOf(state: FarmState, workerId: string) {
  return state.workerSeams?.find((seam) => seam.workerId === workerId);
}

describe('slice 27: worker performance', () => {
  test('CW-01 an unpadded later task id still folds into the rolling score', () => {
    const first = advanceWorkerPerformanceNight(
      staffed([task('TASK-0-9-1', 'W-1', 'verified', 'reviewed_ok')]),
    );
    const foldedFirst = seamOf(first, 'W-1')?.tasksCompleted ?? 0;
    expect(foldedFirst).toBe(1);

    const extended: FarmState = {
      ...first,
      taskAssignments: [
        ...(first.taskAssignments ?? []),
        task('TASK-0-10-1', 'W-1', 'verified', 'reviewed_ok'),
      ],
    };
    const second = advanceWorkerPerformanceNight(extended);
    expect(seamOf(second, 'W-1')?.tasksCompleted).toBe(foldedFirst + 1);

    const third = advanceWorkerPerformanceNight(second);
    expect(seamOf(third, 'W-1')?.tasksCompleted).toBe(foldedFirst + 1);
  });

  test('FOR-01 review score follows the reviewer, not unrelated tickets', () => {
    const unrelated = Array.from({ length: 9 }, (_, index) =>
      task(`T-BAD-${index}`, 'W-1', 'verified', 'reviewed_bad', 'W-3'),
    );
    const managed = task('T-OK', 'W-1', 'verified', 'reviewed_ok', 'W-2');
    const critical = task('T-CRIT', 'W-1', 'failed', undefined, 'W-2');
    const otherCritical = task('T-CRIT-3', 'W-1', 'failed', undefined, 'W-3');
    const state: FarmState = {
      ...staffed([...unrelated, managed, critical, otherCritical]),
      workerSeams: [{ workerId: 'W-1', performanceScore: 1 }],
    };

    // W-2's own record is clean, so its review authority is not dragged down
    // by the nine bad tickets managed by W-3.
    expect(taskReviewScore(state, critical)).toBe(1);
    // W-3's record is still poor, so the same hand cannot override for it.
    expect(taskReviewScore(state, otherCritical)).toBe(0.1);
    // A poor personal performance record still blocks the override.
    const poorHand: FarmState = {
      ...state,
      workerSeams: [{ workerId: 'W-1', performanceScore: 0.4 }],
    };
    expect(taskReviewScore(poorHand, critical)).toBe(0.4);
  });

  test('FOR-03 autonomy policy refuses an unavailable foreman', () => {
    const exhausted: FarmState = {
      ...opening(),
      labour: {
        workers: [{ ...hand('W-2', 'foreman'), fatigue: 95 }],
        wagesPayableCents: 0,
      },
    };
    expect(setAutonomyPolicy(exhausted, 'W-2', 0.5, true)).toEqual({
      ok: false,
      code: 'MANAGER_EXHAUSTED',
    });
    const rested: FarmState = {
      ...exhausted,
      labour: {
        workers: [{ ...hand('W-2', 'foreman'), fatigue: 10 }],
        wagesPayableCents: 0,
      },
    };
    expect(setAutonomyPolicy(rested, 'W-2', 0.5, true).ok).toBe(true);
  });
});

describe('slice 27: capital automation', () => {
  test('AU NEW-01 feeding moves lot value into the herd reserve', () => {
    const base = opening();
    const herd = {
      ...firstHerd(base),
      head: 10,
      feedReserveValueCents: 0,
    };
    const state: FarmState = {
      ...base,
      livestock: [herd],
      inventory: [
        {
          id: 'FEED-LOT',
          productId: 'hay',
          quantity: 1000,
          unit: 'kg',
          valueCents: 10_000,
        },
      ],
    };
    const result = applyAutomationEffect(
      state,
      'auto_feeder',
      state.clock,
      herd.id,
    );
    const lot = result.state.inventory.find((item) => item.id === 'FEED-LOT');
    const fed = result.state.livestock.find((item) => item.id === herd.id);
    expect(lot?.quantity).toBe(980);
    expect(lot?.valueCents).toBe(9_800);
    expect(fed?.feedReserveValueCents).toBe(200);
    expect((lot?.valueCents ?? 0) + (fed?.feedReserveValueCents ?? 0)).toBe(
      10_000,
    );
  });

  test('AU NEW-01 no feed leaves inventory, reserve and state untouched', () => {
    const base = opening();
    const herd = { ...firstHerd(base), head: 10, feedReserveValueCents: 0 };
    const state: FarmState = {
      ...base,
      livestock: [herd],
      inventory: [],
    };
    const result = applyAutomationEffect(
      state,
      'auto_feeder',
      state.clock,
      herd.id,
    );
    expect(result.state).toBe(state);
    expect(result.notes[0]?.code).toBe('AUTOMATION_NO_FEED');
    expect(
      result.state.livestock.find((item) => item.id === herd.id)
        ?.feedReserveValueCents,
    ).toBe(0);
  });

  test('EG NEW-01 two linked collectors mint one lot per house', () => {
    const base = opening();
    const herdA = {
      ...firstHerd(base),
      id: 'H-A',
      speciesId: 'layer',
      head: 100,
      productUnits: 60,
    };
    const herdB = {
      ...firstHerd(base),
      id: 'H-B',
      speciesId: 'layer',
      head: 100,
      productUnits: 60,
    };
    const state: FarmState = { ...base, livestock: [herdA, herdB] };
    const first = applyAutomationEffect(
      state,
      'egg_collector',
      state.clock,
      'H-A',
    );
    const second = applyAutomationEffect(
      first.state,
      'egg_collector',
      first.state.clock,
      'H-B',
    );
    const autoLots = (state: FarmState) =>
      state.inventory.filter((lot) => lot.id.startsWith('AUTO-EGG'));
    expect(autoLots(second.state)).toHaveLength(2);
    expect(
      second.state.livestock.every((herd) => (herd.productUnits ?? 0) === 0),
    ).toBe(true);

    const repeat = applyAutomationEffect(
      second.state,
      'egg_collector',
      second.state.clock,
      'H-A',
    );
    expect(autoLots(repeat.state)).toHaveLength(2);
  });

  test('VN NEW-01 a capped herd leaves the ventilation asset unworn', () => {
    const base = opening();
    const herd = {
      ...firstHerd(base),
      housing: 'confined' as const,
      healthPct: 100,
    };
    const capped: FarmState = { ...base, livestock: [herd] };
    const idle = applyAutomationEffect(
      capped,
      'ventilation_controller',
      capped.clock,
    );
    expect(idle.state).toBe(capped);
    expect(idle.notes).toHaveLength(0);

    const sick: FarmState = {
      ...capped,
      livestock: [{ ...herd, healthPct: 80 }],
    };
    const vented = applyAutomationEffect(
      sick,
      'ventilation_controller',
      sick.clock,
    );
    expect(vented.state).not.toBe(sick);
    expect(vented.state.livestock[0]?.healthPct).toBe(80.5);
  });

  test('F14-3/F14-4 backup check and load share the power authority', () => {
    const base = opening();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-FEED',
              kind: 'auto_feeder',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
        power: {
          gridUp: false,
          generatorKw: 20,
          generatorFuelL: 100,
          autoTransfer: false,
          outageDaysRemaining: 2,
        },
      },
    };
    // 20 kW covers the 3 kW load, but without automatic transfer there is no
    // usable backup, so the old capacity-only check wrongly reported true.
    expect(automationLoadKw(state)).toBe(3);
    expect(automationLoadKw(state)).toBe(installedAutomationLoadKw(state));
    expect(automationLoadWithinBackup(state)).toBe(false);
    expect(automationLoadWithinBackup(state)).toBe(powerAvailable(state));
  });
});
