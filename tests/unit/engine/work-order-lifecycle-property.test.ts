/** Work-order lifecycle property: reservations released exactly once + truck-slot cap. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import * as fc from 'fast-check';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { isTruckMachine } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  nightlyOperatorRelease,
  reassignStaleMachine,
  releaseStaleMachine,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  boundTruckSlots,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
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
  preemptForHigherPriority,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  type WorkOrderState,
  type WorkOrderStatus,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

const MACHINES = ['M-1', 'M-2', 'M-3'];
const OPERATORS = ['W-1', 'W-2', 'W-3'];
const TERMINAL: readonly WorkOrderStatus[] = [
  'complete',
  'cancelled',
  'failed',
];

const plan = planOperation(
  { acres: 10, widthM: 100, lengthM: 100 },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
);

/** Fresh proposed order with a unique id. */
function freshOrder(id: string): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: 'F-1',
    acres: 10,
    plan,
    createdTick: 0,
  });
}

/** Per-order bind/release ledger for the exactly-once check. */
interface BindingLedger {
  machineBinds: number;
  machineReleases: number;
  operatorBinds: number;
  operatorReleases: number;
}

/** Folds one accepted transition into the bind/release ledger. */
function trackBindings(
  ledger: BindingLedger,
  before: WorkOrderState,
  after: WorkOrderState,
): void {
  if (before.machineId === null && after.machineId !== null) {
    ledger.machineBinds += 1;
  }
  if (before.machineId !== null && after.machineId === null) {
    ledger.machineReleases += 1;
  }
  if (before.operatorId === null && after.operatorId !== null) {
    ledger.operatorBinds += 1;
  }
  if (before.operatorId !== null && after.operatorId === null) {
    ledger.operatorReleases += 1;
  }
}

/** Global reservation invariants checked after every accepted command. */
function assertReservationInvariants(orders: readonly WorkOrderState[]): void {
  const machines = orders.flatMap((order) =>
    order.machineId === null ||
    order.status === 'proposed' ||
    order.status === 'queued' ||
    order.status === 'complete' ||
    order.status === 'cancelled' ||
    order.status === 'failed'
      ? []
      : [order.machineId],
  );
  expect(new Set(machines).size).toBe(machines.length);
  for (const order of orders) {
    if (
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed' ||
      order.status === 'proposed' ||
      order.status === 'queued'
    ) {
      expect(order.machineId).toBeNull();
      expect(order.operatorId).toBeNull();
    }
    if (
      order.status === 'paused_weather' ||
      order.status === 'paused_zone_blocked'
    ) {
      // Weather/zone pauses release the operator but keep the machine.
      expect(order.operatorId).toBeNull();
    }
  }
}

type WalkCommand = {
  readonly op:
    | 'reserve'
    | 'activate'
    | 'queue'
    | 'pause_weather'
    | 'pause_operator'
    | 'resume'
    | 'advance'
    | 'complete'
    | 'cancel'
    | 'fail'
    | 'release_stale'
    | 'reassign_stale'
    | 'nightly_release'
    | 'preempt';
  readonly order: number;
  readonly machine: string;
  readonly operator: string;
  readonly hours: number;
  readonly tick: number;
  readonly day: number;
};

const walkCommandArb: fc.Arbitrary<WalkCommand> = fc.record({
  op: fc.constantFrom(
    'reserve',
    'activate',
    'queue',
    'pause_weather',
    'pause_operator',
    'resume',
    'advance',
    'complete',
    'cancel',
    'fail',
    'release_stale',
    'reassign_stale',
    'nightly_release',
    'preempt',
  ),
  order: fc.integer({ min: 0, max: 3 }),
  machine: fc.constantFrom(...MACHINES),
  operator: fc.constantFrom(...OPERATORS),
  hours: fc.integer({ min: 0, max: 4 }),
  tick: fc.integer({ min: 0, max: 50 }),
  day: fc.integer({ min: 1, max: 60 }),
});

