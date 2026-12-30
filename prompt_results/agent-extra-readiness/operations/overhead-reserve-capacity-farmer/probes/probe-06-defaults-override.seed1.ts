/**
 * Seed-1 engine probe: DEFAULT_CAPACITY_RESOURCES is only a fallback; live
 * state overrides crew, machines and trucks.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
} from '../../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const state = run.state;

const derived = capacityResourcesForState(state);
const withHugeBase = capacityResourcesForState(
  state,
  { crew: 99, machines: 99, trucks: 99 },
);
const emptyFleet = capacityResourcesForState(
  { ...state, machinery: { machines: [] } },
  { crew: 2, machines: 4, trucks: 0 },
);

console.log(
  JSON.stringify(
    {
      default: DEFAULT_CAPACITY_RESOURCES,
      derivedFromState: {
        crew: derived.crew,
        machines: derived.machines,
        trucks: derived.trucks,
      },
      withHugeBase: {
        crew: withHugeBase.crew,
        machines: withHugeBase.machines,
        trucks: withHugeBase.trucks,
      },
      emptyFleetWithBase: {
        crew: emptyFleet.crew,
        machines: emptyFleet.machines,
        trucks: emptyFleet.trucks,
      },
      phaseCapacityMorning: phaseCapacity(state.clock, derived),
    },
    null,
    1,
  ),
);
