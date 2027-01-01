/** Reports V1-V9 release evidence and exits nonzero when publication is blocked. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalHash } from '../src/farmbench/core/canonical.ts';
import { exportToolSchemas } from '../src/farmbench/tools/registry.ts';
import {
  COMMITTED_BASELINE_DAYS,
  COMMITTED_BASELINE_GATE_INPUT,
  evaluateRecomputedBaselineReleaseGate,
  parseBaselineGateInput,
} from '../src/farmbench/validity/baselines.ts';
import {
  type CapabilityEnforcementReport,
  capabilityEnforcementReport,
  configuredSecretValues,
  declaredToolAllowlist,
} from '../src/farmbench/validity/capabilities.ts';
import { buildCoverageContract } from '../src/farmbench/validity/coverage-contract.ts';
import { buildSeedDisclosure } from '../src/farmbench/validity/disclosure.ts';
import { collectEngineExploitEvidence } from '../src/farmbench/validity/engine-exploits.ts';
import {
  collectArchiveEvidence,
  collectAutomatedValidityEvidenceWithStance,
  collectVerifiedNightlyEvidenceFromArtifact,
  missingEvidenceSections,
  normalizeEvidenceInput,
  parseCalibrationEvidence,
  type ValidityEvidenceInput,
  validityEvidenceComplete,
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
  assertExecutedMetamorphicCoverage,
  runMetamorphicSuite,
} from '../src/farmbench/validity/metamorphic.ts';
import {
  buildNightlyArtifact,
  compareNightlyBaseline,
  NIGHTLY_DRIVER_SAMPLES,
  NIGHTLY_EXAMPLE_COUNT,
  runNightlyHarness,
} from '../src/farmbench/validity/nightly-harness.ts';
import {
  checkRulesetParity,
  checkStandardFlagNeutrality,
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
  rankedAttemptCountFromManifest,
} from '../src/farmbench/validity/production-verifiers.ts';
import {
  fairnessAttemptsFromManifest,
  rankedAttemptCountFromBoardFile,
} from '../src/farmbench/validity/publish-gate.ts';
import { referenceYearStatus } from '../src/farmbench/validity/reference-artifact.ts';
import { ENGINE_VERSION } from '../src/farmbench/version.ts';

const USAGE = `Usage: bun run validity:gates -- <evidence.json> [--pretty]
        bun run validity:gates -- --self-check [--baseline committed]
          [--secret <value>]... [--public-payload <json>]... [--pretty]
         bun run validity:gates -- --nightly [--master-seed <seed>]
           [--examples <n>] [--driver-samples <n>] [--days <n>]
           [--include-year-drivers] [--smoke]
           [--check <baseline-or-artifact.json>] [--out <artifact.json>]
           [--pretty]
         bun run validity:gates -- --profile [--out <profile.json>] [--pretty]
         bun run validity:gates -- --collect [--base <evidence.json>]
          [--archive <runDir>]... [--calibration-evidence <v8.json>]
          [--baseline <baselines.json>|committed]
          [--nightly-artifact <artifact.json>]
          [--season-seed <seed>] [--archive-dir <runId>=<runDir>]...
          [--board <board.json>] [--attempts <season-manifest.json>]
          [--secret <value>]... [--public-payload <json>]...
          [--out <evidence.json>] [--pretty]

Evaluates the deterministic V1-V9 publication gates from a JSON evidence file.
Every missing section fails closed. Exit 0 means all gates passed; exit 1 means
publication is blocked or the evidence file is invalid.

--self-check runs the reproducible harnesses (metamorphic coverage, exploit
bots, capability enforcement, performance budgets and ruleset parity) without
model calls and also reports the automatically collected gate evidence.
--secret supplies real credential values and --public-payload supplies
published artifacts (inline JSON or raw text) for the V9 disclosure scan. When
--secret is omitted the configured credential environment values are scanned,
and the collected evidence record itself is always a scanned public payload; a
record with zero scanned secrets or payloads fails V9 closed.

--nightly runs the M9-06 nightly gate (${NIGHTLY_EXAMPLE_COUNT} randomized
invariant examples plus driver determinism/band samples by default) and reports
the hashed blocking artifact. The gate is fail-closed by default: below-minimum
counts block unless --smoke opts out for an advisory probe. --examples,
--driver-samples and --days lower or widen the sample shape, and
--include-year-drivers adds the year-granularity drivers to the horizon.
--out writes the full artifact to a file. --check compares reportHash and the
promoted seedSetHash to a committed baseline pin or a prior artifact; exit 1
when the report is blocked or either field differs.

--profile emits a canonical-hashed benchmark-shaped profile. --out writes it
to a file; a missing committed label, a parity mismatch, or a p95 above the
committed baseline tolerance fails closed.

--collect builds M13-09 evidence from deterministic exploit/dominance/security
checks plus verified run archives and calibration evidence. Externally-derived
sections can be supplied with --base and still fail closed when absent. --base
accepts either flat input keys (committedSeedSetHash, models, outcomes, archives,
golden, referencePolicy, calibration, security, stanceSeparability,
rankedAttemptCount, nightly, disclosure, authority, portableSeals, runtimeReprobe,
operatorEvidenceIntegrity, catalogProvenance, architecture, baseline,
committedRulesHash, committedScoringHash) or nested sections v1-v13 plus
nightly/disclosure; any other key is rejected. --secret
and --public-payload feed the same measured V9 scan as --self-check. When
--season-seed (or FARMBENCH_SEASON_SEED) and two --archive transcripts are
supplied, --collect builds the V12 disclosure section from the operator seed
and the archive prompt transcripts; the published section carries the
commitment and artifacts, never the seed.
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
  assertExecutedMetamorphicCoverage();
  await assertExploitBotCoverage({ requireExecuted: true });
  const masterSeed = argumentValue(args, '--master-seed') ?? 'nightly';
  let examples: number;
  let driverSamples: number;
  let days: number;
  try {
    examples = countOption(args, '--examples', NIGHTLY_EXAMPLE_COUNT);
    driverSamples = countOption(
      args,
      '--driver-samples',
      NIGHTLY_DRIVER_SAMPLES,
    );
    days = countOption(args, '--days', 1);
    if (days < 1) {
      throw new RangeError('--days must be a positive integer');
    }
  } catch (error) {
    console.error(
      `Invalid nightly options: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
  // The gate is fail-closed by default: a below-minimum run looks like a gate
  // run, so only an explicit `--smoke` may downgrade it to an advisory probe.
  const smoke = args.includes('--smoke');
  const requireMinimums = !smoke;
  const includeYearDrivers = args.includes('--include-year-drivers');
  const report = await runNightlyHarness({
    masterSeed,
    examples,
    driverSamples,
    days,
    includeYearDrivers,
    requireMinimums,
  });
  const artifact = buildNightlyArtifact(masterSeed, report);
  const scope = {
    masterSeed,
    examples,
    driverSampleCount: driverSamples,
    days,
    includeYearDrivers,
    requireMinimums,
    belowMinimums: report.belowMinimums,
    seedSetHash: report.seedSetHash,
    driversSelected: report.driversSelected,
    driversSampled: report.driversSampled,
    horizonsSampled: report.horizonsSampled,
    yearDriversIncluded: report.yearDriversIncluded,
  };
  const checkPath = argumentValue(args, '--check');
  let artifactCheck:
    | {
        readonly expectedReportHash: string | null;
        readonly expectedSeedSetHash: string | null;
        readonly matched: boolean;
        readonly failures: readonly string[];
      }
    | undefined;
  if (checkPath !== undefined) {
    try {
      const expected: unknown = JSON.parse(await Bun.file(checkPath).text());
      artifactCheck = compareNightlyBaseline(artifact, expected);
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
    // Emitted in full: a truncated failure list lets a reviewer read the
    // summary and miss the failures that blocked the gate.
    exampleFailureCount: report.exampleFailures.length,
    exampleFailures: report.exampleFailures,
    metamorphicFailures: report.metamorphicFailures,
    endToEndFailures: report.endToEndFailures,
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
  const gridSample = profile.samples.find(
    (sample) => sample.label === 'grid_night_close',
  );
  const parity = gridSample?.parity;
  // The required per-shard array is authoritative; the aggregate `parity`
  // record (shardCount 0 sentinel) is a summary and cannot stand in for it.
  const parityEntries = gridSample?.parities ?? [];
  const parityView = {
    shardCount: parity?.shardCount ?? 0,
    syncValue: parity?.syncValue ?? 0,
    shardedValue: parity?.shardedValue ?? 0,
    delta: parity === undefined ? 0 : parity.shardedValue - parity.syncValue,
    bitIdentical:
      parityEntries.length > 0
        ? parityEntries.every((entry) => entry.bitIdentical)
        : parity?.bitIdentical === true,
    checksumIdentical:
      parityEntries.length > 0
        ? parityEntries.every((entry) => entry.checksumIdentical)
        : parity?.checksumIdentical === true,
    workerCounts: parity?.workerCounts ?? { sync: 0, sharded: 0 },
    pass:
      parityEntries.length > 0 && parityEntries.every((entry) => entry.pass),
    parities: parityEntries.map((entry) => ({
      shardCount: entry.shardCount,
      syncValue: entry.syncValue,
      shardedValue: entry.shardedValue,
      delta: entry.shardedValue - entry.syncValue,
      bitIdentical: entry.bitIdentical,
      checksumIdentical: entry.checksumIdentical,
      pass: entry.pass,
    })),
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
    rulesetParity: profile.rulesetParity ?? null,
    identity: {
      seed: profile.seed ?? null,
      catalogHash: profile.catalogHash ?? null,
      rulesetId: profile.rulesetId ?? null,
      spatial: profile.spatial ?? null,
      realismDomainsActive: profile.realismDomainsActive === true,
    },
    pass:
      labelCoverage.pass &&
      parityView.pass &&
      comparison.pass &&
      profile.rulesetParity?.pass === true,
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
  readonly standardFlagNeutrality: Awaited<
    ReturnType<typeof checkStandardFlagNeutrality>
  >;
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
  assertExecutedMetamorphicCoverage();
  await assertExploitBotCoverage({ requireExecuted: true });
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
  const standardFlagNeutrality = await checkStandardFlagNeutrality();
  const evidence = {
    ...(await collectAutomatedValidityEvidenceWithStance({
      ...(scanInput.secrets.length === 0 ? {} : { secrets: scanInput.secrets }),
      ...(scanInput.publicPayloads.length === 0
        ? {}
        : { publicPayloads: scanInput.publicPayloads }),
    })),
    performance: {
      suitePass: performance.pass,
      suiteFailures: performance.failures,
      suiteAdvisoryFailures: performance.advisoryFailures,
      profilePass: performanceParity.pass,
      profileFailures: performanceParity.failures,
    },
  };
  // Recompute the V9 record from fresh measurements instead of projecting the
  // collected evidence, so a collector bug cannot hide a clean capability
  // verdict: the boundary comes from the committed allowlist and the secret
  // scan covers the collected evidence record as a public payload.
  const capabilities = capabilityEnforcementReport({
    declaredTools: declaredToolAllowlist(),
    exposedTools: exportToolSchemas().map((schema) => schema.name),
    secrets: scanInput.secrets,
    publicPayloads: [evidence, ...scanInput.publicPayloads],
  });
  const baselineGate = options.baseline
    ? await evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)
    : undefined;
  const production = await createProductionVerifiers({
    ...productionInputFromArgs(options.args ?? []),
    publicPayloads: [evidence, ...scanInput.publicPayloads],
    ...(scanInput.secrets.length === 0 ? {} : { secrets: scanInput.secrets }),
    collectHarnessEvidence: true,
    // Fold the recomputed operator-baseline verdict into V11's baseline
    // dimension instead of trusting the nightly harness's own verdict.
    ...(baselineGate === undefined ? {} : { baselinePass: baselineGate.pass }),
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
    rulesetParity.pass &&
    standardFlagNeutrality.pass;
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
    standardFlagNeutrality,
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

/** Normalizes `--base` with the same strict-key schema the publish path uses. */
function normalizeEvidenceBase(
  base: Record<string, unknown>,
): ValidityEvidenceInput {
  return normalizeEvidenceInput(base, { strictKeys: true });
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
  const extra = argumentValue(args, '--dominance-seeds');
  const dominanceSeeds =
    extra === undefined ? undefined : countOption(args, '--dominance-seeds', 4);
  if (dominanceSeeds !== undefined && dominanceSeeds < 4) {
    throw new RangeError('--dominance-seeds must be at least 4');
  }
  const attemptsPath = argumentValue(args, '--attempts');
  const rankedAttemptCount =
    attemptsPath === undefined
      ? undefined
      : rankedAttemptCountFromManifest(
          JSON.parse(readFileSync(attemptsPath, 'utf8')),
        );
  return {
    ...(seed === undefined || seed.length === 0 ? {} : { seasonSeed: seed }),
    ...(seasonSalt === undefined ? {} : { seasonSeedSalt: seasonSalt }),
    archiveDirectories,
    ...(attemptsPath === undefined
      ? {}
      : {
          attempts: fairnessAttemptsFromManifest(
            JSON.parse(readFileSync(attemptsPath, 'utf8')),
          ),
        }),
    ...(rankedAttemptCount === undefined ? {} : { rankedAttemptCount }),
    ...(dominanceSeeds === undefined ? {} : { dominanceSeeds }),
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

/** Secret scan inputs supplied by the operator on the CLI.
 *
 * Without an explicit `--secret`, the configured credential VALUES from the
 * operator environment are scanned; V9 fails closed when neither is present,
 * so an unconfigured scan can never be published as `pass: true`.
 */
function secretScanInputFromArgs(args: readonly string[]): {
  readonly secrets: readonly string[];
  readonly publicPayloads: readonly unknown[];
} {
  const provided = argumentValues(args, '--secret');
  const secrets = provided.length === 0 ? configuredSecretValues() : provided;
  const publicPayloads = argumentValues(args, '--public-payload').map((raw) => {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  });
  return { secrets, publicPayloads };
}

/** Operator-supplied seed and adapter transcripts that can build V12 evidence. */
function disclosureInputsFromArgs(args: readonly string[]): {
  readonly seed: string;
  readonly salt?: string;
  readonly archiveDirectories: readonly string[];
} | null {
  const seed =
    argumentValue(args, '--season-seed') ??
    process.env['FARMBENCH_SEASON_SEED'];
  if (seed === undefined || seed.length === 0) return null;
  const archiveDirectories = argumentValues(args, '--archive');
  if (archiveDirectories.length < 2) return null;
  const salt =
    argumentValue(args, '--season-seed-salt') ??
    process.env['FARMBENCH_SEASON_SEED_SALT'];
  return {
    seed,
    ...(salt === undefined || salt.length === 0 ? {} : { salt }),
    archiveDirectories,
  };
}

/**
 * Builds the V12 disclosure section from the operator-held seed and the two
 * adapter transcripts, so seed disclosure is produced by a release step
 * instead of being an unreachable evidence key. The published section carries
 * only the commitment and the public artifacts, never the raw seed.
 */
async function disclosureEvidenceFromArgs(
  args: readonly string[],
  publicArtifacts: readonly unknown[],
): Promise<ValidityEvidence['disclosure'] | undefined> {
  const inputs = disclosureInputsFromArgs(args);
  if (inputs === null) return undefined;
  const [firstDirectory, secondDirectory] = inputs.archiveDirectories;
  if (firstDirectory === undefined || secondDirectory === undefined) {
    return undefined;
  }
  try {
    const readTranscript = async (
      directory: string,
    ): Promise<readonly unknown[] | null> => {
      const parsed: unknown = JSON.parse(
        await Bun.file(join(directory, 'transcript.json')).text(),
      );
      return Array.isArray(parsed) ? parsed : null;
    };
    const first = await readTranscript(firstDirectory);
    const second = await readTranscript(secondDirectory);
    if (first === null || second === null) return undefined;
    return {
      commitment: buildSeedDisclosure(inputs.seed, inputs.salt ?? '')
        .commitment,
      ...(inputs.salt === undefined ? {} : { salt: inputs.salt }),
      publicArtifacts,
      first: first as never,
      second: second as never,
    };
  } catch {
    return undefined;
  }
}

/** Run collection. */
async function runCollection(
  args: readonly string[],
  pretty: boolean,
): Promise<number> {
  assertExecutedMetamorphicCoverage();
  await assertExploitBotCoverage({ requireExecuted: true });
  let base: ValidityEvidenceInput = {};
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
  // V10's submitted count can come from the board, but the independent
  // recompute comes only from the sealed attempts manifest: a board without a
  // manifest still fails V10 closed.
  const boardPath = argumentValue(args, '--board');
  let boardRankedCount: number | undefined;
  if (boardPath !== undefined) {
    try {
      boardRankedCount = rankedAttemptCountFromBoardFile(
        boardPath,
        argumentValue(args, '--attempts'),
      );
    } catch (error) {
      console.error(
        `Unable to read board attempts: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }
  // Fail closed before the expensive baseline, harness, nightly and performance
  // sweeps: a bundle that cannot satisfy the strict gate set should not pay
  // ~18 minutes to discover that. V11 is synthesized by the nightly verifier
  // and V13 is collected by the automated collector, so only the
  // externally-derived sections count here.
  const requiredSections: readonly (readonly [string, boolean])[] = [
    [
      'V1',
      base.committedSeedSetHash !== undefined && base.models !== undefined,
    ],
    ['V2', base.outcomes !== undefined],
    ['V3', archives !== undefined || base.archives !== undefined],
    ['V4', base.golden !== undefined],
    ['V5', base.referencePolicy !== undefined],
    ['V8', calibration !== undefined || base.calibration !== undefined],
    [
      'V10',
      base.rankedAttemptCount !== undefined || boardRankedCount !== undefined,
    ],
    [
      'V12',
      base.disclosure !== undefined || disclosureInputsFromArgs(args) !== null,
    ],
  ];
  const absentSections = requiredSections
    .filter(([, present]) => !present)
    .map(([id]) => id);
  if (absentSections.length > 0) {
    console.error(
      `Validity evidence cannot reach the strict profile; absent sections: ${absentSections.join(', ')}`,
    );
    return 1;
  }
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
  const collectedEvidence = {
    ...(await collectAutomatedValidityEvidenceWithStance({
      ...base,
      ...(archives === undefined ? {} : { archives }),
      ...(calibration === undefined ? {} : { calibration }),
      ...(base.rankedAttemptCount !== undefined ||
      boardRankedCount === undefined
        ? {}
        : { rankedAttemptCount: boardRankedCount }),
      ...(scanInput.secrets.length === 0 ? {} : { secrets: scanInput.secrets }),
      ...(scanInput.publicPayloads.length === 0
        ? {}
        : { publicPayloads: scanInput.publicPayloads }),
      exploits,
    })),
    // Persist the strict recompute verdict with the evidence so a later
    // publication step cannot lose it: without `--baseline` the gate reads
    // this section and fails closed if it is absent or stale.
    ...(baselineGate === undefined
      ? {}
      : {
          baseline: {
            pass: baselineGate.pass,
            engineVersion:
              baselineGate.provenance?.engineVersion ?? ENGINE_VERSION,
            days: baselineGate.provenance?.days ?? COMMITTED_BASELINE_DAYS,
            baselineIds: baselineGate.baselineIds,
            failures: baselineGate.failures,
            ...(baselineGate.provenance === undefined
              ? {}
              : {
                  rows: baselineGate.provenance.rows.map((row) => ({
                    driverId: row.driverId,
                    seedDigest: row.seedDigest,
                    navMatches: row.navMatches,
                    hashMatches: row.hashMatches,
                    outcomeMatches: row.outcomeMatches,
                  })),
                }),
          },
        }),
  };
  const performanceProfile = await runPerformanceProfile();
  const collectionProfileGate = performanceProfileGate(performanceProfile, {
    strict: true,
  });
  const performanceParity = {
    pass: collectionProfileGate.pass,
    failures: collectionProfileGate.failures,
  };
  // Ruleset parity is folded into the release decision: the profile carries
  // the seed-1 verdict and the collection must fail closed without it.
  const rulesetParity = performanceProfile.rulesetParity;
  const performance = await runPerformanceSuite();
  // Persist the performance verdict inside the evidence so the publication gate
  // cannot approve a run the collection step would reject.
  let evidence: ValidityEvidence = {
    ...collectedEvidence,
    performance: {
      suitePass: performance.pass,
      suiteFailures: performance.failures,
      suiteAdvisoryFailures: performance.advisoryFailures,
      profilePass: performanceParity.pass,
      profileFailures: performanceParity.failures,
    },
  };
  // V12 must be produced by a release step, not only by hand-authored base
  // evidence: when the operator supplies the season seed and two adapter
  // archives, the disclosure section is built here from their transcripts and
  // a snapshot of the evidence record (which must not contain the seed).
  if (evidence.disclosure === undefined) {
    const produced = await disclosureEvidenceFromArgs(args, [
      structuredClone(evidence),
      ...scanInput.publicPayloads,
    ]);
    if (produced !== undefined) {
      evidence = { ...evidence, disclosure: produced };
    }
  }
  // The release path writes the nightly artifact once and both steps consume
  // it: the collection either verifies a persisted artifact (re-deriving its
  // report hash) or pays for its own sweep. It never runs the sweep twice.
  const nightlyArtifactPath = argumentValue(args, '--nightly-artifact');
  let nightlyArtifact:
    | Awaited<ReturnType<typeof collectVerifiedNightlyEvidenceFromArtifact>>
    | undefined;
  if (nightlyArtifactPath !== undefined) {
    try {
      nightlyArtifact =
        await collectVerifiedNightlyEvidenceFromArtifact(nightlyArtifactPath);
    } catch (error) {
      console.error(
        `Unable to verify nightly artifact: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }
  const production = await createProductionVerifiers({
    ...productionInputFromArgs(args),
    // The published evidence record is itself a public payload: the V9 secret
    // scan must cover it alongside any operator-supplied artifacts.
    publicPayloads: [evidence, ...scanInput.publicPayloads],
    ...(scanInput.secrets.length === 0 ? {} : { secrets: scanInput.secrets }),
    // V7's recompute must use the same sweep size the submitted evidence
    // claims; a stricter sweep than four is verified instead of mismatching.
    ...(evidence.v7?.seeds === undefined
      ? {}
      : { dominanceSeeds: evidence.v7.seeds }),
    // Collect executed coverage and the nightly sweep on the release path so
    // V13 is verified against a fresh measurement instead of a null verifier.
    collectHarnessEvidence: true,
    // V11's baseline dimension is the recomputed operator-baseline gate, not
    // the nightly harness's own verdict.
    ...(baselineGate === undefined ? {} : { baselinePass: baselineGate.pass }),
    ...(nightlyArtifact === undefined
      ? {}
      : { harness: { nightly: async () => nightlyArtifact } }),
  });
  const referenceStatus = referenceYearStatus();
  // Cite the reference-year artifact and the V5 recompute verdict beside the
  // gate report: the full driver drift check stays the `reference-check`
  // release step, but the collection can no longer be silent about it.
  const referenceCheck = {
    artifact: 'docs/reference/scripted-year-baseline.json',
    present: referenceStatus.present,
    sealed: referenceStatus.sealed && referenceStatus.sealedValid,
    years: referenceStatus.years,
    attempts: referenceStatus.attempts,
    profitable: referenceStatus.profitable,
    harvestedCropLots: referenceStatus.harvestedCropLots,
    attemptsHash: referenceStatus.attemptsHash,
    v5EvidenceAvailable: production.results.referencePolicy !== null,
    driftCheckCommand: referenceStatus.driftCheck,
    note: referenceStatus.note,
  };
  const report = validityReleaseReport(evidence, production.verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  // Shared completeness policy: the publication gate and the collection
  // verdict must not drift. Performance stays an explicit separate condition.
  const evidenceComplete = validityEvidenceComplete(
    evidence,
    production.verifiers,
  );
  const publishable =
    evidenceComplete &&
    verifiersSatisfied &&
    performanceParity.pass &&
    performance.pass &&
    rulesetParity?.pass === true;
  const output = {
    kind: 'validity_evidence_collection',
    evidence,
    coveragePass: coverageContract.complete,
    coverageContract,
    performanceProfile,
    performanceParity,
    rulesetParity: rulesetParity ?? null,
    performance,
    engineExploits,
    report,
    verifierResults: production.results,
    referenceCheck,
    verifiersSatisfied,
    evidenceComplete,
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
