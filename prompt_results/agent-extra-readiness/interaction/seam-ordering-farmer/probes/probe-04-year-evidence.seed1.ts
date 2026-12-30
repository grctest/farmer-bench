/**
 * Fixed-seed (seed=1) probe 04: what year-scale evidence exists for the
 * agronomy -> scheduler seam, and does the committed seed-1 reference year
 * actually match the current single-mode config?
 *
 * This probe does not re-run the 365-day year (a live tick is ~3-5 s, so a
 * year is ~1.5-2 h in this environment); it reads the committed artifacts.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-04-year-evidence.seed1.ts
 */
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { resolveRunConfig } from '../../../../../src/farmbench/engine/run-config.ts';

const root = new URL('../../../../../', import.meta.url);
const referencePath = fileURLToPath(new URL('docs/reference/scripted-year-baseline.json', root));
const perfPath = fileURLToPath(new URL('realism/baseline/2026-12-01/baseline.perf.json', root));

const reference = JSON.parse(readFileSync(referencePath, 'utf8'));
const perf = JSON.parse(readFileSync(perfPath, 'utf8'));
const catalog = await loadCatalogBundle();
const currentConfig = resolveRunConfig(catalog, {});

const seed1 = (reference.attempts as any[]).find((attempt) => attempt.seed === '1');
const artifactText = JSON.stringify(reference);
const orderingTelemetryKeys = [
  'trafficableSourceTick',
  'trafficableAsOf',
  'seamOrder',
  'systemOrder',
  'canonicalOrder',
];
const hyperSpecific = ['trafficableSourceTick', 'seamOrder', 'systemOrder', 'canonicalOrder'];

const report = {
  seed: '1',
  referenceArtifact: {
    path: 'docs/reference/scripted-year-baseline.json',
    mtimeIso: statSync(referencePath).mtime.toISOString(),
    kind: reference.kind,
    schemaVersion: reference.schemaVersion,
    driver: reference.driver,
    ruleset: reference.ruleset,
    years: reference.years,
    seed1Attempt: seed1,
    seed1Profitable: seed1?.profitable,
    seed1HarvestedCropLots: seed1?.harvestedCropLots,
  },
  currentResolvedConfig: {
    rulesetId: currentConfig.rulesetId,
    difficulty: currentConfig.difficulty,
    spatial: currentConfig.spatial,
    livestock: currentConfig.livestock,
  },
  rulesetMatchesCurrent: reference.ruleset === currentConfig.rulesetId,
  performanceArtifact: {
    path: 'realism/baseline/2026-12-01/baseline.perf.json',
    label: perf.label,
    seed: perf.seed,
    ticks: perf.fullYear?.ticks,
    tickP95Ms: perf.fullYear?.tickP95Ms,
    finalStateHash: perf.fullYear?.finalStateHash,
    singleMode: perf.fullYear?.singleMode,
    hasOrderingTelemetry: hyperSpecific.some((key) => JSON.stringify(perf).includes(key)),
  },
  hasOrderingTelemetry: hyperSpecific.some((key) => artifactText.includes(key)),
  matchedOrderingKeys: orderingTelemetryKeys.filter((key) => artifactText.includes(key)),
};

console.log(JSON.stringify(report, null, 2));
