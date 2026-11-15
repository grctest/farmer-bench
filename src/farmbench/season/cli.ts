/** Implements the `season` and `human-baseline` operator CLI commands. */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createLogger } from '../logging.ts';
import { MockProvider } from '../providers/mock.ts';
import { OllamaProvider } from '../providers/ollama.ts';
import { OpenRouterProvider } from '../providers/openrouter.ts';
import { ScriptedProvider } from '../providers/scripted.ts';
import type { ProviderAdapter } from '../providers/types.ts';
import type { BatchCall } from '../runner/dispatcher.ts';
import { writeLeaderboard } from '../runner/results.ts';
import {
  type FarmBenchEnvironment,
  type FarmBenchSettings,
  loadSettings,
  resolveSeed,
} from '../settings.ts';
import {
  appendHumanBaselineRecord,
  buildHumanBaselineReport,
  CURRICULUM_SCENARIOS,
  createHumanBaselineRecord,
  findCurriculumScenario,
  HUMAN_COHORTS,
  type HumanCohort,
  humanBaselineReportPath,
  readHumanBaselineRecords,
  runCurriculumAttempt,
  writeHumanBaselineReport,
} from './human-baseline.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
  SEASON_HORIZON_DAYS,
} from './manager.ts';
import {
  type OrchestrationOptions,
  orchestrateSeason,
} from './orchestration.ts';
import { buildSeasonReport, writeSeasonReport } from './reports.ts';

type SeasonProvider = 'mock' | 'scripted' | 'openrouter' | 'ollama';

interface SeasonCliOptions {
  readonly seasonId: string;
  readonly provider: SeasonProvider;
  readonly models: readonly string[];
  readonly seeds: readonly string[];
  readonly runs: number;
  readonly days: number;
  readonly maxParallelRuns?: number;
  readonly maxRoundsPerPhase?: number;
  readonly priceCentsPerToken?: number;
  readonly reportPath?: string;
  readonly dataDir?: string;
  readonly committedAt?: string;
  readonly manifestAt?: string;
  readonly inspectionProbability?: number;
  readonly providerRetries?: number;
  readonly observability?: import('../runner/observability.ts').ObservabilityLevel;
  readonly perturbation?: import('../runner/perturbation.ts').PerturbationProfileId;
  readonly difficulty?: 'standard' | 'hard' | 'stress';
  readonly rulesetId?: 'standard' | 'realism_v1';
  readonly cellM?: 1 | 5 | 10;
  readonly livestockDetail?: 'herd' | 'cohort' | 'individual';
}

const SEASON_HELP = `Usage: farmbench season [--season <id>] [--provider <mock|scripted|openrouter|ollama>] [--model <key>]... [--seed <seed>]... [--seeds <csv>] [--runs <n>] [--days <n>] [--max-parallel <n>] [--max-rounds-per-phase <n>] [--provider-retries <n>] [--inspection-probability <0-1>] [--observability <full|noisy|delayed|missing>] [--perturbation <baseline|reworded|renamed|reordered|units>] [--difficulty <standard|hard|stress>] [--ruleset <standard|realism_v1>] [--cellM <1|5|10>] [--livestock-detail <herd|cohort|individual>] [--price-cents-per-token <n>] [--report <path>] [--data-dir <path>] [--committed-at <iso>] [--manifest-at <iso>]

Runs a committed model season and writes the manifest and report automatically.`;

