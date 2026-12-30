/**
 * Fixed-seed stage-1 probe: does the flock readout expose light hours, lay
 * multiplier and molt state before production is counted, and does the
 * `manage_poultry status` readout agree with the clock-aware observation?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  layerLayMultiplier,
  layerProductionFactor,
} from '../../../../src/farmbench/engine/poultry.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);
const herdId = 'H-001';

const reg = await invokeTool(session, 'manage_poultry', {
  action: 'register',
  herdId,
});
const state = session.run.state;
const herd = state.livestock.find((candidate) => candidate.id === herdId);
if (herd === undefined) throw new Error('layer herd missing');
const batch = herd.poultryCycle?.batches[0];

const observation = buildObservation(state);
const herdObs = observation.herds.find((candidate) => candidate.id === herdId);
const eggLay = herdObs?.eggLay;
const flock = herdObs?.flock;
const status = await invokeTool(session, 'manage_poultry', { action: 'status' });

const statusBatch = (status.data as {
  herds?: { batches?: Record<string, unknown>[] }[];
} | undefined)?.herds?.[0]?.batches?.[0];

const factor = layerProductionFactor(herd, state.clock);
const clockAware = batch === undefined ? null : layerLayMultiplier(batch, state.clock);
const statusLayMultiplier =
  statusBatch === undefined ? null : (statusBatch.layMultiplier as number);

// Molt readout check: force a molt and compare the status tool with the
// clock/molt-aware observation.
const molt = await invokeTool(session, 'manage_poultry', {
  action: 'molt',
  herdId,
});
const moltState = session.run.state;
const moltObs = buildObservation(moltState).herds.find(
  (candidate) => candidate.id === herdId,
);
const moltStatus = await invokeTool(session, 'manage_poultry', {
  action: 'status',
});
const moltStatusBatch = (moltStatus.data as {
  herds?: { batches?: Record<string, unknown>[] }[];
} | undefined)?.herds?.[0]?.batches?.[0];

const out = {
  seed,
  registered: reg.code,
  clock: state.clock,
  productUnitsBeforeTicks: herd.productUnits ?? 0,
  observation: {
    eggLay: eggLay ?? null,
    flock: flock ?? null,
  },
  engine: {
    layerProductionFactor: factor,
    layerLayMultiplierWithClock: clockAware,
    batchPhotoperiodHours: batch?.photoperiodHours ?? null,
    batchShellQualityPct: batch?.shellQualityPct ?? null,
    batchMoltDay: batch?.moltDay ?? null,
  },
  managePoultryStatus: {
    code: status.code,
    batch: statusBatch ?? null,
    layMultiplier: statusLayMultiplier,
  },
  agreement: {
    statusVsObservationLayMultiplier:
      statusLayMultiplier === null || eggLay === undefined
        ? null
        : Math.round((statusLayMultiplier - eggLay.layMultiplier) * 1000) / 1000,
    observationVsEngineMultiplier:
      eggLay === undefined ? null : eggLay.layMultiplier === factor.multiplier,
  },
  afterForcedMolt: {
    moltCode: molt.code,
    observationLayMultiplier: moltObs?.eggLay?.layMultiplier ?? null,
    observationMoltRecoveryRemaining:
      moltObs?.flock?.moltRecoveryRemaining ?? null,
    statusLayMultiplier: moltStatusBatch?.['layMultiplier'] ?? null,
    statusFields: moltStatusBatch ?? null,
  },
};

console.log(JSON.stringify(out, null, 2));