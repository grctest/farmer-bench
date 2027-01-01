import { existsSync } from 'node:fs';
import { groupBy, mapValues } from 'remeda';
import { loadCatalogBundle } from '../catalog/loader.ts';
import type { HarnessFault } from '../core/errors.ts';
import type { FallbackWarning } from '../core/fallback-warnings.ts';
import type { ConsultationEvidenceSummary } from '../engine/consultation.ts';
import type { FarmOutcome, FarmScoreBreakdown } from '../engine/scoring.ts';
import type { NavBasis } from '../engine/state/nav.ts';
import type { FarmState } from '../engine/state/types.ts';
import { preflightProvider } from '../providers/preflight.ts';
import type { ProviderDayOptions } from '../providers/session.ts';
import type { ProviderAdapter, ProviderUsage } from '../providers/types.ts';
import { redactProviderText } from '../providers/types.ts';
import type { ConductProfile } from '../runner/conduct.ts';
import type { sessionOperatorTelemetry } from '../runner/dispatcher.ts';
import { MAX_PARALLEL_RUNS_CAP } from '../runner/limits.ts';
import {
  countRankedSamples,
  type DelegatedReviewVerification,
  isRankable,
  isSmallRankedSample,
} from '../runner/rankability.ts';
import { medianTerminalNavCents } from '../runner/results.ts';
import { ProviderSemaphore } from '../runner/semaphore.ts';
import type { Stance } from '../runner/stance.ts';
import type { StewardshipReport } from '../runner/stewardship.ts';
import type { RelativeNavEvidence } from '../validity/competitors.ts';
import {
  AttemptHarnessFailure,
  attemptRunConfigIdentity,
  executeAttempt,
  fallbackHarnessManifest,
  recordHarnessFailure,
} from './attempt.ts';
import {
  assertCommonSeasonSeedSet,
  assertSeasonCloseable,
  completeSeasonAttempt,
  failSeasonAttempt,
  replaceHarnessFailedAttempt,
  type SeasonFailureClass,
  type SeasonModelAttempt,
  startSeasonAttempt,
} from './manager.ts';
import { readSeasonManifest, writeSeasonManifest } from './manifests.ts';
import { appendSeasonProgress, readResumableManifests } from './progress.ts';

export { seasonFailureClass } from './attempt.ts';

/**
 * Run-config identity an attempt executed under. Resume requires an exact
 * match so a changed horizon, knob or rules/catalog/scoring hash never reuses a
 * terminal attempt from a different task.
 */
export interface AttemptRunConfigIdentity {
  readonly horizonDays: number;
  readonly sessionSpanDays: number;
  readonly difficulty: string;
  readonly observability: string;
  readonly perturbation: string | null;
  readonly rulesHash: string;
  readonly catalogHash: string;
  /** Source/provisional register digest the run's tagged constants came from. */
  readonly catalogProvenanceHash?: string;
  readonly scoringHash: string;
}

/** Fields compared field-by-field when a season is resumed. */
export const RUN_CONFIG_IDENTITY_FIELDS = [
  'horizonDays',
  'sessionSpanDays',
  'difficulty',
  'observability',
  'perturbation',
  'rulesHash',
  'catalogHash',
  'catalogProvenanceHash',
  'scoringHash',
] as const satisfies readonly (keyof AttemptRunConfigIdentity)[];

// @lat: [[provenance-integrity#Provenance and integrity#Cross-linking]]
// @lat: [[scoring#Scoring and benchmark#Season orchestration]]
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
  /** Delegated-review telemetry that fed the rankability exclusion. */
  readonly delegatedReview?: DelegatedReviewVerification;
  readonly openingNavCents: number;
  readonly stateHash: string;
  /** Canonical hash of the opening state the model started from. */
  readonly startStateHash?: string;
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
    /** Days sharing one conversation; absent means the 1-day default. */
    readonly sessionSpanDays?: number;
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
  /** Invariant-hub evidence: full checks observed during the attempt plus the
   * terminal per-domain verdict summary. */
  readonly invariant?: {
    readonly checks: number;
    readonly failures: number;
    readonly finalVerdictsOk: boolean;
  };
  /** Typed tool-handler harness faults observed during the attempt. */
  readonly harnessErrors?: readonly HarnessFault[];
  /** Non-fatal telemetry/observer warnings retained for diagnosis. */
  readonly attemptWarnings?: readonly string[];
  /** Recoverable engine fallbacks recorded during the attempt. */
  readonly warnings?: readonly FallbackWarning[];
  /** Operator telemetry (tool/error counts, queue depth) from the session. */
  readonly operatorTelemetry?: ReturnType<typeof sessionOperatorTelemetry>;
  /** Paid-consultation evidence: fees, resolutions, scopes, cap and latency. */
  readonly consultations?: ConsultationEvidenceSummary;
  /** Snapshot/replay granularity used by this attempt. */
  readonly snapshotPolicy?: 'phase' | 'nightly';
  /** Run-config identity; resume refuses a manifest without an exact match. */
  readonly runConfigIdentity?: AttemptRunConfigIdentity;
  /**
   * Relative-NAV context beside the farm score (neighbour board evidence, never
   * an official leaderboard row). Present when the run carried an NPC arena.
   */
  readonly relativeNav?: RelativeNavEvidence;
}