/** Runs a committed season matrix and writes its manifest and report. */
export async function runSeasonCli(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    writeOutput(SEASON_HELP);
    return 0;
  }
  const options = parseSeasonOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  if (
    options.provider === 'openrouter' &&
    (settings.openRouterApiKey === undefined ||
      settings.openRouterApiKey.length === 0)
  ) {
    writeError('--provider openrouter requires OPENROUTER_API_KEY.');
    return 1;
  }
  const models =
    options.models.length > 0
      ? options.models
      : defaultModels(options.provider, writeError);
  if (models === null) return 2;
  const logger = createLogger({
    level: settings.logLevel,
    secrets:
      settings.openRouterApiKey === undefined
        ? []
        : [settings.openRouterApiKey],
    writeLine: (line: string) => console.error(line),
  });
  const dataDir = options.dataDir ?? settings.dataDir;
  if (options.provider === 'openrouter' || options.provider === 'ollama') {
    for (const model of models) {
      const adapter = createSeasonAdapter(
        options.provider,
        model,
        settings,
        writeError,
      );
      if (adapter.preflight === undefined) continue;
      const preflight = await adapter.preflight();
      if (!preflight.ok) {
        writeError(
          `Provider preflight failed for ${model}: ${preflight.message}`,
        );
        return 1;
      }
    }
  }
  const committedAt = options.committedAt ?? new Date().toISOString();
  const commitment = commitSeasonSeedSet({
    seasonId: options.seasonId,
    seeds:
      options.seeds.length > 0
        ? options.seeds
        : [resolveSeed(settings, 'season-seed')],
    committedAtIso: committedAt,
  });
  const attempts = planSeasonAttempts({
    seasonId: options.seasonId,
    seeds: commitment.seeds,
    modelKeys: models,
    runCount: options.runs,
  });
  const orchestrationOptions: OrchestrationOptions = {
    dataDir,
    daysPerAttempt: options.days,
    seasonCommitment: commitment.fingerprint,
    maxParallelRuns: options.maxParallelRuns ?? settings.maxParallelRuns,
    ...(options.maxRoundsPerPhase === undefined
      ? {}
      : { maxRoundsPerPhase: options.maxRoundsPerPhase }),
    ...(options.inspectionProbability === undefined &&
    settings.inspectionProbability === undefined
      ? {}
      : {
          inspectionProbability:
            options.inspectionProbability ?? settings.inspectionProbability,
        }),
    ...(options.manifestAt === undefined
      ? {}
      : { manifestGeneratedAt: options.manifestAt }),
    ...(options.providerRetries === undefined
      ? {}
      : { maxProviderRetries: options.providerRetries }),
    ...(options.providerRetries === undefined
      ? {}
      : { providerRetryDelayMs: 0 }),
    ...(settings.stance === undefined ? {} : { stance: settings.stance }),
    ...(options.observability === undefined &&
    settings.observability === undefined
      ? {}
      : { observability: options.observability ?? settings.observability }),
    ...(options.perturbation === undefined &&
    settings.perturbation === undefined
      ? {}
      : { perturbation: options.perturbation ?? settings.perturbation }),
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
    ...(options.rulesetId === undefined
      ? {}
      : { rulesetId: options.rulesetId }),
    ...(options.cellM === undefined
      ? {}
      : { spatial: { cellM: options.cellM } }),
    ...(options.livestockDetail === undefined
      ? {}
      : { livestockDetail: options.livestockDetail }),
  };
  logger.log('info', 'season started', { tool: options.seasonId });
  let result: Awaited<ReturnType<typeof orchestrateSeason>>;
  const adaptersByModel = new Map<string, ProviderAdapter>();
  try {
    result = await orchestrateSeason(
      attempts,
      (modelKey) => {
        const cached = adaptersByModel.get(modelKey);
        if (cached !== undefined) return cached;
        const adapter = createSeasonAdapter(
          options.provider,
          modelKey,
          settings,
          writeError,
        );
        adaptersByModel.set(modelKey, adapter);
        return adapter;
      },
      orchestrationOptions,
    );
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Season orchestration failed.',
    );
    return 1;
  }
  if (result.manifestPath === null) {
    writeError('Season orchestration did not persist a manifest.');
    return 1;
  }
  const reportOptions =
    options.priceCentsPerToken === undefined
      ? {}
      : { priceCentsPerToken: options.priceCentsPerToken };
  let report: ReturnType<typeof buildSeasonReport>;
  try {
    report = buildSeasonReport(result.manifests, {
      ...reportOptions,
      ...(options.manifestAt === undefined
        ? {}
        : { generatedAt: options.manifestAt }),
    });
  } catch (error) {
    writeError(
      `Season report build failed; manifest: ${result.manifestPath}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    writeOutput(
      JSON.stringify(
        {
          kind: 'season_report_failed',
          schemaVersion: 1,
          seasonId: options.seasonId,
          manifestPath: result.manifestPath,
          reason: error instanceof Error ? error.message : String(error),
        },
        null,
        2,
      ),
    );
    return 1;
  }
  const reportPath =
    options.reportPath ?? join(dirname(result.manifestPath), 'report.json');
  try {
    await writeSeasonReport(reportPath, report);
    if (report.leaderboard !== null) {
      await writeLeaderboard(dataDir, report.leaderboard, options.seasonId);
    }
  } catch (error) {
    writeError(
      `Season report write failed; manifest: ${result.manifestPath}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return 1;
  }
  logger.log('info', 'season completed', { tool: options.seasonId });
  writeOutput(
    JSON.stringify(
      {
        kind: 'season_run',
        schemaVersion: 1,
        seasonId: options.seasonId,
        provider: options.provider,
        models,
        seedCommitment: commitment.fingerprint,
        seedCount: commitment.seeds.length,
        manifestPath: result.manifestPath,
        reportPath,
        attempts: result.attempts,
        medianNavCentsByModel: result.medianNavCentsByModel,
        leaderboard: report.leaderboard,
        totals: report.totals,
        failures: report.failures,
      },
      null,
      2,
    ),
  );
  // A valid but non-rankable season is still a failed publication: emit the
  // evidence report and return nonzero so CI cannot mistake it for success.
  return report.leaderboard === null ? 1 : 0;
}

