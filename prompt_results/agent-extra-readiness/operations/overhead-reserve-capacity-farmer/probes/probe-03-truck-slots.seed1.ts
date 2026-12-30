/**
 * Seed-1 probe: truck slots are bounded in dispatch and reported by the
 * observation slice, but `get_action_capacity` reports the raw fleet count
 * with no bound-truck netting.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  capacityResourcesForState,
  capacityTruthView,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { runScheduler } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const state = run.state;
const catalog = run.catalog;
const truck = state.machinery.machines.find(
  (machine) =>
    machine.equipmentId?.startsWith('grain_truck') === true &&
    machine.condition > 0 &&
    machine.outOfService !== true,
);
if (truck === undefined) throw new Error('seed 1 has no serviceable grain truck');

const plan = planOperation(
  { acres: 10, widthM: 30, lengthM: 150 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);
const haulOrder = {
  ...createWorkOrder({
    id: 'WO-HAUL-1',
    operation: 'haul',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: 400,
    plan,
    createdTick: 0,
  }),
  status: 'active' as const,
  machineId: truck.machineId,
  operatorId: 'W-owner',
};
const withHaul = { ...state, workOrders: [haulOrder] };

const capacityTool = findTool('get_action_capacity');
if (capacityTool === undefined) throw new Error('get_action_capacity missing');
const toolResult = capacityTool.invoke(withHaul, {}, {
  catalog,
  capacityResources: capacityResourcesForState(withHaul, undefined, catalog.equipment),
} as never);
const reported = toolResult.data as Record<string, unknown>;

const observation = buildObservation(withHaul, { catalog, seed: '1' }) as Record<string, unknown>;
const observedCapacity = observation['capacity'] as Record<string, unknown>;

// Dispatch: a second queued haul order must not bind while the truck slot is held.
const secondHaul = {
  ...createWorkOrder({
    id: 'WO-HAUL-2',
    operation: 'haul',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: 5,
    plan,
    createdTick: 0,
  }),
  status: 'queued' as const,
};
const dispatched = runScheduler(
  { ...withHaul, workOrders: [haulOrder, secondHaul] },
  5,
  state.clock,
  capacityResourcesForState(withHaul),
);

console.log(
  JSON.stringify(
    {
      truckMachineId: truck.machineId,
      get_action_capacity: {
        trucks: reported['trucks'],
        boundMachines: reported['boundMachines'],
        schedulableMachines: reported['schedulableMachines'],
        active: reported['active'],
      },
      observation_capacity: {
        truckSlots: observedCapacity['truckSlots'],
        truckSlotsBound: observedCapacity['truckSlotsBound'],
        truckSlotsFree: observedCapacity['truckSlotsFree'],
      },
      truthView: capacityTruthView(withHaul, catalog.equipment),
      dispatchSecondHaulStatus: dispatched.state.workOrders.find(
        (order) => order.id === 'WO-HAUL-2',
      )?.status,
      dispatchSecondHaulPausedReason: dispatched.state.workOrders.find(
        (order) => order.id === 'WO-HAUL-2',
      )?.pausedReason,
    },
    null,
    1,
  ),
);
