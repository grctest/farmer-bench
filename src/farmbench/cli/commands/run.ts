/** Runs deterministic farm years, or delegates `--driver ai` to a model season. */

import { sha256HexUtf8 } from '../../core/canonical.ts';
import { clockAtTick } from '../../engine/clock.ts';
import type { RunConfigSelection } from '../../engine/run-config.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { createLogger } from '../../logging.ts';
import { isStance, STANCES } from '../../runner/stance.ts';
import {
  type FarmBenchEnvironment,
  loadSettings,
  providerSecrets,
  resolveSeed,
} from '../../settings.ts';
import {
  enumFlag,
  intFlag,
  parseCliOptions,
  RUN_STRICT_SPECS,
  stringFlag,
} from '../args.ts';

/** Run-command flag specs; values bind to their own flag by construction. */
const RUN_SPECS = [
  stringFlag(
    '--seed',
    'seed',
    128,
    '--seed requires a value of at most 128 characters.',
  ),
  enumFlag(
    '--driver',
    'driver',
    ['noop_loop', 'scripted_farm_year', 'scripted_provider', 'ai'],
    '--driver must be "noop_loop", "scripted_farm_year", "scripted_provider" or "ai".',
  ),
  stringFlag(
    '--provider',
    'provider',
    64,
    '--provider requires a value of at most 64 characters.',
  ),
  stringFlag(
    '--model',
    'model',
    128,
    '--model requires a value of at most 128 characters.',
  ),
  stringFlag(
    '--season',
    'seasonId',
    256,
    '--season requires a value of at most 256 characters.',
  ),
  intFlag('--years', 'years', 1, 100),
  intFlag('--horizon-days', 'horizonDays', 1, 365),
  enumFlag(
    '--observability',
    'observability',
    ['full', 'noisy', 'delayed', 'missing'],
    '--observability must be one of full, noisy, delayed, missing.',
  ),
  enumFlag(
    '--perturbation',
    'perturbation',
    ['baseline', 'reworded', 'renamed', 'reordered', 'units'],
    '--perturbation must be one of baseline, reworded, renamed, reordered, units.',
  ),
  enumFlag(
    '--session-span',
    'sessionSpanDays',
    ['1', '7', '30', '90', '365'],
    '--session-span must be one of 1, 7, 30, 90, 365.',
  ),
  enumFlag(
    '--execution-path',
    'executionPath',
    ['direct', 'dispatcher'],
    '--execution-path must be either "direct" or "dispatcher".',
  ),
  {
    flag: '--stance',
    key: 'stance',
    parse: (value) => {
      if (!isStance(value)) {
        throw new TypeError(`--stance must be one of ${STANCES.join(', ')}.`);
      }
      return value;
    },
  },
  ...RUN_STRICT_SPECS,
];

type StrictRunFlags = Pick<
  RunConfigSelection,
  | 'sprayStandingPricingEnabled'
  | 'strictLODEnforcementEnabled'
  | 'shardParityCheckEnabled'
  | 'variableRegimeEnabled'
>;

/** Deterministic run id for a scored CLI driver invocation. */
function scoredRunId(driver: string, seed: string): string {
  const label = `${driver}-${seed}`
    .replace(/[^A-Za-z0-9_-]/g, '-')
    .slice(0, 80);
  return `${label}-${sha256HexUtf8(`${driver}\0${seed}`).slice(0, 8)}`;
}

/**
 * Persists a scored run through the normal run-store/manifest/archive path.
 *
 * This is a side effect only: the CLI result envelope printed by `runRunCommand`
 * is never modified, and a storage failure cannot change the run's exit status.
 */