/** Applies one walk command; throws when the transition is illegal. */
function applyWalkCommand(
  orders: WorkOrderState[],
  command: WalkCommand,
  step: number,
): WorkOrderState[] {
  const index = command.order % orders.length;
  const order = orders[index];
  if (order === undefined) throw new Error('missing order');
  const others = orders.filter((_, id) => id !== index);
  switch (command.op) {
    case 'reserve':
      // Booking gate (mirrors MACHINE_BUSY/OPERATOR_BUSY in activation):
      // pure reserveWorkOrder binds blindly; the registry refuses a busy
      // binding, so the walk rejects it the same way.
      if (
        boundMachineIds(others).includes(command.machine) ||
        boundOperatorIds(others).includes(command.operator)
      ) {
        throw new Error('binding is busy');
      }
      return orders.with(
        index,
        reserveWorkOrder(order, command.machine, command.operator),
      );
    case 'activate':
      return orders.with(index, activateWorkOrder(order, command.tick));
    case 'queue':
      return orders.with(index, queueWorkOrder(order, 'walk'));
    case 'pause_weather':
      return orders.with(
        index,
        pauseWorkOrder(
          order,
          'weather',
          'walk',
          command.day,
          Math.floor(command.tick / 1460),
        ),
      );
    case 'pause_operator':
      return orders.with(
        index,
        pauseWorkOrder(
          order,
          'operator',
          'walk',
          command.day,
          Math.floor(command.tick / 1460),
        ),
      );
    case 'resume':
      if (boundOperatorIds(others).includes(command.operator)) {
        throw new Error('operator is busy');
      }
      return orders.with(
        index,
        resumeWorkOrder(order, command.operator, command.tick),
      );
    case 'advance':
      return orders.with(
        index,
        advanceWorkOrder(order, command.hours, command.tick),
      );
    case 'complete':
      return orders.with(index, completeWorkOrder(order));
    case 'cancel':
      return orders.with(index, cancelWorkOrder(order, 'walk'));
    case 'fail':
      return orders.with(index, failWorkOrder(order, 'walk'));
    case 'release_stale':
      return orders.with(index, releaseStaleMachine(order, command.day));
    case 'reassign_stale':
      if (boundMachineIds(others).includes(command.machine)) {
        throw new Error('machine is busy');
      }
      return orders.with(
        index,
        reassignStaleMachine(order, command.machine, command.day),
      );
    case 'nightly_release':
      return orders.with(index, nightlyOperatorRelease(order));
    case 'preempt': {
      if (order.machineId === null) throw new TypeError('nothing to preempt');
      const result = preemptForHigherPriority(
        orders,
        {
          id: `__incoming-${step}`,
          priority: order.priority + 1,
          machineId: order.machineId,
        },
        command.day,
        Math.floor(command.tick / 1460),
      );
      return result.orders;
    }
  }
}

