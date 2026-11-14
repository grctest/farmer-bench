/** Reports V1-V9 release evidence and exits nonzero when publication is blocked. */

import {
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
  NIGHTLY_DRIVER_SAMPLES,
  NIGHTLY_EXAMPLE_COUNT,
  runNightlyHarness,
} from '../src/farmbench/validity/nightly-harness.ts';
import { runPerformanceSuite } from '../src/farmbench/validity/performance.ts';

const USAGE = `Usage: bun run validity:gates -- <evidence.json> [--pretty]
       bun run validity:gates -- --self-check [--pretty]
       bun run validity:gates -- --nightly [--master-seed <seed>] [--pretty]
       bun run validity:gates -- --collect [--base <evidence.json>]
         [--archive <runDir>]... [--calibration-evidence <v8.json>]
         [--baseline <baselines.json>]
         [--out <evidence.json>] [--pretty]

Evaluates the deterministic V1-V9 publication gates from a JSON evidence file.
Every missing section fails closed. Exit 0 means all gates passed; exit 1 means
publication is blocked or the evidence file is invalid.

--self-check runs the reproducible harnesses (metamorphic coverage, exploit
bots, capability enforcement and performance budgets) without model calls and
also reports the automatically collected gate evidence.

--nightly runs the full M9-06 nightly gate (${NIGHTLY_EXAMPLE_COUNT} randomized
invariant examples plus driver determinism/band samples) and reports the
blocking report. Exit 1 when the report is blocked.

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
    const selfCheck = await runSelfCheck();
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
    const report = validityReleaseReport(evidence);
    console.log(JSON.stringify(report, null, pretty ? 2 : 0));
    return report.publishable ? 0 : 1;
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
  const masterSeed = argumentValue(args, '--master-seed') ?? 'nightly';
  const report = await runNightlyHarness({
    masterSeed,
    examples: NIGHTLY_EXAMPLE_COUNT,
    driverSamples: NIGHTLY_DRIVER_SAMPLES,
    days: 1,
  });
  console.log(
    JSON.stringify(
      {
        kind: 'nightly_gate',
        masterSeed,
        examples: NIGHTLY_EXAMPLE_COUNT,
        driverSampleCount: NIGHTLY_DRIVER_SAMPLES,
        blocked: report.blocked,
        exampleFailures: report.exampleFailures.slice(0, 20),
        metamorphicFailures: report.metamorphicFailures,
        exploitViolations: report.exploitSamples.flatMap(
          (sample) => sample.violations,
        ),
        driverSamples: report.driverSamples,
      },
      null,
      pretty ? 2 : 0,
    ),
  );
  return report.blocked ? 1 : 0;
}

async function runSelfCheck(): Promise<{
  readonly kind: 'validity_self_check';
  readonly metamorphic: ReturnType<typeof runMetamorphicSuite>;
  readonly exploits: ReturnType<typeof runExploitBotSuite>;
  readonly frontierExploits: ReturnType<typeof runAdvancedSystemsExploitChecks>;
  readonly dominance: ReturnType<typeof collectDominanceEvidence>;
  readonly capabilities: ReturnType<typeof capabilityEnforcementReport>;
  readonly performance: Awaited<ReturnType<typeof runPerformanceSuite>>;
  readonly evidence: Awaited<
    ReturnType<typeof collectAutomatedValidityEvidence>
  >;
  readonly release: ReturnType<typeof validityReleaseReport>;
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
  const evidence = collectAutomatedValidityEvidence();
  const release = validityReleaseReport(evidence);
  return {
    kind: 'validity_self_check',
    metamorphic,
    exploits,
    frontierExploits,
    dominance,
    capabilities,
    performance,
    evidence,
    release,
    pass:
      metamorphic.pass &&
      exploits.marginHeld &&
      frontierExploits.marginHeld &&
      !dominance.obviousRiskFreeDominant &&
      capabilities.pass &&
      performance.pass,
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
  let base = {};
  const basePath = argumentValue(args, '--base');
  if (basePath !== undefined) {
    try {
      base = JSON.parse(await Bun.file(basePath).text()) as Record<
        string,
        unknown
      >;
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
      const parsed = parseBaselineGateInput(
        JSON.parse(await Bun.file(baselinePath).text()),
      );
      // Recompute from committed seeds: supplied baseline NAV/hashes are
      // verified evidence, never trusted truth.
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
  const evidence = collectAutomatedValidityEvidence({
    ...(base as Parameters<typeof collectAutomatedValidityEvidence>[0]),
    ...(archives === undefined ? {} : { archives }),
    ...(calibration === undefined ? {} : { calibration }),
    exploits,
  });
  const report = validityReleaseReport(evidence);
  const output = {
    kind: 'validity_evidence_collection',
    evidence,
    report,
    missing: report.results
      .filter((result) => !result.pass)
      .map((result) => result.id),
    ...(baselineGate === undefined ? {} : { baselineGate }),
  };
  const outPath = argumentValue(args, '--out');
  if (outPath !== undefined) {
    await Bun.write(outPath, JSON.stringify(evidence, null, 2));
  }
  console.log(JSON.stringify(output, null, pretty ? 2 : 0));
  if (baselineGate !== undefined && !baselineGate.pass) return 1;
  return report.publishable ? 0 : 1;
}

process.exitCode = await main(process.argv.slice(2));