async function persistScoredRun(
  driver: string,
  seed: string,
  result: {
    readonly ticks: number;
    readonly score?: import('../../engine/scoring.ts').FarmScoreBreakdown;
    readonly finalState?: FarmState;
  },
  strictFlags: StrictRunFlags,
  observability:
    | import('../../runner/observability.ts').ObservabilityLevel
    | undefined,
  environment: FarmBenchEnvironment,
  horizonDays?: number,
  seasonId?: string,
): Promise<void> {
  const settings = loadSettings(environment);
  const { createRun } = await import('../../engine/facade.ts');
  const { createManagedRun } = await import('../../persistence/run-manager.ts');
  const { writeRunManifest } = await import(
    '../../persistence/run-manifest.ts'
  );
  const { writeRunArchiveManifest } = await import(
    '../../persistence/archive.ts'
  );
  const opening = await createRun({
    seed,
    ...strictFlags,
    ...(settings.validateAlways ? { validateAlways: true } : {}),
  });
  const runId = scoredRunId(driver, seed);
  const opened = await createManagedRun(
    { dataDir: settings.dataDir },
    {
      provider: 'scripted',
      modelKey: 'local',
      runId,
      seed,
      catalogHash: opening.catalogHash,
      state: opening.state,
      catalog: opening.catalog,
    },
  );
  try {
    opened.store.writeSnapshot(
      runId,
      opening.state,
      undefined,
      opening.catalog,
    );
    const terminalClock = clockAtTick(result.ticks);
    const terminalState = result.finalState ?? {
      ...opening.state,
      clock: terminalClock,
    };
    opened.store.commitPhase(
      runId,
      terminalClock.day,
      terminalClock.phase,
      result.ticks,
      { kind: 'scored_run_completion' },
      terminalState,
      undefined,
      undefined,
      opening.catalog,
    );
    if (result.score !== undefined) {
      opened.store.scoreRunAtStop(runId, result.score.outcome);
    }
    await writeRunManifest(
      opened.directory,
      runId,
      terminalState,
      opening.catalogHash,
      observability === undefined
        ? horizonDays === undefined
          ? {}
          : { horizonDays }
        : {
            provenance: (
              await import('../../runner/run-provenance.ts')
            ).mergeRunProvenance(terminalState.runConfig, {
              observabilityLevel: observability,
            }),
            ...(horizonDays === undefined ? {} : { horizonDays }),
          },
    );
    await writeRunArchiveManifest(opened.directory, runId);
    // The deterministic driver must produce the same artifact shape as a
    // model attempt: a sealed score card carrying the scoring policy identity.
    if (
      result.score !== undefined &&
      (result.score.outcome === 'completed' ||
        result.score.outcome === 'bankrupt')
    ) {
      const { finishManagedRun } = await import(
        '../../persistence/run-manager.ts'
      );
      const { buildResultProvenance } = await import(
        '../../runner/results.ts'
      );
      const { stateHash } = await import('../../engine/facade.ts');
      const { canonicalHash } = await import('../../core/canonical.ts');
      const { SCORING_POLICY_HASH } = await import(
        '../../engine/scoring.ts'
      );
      const { ENGINE_VERSION } = await import('../../version.ts');
      const season = seasonId ?? `deterministic-${driver}`;
      const provenance = buildResultProvenance({
        rulesHash: canonicalHash(terminalState.runConfig ?? {}),
        catalogHash: opening.catalogHash,
        scoringHash: SCORING_POLICY_HASH,
        engineBuildHash: ENGINE_VERSION,
        cliRunnerIdentity: `farmbench ${ENGINE_VERSION}`,
        provider: 'scripted',
        modelKey: 'local',
        modelSettings: { driver, seedSource: 'cli' },
        horizonDays:
          horizonDays ?? Math.max(1, Math.ceil(Math.max(1, result.ticks) / 4)),
        seasonCommitment: season,
        bundleHash: stateHash(terminalState),
        ...(observability === undefined ? {} : { observability }),
      });
      await finishManagedRun(
        { dataDir: settings.dataDir },
        opened,
        season,
        provenance,
      );
    }
  } finally {
    await opened.close();
  }
}

