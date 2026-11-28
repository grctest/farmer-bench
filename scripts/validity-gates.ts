/** Reports V1-V9 release evidence and exits nonzero when publication is blocked. */

import {
  COMMITTED_BASELINE_GATE_INPUT,
  evaluateRecomputedBaselineReleaseGate,
  parseBaselineGateInput,
} from '../src/farmbench/validity/baselines.ts';
import { capabilityEnforcementReport } from '../src/farmbench/validity/capabilities.ts';
import { collectEngineExploitEvidence } from '../src/farmbench/validity/engine-exploits.ts';
import {
  collectArchiveEvidence,
  collectAutomatedValidityEvidence,
  parseCalibrationEvidence,
} from '../src/farmbench/validity/evidence.ts';
import {
  assertExploitBotCoverage,
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
  runAdvancedSystemsExploitChecks,
  runExploitBotSuite,
} from '../src/farmbench/validity/exploits.ts';
import {
  type ValidityEvidence,
  validityReleaseReport,
} from '../src/farmbench/validity/gates.ts';
import {
  assertMetamorphicCoverage,
  runMetamorphicSuite,
} from '../src/farmbench/validity/metamorphic.ts';
import {
  buildNightlyArtifact,
  NIGHTLY_DRIVER_SAMPLES,
  NIGHTLY_EXAMPLE_COUNT,
  runNightlyHarness,
} from '../src/farmbench/validity/nightly-harness.ts';
import {
  comparePerformanceProfile,
  runPerformanceProfile,
  runPerformanceSuite,
} from '../src/farmbench/validity/performance.ts';
import {
  createProductionVerifiers,
  type ProductionVerifierInput,
  productionVerifiersSatisfied,
} from '../src/farmbench/validity/production-verifiers.ts';

const USAGE = `Usage: bun run validity:gates -- <evidence.json> [--pretty]
        bun run validity:gates -- --self-check [--baseline committed] [--pretty]
         bun run validity:gates -- --nightly [--master-seed <seed>]
           [--check <artifact.json>] [--pretty]
        bun run validity:gates -- --collect [--base <evidence.json>]
          [--archive <runDir>]... [--calibration-evidence <v8.json>]
          [--baseline <baselines.json>|committed]
          [--season-seed <seed>] [--archive-dir <runId>=<runDir>]...
          [--out <evidence.json>] [--pretty]

Evaluates the deterministic V1-V9 publication gates from a JSON evidence file.
Every missing section fails closed. Exit 0 means all gates passed; exit 1 means
publication is blocked or the evidence file is invalid.

--self-check runs the reproducible harnesses (metamorphic coverage, exploit
bots, capability enforcement and performance budgets) without model calls and
also reports the automatically collected gate evidence.

--nightly runs the full M9-06 nightly gate (${NIGHTLY_EXAMPLE_COUNT} randomized
invariant examples plus driver determinism/band samples) and reports the
hashed blocking artifact. --check compares its reportHash to a prior artifact;
exit 1 when the report is blocked or the hash differs.

--collect builds M13-09 evidence from deterministic exploit/dominance/security
checks plus verified run archives and calibration evidence. Externally-derived
sections can be supplied with --base and still fail closed when absent.
--baseline wires the M9-12 baseline release gate: the supplied
operator-baseline file is evaluated and reported alongside the V1-V9 report,
and a failing baseline gate also exits nonzero.`;

