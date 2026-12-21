/** Reports V1-V9 release evidence and exits nonzero when publication is blocked. */

import { canonicalHash } from '../src/farmbench/core/canonical.ts';
import {
  COMMITTED_BASELINE_GATE_INPUT,
  evaluateRecomputedBaselineReleaseGate,
  parseBaselineGateInput,
} from '../src/farmbench/validity/baselines.ts';
import type { CapabilityEnforcementReport } from '../src/farmbench/validity/capabilities.ts';
import { buildCoverageContract } from '../src/farmbench/validity/coverage-contract.ts';
import { collectEngineExploitEvidence } from '../src/farmbench/validity/engine-exploits.ts';
import {
  collectArchiveEvidence,
  collectAutomatedValidityEvidence,
  missingEvidenceSections,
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
  checkRulesetParity,
  PERFORMANCE_BASELINE,
  performanceBaselineRows,
  performanceProfileGate,
  runPerformanceProfile,
  runPerformanceSuite,
} from '../src/farmbench/validity/performance.ts';
import {
  createProductionVerifiers,
  type ProductionVerifierInput,
  productionVerifiersSatisfied,
} from '../src/farmbench/validity/production-verifiers.ts';

const USAGE = `Usage: bun run validity:gates -- <evidence.json> [--pretty]
        bun run validity:gates -- --self-check [--baseline committed]
          [--secret <value>]... [--public-payload <json>]... [--pretty]
         bun run validity:gates -- --nightly [--master-seed <seed>]
           [--examples <n>] [--driver-samples <n>] [--require-minimums]
           [--check <artifact.json>] [--out <artifact.json>] [--pretty]
         bun run validity:gates -- --profile [--out <profile.json>] [--pretty]
         bun run validity:gates -- --collect [--base <evidence.json>]
          [--archive <runDir>]... [--calibration-evidence <v8.json>]
          [--baseline <baselines.json>|committed]
          [--season-seed <seed>] [--archive-dir <runId>=<runDir>]...
          [--secret <value>]... [--public-payload <json>]...
          [--out <evidence.json>] [--pretty]

Evaluates the deterministic V1-V9 publication gates from a JSON evidence file.
Every missing section fails closed. Exit 0 means all gates passed; exit 1 means
publication is blocked or the evidence file is invalid.

--self-check runs the reproducible harnesses (metamorphic coverage, exploit
bots, capability enforcement, performance budgets and ruleset parity) without
model calls and also reports the automatically collected gate evidence.
--secret supplies real credential values and --public-payload supplies
published artifacts (inline JSON or raw text) for the V9 disclosure scan.

--nightly runs the M9-06 nightly gate (${NIGHTLY_EXAMPLE_COUNT} randomized
invariant examples plus driver determinism/band samples by default) and reports
the hashed blocking artifact. --examples and --driver-samples lower the counts
for a regression probe; --require-minimums makes below-minimum counts block in
addition to real invariant/driver failures. --out writes the full artifact to
a file. --check compares reportHash and the promoted seedSetHash to a prior
artifact; exit 1 when the report is blocked or either field differs.

--profile emits a canonical-hashed benchmark-shaped profile. --out writes it
to a file; a missing committed label, a parity mismatch, or a p95 above the
committed baseline tolerance fails closed.

--collect builds M13-09 evidence from deterministic exploit/dominance/security
checks plus verified run archives and calibration evidence. Externally-derived
sections can be supplied with --base and still fail closed when absent. --secret
and --public-payload feed the same measured V9 scan as --self-check.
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
  if (args.includes('--profile')) {
    return runProfile(args, pretty);
  }
  if (args.includes('--self-check')) {
    const selfCheck = await runSelfCheck({
      baseline: argumentValue(args, '--baseline') === 'committed',
      args,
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
    const production = await createProductionVerifiers({
      ...productionInputFromArgs(args),
      collectHarnessEvidence: true,
    });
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
  let examples: number;
  let driverSamples: number;
  try {
    examples = countOption(args, '--examples', NIGHTLY_EXAMPLE_COUNT);
    driverSamples = countOption(
      args,
      '--driver-samples',
      NIGHTLY_DRIVER_SAMPLES,
    );
  } catch (error) {
    console.error(
      `Invalid nightly options: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
  const requireMinimums = args.includes('--require-minimums');
  const report = await runNightlyHarness({
    masterSeed,
    examples,
    driverSamples,
    days: 1,
    requireMinimums,
  });
  const artifact = buildNightlyArtifact(masterSeed, report);
  const scope = {
    masterSeed,
    examples,
    driverSampleCount: driverSamples,
    requireMinimums,
    seedSetHash: report.seedSetHash,
    driversSampled: report.driversSampled,
    horizonsSampled: report.horizonsSampled,
    yearDriversIncluded: report.yearDriversIncluded,
  };
  const checkPath = argumentValue(args, '--check');
  let artifactCheck:
    | {
        readonly expectedReportHash: string;
        readonly expectedSeedSetHash: string | null;
        readonly matched: boolean;
      }
    | undefined;
  if (checkPath !== undefined) {
    try {
      const expected = JSON.parse(await Bun.file(checkPath).text()) as {
        readonly reportHash?: unknown;
        readonly seedSetHash?: unknown;
        readonly report?: { readonly seedSetHash?: unknown };
      };
      if (typeof expected.reportHash !== 'string') {
        throw new TypeError('nightly artifact must contain reportHash');
      }
      const nestedSeedSetHash = expected.report?.seedSetHash;
      const expectedSeedSetHash =
        typeof expected.seedSetHash === 'string'
          ? expected.seedSetHash
          : typeof nestedSeedSetHash === 'string'
            ? nestedSeedSetHash
            : null;
      artifactCheck = {
        expectedReportHash: expected.reportHash,
        expectedSeedSetHash,
        matched:
          expected.reportHash === artifact.reportHash &&
          expectedSeedSetHash === report.seedSetHash,
      };
    } catch (error) {
      console.error(
        `Unable to read nightly artifact: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }
  const output = {
    kind: 'nightly_gate',
    ...scope,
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
  };
  const outPath = argumentValue(args, '--out');
  if (outPath !== undefined) {
    await Bun.write(outPath, JSON.stringify(output, null, 2));
  }
  console.log(JSON.stringify(output, null, pretty ? 2 : 0));
  return report.blocked || artifactCheck?.matched === false ? 1 : 0;
}

async function runProfile(
  args: readonly string[],
  pretty: boolean,
): Promise<number> {
  const profile = await runPerformanceProfile();
  // Route the profile verdict through the one gate helper (strict) instead of
  // re-deriving the comparison here, so the helper has a live caller. Keep the
  // published payload shape to pass/failures.
  const profileGate = performanceProfileGate(profile, { strict: true });
  const comparison = {
    pass: profileGate.pass,
    failures: profileGate.failures,
  };
  const baselineComparison = performanceBaselineRows(profile);
  const expectedLabels = Object.keys(PERFORMANCE_BASELINE.expectedP95Ms).sort();
  const presentLabels = [
    ...new Set(profile.samples.map((sample) => sample.label)),
  ].sort();
  const missingLabels = expectedLabels.filter(
    (label) => !presentLabels.includes(label),
  );
  const parity = profile.samples.find(
    (sample) => sample.parity !== undefined,
  )?.parity;
  const parityView = {
    syncValue: parity?.syncValue ?? 0,
    shardedValue: parity?.shardedValue ?? 0,
    delta: parity === undefined ? 0 : parity.shardedValue - parity.syncValue,
    bitIdentical: parity?.bitIdentical ?? false,
    workerCounts: parity?.workerCounts ?? { sync: 0, sharded: 0 },
    pass: parity?.pass === true,
  };
  const labelCoverage = {
    expected: expectedLabels,
    present: presentLabels,
    missing: missingLabels,
    pass: missingLabels.length === 0,
  };
  const payload = {
    kind: 'performance_profile',
    schemaVersion: 1,
    profile,
    baseline: {
      schemaVersion: PERFORMANCE_BASELINE.schemaVersion,
      label: PERFORMANCE_BASELINE.label,
      toleranceMultiplier: PERFORMANCE_BASELINE.toleranceMultiplier,
    },
    comparison,
    baselineComparison,
    parity: parityView,
    labelCoverage,
    pass: labelCoverage.pass && parityView.pass && comparison.pass,
  };
  const artifact = { ...payload, hash: canonicalHash(payload) };
  const outPath = argumentValue(args, '--out');
  if (outPath !== undefined) {
    await Bun.write(outPath, JSON.stringify(artifact, null, 2));
  }
  console.log(JSON.stringify(artifact, null, pretty ? 2 : 0));
  return artifact.pass ? 0 : 1;
}

async function runSelfCheck(
  options: {
    readonly baseline?: boolean;
    readonly args?: readonly string[];
  } = {},
): Promise<{
  readonly kind: 'validity_self_check';
  readonly metamorphic: ReturnType<typeof runMetamorphicSuite>;
  readonly exploits: ReturnType<typeof runExploitBotSuite>;
  readonly frontierExploits: ReturnType<typeof runAdvancedSystemsExploitChecks>;
  readonly dominance: ReturnType<typeof collectDominanceEvidence>;
  readonly capabilities: CapabilityEnforcementReport;
  readonly performance: Awaited<ReturnType<typeof runPerformanceSuite>>;
  readonly performanceProfile: Awaited<
    ReturnType<typeof runPerformanceProfile>
  >;
  readonly performanceParity: {
    readonly pass: boolean;
    readonly failures: readonly string[];
  };
  readonly rulesetParity: Awaited<ReturnType<typeof checkRulesetParity>>;
  readonly evidence: Awaited<
    ReturnType<typeof collectAutomatedValidityEvidence>
  >;
  readonly release: ReturnType<typeof validityReleaseReport>;
  readonly harnessPass: boolean;
  readonly verifiersSatisfied: boolean;
  /** Publication verdict reported separately from the harness verdict. */
  readonly releasePublishable: boolean;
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
  const scanInput = secretScanInputFromArgs(options.args ?? []);
  const performance = await runPerformanceSuite();
  const performanceProfile = await runPerformanceProfile();
  const selfCheckProfileGate = performanceProfileGate(performanceProfile);
  const performanceParity = {
    pass: selfCheckProfileGate.pass,
    failures: selfCheckProfileGate.failures,
  };
  const rulesetParity = await checkRulesetParity();
  const evidence = collectAutomatedValidityEvidence({
    ...(scanInput.secrets.length === 0 ? {} : { secrets: scanInput.secrets }),
    ...(scanInput.publicPayloads.length === 0
      ? {}
      : { publicPayloads: scanInput.publicPayloads }),
  });
  const security = evidence.v9;
  const capabilities: CapabilityEnforcementReport = {
    declaredToolsOnly: security?.declaredToolsOnly ?? false,
    forbiddenCapabilities: security?.forbiddenCapabilities ?? [],
    exposedSecrets: security?.exposedSecrets ?? [],
    pass:
      security?.declaredToolsOnly === true &&
      security.forbiddenCapabilities.length === 0 &&
      security.exposedSecrets.length === 0,
  };
  const production = await createProductionVerifiers({
    ...productionInputFromArgs([]),
    collectHarnessEvidence: true,
  });
  const release = validityReleaseReport(evidence, production.verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const harnessPass =
    metamorphic.pass &&
    exploits.marginHeld &&
    frontierExploits.marginHeld &&
    !dominance.obviousRiskFreeDominant &&
    capabilities.pass &&
    performance.pass &&
    performanceParity.pass &&
    rulesetParity.pass;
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
    rulesetParity,
    evidence,
    release,
    harnessPass,
    verifiersSatisfied,
    releasePublishable: release.publishable && verifiersSatisfied,
    ...(baselineGate === undefined ? {} : { baselineGate }),
    // `--self-check` reports the harness verdict. The publication verdict
    // needs externally-derived evidence (V1-V5, V8) that a harness run cannot
    // supply, so folding it in here made the command permanently red; it is
    // reported as `releasePublishable` instead.
    pass: harnessPass && (baselineGate?.pass ?? true),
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

/** Non-negative integer option with a default. */
function countOption(
  args: readonly string[],
  name: string,
  fallback: number,
): number {
  const raw = argumentValue(args, name);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer`);
  }
  return value;
}