/**
 * Opens a managed run for a no-op CLI run so per-phase snapshots commit
 * through the session persistence path. The opening state matches the run the
 * no-op driver creates from the same seed and strict flags.
 */
async function openNoopPersistenceRun(
  driver: string,
  seed: string,
  strictFlags: StrictRunFlags,
  environment: FarmBenchEnvironment,
): Promise<{
  readonly runId: string;
  readonly catalogHash: string;
  readonly opened: import('../../persistence/run-manager.ts').OpenedRun;
}> {
  const settings = loadSettings(environment);
  const { createRun } = await import('../../engine/facade.ts');
  const { createManagedRun } = await import('../../persistence/run-manager.ts');
  const opening = await createRun({
    seed,
    ...strictFlags,
    ...(settings.validateAlways ? { validateAlways: true } : {}),
  });
  const runId = scoredRunId(driver, seed);
  const opened = await createManagedRun(
    { dataDir: settings.dataDir },
    {
      provider: 'scripted',
      modelKey: 'local',
      runId,
      seed,
      catalogHash: opening.catalogHash,
      state: opening.state,
      catalog: opening.catalog,
    },
  );
  return { runId, catalogHash: opening.catalogHash, opened };
}

/** Seals the no-op run manifest and archive after the driver returns. */
async function finalizeNoopPersistenceRun(
  handle: {
    readonly runId: string;
    readonly catalogHash: string;
    readonly opened: import('../../persistence/run-manager.ts').OpenedRun;
  },
  result: {
    readonly finalState?: FarmState;
    readonly outcome?: import('../../engine/scoring.ts').FarmOutcome;
  },
  observability:
    | import('../../runner/observability.ts').ObservabilityLevel
    | undefined,
  horizonDays: number,
): Promise<void> {
  const terminalState = result.finalState;
  if (terminalState === undefined) {
    throw new Error('no-op run returned no terminal state to persist');
  }
  const { writeRunManifest } = await import(
    '../../persistence/run-manifest.ts'
  );
  const { writeRunArchiveManifest } = await import(
    '../../persistence/archive.ts'
  );
  if (result.outcome !== undefined) {
    handle.opened.store.scoreRunAtStop(handle.runId, result.outcome);
  }
  await writeRunManifest(
    handle.opened.directory,
    handle.runId,
    terminalState,
    handle.catalogHash,
    observability === undefined
      ? { horizonDays }
      : {
          provenance: (
            await import('../../runner/run-provenance.ts')
          ).mergeRunProvenance(terminalState.runConfig, {
            observabilityLevel: observability,
          }),
          horizonDays,
        },
  );
  await writeRunArchiveManifest(handle.opened.directory, handle.runId);
}

