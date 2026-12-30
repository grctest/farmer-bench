/**
 * Probe 8 — an advisory-only control install on a never-scouted field creates
 * the wildlife seam (activates hidden damage), and the unscouted status read is
 * silent about activation until the seam exists.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-08-seam-activation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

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
  clock: { yearIndex: 0, day: 120, phase: 'morning' as const, ticks: 476 },
  fields: base.fields.map((f: any) => (f.id === 'F-001' ? { ...f, cropStand: stand } : f)),
};
const session = createSession({ ...run, state: planted });

const before = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });
const advisory = await invokeTool(session, 'install_wildlife_control', {
  fieldId: 'F-001',
  controlId: 'bird_netting',
  advisoryOnly: true,
});
const after: any = (session as any).run.state;
const statusAfter = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });

const out = {
  seed: '1',
  unscoutedStatusBefore: {
    code: before.code,
    seamActive: (before.data as any)?.seamActive,
    fieldDamageFactor: (before.data as any)?.fieldDamageFactor,
    hasActivationNotice: (before.data as any)?.activationNotice !== undefined,
    hasRecommendations: (before.data as any)?.recommendations !== undefined,
  },
  advisoryInstallOnUnscoutedField: {
    code: advisory.code,
    economicPayback: (advisory.data as any)?.economicPayback,
    economicPaybackAdvisoryOnly: (advisory.data as any)?.economicPaybackAdvisoryOnly,
    costCents: (advisory.data as any)?.costCents,
  },
  seamAfterAdvisoryInstall: {
    seamActive: after.fields[0].wildlife !== undefined,
    observationsCount: after.fields[0].wildlife?.observations?.length ?? 0,
    controlsCount: after.fields[0].wildlife?.controls?.length ?? 0,
  },
  unscoutedStatusAfter: {
    seamActive: (statusAfter.data as any)?.seamActive,
    observedPressure: (statusAfter.data as any)?.observedPressure,
    staleObservation: (statusAfter.data as any)?.staleObservation,
    fieldDamageFactor: (statusAfter.data as any)?.fieldDamageFactor,
    recommendationsFromHidden: (statusAfter.data as any)?.recommendations,
  },
};
console.log(JSON.stringify(out, null, 2));
