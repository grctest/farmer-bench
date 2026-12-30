/**
 * Probe 4 — leak check: after a sighting goes stale (or a seam exists without a
 * sighting), get_wildlife_status nulls the pressure but still computes
 * recommendations from the raw hidden wildlifePressure draw.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-04-leak-stale.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  economicThresholdForSpecies,
  wildlifePressure,
  WILDLIFE_CONTROLS,
  WILDLIFE_IDS,
  wildlifeTreatmentDecision,
} from '../../../../../src/farmbench/engine/wildlife.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const stand = createCropStand({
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
const planted = {
  ...base,
  clock: { yearIndex: 0, day: 110, phase: 'morning' as const, ticks: 436 },
  fields: base.fields.map((f: any) =>
    f.id === 'F-001' ? { ...f, cropStand: stand } : f,
  ),
};
const session = createSession({ ...run, state: planted });
const scout = await invokeTool(session, 'scout_wildlife', { fieldId: 'F-001' });
const recordedValues = (scout.data as any)?.values;

// Age the sighting 35 days past its 30-day freshness window.
const day = 145;
session.run = {
  ...(session as any).run,
  state: {
    ...(session as any).run.state,
    clock: { yearIndex: 0, day, phase: 'morning' as const, ticks: (day - 1) * 4 },
  },
};

const hiddenTruthDay145 = wildlifePressure('1', (session as any).run.state.clock, (session as any).run.state.fields[0]);
const status = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });
const data: any = status.data;

// Recompute the hidden-truth decision the tool just took, to prove the
// published recommendation came from the hidden draw rather than the stale one.
const hiddenDecisions = Object.entries(WILDLIFE_CONTROLS).map(([controlId, control]) => {
  const decision = wildlifeTreatmentDecision(
    control,
    Math.max(...WILDLIFE_IDS.map((id) => (control.targetIds as readonly string[]).includes(id) ? hiddenTruthDay145[id] ?? 0 : 0)),
    undefined,
    hiddenTruthDay145,
    (session as any).run.state.fields[0].acres,
  );
  return {
    controlId,
    hiddenTruthTreat: decision.treat,
    hiddenTruthNetBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
    hiddenTruthNetBenefitCents: decision.netBenefitCents,
    hiddenTruthThreshold: decision.economicThreshold,
  };
});
const staleDecisions = Object.entries(WILDLIFE_CONTROLS).map(([controlId, control]) => {
  const decision = wildlifeTreatmentDecision(
    control,
    Math.max(...WILDLIFE_IDS.map((id) => (control.targetIds as readonly string[]).includes(id) ? recordedValues[id] ?? 0 : 0)),
    undefined,
    recordedValues,
    (session as any).run.state.fields[0].acres,
  );
  return {
    controlId,
    staleTreat: decision.treat,
    staleNetBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
  };
});

const advisory = await invokeTool(session, 'install_wildlife_control', {
  fieldId: 'F-001',
  controlId: 'bird_netting',
  advisoryOnly: true,
});

const out = {
  seed: '1',
  sightingDay: 110,
  dayAfterStaleness: day,
  recordedSighting: recordedValues,
  hiddenTruthDay145,
  thresholds: Object.fromEntries(WILDLIFE_IDS.map((id) => [id, Math.round(economicThresholdForSpecies(id) * 1000) / 1000])),
  status: {
    code: status.code,
    observedPressure: data.observedPressure,
    observationAgeDays: data.observationAgeDays,
    staleObservation: data.staleObservation,
    lastObservation: data.lastObservation,
    recommendationsPresentDespiteStale: data.recommendations !== undefined,
    recommendations: data.recommendations,
    fieldDamageFactor: data.fieldDamageFactor,
  },
  hiddenTruthDecisions: hiddenDecisions,
  staleSightingDecisions: staleDecisions,
  advisoryInstallOnStaleSeam: {
    code: advisory.code,
    economicPayback: (advisory.data as any)?.economicPayback,
    economicPaybackAdvisoryOnly: (advisory.data as any)?.economicPaybackAdvisoryOnly,
    economicThreshold: (advisory.data as any)?.economicThreshold,
    netBenefitCentsPerAcre: (advisory.data as any)?.netBenefitCentsPerAcre,
  },
};
console.log(JSON.stringify(out, null, 2));
