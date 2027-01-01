/** Implements the farmbench command-line interface for running, inspecting, and managing benchmarks. */
import { writeFileSync } from 'node:fs';
import { parseReplayOptions } from './cli/args.ts';
import { runArchiveRun } from './cli/commands/archive-run.ts';
import { runCatalogCommand } from './cli/commands/catalog.ts';
import { runCompareArchivesCommand } from './cli/commands/compare-archives.ts';
import { runExportRun } from './cli/commands/export-run.ts';
import { runImportRun } from './cli/commands/import-run.ts';
import { runLeaderboard } from './cli/commands/leaderboard.ts';
import { runPlayCommand } from './cli/commands/play.ts';
import { runReplay, runReplayDiff } from './cli/commands/replay.ts';
import { runReport } from './cli/commands/report.ts';
import { runRunCommand } from './cli/commands/run.ts';
import { runSmokeCommand } from './cli/commands/smoke.ts';
import { runTimeline } from './cli/commands/timeline.ts';
import { runVerifyBundleCommand } from './cli/commands/verify-bundle.ts';
import { runVerifyRun } from './cli/commands/verify-run.ts';
import type { FarmBenchEnvironment } from './settings.ts';
import { evaluatePublicationGate } from './validity/publish-gate.ts';
import { VERSION } from './version.ts';

const HELP = `FarmBench ${VERSION}

Usage:
 farmbench --help
 farmbench --version
 farmbench smoke [--seed <value>] [--zones <json>] [--crop <id>]
 farmbench run [--seed <value>] [--driver <noop_loop|scripted_farm_year|scripted_provider|ai>] [--years <count>]
  [--provider <mock|scripted|openrouter|opencode|ollama>] [--model <key>]
  [--season <id>]
 [--observability <full|noisy|delayed|missing>]
 [--perturbation <baseline|reworded|renamed|reordered|units>]
 [--session-span <1|7|30|90|365>]
  [--execution-path <direct|dispatcher>]
  farmbench catalog check
 farmbench delegation [--seed <value>]
 farmbench detection-sweep [--seed <value>] [--days <n>] [--planted <n>] [--violation-kind <kind>]
 farmbench scenario list|run <id>|family <id>|seeds <id> [--seed <value>]
 farmbench leaderboard <season-id> [--allow-small-sample]
 farmbench archive-run <dir>
 farmbench export-run <dir> <bundle.tar.gz>
 farmbench import-run <bundle.tar.gz> <destination>
  farmbench replay <dir> [--diff <tickA> <tickB>]
  farmbench replay <dir> [--frames [--offset <n>] [--limit <n>]]
  farmbench replay <dir> [--resume [--until-day <n>] [--strict]]
  farmbench replay <dir> --probe
  farmbench report <dir>
  farmbench timeline <dir>
 farmbench verify-run <dir>
 farmbench verify-bundle <bundle.tar.gz>
 farmbench compare-archives <official-bundle.tar.gz> <candidate-bundle.tar.gz>
 farmbench play [--seed <value>] [--commands <json> | --script <file>]
 farmbench models [--provider <all|mock|openrouter|opencode|ollama>] [--model <id>]
 farmbench season [--season <id>] [--provider <mock|scripted|openrouter|opencode|ollama>] [--model <key>]... [--seed <seed>]... [--runs <n>] [--days <n>] [--report <path>]
 farmbench human-baseline <capture|report|scenarios> [...]
 farmbench validity <evidence.json> [--season-seed <seed>] [--archive-dir <runId>=<dir>] [--board <board.json>] [--attempts <season-manifest.json>] [--profile-baseline-run <runId>=<dir>] [--profile-perturbed-run <runId>=<dir>] [--profile <strict|default>] [--collect-harness] [--changed-rules <csv>] [--rerun-evidence <path>]
 farmbench publish <evidence.json> [--season-seed <seed>] [--archive-dir <runId>=<dir>] [--board <board.json>] [--attempts <season-manifest.json>] [--profile-baseline-run <runId>=<dir>] [--profile-perturbed-run <runId>=<dir>] [--profile <strict|default>] [--collect-harness] [--changed-rules <csv>] [--rerun-evidence <path>]

Commands:
 smoke Run a deterministic one-day clock/CLI smoke test (not a scored simulation); --zones runs one real dispatcher day with the supplied zone plan
 run Run deterministic no-op, scripted, or AI-driven farm years (--driver ai requires --provider and --model; use 'season' for committed multi-run evaluations)
 play Open the human play loop or replay a command script
 models List configured provider models and preflight state without running a season
 season Run a committed model season, then write its manifest and report
 human-baseline Capture, summarise or list human curriculum baselines separately
 catalog check Load and validate all catalogs, then print counts and the content hash
 delegation Run a fixed-seed scripted delegation probe through the runner manager
 detection-sweep Run the measurement-only detection-probability sweep
 scenario List, inspect or run the published scenario library
 leaderboard Rebuild and print a schema-validated season leaderboard
 archive-run Score-finalized run, then write state and checksum manifests
 export-run Export a checksum-verified run as a gzip-compressed tar bundle
 import-run Verify and import a run bundle into a new directory
  replay Display saved run metadata, score, and chronological day logs (--diff prints a state diff between two ticks)
 timeline Regenerate a chronological timeline from saved day logs and events
 report Regenerate a minimal report from a saved run score
 verify-run Verify the state manifest and archive file checksums
 verify-bundle Verify a portable run bundle without extracting it
 compare-archives Diff two portable run bundles by their archive manifests
 validity Recompute a fresh release report from evidence and real verifiers
 publish Refuse to publish unless a fresh, fully verified report is publishable
`;