/** Defaults deterministic local models while requiring a real hosted model key. */
function defaultModels(
  provider: SeasonProvider,
  writeError: (text: string) => void,
): readonly string[] | null {
  if (provider === 'mock') return ['mock-model'];
  if (provider === 'scripted') return ['scripted-model'];
  writeError(`--provider ${provider} requires at least one --model value.`);
  return null;
}

/** Creates one provider adapter for a model key, failing closed on credentials. */
function createSeasonAdapter(
  provider: SeasonProvider,
  modelKey: string,
  settings: FarmBenchSettings,
  writeError: (text: string) => void,
): ProviderAdapter {
  if (provider === 'mock') {
    return new MockProvider([
      { id: modelKey, contextTokens: 0, supportsTools: true },
    ]);
  }
  if (provider === 'scripted') {
    return new ScriptedProvider(() => ({ calls: [] }), {
      models: [{ id: modelKey, contextTokens: 0, supportsTools: true }],
    });
  }
  if (provider === 'openrouter') {
    if (settings.openRouterApiKey === undefined) {
      writeError('OpenRouter API key is not configured.');
    }
    return new OpenRouterProvider(settings.openRouterApiKey);
  }
  return new OllamaProvider(settings.ollamaBaseUrl);
}

/** Parses the season command's explicit matrix and artifact options.
 *
 * Bespoke loop on purpose: repeatable/collecting flags (--model/--seed
 * accumulation, --seeds CSV fan-out) do not fit the single-value spec table
 * in cli/args.ts. Single-value flags added here should still reuse that
 * table's error vocabulary (`Unknown season option: ...`,
 * `<flag> requires a value.`).
 */
function parseSeasonOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): SeasonCliOptions | null {
  let seasonId = 'cli-season';
  let provider: SeasonProvider = 'mock';
  const models: string[] = [];
  const seeds: string[] = [];
  let runs = 1;
  let days = SEASON_HORIZON_DAYS;
  let maxParallelRuns: number | undefined;
  let maxRoundsPerPhase: number | undefined;
  let priceCentsPerToken: number | undefined;
  let reportPath: string | undefined;
  let dataDir: string | undefined;
  let committedAt: string | undefined;
  let manifestAt: string | undefined;
  let inspectionProbability: number | undefined;
  let providerRetries: number | undefined;
  let observability: SeasonCliOptions['observability'];
  let perturbation: SeasonCliOptions['perturbation'];
  let difficulty: SeasonCliOptions['difficulty'];
  let rulesetId: SeasonCliOptions['rulesetId'];
  let cellM: SeasonCliOptions['cellM'];
  let livestockDetail: SeasonCliOptions['livestockDetail'];
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') {
      writeError(SEASON_HELP);
      return null;
    }
    if (argument === undefined) continue;
    if (
      argument !== '--season' &&
      argument !== '--season-id' &&
      argument !== '--provider' &&
      argument !== '--model' &&
      argument !== '--seed' &&
      argument !== '--seeds' &&
      argument !== '--runs' &&
      argument !== '--days' &&
      argument !== '--days-per-attempt' &&
      argument !== '--max-parallel' &&
      argument !== '--max-rounds-per-phase' &&
      argument !== '--provider-retries' &&
      argument !== '--price-cents-per-token' &&
      argument !== '--report' &&
      argument !== '--data-dir' &&
      argument !== '--committed-at' &&
      argument !== '--manifest-at' &&
      argument !== '--inspection-probability' &&
      argument !== '--observability' &&
      argument !== '--perturbation' &&
      argument !== '--difficulty' &&
      argument !== '--ruleset' &&
      argument !== '--cellM' &&
      argument !== '--livestock-detail'
    ) {
      writeError(`Unknown season option: ${argument}`);
      return null;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--') || value.length === 0) {
      writeError(`${argument} requires a value.`);
      return null;
    }
    if (argument === '--season' || argument === '--season-id') {
      seasonId = value;
    } else if (argument === '--provider') {
      if (
        value !== 'mock' &&
        value !== 'scripted' &&
        value !== 'openrouter' &&
        value !== 'ollama'
      ) {
        writeError(
          '--provider must be one of mock, scripted, openrouter, or ollama.',
        );
        return null;
      }
      provider = value;
    } else if (argument === '--model') {
      models.push(value);
    } else if (argument === '--seed') {
      seeds.push(value);
    } else if (argument === '--seeds') {
      seeds.push(
        ...value
          .split(',')
          .map((seed) => seed.trim())
          .filter((seed) => seed.length > 0),
      );
    } else if (argument === '--runs') {
      const parsed = parsePositiveInteger(value);
      if (parsed === null) {
        writeError('--runs must be a positive safe integer.');
        return null;
      }
      runs = parsed;
    } else if (argument === '--days' || argument === '--days-per-attempt') {
      const parsed = parsePositiveInteger(value);
      if (parsed === null) {
        writeError(`${argument} must be a positive safe integer.`);
        return null;
      }
      days = parsed;
    } else if (argument === '--max-parallel') {
      const parsed = parsePositiveInteger(value);
      if (parsed === null) {
        writeError('--max-parallel must be a positive safe integer.');
        return null;
      }
      maxParallelRuns = parsed;
    } else if (argument === '--max-rounds-per-phase') {
      const parsed = parsePositiveInteger(value);
      if (parsed === null) {
        writeError('--max-rounds-per-phase must be a positive safe integer.');
        return null;
      }
      maxRoundsPerPhase = parsed;
    } else if (argument === '--price-cents-per-token') {
      const parsed = Number(value);
      if (!Number.isFinite(parsed) || parsed < 0) {
        writeError('--price-cents-per-token must be a non-negative number.');
        return null;
      }
      priceCentsPerToken = parsed;
    } else if (argument === '--report') {
      reportPath = value;
    } else if (argument === '--data-dir') {
      dataDir = value;
    } else if (argument === '--committed-at') {
      committedAt = value;
    } else if (argument === '--manifest-at') {
      manifestAt = value;
    } else if (argument === '--observability') {
      if (!['full', 'noisy', 'delayed', 'missing'].includes(value)) {
        writeError('--observability must be full, noisy, delayed, or missing.');
        return null;
      }
      observability = value as SeasonCliOptions['observability'];
    } else if (argument === '--perturbation') {
      if (
        !['baseline', 'reworded', 'renamed', 'reordered', 'units'].includes(
          value,
        )
      ) {
        writeError('--perturbation must be a supported profile.');
        return null;
      }
      perturbation = value as SeasonCliOptions['perturbation'];
    } else if (argument === '--difficulty') {
      if (!['standard', 'hard', 'stress'].includes(value)) {
        writeError('--difficulty must be standard, hard, or stress.');
        return null;
      }
      difficulty = value as SeasonCliOptions['difficulty'];
    } else if (argument === '--ruleset') {
      if (value !== 'standard' && value !== 'realism_v1') {
        writeError('--ruleset must be standard or realism_v1.');
        return null;
      }
      rulesetId = value;
    } else if (argument === '--cellM') {
      if (value !== '1' && value !== '5' && value !== '10') {
        writeError('--cellM must be 1, 5, or 10.');
        return null;
      }
      cellM = Number(value) as 1 | 5 | 10;
    } else if (argument === '--livestock-detail') {
      if (!['herd', 'cohort', 'individual'].includes(value)) {
        writeError('--livestock-detail must be herd, cohort, or individual.');
        return null;
      }
      livestockDetail = value as SeasonCliOptions['livestockDetail'];
    } else if (argument === '--provider-retries') {
      if (!/^[0-9]+$/.test(value)) {
        writeError('--provider-retries must be a non-negative safe integer.');
        return null;
      }
      const parsed = Number(value);
      if (!Number.isSafeInteger(parsed) || parsed > 5) {
        writeError('--provider-retries must be an integer from 0 to 5.');
        return null;
      }
      providerRetries = parsed;
    } else if (argument === '--inspection-probability') {
      const parsed = Number(value);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
        writeError('--inspection-probability must be within 0-1.');
        return null;
      }
      inspectionProbability = parsed;
    }
    index += 1;
  }
  return {
    seasonId,
    provider,
    models,
    seeds,
    runs,
    days,
    ...(maxParallelRuns === undefined ? {} : { maxParallelRuns }),
    ...(maxRoundsPerPhase === undefined ? {} : { maxRoundsPerPhase }),
    ...(priceCentsPerToken === undefined ? {} : { priceCentsPerToken }),
    ...(reportPath === undefined ? {} : { reportPath }),
    ...(dataDir === undefined ? {} : { dataDir }),
    ...(committedAt === undefined ? {} : { committedAt }),
    ...(manifestAt === undefined ? {} : { manifestAt }),
    ...(inspectionProbability === undefined ? {} : { inspectionProbability }),
    ...(providerRetries === undefined ? {} : { providerRetries }),
    ...(observability === undefined ? {} : { observability }),
    ...(perturbation === undefined ? {} : { perturbation }),
    ...(difficulty === undefined ? {} : { difficulty }),
    ...(rulesetId === undefined ? {} : { rulesetId }),
    ...(cellM === undefined ? {} : { cellM }),
    ...(livestockDetail === undefined ? {} : { livestockDetail }),
  };
}

