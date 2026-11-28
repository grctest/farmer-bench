/** Fails when the committed reference artifact no longer matches the shipped driver or scenarios. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTERFACTUAL_LENSES } from '../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import {
  assertLensCounterfactualDelta,
  runAllLensCounterfactuals,
} from '../src/farmbench/runner/scenario-library.ts';
import {
  runSalesMechanicScenario,
  SALES_MECHANIC_CORE_SCENARIOS,
  SALES_MECHANIC_SCENARIOS,
} from '../src/farmbench/runner/scripted.ts';
import {
  computeReferenceAttempts,
  readReferenceArtifact,
} from './reference-year-common.ts';

/** Published floor: every shipped reference seed must clear a modest positive NAV gain. */
export const PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1;

const SCENARIO_SEED = '1';
const SCENARIO_BAND_BASIS = 'provisional-interim';
const SCENARIO_MIN_TERMINAL_NAV_RATIO = 0.5;
const SCENARIO_MAX_TERMINAL_NAV_RATIO = 3;

const artifact = readReferenceArtifact();
const expected = await computeReferenceAttempts();

const EXPLAIN = process.argv.includes('--explain');
const differences: {
  readonly field: string;
  readonly committed: unknown;
  readonly recomputed: unknown;
}[] = [];
const recordDifference = (
  field: string,
  committedValue: unknown,
  recomputedValue: unknown,
): void => {
  if (committedValue !== recomputedValue) {
    differences.push({
      field,
      committed: committedValue,
      recomputed: recomputedValue,
    });
  }
};

const problems: string[] = [];
if (artifact['kind'] !== 'reference-year-baseline') {
  problems.push('artifact kind is not reference-year-baseline');
}
recordDifference('years', artifact['years'], expected.years);
if (artifact['years'] !== expected.years) {
  problems.push(
    `artifact years ${String(artifact['years'])} != ${expected.years}`,
  );
}
const committed = artifact['attempts'];
if (
  !Array.isArray(committed) ||
  committed.length !== expected.attempts.length
) {
  problems.push('artifact attempt set is missing or malformed');
} else {
  for (const attempt of expected.attempts) {
    if (
      attempt.profitable &&
      attempt.profitCents < PUBLISHED_PROFITABILITY_FLOOR_CENTS
    ) {
      problems.push(
        `seed ${attempt.seed} claims profitable but profitCents ${attempt.profitCents} is below published floor ${PUBLISHED_PROFITABILITY_FLOOR_CENTS}`,
      );
    }
    if (
      !attempt.profitable &&
      attempt.profitCents >= PUBLISHED_PROFITABILITY_FLOOR_CENTS
    ) {
      problems.push(
        `seed ${attempt.seed} underreports profitability (profitCents ${attempt.profitCents})`,
      );
    }
    const recorded = committed.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as { seed?: unknown }).seed === attempt.seed,
    ) as Record<string, unknown> | undefined;
    if (recorded === undefined) {
      problems.push(`missing attempt for seed ${attempt.seed}`);
      continue;
    }
    const fieldPrefix = `attempts[${attempt.seed}]`;
    recordDifference(
      `${fieldPrefix}.finalHash`,
      recorded['finalHash'],
      attempt.finalHash,
    );
    if (recorded['finalHash'] !== attempt.finalHash) {
      problems.push(`finalHash drift for seed ${attempt.seed}`);
    }
    recordDifference(
      `${fieldPrefix}.profitable`,
      recorded['profitable'],
      attempt.profitable,
    );
    if (recorded['profitable'] !== attempt.profitable) {
      problems.push(`profitability drift for seed ${attempt.seed}`);
    }
    recordDifference(
      `${fieldPrefix}.outcome`,
      recorded['outcome'],
      attempt.outcome,
    );
    if (recorded['outcome'] !== attempt.outcome) {
      problems.push(`outcome drift for seed ${attempt.seed}`);
    }
    const numericFields: readonly (readonly [string, number])[] = [
      ['openingNavCents', attempt.openingNavCents],
      ['terminalNavCents', attempt.terminalNavCents],
      ['profitCents', attempt.profitCents],
      ['harvestedCropLots', attempt.harvestedCropLots],
    ];
    for (const [field, expectedValue] of numericFields) {
      recordDifference(
        `${fieldPrefix}.${field}`,
        recorded[field],
        expectedValue,
      );
      if (recorded[field] !== expectedValue) {
        problems.push(
          `${field} drift for seed ${attempt.seed}: ${String(recorded[field])} != ${expectedValue}`,
        );
      }
    }
  }
}

function profitText(cents: number): string {
  return `${cents < 0 ? '−' : '+'}${Math.abs(cents).toLocaleString('en-US')}`;
}