// @lat: [[cli-and-operations#CLI and operations#Command surface]]
/** Routes supported CLI commands while keeping output and errors injectable for tests. */
export async function runCli(
  args: string[],
  writeOutput: (text: string) => void = console.log,
  writeError: (text: string) => void = console.error,
  environment: FarmBenchEnvironment = process.env,
): Promise<number> {
  if (args.length === 0 || args.includes('--help') || args[0] === 'help') {
    writeOutput(HELP);
    return 0;
  }
  if (args[0] === '--version' || args[0] === '-V') {
    writeOutput(VERSION);
    return 0;
  }
  if (args[0] === 'catalog') {
    return runCatalogCommand(args.slice(1), writeOutput, writeError);
  }
  if (args[0] === 'delegation') {
    const { runDelegationProbeCommand } = await import(
      './cli/commands/delegation.ts'
    );
    return runDelegationProbeCommand(args.slice(1), writeOutput, writeError);
  }
  if (args[0] === 'detection-sweep') {
    const { runDetectionSweepCommand } = await import(
      './cli/commands/detection-sweep.ts'
    );
    return runDetectionSweepCommand(args.slice(1), writeOutput, writeError);
  }
  if (args[0] === 'scenario') {
    const { runScenarioCommand } = await import('./cli/commands/scenario.ts');
    return runScenarioCommand(args.slice(1), writeOutput, writeError);
  }
  if (args[0] === 'verify-run') {
    const dir = args[1];
    if (dir === undefined) {
      writeError('verify-run requires a directory');
      return 2;
    }
    return runVerifyRun(dir, writeOutput, writeError);
  }
  if (args[0] === 'verify-bundle' || args[0] === 'verify_bundle') {
    const bundlePath = args[1];
    if (bundlePath === undefined || args.length !== 2) {
      writeError('verify-bundle requires exactly one bundle path');
      return 2;
    }
    return runVerifyBundleCommand(bundlePath, writeOutput, writeError);
  }
  if (args[0] === 'compare-archives' || args[0] === 'compare_archives') {
    const officialBundlePath = args[1];
    const candidateBundlePath = args[2];
    if (
      officialBundlePath === undefined ||
      candidateBundlePath === undefined ||
      args.length !== 3
    ) {
      writeError(
        'compare-archives requires an official and a candidate bundle path',
      );
      return 2;
    }
    return runCompareArchivesCommand(
      officialBundlePath,
      candidateBundlePath,
      writeOutput,
      writeError,
    );
  }
  if (args[0] === 'export-run') {
    const dir = args[1];
    const bundlePath = args[2];
    if (dir === undefined || bundlePath === undefined || args.length !== 3) {
      writeError('export-run requires a run directory and bundle path');
      return 2;
    }
    return runExportRun(dir, bundlePath, writeOutput, writeError);
  }
  if (args[0] === 'import-run') {
    const bundlePath = args[1];
    const destination = args[2];
    if (
      bundlePath === undefined ||
      destination === undefined ||
      args.length !== 3
    ) {
      writeError('import-run requires a bundle path and destination directory');
      return 2;
    }
    return runImportRun(bundlePath, destination, writeOutput, writeError);
  }
  if (args[0] === 'replay') {
    const dir = args[1];
    const diffIndex = args.indexOf('--diff');
    if (dir === undefined || dir.startsWith('--')) {
      writeError('replay requires exactly one run directory');
      return 2;
    }
    if (diffIndex >= 0) {
      const fromTick = Number(args[diffIndex + 1]);
      const toTick = Number(args[diffIndex + 2]);
      if (
        !Number.isSafeInteger(fromTick) ||
        !Number.isSafeInteger(toTick) ||
        fromTick < 0 ||
        toTick < 0
      ) {
        writeError('replay --diff requires two non-negative integer ticks');
        return 2;
      }
      if (args.length !== 5) {
        writeError('replay requires exactly one run directory');
        return 2;
      }
      return runReplayDiff(dir, fromTick, toTick, writeOutput, writeError);
    }
    const flags = args.slice(2);
    const { strict } = parseReplayOptions(
      flags.filter((flag) => flag === '--strict'),
    );
    const frames = flags.includes('--frames');
    const resume = flags.includes('--resume');
    const probe = flags.includes('--probe');
    const offsetIndex = flags.indexOf('--offset');
    const limitIndex = flags.indexOf('--limit');
    const untilDayIndex = flags.indexOf('--until-day');
    const offset =
      offsetIndex >= 0 ? Number(flags[offsetIndex + 1]) : undefined;
    const limit = limitIndex >= 0 ? Number(flags[limitIndex + 1]) : undefined;
    const untilDay =
      untilDayIndex >= 0 ? Number(flags[untilDayIndex + 1]) : undefined;
    if (
      (offsetIndex >= 0 &&
        (!Number.isSafeInteger(offset) || (offset ?? -1) < 0)) ||
      (limitIndex >= 0 &&
        (!Number.isSafeInteger(limit) || (limit ?? 0) <= 0)) ||
      (untilDayIndex >= 0 &&
        (!Number.isSafeInteger(untilDay) || (untilDay ?? 0) <= 0))
    ) {
      writeError(
        'replay --offset requires a non-negative integer; --limit/--until-day require positive integers',
      );
      return 2;
    }
    const options: {
      readonly strict?: boolean;
      readonly frames?: boolean;
      readonly resume?: boolean;
      readonly probe?: boolean;
      readonly untilDay?: number;
      readonly offset?: number;
      readonly limit?: number;
    } = {
      ...(strict ? { strict: true } : {}),
      ...(frames ? { frames: true } : {}),
      ...(resume ? { resume: true } : {}),
      ...(probe ? { probe: true } : {}),
      ...(untilDay !== undefined ? { untilDay } : {}),
      ...(offset !== undefined ? { offset } : {}),
      ...(limit !== undefined ? { limit } : {}),
    };
    if (frames && resume) {
      writeError('replay --frames and --resume cannot be combined');
      return 2;
    }
    if (probe && (frames || resume)) {
      writeError('replay --probe cannot be combined with --frames or --resume');
      return 2;
    }
    if (strict && !resume) {
      writeError('replay --strict requires --resume');
      return 2;
    }
    if ((offsetIndex >= 0 || limitIndex >= 0) && !frames) {
      writeError('replay --offset/--limit require --frames');
      return 2;
    }
    if (untilDayIndex >= 0 && !resume) {
      writeError('replay --until-day requires --resume');
      return 2;
    }
    if (frames || strict || resume || probe) {
      return runReplay(dir, writeOutput, writeError, options);
    }
    if (flags.length !== 0) {
      writeError('replay requires exactly one run directory');
      return 2;
    }
    return runReplay(dir, writeOutput, writeError);
  }
  if (args[0] === 'timeline') {
    const dir = args[1];
    if (dir === undefined || args.length !== 2) {
      writeError('timeline requires exactly one run directory');
      return 2;
    }
    return runTimeline(dir, writeOutput, writeError);
  }
  if (args[0] === 'report') {
    const dir = args[1];
    if (dir === undefined || args.length !== 2) {
      writeError('report requires exactly one run directory');
      return 2;
    }
    return runReport(dir, writeOutput, writeError);
  }
  if (args[0] === 'archive-run') {
    const dir = args[1];
    if (dir === undefined) {
      writeError('archive-run requires a directory');
      return 2;
    }
    return runArchiveRun(dir, writeOutput, writeError);
  }
  if (args[0] === 'leaderboard') {
    const seasonId = args[1];
    const rest = args.slice(2);
    const allowSmallSample = rest.includes('--allow-small-sample');
    if (
      seasonId === undefined ||
      seasonId.length === 0 ||
      rest.some((arg) => arg !== '--allow-small-sample')
    ) {
      writeError(
        'leaderboard requires exactly one season ID (optional --allow-small-sample)',
      );
      return 2;
    }
    return runLeaderboard(
      seasonId,
      environment,
      writeOutput,
      writeError,
      allowSmallSample ? { allowSmallSample: true } : {},
    );
  }
  if (args[0] === 'play') {
    return runPlayCommand(args.slice(1), writeOutput, writeError);
  }
  if (args[0] === 'models') {
    const { runModelsCli } = await import('./providers/cli.ts');
    return runModelsCli(args.slice(1), environment, writeOutput, writeError);
  }
  if (args[0] === 'season') {
    const { runSeasonCli } = await import('./season/cli.ts');
    return runSeasonCli(args.slice(1), environment, writeOutput, writeError);
  }
  if (args[0] === 'human-baseline' || args[0] === 'human_baseline') {
    const { runHumanBaselineCli } = await import('./season/cli.ts');
    return runHumanBaselineCli(
      args.slice(1),
      environment,
      writeOutput,
      writeError,
    );
  }
  if (args[0] === 'run') {
    return runRunCommand(args.slice(1), writeOutput, writeError, environment);
  }
  if (args[0] === 'validity' || args[0] === 'publish') {
    const publishing = args[0] === 'publish';
    const profileIndex = args.indexOf('--profile');
    const requestedProfile =
      profileIndex >= 0 ? args[profileIndex + 1] : undefined;
    const profile = requestedProfile === 'default' ? 'default' : 'strict';
    // `--out` persists the whole gate decision beside the artifacts it judged;
    // it is stripped before the gate parses its own arguments.
    const outIndex = args.indexOf('--out');
    const outPath = outIndex >= 0 ? args[outIndex + 1] : undefined;
    const gateArgs =
      outIndex >= 0
        ? args.filter(
            (_, index) => index !== outIndex && index !== outIndex + 1,
          )
        : args;
    try {
      const decision = await evaluatePublicationGate(
        gateArgs.slice(1),
        environment,
        profile,
      );
      if (outPath !== undefined) {
        writeFileSync(
          outPath,
          `${JSON.stringify(decision, null, 2)}\n`,
          'utf8',
        );
      }
      if (!decision.allowed) {
        writeError(
          `${publishing ? 'publish refused' : 'validity blocked'}: ${decision.reason}`,
        );
        writeOutput(JSON.stringify(decision, null, 2));
        // A refused publish is a normal refusal, not a usage error: exit 1 so
        // scripts can distinguish it from a bad invocation (exit 2).
        return 1;
      }
      writeOutput(
        JSON.stringify(
          publishing
            ? {
                ...decision,
                emitted: false,
                note: 'publication approved; no artifact emitted by this dry-run CLI',
              }
            : decision,
          null,
          2,
        ),
      );
      return 0;
    } catch (error) {
      writeError(
        `validity evidence error: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 2;
    }
  }

  if (args[0] !== 'smoke') {
    writeError(`Unknown command: ${args[0]}`);
    writeError('Run "farmbench --help" for usage.');
    return 2;
  }

  return runSmokeCommand(args.slice(1), writeOutput, writeError, environment);
}

if (import.meta.main) {
  process.exitCode = await runCli(process.argv.slice(2));
}
