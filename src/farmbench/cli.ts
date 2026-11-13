/** Implements the farmbench command-line interface for running, inspecting, and managing benchmarks. */
import { loadCatalogBundle } from './catalog/loader.ts';
import { canonicalStringify } from './core/canonical.ts';
import { advancePhase, initialClock } from './engine/clock.ts';
import { summarizeRecordedEvents } from './engine/events.ts';
import { createLogger } from './logging.ts';
import {
  exportRunBundle,
  importRunBundle,
  verifyRunArchiveManifest,
  verifyRunBundle,
  writeRunArchiveManifest,
} from './persistence/archive.ts';
import {
  verifyRunManifest,
  writeRunManifest,
} from './persistence/run-manifest.ts';
import {
  type ObservabilityLevel,
  parseObservabilityLevel,
} from './runner/observability.ts';
import {
  type PerturbationProfileId,
  parsePerturbationProfile,
} from './runner/perturbation.ts';
import {
  buildFullReplayTimeline,
  cursorFrame,
  diffFrames,
  formatFrameDiff,
  openReplayCursor,
  seekCursor,
} from './runner/replay-cursor.ts';
import { buildRunReport, exportLeaderboard } from './runner/results.ts';
import {
  applyRunProvenanceToState,
  hasExplicitRunProvenance,
  mergeRunProvenance,
} from './runner/run-provenance.ts';
import type { TranscriptTimelineEntry } from './runner/timeline.ts';
import {
  type FarmBenchEnvironment,
  type FarmBenchSettings,
  loadSettings,
} from './settings.ts';
import { VERSION } from './version.ts';

