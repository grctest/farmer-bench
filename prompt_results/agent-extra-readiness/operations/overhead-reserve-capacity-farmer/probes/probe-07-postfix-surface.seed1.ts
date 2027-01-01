/**
 * Seed-1 post-implementation probe: get_action_capacity nets bound operators
 * and truck slots, publishes dispatchSlots, and distinguishes raw phase crew
 * hours from the reserve-adjusted budget. Also checks that schedulableCrewSlots
 * agrees with the live dispatch slot math.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  availableSlotsFor,
  capacityResourcesForState,
  capacityTruthView,
  crewSlotsAfterReserves,
  phaseCapacity,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { boundTruckSlots } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const catalog = session.run.catalog;

const fresh = (await invokeTool(session, 'get_action_capacity', {})).data as Record<
  string,
  unknown
>;

await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});
const created = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 10,
});
const id = String((created.data as Record<string, unknown>)['id']);
await invokeTool(session, 'activate_work_order', {
  workOrderId: id,
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
});
const afterBind = (await invokeTool(session, 'get_action_capacity', {}))
  .data as Record<string, unknown>;
const truthAfterBind = capacityTruthView(session.run.state, catalog.equipment);

const state = session.run.state;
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
const haul = {
  ...createWorkOrder({
    id: 'WO-HAUL-PROBE',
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
const withHaul = { ...state, workOrders: [haul] };
const tool = (await import('../../../../../src/farmbench/tools/registry.ts')).findTool(
  'get_action_capacity',
);
if (tool === undefined) throw new Error('get_action_capacity missing');
const truckReport = tool.invoke(withHaul, {}).data as Record<string, unknown>;
const truckBound = boundTruckSlots(withHaul.workOrders, withHaul);

const base = await createRun({ seed: '1' });
const worker = {
  id: 'W-A',
  role: 'operator' as const,
  skill: 1,
  hourlyWageCents: 2000,
  shiftHours: 8,
  fatigue: 0,
  payAccruedCents: 0,
  employed: true,
  certifications: [] as string[],
};
const threeCrewState = {
  ...base.state,
  labour: {
    workers: [worker, { ...worker, id: 'W-B' }],
    wagesPayableCents: 0,
  },
};
const threeResources = capacityResourcesForState(threeCrewState);
const threeCapacity = phaseCapacity(threeCrewState.clock, threeResources);
const threeReserve = resolveOverheadReserveHours(threeCrewState, threeResources);
const threeAfter = crewSlotsAfterReserves(
  threeCrewState,
  threeCapacity,
  threeResources.crew,
  threeReserve,
);

console.log(
  JSON.stringify(
    {
      fresh: {
        crewHours: fresh['crewHours'],
        phaseCrewHours: fresh['phaseCrewHours'],
        availableCrewHours: fresh['availableCrewHours'],
        overheadReserveHours: fresh['overheadReserveHours'],
        schedulableCrew: fresh['schedulableCrew'],
        boundOperators: fresh['boundOperators'],
        trucks: fresh['trucks'],
        truckSlots: fresh['truckSlots'],
        truckSlotsBound: fresh['truckSlotsBound'],
        truckSlotsFree: fresh['truckSlotsFree'],
        dispatchSlots: fresh['dispatchSlots'],
      },
      afterBind: {
        schedulableCrew: afterBind['schedulableCrew'],
        schedulableBindableCrew: afterBind['schedulableBindableCrew'],
        boundOperators: afterBind['boundOperators'],
        boundMachines: afterBind['boundMachines'],
        dispatchSlots: afterBind['dispatchSlots'],
        truthDispatchSlots: truthAfterBind.dispatchSlots,
      },
      truckBound: {
        reportedTrucks: truckReport['trucks'],
        truckSlots: truckReport['truckSlots'],
        truckSlotsBound: truckReport['truckSlotsBound'],
        truckSlotsFree: truckReport['truckSlotsFree'],
        boundTruckSlots: truckBound,
      },
      schedulableCrewSlots: {
        crew: threeResources.crew,
        reserve: threeReserve,
        helper: schedulableCrewSlots(threeResources.crew, threeReserve),
        crewSlotsAfterReserves: threeAfter.slots,
        dispatchSlots: availableSlotsFor(threeResources, 0, 0, threeAfter.slots),
      },
    },
    null,
    1,
  ),
);
