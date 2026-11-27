/**
 * Probe 3 (seed 1): crew-slot bounds — reported schedulableCrew vs actual bindings.
 * Part A uses the public tool surface (hire_worker, get_action_capacity).
 * Part B uses published engine helpers READ-ONLY on an in-memory state copy to
 * exercise auto-dispatch deterministically (no source modification, no provider).
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { planOperation } from '../../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  boundOperatorIds,
  boundMachineIds,
} from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { runScheduler } from '../../../../src/farmbench/engine/scheduler/index.ts';
import {
  capacityResourcesForState,
  phaseCapacity,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
  availableCrewHours,
} from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

const hire1 = await invokeTool(session, 'hire_worker', { role: 'field' });
const hire2 = await invokeTool(session, 'hire_worker', { role: 'field' });
const cap = await invokeTool(session, 'get_action_capacity', {});
const cd = cap.ok ? (cap.data as any) : null;

const state = st();
const employed = (state.labour?.workers ?? []).filter((w) => w.employed).map((w) => w.id);
const resources = capacityResourcesForState(state);
const pc = phaseCapacity(state.clock, resources);
const reserve = resolveOverheadReserveHours(state, resources);
const schedulable = schedulableCrewSlots(resources.crew, reserve);

// Build 3 queued till orders; auto-dispatch must pick free operators itself.
const field = state.fields[0]!;
const plan = planOperation(
  { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
);
const queued = Array.from({ length: 3 }, (_, i) =>
  queueWorkOrder(
    createWorkOrder({
      id: `WO-OVER-${i + 1}`,
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
    }),
    'phase_capacity',
  ),
);
const seeded = { ...state, workOrders: queued };
const result = runScheduler(seeded, pc.fieldHours, state.clock, resources);
const active = result.state.workOrders.filter((o) => o.status === 'active');
const boundOps = boundOperatorIds(active as any);
const boundMach = boundMachineIds(active as any);

console.log(JSON.stringify({
  seed: '1',
  partA_toolSurface: {
    hire1: { ok: hire1.ok, code: hire1.code },
    hire2: { ok: hire2.ok, code: hire2.code },
    employedWorkers: employed,
    reportedCrew: cd?.crew,
    reportedSchedulableCrew: cd?.schedulableCrew,
    reportedAvailableCrewHours: cd?.availableCrewHours,
    reportedOverheadReserveHours: cd?.overheadReserveHours,
  },
  partB_autoDispatch: {
    effectiveCrew: resources.crew,
    reserve,
    schedulableCrewFromHelper: schedulable,
    availableCrewHours: availableCrewHours(pc, reserve),
    queuedOrdersIn: queued.length,
    activeOrdersOut: active.length,
    boundOperators: boundOps,
    boundOperatorCount: boundOps.length,
    boundMachineCount: boundMach.length,
    overBindsReportedSchedulableCrew: boundOps.length > schedulable,
    stillQueued: result.state.workOrders.filter((o) => o.status === 'queued').length,
  },
}, null, 2));