const HELP = `FarmBench ${VERSION}

Usage:
 farmbench --help
 farmbench --version
 farmbench smoke [--seed <value>]
 farmbench run [--seed <value>] [--driver <noop_loop|scripted_farm_year>] [--years <count>]
 [--observability <full|noisy|delayed|missing>]
 [--perturbation <baseline|reworded|renamed|reordered|units>]
 [--execution-path <direct|dispatcher>]
 [--ruleset <standard|realism_v1>] [--cellM <1|5|10>]
 [--livestock-detail <herd|cohort|individual>]
 farmbench catalog check
 farmbench leaderboard <season-id>
 farmbench archive-run <dir>
 farmbench export-run <dir> <bundle.tar.gz>
 farmbench import-run <bundle.tar.gz> <destination>
  farmbench replay <dir> [--diff <tickA> <tickB>]
  farmbench report <dir>
  farmbench timeline <dir>
 farmbench verify-run <dir>
 farmbench verify-bundle <bundle.tar.gz>
 farmbench play [--seed <value>] [--commands <json> | --script <file>]
 farmbench models [--provider <all|mock|openrouter|ollama>] [--model <id>]
 farmbench season [--season <id>] [--provider <mock|scripted|openrouter|ollama>] [--model <key>]... [--seed <seed>]... [--runs <n>] [--days <n>] [--report <path>]
 farmbench human-baseline <capture|report|scenarios> [...]

Commands:
 smoke Run a deterministic one-day clock/CLI smoke test (not a scored simulation)
 run Run deterministic no-op or scripted farm years (not an AI evaluation)
 play Open the human play loop or replay a command script
 models List configured provider models and preflight state without running a season
 season Run a committed model season, then write its manifest and report
 human-baseline Capture, summarise or list human curriculum baselines separately
 catalog check Load and validate all catalogs, then print counts and the content hash
 leaderboard Rebuild and print a schema-validated season leaderboard
 archive-run Score-finalized run, then write state and checksum manifests
 export-run Export a checksum-verified run as a gzip-compressed tar bundle
 import-run Verify and import a run bundle into a new directory
  replay Display saved run metadata, score, and chronological day logs (--diff prints a state diff between two ticks)
 timeline Regenerate a chronological timeline from saved day logs and events
 report Regenerate a minimal report from a saved run score
 verify-run Verify the state manifest and archive file checksums
 verify-bundle Verify a portable run bundle without extracting it
`;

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
    return runVerifyBundle(bundlePath, writeOutput, writeError);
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
    if (args.length !== 2) {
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
    if (seasonId === undefined || seasonId.length === 0 || args.length !== 2) {
      writeError('leaderboard requires exactly one season ID');
      return 2;
    }
    return runLeaderboard(seasonId, environment, writeOutput, writeError);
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
    const options = parseRunOptions(args.slice(1), writeError);
    if (options === null) return 2;
    try {
      const settings = loadSettings(environment);
      const observability = options.observability ?? settings.observability;
      const perturbation = options.perturbation ?? settings.perturbation;
      const labels = {
        ...(observability === undefined
          ? {}
          : { observabilityLevel: observability }),
        ...(perturbation === undefined
          ? {}
          : { perturbationProfile: perturbation }),
      };
      const provenance = hasExplicitRunProvenance(labels)
        ? mergeRunProvenance(undefined, labels)
        : undefined;
      const { parseRulesetId, parseSpatialCellM, parseLivestockDetail } =
        await import('./engine/run-config.ts');
      const rulesetId =
        options.ruleset === undefined
          ? undefined
          : parseRulesetId(options.ruleset);
      const spatial =
        options.cellM === undefined
          ? undefined
          : { cellM: parseSpatialCellM(options.cellM) };
      const livestockDetail =
        options.livestockDetail === undefined
          ? undefined
          : parseLivestockDetail(options.livestockDetail);
      const result =
        options.driver === 'scripted_farm_year'
          ? await (await import('./runner/scripted.ts')).runScriptedFarmYears(
              options.seed,
              options.years,
              options.executionPath,
              undefined,
              {
                ...(observability === undefined ? {} : { observability }),
                ...(rulesetId === undefined ? {} : { rulesetId }),
                ...(spatial === undefined ? {} : { spatial }),
                ...(livestockDetail === undefined ? {} : { livestockDetail }),
                ...(provenance === undefined
                  ? {}
                  : {
                      transformState: (state) =>
                        applyRunProvenanceToState(state, provenance),
                    }),
              },
            )
          : await (
              await import('./runner/dispatcher-scripted.ts')
            ).runDispatcherNoopYears(options.seed, options.years, {
              ...(observability === undefined ? {} : { observability }),
              ...(perturbation === undefined ? {} : { perturbation }),
              executionPath: options.executionPath,
              ...(rulesetId === undefined ? {} : { rulesetId }),
              ...(spatial === undefined ? {} : { spatial }),
              ...(livestockDetail === undefined ? {} : { livestockDetail }),
            });
      writeOutput(
        JSON.stringify(
          provenance === undefined
            ? result
            : { ...result, runConfig: provenance },
          null,
          2,
        ),
      );
      return 0;
    } catch (error) {
      writeError(error instanceof Error ? error.message : 'Farm run failed.');
      return 1;
    }
  }

  if (args[0] !== 'smoke') {
    writeError(`Unknown command: ${args[0]}`);
    writeError('Run "farmbench --help" for usage.');
    return 2;
  }

  const seed = parseSeed(args.slice(1), writeError);
  if (seed === null) {
    return 2;
  }

  let settings: FarmBenchSettings;
  try {
    settings = loadSettings(environment);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid FarmBench settings.',
    );
    return 2;
  }
  const logger = createLogger({
    level: settings.logLevel,
    secrets:
      settings.openRouterApiKey === undefined
        ? []
        : [settings.openRouterApiKey],
    writeLine: writeError,
  });

  let clock = initialClock();
  for (let phaseEnd = 0; phaseEnd < 4; phaseEnd += 1) {
    clock = advancePhase(clock);
  }

  logger.log('info', 'smoke_completed', { run_id: 'smoke' });
  const result = {
    kind: 'm0_noop_clock_smoke',
    seed,
    phasesAdvanced: 4,
    finalClock: clock,
    notice:
      'This smoke test does not run farm mechanics and is not a scored benchmark run.',
  };
  const hasher = new Bun.CryptoHasher('sha256');
  hasher.update(canonicalStringify(result));
  writeOutput(
    JSON.stringify({ ...result, stateHash: hasher.digest('hex') }, null, 2),
  );
  return 0;
}

