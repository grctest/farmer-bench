/**
 * Probe 6 — fixed-seed determinism: replay seed 1 twice and compare the wildlife
 * pressure, sighting, recommendation and treatment sequence; show seed 2 diverges.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-06-determinism.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { wildlifePressure } from '../../../../../src/farmbench/engine/wildlife.ts';

const catalog = await loadCatalogBundle();

async function runSequence(seed: string) {
  const run = await createRun({ seed, catalog });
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
  const truth = wildlifePressure(seed, (session as any).run.state.clock, (session as any).run.state.fields[0]);
  const scout = await invokeTool(session, 'scout_wildlife', { fieldId: 'F-001' });
  const status = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });
  const install = await invokeTool(session, 'install_wildlife_control', { fieldId: 'F-001', controlId: 'bird_netting' });
  const after = await invokeTool(session, 'get_wildlife_status', { fieldId: 'F-001' });
  return {
    seed,
    truth,
    scoutValues: (scout.data as any)?.values,
    scoutCode: scout.code,
    statusObserved: (status.data as any)?.observedPressure,
    statusFactor: (status.data as any)?.fieldDamageFactor,
    recommendations: ((status.data as any)?.recommendations ?? []).map((r: any) => ({ controlId: r.controlId, treat: r.treat })),
    installCode: install.code,
    factorAfter: (after.data as any)?.fieldDamageFactor,
    stateHash: (session as any).run?.stateHash ?? null,
  };
}

const first = await runSequence('1');
const second = await runSequence('1');
const other = await runSequence('2');

const out = {
  seed1RunA: first,
  seed1RunB: second,
  seed2Run: other,
  determinism: {
    truthIdentical: JSON.stringify(first.truth) === JSON.stringify(second.truth),
    scoutValuesIdentical: JSON.stringify(first.scoutValues) === JSON.stringify(second.scoutValues),
    recommendationsIdentical: JSON.stringify(first.recommendations) === JSON.stringify(second.recommendations),
    installCodeIdentical: first.installCode === second.installCode,
    factorAfterIdentical: first.factorAfter === second.factorAfter,
    seed2DivergesFromSeed1: JSON.stringify(first.truth) !== JSON.stringify(other.truth),
  },
};
console.log(JSON.stringify(out, null, 2));
