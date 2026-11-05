import { loadCatalogBundle } from './catalog/loader.ts';
import { canonicalStringify } from './core/canonical.ts';
import { advancePhase, initialClock } from './engine/clock.ts';
import { createLogger } from './logging.ts';
import {
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
} from './persistence/archive.ts';
import {
  verifyRunManifest,
  writeRunManifest,
} from './persistence/run-manifest.ts';
import { type FarmBenchSettings, loadSettings } from './settings.ts';
import { VERSION } from './version.ts';

const HELP = `FarmBench ${VERSION}

Usage:
  farmbench --help
  farmbench --version
  farmbench smoke [--seed <value>]
  farmbench run [--seed <value>]
  farmbench catalog check
  farmbench archive-run <dir>
  farmbench verify-run <dir>

Commands:
  smoke           Run a deterministic one-day clock/CLI smoke test (not a scored simulation)
  run             Advance a deterministic no-op year (not an AI evaluation)
  catalog check   Load and validate all catalogs, then print counts and the content hash
  archive-run     Score-finalized run, then write state and checksum manifests
  verify-run      Verify the state manifest and archive file checksums
`;

/** Routes supported CLI commands while keeping output and errors injectable for tests. */
export async function runCli(
  args: string[],
  writeOutput: (text: string) => void = console.log,
  writeError: (text: string) => void = console.error,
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
  if (args[0] === 'archive-run') {
    const dir = args[1];
    if (dir === undefined) {
      writeError('archive-run requires a directory');
      return 2;
    }
    return runArchiveRun(dir, writeOutput, writeError);
  }
  if (args[0] === 'run') {
    const seed = parseSeed(args.slice(1), writeError);
    if (seed === null) return 2;
    const { runDispatcherNoopYear } = await import(
      './runner/dispatcher-scripted.ts'
    );
    const result = await runDispatcherNoopYear(seed);
    writeOutput(JSON.stringify(result, null, 2));
    return 0;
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
    settings = loadSettings();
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

if (import.meta.main) {
  process.exitCode = await runCli(process.argv.slice(2));
}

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