/** Handles catalog subcommands and reports load failures without throwing. */
async function runCatalogCommand(
  args: string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.length !== 1 || args[0] !== 'check') {
    writeError('Usage: farmbench catalog check');
    return 2;
  }

  try {
    const bundle = await loadCatalogBundle();
    const productCategories = new Set(
      bundle.products.products.map((product) => product.category),
    );
    writeOutput(
      JSON.stringify(
        {
          kind: 'catalog_check',
          schemaVersion: 1,
          counts: {
            calendarCheckpoints: bundle.calendar.checkpoints.length,
            crops: bundle.crops.crops.length,
            productCategories: productCategories.size,
            products: bundle.products.products.length,
            priceIndices: bundle.products.price_indices.length,
            supplierPolicies: bundle.products.supplier_policies.length,
            unpricedRequirements: bundle.products.unpriced_requirements.length,
            machines: bundle.equipment.machines.length,
            startingFleet: bundle.equipment.starting_fleet.length,
            parcels: bundle.parcels.parcels.length,
            animals: bundle.animals.animals.length,
            marketChannels: bundle.markets.channels.length,
            grainHandlingProfiles: bundle.grainHandling.profiles.length,
          },
          catalogHash: bundle.hash,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Catalog check failed.',
    );
    return 1;
  }
}

/** Validates smoke-command seed arguments without silently accepting unknown options. */
function parseSeed(
  args: string[],
  writeError: (text: string) => void,
): string | null {
  let seed = '1';
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument !== '--seed') {
      writeError(`Unknown smoke option: ${argument}`);
      return null;
    }
    const value = args[index + 1];
    if (
      value === undefined ||
      value.startsWith('--') ||
      value.length === 0 ||
      value.length > 128
    ) {
      writeError(
        '--seed requires a non-empty value of at most 128 characters.',
      );
      return null;
    }
    seed = value;
    index += 1;
  }
  return seed;
}