// @lat: [[unit-engine#Engine unit tests#work-order lifecycle property]]
describe('work-order lifecycle property', () => {
  test('reservations are released exactly once over generated command streams', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 3 }),
        fc.array(walkCommandArb, { minLength: 5, maxLength: 25 }),
        (orderCount, commands) => {
          let orders: WorkOrderState[] = Array.from(
            { length: orderCount },
            (_, id) => freshOrder(`WO-WALK-${id}`),
          );
          const ledgers = new Map<string, BindingLedger>();
          for (const order of orders) {
            ledgers.set(order.id, {
              machineBinds: 0,
              machineReleases: 0,
              operatorBinds: 0,
              operatorReleases: 0,
            });
          }
          commands.forEach((command, step) => {
            const before = orders.map((order) => order);
            let next: WorkOrderState[];
            try {
              next = applyWalkCommand(orders, command, step);
            } catch {
              // Illegal transitions reject; the stream keeps walking.
              assertReservationInvariants(orders);
              return;
            }
            for (const order of next) {
              const prev = before.find(
                (candidate) => candidate.id === order.id,
              );
              const ledger = ledgers.get(order.id);
              if (prev !== undefined && ledger !== undefined) {
                trackBindings(ledger, prev, order);
              }
            }
            orders = next;
            assertReservationInvariants(orders);
          });
          // Exactly-once settlement: every bind is matched by one release,
          // with at most one live binding per side on non-terminal orders.
          for (const order of orders) {
            const ledger = ledgers.get(order.id);
            if (ledger === undefined) throw new Error('missing ledger');
            const liveMachine = order.machineId === null ? 0 : 1;
            const liveOperator = order.operatorId === null ? 0 : 1;
            expect(ledger.machineBinds).toBe(
              ledger.machineReleases + liveMachine,
            );
            expect(ledger.operatorBinds).toBe(
              ledger.operatorReleases + liveOperator,
            );
            if (
              (TERMINAL as readonly string[]).includes(order.status) ||
              order.status === 'proposed' ||
              order.status === 'queued'
            ) {
              expect(liveMachine).toBe(0);
              expect(liveOperator).toBe(0);
            }
          }
          // Frozen terminals: no mutating op can move a terminal order, so
          // a released reservation can never be released (or rebound) twice.
          // The one exception is completeWorkOrder, idempotent by design:
          // re-completing must preserve the terminal state and null
          // bindings instead of throwing.
          for (const order of orders) {
            if (!(TERMINAL as readonly string[]).includes(order.status)) {
              continue;
            }
            const frozen: (() => unknown)[] = [
              () => reserveWorkOrder(order, 'M-1', 'W-1'),
              () => activateWorkOrder(order, 99),
              () => queueWorkOrder(order, 'walk'),
              () => pauseWorkOrder(order, 'weather', 'walk', 99, 0),
              () => resumeWorkOrder(order, 'W-1', 99),
              () => advanceWorkOrder(order, 1, 99),
              () => cancelWorkOrder(order, 'walk'),
              () => failWorkOrder(order, 'walk'),
            ];
            for (const attempt of frozen) {
              expect(attempt).toThrow();
            }
            if (order.status === 'complete') {
              const again = completeWorkOrder(order);
              expect(again.status).toBe('complete');
              expect(again.machineId).toBeNull();
              expect(again.operatorId).toBeNull();
            } else {
              expect(() => completeWorkOrder(order)).toThrow();
            }
          }
        },
      ),
      { numRuns: 150 },
    );
  });

  test('tick effect streams release each completion once and never over-subscribe trucks', () => {
    fc.assert(
      fc.property(
        fc.record({
          trucks: fc.integer({ min: 0, max: 2 }),
          hauls: fc.integer({ min: 0, max: 3 }),
          tills: fc.integer({ min: 0, max: 3 }),
          fastRate: fc.boolean(),
        }),
        (mix) => {
          if (mix.hauls + mix.tills === 0) return;
          const state = buildStartingState(catalog);
          const field = state.fields[0];
          if (field === undefined) throw new Error('missing field');
          const fastPlan = { ...plan, areaRateAcH: 500 };
          const slowPlan = { ...plan, areaRateAcH: 0.5 };
          const chosenPlan = mix.fastRate ? fastPlan : slowPlan;
          const queued: WorkOrderState[] = [
            ...Array.from({ length: mix.hauls }, (_, id) =>
              queueWorkOrder(
                createWorkOrder({
                  id: `WO-HAUL-${id}`,
                  operation: 'haul',
                  fieldId: field.id,
                  acres: 10,
                  plan: chosenPlan,
                  createdTick: 0,
                }),
                'property',
              ),
            ),
            ...Array.from({ length: mix.tills }, (_, id) =>
              queueWorkOrder(
                createWorkOrder({
                  id: `WO-TILL-${id}`,
                  operation: 'till',
                  fieldId: field.id,
                  acres: 10,
                  plan: chosenPlan,
                  createdTick: 0,
                }),
                'property',
              ),
            ),
          ];
          let current: FarmState = { ...state, workOrders: queued };
          const completions = new Map<string, number>();
          const resources = {
            crew: 3,
            machines: 3,
            trucks: mix.trucks,
          };
          for (let tick = 0; tick < 3; tick += 1) {
            const result = runScheduler(current, 2, current.clock, resources);
            current = result.state;
            // Truck-slot cap: haul/transport bindings never exceed the fleet.
            expect(
              boundTruckSlots(current.workOrders, current),
            ).toBeLessThanOrEqual(mix.trucks);
            const byId = new Map(
              current.machinery.machines.map((machine) => [
                machine.machineId,
                machine,
              ]),
            );
            expect(
              current.workOrders.filter((order) => {
                if (
                  (order.operation !== 'haul' &&
                    order.operation !== 'transport_machine') ||
                  order.status !== 'active' ||
                  order.machineId === null
                ) {
                  return false;
                }
                const machine = byId.get(order.machineId);
                return (
                  machine !== undefined &&
                  isTruckMachine(
                    machine,
                    current.clock.yearIndex,
                    current.clock.day,
                  )
                );
              }).length,
            ).toBeLessThanOrEqual(mix.trucks);
            // Each completion emits exactly one notice and releases both
            // bindings; a completed order never progresses again.
            const seenThisTick = new Set<string>();
            for (const progressed of result.progressed) {
              if (progressed.order.status !== 'complete') continue;
              const id = progressed.order.id;
              expect(seenThisTick.has(id)).toBe(false);
              seenThisTick.add(id);
              completions.set(id, (completions.get(id) ?? 0) + 1);
              expect(progressed.order.machineId).toBeNull();
              expect(progressed.order.operatorId).toBeNull();
            }
            for (const machineId of result.completedMachineIds) {
              expect(typeof machineId).toBe('string');
            }
            expect(new Set(result.completedMachineIds).size).toBe(
              result.completedMachineIds.length,
            );
          }
          for (const [, count] of completions) {
            expect(count).toBe(1);
          }
          for (const order of current.workOrders) {
            if (order.status === 'complete') {
              expect(order.machineId).toBeNull();
              expect(order.operatorId).toBeNull();
            }
          }
        },
      ),
      { numRuns: 60 },
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(boundMachineIds).not.toBeAny();
expectTypeOf(boundOperatorIds).not.toBeAny();
expectTypeOf(boundTruckSlots).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(cancelWorkOrder).not.toBeAny();
expectTypeOf(completeWorkOrder).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(failWorkOrder).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(nightlyOperatorRelease).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(preemptForHigherPriority).not.toBeAny();
expectTypeOf(queueWorkOrder).not.toBeAny();
expectTypeOf(reassignStaleMachine).not.toBeAny();
expectTypeOf(releaseStaleMachine).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(resumeWorkOrder).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
