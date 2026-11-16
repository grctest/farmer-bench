/** Work-order lifecycle properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  cancelWorkOrder,
  createWorkOrder,
  failWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

const operationPlan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

/** Active order. */
function activeOrder(): WorkOrderState {
  const proposed = createWorkOrder({
    id: 'WO-PROPERTY',
    operation: 'plant',
    fieldId: 'F-001',
    acres: 40,
    plan: operationPlan,
    createdTick: 0,
  });
  return activateWorkOrder(reserveWorkOrder(proposed, 'M-001', 'W-001'), 1);
}

// @lat: [[property-engine#Engine property tests#work-order lifecycle properties]]
describe('work-order lifecycle properties', () => {
  test('progress and distance stay consistent, and completion releases bindings', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 500 }), {
          minLength: 1,
          maxLength: 30,
        }),
        (hoursWorked) => {
          let order = activeOrder();
          for (const [index, hours] of hoursWorked.entries()) {
            if (order.status === 'complete') break;
            const previousProgress = order.progressPct;
            order = advanceWorkOrder(order, hours, index + 2);

            expect(order.progressPct).toBeGreaterThanOrEqual(previousProgress);
            expect(order.progressPct).toBeLessThanOrEqual(100);
            expect(order.remainingDistanceKm).toBeCloseTo(
              order.totalDistanceKm * (1 - order.progressPct / 100),
              8,
            );
            if (order.status === 'complete') {
              expect(boundMachineIds([order])).toEqual([]);
              expect(boundOperatorIds([order])).toEqual([]);
            } else {
              expect(boundMachineIds([order])).toEqual(['M-001']);
              expect(boundOperatorIds([order])).toEqual(['W-001']);
            }
          }
        },
      ),
    );
  });

  test('weather and operator pauses preserve only their specified bindings', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.integer({ min: 1, max: 365 }),
        fc.boolean(),
        (weatherPause, day, fail) => {
          const paused = pauseWorkOrder(
            activeOrder(),
            weatherPause ? 'weather' : 'operator',
            'property test',
            day,
            0,
          );
          expect(boundMachineIds([paused])).toEqual(['M-001']);
          expect(boundOperatorIds([paused])).toEqual(
            weatherPause ? [] : ['W-001'],
          );

          const resumed = resumeWorkOrder(paused, 'W-002', day * 4);
          expect(boundMachineIds([resumed])).toEqual(['M-001']);
          expect(boundOperatorIds([resumed])).toEqual(['W-002']);

          const terminal = fail
            ? failWorkOrder(resumed, 'property failure')
            : cancelWorkOrder(resumed, 'property cancellation');
          expect(boundMachineIds([terminal])).toEqual([]);
          expect(boundOperatorIds([terminal])).toEqual([]);
          expect(terminal.machineId).toBeNull();
          expect(terminal.operatorId).toBeNull();
        },
      ),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(boundMachineIds).not.toBeAny();
expectTypeOf(boundOperatorIds).not.toBeAny();
expectTypeOf(cancelWorkOrder).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(failWorkOrder).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(resumeWorkOrder).not.toBeAny();
