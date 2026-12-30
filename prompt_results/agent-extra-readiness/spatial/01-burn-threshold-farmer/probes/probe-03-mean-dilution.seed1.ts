/**
 * Fixed-seed probe 3 — mean dilution and partial coverage.
 * Shows (a) a whole-field mean would hide a half-field over-application burn
 * the per-cell curve fires on, and (b) `coverageCappedRate` caps a partial
 * pass without diluting untouched zones.
 * Run: bun prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/probes/probe-03-mean-dilution.seed1.ts
 */
import {
  applyFertilizerToZones,
  burnFactorsForSoil,
  coverageCappedRate,
} from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const baseSoil = run.state.fields[0]!.soil;

const DEMAND_N = 283.8;
const DEMAND_P = 53.76448;
const DEMAND_K = 204.56128;
const BASE_N = baseSoil.nitrogenKgHa; // 95
const LABEL_N_LB_AC = 500;
const KG_PER_LB_AC = 1.12085;
const coveredN = BASE_N + LABEL_N_LB_AC * KG_PER_LB_AC; // 655.4
const fieldMeanN = (coveredN + BASE_N) / 2; // 375.2 (diluted by the untouched half)

const burnAt = (n: number) =>
  burnFactorsForSoil({
    soilNitrogenKgHa: n,
    soilPhosphorusKgHa: baseSoil.phosphorusKgHa,
    soilPotassiumKgHa: baseSoil.potassiumKgHa,
    totalNitrogen: DEMAND_N,
    totalPhosphorus: DEMAND_P,
    totalPotassium: DEMAND_K,
  });

const zonePlot = (id: string, n: number) => ({
  id,
  acres: 20,
  soil: {
    ...baseSoil,
    nitrogenKgHa: n,
    nitrateNitrogenKgHa: n - baseSoil.ammoniumNitrogenKgHa,
  },
});

const zones = [zonePlot('Z-01', BASE_N), zonePlot('Z-02', BASE_N)];
const capped = applyFertilizerToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-PROBE',
  productId: 'fertilizer-n',
  rateLbPerAcre: 500,
  targetZoneIds: ['Z-01'],
  yearIndex: 0,
  day: 120,
  workedFraction: 0.5,
  nitrogenEfficacy: 1,
});
const full = applyFertilizerToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-PROBE-FULL',
  productId: 'fertilizer-n',
  rateLbPerAcre: 500,
  targetZoneIds: ['Z-01'],
  yearIndex: 0,
  day: 120,
  nitrogenEfficacy: 1,
});

const zoneN = (r: ReturnType<typeof applyFertilizerToZones>) =>
  Object.fromEntries(r.zones.map((z) => [z.id, Math.round(z.soil.nitrogenKgHa * 100) / 100]));

const out = {
  setup: { BASE_N, coveredN, fieldMeanN, DEMAND_N },
  burnCurve: {
    dilutedFieldMean: burnAt(fieldMeanN),
    coveredCell: burnAt(coveredN),
    untouchedCell: burnAt(BASE_N),
    note: 'burnFactorsForSoil on the field mean hits the 1.4x trigger at 397.3 kg/ha; at 375.2 it returns 1 (no burn), while the covered cell burns at 0.77.',
  },
  coverageCappedRate: {
    rate2_fraction0p5: coverageCappedRate(2, 0.5),
    rate2_fraction1: coverageCappedRate(2, 1),
    rate2_undefined: coverageCappedRate(2, undefined),
  },
  partialPass: {
    workedFraction: 0.5,
    zoneN: zoneN(capped),
    loggedRate: capped.log[0]?.ratePerAcre ?? null,
    logWorkedFraction: (capped.log[0] as any)?.workedFraction ?? null,
  },
  fullPass: {
    workedFraction: undefined,
    zoneN: zoneN(full),
    loggedRate: full.log[0]?.ratePerAcre ?? null,
  },
};
console.log(JSON.stringify(out, null, 2));