// @lat: [[cli-and-operations#CLI and operations#Command surface]]
/** Runs deterministic farm years, or a one-attempt model season for `ai`. */
export async function runRunCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
  environment: FarmBenchEnvironment = process.env,
): Promise<number> {
  let parsed: Record<string, string | number>;
  try {
    parsed = parseCliOptions(args, 'run', RUN_SPECS);
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'Invalid run options.');
    return 2;
  }
  const strictFlags: StrictRunFlags = {
    ...(parsed['sprayStandingPricingEnabled'] === 1
      ? { sprayStandingPricingEnabled: true }
      : {}),
    ...(parsed['strictLODEnforcementEnabled'] === 1
      ? { strictLODEnforcementEnabled: true }
      : {}),
    ...(parsed['shardParityCheckEnabled'] === 1
      ? { shardParityCheckEnabled: true }
      : {}),
    ...(parsed['variableRegimeEnabled'] === 1
      ? { variableRegimeEnabled: true }
      : {}),
  };
  const hasStrictFlags = Object.keys(strictFlags).length > 0;
  const driver =
    (parsed['driver'] as
      | 'noop_loop'
      | 'scripted_farm_year'
      | 'scripted_provider'
      | 'ai'
      | undefined) ?? 'noop_loop';
  const provider = parsed['provider'] as string | undefined;
  const model = parsed['model'] as string | undefined;
  const seasonId = parsed['seasonId'] as string | undefined;
  if (driver === 'ai' && (provider === undefined || model === undefined)) {
    writeError('--driver ai requires --provider and --model.');
    return 2;
  }
  const years = (parsed['years'] as number | undefined) ?? 1;
  const executionPath =
    (parsed['executionPath'] as 'direct' | 'dispatcher' | undefined) ??
    'dispatcher';
  const observability = parsed['observability'] as
    | import('../../runner/observability.ts').ObservabilityLevel
    | undefined;
  const perturbation = parsed['perturbation'] as
    | import('../../runner/perturbation.ts').PerturbationProfileId
    | undefined;
  const sessionSpanDays = parsed['sessionSpanDays'] as string | undefined;
  const stance = parsed['stance'] as string | undefined;
  const horizonDays = parsed['horizonDays'] as number | undefined;
  if (driver !== 'ai' && stance !== undefined) {
    writeError('--stance is only supported with --driver ai.');
    return 2;
  }
  if (driver !== 'ai' && sessionSpanDays !== undefined) {
    writeError('--session-span is only supported with --driver ai.');
    return 2;
  }
  if (horizonDays !== undefined && driver !== 'noop_loop') {
    writeError('--horizon-days is only supported with --driver noop_loop.');
    return 2;
  }
  try {
    if (driver === 'ai' && provider !== undefined && model !== undefined) {
      const seed =
        (parsed['seed'] as string | undefined) ??
        resolveSeed(loadSettings(environment), '1');
      const seasonArgs = [
        '--provider',
        provider,
        '--model',
        model,
        '--seed',
        seed,
        '--days',
        String(Math.min(years * 365, 3650)),
        ...(seasonId === undefined ? [] : ['--season', seasonId]),
        ...(observability === undefined
          ? []
          : ['--observability', observability]),
        ...(perturbation === undefined ? [] : ['--perturbation', perturbation]),
        ...(stance === undefined ? [] : ['--stance', stance]),
        ...(sessionSpanDays === undefined
          ? []
          : ['--session-span', sessionSpanDays]),
      ];
      return await (await import('../../season/cli.ts')).runSeasonCli(
        seasonArgs,
        environment,
        writeOutput,
        writeError,
      );
    }
    const settings = loadSettings(environment);
    const logger = createLogger({
      level: settings.logLevel,
      secrets: providerSecrets(settings),
      writeLine: (line: string) => console.error(line),
    });
    const seed =
      (parsed['seed'] as string | undefined) ?? resolveSeed(settings, '1');
    const resolvedObservability = observability ?? settings.observability;
    const resolvedPerturbation = perturbation ?? settings.perturbation;
    if (
      driver === 'noop_loop' &&
      resolvedPerturbation !== undefined &&
      resolvedPerturbation !== 'baseline'
    ) {
      writeError(
        '--perturbation is provenance-only for --driver noop_loop; use --driver scripted_provider or scripted_farm_year to exercise translated calls.',
      );
      return 2;
    }
    const labels = {
      ...(resolvedObservability === undefined
        ? {}
        : { observabilityLevel: resolvedObservability }),
      ...(resolvedPerturbation === undefined
        ? {}
        : { perturbationProfile: resolvedPerturbation }),
    };
    const { hasExplicitRunProvenance, mergeRunProvenance } = await import(
      '../../runner/run-provenance.ts'
    );
    const provenance = hasExplicitRunProvenance(labels)
      ? mergeRunProvenance(undefined, labels)
      : undefined;
    const { applyRunProvenanceToState } = await import(
      '../../runner/run-provenance.ts'
    );
    const transforms: readonly ((state: FarmState) => FarmState)[] = [
      ...(provenance === undefined
        ? []
        : [(state: FarmState) => applyRunProvenanceToState(state, provenance)]),
      ...(hasStrictFlags
        ? [
            (state: FarmState): FarmState => ({
              ...state,
              runConfig: { ...state.runConfig, ...strictFlags },
            }),
          ]
        : []),
    ];
    const transformState =
      transforms.length === 0
        ? undefined
        : (state: FarmState): FarmState =>
            transforms.reduce(
              (current, transform) => transform(current),
              state,
            );
    logger.log('info', 'run started', { tool: driver });
    const noopPersistence =
      driver === 'noop_loop'
        ? await openNoopPersistenceRun(driver, seed, strictFlags, environment)
        : undefined;
    try {
      const result =
        driver === 'scripted_provider'
          ? await (
              await import('../../runner/perturbation-roundtrip.ts')
            ).runPerturbationRoundtripDay(
              seed,
              resolvedPerturbation ?? 'baseline',
            )
          : driver === 'scripted_farm_year'
            ? await (
                await import('../../runner/scripted.ts')
              ).runScriptedFarmYears(seed, years, executionPath, undefined, {
                ...(resolvedObservability === undefined
                  ? {}
                  : { observability: resolvedObservability }),
                ...(resolvedPerturbation === undefined
                  ? {}
                  : { perturbation: resolvedPerturbation }),
                ...(transformState === undefined ? {} : { transformState }),
                ...(settings.validateAlways ? { validateAlways: true } : {}),
              })
            : await (
                await import('../../runner/dispatcher-scripted.ts')
              ).runDispatcherNoopYears(seed, years, {
                ...(resolvedObservability === undefined
                  ? {}
                  : { observability: resolvedObservability }),
                ...(resolvedPerturbation === undefined
                  ? {}
                  : { perturbation: resolvedPerturbation }),
                ...(horizonDays === undefined ? {} : { horizonDays }),
                ...(settings.validateAlways ? { validateAlways: true } : {}),
                executionPath,
                ...(noopPersistence === undefined
                  ? {}
                  : {
                      persistence: {
                        runId: noopPersistence.runId,
                        store: noopPersistence.opened.store,
                      },
                    }),
              });
      if (driver === 'scripted_farm_year') {
        try {
          await persistScoredRun(
            driver,
            seed,
            {
              ticks: 'ticks' in result ? result.ticks : result.steps,
              ...('score' in result ? { score: result.score } : {}),
              ...('finalState' in result && result.finalState !== undefined
                ? { finalState: result.finalState as FarmState }
                : {}),
            },
            strictFlags,
            resolvedObservability,
            environment,
            driver === 'scripted_farm_year' ? years * 365 : undefined,
            seasonId,
          );
        } catch (error) {
          const reason =
            error instanceof Error ? error.message : 'unknown error';
          logger.log('error', `scored run persistence failed: ${reason}`, {
            tool: driver,
          });
          writeError(`Scored run persistence failed: ${reason}`);
          return 1;
        }
      }
      if (noopPersistence !== undefined) {
        try {
          await finalizeNoopPersistenceRun(
            noopPersistence,
            result as { readonly finalState?: FarmState },
            resolvedObservability,
            horizonDays ?? years * 365,
          );
        } catch (error) {
          const reason =
            error instanceof Error ? error.message : 'unknown error';
          logger.log('error', `no-op run persistence failed: ${reason}`, {
            tool: driver,
          });
          writeError(`No-op run persistence failed: ${reason}`);
          return 1;
        }
      }
      logger.log('info', 'run completed', { tool: driver });
      const calibration = (
        await import('../../validity/calibration-run.ts')
      ).calibrationRunEvidence();
      writeOutput(
        JSON.stringify(
          {
            ...(provenance === undefined
              ? result
              : { ...result, runConfig: provenance }),
            calibration,
          },
          null,
          2,
        ),
      );
      return 0;
    } finally {
      if (noopPersistence !== undefined) {
        await noopPersistence.opened.close();
      }
    }
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'Farm run failed.');
    return 1;
  }
}
