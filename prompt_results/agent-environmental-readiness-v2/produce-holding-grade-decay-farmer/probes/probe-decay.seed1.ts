/**
 * Stage 3 decay probe (seed 1): does `produceHoldingLoss` change the persisted
 * lot on the Night cadence, and where does the grade step?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/probes/probe-decay.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  HARVEST_DAY,
  SEED,
  PUMPKIN_LOT_ID,
  makeProduceLot,
  round,
  runNightTick,
  sessionWithLot,
  summarizeLot,
  invoke,
} from './produce-probe-helpers.ts';

const catalog = await loadCatalogBundle();
const session = await sessionWithLot(
  catalog,
  makeProduceLot({ storedDay: HARVEST_DAY, temperatureC: 11.5, relativeHumidityPct: 72.5 }),
  HARVEST_DAY + 1,
  'morning',
);

const trace: Array<Record<string, unknown>> = [];
for (let offset = 1; offset <= 15; offset += 1) {
  const day = HARVEST_DAY + offset;
  runNightTick(session, day);
  const lot = session.run.state.inventory.find((entry) => entry.id === PUMPKIN_LOT_ID);
  trace.push({
    nightDay: day,
    elapsedDays: offset,
    ...summarizeLot(lot),
  });
}

// Observation after the Night pass must read the persisted state.
const obs = await invoke(session, 'get_observation', {});
const obsData = (obs.data ?? {}) as Record<string, unknown>;
const storage = (obsData['storage'] ?? {}) as Record<string, unknown>;
const rows = (storage['lots'] ?? []) as Array<Record<string, unknown>>;
const row = rows.find((entry) => entry['lotId'] === PUMPKIN_LOT_ID) ?? null;

// A produce lot with no storability record must be skipped by the Night pass.
const noQualitySession = await sessionWithLot(
  catalog,
  makeProduceLot({ storedDay: HARVEST_DAY, withQuality: false }),
  HARVEST_DAY + 1,
  'morning',
);
runNightTick(noQualitySession, HARVEST_DAY + 1);
const noQualityLot = noQualitySession.run.state.inventory.find(
  (entry) => entry.id === PUMPKIN_LOT_ID,
);

const out = {
  seed: SEED,
  nightCadenceTrace: trace,
  observationAfterNight: row,
  noQualityLotAfterNight: summarizeLot(noQualityLot),
  gradeStep: {
    firstNightGradeChanged:
      trace.find((entry) => entry['grade'] === 'rotted')?.['nightDay'] ?? null,
    lossAtGradeStep:
      trace.find((entry) => entry['grade'] === 'rotted')?.['storageLossPct'] ?? null,
  },
};

console.log(JSON.stringify(out, null, 2));
