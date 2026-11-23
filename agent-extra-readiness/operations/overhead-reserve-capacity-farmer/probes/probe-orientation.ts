/**
 * Probe 1 (seed 1): orientation + reserve reporting through the public dispatcher.
 * All state reads go through invokeTool; direct imports are READ-ONLY helpers.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  capacityResourcesForState,
  phaseCapacity,
  availableCrewHours,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
  overheadReserveHoursForState,
  DEFAULT_CAPACITY_RESOURCES,
} from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

const cap = await invokeTool(session, 'get_action_capacity', {});
const obs = await invokeTool(session, 'get_observation', {});
const cd = cap.ok ? (cap.data as any) : null;
const od = obs.ok ? (obs.data as any) : null;

const resources = capacityResourcesForState(st());
const pc = phaseCapacity(st().clock, resources);
const reserve = resolveOverheadReserveHours(st(), resources);

console.log(JSON.stringify({
  seed: '1',
  toolReachable: { get_action_capacity: cap.ok, get_observation: obs.ok },
  toolPhase: cd?.phase,
  actionCapacity: cd,
  helperEcho: {
    crewHours: pc.crewHours,
    windowHours: pc.windowHours,
    reserve,
    reserveForState: overheadReserveHoursForState(st()),
    availableCrewHours: availableCrewHours(pc, reserve),
    schedulableCrew: schedulableCrewSlots(resources.crew, reserve),
    reportedMatchesHelper:
      cd?.crewHours === pc.crewHours &&
      cd?.availableCrewHours === availableCrewHours(pc, reserve) &&
      cd?.schedulableCrew === schedulableCrewSlots(resources.crew, reserve),
    rawVsAvailableCrewHours: {
      raw: pc.crewHours,
      reserved: availableCrewHours(pc, reserve),
      delta: pc.crewHours - availableCrewHours(pc, reserve),
    },
  },
  defaults: DEFAULT_CAPACITY_RESOURCES,
  observationCapacity: od?.capacity ?? null,
  observationHasReserveFields: {
    overheadReserveHours: od && Object.prototype.hasOwnProperty.call(od, 'overheadReserveHours'),
    availableCrewHours: od && Object.prototype.hasOwnProperty.call(od, 'availableCrewHours'),
    schedulableCrew: od && Object.prototype.hasOwnProperty.call(od, 'schedulableCrew'),
    truckSlots: od && Object.prototype.hasOwnProperty.call(od, 'truckSlots'),
  },
  observationTopKeys: od ? Object.keys(od).sort() : [],
}, null, 2));