/** Parses the run command's seed and explicitly supported local drivers. */
function parseRunOptions(
  args: string[],
  writeError: (text: string) => void,
): {
  readonly seed: string;
  readonly driver: 'noop_loop' | 'scripted_farm_year';
  readonly years: number;
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
  readonly executionPath: 'direct' | 'dispatcher';
  readonly ruleset?: string;
  readonly cellM?: string;
  readonly livestockDetail?: string;
} | null {
  let seed = '1';
  let driver: 'noop_loop' | 'scripted_farm_year' = 'noop_loop';
  let years = 1;
  let observability: ObservabilityLevel | undefined;
  let perturbation: PerturbationProfileId | undefined;
  let executionPath: 'direct' | 'dispatcher' = 'dispatcher';
  let ruleset: string | undefined;
  let cellM: string | undefined;
  let livestockDetail: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (
      argument !== '--seed' &&
      argument !== '--driver' &&
      argument !== '--years' &&
      argument !== '--observability' &&
      argument !== '--perturbation' &&
      argument !== '--execution-path' &&
      argument !== '--ruleset' &&
      argument !== '--cellM' &&
      argument !== '--livestock-detail'
    ) {
      writeError(`Unknown run option: ${argument}`);
      return null;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--') || value.length === 0) {
      writeError(`${argument} requires a value.`);
      return null;
    }
    if (argument === '--seed') {
      if (value.length > 128) {
        writeError('--seed requires a value of at most 128 characters.');
        return null;
      }
      seed = value;
    } else if (argument === '--driver') {
      if (value !== 'noop_loop' && value !== 'scripted_farm_year') {
        writeError(
          '--driver must be either "noop_loop" or "scripted_farm_year".',
        );
        return null;
      }
      driver = value;
    } else if (argument === '--observability') {
      try {
        observability = parseObservabilityLevel(value);
      } catch {
        writeError(
          '--observability must be one of full, noisy, delayed, missing.',
        );
        return null;
      }
    } else if (argument === '--perturbation') {
      try {
        perturbation = parsePerturbationProfile(value);
      } catch {
        writeError(
          '--perturbation must be one of baseline, reworded, renamed, reordered, units.',
        );
        return null;
      }
    } else if (argument === '--execution-path') {
      if (value !== 'direct' && value !== 'dispatcher') {
        writeError('--execution-path must be either "direct" or "dispatcher".');
        return null;
      }
      executionPath = value;
    } else if (argument === '--ruleset') {
      if (value !== 'standard' && value !== 'realism_v1') {
        writeError('--ruleset must be either "standard" or "realism_v1".');
        return null;
      }
      ruleset = value;
    } else if (argument === '--cellM') {
      if (value !== '1' && value !== '5' && value !== '10') {
        writeError('--cellM must be one of 1, 5, 10.');
        return null;
      }
      cellM = value;
    } else if (argument === '--livestock-detail') {
      if (value !== 'herd' && value !== 'cohort' && value !== 'individual') {
        writeError(
          '--livestock-detail must be one of herd, cohort, individual.',
        );
        return null;
      }
      livestockDetail = value;
    } else if (/^[0-9]+$/.test(value)) {
      years = Number(value);
      if (!Number.isSafeInteger(years) || years < 1) {
        writeError('--years must be a positive safe integer.');
        return null;
      }
    } else {
      writeError('--years must be a positive safe integer.');
      return null;
    }
    index += 1;
  }
  return {
    seed,
    driver,
    years,
    ...(observability === undefined ? {} : { observability }),
    ...(perturbation === undefined ? {} : { perturbation }),
    executionPath,
    ...(ruleset === undefined ? {} : { ruleset }),
    ...(cellM === undefined ? {} : { cellM }),
    ...(livestockDetail === undefined ? {} : { livestockDetail }),
  };
}

if (import.meta.main) {
  process.exitCode = await runCli(process.argv.slice(2));
}

/** Runs the human play loop or a non-interactive command script. */
async function runPlayCommand(
  args: string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  let seed = 'play';
  let inlineCommands: string[] | undefined;
  let scriptPath: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') {
      const { PLAY_HELP } = await import('./runner/play.ts');
      writeOutput(PLAY_HELP);
      return 0;
    }
    if (
      argument !== '--seed' &&
      argument !== '--commands' &&
      argument !== '--script'
    ) {
      writeError(`Unknown play option: ${argument}`);
      return 2;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--') || value.length === 0) {
      writeError(`${argument} requires a value.`);
      return 2;
    }
    if (argument === '--seed') {
      seed = value;
    } else if (argument === '--commands') {
      const parsed = parsePlayCommandList(value, writeError);
      if (parsed === null) return 2;
      inlineCommands = parsed;
    } else {
      scriptPath = value;
    }
    index += 1;
  }
  const { runPlayCli } = await import('./runner/play.ts');
  let commands = inlineCommands;
  if (scriptPath !== undefined) {
    if (commands !== undefined) {
      writeError('play accepts either --commands or --script, not both.');
      return 2;
    }
    try {
      const { readFile } = await import('node:fs/promises');
      commands = (await readFile(scriptPath, 'utf8'))
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('#'));
    } catch (error) {
      writeError(
        error instanceof Error ? error.message : `Could not read ${scriptPath}`,
      );
      return 2;
    }
  }
  if (commands !== undefined) {
    const result = await runPlayCli({
      seed,
      input: commands,
      write: writeOutput,
    });
    return result.exitCode;
  }
  if (process.stdin.isTTY !== true) {
    writeError(
      'play requires a TTY; use --commands <json> or --script <file> for non-interactive runs.',
    );
    return 2;
  }
  const { createInterface } = await import('node:readline/promises');
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  async function* lines(): AsyncGenerator<string> {
    try {
      while (true) {
        const line = await readline.question('farmbench> ');
        yield line;
      }
    } finally {
      readline.close();
    }
  }
  const result = await runPlayCli({
    seed,
    input: lines(),
    write: writeOutput,
  });
  return result.exitCode;
}

