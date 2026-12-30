/**
 * Fixed-seed stage-2 probe: can a layer flock light programme be set through a
 * real dispatcher tool, is the value persisted, are bounds enforced, and what
 * does the programme cost?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/probes/probe-light-programme.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  advanceHatcheryNight,
  placeChicks,
  setIncubatorEggs,
} from '../../../../src/farmbench/engine/poultry.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);
const herdId = 'H-001';

await invokeTool(session, 'manage_poultry', { action: 'register', herdId });

function batchLight(state: FarmState): (number | null)[] {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  return (herd?.poultryCycle?.batches ?? []).map(
    (batch) => batch.photoperiodHours ?? null,
  );
}

const cashBefore = session.run.state.finance.cashCents;
const set16 = await invokeTool(session, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 16,
});
const cashAfter16 = session.run.state.finance.cashCents;
const light16 = batchLight(session.run.state);

const set8 = await invokeTool(session, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 8,
});
const light8 = batchLight(session.run.state);
const set18 = await invokeTool(session, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 18,
});
const light18 = batchLight(session.run.state);
const low = await invokeTool(session, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 7,
});
const high = await invokeTool(session, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 19,
});
const afterBounds = batchLight(session.run.state);
const unknownHerd = await invokeTool(session, 'manage_poultry', {
  action: 'light',
  herdId: 'H-NOPE',
  hours: 14,
});
const missingHours = await invokeTool(session, 'manage_poultry', {
  action: 'light',
  herdId,
});

// Multi-batch coverage: hatch a second cohort, then confirm bare `light`
// stamps both eligible batches and a targeted `light` stamps one.
let state = session.run.state;
const setEggs = setIncubatorEggs(state, herdId, 200, state.clock);
if (!setEggs.ok) throw new Error(`set_eggs failed: ${setEggs.code}`);
state = setEggs.state;
const hatchOrdinal = state.clock.yearIndex * 365 + state.clock.day - 1 + 22;
const hatchClock = clockAtTick(hatchOrdinal * 4 + 3);
state = advanceHatcheryNight({ ...state, clock: hatchClock }, hatchClock, seed);
const secondBatch = state.livestock[0]?.poultryCycle?.batches.find(
  (batch) => !batch.id.endsWith('-SEED'),
);
if (secondBatch === undefined) throw new Error('hatched batch missing');
const placed = placeChicks(state, herdId, secondBatch.id, state.clock);
if (!placed.ok) throw new Error(`place failed: ${placed.code}`);
state = {
  ...placed.state,
  clock: clockAtTick((hatchOrdinal + 1) * 4),
};

const multiSession = createSession({ ...run, state });
const setAll = await invokeTool(multiSession, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 15,
});
const afterAll = batchLight(multiSession.run.state);
const setOne = await invokeTool(multiSession, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 10,
  batchId: secondBatch.id,
});
const afterOne = batchLight(multiSession.run.state);

// Species gate: broilers may not take a layer light programme.
const layer = multiSession.run.state.livestock[0];
if (layer === undefined) throw new Error('no layer herd');
const broiler = {
  ...layer,
  id: 'H-BROILER-LIGHT',
  speciesId: 'broiler',
  head: 10,
  valueCents: 1000,
};
multiSession.run = {
  ...multiSession.run,
  state: {
    ...multiSession.run.state,
    livestock: [broiler],
  },
};
const broilerLight = await invokeTool(multiSession, 'manage_poultry', {
  action: 'light',
  herdId: broiler.id,
  hours: 16,
});

const out = {
  seed,
  setLight16: {
    code: set16.code,
    data: set16.data,
    persisted: light16,
    cashDeltaCents: cashAfter16 - cashBefore,
    lightCostCents: cashAfter16 - cashBefore,
  },
  bounds: {
    hours8: { code: set8.code, persisted: light8 },
    hours18: { code: set18.code, persisted: light18 },
    hours7: { code: low.code, data: low.data, persisted: afterBounds },
    hours19: { code: high.code, data: high.data, persisted: afterBounds },
    missingHours: { code: missingHours.code, data: missingHours.data },
    unknownHerd: { code: unknownHerd.code, data: unknownHerd.data },
  },
  multiBatch: {
    batchCount: afterAll.length,
    setAll: { code: setAll.code, data: setAll.data, persisted: afterAll },
    setOne: {
      code: setOne.code,
      data: setOne.data,
      persisted: afterOne,
    },
  },
  broilerGated: {
    code: broilerLight.code,
    data: broilerLight.data,
  },
};

console.log(JSON.stringify(out, null, 2));