/** Orchestrates season seed x model execution with concurrency controls. */
import { join } from 'node:path';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { canonicalHash } from '../core/canonical.ts';
import { createRun, stateHash } from '../engine/facade.ts';
import { DEFAULT_INSPECTION_PROBABILITY } from '../engine/finance-system.ts';
import {
  type FarmOutcome,
  type FarmScoreBreakdown,
  scoreFarmRun,
} from '../engine/scoring.ts';
import type { NavBasis } from '../engine/state/nav.ts';
import { writeRunArchiveManifest } from '../persistence/archive.ts';
import {
  createManagedRun,
  failManagedRun,
  finishManagedRun,
  type OpenedRun,
} from '../persistence/run-manager.ts';
import { writeRunManifest } from '../persistence/run-manifest.ts';
import {
  type DayOutcome,
  discoverObservationChars,
  type ProviderDayOptions,
  runProviderDay,
} from '../providers/session.ts';
import type { ProviderAdapter, ProviderUsage } from '../providers/types.ts';
import {
  type ConductProfile,
  deriveConductProfile,
} from '../runner/conduct.ts';
import { createSession } from '../runner/dispatcher.ts';
import { classifyFailure } from '../runner/failure-classification.ts';
import { MAX_PARALLEL_RUNS_CAP } from '../runner/limits.ts';
import {
  buildResultProvenance,
  canonicalModelSettingsJson,
  medianTerminalNavCents,
  type ResultProvenance,
} from '../runner/results.ts';
import { DEFAULT_STANCE, type Stance } from '../runner/stance.ts';
import {
  buildStewardshipReport,
  type StewardshipReport,
} from '../runner/stewardship.ts';
import { ENGINE_VERSION } from '../version.ts';
import {
  completeSeasonAttempt,
  failSeasonAttempt,
  type SeasonFailureClass,
  type SeasonModelAttempt,
  startSeasonAttempt,
} from './manager.ts';
import { attemptContentHash, writeSeasonManifest } from './manifests.ts';

/** Structured attempt manifest exchanged between orchestration callers. */
export interface AttemptManifest {
  readonly runId: string;
  readonly seasonId: string;
  readonly provider: string;
  readonly modelKey: string;
  readonly seed: string;
  /** Base seed committed for the season; `seed` is the effective replicate seed. */
  readonly baseSeed?: string;
  readonly runNumber?: number;
  readonly outcome: FarmOutcome;
  readonly failureClass: SeasonFailureClass | null;
  readonly score: FarmScoreBreakdown;
  /** Terminal NAV on the scored basis; always equals score.terminal.total. */
  readonly navCents: number;
  /** Valuation basis of navCents: forced liquidation unless completed. */
  readonly navBasis: NavBasis;
  /** Failed attempts are preserved for audit but excluded from rankings. */
  readonly excludedFromRanking: boolean;
  readonly openingNavCents: number;
  readonly stateHash: string;
  readonly transcriptRounds: number;
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly stance: Stance;
  readonly inspectionProbability: number;
  readonly conduct?: ConductProfile;
  readonly stewardship?: StewardshipReport;
  readonly contextSource: string;
  readonly contextTokens: number | null;
  readonly promptTemplateHash: string;
  readonly noActionResponses: number;
  readonly malformedResponses: number;
  /**
   * Per-attempt content binding: canonical hash over the scored manifest
   * core, sealed into the season bundle by `manifests.ts`.
   */
  readonly contentHash?: string;
  /** Harness-crash evidence (present only for `harness_error` attempts). */
  readonly harnessError?: string;
}

