import { loadCatalogBundle } from './catalog/loader.ts';
import { canonicalStringify } from './core/canonical.ts';
import { advancePhase, initialClock } from './engine/clock.ts';
import { createLogger } from './logging.ts';
import { type FarmBenchSettings, loadSettings } from './settings.ts';
import { VERSION } from './version.ts';

const HELP = `FarmBench ${VERSION}

Usage:
  farmbench --help
  farmbench --version
  farmbench smoke [--seed <value>]
  farmbench catalog check

Commands:
  smoke           Run a deterministic one-day clock/CLI smoke test (not a scored simulation)
  catalog check   Load and validate all catalogs, then print counts and the content hash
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