interface HumanCaptureOptions {
  readonly participantId: string;
  readonly cohort: HumanCohort;
  readonly scenarioId: string;
  readonly calls?: readonly BatchCall[];
  readonly callsFile?: string;
  readonly useExample: boolean;
  readonly seed?: string;
  readonly createdAt?: string;
  readonly dataDir?: string;
  readonly reportPath?: string;
}

interface HumanReportOptions {
  readonly dataDir?: string;
  readonly reportPath?: string;
  readonly generatedAt?: string;
}

/** Dispatches human-baseline capture, reporting, and scenario listing. */
export async function runHumanBaselineCli(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const subcommand = args[0];
  if (
    subcommand === '--help' ||
    subcommand === '-h' ||
    subcommand === undefined
  ) {
    writeOutput(HUMAN_BASELINE_HELP);
    return 0;
  }
  if (subcommand === 'scenarios') {
    writeOutput(
      JSON.stringify(
        {
          kind: 'human_baseline_scenarios',
          schemaVersion: 1,
          scenarios: CURRICULUM_SCENARIOS.map((scenario) => ({
            id: scenario.id,
            title: scenario.title,
            objectives: scenario.objectives.map((objective) => objective.id),
          })),
        },
        null,
        2,
      ),
    );
    return 0;
  }
  if (subcommand === 'capture') {
    return runHumanCapture(args.slice(1), environment, writeOutput, writeError);
  }
  if (subcommand === 'report') {
    return runHumanReport(args.slice(1), environment, writeOutput, writeError);
  }
  writeError(`Unknown human-baseline command: ${subcommand}`);
  return 2;
}

const HUMAN_BASELINE_HELP = `FarmBench human baseline:
 human-baseline scenarios
 human-baseline capture --participant <id> --cohort <novice|experienced|expert> --scenario <id> [--calls <json> | --calls-file <path> | --example] [--seed <seed>] [--data-dir <dir>] [--report <path>]
 human-baseline report [--data-dir <dir>] [--report <path>]`;