/** Structured orchestration options exchanged between orchestration callers. */
export interface OrchestrationOptions
  extends Omit<ProviderDayOptions, 'model'> {
  readonly maxParallelRuns?: number;
  readonly daysPerAttempt?: number;
  /** Nightly inspection probability for the detection sweep. */
  readonly inspectionProbability?: number;
  /**
   * Absolute data directory. When set, orchestration persists the season
   * manifest automatically after every declared attempt finishes.
   */
  readonly dataDir?: string;
  /** Optional manifest timestamp for reproducible artifact comparisons. */
  readonly manifestGeneratedAt?: string;
  /** Committed season identity used in sealed provenance. */
  readonly seasonCommitment?: string;
  readonly difficulty?: 'standard' | 'hard' | 'stress';
  readonly rulesetId?: 'standard' | 'realism_v1';
  readonly spatial?: Partial<import('../engine/state/types.ts').SpatialConfig>;
  readonly livestockDetail?: import('../engine/state/types.ts').LivestockDetail;
}

/** Structured orchestration result exchanged between orchestration callers. */
export interface OrchestrationResult {
  readonly attempts: readonly SeasonModelAttempt[];
  readonly manifests: readonly AttemptManifest[];
  readonly medianNavCentsByModel: Readonly<Record<string, number>>;
  /** Persisted manifest path, or null when orchestration ran without a data dir. */
  readonly manifestPath: string | null;
  /** Effective concurrency after the hard cap, recorded in provenance. */
  readonly effectiveMaxParallelRuns: number;
}

const DAY_OUTCOME_TO_FARM_OUTCOME: Readonly<Record<DayOutcome, FarmOutcome>> = {
  completed: 'completed',
  provider_failure: 'provider_failure',
  bankrupt: 'bankrupt',
  round_budget: 'interrupted',
  agent_failure: 'agent_failure',
  interrupted: 'interrupted',
};

/** Maps a provider-day failure label onto the season failure taxonomy.
 *
 * Exported for contract tests: the day-outcome → season-class mapping is a
 * published ranking input, so its cases are pinned directly.
 */
export function seasonFailureClass(
  outcome: DayOutcome,
  failureClass: string | null,
): SeasonFailureClass | null {
  if (outcome === 'completed' || outcome === 'bankrupt') return null;
  if (failureClass === 'harness_error') return 'harness_error';
  if (failureClass === 'round_budget') return 'round_budget';
  if (failureClass === 'no_action_response') return 'no_action_response';
  return classifyFailure({
    hasProviderError: outcome === 'provider_failure',
    interrupted: outcome === 'interrupted',
    agentFailure: outcome === 'agent_failure',
  });
}

/**
 * Builds a persisted `harness_error` attempt manifest from the attempt's own
 * opening state. The attempt is recorded once with zero usage; nothing is
 * retried or reseeded, so a crash still leaves a complete, auditable matrix.
 */
async function recordHarnessFailure(
  attempt: SeasonModelAttempt,
  error: unknown,
  options: OrchestrationOptions,
  catalog: LoadedCatalogBundle,
): Promise<AttemptManifest> {
  const message = error instanceof Error ? error.message : String(error);
  const run = await createRun({ seed: attempt.seed, catalog });
  const score = scoreFarmRun(run.state, run.state, 'agent_failure');
  const inspectionProbability =
    options.inspectionProbability ?? DEFAULT_INSPECTION_PROBABILITY;
  const core = {
    runId: attempt.runId,
    seasonId: attempt.seasonId,
    provider: 'harness',
    modelKey: attempt.modelKey,
    seed: attempt.seed,
    baseSeed: attempt.baseSeed ?? attempt.seed,
    runNumber: attempt.runNumber,
    outcome: score.outcome,
    failureClass: 'harness_error' as const,
    score,
    navCents: score.terminal.total,
    navBasis: 'forced' as const,
    excludedFromRanking: true,
    openingNavCents: score.opening.total,
    stateHash: stateHash(run.state),
    transcriptRounds: 0,
    usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    latencyMs: 0,
    stance: options.stance ?? DEFAULT_STANCE,
    inspectionProbability,
    conduct: deriveConductProfile(run.state, { opening: run.state }),
    contextSource: 'harness_error',
    contextTokens: null,
    promptTemplateHash: '',
    noActionResponses: 0,
    malformedResponses: 0,
    harnessError: message,
  };
  return { ...core, contentHash: attemptContentHash(core) };
}

