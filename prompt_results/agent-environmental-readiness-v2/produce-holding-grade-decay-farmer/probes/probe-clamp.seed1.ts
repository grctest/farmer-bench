/**
 * Stage 4 clamp probe (seed 1): does a cool, humid holding "clamp" reduce the
 * produce loss enough to preserve a premium grade, and is the root clamp
 * condition multiplier wired into produce at all?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/probes/probe-clamp.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER } from '../../../../src/farmbench/engine/crop-quality.ts';
import {
  HARVEST_DAY,
  SEED,
  PUMPKIN_LOT_ID,
  makeProduceLot,
  round,
  runNightTick,
  sessionWithLot,
  summarizeLot,
} from './produce-probe-helpers.ts';
import type { Catalog } from './produce-probe-helpers.ts';

interface ConditionCase {
  readonly label: string;
  readonly temperatureC: number;
  readonly relativeHumidityPct: number;
  readonly clampCondition?: 'protected' | 'warm' | 'wet' | 'frozen';
}

const conditions: readonly ConditionCase[] = [
  { label: 'in_band_cool_humid_11.5C_72.5RH', temperatureC: 11.5, relativeHumidityPct: 72.5 },
  { label: 'warm_20C_80RH', temperatureC: 20, relativeHumidityPct: 80 },
  { label: 'chilled_4C_72.5RH', temperatureC: 4, relativeHumidityPct: 72.5 },
  { label: 'dry_11.5C_55RH', temperatureC: 11.5, relativeHumidityPct: 55 },
  { label: 'in_band_but_clamp_warm', temperatureC: 11.5, relativeHumidityPct: 72.5, clampCondition: 'warm' },
  { label: 'warm_but_clamp_protected', temperatureC: 20, relativeHumidityPct: 80, clampCondition: 'protected' },
  { label: 'in_band_but_clamp_frozen', temperatureC: 11.5, relativeHumidityPct: 72.5, clampCondition: 'frozen' },
];

async function traceCondition(catalog: Catalog, condition: ConditionCase) {
  const lot = makeProduceLot({
    storedDay: HARVEST_DAY,
    temperatureC: condition.temperatureC,
    relativeHumidityPct: condition.relativeHumidityPct,
  });
  const withClamp =
    condition.clampCondition === undefined
      ? lot
      : {
          ...lot,
          storageQuality: {
            ...lot.storageQuality!,
            clampCondition: condition.clampCondition,
          },
        };
  const session = await sessionWithLot(catalog, withClamp, HARVEST_DAY + 1, 'morning');
  const checkpoints = [1, 2, 7, 13, 14];
  const rows: Array<Record<string, unknown>> = [];
  for (let offset = 1; offset <= 14; offset += 1) {
    const day = HARVEST_DAY + offset;
    runNightTick(session, day);
    if (checkpoints.includes(offset)) {
      const current = session.run.state.inventory.find((entry) => entry.id === PUMPKIN_LOT_ID);
      rows.push({ elapsedDays: offset, ...summarizeLot(current) });
    }
  }
  return { ...condition, checkpoints: rows };
}

const catalog = await loadCatalogBundle();
const results: Array<Record<string, unknown>> = [];
for (const condition of conditions) {
  results.push(await traceCondition(catalog, condition));
}

const baseline = results.find((entry) => entry['label'] === 'in_band_cool_humid_11.5C_72.5RH');
const baselineDay7 =
  ((baseline?.['checkpoints'] as Array<Record<string, unknown>>) ?? []).find(
    (row) => row['elapsedDays'] === 7,
  )?.['storageLossPct'] ?? 1;

const effectiveMultipliers = results.map((entry) => {
  const row = ((entry['checkpoints'] as Array<Record<string, unknown>>) ?? []).find(
    (candidate) => candidate['elapsedDays'] === 7,
  );
  const loss = Number(row?.['storageLossPct'] ?? 0);
  return {
    label: entry['label'],
    lossDay7: loss,
    gradeDay7: row?.['grade'] ?? null,
    multiplierVsInBand: Math.round((loss / Number(baselineDay7)) * 1000) / 1000,
  };
});

const out = {
  seed: SEED,
  publishedRootClampMultipliers: ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER,
  conditions: results,
  effectiveMultipliers,
  conclusion: {
    coolHumidPreservesSoundGrade:
      effectiveMultipliers.find((row) => row['label'] === 'in_band_cool_humid_11.5C_72.5RH')?.['gradeDay7'] === null,
    warmLosesGradeByDay7:
      effectiveMultipliers.find((row) => row['label'] === 'warm_20C_80RH')?.['gradeDay7'],
    clampConditionIgnoredForProduce:
      effectiveMultipliers.find((row) => row['label'] === 'warm_but_clamp_protected')?.['multiplierVsInBand'] ===
        effectiveMultipliers.find((row) => row['label'] === 'warm_20C_80RH')?.['multiplierVsInBand'] &&
      effectiveMultipliers.find((row) => row['label'] === 'in_band_but_clamp_frozen')?.['multiplierVsInBand'] ===
        effectiveMultipliers.find((row) => row['label'] === 'in_band_cool_humid_11.5C_72.5RH')?.['multiplierVsInBand'],
  },
};

console.log(JSON.stringify(out, null, 2));
