/** Fails when the committed reference artifact no longer matches the shipped driver or scenarios. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { resolveRunConfig } from '../src/farmbench/engine/run-config.ts';
import {
  erosionLossKgHaPerYear,
  phosphorusPotassiumRunoffKgHa,
} from '../src/farmbench/engine/soil.ts';
import { TILLAGE_POLICIES } from '../src/farmbench/engine/tillage-policy.ts';
import { COUNTERFACTUAL_LENSES } from '../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import {
  assertLensCounterfactualDelta,
  type LensCounterfactualResult,
  runAllLensCounterfactuals,
  runLensCounterfactual,
  selectLensCounterfactualSeed,
} from '../src/farmbench/runner/scenario-library.ts';
import {
  runSalesMechanicScenario,
  SALES_MECHANIC_CORE_SCENARIOS,
  SALES_MECHANIC_SCENARIOS,
} from '../src/farmbench/runner/scripted.ts';
import { collectPartialReferenceEvidence } from '../src/farmbench/validity/reference-sample.ts';
import { checkCanonicalReplayFixture } from './canonical-replay-fixture.ts';
import {
  catalogHashDriftProblem,
  computeReferenceAttempts,
  PUBLISHED_PROFITABILITY_FLOOR_CENTS,
  profitabilityFloorProblems,
  REFERENCE_SEEDS,
  readReferenceArtifact,
  recordDrift,
  referenceArtifactMetadataProblems,
  referenceYears,
} from './reference-year-common.ts';

const SCENARIO_SEED = '1';
const SCENARIO_BAND_BASIS = 'provisional-interim';
const SCENARIO_MIN_TERMINAL_NAV_RATIO = 0.5;
const SCENARIO_MAX_TERMINAL_NAV_RATIO = 3;

function positiveIntOption(name: string): number | undefined {
  const index = process.argv.indexOf(name);
  if (index < 0) return undefined;
  const raw = process.argv[index + 1];
  const value = Number(raw);
  if (
    raw === undefined ||
    !/^\d+$/.test(raw) ||
    !Number.isSafeInteger(value) ||
    value < 1
  ) {
    throw new Error(`${name} requires a positive integer`);
  }
  return value;
}

type ReferenceAttempts = Awaited<ReturnType<typeof computeReferenceAttempts>>;
/** The comparison shape both the full and the partial path expose. */
type ReferenceAttempt = Pick<
  ReferenceAttempts['attempts'][number],
  | 'seed'
  | 'outcome'
  | 'openingNavCents'
  | 'terminalNavCents'
  | 'profitCents'
  | 'profitable'
  | 'harvestedCropLots'
  | 'finalHash'
>;

async function boundedLensCounterfactuals(
  limit: number,
): Promise<LensCounterfactualResult[]> {
  const seed = await selectLensCounterfactualSeed();
  const results: LensCounterfactualResult[] = [];
  for (const spec of COUNTERFACTUAL_LENSES.slice(0, limit)) {
    results.push(await runLensCounterfactual(spec.id, seed));
  }
  return results;
}

if (process.argv.includes('--help')) {
  console.log(
    [
      'Usage: bun scripts/check-reference-year.ts [options]',
      '  --seeds N    verify only the first N reference seeds',
      '  --lenses N   verify only the first N lens counterfactuals',
      '  --explain    print a JSON diff of committed vs recomputed fields',
      '  --help       print this message',
      'With no flags the full reference-year check runs and must pass.',
      'Partial checks never write the artifact and are not full verification.',
    ].join('\n'),
  );
  process.exit(0);
}

const seedLimit = positiveIntOption('--seeds');
const lensLimit = positiveIntOption('--lenses');
const partial = seedLimit !== undefined || lensLimit !== undefined;
if (partial) {
  const parts: string[] = [];
  if (seedLimit !== undefined) parts.push(`seeds=1..${seedLimit}`);
  if (lensLimit !== undefined) parts.push(`lenses=1..${lensLimit}`);
  console.log(`partial — not full verification (${parts.join(', ')})`);
}

const artifact = readReferenceArtifact();
// Partial mode recomputes through the published partial-attestation helper so
// the bounded path is the wired one and its gate verdict is surfaced; the
// horizon still comes from the live authority, never the artifact being
// checked (RYH-10).
let partialAttestation:
  | Awaited<ReturnType<typeof collectPartialReferenceEvidence>>
  | undefined;