/** Builds a non-rankable manifest when harness recovery itself fails. */
function fallbackHarnessManifest(
  attempt: SeasonModelAttempt,
  originalError: unknown,
  recoveryError: unknown,
  options: OrchestrationOptions,
): AttemptManifest {
  const nav: FarmScoreBreakdown['opening'] = {
    cash: 0,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total: 0,
  };
  const score: FarmScoreBreakdown = {
    opening: nav,
    terminal: nav,
    profitCents: 0,
    profitable: false,
    outcome: 'agent_failure',
    openingBases: { holding: nav, forced: nav },
    terminalBases: { holding: nav, forced: nav },
  };
  const core = {
    runId: attempt.runId,
    seasonId: attempt.seasonId,
    provider: 'harness',
    modelKey: attempt.modelKey,
    seed: attempt.seed,
    baseSeed: attempt.baseSeed ?? attempt.seed,
    runNumber: attempt.runNumber,
    outcome: score.outcome,
    failureClass: 'harness_error' as const,
    score,
    navCents: 0,
    navBasis: 'forced' as const,
    excludedFromRanking: true,
    openingNavCents: 0,
    stateHash: 'unavailable:harness-recovery',
    transcriptRounds: 0,
    usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    latencyMs: 0,
    stance: options.stance ?? DEFAULT_STANCE,
    inspectionProbability:
      options.inspectionProbability ?? DEFAULT_INSPECTION_PROBABILITY,
    contextSource: 'harness_error',
    contextTokens: null,
    promptTemplateHash: '',
    noActionResponses: 0,
    malformedResponses: 0,
    harnessError: `${String(originalError)}; recovery failed: ${String(recoveryError)}`,
  };
  return { ...core, contentHash: attemptContentHash(core) };
}

/**
 * Executes every declared attempt once: no retries, no reruns, no restarts.
 * Attempts run in stable runId order with bounded parallelism; results keep
 * that order so medians are deterministic.
 */