/** Main. */
async function main(args: readonly string[]): Promise<number> {
  const positional = args.filter((arg) => !arg.startsWith('--'));
  const pretty = args.includes('--pretty');
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE);
    return 0;
  }
  if (args.includes('--self-check')) {
    const selfCheck = await runSelfCheck({
      baseline: argumentValue(args, '--baseline') === 'committed',
    });
    console.log(JSON.stringify(selfCheck, null, pretty ? 2 : 0));
    return selfCheck.pass ? 0 : 1;
  }
  if (args.includes('--nightly')) {
    return runNightly(args, pretty);
  }
  if (args.includes('--collect')) {
    return runCollection(args, pretty);
  }
  const path = positional[0];
  if (path === undefined || positional.length !== 1) {
    console.error(USAGE);
    return 1;
  }
  let evidence: ValidityEvidence;
  try {
    const parsed = JSON.parse(await Bun.file(path).text()) as unknown;
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      throw new TypeError('validity evidence must be a JSON object');
    }
    evidence = parsed as ValidityEvidence;
  } catch (error) {
    console.error(
      `Unable to read validity evidence: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
  try {
    const production = await createProductionVerifiers(
      productionInputFromArgs(args),
    );
    const report = validityReleaseReport(evidence, production.verifiers);
    console.log(
      JSON.stringify(
        {
          ...report,
          verifierResults: production.results,
          verifiersSatisfied: productionVerifiersSatisfied(
            evidence,
            production,
          ),
        },
        null,
        pretty ? 2 : 0,
      ),
    );
    return report.publishable &&
      productionVerifiersSatisfied(evidence, production)
      ? 0
      : 1;
  } catch (error) {
    console.error(
      `Invalid validity evidence: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
}

/** Runs the full nightly gate with production sample sizes. */
async function runNightly(
  args: readonly string[],
  pretty: boolean,
): Promise<number> {
  assertMetamorphicCoverage();
  assertExploitBotCoverage();
  const masterSeed = argumentValue(args, '--master-seed') ?? 'nightly';
  const report = await runNightlyHarness({
    masterSeed,
    examples: NIGHTLY_EXAMPLE_COUNT,
    driverSamples: NIGHTLY_DRIVER_SAMPLES,
    days: 1,
  });
  const artifact = buildNightlyArtifact(masterSeed, report);
  const checkPath = argumentValue(args, '--check');
  let artifactCheck:
    | { readonly expectedReportHash: string; readonly matched: boolean }
    | undefined;
  if (checkPath !== undefined) {
    try {
      const expected = JSON.parse(await Bun.file(checkPath).text()) as {
        readonly reportHash?: unknown;
      };
      if (typeof expected.reportHash !== 'string') {
        throw new TypeError('nightly artifact must contain reportHash');
      }
      artifactCheck = {
        expectedReportHash: expected.reportHash,
        matched: expected.reportHash === artifact.reportHash,
      };
    } catch (error) {
      console.error(
        `Unable to read nightly artifact: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }
  console.log(
    JSON.stringify(
      {
        kind: 'nightly_gate',
        masterSeed,
        examples: NIGHTLY_EXAMPLE_COUNT,
        driverSampleCount: NIGHTLY_DRIVER_SAMPLES,
        blocked: report.blocked,
        reportHash: artifact.reportHash,
        ...(artifactCheck === undefined ? {} : { artifactCheck }),
        exampleFailures: report.exampleFailures.slice(0, 20),
        metamorphicFailures: report.metamorphicFailures,
        exploitViolations: report.exploitSamples.flatMap(
          (sample) => sample.violations,
        ),
        driverSamples: report.driverSamples,
        artifact,
      },
      null,
      pretty ? 2 : 0,
    ),
  );
  return report.blocked || artifactCheck?.matched === false ? 1 : 0;
}

async function runSelfCheck(
  options: { readonly baseline?: boolean } = {},
): Promise<{
  readonly kind: 'validity_self_check';
  readonly metamorphic: ReturnType<typeof runMetamorphicSuite>;
  readonly exploits: ReturnType<typeof runExploitBotSuite>;
  readonly frontierExploits: ReturnType<typeof runAdvancedSystemsExploitChecks>;
  readonly dominance: ReturnType<typeof collectDominanceEvidence>;
  readonly capabilities: ReturnType<typeof capabilityEnforcementReport>;
  readonly performance: Awaited<ReturnType<typeof runPerformanceSuite>>;
  readonly performanceProfile: Awaited<
    ReturnType<typeof runPerformanceProfile>
  >;
  readonly performanceParity: ReturnType<typeof comparePerformanceProfile>;
  readonly evidence: Awaited<
    ReturnType<typeof collectAutomatedValidityEvidence>
  >;
  readonly release: ReturnType<typeof validityReleaseReport>;
  readonly harnessPass: boolean;
  readonly verifiersSatisfied: boolean;
  readonly baselineGate?: Awaited<
    ReturnType<typeof evaluateRecomputedBaselineReleaseGate>
  >;
  readonly pass: boolean;
}> {
  assertMetamorphicCoverage();
  assertExploitBotCoverage();
  const metamorphic = runMetamorphicSuite();
  const exploits = runExploitBotSuite();
  const frontierExploits = runAdvancedSystemsExploitChecks();
  const dominance = collectDominanceEvidence();
  const capabilities = capabilityEnforcementReport({
    declaredToolsOnly: true,
  });
  const performance = await runPerformanceSuite();
  const performanceProfile = await runPerformanceProfile();
  const performanceParity = comparePerformanceProfile(performanceProfile);
  const evidence = collectAutomatedValidityEvidence();
  const production = await createProductionVerifiers(
    productionInputFromArgs([]),
  );
  const release = validityReleaseReport(evidence, production.verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const harnessPass =
    metamorphic.pass &&
    exploits.marginHeld &&
    frontierExploits.marginHeld &&
    !dominance.obviousRiskFreeDominant &&
    capabilities.pass &&
    performance.pass &&
    performanceParity.pass;
  const baselineGate = options.baseline
    ? await evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)
    : undefined;
  return {
    kind: 'validity_self_check',
    metamorphic,
    exploits,
    frontierExploits,
    dominance,
    capabilities,
    performance,
    performanceProfile,
    performanceParity,
    evidence,
    release,
    harnessPass,
    verifiersSatisfied,
    ...(baselineGate === undefined ? {} : { baselineGate }),
    pass: harnessPass && verifiersSatisfied && (baselineGate?.pass ?? true),
  };
}

type EvidenceInput = Parameters<typeof collectAutomatedValidityEvidence>[0];

function normalizeEvidenceBase(base: Record<string, unknown>): {
  readonly input: EvidenceInput;
  readonly extra: ValidityEvidence;
} {
  const nested = base['evidence'];
  const source =
    nested !== null && typeof nested === 'object' && !Array.isArray(nested)
      ? (nested as Record<string, unknown>)
      : base;
  const sectionKeys = Object.keys(source).filter((key) => /^v\d+$/.test(key));
  const inputKeys = new Set([
    'committedSeedSetHash',
    'models',
    'outcomes',
    'archives',
    'golden',
    'referencePolicy',
    'exploits',
    'dominance',
    'calibration',
    'security',
    'collectDeterministicChecks',
    'secrets',
    'publicPayloads',
  ]);
  const sectionIds = new Set([
    'v1',
    'v2',
    'v3',
    'v4',
    'v5',
    'v6',
    'v7',
    'v8',
    'v9',
    'v10',
  ]);
  const unknown = Object.keys(source).filter(
    (key) => !inputKeys.has(key) && !sectionIds.has(key),
  );
  if (unknown.length > 0) {
    throw new TypeError(
      `unsupported key in --base evidence: ${unknown.join(', ')}`,
    );
  }
  if (sectionKeys.length === 0) {
    return { input: source as EvidenceInput, extra: {} };
  }
  const sections = source as ValidityEvidence;
  const v1 = sections.v1;
  return {
    input: {
      ...(Object.fromEntries(
        Object.entries(source).filter(([key]) => inputKeys.has(key)),
      ) as EvidenceInput),
      ...(v1 === undefined
        ? {}
        : {
            committedSeedSetHash: v1.committedSeedSetHash,
            models: v1.models,
          }),
      ...(sections.v2 === undefined ? {} : { outcomes: sections.v2.outcomes }),
      ...(sections.v3 === undefined ? {} : { archives: sections.v3.archives }),
      ...(sections.v4 === undefined ? {} : { golden: sections.v4 }),
      ...(sections.v5 === undefined ? {} : { referencePolicy: sections.v5 }),
      ...(sections.v6 === undefined ? {} : { exploits: sections.v6 }),
      ...(sections.v7 === undefined ? {} : { dominance: sections.v7 }),
      ...(sections.v8 === undefined
        ? {}
        : { calibration: sections.v8.metrics }),
      ...(sections.v9 === undefined ? {} : { security: sections.v9 }),
    },
    extra: sections.v10 === undefined ? {} : { v10: sections.v10 },
  };
}

/** Builds production verifier inputs from operator-supplied CLI/env values. */
function productionInputFromArgs(
  args: readonly string[],
): ProductionVerifierInput {
  const seasonSeed = argumentValue(args, '--season-seed');
  const salt = argumentValue(args, '--season-seed-salt');
  const archiveDirectories: Record<string, string> = {};
  for (const entry of argumentValues(args, '--archive-dir')) {
    const separator = entry.indexOf('=');
    if (separator > 0) {
      archiveDirectories[entry.slice(0, separator)] = entry.slice(
        separator + 1,
      );
    }
  }
  const seed = seasonSeed ?? process.env['FARMBENCH_SEASON_SEED'];
  const seasonSalt = salt ?? process.env['FARMBENCH_SEASON_SEED_SALT'];
  return {
    ...(seed === undefined || seed.length === 0 ? {} : { seasonSeed: seed }),
    ...(seasonSalt === undefined ? {} : { seasonSeedSalt: seasonSalt }),
    archiveDirectories,
  };
}

/** Argument value. */
function argumentValue(
  args: readonly string[],
  name: string,
): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

/** Argument values. */
function argumentValues(args: readonly string[], name: string): string[] {
  const values: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === name && args[index + 1] !== undefined) {
      values.push(args[index + 1] as string);
      index += 1;
    }
  }
  return values;
}

/** Run collection. */
async function runCollection(
  args: readonly string[],
  pretty: boolean,
): Promise<number> {
  assertMetamorphicCoverage();
  assertExploitBotCoverage();
  let base: {
    readonly input: EvidenceInput;
    readonly extra: ValidityEvidence;
  } = { input: {}, extra: {} };
  const basePath = argumentValue(args, '--base');
  if (basePath !== undefined) {
    try {
      base = normalizeEvidenceBase(
        JSON.parse(await Bun.file(basePath).text()) as Record<string, unknown>,
      );
    } catch (error) {
      console.error(
        `Unable to read base validity evidence: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }
  const calibrationPath = argumentValue(args, '--calibration-evidence');
  let calibration: ReturnType<typeof parseCalibrationEvidence> | undefined;
  if (calibrationPath !== undefined) {
    try {
      calibration = parseCalibrationEvidence(
        JSON.parse(await Bun.file(calibrationPath).text()),
      );
    } catch (error) {
      console.error(
        `Unable to read calibration evidence: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }
  const archiveDirectories = argumentValues(args, '--archive');
  const archives =
    archiveDirectories.length === 0
      ? undefined
      : await collectArchiveEvidence(
          archiveDirectories.map((directory) => ({ directory })),
        );
  const baselinePath = argumentValue(args, '--baseline');
  let baselineGate:
    | Awaited<ReturnType<typeof evaluateRecomputedBaselineReleaseGate>>
    | undefined;
  if (baselinePath !== undefined) {
    try {
      const parsed =
        baselinePath === 'committed'
          ? COMMITTED_BASELINE_GATE_INPUT
          : parseBaselineGateInput(
              JSON.parse(await Bun.file(baselinePath).text()),
            );
      // Recompute from committed seeds: supplied baseline NAV/hashes and the
      // survivalist NAV that decides beatability are never trusted truth.
      baselineGate = await evaluateRecomputedBaselineReleaseGate(parsed);
    } catch (error) {
      console.error(
        `Unable to read baseline evidence: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }
  // V6/V7 evidence = static arithmetic suite + engine-executed probes.
  const staticExploits = collectExploitSuiteEvidence();
  const engineExploits = await collectEngineExploitEvidence();
  const exploits = {
    total: staticExploits.total + engineExploits.total,
    passed: staticExploits.passed + engineExploits.passed,
    confirmedScoreBreaking:
      staticExploits.confirmedScoreBreaking +
      engineExploits.confirmedScoreBreaking,
  };
  const evidence = {
    ...collectAutomatedValidityEvidence({
      ...base.input,
      ...(archives === undefined ? {} : { archives }),
      ...(calibration === undefined ? {} : { calibration }),
      exploits,
    }),
    ...base.extra,
  };
  const performanceProfile = await runPerformanceProfile();
  const performanceParity = comparePerformanceProfile(performanceProfile);
  const production = await createProductionVerifiers(
    productionInputFromArgs(args),
  );
  const report = validityReleaseReport(evidence, production.verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const publishable =
    report.publishable && verifiersSatisfied && performanceParity.pass;
  const output = {
    kind: 'validity_evidence_collection',
    evidence,
    coveragePass: true,
    performanceProfile,
    performanceParity,
    report,
    verifierResults: production.results,
    verifiersSatisfied,
    publishable,
    missing: report.results
      .filter((result) => !result.pass)
      .map((result) => result.id),
    ...(baselineGate === undefined ? {} : { baselineGate }),
  };
  const outPath = argumentValue(args, '--out');
  if (outPath !== undefined) {
    await Bun.write(outPath, JSON.stringify(output, null, 2));
  }
  console.log(JSON.stringify(output, null, pretty ? 2 : 0));
  if (baselineGate !== undefined && !baselineGate.pass) return 1;
  return publishable ? 0 : 1;
}

process.exitCode = await main(process.argv.slice(2));
