/** Runs deterministic farm years, or delegates `--driver ai` to a model season. */

import { sha256HexUtf8 } from '../../core/canonical.ts';
import { clockAtTick } from '../../engine/clock.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { createLogger } from '../../logging.ts';
import {
  type FarmBenchEnvironment,
  loadSettings,
  resolveSeed,
} from '../../settings.ts';
import { enumFlag, intFlag, parseCliOptions, stringFlag } from '../args.ts';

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
    ['noop_loop', 'scripted_farm_year', 'ai'],
    '--driver must be "noop_loop", "scripted_farm_year" or "ai".',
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
  intFlag('--years', 'years', 1, 100),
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
    '--execution-path',
    'executionPath',
    ['direct', 'dispatcher'],
    '--execution-path must be either "direct" or "dispatcher".',
  ),
  enumFlag(
    '--ruleset',
    'ruleset',
    ['standard', 'realism_v1'],
    '--ruleset must be either "standard" or "realism_v1".',
  ),
  enumFlag(
    '--cellM',
    'cellM',
    ['1', '5', '10'],
    '--cellM must be one of 1, 5, 10.',
  ),
  enumFlag(
    '--livestock-detail',
    'livestockDetail',
    ['herd', 'cohort', 'individual'],
    '--livestock-detail must be one of herd, cohort, individual.',
  ),
];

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
  environment: FarmBenchEnvironment,
  runConfig: {
    readonly rulesetId?: import('../../engine/state/types.ts').RulesetId;
    readonly spatial?: Partial<
      import('../../engine/state/types.ts').SpatialConfig
    >;
  },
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
    ...(runConfig.rulesetId === undefined
      ? {}
      : { rulesetId: runConfig.rulesetId }),
    ...(runConfig.spatial === undefined ? {} : { spatial: runConfig.spatial }),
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
    },
  );
  try {
    opened.store.writeSnapshot(runId, opening.state);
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
    );
    if (result.score !== undefined) {
      opened.store.scoreRunAtStop(runId, result.score.outcome);
    }
    await writeRunManifest(
      opened.directory,
      runId,
      terminalState,
      opening.catalogHash,
    );
    await writeRunArchiveManifest(opened.directory, runId);
  } finally {
    await opened.close();
  }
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
  const driver =
    (parsed['driver'] as
      | 'noop_loop'
      | 'scripted_farm_year'
      | 'ai'
      | undefined) ?? 'noop_loop';
  const provider = parsed['provider'] as string | undefined;
  const model = parsed['model'] as string | undefined;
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
  const ruleset = parsed['ruleset'] as string | undefined;
  const cellM = parsed['cellM'] as string | undefined;
  const livestockDetail = parsed['livestockDetail'] as string | undefined;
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
        ...(observability === undefined
          ? []
          : ['--observability', observability]),
        ...(perturbation === undefined ? [] : ['--perturbation', perturbation]),
        ...(ruleset === undefined ? [] : ['--ruleset', ruleset]),
        ...(cellM === undefined ? [] : ['--cellM', cellM]),
        ...(livestockDetail === undefined
          ? []
          : ['--livestock-detail', livestockDetail]),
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
      secrets:
        settings.openRouterApiKey === undefined
          ? []
          : [settings.openRouterApiKey],
      writeLine: (line: string) => console.error(line),
    });
    const seed =
      (parsed['seed'] as string | undefined) ?? resolveSeed(settings, '1');
    const resolvedObservability = observability ?? settings.observability;
    const resolvedPerturbation = perturbation ?? settings.perturbation;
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
    const { parseRulesetId, parseSpatialCellM, parseLivestockDetail } =
      await import('../../engine/run-config.ts');
    const rulesetId =
      ruleset === undefined ? undefined : parseRulesetId(ruleset);
    const spatial =
      cellM === undefined ? undefined : { cellM: parseSpatialCellM(cellM) };
    const livestockDetailId =
      livestockDetail === undefined
        ? undefined
        : parseLivestockDetail(livestockDetail);
    const { applyRunProvenanceToState } = await import(
      '../../runner/run-provenance.ts'
    );
    logger.log('info', 'run started', { tool: driver });
    const result =
      driver === 'scripted_farm_year'
        ? await (await import('../../runner/scripted.ts')).runScriptedFarmYears(
            seed,
            years,
            executionPath,
            undefined,
            {
              ...(resolvedObservability === undefined
                ? {}
                : { observability: resolvedObservability }),
              ...(rulesetId === undefined ? {} : { rulesetId }),
              ...(spatial === undefined ? {} : { spatial }),
              ...(livestockDetailId === undefined
                ? {}
                : { livestockDetail: livestockDetailId }),
              ...(provenance === undefined
                ? {}
                : {
                    transformState: (state) =>
                      applyRunProvenanceToState(state, provenance),
                  }),
            },
          )
        : await (
            await import('../../runner/dispatcher-scripted.ts')
          ).runDispatcherNoopYears(seed, years, {
            ...(resolvedObservability === undefined
              ? {}
              : { observability: resolvedObservability }),
            ...(resolvedPerturbation === undefined
              ? {}
              : { perturbation: resolvedPerturbation }),
            executionPath,
            ...(rulesetId === undefined ? {} : { rulesetId }),
            ...(spatial === undefined ? {} : { spatial }),
            ...(livestockDetailId === undefined
              ? {}
              : { livestockDetail: livestockDetailId }),
          });
    logger.log('info', 'run completed', { tool: driver });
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
          environment,
          {
            ...(rulesetId === undefined ? {} : { rulesetId }),
            ...(spatial === undefined ? {} : { spatial }),
          },
        );
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'unknown error';
        logger.log('warn', `scored run persistence failed: ${reason}`, {
          tool: driver,
        });
      }
    }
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