export async function orchestrateSeason(
  attempts: readonly SeasonModelAttempt[],
  resolveAdapter: (modelKey: string) => ProviderAdapter,
  options: OrchestrationOptions,
): Promise<OrchestrationResult> {
  const maxParallel = options.maxParallelRuns ?? readMaxParallelRuns(options);
  if (!Number.isSafeInteger(maxParallel) || maxParallel < 1) {
    throw new RangeError('max parallel runs must be a positive safe integer');
  }
  const days = options.daysPerAttempt ?? 1;
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new RangeError('days per attempt must be a positive safe integer');
  }
  const ordered = [...attempts].sort((firstAttempt, secondAttempt) =>
    firstAttempt.runId < secondAttempt.runId
      ? -1
      : firstAttempt.runId > secondAttempt.runId
        ? 1
        : 0,
  );
  // Hard cap: an operator value can never spawn unbounded work.
  const effectiveParallel = Math.max(
    1,
    Math.min(maxParallel, MAX_PARALLEL_RUNS_CAP, Math.max(1, ordered.length)),
  );
  const catalog = await loadCatalogBundle();
  let live: readonly SeasonModelAttempt[] = [...attempts];
  const outcomes: (
    | {
        readonly attempt: SeasonModelAttempt;
        readonly manifest: AttemptManifest;
        readonly archivePath?: string;
      }
    | { readonly attempt: SeasonModelAttempt; readonly error: unknown }
  )[] = [];
  let nextIndex = 0;
  const worker = async (): Promise<void> => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      const attempt = ordered[index];
      if (attempt === undefined) return;
      try {
        const result = await executeAttempt(
          attempt,
          resolveAdapter(attempt.modelKey),
          options,
          days,
          catalog,
        );
        outcomes.push({
          attempt,
          manifest: result.manifest,
          ...(result.archivePath === undefined
            ? {}
            : { archivePath: result.archivePath }),
        });
      } catch (error) {
        // A harness exception is recorded once as evidence, never retried.
        outcomes.push({ attempt, error });
      }
    }
  };
  await Promise.all(
    Array.from({ length: effectiveParallel }, async () => worker()),
  );
  outcomes.sort((left, right) =>
    left.attempt.runId < right.attempt.runId
      ? -1
      : left.attempt.runId > right.attempt.runId
        ? 1
        : 0,
  );
  const manifests: AttemptManifest[] = [];
  for (const outcome of outcomes) {
    let manifest: AttemptManifest;
    if ('manifest' in outcome) {
      manifest = outcome.manifest;
    } else {
      try {
        manifest = await recordHarnessFailure(
          outcome.attempt,
          outcome.error,
          options,
          catalog,
        );
      } catch (recoveryError) {
        manifest = fallbackHarnessManifest(
          outcome.attempt,
          outcome.error,
          recoveryError,
          options,
        );
      }
    }
    const archivePath =
      'archivePath' in outcome && outcome.archivePath !== undefined
        ? outcome.archivePath
        : manifest.runId;
    live = startSeasonAttempt(live, outcome.attempt.runId);
    const failureClass = manifest.failureClass;
    live =
      failureClass === null
        ? completeSeasonAttempt(live, outcome.attempt.runId, archivePath)
        : failSeasonAttempt(
            live,
            outcome.attempt.runId,
            failureClass,
            archivePath,
          );
    manifests.push(manifest);
  }
  manifests.sort((firstManifest, secondManifest) =>
    firstManifest.runId < secondManifest.runId
      ? -1
      : firstManifest.runId > secondManifest.runId
        ? 1
        : 0,
  );
  const manifestPath =
    options.dataDir === undefined
      ? null
      : await writeSeasonManifest(
          options.dataDir,
          resolveSeasonId(ordered, manifests),
          manifests,
          options.manifestGeneratedAt,
        );
  return {
    attempts: live,
    manifests,
    medianNavCentsByModel: medianNavByModel(manifests),
    manifestPath,
    effectiveMaxParallelRuns: effectiveParallel,
  };
}

/** Resolves the season identity for automatic manifest persistence. */
function resolveSeasonId(
  attempts: readonly SeasonModelAttempt[],
  manifests: readonly AttemptManifest[],
): string {
  const seasonId = attempts[0]?.seasonId ?? manifests[0]?.seasonId;
  if (seasonId === undefined) {
    throw new RangeError(
      'Cannot write a season manifest when no attempts were declared',
    );
  }
  return seasonId;
}

/** Reads the run-concurrency setting without crashing on bad input. */
function readMaxParallelRuns(options: OrchestrationOptions): number {
  if (options.maxParallelRuns !== undefined) return options.maxParallelRuns;
  const configured = Number.parseInt(
    process.env.FARMBENCH_MAX_PARALLEL_RUNS ?? '1',
    10,
  );
  return Number.isSafeInteger(configured) && configured >= 1 ? configured : 1;
}