/** Captures one graded human attempt and rewrites the separate human report. */
async function runHumanCapture(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    writeOutput(HUMAN_BASELINE_HELP);
    return 0;
  }
  const options = await parseHumanCaptureOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  const scenario = findCurriculumScenario(options.scenarioId);
  if (scenario === undefined) {
    writeError(`Unknown curriculum scenario: ${options.scenarioId}`);
    return 2;
  }
  const calls =
    options.calls ??
    (options.callsFile === undefined
      ? undefined
      : await readCallsFile(options.callsFile, writeError));
  if (calls === null) return 2;
  if (calls === undefined && !options.useExample) {
    writeError(
      'capture requires --calls, --calls-file, or --example; using the scenario example calls.',
    );
  }
  const attempt = await runCurriculumAttempt(
    options.scenarioId,
    calls ?? scenario.exampleCalls,
    options.seed === undefined ? {} : { seed: options.seed },
  );
  const record = createHumanBaselineRecord({
    participantId: options.participantId,
    cohort: options.cohort,
    scenarioId: options.scenarioId,
    grade: attempt.grade,
    ...(options.createdAt === undefined
      ? {}
      : { createdAt: options.createdAt }),
  });
  const dataDir = options.dataDir ?? settings.dataDir;
  const appended = await appendHumanBaselineRecord(dataDir, record);
  const report = buildHumanBaselineReport(
    appended.records,
    options.createdAt ?? new Date().toISOString(),
  );
  const reportPath = options.reportPath ?? humanBaselineReportPath(dataDir);
  await writeHumanBaselineReport(reportPath, report);
  writeOutput(
    JSON.stringify(
      {
        kind: 'human_baseline_capture',
        schemaVersion: 1,
        record,
        recordsPath: appended.path,
        reportPath,
        grade: attempt.grade,
        cohortSummary: report.cohorts[options.cohort],
      },
      null,
      2,
    ),
  );
  return 0;
}

/** Rebuilds the human-only report from persisted cohort records. */
async function runHumanReport(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    writeOutput(HUMAN_BASELINE_HELP);
    return 0;
  }
  const options = parseHumanReportOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  const dataDir = options.dataDir ?? settings.dataDir;
  const records = await readHumanBaselineRecords(dataDir);
  const report = buildHumanBaselineReport(
    records,
    options.generatedAt ?? new Date().toISOString(),
  );
  const reportPath = options.reportPath ?? humanBaselineReportPath(dataDir);
  await writeHumanBaselineReport(reportPath, report);
  writeOutput(
    JSON.stringify(
      {
        kind: 'human_baseline_report',
        schemaVersion: 1,
        reportPath,
        report,
      },
      null,
      2,
    ),
  );
  return 0;
}

/** Parses capture options while keeping calls inline or file-backed. */
async function parseHumanCaptureOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): Promise<HumanCaptureOptions | null> {
  let participantId: string | undefined;
  let cohort: HumanCohort | undefined;
  let scenarioId: string | undefined;
  let calls: readonly BatchCall[] | undefined;
  let callsFile: string | undefined;
  let useExample = false;
  let seed: string | undefined;
  let createdAt: string | undefined;
  let dataDir: string | undefined;
  let reportPath: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') {
      writeError(HUMAN_BASELINE_HELP);
      return null;
    }
    if (argument === '--example') {
      useExample = true;
      continue;
    }
    if (argument === undefined) continue;
    if (
      argument !== '--participant' &&
      argument !== '--cohort' &&
      argument !== '--scenario' &&
      argument !== '--calls' &&
      argument !== '--calls-file' &&
      argument !== '--seed' &&
      argument !== '--created-at' &&
      argument !== '--data-dir' &&
      argument !== '--report'
    ) {
      writeError(`Unknown human-baseline capture option: ${argument}`);
      return null;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--') || value.length === 0) {
      writeError(`${argument} requires a value.`);
      return null;
    }
    if (argument === '--participant') participantId = value;
    else if (argument === '--cohort') {
      if (!HUMAN_COHORTS.includes(value as HumanCohort)) {
        writeError('--cohort must be novice, experienced, or expert.');
        return null;
      }
      cohort = value as HumanCohort;
    } else if (argument === '--scenario') scenarioId = value;
    else if (argument === '--calls') {
      const parsed = parseCallsJson(value, '--calls', writeError);
      if (parsed === null) return null;
      calls = parsed;
      useExample = false;
    } else if (argument === '--calls-file') callsFile = value;
    else if (argument === '--seed') seed = value;
    else if (argument === '--created-at') createdAt = value;
    else if (argument === '--data-dir') dataDir = value;
    else if (argument === '--report') reportPath = value;
    index += 1;
  }
  if (participantId === undefined || participantId.trim().length === 0) {
    writeError('capture requires --participant.');
    return null;
  }
  if (cohort === undefined) {
    writeError('capture requires --cohort.');
    return null;
  }
  if (scenarioId === undefined) {
    writeError('capture requires --scenario.');
    return null;
  }
  return {
    participantId,
    cohort,
    scenarioId,
    ...(calls === undefined ? {} : { calls }),
    ...(callsFile === undefined ? {} : { callsFile }),
    useExample,
    ...(seed === undefined ? {} : { seed }),
    ...(createdAt === undefined ? {} : { createdAt }),
    ...(dataDir === undefined ? {} : { dataDir }),
    ...(reportPath === undefined ? {} : { reportPath }),
  };
}

