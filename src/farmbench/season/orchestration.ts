/** Orchestrates season seed x model execution with concurrency controls. */
import { join } from 'node:path';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { absoluteRunDay } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { HarnessError } from '../core/errors.ts';
import {
  type FallbackWarning,
  withFallbackWarnings,
} from '../core/fallback-warnings.ts';
import { createRun, stateHash } from '../engine/facade.ts';
import { DEFAULT_INSPECTION_PROBABILITY } from '../engine/finance-system.ts';
import {
  type FarmOutcome,
  type FarmScoreBreakdown,
  scoreFarmRun,
} from '../engine/scoring.ts';
import type { NavBasis } from '../engine/state/nav.ts';
import type { FarmState } from '../engine/state/types.ts';
import { writeRunArchiveManifest } from '../persistence/archive.ts';
import {
  createManagedRun,
  failManagedRun,
  finishManagedRun,
  type ManagedRunEvidence,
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
import {
  createSession,
  sessionOperatorTelemetry,
} from '../runner/dispatcher.ts';
import { classifyFailure } from '../runner/failure-classification.ts';
import { MAX_PARALLEL_RUNS_CAP } from '../runner/limits.ts';
import { isRankable, shouldExcludeFromRanking } from '../runner/rankability.ts';
import {
  buildResultProvenance,
  canonicalModelSettingsJson,
  medianTerminalNavCents,
  normalizeRunUsage,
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
import { appendSeasonProgress, readResumableManifests } from './progress.ts';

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
  /** Simulated days actually crossed by the attempt. */
  readonly simulatedDays?: number;
  /** Provider-day loop iterations used to cross the horizon. */
  readonly providerDays?: number;
  /** Interactive phases completed across provider days. */
  readonly phasesCompleted?: number;
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly stance: Stance;
  readonly inspectionProbability: number;
  readonly conduct?: ConductProfile;
  readonly stewardship?: StewardshipReport;
  readonly contextSource: string;
  readonly contextTokens: number | null;
  /** True when context discovery fell back after an auth/server failure. */
  readonly contextDegraded?: boolean;
  readonly contextError?: string;
  readonly promptTemplateHash: string;
  readonly noActionResponses: number;
  readonly malformedResponses: number;
  /** Provider requests and retries actually consumed by the attempt. */
  readonly requestCount?: number;
  readonly providerRetries?: number;
  /** Preflight evidence for this attempt's model. */
  readonly preflight?: SeasonModelPreflight;
  /** Canonical inference settings actually used for this attempt. */
  readonly modelSettings?: {
    readonly maxTokens?: number;
    readonly temperature?: number;
    readonly timeoutMs?: number;
    readonly toolMode: 'session' | 'explicit';
  };
  /**
   * Per-attempt content binding: canonical hash over the scored manifest
   * core, sealed into the season bundle by `manifests.ts`.
   */
  readonly contentHash?: string;
  /** Persisted run directory / archive path when the attempt wrote artifacts. */
  readonly archivePath?: string;
  /** Canonical archive root hash binding the attempt's artifacts. */
  readonly archiveDigest?: string;
  /** Harness-crash evidence (present only for `harness_error` attempts). */
  readonly harnessError?: string;
  /** Recoverable engine fallbacks recorded during the attempt. */
  readonly warnings?: readonly FallbackWarning[];
  /** Operator telemetry (tool/error counts, queue depth) from the session. */
  readonly operatorTelemetry?: ReturnType<typeof sessionOperatorTelemetry>;
  /** Snapshot/replay granularity used by this attempt. */
  readonly snapshotPolicy?: 'phase' | 'nightly';
}

/** Harness failure carrying the provider identity and opening state for audit. */
class AttemptHarnessFailure extends Error {
  readonly providerName?: string;
  readonly openingState?: FarmState;

  constructor(
    cause: unknown,
    context: {
      readonly providerName?: string;
      readonly openingState?: FarmState;
    },
  ) {
    super(
      cause instanceof Error ? cause.message : String(cause),
      cause instanceof Error ? { cause } : undefined,
    );
    this.name = 'AttemptHarnessFailure';
    if (context.providerName !== undefined) {
      this.providerName = context.providerName;
    }
    if (context.openingState !== undefined) {
      this.openingState = context.openingState;
    }
  }
}

/** Structured orchestration options exchanged between orchestration callers. */
export interface OrchestrationOptions
  extends Omit<ProviderDayOptions, 'model'> {
  readonly maxParallelRuns?: number;
  /** Independent per-provider concurrency cap (defaults to the global cap). */
  readonly maxParallelPerProvider?: number;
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
  /** Run provider preflight before the matrix (default true). */
  readonly preflight?: boolean;
  /** Bound for each provider discovery/preflight call (default 30s). */
  readonly preflightTimeoutMs?: number;
  /** Reuse terminal attempts recorded in the season progress journal. */
  readonly resume?: boolean;
}

/** Preflight evidence recorded once per model before the season matrix. */
export interface SeasonModelPreflight {
  readonly provider: string;
  readonly modelKey: string;
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly contextTokens: number | null;
  readonly contextSource: 'model-list' | 'explicit' | 'unknown';
  readonly supportsTools: boolean | null;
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
  /** Per-model preflight evidence; empty when preflight was disabled. */
  readonly preflight: Readonly<Record<string, SeasonModelPreflight>>;
  /** Best-effort progress-journal write failures, retained as telemetry. */
  readonly progressErrors?: readonly string[];
}

const DAY_OUTCOME_TO_FARM_OUTCOME: Readonly<Record<DayOutcome, FarmOutcome>> = {
  completed: 'completed',
  provider_failure: 'provider_failure',
  bankrupt: 'bankrupt',
  round_budget: 'interrupted',
  agent_failure: 'agent_failure',
  context_overflow: 'agent_failure',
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
  if (failureClass === 'context_overflow') return 'harness_error';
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
  providerName?: string,
  openingState?: FarmState,
): Promise<AttemptManifest> {
  const message = error instanceof Error ? error.message : String(error);
  const opening =
    openingState ??
    (
      await createRun({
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
      })
    ).state;
  const score = scoreFarmRun(opening, opening, 'agent_failure');
  const inspectionProbability =
    options.inspectionProbability ?? DEFAULT_INSPECTION_PROBABILITY;
  const core = {
    runId: attempt.runId,
    seasonId: attempt.seasonId,
    provider: providerName ?? 'harness',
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
    stateHash: stateHash(opening),
    transcriptRounds: 0,
    usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    latencyMs: 0,
    stance: options.stance ?? DEFAULT_STANCE,
    inspectionProbability,
    conduct: deriveConductProfile(opening, { opening }),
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
  providerName?: string,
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
    provider: providerName ?? 'harness',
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
  const preflightTimeoutMs = options.preflightTimeoutMs ?? 30_000;
  if (!Number.isSafeInteger(preflightTimeoutMs) || preflightTimeoutMs < 1) {
    throw new RangeError('preflight timeout must be a positive safe integer');
  }
  const ordered = [...attempts].sort((firstAttempt, secondAttempt) =>
    firstAttempt.runId < secondAttempt.runId
      ? -1
      : firstAttempt.runId > secondAttempt.runId
        ? 1
        : 0,
  );
  const resumed =
    options.resume === true && options.dataDir !== undefined
      ? await readResumableManifests(
          options.dataDir,
          ordered[0]?.seasonId ?? 'unknown-season',
        )
      : new Map<string, AttemptManifest>();
  const working = ordered.filter((attempt) => !resumed.has(attempt.runId));
  // Hard cap: an operator value can never spawn unbounded work.
  const effectiveParallel = Math.max(
    1,
    Math.min(maxParallel, MAX_PARALLEL_RUNS_CAP, Math.max(1, ordered.length)),
  );
  const perProviderLimit = Math.max(
    1,
    Math.min(
      options.maxParallelPerProvider ?? effectiveParallel,
      MAX_PARALLEL_RUNS_CAP,
    ),
  );
  const seasonAborted = (): boolean => options.signal?.aborted === true;
  const providerActive = new Map<string, number>();
  const providerWaiters = new Map<string, (() => void)[]>();
  const acquireProvider = async (
    provider: string,
  ): Promise<(() => void) | null> => {
    while ((providerActive.get(provider) ?? 0) >= perProviderLimit) {
      if (seasonAborted()) return null;
      await new Promise<void>((resolve) => {
        const waiters = providerWaiters.get(provider) ?? [];
        waiters.push(resolve);
        providerWaiters.set(provider, waiters);
      });
    }
    providerActive.set(provider, (providerActive.get(provider) ?? 0) + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const remaining = Math.max(0, (providerActive.get(provider) ?? 1) - 1);
      providerActive.set(provider, remaining);
      const waiters = providerWaiters.get(provider) ?? [];
      const next = waiters.shift();
      if (next !== undefined) next();
    };
  };
  const catalog = await loadCatalogBundle();
  const preflight = await preflightModels(
    working,
    resolveAdapter,
    options.preflight !== false,
    preflightTimeoutMs,
    options.signal,
  );
  const failedPreflight = Object.values(preflight).filter((entry) => !entry.ok);
  if (failedPreflight.length > 0) {
    throw new Error(
      `Provider preflight failed before any attempt: ${failedPreflight
        .map((entry) => `${entry.modelKey} (${entry.errors.join('; ')})`)
        .join(', ')}`,
    );
  }
  let live: readonly SeasonModelAttempt[] = [...attempts];
  const progressErrors: string[] = [];
  const progressTerminal = new Set<string>();
  const recordProgress = async (event: {
    readonly attempt: SeasonModelAttempt;
    readonly status: 'started' | 'completed' | 'failed' | 'interrupted';
    readonly provider?: string;
    readonly failureClass?: string | null;
    readonly archivePath?: string;
    readonly message?: string;
    readonly manifest?: AttemptManifest;
  }): Promise<void> => {
    if (options.dataDir === undefined) return;
    try {
      await appendSeasonProgress(options.dataDir, {
        seasonId: event.attempt.seasonId,
        runId: event.attempt.runId,
        status: event.status,
        ...(event.provider === undefined ? {} : { provider: event.provider }),
        modelKey: event.attempt.modelKey,
        ...(event.failureClass === undefined
          ? {}
          : { failureClass: event.failureClass }),
        ...(event.archivePath === undefined
          ? {}
          : { archivePath: event.archivePath }),
        ...(event.message === undefined ? {} : { message: event.message }),
        ...(event.manifest === undefined ? {} : { manifest: event.manifest }),
      });
      if (
        event.status === 'completed' ||
        event.status === 'failed' ||
        event.status === 'interrupted'
      ) {
        progressTerminal.add(event.attempt.runId);
      }
    } catch (error) {
      progressErrors.push(
        `${event.attempt.runId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  };
  const outcomes: (
    | {
        readonly attempt: SeasonModelAttempt;
        readonly manifest: AttemptManifest;
        readonly archivePath?: string;
      }
    | {
        readonly attempt: SeasonModelAttempt;
        readonly error: unknown;
        readonly provider?: string;
        readonly openingState?: FarmState;
      }
  )[] = [];
  for (const attempt of ordered) {
    const manifest = resumed.get(attempt.runId);
    if (manifest === undefined) continue;
    outcomes.push({
      attempt,
      manifest,
      ...(manifest.archivePath === undefined
        ? {}
        : { archivePath: manifest.archivePath }),
    });
    progressTerminal.add(attempt.runId);
  }
  let nextIndex = 0;
  const worker = async (): Promise<void> => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      const attempt = working[index];
      if (attempt === undefined) return;
      if (seasonAborted()) return;
      let adapter: ProviderAdapter | undefined;
      try {
        adapter = resolveAdapter(attempt.modelKey);
        const release = await acquireProvider(adapter.name);
        if (release === null) return;
        try {
          if (seasonAborted()) return;
          await recordProgress({
            attempt,
            status: 'started',
            provider: adapter.name,
          });
          const result = await executeAttempt(
            attempt,
            adapter,
            options,
            days,
            catalog,
            preflight[attempt.modelKey],
          );
          outcomes.push({
            attempt,
            manifest: result.manifest,
            ...(result.archivePath === undefined
              ? {}
              : { archivePath: result.archivePath }),
          });
          await recordProgress({
            attempt,
            status:
              result.manifest.failureClass === null ? 'completed' : 'failed',
            provider: result.manifest.provider,
            failureClass: result.manifest.failureClass,
            ...(result.archivePath === undefined
              ? {}
              : { archivePath: result.archivePath }),
            manifest: result.manifest,
          });
        } finally {
          release();
        }
      } catch (error) {
        // A harness exception is recorded once as evidence, never retried.
        const failure =
          error instanceof AttemptHarnessFailure ? error : undefined;
        await recordProgress({
          attempt,
          status: 'failed',
          failureClass: 'harness_error',
          message: error instanceof Error ? error.message : String(error),
          ...(failure?.providerName === undefined
            ? {}
            : { provider: failure.providerName }),
        });
        outcomes.push({
          attempt,
          error,
          ...(failure?.providerName === undefined
            ? {}
            : { provider: failure.providerName }),
          ...(failure?.openingState === undefined
            ? {}
            : { openingState: failure.openingState }),
        });
      }
    }
  };
  const wakeProviderWaiters = (): void => {
    for (const waiters of providerWaiters.values()) {
      for (const resolve of waiters.splice(0)) resolve();
    }
  };
  options.signal?.addEventListener('abort', wakeProviderWaiters, {
    once: true,
  });
  try {
    await Promise.all(
      Array.from({ length: effectiveParallel }, async () => worker()),
    );
  } finally {
    options.signal?.removeEventListener('abort', wakeProviderWaiters);
  }
  for (const attempt of ordered) {
    if (progressTerminal.has(attempt.runId)) continue;
    await recordProgress({
      attempt,
      status: 'interrupted',
      message: seasonAborted()
        ? 'season aborted before attempt completed'
        : 'attempt did not reach a terminal state',
    });
  }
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
          outcome.provider,
          outcome.openingState,
        );
      } catch (recoveryError) {
        manifest = fallbackHarnessManifest(
          outcome.attempt,
          outcome.error,
          recoveryError,
          options,
          outcome.provider,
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
    preflight,
    ...(progressErrors.length === 0
      ? {}
      : { progressErrors: [...progressErrors] }),
  };
}

/**
 * Lightweight per-model preflight: credentials, model listing, and tool
 * capability. It deliberately does not send a probe prompt, so scripted
 * providers keep their deterministic script and no scored tokens are spent.
 */
async function preflightModels(
  attempts: readonly SeasonModelAttempt[],
  resolveAdapter: (modelKey: string) => ProviderAdapter,
  enabled: boolean,
  timeoutMs: number,
  signal: AbortSignal | undefined,
): Promise<Record<string, SeasonModelPreflight>> {
  if (!enabled) return {};
  const models = [...new Set(attempts.map((attempt) => attempt.modelKey))];
  const results: Record<string, SeasonModelPreflight> = {};
  for (const modelKey of models) {
    let adapter: ProviderAdapter;
    try {
      adapter = resolveAdapter(modelKey);
    } catch {
      // Adapter construction failures are recorded per attempt as harness
      // errors; they must not abort the rest of the matrix here.
      continue;
    }
    const errors: string[] = [];
    const warnings: string[] = [];
    if (adapter.preflight !== undefined) {
      try {
        const result = await adapter.preflight({
          timeoutMs,
          ...(signal === undefined ? {} : { signal }),
        });
        if (!result.ok) errors.push(result.message);
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }
    let contextTokens: number | null = null;
    let contextSource: 'model-list' | 'explicit' | 'unknown' = 'unknown';
    let supportsTools: boolean | null = null;
    if (adapter.listModels !== undefined) {
      try {
        const modelsList = await adapter.listModels({
          timeoutMs,
          ...(signal === undefined ? {} : { signal }),
        });
        const match = modelsList.find((candidate) => candidate.id === modelKey);
        if (modelsList.length === 0) {
          warnings.push(`${adapter.name} did not advertise any models`);
        } else if (match === undefined) {
          errors.push(`model ${modelKey} is not listed by ${adapter.name}`);
        } else {
          contextTokens = match.contextTokens > 0 ? match.contextTokens : null;
          contextSource = contextTokens === null ? 'unknown' : 'model-list';
          supportsTools = match.supportsTools;
        }
      } catch (error) {
        errors.push(
          `model listing failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    } else {
      warnings.push(`${adapter.name} does not support model listing`);
    }
    results[modelKey] = {
      provider: adapter.name,
      modelKey,
      ok: errors.length === 0,
      errors,
      warnings,
      contextTokens,
      contextSource,
      supportsTools,
    };
  }
  return results;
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
  // Environment resolution belongs to settings.ts; orchestration only sees
  // explicit options so embedded runs cannot be silently reconfigured.
  return options.maxParallelRuns ?? 1;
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
  const runConfig = input.runConfig as
    | {
        readonly rulesetId?: 'standard' | 'realism_v1';
        readonly livestockDetail?: 'herd' | 'cohort' | 'individual';
        readonly spatial?: { readonly cellM?: 1 | 5 | 10 };
      }
    | undefined;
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
    ...(runConfig?.rulesetId === undefined
      ? {}
      : { rulesetId: runConfig.rulesetId }),
    ...(runConfig?.livestockDetail === undefined
      ? {}
      : { livestockDetail: runConfig.livestockDetail }),
    ...(runConfig?.spatial?.cellM === undefined
      ? {}
      : { spatialCellM: runConfig.spatial.cellM }),
  });
}

/** Executes one declared attempt with an attempt-scoped fallback warning sink. */
async function executeAttempt(
  attempt: SeasonModelAttempt,
  adapter: ProviderAdapter,
  options: OrchestrationOptions,
  days: number,
  catalog: LoadedCatalogBundle,
  preflight?: SeasonModelPreflight,
): Promise<{
  attempt: SeasonModelAttempt;
  manifest: AttemptManifest;
  archivePath?: string;
}> {
  const warnings: FallbackWarning[] = [];
  return withFallbackWarnings(warnings, () =>
    executeAttemptInner(
      attempt,
      adapter,
      options,
      days,
      catalog,
      warnings,
      preflight,
    ),
  );
}

/** Inner attempt body (kept separate so fallbacks are captured automatically). */
async function executeAttemptInner(
  attempt: SeasonModelAttempt,
  adapter: ProviderAdapter,
  options: OrchestrationOptions,
  days: number,
  catalog: LoadedCatalogBundle,
  warnings: FallbackWarning[],
  preflight?: SeasonModelPreflight,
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
  const startAbsoluteDay = absoluteRunDay(
    openingState.clock.yearIndex,
    openingState.clock.day,
  );
  const targetAbsoluteDay = startAbsoluteDay + days;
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
        snapshotMode: 'nightly',
        snapshotRetention: 730,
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
      horizonEndAbsoluteDay: targetAbsoluteDay,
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
    let requestCount = 0;
    let providerRetries = 0;
    let contextSource = 'default';
    let contextTokens: number | null = null;
    let contextDegraded = false;
    let contextError: string | undefined;
    let promptTemplateHash = '';
    let providerDays = 0;
    let phasesCompleted = 0;
    while (
      absoluteRunDay(
        session.run.state.clock.yearIndex,
        session.run.state.clock.day,
      ) < targetAbsoluteDay
    ) {
      // A provider day must advance the clock; this guard prevents an
      // accidental infinite loop if a future outcome forgets to advance.
      if (providerDays > days) {
        throw new HarnessError(
          'provider loop failed to advance the simulated horizon',
        );
      }
      const result = await runProviderDay(session, adapter, dayOptions);
      providerDays += 1;
      phasesCompleted += result.phasesCompleted.length;
      rounds += result.transcript.length;
      promptTokens += result.totalUsage.promptTokens;
      completionTokens += result.totalUsage.completionTokens;
      totalTokens += result.totalUsage.totalTokens;
      noActionResponses += result.noActionResponses;
      malformedResponses += result.malformedResponses;
      requestCount += result.requestCount;
      providerRetries += result.providerRetries;
      contextSource = result.contextSource;
      contextTokens = result.contextTokens;
      contextDegraded = result.contextDegraded === true;
      contextError = result.contextError;
      promptTemplateHash = result.promptTemplateHash;
      for (const entry of result.transcript) {
        latencyMs += entry.latencyMs;
      }
      outcome = result.outcome;
      failureClass = result.failureClass;
      if (outcome !== 'completed') break;
    }
    const simulatedDays = Math.max(
      0,
      absoluteRunDay(
        session.run.state.clock.yearIndex,
        session.run.state.clock.day,
      ) - startAbsoluteDay,
    );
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
      excludedFromRanking: shouldExcludeFromRanking({
        outcome: score.outcome,
        failureClass: failure,
      }),
      openingNavCents: score.opening.total,
      stateHash: stateHash(session.run.state),
      transcriptRounds: rounds,
      simulatedDays,
      providerDays,
      phasesCompleted,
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
        horizonDays: Math.max(1, simulatedDays),
        openingNavCents: score.opening.total,
        terminalNavCents: score.terminal.total,
      }),
      contextSource,
      contextTokens,
      ...(contextDegraded ? { contextDegraded: true } : {}),
      ...(contextError === undefined ? {} : { contextError }),
      promptTemplateHash,
      noActionResponses,
      malformedResponses,
      requestCount,
      providerRetries,
      ...(warnings.length === 0 ? {} : { warnings: [...warnings] }),
      ...(preflight === undefined ? {} : { preflight }),
      operatorTelemetry: sessionOperatorTelemetry(session),
      ...(opened === undefined ? {} : { snapshotPolicy: 'nightly' as const }),
      modelSettings: {
        ...(options.maxTokens === undefined
          ? {}
          : { maxTokens: options.maxTokens }),
        ...(options.temperature === undefined
          ? {}
          : { temperature: options.temperature }),
        ...(options.timeoutMs === undefined
          ? {}
          : { timeoutMs: options.timeoutMs }),
        toolMode:
          options.tools === undefined
            ? ('session' as const)
            : ('explicit' as const),
      },
    };
    const resultEvidence: ManagedRunEvidence = {
      usage: normalizeRunUsage(core.usage),
      conduct: core.conduct,
      stewardship: core.stewardship,
    };
    let manifest: AttemptManifest = {
      ...core,
      contentHash: attemptContentHash(core),
    };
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
      // The run store may use nightly checkpoints; persist the exact terminal
      // state before scoring so stop-point evidence is never stale.
      opened.store.writeSnapshot(attempt.runId, session.run.state);
      if (failure !== null) {
        await failManagedRun(
          { dataDir: options.dataDir as string },
          opened,
          attempt.seasonId,
          farmOutcome === 'completed' || farmOutcome === 'bankrupt'
            ? 'agent_failure'
            : farmOutcome,
          provenance,
          resultEvidence,
        );
      } else {
        await finishManagedRun(
          { dataDir: options.dataDir as string },
          opened,
          attempt.seasonId,
          provenance,
          resultEvidence,
        );
      }
      await writeRunManifest(
        opened.directory,
        attempt.runId,
        session.run.state,
        run.catalogHash,
      );
      const archive = await writeRunArchiveManifest(
        opened.directory,
        attempt.runId,
      );
      await opened.close();
      closed = true;
      const archivePath = join(opened.directory, 'archive.json');
      const sealedCore = {
        ...core,
        archivePath,
        archiveDigest: archive.rootHash,
      };
      manifest = {
        ...sealedCore,
        contentHash: attemptContentHash(sealedCore),
      };
    }
    return {
      attempt,
      manifest,
      ...(manifest.archivePath === undefined
        ? {}
        : { archivePath: manifest.archivePath }),
    };
  } catch (error) {
    if (opened !== undefined && !closed) {
      try {
        // Persist the stop point before scoring. Without this a failure after
        // intra-day actions would score the previous Night checkpoint.
        opened.store.writeSnapshot(attempt.runId, session.run.state);
      } catch {
        // Preserve the original harness failure; snapshot recovery is best-effort.
      }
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
        await opened.close();
      } catch {
        // Preserve the original harness failure.
      }
    }
    throw new AttemptHarnessFailure(error, {
      providerName: adapter.name,
      openingState,
    });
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
    if (!isRankable(manifest)) continue;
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
