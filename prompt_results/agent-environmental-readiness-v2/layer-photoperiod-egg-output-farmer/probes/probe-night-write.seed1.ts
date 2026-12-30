/**
 * Fixed-seed stage-4 probe: what writes the nightly egg lot, is it posted once,
 * is shell quality sourced from feed/health, and does `advanceLayerProgramNight`
 * itself touch inventory?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/probes/probe-night-write.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { advanceLayerProgramNight } from '../../../../src/farmbench/engine/poultry.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const herdId = 'H-001';

function herdOf(state: FarmState) {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error('layer herd missing');
  return herd;
}

function eggLots(state: FarmState) {
  return state.inventory.filter((lot) => lot.productId === 'eggs');
}

async function fedAndWatered(run: FarmRun): Promise<FarmRun> {
  const session = createSession(run);
  const feed = await invokeTool(session, 'manage_livestock', {
    action: 'feed',
    herdId,
    inventoryLotId: 'L-002',
    quantityKg: 7,
  });
  if (feed.code !== 'OK') throw new Error(`feed failed: ${feed.code}`);
  const water = await invokeTool(session, 'manage_livestock', {
    action: 'water',
    herdId,
    quantityL: 15,
  });
  if (water.code !== 'OK') throw new Error(`water failed: ${water.code}`);
  return session.run;
}

async function oneDay(run: FarmRun): Promise<FarmRun> {
  let next = await fedAndWatered(run);
  for (let index = 0; index < 4; index++) next = endPhase(next);
  return next;
}

const run = await createRun({ seed });
const session = createSession(run);
await invokeTool(session, 'manage_poultry', { action: 'register', herdId });

// --- A: advanceLayerProgramNight must not post a lot or accrue units.
const beforeProgram = session.run.state;
const nightClock = clockAtTick(
  (beforeProgram.clock.yearIndex * 365 + beforeProgram.clock.day - 1) * 4 + 3,
);
const programState = advanceLayerProgramNight(
  { ...beforeProgram, clock: nightClock },
  nightClock,
);
const programEffects = {
  clock: nightClock,
  inventoryBefore: beforeProgram.inventory.length,
  inventoryAfter: programState.inventory.length,
  eggLotsBefore: eggLots(beforeProgram).length,
  eggLotsAfter: eggLots(programState).length,
  productUnitsBefore: herdOf(beforeProgram).productUnits ?? 0,
  productUnitsAfter: herdOf(programState).productUnits ?? 0,
};

// --- B: one day of real ticks accrues units; a collect posts exactly one lot.
const afterDay = await oneDay(session.run);
const day2session = createSession(afterDay);
const beforeCollect = day2session.run.state;
const unitsBeforeCollect = herdOf(beforeCollect).productUnits ?? 0;
const cashBeforeCollect = beforeCollect.finance.cashCents;

const collect = await invokeTool(day2session, 'manage_livestock', {
  action: 'collect',
  herdId,
  product: 'eggs',
});
const afterCollect = day2session.run.state;
const lot = eggLots(afterCollect)[eggLots(afterCollect).length - 1];
const repeatCollect = await invokeTool(day2session, 'manage_livestock', {
  action: 'collect',
  herdId,
  product: 'eggs',
});
const afterRepeat = day2session.run.state;

const collectPath = {
  clockAtCollect: day2session.run.state.clock,
  unitsBeforeCollect,
  productUnitsAfterCollect: herdOf(afterCollect).productUnits ?? 0,
  eggLotsBefore: eggLots(beforeCollect).length,
  eggLotsAfter: eggLots(afterCollect).length,
  cashDeltaCents: afterCollect.finance.cashCents - cashBeforeCollect,
  code: collect.code,
  data: collect.data,
  lot: lot ?? null,
  repeatCode: repeatCollect.code,
  repeatData: repeatCollect.data,
  eggLotsAfterRepeat: eggLots(afterRepeat).length,
};

// --- C: shell quality vs compelled flock state (low health, no feed).
const withoutFeed = createSession({
  ...afterDay,
  state: {
    ...afterDay.state,
    livestock: afterDay.state.livestock.map((herd) =>
      herd.id === herdId ? { ...herd, healthPct: 20, feedReserveKg: 0 } : herd,
    ),
  },
});
for (let index = 0; index < 4; index++) withoutFeed.run = endPhase(withoutFeed.run);
const starvedState = withoutFeed.run.state;
const starvedShell = herdOf(starvedState).poultryCycle?.batches[0]?.shellQualityPct ?? null;
const starvedHealth = herdOf(starvedState).healthPct ?? null;

// --- D: a persisted shell quality below 80 flips the settled grade to B.
const lowShell = createSession({
  ...day2session.run,
  state: {
    ...day2session.run.state,
    livestock: day2session.run.state.livestock.map((herd) =>
      herd.id === herdId
        ? {
            ...herd,
            productUnits: 60,
            poultryCycle: herd.poultryCycle
              ? {
                  ...herd.poultryCycle,
                  batches: herd.poultryCycle.batches.map((batch) => ({
                    ...batch,
                    shellQualityPct: 70,
                  })),
                }
              : undefined,
          }
        : herd,
    ),
  },
});
const lowShellCollect = await invokeTool(lowShell, 'manage_livestock', {
  action: 'collect',
  herdId,
  product: 'eggs',
});
const lowShellLot =
  eggLots(lowShell.run.state)[eggLots(lowShell.run.state).length - 1] ?? null;

const out = {
  seed,
  advanceLayerProgramNight: programEffects,
  collectPath,
  shellQualityCoupling: {
    healthAfterStarvationDay: starvedHealth,
    shellQualityAfterStarvationDay: starvedShell,
    feedReserveAfterStarvationDay: herdOf(starvedState).feedReserveKg ?? 0,
    note: 'shellQualityPct only changes through startForcedMolt / molt recovery; feed and health do not write it',
  },
  lowShellGrade: {
    collectCode: lowShellCollect.code,
    grade: lowShellLot?.grade ?? null,
    quantity: lowShellLot?.quantity ?? null,
  },
};

console.log(JSON.stringify(out, null, 2));