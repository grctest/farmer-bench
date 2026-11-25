/** Executes one season attempt and seals its manifest.
 *
 * Purpose: keep provider-day loops, harness recovery, provenance, and archive
 * sealing out of the orchestration scheduler. Orchestration imports the public
 * entry points from here; a type-only import back avoids a runtime cycle.
 *
 * Owner: season/attempt.ts.
 */
/** Orchestrates season seed x model execution with concurrency controls. */
import { join } from 'node:path';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { absoluteRunDay } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { HarnessError } from '../core/errors.ts';
import {
  type FallbackWarning,
  withFallbackWarnings,
} from '../core/fallback-warnings.ts';
import { createRun, stateHash } from '../engine/facade.ts';
import { DEFAULT_INSPECTION_PROBABILITY } from '../engine/finance-system.ts';
import type { LedgerEntry } from '../engine/ledger.ts';
import {
  type FarmOutcome,
  type FarmScoreBreakdown,
  SCORING_POLICY_HASH,
  scoreFarmRun,
  type TerminalSettlement,
  terminalSettlementPayout,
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
import type { ProviderAdapter } from '../providers/types.ts';
import { deriveConductProfile } from '../runner/conduct.ts';
import {
  createSession,
  sessionOperatorTelemetry,
  snapshotSessionGrid,
} from '../runner/dispatcher.ts';
import { classifyFailure } from '../runner/failure-classification.ts';
import { shouldExcludeFromRanking } from '../runner/rankability.ts';
import {
  buildResultProvenance,
  canonicalModelSettingsJson,
  normalizeRunUsage,
  type ResultProvenance,
} from '../runner/results.ts';
import { DEFAULT_STANCE } from '../runner/stance.ts';
import { buildStewardshipReport } from '../runner/stewardship.ts';
import { ENGINE_VERSION } from '../version.ts';
import type { SeasonFailureClass, SeasonModelAttempt } from './manager.ts';
import { attemptContentHash } from './manifests.ts';
// @lat: [[provenance-integrity#Provenance and integrity#Cross-linking]]
// @lat: [[scoring#Scoring and benchmark#Season orchestration]]
import type {
  AttemptManifest,
  OrchestrationOptions,
  SeasonModelPreflight,
} from './orchestration.ts';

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
  if (failureClass === 'context_overflow') return 'context_overflow';
  if (failureClass === 'round_budget') return 'round_budget';
  if (failureClass === 'no_action_response') return 'no_action_response';
  return classifyFailure({
    hasProviderError: outcome === 'provider_failure',
    interrupted: outcome === 'interrupted',
    agentFailure: outcome === 'agent_failure',
  });
}

/** Harness failure carrying the provider identity and opening state for audit. */
export class AttemptHarnessFailure extends Error {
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

const DAY_OUTCOME_TO_FARM_OUTCOME: Readonly<Record<DayOutcome, FarmOutcome>> = {
  completed: 'completed',
  provider_failure: 'provider_failure',
  bankrupt: 'bankrupt',
  round_budget: 'interrupted',
  agent_failure: 'agent_failure',
  context_overflow: 'agent_failure',
  interrupted: 'interrupted',
};

/** Optional settlement inputs; absent values are default-neutral. */
export interface TerminalSettlementConfig {
  readonly liquidationDay?: number;
  readonly terminalDay?: number;
  readonly deferredSaleExposureCents?: number;
}

/** Ledger/cash result of posting a terminal forced-liquidation payout. */
export interface TerminalSettlementPosting {
  readonly settlement: TerminalSettlement;
  readonly ledgerEntries: readonly LedgerEntry[];
  readonly cashAfterCents: number;
}

/** Attempt manifest augmented with the optional terminal settlement posting. */
export interface AttemptSettlementManifest extends AttemptManifest {
  readonly terminalSettlement?: TerminalSettlementPosting;
}

/**
 * Posts a terminal settlement only on the forced-liquidation basis. Holding
 * attempts return undefined so golden and reference artifacts stay unchanged.
 */
export function terminalSettlementPosting(
  state: FarmState,
  basis: NavBasis,
  config: TerminalSettlementConfig = {},
): TerminalSettlementPosting | undefined {
  if (basis !== 'forced') return undefined;
  const terminalDay =
    config.terminalDay ??
    absoluteRunDay(state.clock.yearIndex, state.clock.day);
  const settlement = terminalSettlementPayout(
    state,
    config.liquidationDay,
    terminalDay,
    config.deferredSaleExposureCents ?? 0,
  );
  const payout = settlement.settled ? settlement.payoutCents : 0;
  const ledgerEntries: readonly LedgerEntry[] =
    payout > 0
      ? [
          { accountId: 'cash', direction: 'debit', amountCents: payout },
          {
            accountId: 'capital_gains',
            direction: 'credit',
            amountCents: payout,
          },
        ]
      : [];
  return {
    settlement,
    ledgerEntries,
    cashAfterCents: state.finance.cashCents + payout,
  };
}

/**
 * Builds a persisted `harness_error` attempt manifest from the attempt's own
 * opening state. The attempt is recorded once with zero usage; nothing is
 * retried or reseeded, so a crash still leaves a complete, auditable matrix.
 */
export async function recordHarnessFailure(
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
export function fallbackHarnessManifest(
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

// @lat: [[architecture#Architecture#Module layers]]
// @lat: [[navigation#Navigation guide#Scoring, seasons, and validity]]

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
    scoringHash: SCORING_POLICY_HASH,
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
export async function executeAttempt(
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
    const attemptWarnings: string[] = [];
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
      for (const warning of result.telemetryErrors ?? []) {
        attemptWarnings.push(`telemetry: ${warning}`);
      }
      for (const warning of result.observerErrors ?? []) {
        attemptWarnings.push(`observer: ${warning}`);
      }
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
    const terminalSettlement = terminalSettlementPosting(
      session.run.state,
      navBasis,
    );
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
      ...(terminalSettlement === undefined ? {} : { terminalSettlement }),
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
      ...(attemptWarnings.length === 0
        ? {}
        : { attemptWarnings: [...attemptWarnings] }),
      ...(session.harnessErrors.length === 0
        ? {}
        : { harnessErrors: [...session.harnessErrors] }),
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
    let manifest: AttemptSettlementManifest = {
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
      opened.store.writeSnapshot(
        attempt.runId,
        session.run.state,
        snapshotSessionGrid(session),
      );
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
        opened.store.writeSnapshot(
          attempt.runId,
          session.run.state,
          snapshotSessionGrid(session),
        );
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
