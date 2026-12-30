/**
 * Fixed-seed stage-3 probe: does the persisted light programme and molt state
 * change the daily egg count via `layerLayMultiplier`/`layerProductionFactor`,
 * both as a pure factor and as settled per-tick product units?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/probes/probe-lay-response.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  PULLET_REARING_DAYS,
  advanceLayerProgramNight,
  layerLayMultiplier,
  layerProductionFactor,
  setLayerLightProgram,
  startForcedMolt,
} from '../../../../src/farmbench/engine/poultry.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState, PoultryBatchState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const herdId = 'H-001';

async function registeredSession(): Promise<{ session: Awaited<ReturnType<typeof createSession>>; run: FarmRun }> {
  const run = await createRun({ seed });
  const session = createSession(run);
  await invokeTool(session, 'manage_poultry', { action: 'register', herdId });
  return { session, run: session.run };
}

function herdOf(state: FarmState) {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error('layer herd missing');
  return herd;
}

async function feedAndWater(run: FarmRun): Promise<FarmRun> {
  const session = createSession(run);
  const feed = await invokeTool(session, 'manage_livestock', {
    action: 'feed',
    herdId,
    inventoryLotId: 'L-002',
    quantityKg: 7,
  });
  if (feed.code !== 'OK') throw new Error(`feed failed: ${feed.code} ${JSON.stringify(feed.data)}`);
  const water = await invokeTool(session, 'manage_livestock', {
    action: 'water',
    herdId,
    quantityL: 15,
  });
  if (water.code !== 'OK') throw new Error(`water failed: ${water.code} ${JSON.stringify(water.data)}`);
  return session.run;
}

async function advanceOneDay(run: FarmRun): Promise<FarmRun> {
  let next = await feedAndWater(run);
  for (let index = 0; index < 4; index++) next = endPhase(next);
  return next;
}

const { run: baseRun } = await registeredSession();

// Pure factor sweep over the light hours.
const lightSweep: Record<string, number> = {};
for (const hours of [8, 10, 12, 14, 16, 18]) {
  let local: FarmState = baseRun.state;
  const set = setLayerLightProgram(local, herdId, hours, local.clock);
  if (!set.ok) throw new Error(`light ${hours} failed: ${set.code}`);
  local = set.state;
  lightSweep[String(hours)] = layerProductionFactor(herdOf(local), local.clock).multiplier;
}

// Molt suppression on the same seeded flock.
let moltState: FarmState = baseRun.state;
const batch = herdOf(moltState).poultryCycle?.batches[0] as PoultryBatchState | undefined;
if (batch === undefined) throw new Error('seed batch missing');
const molted = startForcedMolt(moltState, herdId, moltState.clock, batch.id);
if (!molted.ok) throw new Error(`molt failed: ${molted.code}`);
moltState = molted.state;
const moltFactor = layerProductionFactor(herdOf(moltState), moltState.clock).multiplier;
const recoveryClock = clockAtTick(
  (moltState.clock.yearIndex * 365 + moltState.clock.day - 1 + 46) * 4 + 3,
);
const recovered = advanceLayerProgramNight(
  { ...moltState, clock: recoveryClock },
  recoveryClock,
);
const recoveredFactor = layerProductionFactor(herdOf(recovered), recoveryClock).multiplier;
const recoveredMoltDay = herdOf(recovered).poultryCycle?.batches[0]?.moltDay ?? null;
const moltBatchAfter = herdOf(recovered).poultryCycle?.batches[0]?.shellQualityPct ?? null;

// Settled accrual: 14 h vs 8 h over one ticked day.
const fourteen: { session: Awaited<ReturnType<typeof createSession>>; run: FarmRun } = {
  session: createSession(baseRun),
  run: baseRun,
};
const light14 = await invokeTool(fourteen.session, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 14,
});
if (light14.code !== 'OK') throw new Error(`light14 failed: ${light14.code}`);
const before14 = herdOf(fourteen.session.run.state).productUnits ?? 0;
const after14 = await advanceOneDay(fourteen.session.run);
const units14 = (herdOf(after14.state).productUnits ?? 0) - before14;

const five = await createRun({ seed });
const session8 = createSession(five);
await invokeTool(session8, 'manage_poultry', { action: 'register', herdId });
const light8 = await invokeTool(session8, 'manage_poultry', {
  action: 'light',
  herdId,
  hours: 8,
});
if (light8.code !== 'OK') throw new Error(`light8 failed: ${light8.code}`);
const before8 = herdOf(session8.run.state).productUnits ?? 0;
const after8 = await advanceOneDay(session8.run);
const units8 = (herdOf(after8.state).productUnits ?? 0) - before8;

// Shell quality factor (no clock) and age factor from an explicit old batch.
const syntheticBatch: PoultryBatchState = {
  id: 'B-SYNTH',
  kind: 'layers',
  phase: 'laying',
  eggsSet: 100,
  hatched: 100,
  birdCount: 100,
  photoperiodHours: 14,
  shellQualityPct: 100,
};
const ageSweep = [0, 126, 276, 526].map((ageDays) => {
  const placementYear = 0;
  const placementDay = 1;
  const clock = clockAtTick(ageDays * 4 + 3);
  return {
    ageDays,
    clockDay: clock.day,
    multiplier: layerLayMultiplier(
      {
        ...syntheticBatch,
        placementYearIndex: placementYear,
        placementDay,
      },
      clock,
    ),
  };
});

const out = {
  seed,
  hermeticPulletDays: PULLET_REARING_DAYS,
  lightSweepMultiplier: lightSweep,
  molt: {
    moltFactor,
    moltRecoveryDays: 45,
    recoveredMoltDay,
    recoveredFactor,
    shellQualityAfterRecovery: moltBatchAfter,
  },
  dailyAccrual: {
    fourteenHoursProductUnits: Math.round(units14 * 1000) / 1000,
    eightHoursProductUnits: Math.round(units8 * 1000) / 1000,
    difference: Math.round((units14 - units8) * 1000) / 1000,
  },
  ageFactorSweep: ageSweep,
};

console.log(JSON.stringify(out, null, 2));