/** Seed-1 dispatcher probe: orientation, capacity derivation and per-phase capacity. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { PHASES } from '../../../../../src/farmbench/engine/clock.ts';
import {
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = session.run.state;

const observation = await invokeTool(session, 'get_observation');
const capacityTool = await invokeTool(session, 'get_action_capacity');
const obs = observation.data as Record<string, unknown>;
const obsCapacity = obs['capacity'] as Record<string, unknown>;

const derived = capacityResourcesForState(state, DEFAULT_CAPACITY_RESOURCES);
const phases = PHASES.map((phase) =>
  phaseCapacity({ ...state.clock, phase }, derived),
);

const report = {
  seed: run.seed,
  clock: state.clock,
  orientation: {
    observationCode: observation.code,
    hasCapacitySlice: obs['capacity'] !== undefined,
    capacityKeys:
      obsCapacity === undefined ? [] : Object.keys(obsCapacity),
    capacitySlice: obsCapacity,
    enablingToolsInDomain: (obs['domains'] as Record<string, unknown> | undefined)?.[
      'scheduler'
    ],
  },
  capacityTool: {
    code: capacityTool.code,
    phase: (capacityTool.data as Record<string, unknown>)['phase'],
    crew: (capacityTool.data as Record<string, unknown>)['crew'],
    machines: (capacityTool.data as Record<string, unknown>)['machines'],
    trucks: (capacityTool.data as Record<string, unknown>)['trucks'],
    crewHours: (capacityTool.data as Record<string, unknown>)['crewHours'],
    availableCrewHours: (capacityTool.data as Record<string, unknown>)['availableCrewHours'],
    overheadReserveHours: (capacityTool.data as Record<string, unknown>)['overheadReserveHours'],
    schedulableMachines: (capacityTool.data as Record<string, unknown>)['schedulableMachines'],
    schedulableCrew: (capacityTool.data as Record<string, unknown>)['schedulableCrew'],
    bindableCrew: (capacityTool.data as Record<string, unknown>)['bindableCrew'],
  },
  derivedResources: {
    crew: derived.crew,
    bindableCrew: derived.bindableCrew,
    machines: derived.machines,
    trucks: derived.trucks,
    nightLights: derived.nightLights,
    fatigueMultiplier: derived.fatigueMultiplier,
    effectiveCrewHoursFactor: derived.effectiveCrewHoursFactor,
    fleet: state.machinery.machines.map((machine) => ({
      machineId: machine.machineId,
      equipmentId: machine.equipmentId,
      condition: machine.condition,
      laidUp: machine.laidUp ?? false,
    })),
    employedWorkers: (state.labour?.workers ?? []).filter((w) => w.employed).length,
  },
  derivedPhases: phases,
  parity: {
    observationMatchesDerived:
      obsCapacity !== undefined &&
      obsCapacity['crewSlots'] === derived.crew &&
      obsCapacity['machineSlots'] === derived.machines &&
      obsCapacity['truckSlots'] === derived.trucks,
    observationCrewSlots: obsCapacity?.['crewSlots'],
    derivedCrewSlots: derived.crew,
    observationMachineSlots: obsCapacity?.['machineSlots'],
    derivedMachineSlots: derived.machines,
    observationTruckSlots: obsCapacity?.['truckSlots'],
    derivedTruckSlots: derived.trucks,
    observationPhaseCount: Array.isArray(obsCapacity?.['phases'])
      ? (obsCapacity['phases'] as unknown[]).length
      : 0,
    derivedPhaseCount: phases.length,
  },
};

console.log(JSON.stringify(report, null, 2));
