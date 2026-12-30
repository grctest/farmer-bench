/**
 * Seed-1 engine probe: `schedulableCrewSlots` (documented slot helper) vs the
 * live dispatch slot math (`crewSlotsAfterReserves` + `availableSlotsFor`).
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  availableSlotsFor,
  capacityResourcesForState,
  crewSlotsAfterReserves,
  phaseCapacity,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const base = run.state;
const hired = {
  id: 'W-A',
  role: 'operator',
  skill: 1,
  hourlyWageCents: 2000,
  shiftHours: 8,
  fatigue: 0,
  payAccruedCents: 0,
  employed: true,
  certifications: [] as string[],
};
const state = {
  ...base,
  labour: { workers: [hired, { ...hired, id: 'W-B' }], wagesPayableCents: 0 },
};

const resources = capacityResourcesForState(state);
const capacity = phaseCapacity(state.clock, resources);
const reserve = resolveOverheadReserveHours(state, resources);
const afterReserves = crewSlotsAfterReserves(
  state,
  capacity,
  resources.crew,
  reserve,
);

console.log(
  JSON.stringify(
    {
      resources: { crew: resources.crew, machines: resources.machines },
      reserveHoursPerDay: reserve,
      schedulableCrewSlots: schedulableCrewSlots(resources.crew, reserve),
      crewSlotsAfterReserves: {
        crewHours: afterReserves.crewHours,
        slots: afterReserves.slots,
      },
      dispatchSlots: availableSlotsFor(
        resources,
        0,
        0,
        afterReserves.slots,
      ),
      note:
        'dispatchSlots = 3 with zero bound operators/machines; schedulableCrewSlots = 2',
    },
    null,
    1,
  ),
);
