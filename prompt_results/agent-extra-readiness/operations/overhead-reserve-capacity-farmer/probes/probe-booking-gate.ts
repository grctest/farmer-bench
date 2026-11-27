/**
 * Probe 5 (seed 1): booking gate enforces schedulableCrew (reserve holds one slot).
 * Published tool handler called READ-ONLY on an in-memory state copy.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { planOperation } from '../../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  reserveWorkOrder,
  activateWorkOrder,
} from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { activateOperationWorkOrder } from '../../../../src/farmbench/tools/registry-work-order-activation.ts';
import {
  capacityResourcesForState,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'hire_worker', { role: 'field' });
await invokeTool(session, 'hire_worker', { role: 'field' });
const state = session.run.state;
const resources = capacityResourcesForState(state);
const reserve = resolveOverheadReserveHours(state, resources);
const schedulable = schedulableCrewSlots(resources.crew, reserve);
const field = state.fields[0]!;
const plan = planOperation(
  { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
);
const machines = state.machinery.machines.filter((m) => m.condition > 0 && !m.outOfService).map((m) => m.machineId).slice(0, 3);
const mk = (id: string) => createWorkOrder({ id, operation: 'till', fieldId: field.id, acres: field.acres, plan, createdTick: 0 });
const bound = ['W-owner', 'W-1'].map((op, i) =>
  activateWorkOrder(reserveWorkOrder(mk(`WO-BOUND-${i}`), machines[i]!, op), 0),
);
const proposed = mk('WO-THIRD');
const seeded = { ...state, workOrders: [...bound, proposed] };
const gate = activateOperationWorkOrder(seeded, { id: 'WO-THIRD', machine_id: machines[2], operator: 'W-2' }, resources);
const third = gate.state.workOrders.find((o) => o.id === 'WO-THIRD') as any;

console.log(JSON.stringify({
  seed: '1',
  effectiveCrew: resources.crew,
  reserve,
  schedulableCrew: schedulable,
  alreadyBoundOperators: 2,
  thirdOperatorRequested: 'W-2',
  gateResult: { ok: gate.ok, code: gate.code },
  thirdOrder: { status: third?.status, pausedReason: third?.pausedReason, machineId: third?.machineId, operatorId: third?.operatorId },
  heldBackOneSlot: third?.status === 'queued' && String(third?.pausedReason).includes('phase_capacity'),
}, null, 2));
