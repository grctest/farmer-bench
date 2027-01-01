/** Publishes deterministic reference results for the scripted driver and sales-mechanic scenarios. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { DAYS_PER_CROP_YEAR } from '../src/farmbench/core/calendar.ts';
import { canonicalHash } from '../src/farmbench/core/canonical.ts';
import { resolveRunConfig } from '../src/farmbench/engine/run-config.ts';
import {
  publishLensCounterfactual,
  runAllLensCounterfactuals,
} from '../src/farmbench/runner/scenario-library.ts';
import {
  runSalesMechanicScenario,
  SALES_MECHANIC_CORE_SCENARIOS,
  SALES_MECHANIC_SCENARIOS,
} from '../src/farmbench/runner/scripted.ts';
import {
  computeReferenceAttempts,
  REFERENCE_OUTPUT,
  REFERENCE_SEEDS,
} from './reference-year-common.ts';

const SCENARIO_SEED = '1';
const SCENARIO_BAND_BASIS = 'provisional-interim';
const SCENARIO_MIN_TERMINAL_NAV_RATIO = 0.5;
const SCENARIO_MAX_TERMINAL_NAV_RATIO = 3;

const { years, attempts } = await computeReferenceAttempts();
const lensCounterfactuals = (await runAllLensCounterfactuals()).map(
  publishLensCounterfactual,
);

const mechanicScenarios = [];
for (const scenario of SALES_MECHANIC_SCENARIOS) {
  const result = await runSalesMechanicScenario(scenario, SCENARIO_SEED);
  mechanicScenarios.push({
    scenario,
    seed: result.seed,
    core: SALES_MECHANIC_CORE_SCENARIOS.includes(scenario),
    outcome: result.outcome,
    finalHash: result.finalHash,
    openingNavCents: result.openingNavCents,
    terminalNavCents: result.terminalNavCents,
    profitCents: result.profitCents,
    ledgerBalanced: result.ledgerBalanced,
    targetAccount: result.targetAccount,
    targetValueFlowCents: result.targetValueFlowCents,
    toolCodes: result.toolCodes,
  });
}

const mechanicBands = SALES_MECHANIC_SCENARIOS.map((scenario) => ({
  scenario,
  basis: SCENARIO_BAND_BASIS,
  minTerminalNavRatio: SCENARIO_MIN_TERMINAL_NAV_RATIO,
  maxTerminalNavRatio: SCENARIO_MAX_TERMINAL_NAV_RATIO,
}));

// The scripted driver runs with default run options; publish the resolved
// ruleset (and difficulty separately) instead of a bare 'standard' label,
// which was neither the ruleset id nor under the right key.
const catalog = await loadCatalogBundle();
const resolvedRunConfig = resolveRunConfig(catalog, {});

const artifact = {
  kind: 'reference-year-baseline',
  schemaVersion: 2,
  driver: 'scripted_farm_year',
  ruleset: resolvedRunConfig.rulesetId,
  difficulty: resolvedRunConfig.difficulty,
  catalogHash: catalog.hash,
  days: DAYS_PER_CROP_YEAR,
  allFields: true,
  years,
  seeds: [...REFERENCE_SEEDS],
  attempts,
  scenarioSeed: SCENARIO_SEED,
  mechanicScenarios,
  mechanicBands,
  lensCounterfactuals,
};

// Seal the content so an edited artifact is detectable without re-running
// the year. The hash covers every field except the seal itself.
const sealedArtifact = {
  ...artifact,
  artifactHash: canonicalHash(artifact),
};

mkdirSync(dirname(REFERENCE_OUTPUT), { recursive: true });
writeFileSync(REFERENCE_OUTPUT, `${JSON.stringify(sealedArtifact, null, 2)}\n`);
console.log(
  `wrote ${REFERENCE_OUTPUT} (${attempts.filter((attempt) => attempt.profitable).length}/${attempts.length} profitable, ${years} fields, ${mechanicScenarios.length} scenarios, ${lensCounterfactuals.length} lens counterfactuals)`,
);
