/**
 * Seed-1 dispatcher probe: orientation, capacity report, reserve derivation.
 *
 * Shows that `get_action_capacity` exposes crew hours + the overhead reserve
 * before any order, that the reserve is a daily figure apportioned by phase
 * window into `availableCrewHours`, and that the reported
 * `schedulableCrew`/`schedulableMachines` do not net already-bound operators.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  availableCrewHours,
  capacityResourcesForState,
  capacityTruthView,
  overheadReserveHoursForState,
  phaseCapacity,
  reservePhaseShareHours,
  resolveOverheadReserveHours,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { PHASES } from '../../../../../src/farmbench/engine/clock.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = session.run.state;
const catalog = session.run.catalog;

const before = await invokeTool(session, 'get_action_capacity', {});
const reported = before.data as Record<string, unknown>;

const resources = capacityResourcesForState(state, undefined, catalog.equipment);
const reserve = resolveOverheadReserveHours(state, resources);
const perPhase = PHASES.map((phase) => {
  const capacity = phaseCapacity({ ...state.clock, phase }, resources);
  const share = reservePhaseShareHours(reserve, capacity.windowHours);
  return {
    phase,
    windowHours: capacity.windowHours,
    crewHours: capacity.crewHours,
    reserveShareHours: Math.round(share * 1000) / 1000,
    availableCrewHours: availableCrewHours(capacity, reserve),
  };
});

const observation = buildObservation(state, { catalog, seed: '1' }) as Record<string, unknown>;
const observedCapacity = observation['capacity'] as Record<string, unknown> | undefined;

console.log(
  JSON.stringify(
    {
      clock: state.clock,
      get_action_capacity: {
        phase: reported['phase'],
        windowHours: reported['windowHours'],
        crewHours: reported['crewHours'],
        overheadReserveHours: reported['overheadReserveHours'],
        overheadReserveHoursPerDay: reported['overheadReserveHoursPerDay'],
        availableCrewHours: reported['availableCrewHours'],
        crew: reported['crew'],
        schedulableCrew: reported['schedulableCrew'],
        bindableCrew: reported['bindableCrew'],
        machines: reported['machines'],
        boundMachines: reported['boundMachines'],
        schedulableMachines: reported['schedulableMachines'],
        trucks: reported['trucks'],
      },
      derived: {
        resources: {
          crew: resources.crew,
          machines: resources.machines,
          trucks: resources.trucks,
          fatigueMultiplier: resources.fatigueMultiplier,
        },
        overheadReserveHoursForState: overheadReserveHoursForState(state),
        resolveOverheadReserveHours: reserve,
        perPhase,
        truthView: capacityTruthView(state, catalog.equipment),
      },
      observation_capacity: observedCapacity
        ? {
            crewHours: observedCapacity['crewHours'],
            overheadReserveHours: observedCapacity['overheadReserveHours'],
            truckSlots: observedCapacity['truckSlots'],
            truckSlotsBound: observedCapacity['truckSlotsBound'],
            truckSlotsFree: observedCapacity['truckSlotsFree'],
          }
        : null,
    },
    null,
    1,
  ),
);