/** Secret scan inputs supplied by the operator on the CLI. */
function secretScanInputFromArgs(args: readonly string[]): {
  readonly secrets: readonly string[];
  readonly publicPayloads: readonly unknown[];
} {
  const secrets = argumentValues(args, '--secret');
  const publicPayloads = argumentValues(args, '--public-payload').map((raw) => {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  });
  return { secrets, publicPayloads };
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
  // V6 must count exactly the probe set its verifier recomputes. Engine-executed
  // probes are retained as additive evidence and are carried by V13's executed
  // coverage, so the two sides no longer disagree by construction.
  const staticExploits = collectExploitSuiteEvidence();
  const engineExploits = await collectEngineExploitEvidence();
  const exploits = staticExploits;
  const scanInput = secretScanInputFromArgs(args);
  const coverageContract = buildCoverageContract();
  const evidence = {
    ...collectAutomatedValidityEvidence({
      ...base.input,
      ...(archives === undefined ? {} : { archives }),
      ...(calibration === undefined ? {} : { calibration }),
      ...(scanInput.secrets.length === 0 ? {} : { secrets: scanInput.secrets }),
      ...(scanInput.publicPayloads.length === 0
        ? {}
        : { publicPayloads: scanInput.publicPayloads }),
      exploits,
    }),
    ...base.extra,
  };
  const performanceProfile = await runPerformanceProfile();
  const collectionProfileGate = performanceProfileGate(performanceProfile, {
    strict: true,
  });
  const performanceParity = {
    pass: collectionProfileGate.pass,
    failures: collectionProfileGate.failures,
  };
  const performance = await runPerformanceSuite();
  const production = await createProductionVerifiers({
    ...productionInputFromArgs(args),
    // Collect executed coverage and the nightly sweep on the release path so
    // V13 is verified against a fresh measurement instead of a null verifier.
    collectHarnessEvidence: true,
  });
  const report = validityReleaseReport(evidence, production.verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const publishable =
    report.publishable &&
    verifiersSatisfied &&
    performanceParity.pass &&
    performance.pass;
  const output = {
    kind: 'validity_evidence_collection',
    evidence,
    coveragePass: coverageContract.complete,
    coverageContract,
    performanceProfile,
    performanceParity,
    performance,
    engineExploits,
    report,
    verifierResults: production.results,
    verifiersSatisfied,
    publishable,
    missing: missingEvidenceSections(evidence, production.verifiers),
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
