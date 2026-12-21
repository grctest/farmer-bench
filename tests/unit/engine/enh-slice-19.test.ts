/**
 * Batch slice 19: scheduler coverage invariants, pause age, preemption
 * candidate selection, and resume-observed work-window conditions.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { WILDFIRE_SMOKE_INDEX } from '../../../src/farmbench/engine/events.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { pausedDays } from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  observedConditionsForOrder,
  preemptQueuedOrder,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  assertCoverageInvariants,
  type CoverageRun,
  createWorkOrder,
  reserveWorkOrder,
  WORK_ORDER_MASK_CELL_CAP,
  WORK_ORDER_MASK_RUN_CAP,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { EventState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { WorkWindowDay } from '../../../src/farmbench/engine/work-windows.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-19]]
const catalog = await loadCatalogBundle();
const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

function proposedOrder(id: string, priority = 0): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: 'F-001',
    acres: 40,
    plan,
    priority,
    createdTick: 0,
  });
}

function activeOrder(
  id: string,
  options: {
    priority?: number;
    machineId?: string | null;
    operatorId?: string | null;
  } = {},
): WorkOrderState {
  const reserved = reserveWorkOrder(
    proposedOrder(id, options.priority ?? 0),
    options.machineId ?? 'M-1',
    'W-owner',
  );
  const active = activateWorkOrder(reserved, 0);
  return {
    ...active,
    machineId:
      options.machineId === undefined ? active.machineId : options.machineId,
    operatorId:
      options.operatorId === undefined ? active.operatorId : options.operatorId,
  };
}

function coverageOrder(runs: readonly CoverageRun[]): WorkOrderState {
  return {
    ...proposedOrder('WO-COVERAGE'),
    progressPct: 0,
    coverage: { cellM: 10, doneRuns: runs, doneAcres: 0 },
  };
}

function withWorkWindow(state: FarmState, today: WorkWindowDay): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, workWindow: { today } },
  };
}

function withoutWorkWindow(state: FarmState): FarmState {
  return { ...state, extendedSystems: {} };
}

function smokeEvent(clock: FarmState['clock']): EventState {
  return {
    id: 'EV-SMOKE',
    eventId: 'wildfire_smoke',
    name: 'Wildfire smoke',
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    startTick: 0,
    expiresAtTick: clock.ticks + 1,
    severity: 'high',
    affectedSystems: [],
  };
}

describe('coverage run invariants', () => {
  test('detects an overlap hidden behind a nested run', () => {
    expect(() =>
      assertCoverageInvariants(
        coverageOrder([
          { r0: 0, r1: 5, c0: 0, c1: 10 },
          { r0: 1, r1: 2, c0: 15, c1: 16 },
          { r0: 2, r1: 3, c0: 5, c1: 6 },
        ]),
      ),
    ).toThrow(RangeError);
  });

  test('accepts sorted disjoint runs, including edge-touching ones', () => {
    expect(() =>
      assertCoverageInvariants(
        coverageOrder([
          { r0: 0, r1: 1, c0: 0, c1: 10 },
          { r0: 0, r1: 1, c0: 10, c1: 20 },
          { r0: 1, r1: 2, c0: 0, c1: 10 },
          { r0: 2, r1: 3, c0: 0, c1: 10 },
        ]),
      ),
    ).not.toThrow();
  });

  test('caps run rows, run area and total cells', () => {
    expect(() =>
      assertCoverageInvariants(
        coverageOrder([
          { r0: 0, r1: WORK_ORDER_MASK_CELL_CAP + 1, c0: 0, c1: 1 },
        ]),
      ),
    ).toThrow(RangeError);
    expect(() =>
      assertCoverageInvariants(
        coverageOrder([{ r0: 0, r1: 1000, c0: 0, c1: 999 }]),
      ),
    ).toThrow(RangeError);
    const chunk = 20_000;
    const atCap = Array.from({ length: 5 }, (_, index) => ({
      r0: index,
      r1: index + 1,
      c0: 0,
      c1: chunk,
    }));
    expect(() => assertCoverageInvariants(coverageOrder(atCap))).not.toThrow();
    expect(() =>
      assertCoverageInvariants(
        coverageOrder([...atCap, { r0: 5, r1: 6, c0: 0, c1: 1 }]),
      ),
    ).toThrow(RangeError);
  });

  test('caps the number of runs', () => {
    const runs = (count: number): CoverageRun[] =>
      Array.from({ length: count }, (_, index) => ({
        r0: index,
        r1: index + 1,
        c0: 0,
        c1: 1,
      }));
    expect(() =>
      assertCoverageInvariants(coverageOrder(runs(WORK_ORDER_MASK_RUN_CAP))),
    ).not.toThrow();
    expect(() =>
      assertCoverageInvariants(
        coverageOrder(runs(WORK_ORDER_MASK_RUN_CAP + 1)),
      ),
    ).toThrow(RangeError);
  });
});

describe('paused day accounting', () => {
  test('treats a missing pause year as the current crop year', () => {
    const paused = {
      ...proposedOrder('WO-PAUSED'),
      pausedDay: 10,
      pausedYearIndex: undefined as unknown as null,
    };
    expect(pausedDays(paused, 40, 0)).toBe(30);
  });

  test('keeps cross-year arithmetic for a complete pause stamp', () => {
    const paused = {
      ...proposedOrder('WO-PAUSED'),
      pausedDay: 10,
      pausedYearIndex: 0,
    };
    expect(pausedDays(paused, 15, 0)).toBe(5);
    expect(pausedDays(paused, 10, 1)).toBe(365);
  });

  test('returns zero when the order has no pause stamp', () => {
    expect(pausedDays(proposedOrder('WO-UNPAUSED'), 40, 0)).toBe(0);
  });
});

describe('preemption candidate selection', () => {
  test('preempts an active operator-only order', () => {
    const low = activeOrder('LOW-OP', { machineId: null, priority: 0 });
    const incoming = proposedOrder('HIGH', 9);
    const result = preemptQueuedOrder([low, incoming], incoming, 1, 0);
    expect(result?.preemptedIds).toEqual(['LOW-OP']);
    expect(result?.orders.find((order) => order.id === 'LOW-OP')).toMatchObject(
      {
        status: 'queued',
        machineId: null,
        operatorId: null,
        stale: true,
      },
    );
  });

  test('never preempts equal or higher priority active work', () => {
    const equal = activeOrder('EQUAL', { priority: 9 });
    const incoming = proposedOrder('HIGH', 9);
    expect(preemptQueuedOrder([equal, incoming], incoming, 1, 0)).toBeNull();
  });

  test('skips candidates with unusable resources', () => {
    const active = activeOrder('TRACTOR', { priority: 0, machineId: 'M-1' });
    const incoming = proposedOrder('COMBINE', 9);
    expect(
      preemptQueuedOrder([active, incoming], incoming, 1, 0, () => false),
    ).toBeNull();
    expect(
      preemptQueuedOrder(
        [active, incoming],
        incoming,
        1,
        0,
        (held) => held.machineId === 'M-1',
      )?.preemptedIds,
    ).toEqual(['TRACTOR']);
  });
});

describe('resume observed work-window conditions', () => {
  test('reads the cached seam and active smoke event', () => {
    const state = buildStartingState(catalog);
    const clock = { ...state.clock, ticks: 100 };
    const order = proposedOrder('WO-OBS');
    const today: WorkWindowDay = {
      yearIndex: clock.yearIndex,
      day: clock.day,
      smokeIndex: 30,
      lightningWindow: true,
      restartDelayHours: 2,
    };
    const withSeam = withWorkWindow({ ...state, clock }, today);
    expect(observedConditionsForOrder(withSeam, order, clock)).toMatchObject({
      smokeIndex: 30,
      lightningWindow: true,
    });
    const withEvent = { ...withSeam, events: [smokeEvent(clock)] };
    expect(observedConditionsForOrder(withEvent, order, clock)).toMatchObject({
      smokeIndex: WILDFIRE_SMOKE_INDEX,
      lightningWindow: true,
    });
  });

  test('stays unchanged without a work-window seam', () => {
    const state = withoutWorkWindow(buildStartingState(catalog));
    const observed = observedConditionsForOrder(
      state,
      proposedOrder('WO-NO-SEAM'),
      state.clock,
    );
    expect(observed.smokeIndex).toBeUndefined();
    expect(observed.lightningWindow).toBeUndefined();
  });
});