const expected: {
  readonly years: number;
  readonly attempts: readonly ReferenceAttempt[];
} =
  seedLimit === undefined
    ? await computeReferenceAttempts()
    : await (async () => {
        const attestation = await collectPartialReferenceEvidence({
          seeds: REFERENCE_SEEDS.slice(0, seedLimit),
          lensIds: COUNTERFACTUAL_LENSES.slice(0, lensLimit ?? 0).map(
            (spec) => spec.id,
          ),
          committedArtifact: artifact,
        });
        partialAttestation = attestation;
        return {
          years: await referenceYears(),
          attempts: attestation.seedSamples.map((sample) => ({
            seed: sample.seed,
            outcome: sample.outcome,
            openingNavCents: sample.openingNavCents,
            terminalNavCents: sample.navCents,
            profitCents: sample.profitCents,
            profitable: sample.profitable,
            harvestedCropLots: sample.harvestedCropLots,
            finalHash: sample.finalHash,
          })),
        };
      })();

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
// Bind the published year proof to the catalog bundle it was produced with.
const catalog = await loadCatalogBundle();
const catalogDrift = catalogHashDriftProblem(
  artifact['catalogHash'],
  catalog.hash,
);
if (catalogDrift !== null) {
  problems.push(catalogDrift);
}
// The artifact must be produced under the same ruleset/difficulty the shipped
// config resolves: a stale label makes the reference year incomparable.
const currentRunConfig = resolveRunConfig(catalog, {});
const currentRulesetId = currentRunConfig.rulesetId;
recordDifference('ruleset', artifact['ruleset'], currentRulesetId);
recordDifference(
  'difficulty',
  artifact['difficulty'],
  currentRunConfig.difficulty,
);
// The artifact must be produced under the same ruleset/difficulty the shipped
// config resolves and must carry a matching seal: a stale label or an edited
// body makes the reference year incomparable.
for (const problem of referenceArtifactMetadataProblems(artifact, {
  ruleset: currentRulesetId,
  difficulty: currentRunConfig.difficulty,
})) {
  problems.push(problem);
}
recordDifference('years', artifact['years'], expected.years);
if (artifact['years'] !== expected.years) {
  problems.push(
    `artifact years ${String(artifact['years'])} != ${expected.years}`,
  );
}
const committed = artifact['attempts'];
if (!Array.isArray(committed) || committed.length !== REFERENCE_SEEDS.length) {
  problems.push('artifact attempt set is missing or malformed');
} else {
  const verifiedAttempts =
    seedLimit === undefined
      ? expected.attempts
      : expected.attempts.slice(0, seedLimit);
  for (const attempt of verifiedAttempts) {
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
    // The published floor polices the recorded claim: a published
    // `profitable: true` whose recorded profit is below the floor (or a
    // published `false` at or above it) fails closed. Recomputed attempts
    // already satisfy `profitable === profitCents > 0`, so the helper only has
    // teeth on the committed rows.
    const recordedProfit = recorded['profitCents'];
    const recordedProfitable = recorded['profitable'];
    if (
      typeof recordedProfit === 'number' &&
      typeof recordedProfitable === 'boolean'
    ) {
      for (const problem of profitabilityFloorProblems(
        [
          {
            seed: attempt.seed,
            profitCents: recordedProfit,
            profitable: recordedProfitable,
          },
        ],
        PUBLISHED_PROFITABILITY_FLOOR_CENTS,
      )) {
        problems.push(problem);
      }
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

// Erosion lens: the tillage and rainfall tech tree must produce a real
// positive effect, independent of the committed artifact's stale baseline.
function erosionLensProblems(): string[] {
  const erosionProblems: string[] = [];
  const bare = erosionLossKgHaPerYear({
    slopePct: 3,
    annualRainMm: 805,
    coverPct: 0.05,
    residueKgHa: 0,
  });
  const conventional =
    bare * (TILLAGE_POLICIES['conventional']?.erosionMultiplier ?? 1);
  const noTill = bare * (TILLAGE_POLICIES['no_till']?.erosionMultiplier ?? 1);
  if (!(noTill < conventional)) {
    erosionProblems.push(
      'erosion conservation effect is not positive: no-till does not cut the annual erosion rate',
    );
  }
  const wet = phosphorusPotassiumRunoffKgHa({
    phosphorusKgHa: 38,
    potassiumKgHa: 200,
    precipMm: 20,
    slopePct: 3,
    coverPct: 0.05,
  });
  const dry = phosphorusPotassiumRunoffKgHa({
    phosphorusKgHa: 38,
    potassiumKgHa: 200,
    precipMm: 0,
    slopePct: 3,
    coverPct: 0.05,
  });
  if (
    !(
      wet.phosphorusKgHa + wet.potassiumKgHa >
      dry.phosphorusKgHa + dry.potassiumKgHa
    )
  ) {
    erosionProblems.push(
      'rain-driven runoff effect is not positive: wet events do not lose more P/K than dry ticks',
    );
  }
  return erosionProblems;
}

for (const problem of erosionLensProblems()) problems.push(problem);

function profitText(cents: number): string {
  return `${cents < 0 ? '−' : '+'}${Math.abs(cents).toLocaleString('en-US')}`;
}

const publishedProfits = expected.attempts
  .map((attempt) => profitText(attempt.profitCents))
  .join(' / ');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const proseSources: readonly (readonly [string, string, string])[] = [
  // The README is a product overview and carries no profit figures; requiring
  // the tuple there made full `reference:check` red regardless of state. The
  // committed reference prose lives in lat.md, which is the drift authority.
  [
    'lat.md/validity-evidence.md',
    'lat.md/validity-evidence.md',
    `${publishedProfits} cents profit`,
  ],
];
if (!partial) {
  for (const [label, filePath, expectedText] of proseSources) {
    const text = readFileSync(join(root, filePath), 'utf8');
    if (!text.includes(expectedText)) {
      problems.push(
        `${label} profit figures drift from the committed artifact`,
      );
    }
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
    differences.push(
      ...recordDrift(
        `mechanicScenarios[${scenario}]`,
        recorded,
        result as unknown as Record<string, unknown>,
        [
          'finalHash',
          'ledgerBalanced',
          'targetValueFlowCents',
          'outcome',
          'openingNavCents',
          'terminalNavCents',
          'profitCents',
        ],
      ),
    );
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
    // The recorded economics are not decoration: a changed opening/terminal NAV
    // or profit must fail exactly like a changed hash.
    for (const key of [
      'openingNavCents',
      'terminalNavCents',
      'profitCents',
    ] as const) {
      if (recorded[key] !== result[key]) {
        problems.push(`${key} drift for scenario ${scenario}`);
      }
    }
    // The committed score band is applied to the fresh result, not only
    // checked for its own constants.
    const scenarioBand = (
      Array.isArray(committedBands) ? committedBands : []
    ).find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as { scenario?: unknown }).scenario === scenario,
    ) as
      | { minTerminalNavRatio?: number; maxTerminalNavRatio?: number }
      | undefined;
    if (
      scenarioBand !== undefined &&
      result.openingNavCents > 0 &&
      typeof scenarioBand.minTerminalNavRatio === 'number' &&
      typeof scenarioBand.maxTerminalNavRatio === 'number'
    ) {
      const terminalNavRatio = result.terminalNavCents / result.openingNavCents;
      if (
        terminalNavRatio < scenarioBand.minTerminalNavRatio ||
        terminalNavRatio > scenarioBand.maxTerminalNavRatio
      ) {
        problems.push(
          `terminal NAV ratio ${terminalNavRatio.toFixed(3)} out of band for scenario ${scenario}`,
        );
      }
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
  const freshLenses =
    lensLimit === undefined
      ? await runAllLensCounterfactuals()
      : await boundedLensCounterfactuals(lensLimit);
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
    differences.push(
      ...recordDrift(
        `lensCounterfactuals[${result.lens}]`,
        recorded,
        result as unknown as Record<string, unknown>,
        [
          'deltaCents',
          'seed',
          'carefulHash',
          'controlHash',
          'metric',
          'pass',
          'proxy',
        ],
      ),
    );
    for (const problem of assertLensCounterfactualDelta(recorded, result)) {
      problems.push(problem);
    }
  }
}

const replayFixture = await checkCanonicalReplayFixture();
for (const difference of replayFixture.differences) {
  problems.push(`canonical replay fixture ${difference}`);
}

if (partialAttestation !== undefined) {
  // The published partial-attestation helper resolves the V5 verdict from its
  // bounded samples; surface it as a problem instead of an implicit pass.
  if (partialAttestation.gate.verdict !== 'pass') {
    problems.push(
      `partial reference attestation gate ${partialAttestation.gate.verdict}: ${partialAttestation.gate.reason}`,
    );
  }
}

if (EXPLAIN) {
  console.log(
    JSON.stringify(
      {
        kind: 'reference-year-diff',
        differences,
        problemCount: problems.length,
        ...(partialAttestation === undefined
          ? {}
          : {
              attestation: {
                coverage: partialAttestation.coverage,
                complete: partialAttestation.complete,
                gate: partialAttestation.gate,
                seedSamples: partialAttestation.seedSamples.length,
                lensSamples: partialAttestation.lensSamples.length,
                fingerprint: partialAttestation.fingerprint,
              },
            }),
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
if (partial) {
  const checkedSeeds =
    seedLimit === undefined
      ? expected.attempts.length
      : Math.min(seedLimit, expected.attempts.length);
  const checkedLenses =
    lensLimit === undefined
      ? COUNTERFACTUAL_LENSES.length
      : Math.min(lensLimit, COUNTERFACTUAL_LENSES.length);
  console.log(
    `Reference year partial — not full verification (${checkedSeeds} seeds, ${checkedLenses} lenses).`,
  );
} else {
  console.log(
    `Reference year verified (${expected.attempts.length} seeds, ${expected.years} fields, ${SALES_MECHANIC_SCENARIOS.length} scenarios).`,
  );
}
