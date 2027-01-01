/** Queue discipline. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { CapacityResources } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  OVERDUE_AUTO_CANCEL_DAYS,
  OVERDUE_BUMP_CAP,
  overdueCancelDue,
  overdueDays,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  createSchedulerSystem,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  isOverdue,
  longestWaitingQueued,
  pauseWorkOrder,
  preemptForHigherPriority,
  queueWaitTicks,
  queueWorkOrder,
  reserveWorkOrder,
  selectNextQueuedOrder,
  sortWorkOrders,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const resources: CapacityResources = { crew: 1, machines: 1, trucks: 0 };

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}
const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

/** Order. */
function order(
  id: string,
  options: {
    priority?: number;
    dueDay?: number | null;
    createdTick?: number;
    machineId?: string;
  } = {},
): WorkOrderState {
  const proposed = createWorkOrder({
    id,
    operation: 'till',
    fieldId: 'F-001',
    acres: 40,
    plan,
    priority: options.priority ?? 0,
    dueDay: options.dueDay ?? null,
    createdTick: options.createdTick ?? 0,
    machineId: options.machineId ?? null,
  });
  if (options.machineId === undefined) return proposed;
  return activateWorkOrder(
    reserveWorkOrder(proposed, options.machineId, 'W-owner'),
    0,
  );
}