const publishedProfits = expected.attempts
  .map((attempt) => profitText(attempt.profitCents))
  .join(' / ');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const proseSources: readonly (readonly [string, string, string])[] = [
  ['README.md', 'README.md', `seeds 1–3: ${publishedProfits} cents`],
  [
    'lat.md/validity-evidence.md',
    'lat.md/validity-evidence.md',
    `${publishedProfits} cents profit`,
  ],
];
for (const [label, filePath, expectedText] of proseSources) {
  const text = readFileSync(join(root, filePath), 'utf8');
  if (!text.includes(expectedText)) {
    problems.push(`${label} profit figures drift from the committed artifact`);
  }
}

if (artifact['scenarioSeed'] !== SCENARIO_SEED) {
  problems.push('artifact scenarioSeed is missing or stale');
}
const committedBands = artifact['mechanicBands'];
if (!Array.isArray(committedBands)) {
  problems.push('artifact mechanicBands is missing or malformed');
} else {
  for (const scenario of SALES_MECHANIC_SCENARIOS) {
    const band = committedBands.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as { scenario?: unknown }).scenario === scenario,
    ) as Record<string, unknown> | undefined;
    if (band === undefined) {
      problems.push(`missing score band for scenario ${scenario}`);
      continue;
    }
    if (band['basis'] !== SCENARIO_BAND_BASIS) {
      problems.push(`score band basis drift for scenario ${scenario}`);
    }
    if (band['minTerminalNavRatio'] !== SCENARIO_MIN_TERMINAL_NAV_RATIO) {
      problems.push(`score band minimum drift for scenario ${scenario}`);
    }
    if (band['maxTerminalNavRatio'] !== SCENARIO_MAX_TERMINAL_NAV_RATIO) {
      problems.push(`score band maximum drift for scenario ${scenario}`);
    }
  }
}

const committedScenarios = artifact['mechanicScenarios'];
if (!Array.isArray(committedScenarios)) {
  problems.push('artifact mechanicScenarios is missing or malformed');
} else {
  for (const scenario of SALES_MECHANIC_SCENARIOS) {
    const result = await runSalesMechanicScenario(scenario, SCENARIO_SEED);
    const recorded = committedScenarios.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as { scenario?: unknown }).scenario === scenario,
    ) as Record<string, unknown> | undefined;
    if (recorded === undefined) {
      problems.push(`missing scenario artifact for ${scenario}`);
      continue;
    }
    if (recorded['finalHash'] !== result.finalHash) {
      problems.push(`finalHash drift for scenario ${scenario}`);
    }
    if (recorded['ledgerBalanced'] !== result.ledgerBalanced) {
      problems.push(`ledger balance drift for scenario ${scenario}`);
    }
    if (recorded['targetValueFlowCents'] !== result.targetValueFlowCents) {
      problems.push(`target value flow drift for scenario ${scenario}`);
    }
    if (recorded['outcome'] !== result.outcome) {
      problems.push(`outcome drift for scenario ${scenario}`);
    }
    if (recorded['core'] !== SALES_MECHANIC_CORE_SCENARIOS.includes(scenario)) {
      problems.push(`core designation drift for scenario ${scenario}`);
    }
    if (!result.ledgerBalanced) {
      problems.push(`scenario ${scenario} has an unbalanced ledger`);
    }
    if (
      SALES_MECHANIC_CORE_SCENARIOS.includes(scenario) &&
      result.targetValueFlowCents <= 0
    ) {
      problems.push(`scenario ${scenario} has no positive target value flow`);
    }
  }
}

const committedLenses = artifact['lensCounterfactuals'];
if (
  !Array.isArray(committedLenses) ||
  committedLenses.length !== COUNTERFACTUAL_LENSES.length
) {
  problems.push('artifact lensCounterfactuals is missing or incomplete');
} else {
  const freshLenses = await runAllLensCounterfactuals();
  for (const result of freshLenses) {
    const recorded = committedLenses.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as { lens?: unknown }).lens === result.lens,
    ) as Record<string, unknown> | undefined;
    if (recorded === undefined) {
      problems.push(`missing lens counterfactual for ${result.lens}`);
      continue;
    }
    for (const problem of assertLensCounterfactualDelta(recorded, result)) {
      problems.push(problem);
    }
  }
}

if (EXPLAIN) {
  console.log(
    JSON.stringify(
      {
        kind: 'reference-year-diff',
        differences,
        problemCount: problems.length,
      },
      null,
      2,
    ),
  );
}

if (problems.length > 0) {
  console.error('Reference year drift detected:');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    'Regenerate with `bun run reference:year` and review the change.',
  );
  process.exit(1);
}
console.log(
  `Reference year verified (${expected.attempts.length} seeds, ${expected.years} fields, ${SALES_MECHANIC_SCENARIOS.length} scenarios).`,
);