/** Parses a JSON array of play command strings. */
function parsePlayCommandList(
  value: string,
  writeError: (text: string) => void,
): string[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    writeError('--commands must be a JSON array of play command strings.');
    return null;
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.every((line) => typeof line === 'string')
  ) {
    writeError('--commands must be a JSON array of play command strings.');
    return null;
  }
  return parsed;
}

/** Verifies a saved run by checking its manifest and archived data for consistency. */
async function runVerifyRun(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const { openRunStore } = await import('./persistence/run-store.ts');
  const { loadCatalogBundle } = await import('./catalog/loader.ts');
  const catalog = await loadCatalogBundle();
  const store = openRunStore(`${dir}/run.sqlite`);
  let closed = false;
  try {
    const runIds = store.listRunIds();
    if (runIds.length !== 1) {
      writeError(
        runIds.length === 0
          ? 'No run found.'
          : 'verify-run expects a directory containing exactly one run.',
      );
      return 1;
    }
    const runId = runIds[0];
    if (runId === undefined) {
      throw new Error('run ID listing returned an invalid empty result');
    }
    const run = store.readRun(runId);
    if (run === null) {
      writeError('Run has no readable state snapshot.');
      return 1;
    }
    const manifestOk = await verifyRunManifest(
      dir,
      runId,
      run.state,
      catalog.hash,
    );
    store.close();
    closed = true;
    const archiveOk = await verifyRunArchiveManifest(dir, runId);
    if (!manifestOk || !archiveOk) {
      writeError('Run archive or state manifest verification failed.');
      return 1;
    }
    writeOutput(
      JSON.stringify(
        { kind: 'verify_run', ok: true, runId, archiveVerified: true },
        null,
        2,
      ),
    );
    return 0;
  } finally {
    if (!closed) store.close();
  }
}

/** Verifies a portable run bundle from saved checksums without extracting it. */
async function runVerifyBundle(
  bundlePath: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const archive = await verifyRunBundle(bundlePath);
    writeOutput(
      JSON.stringify(
        {
          kind: 'verify_bundle',
          ok: true,
          runId: archive.runId,
          files: archive.entries.length,
          rootHash: archive.rootHash,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Bundle verification failed.',
    );
    return 1;
  }
}

/** Loads and displays scored runs for the requested season. */
async function runLeaderboard(
  seasonId: string,
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const settings = loadSettings(environment);
    const leaderboard = await exportLeaderboard(settings.dataDir, seasonId);
    writeOutput(JSON.stringify(leaderboard, null, 2));
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Leaderboard export failed.',
    );
    return 1;
  }
}