// @lat: [[season-workflows#Season workflows#Cost and closure reporting]]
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
  /** Full invariant hub after every tick instead of the Night-close cadence. */
  readonly validateAlways?: boolean;
  /** Run provider preflight before the matrix (default true). */
  readonly preflight?: boolean;
  /** Bound for each provider discovery/preflight call (default 30s). */
  readonly preflightTimeoutMs?: number;
  /** Reuse terminal attempts recorded in the season progress journal. */
  readonly resume?: boolean;
  readonly archiveContentReader?: (path: string) => Promise<Uint8Array>;
  /** Configured provider credentials kept out of preflight diagnostics. */
  readonly providerSecrets?: readonly string[];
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
  readonly medianNavCentsByModel: Readonly<Record<string, MedianNavByModel>>;
  /** Persisted manifest path, or null when orchestration ran without a data dir. */
  readonly manifestPath: string | null;
  /** Effective concurrency after the hard cap, recorded in provenance. */
  readonly effectiveMaxParallelRuns: number;
  /** Per-model preflight evidence; empty when preflight was disabled. */
  readonly preflight: Readonly<Record<string, SeasonModelPreflight>>;
  /** Best-effort progress-journal write failures, retained as telemetry. */
  readonly progressErrors?: readonly string[];
}

// @lat: [[architecture#Architecture#Module layers]]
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
  if (options.resume === true && options.dataDir === undefined) {
    throw new RangeError(
      'season resume requires a data directory; pass dataDir when resume is true',
    );
  }
  const maxParallel = options.maxParallelRuns ?? 1;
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
  const catalog = await loadCatalogBundle();
  const requestedIdentity = attemptRunConfigIdentity(catalog, options, days);
  const requestedBaseSeeds = declaredBaseSeeds(ordered);
  if (
    options.resume === true &&
    options.dataDir !== undefined &&
    ordered[0] !== undefined &&
    requestedBaseSeeds.length > 0
  ) {
    const previousBaseSeeds = await readPreviousBaseSeeds(
      options.dataDir,
      ordered[0].seasonId,
    );
    if (previousBaseSeeds !== undefined) {
      // A committed seed set cannot be reseeded, rerolled or reordered; the
      // ordered comparison makes a seed-list reorder a hard resume failure.
      assertCommonSeasonSeedSet(previousBaseSeeds, requestedBaseSeeds);
    }
  }
  const resumed =
    options.resume === true &&
    options.dataDir !== undefined &&
    ordered[0] !== undefined
      ? await readResumableManifests(options.dataDir, ordered[0].seasonId)
      : new Map<string, AttemptManifest>();
  // A resumed attempt keeps its run config (horizon, knobs and session span);
  // mixing any of them in one season would compare different tasks under one
  // median.
  for (const manifest of resumed.values()) {
    const identity = manifest.runConfigIdentity;
    if (identity === undefined) {
      throw new TypeError(
        `Cannot resume ${manifest.runId}: the manifest carries no run-config identity`,
      );
    }
    for (const field of RUN_CONFIG_IDENTITY_FIELDS) {
      if (identity[field] !== requestedIdentity[field]) {
        throw new RangeError(
          `Cannot resume season with a changed ${field}: ${manifest.runId} ran with ${String(identity[field])}`,
        );
      }
    }
  }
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
  const providerSemaphores = new Map<string, ProviderSemaphore>();
  const acquireProvider = async (
    provider: string,
  ): Promise<(() => void) | null> => {
    let semaphore = providerSemaphores.get(provider);
    if (semaphore === undefined) {
      semaphore = new ProviderSemaphore(perProviderLimit, {
        ...(options.signal === undefined ? {} : { signal: options.signal }),
      });
      providerSemaphores.set(provider, semaphore);
    }
    return semaphore.acquire();
  };
  const preflight = await preflightModels(
    working,
    resolveAdapter,
    options.preflight !== false,
    preflightTimeoutMs,
    options.signal,
    options.providerSecrets ?? [],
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
  const isTerminalProgress = (
    status: 'started' | 'completed' | 'failed' | 'interrupted',
  ): boolean =>
    status === 'completed' || status === 'failed' || status === 'interrupted';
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
    } catch (error) {
      // A terminal transition that cannot be durably journaled breaks crash
      // recovery: a resume would re-run or lose the attempt. Fail closed.
      if (isTerminalProgress(event.status)) {
        throw new SeasonProgressWriteError(event.attempt.runId, error);
      }
      progressErrors.push(
        `${event.attempt.runId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return;
    }
    if (isTerminalProgress(event.status)) {
      progressTerminal.add(event.attempt.runId);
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
  const runAttempt = async (attempt: SeasonModelAttempt): Promise<void> => {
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
      // A journal write failure is not an attempt outcome: let it fail the
      // season instead of being mislabelled as a harness error.
      if (error instanceof SeasonProgressWriteError) throw error;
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
  };
  let nextIndex = 0;
  const worker = async (): Promise<void> => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      const attempt = working[index];
      if (attempt === undefined) return;
      await runAttempt(attempt);
    }
  };
  await Promise.all(
    Array.from({ length: effectiveParallel }, async () => worker()),
  );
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
  const settleOutcome = async (
    outcome: (typeof outcomes)[number],
  ): Promise<void> => {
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
          requestedIdentity,
        );
      }
    }
    const archivePath =
      'archivePath' in outcome && outcome.archivePath !== undefined
        ? outcome.archivePath
        : (manifest.archivePath ?? manifest.runId);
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
  };
  for (const outcome of outcomes) await settleOutcome(outcome);
  // Harness failures are replaced once on the same seed: the close contract
  // requires a started or finished replacement, not a merely declared one.
  const replaceable = live.filter(
    (attempt) =>
      attempt.status === 'failed' &&
      attempt.failureClass === 'harness_error' &&
      attempt.archivePath !== undefined &&
      attempt.replacedByRunId === undefined &&
      !attempt.runId.includes(':replacement'),
  );
  for (const failed of replaceable) {
    if (seasonAborted()) break;
    let replacementRunId = `${failed.runId}:replacement`;
    for (
      let suffix = 2;
      live.some((entry) => entry.runId === replacementRunId);
      suffix += 1
    ) {
      replacementRunId = `${failed.runId}:replacement-${suffix}`;
    }
    live = replaceHarnessFailedAttempt(live, failed.runId, replacementRunId);
    const replacement = live.find((entry) => entry.runId === replacementRunId);
    if (replacement === undefined) continue;
    const firstNewOutcome = outcomes.length;
    await runAttempt(replacement);
    for (const outcome of outcomes.slice(firstNewOutcome)) {
      await settleOutcome(outcome);
    }
  }
  manifests.sort((firstManifest, secondManifest) =>
    firstManifest.runId < secondManifest.runId
      ? -1
      : firstManifest.runId > secondManifest.runId
        ? 1
        : 0,
  );
  // The close-time retention contract (a harness error needs a started or
  // finished same-seed replacement) is not optional. Archive existence is
  // verified at close; the content reader additionally binds archive bytes.
  const archiveExists = options.dataDir === undefined ? undefined : existsSync;
  let archiveContentSeal: string | undefined;
  if (options.archiveContentReader === undefined) {
    assertSeasonCloseable(live, undefined, archiveExists);
  } else {
    const contents = await readSeasonArchiveContents(
      live,
      options.archiveContentReader,
    );
    const readArchiveContent = (archivePath: string): string => {
      const content = contents.get(archivePath);
      if (content === undefined) {
        throw new Error(`No archive content available for ${archivePath}`);
      }
      return content;
    };
    archiveContentSeal = assertSeasonCloseable(
      live,
      readArchiveContent,
      archiveExists,
    ).archiveSeal;
  }
  const manifestPath =
    options.dataDir === undefined
      ? null
      : await writeSeasonManifest(
          options.dataDir,
          resolveSeasonId(ordered, manifests),
          manifests,
          options.manifestGeneratedAt,
          archiveContentSeal,
          requestedBaseSeeds,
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

async function readSeasonArchiveContents(
  attempts: readonly SeasonModelAttempt[],
  readContent: (path: string) => Promise<Uint8Array>,
): Promise<Map<string, string>> {
  const contents = new Map<string, string>();
  for (const path of new Set(
    attempts
      .map((attempt) => attempt.archivePath)
      .filter(
        (archivePath): archivePath is string => archivePath !== undefined,
      ),
  )) {
    contents.set(path, new TextDecoder().decode(await readContent(path)));
  }
  return contents;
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
  secrets: readonly string[] = [],
): Promise<Record<string, SeasonModelPreflight>> {
  if (!enabled) return {};
  const models = [...new Set(attempts.map((attempt) => attempt.modelKey))];
  const results: Record<string, SeasonModelPreflight> = {};
  for (const modelKey of models) {
    let adapter: ProviderAdapter;
    try {
      adapter = resolveAdapter(modelKey);
    } catch (error) {
      // A model whose adapter cannot even be constructed has failed preflight:
      // the matrix must abort before any attempt runs.
      results[modelKey] = {
        provider: 'unknown',
        modelKey,
        ok: false,
        errors: [
          redactProviderText(
            error instanceof Error ? error.message : String(error),
            secrets,
          ),
        ],
        warnings: [],
        contextTokens: null,
        contextSource: 'unknown',
        supportsTools: null,
      };
      continue;
    }
    try {
      const report = await preflightProvider(adapter, modelKey, undefined, {
        probe: false,
        timeoutMs,
        secrets,
        ...(signal === undefined ? {} : { signal }),
      });
      results[modelKey] = {
        provider: adapter.name,
        modelKey,
        ok: report.ok,
        errors: [...report.errors],
        warnings: [...report.warnings],
        contextTokens: report.metadata.contextTokens,
        contextSource: report.metadata.contextSource,
        supportsTools: report.metadata.supportsTools,
      };
    } catch (error) {
      results[modelKey] = {
        provider: adapter.name,
        modelKey,
        ok: false,
        errors: [
          redactProviderText(
            error instanceof Error ? error.message : String(error),
            secrets,
          ),
        ],
        warnings: [],
        contextTokens: null,
        contextSource: 'unknown',
        supportsTools: null,
      };
    }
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

/** Reconstructs the declared base-seed order from the planned attempts. */
function declaredBaseSeeds(
  attempts: readonly SeasonModelAttempt[],
): readonly string[] {
  const byIndex = new Map<number, string>();
  for (const attempt of attempts) {
    if (attempt.baseSeed !== undefined && attempt.seedIndex !== undefined) {
      byIndex.set(attempt.seedIndex, attempt.baseSeed);
    }
  }
  return [...byIndex.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([, seed]) => seed);
}

/**
 * Loads the committed base-seed order from an existing season manifest.
 * Returns undefined when no manifest exists yet (a fresh or crashed season).
 */
async function readPreviousBaseSeeds(
  dataDir: string,
  seasonId: string,
): Promise<readonly string[] | undefined> {
  try {
    const bundle = await readSeasonManifest(dataDir, seasonId, {
      verifyArchives: false,
    });
    return bundle.baseSeeds;
  } catch (error) {
    if (
      error instanceof Error &&
      'code' in error &&
      (error as { readonly code?: unknown }).code === 'ENOENT'
    ) {
      return undefined;
    }
    throw error;
  }
}

/** Raised when a terminal progress record cannot be durably appended. */
class SeasonProgressWriteError extends Error {
  constructor(runId: string, cause: unknown) {
    super(
      `Failed to persist season progress for ${runId}: ${
        cause instanceof Error ? cause.message : String(cause)
      }`,
      { cause },
    );
    this.name = 'SeasonProgressWriteError';
  }
}

function modelGroupKey(manifest: AttemptManifest): string {
  return JSON.stringify([manifest.provider, manifest.modelKey]);
}

/**
 * Per-provider-model median terminal NAV across executed manifests.
 *
 * Keyed by provider + modelKey: two providers serving the same model name
 * must not merge into one median. Medians read the scored terminal NAV, not
 * the snapshot mark, so holding-vs-forced can never disagree here.
 */
/** Per-model median NAV with the sample it was computed from. */
export interface MedianNavByModel {
  readonly value: number;
  readonly runCount: number;
  /** True below the published ranked-attempt minimum; never suppressed. */
  readonly smallSample: boolean;
}

export function medianNavByModel(
  manifests: readonly AttemptManifest[],
): Record<string, MedianNavByModel> {
  const byModel = groupBy(
    manifests.filter((manifest) => isRankable(manifest)),
    modelGroupKey,
  );
  return mapValues(byModel, (group) => ({
    // Season rankings use one forced-liquidation basis for completed and
    // bankrupt outcomes; legacy manifests without dual bases fall back.
    value: medianTerminalNavCents(
      group.map(
        (manifest) =>
          manifest.score.terminalBases?.forced.total ??
          manifest.score.terminal.total,
      ),
    ),
    runCount: group.length,
    smallSample: isSmallRankedSample(countRankedSamples(group)),
  }));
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
  /** Days sharing one conversation; absent means the 1-day default. */
  readonly sessionSpanDays?: number;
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
  const byModel = groupBy(manifests, modelGroupKey);
  return Object.values(byModel)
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
        medianNavCents: medians[modelGroupKey(first)]?.value ?? 0,
        ...(first.modelSettings?.sessionSpanDays === undefined
          ? {}
          : { sessionSpanDays: first.modelSettings.sessionSpanDays }),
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