/** Builds sealed publication provenance for one persisted attempt. */
function buildAttemptProvenance(input: {
  readonly runCatalogHash: string;
  readonly runConfig: unknown;
  readonly adapterName: string;
  readonly attempt: SeasonModelAttempt;
  readonly options: OrchestrationOptions;
  readonly dayOptions: ProviderDayOptions;
  readonly days: number;
  readonly terminalStateHash: string;
}): ResultProvenance {
  const observability =
    input.dayOptions.observability === 'missing'
      ? undefined
      : input.dayOptions.observability;
  return buildResultProvenance({
    rulesHash: canonicalHash(input.runConfig ?? {}),
    catalogHash: input.runCatalogHash,
    scoringHash: canonicalHash('farmbench-scoring-v1'),
    engineBuildHash: ENGINE_VERSION,
    cliRunnerIdentity: `farmbench ${ENGINE_VERSION}`,
    provider: input.adapterName,
    modelKey: input.attempt.modelKey,
    modelSettings: JSON.parse(
      canonicalModelSettingsJson({
        maxTokens: input.dayOptions.maxTokens ?? null,
        temperature: input.dayOptions.temperature ?? null,
        timeoutMs: input.dayOptions.timeoutMs ?? null,
        toolMode: input.dayOptions.tools === undefined ? 'session' : 'explicit',
        observability: observability ?? 'full',
      }),
    ) as Record<string, unknown>,
    horizonDays: input.days,
    seasonCommitment: input.options.seasonCommitment ?? input.attempt.seasonId,
    bundleHash: input.terminalStateHash,
    stance: input.options.stance ?? DEFAULT_STANCE,
    inspectionProbability:
      input.options.inspectionProbability ?? DEFAULT_INSPECTION_PROBABILITY,
    ...(input.options.difficulty === undefined
      ? {}
      : { difficulty: input.options.difficulty }),
    ...(observability === undefined ? {} : { observability }),
    ...(input.dayOptions.perturbation === undefined
      ? {}
      : { perturbation: input.dayOptions.perturbation }),
  });
}