// @lat: [[unit-engine#Engine unit tests#queue discipline]]
describe('queue discipline', () => {
  test('orders sort by priority, due day, age, then stable id', () => {
    const orders = [
      order('Z', { priority: 0, dueDay: null, createdTick: 5 }),
      order('A', { priority: 5, dueDay: null, createdTick: 9 }),
      order('B', { priority: 0, dueDay: 10, createdTick: 8 }),
      order('C', { priority: 0, dueDay: 10, createdTick: 8 }),
      order('D', { priority: 0, dueDay: 10, createdTick: 3 }),
      order('E', { priority: 0, dueDay: null, createdTick: 5 }),
    ];
    expect(sortWorkOrders(orders).map((entry) => entry.id)).toEqual([
      'A',
      'D',
      'B',
      'C',
      'E',
      'Z',
    ]);
    expect(
      sortWorkOrders([...orders].reverse()).map((entry) => entry.id),
    ).toEqual(['A', 'D', 'B', 'C', 'E', 'Z']);
  });

  test('deadlines are detected only for dated unfinished orders', () => {
    expect(isOverdue(order('late', { dueDay: 10 }), 11)).toBe(true);
    expect(isOverdue(order('due', { dueDay: 10 }), 10)).toBe(false);
    expect(isOverdue(order('undated'), 365)).toBe(false);
    expect(
      isOverdue({ ...order('done', { dueDay: 10 }), status: 'complete' }, 11),
    ).toBe(false);
    expect(
      isOverdue(
        { ...order('cancelled', { dueDay: 10 }), status: 'cancelled' },
        11,
      ),
    ).toBe(false);
    expect(() => isOverdue(order('bad'), 0)).toThrow(/positive safe integer/);
  });

  test('higher priority preempts only lower-priority active work on the same machine', () => {
    const low = order('LOW', { priority: 1, machineId: 'M-1' });
    const equal = order('EQUAL', { priority: 5, machineId: 'M-1' });
    const otherMachine = order('OTHER', { priority: 0, machineId: 'M-2' });
    const result = preemptForHigherPriority(
      [low, equal, otherMachine],
      { id: 'INCOMING', priority: 5, machineId: 'M-1' },
      12,
      0,
    );
    expect(result.preemptedIds).toEqual(['LOW']);
    const preempted = result.orders.find((entry) => entry.id === 'LOW');
    expect(preempted).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      stale: true,
      pausedReason: expect.stringContaining(
        'preempted by higher-priority order INCOMING',
      ),
    });
    expect(result.orders.find((entry) => entry.id === 'EQUAL')?.status).toBe(
      'active',
    );
    expect(result.orders.find((entry) => entry.id === 'OTHER')?.status).toBe(
      'active',
    );
    expect(
      preemptForHigherPriority(
        [low],
        {
          id: 'NO-MACHINE',
          priority: 99,
          machineId: null,
        },
        12,
        0,
      ).preemptedIds,
    ).toEqual([]);
  });

  test('fairness age is based on creation tick and ties break by id', () => {
    const queued = [
      { ...order('B', { createdTick: 2 }), status: 'queued' as const },
      { ...order('A', { createdTick: 2 }), status: 'queued' as const },
      { ...order('C', { createdTick: 9 }), status: 'queued' as const },
      order('ACTIVE', { createdTick: 0 }),
    ];
    expect(queueWaitTicks(queued[0] as WorkOrderState, 20)).toBe(18);
    expect(longestWaitingQueued(queued, 20)?.id).toBe('A');
    expect(longestWaitingQueued(queued.slice(2), 20)?.id).toBe('C');
    expect(longestWaitingQueued([], 20)).toBeNull();
  });

  test('live dispatch uses the fairness selector within the top priority class', () => {
    const queued = [
      {
        ...queueWorkOrder(
          order('WAIT-OLDER', { priority: 3, createdTick: 0 }),
          'test',
        ),
        dueDay: 20,
      },
      {
        ...queueWorkOrder(
          order('WAIT-NEWER', { priority: 3, createdTick: 5 }),
          'test',
        ),
        dueDay: 5,
      },
      {
        ...queueWorkOrder(
          order('WAIT-LOWER', { priority: 1, createdTick: 0 }),
          'test',
        ),
        dueDay: 1,
      },
    ];
    expect(selectNextQueuedOrder(queued, 20)?.id).toBe('WAIT-OLDER');
    expect(selectNextQueuedOrder([], 20)).toBeNull();
  });

  test('live dispatch preempts lower-priority active work for a queued order', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing field or machine');
    }
    const low = order('LOW-LIVE', {
      priority: 1,
      machineId: machine.machineId,
    });
    const high = queueWorkOrder(
      order('HIGH-LIVE', { priority: 9 }),
      'phase_capacity',
    );

    const result = runScheduler(
      { ...state, workOrders: [low, high] },
      1,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(
      result.state.workOrders.find((entry) => entry.id === 'HIGH-LIVE'),
    ).toMatchObject({
      status: 'active',
      priority: 9,
      machineId: expect.any(String),
      operatorId: 'W-owner',
    });
    expect(
      result.state.workOrders.find((entry) => entry.id === 'LOW-LIVE'),
    ).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      stale: true,
      pausedReason: expect.stringContaining(
        'preempted by higher-priority order HIGH-LIVE',
      ),
    });
  });

  test('live dispatch rotates the longest-waiting queued order when capacity is short', () => {
    const state = buildStartingState(catalog);
    const older = queueWorkOrder(
      order('WAIT-OLDER', { priority: 3, createdTick: 0 }),
      'phase_capacity',
    );
    const newer = {
      ...queueWorkOrder(
        order('WAIT-NEWER', { priority: 3, createdTick: 5 }),
        'phase_capacity',
      ),
      dueDay: 5,
    };
    const olderWithDue = { ...older, dueDay: 20 };

    const result = runScheduler(
      { ...state, workOrders: [olderWithDue, newer] },
      1,
      { ...state.clock, ticks: 20 },
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(
      result.state.workOrders.find((entry) => entry.id === 'WAIT-OLDER')
        ?.status,
    ).toBe('active');
    expect(
      result.state.workOrders.find((entry) => entry.id === 'WAIT-NEWER')
        ?.status,
    ).toBe('queued');
  });

  test('the nightly pass cancels over-age pauses and releases stale machines', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const firstMachine = state.machinery.machines[0];
    const secondMachine = state.machinery.machines[1];
    if (
      field === undefined ||
      firstMachine === undefined ||
      secondMachine === undefined
    ) {
      throw new Error('missing field or machine');
    }
    const operatorPaused = pauseWorkOrder(
      order('OLD-OP', { machineId: firstMachine.machineId }),
      'operator',
      'agent paused',
      5,
      0,
    );
    const weatherPaused = pauseWorkOrder(
      order('OLD-WEATHER', { machineId: secondMachine.machineId }),
      'weather',
      'rain',
      1,
      0,
    );
    const seeded = {
      ...state,
      workOrders: [operatorPaused, weatherPaused],
      clock: clockOn(state.clock.yearIndex, 30, 'night'),
    };
    const system = createSchedulerSystem({ resources });
    const next = system.run(seeded, {
      completedClock: seeded.clock,
      seed: 'queue-night',
    });
    expect(
      next.workOrders.find((entry) => entry.id === 'OLD-OP'),
    ).toMatchObject({
      status: 'cancelled',
      pausedReason: 'stale_paused_order',
    });
    // The pause TTL now applies to every paused status (not only operator
    // pauses), so a 29-day-old weather pause also expires at the night pass.
    expect(
      next.workOrders.find((entry) => entry.id === 'OLD-WEATHER'),
    ).toMatchObject({
      status: 'cancelled',
      pausedReason: 'stale_paused_order',
      machineId: null,
    });
  });

  test('overdue horizon helpers measure days past due and the cancel line', () => {
    const dated = order('D', { dueDay: 10 });
    expect(overdueDays(dated, 10)).toBe(0);
    expect(overdueDays(dated, 15)).toBe(5);
    expect(overdueDays(order('U'), 365)).toBe(0);
    expect(overdueCancelDue(dated, 10 + OVERDUE_AUTO_CANCEL_DAYS - 1)).toBe(
      false,
    );
    expect(overdueCancelDue(dated, 10 + OVERDUE_AUTO_CANCEL_DAYS)).toBe(true);
    expect(overdueCancelDue(dated, 10 + OVERDUE_AUTO_CANCEL_DAYS + 1)).toBe(
      true,
    );
    expect(overdueCancelDue(order('U'), 365)).toBe(false);
    expect(
      overdueCancelDue(
        { ...dated, status: 'cancelled' },
        10 + OVERDUE_AUTO_CANCEL_DAYS + 1,
      ),
    ).toBe(false);
    expect(() => overdueDays(dated, 0)).toThrow(/positive safe integer/);
  });

  test('an overdue bump stops growing once the budget is spent', () => {
    const state = buildStartingState(catalog);
    const late = queueWorkOrder(
      order('CAPPED', { priority: 0, dueDay: 10 }),
      'phase_capacity',
    );
    let seeded: FarmState = {
      ...state,
      workOrders: [late],
      clock: clockOn(state.clock.yearIndex, 11, 'night'),
    };
    const system = createSchedulerSystem({ resources });
    for (let night = 0; night < OVERDUE_BUMP_CAP + 3; night += 1) {
      seeded = {
        ...system.run(seeded, {
          completedClock: seeded.clock,
          seed: 'queue-bump-cap',
        }),
        clock: clockOn(seeded.clock.yearIndex, seeded.clock.day + 1, 'night'),
      };
    }
    const capped = seeded.workOrders.find((entry) => entry.id === 'CAPPED');
    // Day 11..(11+cap+2): still inside the 21-day cancel horizon, so the
    // order survives with exactly the budgeted bumps, and every night still
    // files its visibility notice.
    expect(capped).toMatchObject({
      status: 'queued',
      priority: OVERDUE_BUMP_CAP,
      overdueBumps: OVERDUE_BUMP_CAP,
    });
    expect(
      seeded.notices.filter((notice) => notice.code === 'OVERDUE_ORDER'),
    ).toHaveLength(OVERDUE_BUMP_CAP + 3);
  });

  test('an order past the overdue horizon auto-cancels and releases its bindings', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const active = activateWorkOrder(
      reserveWorkOrder(
        order('STALLED', { priority: 3, dueDay: 10 }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const paused = pauseWorkOrder(active, 'weather', 'rain', 12, 0);
    const seeded = {
      ...state,
      workOrders: [paused],
      clock: clockOn(
        state.clock.yearIndex,
        10 + OVERDUE_AUTO_CANCEL_DAYS + 1,
        'night',
      ),
    };
    const system = createSchedulerSystem({ resources });
    const next = system.run(seeded, {
      completedClock: seeded.clock,
      seed: 'queue-overdue-cancel',
    });
    const cancelled = next.workOrders.find((entry) => entry.id === 'STALLED');
    expect(cancelled).toMatchObject({
      status: 'cancelled',
      pausedReason: 'overdue_window_closed',
      machineId: null,
      operatorId: null,
    });
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'OVERDUE_ORDER' &&
          notice.message.includes('auto-cancelled'),
      ),
    ).toBe(true);
  });

  test('overdue bump cap and paused TTL survive the year boundary', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const late = queueWorkOrder(
      order('BOUNDARY-OVERDUE', { priority: 0, dueDay: 358 }),
      'phase_capacity',
    );
    const pausedOrder = pauseWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          order('BOUNDARY-PAUSED', { priority: 1 }),
          machine.machineId,
          'W-owner',
        ),
        0,
      ),
      'operator',
      'machine breakdown',
      360,
      0,
    );
    let night: FarmState = {
      ...state,
      workOrders: [{ ...late, dueYearIndex: 0 }, pausedOrder],
      clock: clockOn(0, 360, 'night'),
    };
    const system = createSchedulerSystem({ resources });
    const step = () => {
      const next = system.run(night, {
        completedClock: night.clock,
        seed: 'boundary-carryover',
      });
      const wraps = night.clock.day >= 365;
      night = {
        ...next,
        clock: clockOn(
          wraps ? night.clock.yearIndex + 1 : night.clock.yearIndex,
          wraps ? 1 : night.clock.day + 1,
          'night',
        ),
      };
    };
    // Nights day 360 through year 1 day 2 (8 nights).
    for (let i = 0; i < 8; i += 1) step();
    const capped = night.workOrders.find(
      (entry) => entry.id === 'BOUNDARY-OVERDUE',
    );
    expect(capped).toMatchObject({
      status: 'queued',
      priority: OVERDUE_BUMP_CAP,
      overdueBumps: OVERDUE_BUMP_CAP,
    });
    const released = night.workOrders.find(
      (entry) => entry.id === 'BOUNDARY-PAUSED',
    );
    expect(released).toMatchObject({
      status: 'paused_operator',
      machineId: null,
      stale: true,
    });
    // Through year 1 day 14: exactly 21 overdue days cancels the queued order.
    for (let i = 0; i < 12; i += 1) step();
    expect(
      night.workOrders.find((entry) => entry.id === 'BOUNDARY-OVERDUE'),
    ).toMatchObject({
      status: 'cancelled',
      pausedReason: 'overdue_window_closed',
      overdueBumps: OVERDUE_BUMP_CAP,
    });
    expect(
      night.notices.some(
        (notice) =>
          notice.code === 'OVERDUE_ORDER' &&
          notice.message.includes('overdue 21 days; auto-cancelled'),
      ),
    ).toBe(true);
    // Through year 1 day 16: exactly 21 paused days cancels the paused order.
    for (let i = 0; i < 2; i += 1) step();
    expect(
      night.workOrders.find((entry) => entry.id === 'BOUNDARY-PAUSED'),
    ).toMatchObject({
      status: 'cancelled',
      pausedReason: 'stale_paused_order',
    });
    expect(
      night.notices.some(
        (notice) =>
          notice.code === 'STALE_PAUSED_ORDER' &&
          notice.message.includes('after 21 paused days'),
      ),
    ).toBe(true);
  });

  test('an overdue queued order inside the horizon is bumped and noticed, not cancelled', () => {
    const state = buildStartingState(catalog);
    const late = queueWorkOrder(
      order('LATE', { priority: 0, dueDay: 10 }),
      'phase_capacity',
    );
    const onTime = queueWorkOrder(
      order('ONTIME', { priority: 0, dueDay: 40 }),
      'phase_capacity',
    );
    const seeded = {
      ...state,
      workOrders: [late, onTime],
      clock: clockOn(state.clock.yearIndex, 30, 'night'),
    };
    const system = createSchedulerSystem({ resources });
    const next = system.run(seeded, {
      completedClock: seeded.clock,
      seed: 'queue-overdue',
    });
    const bumped = next.workOrders.find((entry) => entry.id === 'LATE');
    expect(bumped).toMatchObject({ status: 'queued', priority: 1 });
    expect(
      next.workOrders.find((entry) => entry.id === 'ONTIME'),
    ).toMatchObject({ status: 'queued', priority: 0 });
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'OVERDUE_ORDER' &&
          notice.id === `NOTICE-OVERDUE-LATE-${seeded.clock.yearIndex}-30`,
      ),
    ).toBe(true);
    // The bump promotes the overdue order to the head of the queue.
    expect(
      sortWorkOrders(
        next.workOrders.filter((entry) => entry.status === 'queued'),
      ).map((entry) => entry.id),
    ).toEqual(['LATE', 'ONTIME']);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(OVERDUE_AUTO_CANCEL_DAYS).not.toBeAny();
expectTypeOf(OVERDUE_BUMP_CAP).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createSchedulerSystem).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(isOverdue).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(longestWaitingQueued).not.toBeAny();
expectTypeOf(overdueCancelDue).not.toBeAny();
expectTypeOf(overdueDays).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(preemptForHigherPriority).not.toBeAny();
expectTypeOf(queueWaitTicks).not.toBeAny();
expectTypeOf(queueWorkOrder).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
expectTypeOf(selectNextQueuedOrder).not.toBeAny();
expectTypeOf(sortWorkOrders).not.toBeAny();
