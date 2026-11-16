/** Runs a deterministic one-day clock/CLI smoke test (not a scored simulation). */
import { canonicalStringify, sha256HexUtf8 } from '../../core/canonical.ts';
import { advancePhase, initialClock } from '../../engine/clock.ts';
import { createLogger } from '../../logging.ts';
import {
  type FarmBenchEnvironment,
  type FarmBenchSettings,
  loadSettings,
} from '../../settings.ts';
import { type CliFlagSpec, parseCliOptions } from '../args.ts';

/** Smoke-test seed flag; keeps the historical non-empty error message. */
const SMOKE_SEED_SPEC: CliFlagSpec = {
  flag: '--seed',
  key: 'seed',
  parse: (value) => {
    if (value.length === 0 || value.length > 128) {
      throw new TypeError(
        '--seed requires a non-empty value of at most 128 characters.',
      );
    }
    return value;
  },
  missingMessage:
    '--seed requires a non-empty value of at most 128 characters.',
};

// @lat: [[cli-commands#CLI commands#Catalog and smoke]]
/** Runs a deterministic one-day clock/CLI smoke test (not a scored simulation). */
export async function runSmokeCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
  environment: FarmBenchEnvironment = process.env,
): Promise<number> {
  let seed = '1';
  try {
    const parsed = parseCliOptions(args, 'smoke', [SMOKE_SEED_SPEC]);
    seed = (parsed['seed'] as string | undefined) ?? '1';
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid smoke options.',
    );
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
  const stateHash = sha256HexUtf8(canonicalStringify(result));
  writeOutput(JSON.stringify({ ...result, stateHash }, null, 2));
  return 0;
}