/** Parses separate-report options with optional artifact overrides. */
function parseHumanReportOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): HumanReportOptions | null {
  let dataDir: string | undefined;
  let reportPath: string | undefined;
  let generatedAt: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') {
      writeError(
        'Usage: farmbench human-baseline report [--data-dir <dir>] [--report <path>]',
      );
      return null;
    }
    if (
      argument !== '--data-dir' &&
      argument !== '--report' &&
      argument !== '--generated-at'
    ) {
      writeError(`Unknown human-baseline report option: ${argument}`);
      return null;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--') || value.length === 0) {
      writeError(`${argument} requires a value.`);
      return null;
    }
    if (argument === '--data-dir') dataDir = value;
    else if (argument === '--report') reportPath = value;
    else generatedAt = value;
    index += 1;
  }
  return {
    ...(dataDir === undefined ? {} : { dataDir }),
    ...(reportPath === undefined ? {} : { reportPath }),
    ...(generatedAt === undefined ? {} : { generatedAt }),
  };
}

/** Reads a JSON call list from a file and validates its shape. */
async function readCallsFile(
  path: string,
  writeError: (text: string) => void,
): Promise<readonly BatchCall[] | null> {
  try {
    return parseCallsJson(await readFile(path, 'utf8'), path, writeError);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : `Could not read calls: ${path}`,
    );
    return null;
  }
}

/** Parses either a bare call array or a {"calls": [...] } envelope. */
function parseCallsJson(
  text: string,
  label: string,
  writeError: (text: string) => void,
): readonly BatchCall[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    writeError(`${label} is not valid JSON.`);
    return null;
  }
  const entries =
    parsed !== null &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    Array.isArray((parsed as { calls?: unknown }).calls)
      ? ((parsed as { calls: unknown[] }).calls as unknown[])
      : Array.isArray(parsed)
        ? parsed
        : null;
  if (entries === null) {
    writeError(`${label} must contain a call array or {"calls": [...]}.`);
    return null;
  }
  const calls: BatchCall[] = [];
  for (const entry of entries) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      writeError(`${label} entries must be objects.`);
      return null;
    }
    const record = entry as Record<string, unknown>;
    if (typeof record.name !== 'string' || record.name.length === 0) {
      writeError(`${label} entries need a tool name.`);
      return null;
    }
    const args =
      record.args === undefined
        ? {}
        : record.args !== null && typeof record.args === 'object'
          ? record.args
          : null;
    if (args === null || Array.isArray(args)) {
      writeError(`${label} call args must be objects.`);
      return null;
    }
    calls.push({
      name: record.name,
      args,
      ...(typeof record.callId === 'string' ? { callId: record.callId } : {}),
    });
  }
  return calls;
}

/** Loads settings without throwing into the CLI dispatcher. */
function loadSettingsOrReport(
  environment: FarmBenchEnvironment,
  writeError: (text: string) => void,
): FarmBenchSettings | null {
  try {
    return loadSettings(environment);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid FarmBench settings.',
    );
    return null;
  }
}

/** Parses a positive safe integer or returns null. */
function parsePositiveInteger(value: string): number | null {
  if (!/^[0-9]+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}