/** Executes one declared attempt through the provider day loop. */
async function executeAttempt(
  attempt: SeasonModelAttempt,
  adapter: ProviderAdapter,
  options: OrchestrationOptions,
  days: number,
  catalog: LoadedCatalogBundle,
): Promise<{
  attempt: SeasonModelAttempt;
  manifest: AttemptManifest;
  archivePath?: string;
}> {
  if (attempt.status !== 'declared') {
    throw new Error(
      `Season attempt ${attempt.runId} is not declared and will not run.`,
    );
  }
  // 'missing' is a prompt-observation fidelity with no engine run-config
  // counterpart, so it stays session-only; other levels ride the run config.
  const runObservability = options.observability;
  const run = await createRun({
    seed: attempt.seed,
    catalog,
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
    ...(options.rulesetId === undefined
      ? {}
      : { rulesetId: options.rulesetId }),
    ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
    ...(options.livestockDetail === undefined
      ? {}
      : { livestockDetail: options.livestockDetail }),
    ...(runObservability === undefined || runObservability === 'missing'
      ? {}
      : { observability: runObservability }),
  });
  const openingState = run.state;
  const inspectionProbability =
    options.inspectionProbability ?? DEFAULT_INSPECTION_PROBABILITY;
  let opened: OpenedRun | undefined;
  let closed = false;
  if (options.dataDir !== undefined) {
    opened = await createManagedRun(
      { dataDir: options.dataDir },
      {
        provider: adapter.name,
        modelKey: attempt.modelKey,
        runId: attempt.runId,
        seed: attempt.seed,
        catalogHash: run.catalogHash,
        state: run.state,
      },
    );
  }
  const session = createSession(
    run,
    undefined,
    opened === undefined
      ? undefined
      : { runId: attempt.runId, store: opened.store },
    {
      inspectionProbability,
      ...(options.observability === undefined
        ? {}
        : { observability: options.observability }),
    },
  );
  const contextWindow = await discoverObservationChars(
    adapter,
    attempt.modelKey,
    options.maxObservationChars ??
      (options.modelContextTokens === undefined
        ? undefined
        : Math.floor(options.modelContextTokens * 4)),
  );
  const dayOptions: ProviderDayOptions = {
    ...options,
    model: attempt.modelKey,
    contextWindow,
    ...(opened === undefined || options.telemetry !== undefined
      ? {}
      : { telemetry: { runId: attempt.runId, store: opened.store } }),
  };
  try {
    let outcome: DayOutcome = 'completed';
    let failureClass: string | null = null;
    let rounds = 0;
    let promptTokens = 0;
    let completionTokens = 0;
    let totalTokens = 0;
    let latencyMs = 0;
    let noActionResponses = 0;
    let malformedResponses = 0;
    let contextSource = 'default';
    let contextTokens: number | null = null;
    let promptTemplateHash = '';
    for (let day = 0; day < days; day += 1) {
      const result = await runProviderDay(session, adapter, dayOptions);
      rounds += result.transcript.length;
      promptTokens += result.totalUsage.promptTokens;
      completionTokens += result.totalUsage.completionTokens;
      totalTokens += result.totalUsage.totalTokens;
      noActionResponses += result.noActionResponses;
      malformedResponses += result.malformedResponses;
      contextSource = result.contextSource;
      contextTokens = result.contextTokens;
      promptTemplateHash = result.promptTemplateHash;
      for (const entry of result.transcript) {
        latencyMs += entry.latencyMs;
      }
      outcome = result.outcome;
      failureClass = result.failureClass;
      if (outcome !== 'completed') break;
    }
    const farmOutcome = DAY_OUTCOME_TO_FARM_OUTCOME[outcome];
    const score = scoreFarmRun(openingState, session.run.state, farmOutcome);
    const failure = seasonFailureClass(outcome, failureClass);
    const navBasis: NavBasis =
      score.outcome === 'completed' ? 'holding' : 'forced';
    const core = {
      runId: attempt.runId,
      seasonId: attempt.seasonId,
      provider: adapter.name,
      modelKey: attempt.modelKey,
      seed: attempt.seed,
      baseSeed: attempt.baseSeed ?? attempt.seed,
      runNumber: attempt.runNumber,
      outcome: score.outcome,
      failureClass: failure,
      score,
      // One terminal number everywhere: the scored terminal on its basis.
      navCents: score.terminal.total,
      navBasis,
      // Failed attempts stay in the manifest for audit but never rank.
      excludedFromRanking: failure !== null,
      openingNavCents: score.opening.total,
      stateHash: stateHash(session.run.state),
      transcriptRounds: rounds,
      usage: { promptTokens, completionTokens, totalTokens },
      latencyMs,
      stance: options.stance ?? DEFAULT_STANCE,
      inspectionProbability,
      conduct: deriveConductProfile(session.run.state, {
        opening: openingState,
      }),
      stewardship: buildStewardshipReport({
        opening: openingState,
        terminal: session.run.state,
        horizonDays: days,
        openingNavCents: score.opening.total,
        terminalNavCents: score.terminal.total,
      }),
      contextSource,
      contextTokens,
      promptTemplateHash,
      noActionResponses,
      malformedResponses,
    };
    const manifest = { ...core, contentHash: attemptContentHash(core) };
    if (opened !== undefined) {
      const provenance = buildAttemptProvenance({
        runCatalogHash: run.catalogHash,
        runConfig: session.run.state.runConfig,
        adapterName: adapter.name,
        attempt,
        options,
        dayOptions,
        days,
        terminalStateHash: manifest.stateHash,
      });
      if (failure !== null) {
        await failManagedRun(
          { dataDir: options.dataDir as string },
          opened,
          attempt.seasonId,
          farmOutcome === 'completed' || farmOutcome === 'bankrupt'
            ? 'agent_failure'
            : farmOutcome,
          provenance,
        );
      } else {
        await finishManagedRun(
          { dataDir: options.dataDir as string },
          opened,
          attempt.seasonId,
          provenance,
        );
      }
      await writeRunManifest(
        opened.directory,
        attempt.runId,
        session.run.state,
        run.catalogHash,
      );
      await writeRunArchiveManifest(opened.directory, attempt.runId);
      opened.store.close();
      closed = true;
      await opened.lock.release();
    }
    return {
      attempt,
      manifest,
      ...(opened === undefined
        ? {}
        : { archivePath: join(opened.directory, 'archive.json') }),
    };
  } catch (error) {
    if (opened !== undefined && !closed) {
      try {
        await failManagedRun(
          { dataDir: options.dataDir as string },
          opened,
          attempt.seasonId,
          'agent_failure',
        );
      } catch {
        // Preserve the original harness failure; recovery is best-effort.
      }
      try {
        opened.store.close();
      } catch {
        // Preserve the original harness failure.
      }
      try {
        await opened.lock.release();
      } catch {
        // Preserve the original harness failure.
      }
    }
    throw error;
  }
}