/** Creates an archive bundle for the selected completed run. */
async function runArchiveRun(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const { openRunStore } = await import('./persistence/run-store.ts');
  const store = openRunStore(`${dir}/run.sqlite`);
  let closed = false;
  try {
    const runIds = store.listRunIds();
    if (runIds.length !== 1) {
      writeError(
        runIds.length === 0
          ? 'No run found.'
          : 'archive-run expects a directory containing exactly one run.',
      );
      return 1;
    }

    const runId = runIds[0];
    if (runId === undefined) {
      throw new Error('run ID listing returned an invalid empty result');
    }
    const run = store.readRun(runId);
    if (run === null) {
      writeError('Run has no readable state snapshot.');
      return 1;
    }
    if (run.meta.status === 'running' || store.readRunScore(runId) === null) {
      writeError('Only score-finalized runs can be archived.');
      return 1;
    }
    store.close();
    closed = true;
    await writeRunManifest(dir, runId, run.state, run.meta.catalogHash);
    const archive = await writeRunArchiveManifest(dir, runId);
    writeOutput(
      JSON.stringify(
        {
          kind: 'archive_run',
          runId,
          entries: archive.entries.length,
          rootHash: archive.rootHash,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Run archive creation failed.',
    );
    return 1;
  } finally {
    if (!closed) store.close();
  }
}

/** Exports a saved run to a portable archive file. */
async function runExportRun(
  dir: string,
  bundlePath: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const archive = await exportRunBundle(dir, bundlePath);
    writeOutput(
      JSON.stringify(
        {
          kind: 'export_run',
          runId: archive.runId,
          entries: archive.entries.length,
          rootHash: archive.rootHash,
          bundlePath,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Run bundle export failed.',
    );
    return 1;
  }
}

/** Imports a portable run archive into the local run store. */
async function runImportRun(
  bundlePath: string,
  destination: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const archive = await importRunBundle(bundlePath, destination);
    writeOutput(
      JSON.stringify(
        {
          kind: 'import_run',
          runId: archive.runId,
          entries: archive.entries.length,
          rootHash: archive.rootHash,
          destination,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Run bundle import failed.',
    );
    return 1;
  }
}

/** Replays a saved run and checks the regenerated state against its recorded result. */
async function runTimeline(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const { openRunStore } = await import('./persistence/run-store.ts');
  const store = openRunStore(`${dir}/run.sqlite`, { readonly: true });
  let closed = false;
  try {
    const runIds = store.listRunIds();
    if (runIds.length !== 1) {
      writeError(
        runIds.length === 0
          ? 'No run found.'
          : 'timeline expects a directory containing exactly one run.',
      );
      return 1;
    }
    const runId = runIds[0];
    if (runId === undefined) {
      throw new Error('run ID listing returned an invalid empty result');
    }
    const run = store.readRun(runId);
    const dayLogs = store.listDayLogs(runId).map((entry) => ({
      day: entry.day,
      phase: entry.phase,
      tick: entry.tick,
      payload: JSON.parse(entry.payload),
    }));
    store.close();
    closed = true;
    const events = run?.state.events ?? [];
    // Transcript plumbing: an optional transcript.json beside the run feeds
    // the chronological timeline; event summaries use summarizeRecordedEvents.
    const transcriptPath = `${dir}/transcript.json`;
    let transcriptEntries: readonly TranscriptTimelineEntry[] = [];
    try {
      const raw = await Bun.file(transcriptPath).json();
      if (Array.isArray(raw)) {
        transcriptEntries = raw as TranscriptTimelineEntry[];
      }
    } catch {
      transcriptEntries = [];
    }
    const timeline = buildFullReplayTimeline({
      dayLogs,
      events,
      transcript: transcriptEntries,
    });
    const eventSummaries = summarizeRecordedEvents(events);
    writeOutput(
      JSON.stringify(
        {
          kind: 'run_timeline',
          schemaVersion: 1,
          runId,
          timeline,
          eventSummaries,
          ...(transcriptEntries.length === 0
            ? {}
            : { transcriptPath, transcriptRounds: transcriptEntries.length }),
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'Run timeline failed.');
    return 1;
  } finally {
    if (!closed) store.close();
  }
}

/** Run report. */
async function runReport(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const { openRunStore } = await import('./persistence/run-store.ts');
  const store = openRunStore(`${dir}/run.sqlite`, { readonly: true });
  let closed = false;
  try {
    const runIds = store.listRunIds();
    if (runIds.length !== 1) {
      writeError(
        runIds.length === 0
          ? 'No run found.'
          : 'report expects a directory containing exactly one run.',
      );
      return 1;
    }
    const runId = runIds[0];
    if (runId === undefined) {
      throw new Error('run ID listing returned an invalid empty result');
    }
    const score = store.readRunScore(runId);
    const run = store.readRun(runId);
    store.close();
    closed = true;
    if (score === null) {
      writeError('Run has no readable score.');
      return 1;
    }
    const archivePath = `${dir}/archive.json`;
    const transcriptPath = `${dir}/transcript.json`;
    const exploitEvidence = (run?.state.evidence?.exploitEvidence ?? []).map(
      (entry) => ({
        code: entry.code,
        detail: entry.detail,
        yearIndex: entry.yearIndex,
        day: entry.day,
      }),
    );
    const report = buildRunReport(
      {
        schemaVersion: 1,
        seasonId: 'local',
        runId,
        provider: 'local',
        modelKey: 'local',
        score,
      },
      {
        archivePath,
        transcriptPath,
        ...(exploitEvidence.length === 0 ? {} : { exploitEvidence }),
      },
    );
    writeOutput(JSON.stringify(report, null, 2));
    return 0;
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'Run report failed.');
    return 1;
  } finally {
    if (!closed) store.close();
  }
}

/** Replays the state diff between two ticks without re-executing the run. */
async function runReplayDiff(
  dir: string,
  fromTick: number,
  toTick: number,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const { openRunStore } = await import('./persistence/run-store.ts');
  const store = openRunStore(`${dir}/run.sqlite`, { readonly: true });
  let closed = false;
  try {
    const runIds = store.listRunIds();
    if (runIds.length !== 1) {
      writeError(
        runIds.length === 0
          ? 'No run found.'
          : 'replay expects a directory containing exactly one run.',
      );
      return 1;
    }
    const runId = runIds[0];
    if (runId === undefined) {
      throw new Error('run ID listing returned an invalid empty result');
    }
    const cursor = openReplayCursor(store, runId);
    const from = cursorFrame(seekCursor(cursor, fromTick));
    const to = cursorFrame(seekCursor(cursor, toTick));
    const diff = diffFrames(from, to);
    store.close();
    closed = true;
    writeOutput(
      JSON.stringify(
        {
          kind: 'run_state_diff',
          schemaVersion: 1,
          runId,
          fromTick: diff.fromTick,
          toTick: diff.toTick,
          cashDeltaCents: diff.cashDeltaCents,
          addedPostingIds: diff.addedPostingIds,
          removedPostingIds: diff.removedPostingIds,
          addedEventIds: diff.addedEventIds,
          removedEventIds: diff.removedEventIds,
          addedNoticeIds: diff.addedNoticeIds,
          removedNoticeIds: diff.removedNoticeIds,
          rendered: formatFrameDiff(diff),
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Run state diff failed.',
    );
    return 1;
  } finally {
    if (!closed) store.close();
  }
}

/** Run replay. */
async function runReplay(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const { openRunStore } = await import('./persistence/run-store.ts');
  const store = openRunStore(`${dir}/run.sqlite`, { readonly: true });
  let closed = false;
  try {
    const runIds = store.listRunIds();
    if (runIds.length !== 1) {
      writeError(
        runIds.length === 0
          ? 'No run found.'
          : 'replay expects a directory containing exactly one run.',
      );
      return 1;
    }
    const runId = runIds[0];
    if (runId === undefined) {
      throw new Error('run ID listing returned an invalid empty result');
    }
    const run = store.readRun(runId);
    if (run === null) {
      writeError('Run has no readable state snapshot.');
      return 1;
    }
    const dayLogs = store.listDayLogs(runId).map((entry) => ({
      day: entry.day,
      phase: entry.phase,
      tick: entry.tick,
      payload: JSON.parse(entry.payload),
    }));
    const snapshots = store.listSnapshots(runId);
    const score = store.readRunScore(runId);
    store.close();
    closed = true;
    writeOutput(
      JSON.stringify(
        {
          kind: 'run_replay',
          schemaVersion: 1,
          runId,
          status: run.meta.status,
          createdAt: run.meta.createdAt,
          catalogHash: run.meta.catalogHash,
          score,
          dayLogs,
          snapshots,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'Run replay failed.');
    return 1;
  } finally {
    if (!closed) store.close();
  }
}
