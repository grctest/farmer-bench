/**
 * Probe 2 — noisy sightings never publish the hidden draw; the fresh
 * get_wildlife_status read shows only the noisy observation.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-02-noise-hidden.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import {
  WILDLIFE_IDS,
  wildlifeObservation,
  wildlifePressure,
} from '../../../../../src/farmbench/engine/wildlife.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const cornStand = createCropStand({
  cropId: 'corn',
  baseTempC: 10,
  upperTempC: 30,
  gddTarget: 1000,
  plantingDay: 1,
  plantingYear: 0,
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  yieldPotentialPerAcre: 200,
  yieldUnit: 'bu',
  valuation: {
    kind: 'annual',
    referencePriceCentsPerUnit: 500,
    harvestCostCentsPerUnit: 100,
    expectedCutsPerYear: 1,
    standLifeYears: 1,
    establishmentCostCentsPerAcre: 0,
  },
});
const field = { ...base.fields[0], cropStand: cornStand };
const clock = (day: number) => ({ yearIndex: 0, day, phase: 'morning' as const, ticks: (day - 1) * 4 });

let maxAbsNoise = 0;
let observedDiffersOn = 0;
let zeroTruthAlwaysZero = true;
let nonZeroTruthCount = 0;
let observationsEqualTruth = 0;
let maxObserved = 0;
let minObserved = 1;

for (let day = 100; day <= 300; day += 1) {
  const truth = wildlifePressure('1', clock(day), field);
  const obs = wildlifeObservation(field, clock(day), '1');
  for (const id of WILDLIFE_IDS) {
    const t = truth[id] ?? 0;
    const o = obs[id] ?? 0;
    maxObserved = Math.max(maxObserved, o);
    minObserved = Math.min(minObserved, o);
    if (t === 0 && o !== 0) zeroTruthAlwaysZero = false;
    if (t > 0) {
      nonZeroTruthCount += 1;
      maxAbsNoise = Math.max(maxAbsNoise, Math.abs(o - t));
      if (o !== t) observedDiffersOn += 1;
      if (o === t) observationsEqualTruth += 1;
    }
  }
}

const day110Truth = wildlifePressure('1', clock(110), field);
const day110Obs = wildlifeObservation(field, clock(110), '1');

// Dispatcher: scout_wildlife on the planted field records the noisy value.
const planted = {
  ...base,
  clock: clock(110),
  fields: base.fields.map((f: any) =>
    f.id === 'F-001' ? { ...f, cropStand: cornStand } : f,
  ),
};
const session = createSession({ ...run, state: planted });
const scout = await invokeTool(session, 'scout_wildlife', { fieldId: 'F-001' });
const status = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });
const statusData: any = status.data;
const afterScout: any = (session as any).run.state;

const out = {
  seed: '1',
  noiseScan: {
    daysScanned: '100..300',
    nonZeroTruthSamples: nonZeroTruthCount,
    samplesWhereObservationDiffersFromTruth: observedDiffersOn,
    samplesWhereObservationEqualsTruth: observationsEqualTruth,
    maxAbsNoise: Math.round(maxAbsNoise * 10000) / 10000,
    zeroTruthAlwaysZero,
    observedRange: [minObserved, maxObserved],
  },
  day110: { truth: day110Truth, observation: day110Obs },
  dispatcher: {
    scoutCode: scout.code,
    scoutCostCents: (scout.data as any)?.costCents,
    scoutValues: (scout.data as any)?.values,
    scoutDamageModelActivated: (scout.data as any)?.damageModelActivated,
    statusCode: status.code,
    statusObservedPressure: statusData?.observedPressure,
    statusObservationAgeDays: statusData?.observationAgeDays,
    statusStale: statusData?.staleObservation,
    statusLastObservation: statusData?.lastObservation,
    statusFieldDamageFactor: statusData?.fieldDamageFactor,
    statusRecommendations: statusData?.recommendations,
    hiddenTruthAtDay110: day110Truth,
    releasedHiddenDrawInStatus: JSON.stringify(statusData ?? {}).includes(
      JSON.stringify(day110Truth),
    ),
    recordedObservation: afterScout.fields[0].wildlife?.observations?.at(-1)?.values,
    recordedSeamActive: afterScout.fields[0].wildlife !== undefined,
  },
};
console.log(JSON.stringify(out, null, 2));
