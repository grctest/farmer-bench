/**
 * Fixed-seed probe for the manure-storage-weather farmer lens (prompt 59):
 * stage 1 orientation — what does `manage_manure status` expose for capacity,
 * freeboard, fill fraction, MMP cadence, turn-due state and alerts?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/probes/probe-orientation-status.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  advanceManureStorageNight,
  manureAlerts,
  manureStorageFor,
} from '../../../../src/farmbench/engine/manure-storage.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });

async function statusOf(state: typeof run.state) {
  const session = createSession({ ...run, state });
  const res = await invokeTool(session, 'manage_manure', {
    action: 'status',
  });
  return { code: res.code, data: res.data as any };
}

const before = await statusOf(run.state);

// Register a pit through the public tool, then fill it from the layer herd.
let session = createSession({ ...run });
const reg = await invokeTool(session, 'manage_manure', {
  action: 'register',
  facilityId: 'MF-ORIENT',
  kind: 'pit',
  capacityKg: 5000,
});
let state = session.run.state;

// Fill to ~60% capacity: give the layer herd a large one-night delta.
state = {
  ...state,
  livestock: state.livestock.map((herd) => ({ ...herd, manureKg: 3000 })),
};
state = advanceManureStorageNight(state, state.clock, seed);
let clockDay = 1;
for (let d = 2; d <= 5; d += 1) {
  state = {
    ...state,
    livestock: state.livestock.map((herd) => ({
      ...herd,
      manureKg: (herd.manureKg ?? 0) + 400,
    })),
  };
  state = advanceManureStorageNight(state, clockAtTick((d - 1) * 4 + 2), seed);
  clockDay = d;
}
const filled = await statusOf(state);

// Near-full state: drive the level to >= 95% capacity.
state = {
  ...state,
  livestock: state.livestock.map((herd) => ({
    ...herd,
    manureKg: (herd.manureKg ?? 0) + 4000,
  })),
};
state = advanceManureStorageNight(
  state,
  clockAtTick((clockDay - 1) * 4 + 2),
  seed,
);
const nearFull = await statusOf(state);

// The direct engine alerts carry messages; the tool status only echoes ids.
const engineAlerts = manureAlerts(state);
const sessionObs = createSession({ ...run, state });
const obs = await invokeTool(sessionObs, 'get_observation', {});
const obsAlerts = ((obs.data as any)?.alerts ?? []).filter((alert: any) =>
  String(alert.id ?? '').startsWith('manure:'),
);

const out = {
  seed,
  registered: { code: reg.code, data: reg.data },
  statusBeforeRegister: before,
  statusAfterFill: filled,
  statusNearFull: nearFull,
  engineAlertMessages: engineAlerts,
  observationManureAlerts: obsAlerts,
  facilityRecord: manureStorageFor(state)?.facilities ?? [],
  clock: state.clock,
};
console.log(JSON.stringify(out, null, 2));