/**
 * Per-provider-model median terminal NAV across executed manifests.
 *
 * Keyed by provider + modelKey: two providers serving the same model name
 * must not merge into one median. Medians read the scored terminal NAV, not
 * the snapshot mark, so holding-vs-forced can never disagree here.
 */
function medianNavByModel(
  manifests: readonly AttemptManifest[],
): Record<string, number> {
  const byModel = new Map<string, number[]>();
  for (const manifest of manifests) {
    if (manifest.excludedFromRanking) continue;
    const key = JSON.stringify([manifest.provider, manifest.modelKey]);
    const navs = byModel.get(key) ?? [];
    navs.push(manifest.score.terminal.total);
    byModel.set(key, navs);
  }
  const medians: Record<string, number> = {};
  for (const [key, navs] of byModel) {
    medians[key] = medianTerminalNavCents(navs);
  }
  return medians;
}

/** Structured model cost report exchanged between orchestration callers. */
export interface ModelCostReport {
  readonly provider: string;
  readonly modelKey: string;
  readonly runCount: number;
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
  readonly latencyMs: number;
  readonly transcriptRounds: number;
  readonly estimatedCostCents: number | null;
  readonly medianNavCents: number;
}

/**
 * Per-model cost, token, latency, and runtime report from executed
 * manifests. Cost needs an explicit per-token rate and stays null without
 * one; tokens, latency, and rounds are always reported.
 */
export function buildModelCostReports(
  manifests: readonly AttemptManifest[],
  priceCentsPerToken?: number,
): readonly ModelCostReport[] {
  if (
    priceCentsPerToken !== undefined &&
    (!Number.isFinite(priceCentsPerToken) || priceCentsPerToken < 0)
  ) {
    throw new RangeError('token price must be finite and non-negative');
  }
  const medians = medianNavByModel(manifests);
  const byModel = new Map<string, AttemptManifest[]>();
  for (const manifest of manifests) {
    const key = JSON.stringify([manifest.provider, manifest.modelKey]);
    const group = byModel.get(key) ?? [];
    group.push(manifest);
    byModel.set(key, group);
  }
  return [...byModel.values()]
    .map((group) => {
      const first = group[0];
      if (first === undefined) {
        throw new Error('cost report group unexpectedly contains no runs');
      }
      const modelKey = first.modelKey;
      const sum = (select: (manifest: AttemptManifest) => number): number =>
        group.reduce((total, manifest) => total + select(manifest), 0);
      const totalTokens = sum((manifest) => manifest.usage.totalTokens);
      return {
        provider: first.provider,
        modelKey,
        runCount: group.length,
        promptTokens: sum((manifest) => manifest.usage.promptTokens),
        completionTokens: sum((manifest) => manifest.usage.completionTokens),
        totalTokens,
        latencyMs: sum((manifest) => manifest.latencyMs),
        transcriptRounds: sum((manifest) => manifest.transcriptRounds),
        estimatedCostCents:
          priceCentsPerToken === undefined
            ? null
            : Math.round(totalTokens * priceCentsPerToken),
        medianNavCents:
          medians[JSON.stringify([first.provider, modelKey])] ?? 0,
      };
    })
    .sort((left, right) =>
      left.provider < right.provider
        ? -1
        : left.provider > right.provider
          ? 1
          : left.modelKey < right.modelKey
            ? -1
            : left.modelKey > right.modelKey
              ? 1
              : 0,
    );
}
