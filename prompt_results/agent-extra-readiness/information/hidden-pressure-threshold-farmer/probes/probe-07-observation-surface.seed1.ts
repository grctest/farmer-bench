/**
 * Probe 7 — the observation surface: noisy pressure is advisory, a stale
 * sighting reports null pressure, but the hidden-truth `fieldFactor` is still
 * published and `get_scouting_history` never lists wildlife sightings.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-07-observation-surface.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { wildlifePressure } from '../../../../../src/farmbench/engine/wildlife.ts';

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
  fields: base.fields.map((f: any) => (f.id === 'F-001' ? { ...f, cropStand: stand } : f)),
};
const session = createSession({ ...run, state: planted });
await invokeTool(session, 'scout_wildlife', { fieldId: 'F-001' });

const freshObs: any = await invokeTool(session, 'get_observation', {});
const freshWildlife = freshObs.data?.fields?.[0]?.wildlifeObservation;
const historyAfterScout: any = await invokeTool(session, 'get_scouting_history', { fieldId: 'F-001' });

// Age the sighting past the 30-day freshness window.
const day = 145;
session.run = {
  ...(session as any).run,
  state: {
    ...(session as any).run.state,
    clock: { yearIndex: 0, day, phase: 'morning' as const, ticks: (day - 1) * 4 },
  },
};
const staleObs: any = await invokeTool(session, 'get_observation', {});
const staleWildlife = staleObs.data?.fields?.[0]?.wildlifeObservation;
const hiddenTruthDay145 = wildlifePressure('1', (session as any).run.state.clock, (session as any).run.state.fields[0]);
const wildlifeAlerts = (staleObs.data?.alerts ?? []).filter((a: any) => String(a.id).startsWith('wildlife:'));

const out = {
  seed: '1',
  fresh: {
    pressure: freshWildlife?.pressure,
    stale: freshWildlife?.stale,
    confidencePct: freshWildlife?.confidencePct,
    fieldFactor: freshWildlife?.fieldFactor,
    speciesPressures: (freshWildlife?.species ?? []).map((s: any) => ({ id: s.id, pressure: s.pressure })),
    basis: freshWildlife?.basis,
    settlementInput: freshWildlife?.settlementInput,
  },
  stale: {
    day,
    pressure: staleWildlife?.pressure,
    stale: staleWildlife?.stale,
    confidencePct: staleWildlife?.confidencePct,
    fieldFactor: staleWildlife?.fieldFactor,
    speciesPressures: (staleWildlife?.species ?? []).map((s: any) => ({ id: s.id, pressure: s.pressure })),
    hiddenTruthDay145,
    hiddenTruthLeakedThroughFieldFactor:
      staleWildlife?.fieldFactor !== undefined && staleWildlife?.fieldFactor !== 1,
    wildlifeAlertIds: wildlifeAlerts.map((a: any) => a.id),
  },
  scoutingHistoryAfterWildlifeScout: {
    paidRecords: historyAfterScout.data?.fields?.[0]?.records?.length ?? 0,
    walkRecords: historyAfterScout.data?.fieldObservations?.[0]?.records?.length ?? 0,
    containsWildlifeValues: JSON.stringify(historyAfterScout.data ?? {}).includes('goose'),
  },
};
console.log(JSON.stringify(out, null, 2));
