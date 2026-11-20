/** Work orders. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  cancelWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  failWorkOrder,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  sortWorkOrders,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

/** New order. */
function newOrder(id = 'WO-001', priority = 0, createdTick = 0) {
  return createWorkOrder({
    id,
    operation: 'plant',
    fieldId: 'F-001',
    acres: 40,
    plan,
    priority,
    createdTick,
  });
}

// @lat: [[unit-engine#Engine unit tests#work orders]]
describe('work orders', () => {
  test('follows the proposed → reserved → active → complete lifecycle', () => {
    const proposed = newOrder();
    expect(proposed.status).toBe('proposed');
    expect(proposed.progressPct).toBe(0);
    expect(proposed.totalDistanceKm).toBeCloseTo(plan.distanceKm, 6);

    const reserved = reserveWorkOrder(proposed, 'M-001', 'W-001');
    expect(reserved.status).toBe('reserved');
    expect(boundMachineIds([reserved])).toEqual(['M-001']);
    expect(boundOperatorIds([reserved])).toEqual(['W-001']);

    const active = activateWorkOrder(reserved, 4);
    expect(active.status).toBe('active');
    expect(active.startedTick).toBe(4);

    const partial = advanceWorkOrder(active, 2, 8);
    expect(partial.status).toBe('active');
    expect(partial.progressPct).toBeGreaterThan(0);
    expect(partial.progressPct).toBeLessThan(100);

    const done = advanceWorkOrder(partial, 1_000, 12);
    expect(done.status).toBe('complete');
    expect(done.progressPct).toBe(100);
    expect(done.machineId).toBeNull();
    expect(done.operatorId).toBeNull();
  });

  test('weather pause keeps the machine but releases the operator', () => {
    const active = advanceWorkOrder(
      activateWorkOrder(reserveWorkOrder(newOrder(), 'M-001', 'W-001'), 1),
      2,
      2,
    );
    const paused = pauseWorkOrder(active, 'weather', 'rain', 2, 0);
    expect(paused.status).toBe('paused_weather');
    expect(paused.machineId).toBe('M-001');
    expect(paused.operatorId).toBeNull();
    expect(paused.pausedDay).toBe(2);
    expect(boundMachineIds([paused])).toEqual(['M-001']);
    expect(boundOperatorIds([paused])).toEqual([]);

    const resumed = resumeWorkOrder(paused, 'W-002', 5);
    expect(resumed.status).toBe('active');
    expect(resumed.operatorId).toBe('W-002');
    expect(resumed.pausedReason).toBeNull();
    expect(resumed.lastProgressHours).toBe(0);
  });

  test('operator pause keeps both bindings', () => {
    const active = activateWorkOrder(
      reserveWorkOrder(newOrder(), 'M-001', 'W-001'),
      1,
    );
    const paused = pauseWorkOrder(active, 'operator', 'manual', 2, 0);
    expect(paused.operatorId).toBe('W-001');
    expect(boundOperatorIds([paused])).toEqual(['W-001']);
  });

  test('rejects invalid transitions and premature completion', () => {
    const proposed = newOrder();
    expect(() => activateWorkOrder(proposed, 1)).toThrow(/invalid/);
    expect(() => advanceWorkOrder(proposed, 1, 1)).toThrow(/cannot advance/);
    expect(() => resumeWorkOrder(proposed, 'W-001', 1)).toThrow(
      /cannot resume/,
    );

    const active = activateWorkOrder(
      reserveWorkOrder(proposed, 'M-001', 'W-001'),
      1,
    );
    expect(() => advanceWorkOrder(active, 0, 1)).not.toThrow();
    const cancelled = cancelWorkOrder(active, 'changed plan');
    expect(cancelled.status).toBe('cancelled');
    expect(() => cancelWorkOrder(cancelled, 'again')).toThrow(/invalid/);
  });

  test('completion is idempotent but cannot override failure', () => {
    const active = activateWorkOrder(
      reserveWorkOrder(newOrder(), 'M-001', 'W-001'),
      1,
    );
    const completed = advanceWorkOrder(active, 1_000, 2);
    expect(completeWorkOrder(completed)).toBe(completed);

    const failed = failWorkOrder(active, 'machine failure');
    const inconsistentFailedOrder = { ...failed, progressPct: 100 };
    expect(() => completeWorkOrder(inconsistentFailedOrder)).toThrow(/invalid/);
  });

  test('queues and orders by priority, age, then ID', () => {
    const queued = queueWorkOrder(newOrder('WO-003', 5, 1), 'capacity');
    expect(queued.status).toBe('queued');
    const orders = [
      newOrder('WO-002', 5, 2),
      newOrder('WO-001', 5, 2),
      newOrder('WO-004', 9, 3),
      newOrder('WO-005', 0, 0),
    ];
    expect(sortWorkOrders(orders).map((order) => order.id)).toEqual([
      'WO-004',
      'WO-001',
      'WO-002',
      'WO-005',
    ]);
  });

  test('queueing a delegated proposal preserves its operator', () => {
    const proposed = {
      ...newOrder('WO-DELEG', 5, 1),
      status: 'proposed' as const,
      operatorId: 'W-002',
    };
    const queued = queueWorkOrder(proposed, 'capacity');
    expect(queued.status).toBe('queued');
    expect(queued.operatorId).toBe('W-002');
  });

  test('queueing an active order releases its machine and operator', () => {
    const active = activateWorkOrder(
      reserveWorkOrder(newOrder(), 'M-001', 'W-001'),
      1,
    );
    const queued = queueWorkOrder(active, 'phase_capacity');

    expect(queued.status).toBe('queued');
    expect(queued.machineId).toBeNull();
    expect(queued.operatorId).toBeNull();
    expect(boundMachineIds([queued])).toEqual([]);
    expect(boundOperatorIds([queued])).toEqual([]);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(boundMachineIds).not.toBeAny();
expectTypeOf(boundOperatorIds).not.toBeAny();
expectTypeOf(cancelWorkOrder).not.toBeAny();
expectTypeOf(completeWorkOrder).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(failWorkOrder).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(queueWorkOrder).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(resumeWorkOrder).not.toBeAny();
expectTypeOf(sortWorkOrders).not.toBeAny();
