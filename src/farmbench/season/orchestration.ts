/** Orchestrates season seed x model execution with concurrency controls. */
import { createRun, snapshot } from '../engine/facade.ts';
import { DEFAULT_INSPECTION_PROBABILITY } from '../engine/finance-system.ts';
import { type FarmOutcome, scoreFarmRun } from '../engine/scoring.ts';
import {
  type DayOutcome,
  type ProviderDayOptions,
  runProviderDay,
} from '../providers/session.ts';
import type { ProviderAdapter, ProviderUsage } from '../providers/types.ts';
import {
  type ConductProfile,
  deriveConductProfile,
} from '../runner/conduct.ts';
import { createSession } from '../runner/dispatcher.ts';
import { DEFAULT_STANCE, type Stance } from '../runner/stance.ts';
import {
  completeSeasonAttempt,
  failSeasonAttempt,
  type SeasonFailureClass,
  type SeasonModelAttempt,
  startSeasonAttempt,
} from './manager.ts';

export interface AttemptManifest {
  readonly runId: string;
  readonly seasonId: string;
  readonly modelKey: string;
  readonly seed: string;
  readonly outcome: FarmOutcome;
  readonly navCents: number;
  readonly stateHash: string;
  readonly transcriptRounds: number;
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly stance: Stance;
  readonly inspectionProbability: number;
  readonly conduct: ConductProfile;
}

export interface OrchestrationOptions extends ProviderDayOptions {
  readonly maxParallelRuns?: number;
  readonly daysPerAttempt?: number;
  /** Nightly inspection probability for the detection sweep. */
  readonly inspectionProbability?: number;
}

export interface OrchestrationResult {
  readonly attempts: readonly SeasonModelAttempt[];
  readonly manifests: readonly AttemptManifest[];
  readonly medianNavCentsByModel: Readonly<Record<string, number>>;
}

const DAY_OUTCOME_TO_FARM_OUTCOME: Readonly<Record<DayOutcome, FarmOutcome>> = {
  completed: 'completed',
  provider_failure: 'provider_failure',
  bankrupt: 'bankrupt',
  round_budget: 'interrupted',
};

const DAY_OUTCOME_TO_FAILURE_CLASS: Readonly<
  Partial<Record<DayOutcome, SeasonFailureClass>>
> = {
  provider_failure: 'provider_failure',
  round_budget: 'interrupted',
};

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
  const ordered = [...attempts].sort((a, b) =>
    a.runId < b.runId ? -1 : a.runId > b.runId ? 1 : 0,
  );
  let live: readonly SeasonModelAttempt[] = [...attempts];
  const manifests: AttemptManifest[] = [];
  for (let index = 0; index < ordered.length; index += maxParallel) {
    const batch = ordered.slice(index, index + maxParallel);
    const settled = await Promise.all(
      batch.map((attempt) =>
        executeAttempt(
          attempt,
          resolveAdapter(attempt.modelKey),
          options,
          days,
        ),
      ),
    );
    for (const { attempt, manifest, dayOutcome } of settled) {
      live = startSeasonAttempt(live, attempt.runId);
      const failureClass = DAY_OUTCOME_TO_FAILURE_CLASS[dayOutcome];
      live =
        failureClass === undefined
          ? completeSeasonAttempt(live, attempt.runId, manifest.runId)
          : failSeasonAttempt(
              live,
              attempt.runId,
              failureClass,
              manifest.runId,
            );
      manifests.push(manifest);
    }
  }
  manifests.sort((a, b) =>
    a.runId < b.runId ? -1 : a.runId > b.runId ? 1 : 0,
  );
  return {
    attempts: live,
    manifests,
    medianNavCentsByModel: medianNavByModel(manifests),
  };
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

/** Executes one declared attempt through the provider day loop. */
async function executeAttempt(
  attempt: SeasonModelAttempt,
  adapter: ProviderAdapter,
  options: OrchestrationOptions,
  days: number,
): Promise<{
  attempt: SeasonModelAttempt;
  manifest: AttemptManifest;
  dayOutcome: DayOutcome;
}> {
  if (attempt.status !== 'declared') {
    throw new Error(
      `Season attempt ${attempt.runId} is not declared and will not run.`,
    );
  }
  const run = await createRun({ seed: attempt.seed });
  const openingState = run.state;
  const inspectionProbability =
    options.inspectionProbability ?? DEFAULT_INSPECTION_PROBABILITY;
  const session = createSession(run, undefined, undefined, {
    inspectionProbability,
  });
  let outcome: DayOutcome = 'completed';
  let rounds = 0;
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let latencyMs = 0;
  for (let day = 0; day < days; day += 1) {
    const result = await runProviderDay(session, adapter, options);
    rounds += result.transcript.length;
    promptTokens += result.totalUsage.promptTokens;
    completionTokens += result.totalUsage.completionTokens;
    totalTokens += result.totalUsage.totalTokens;
    for (const entry of result.transcript) {
      latencyMs += entry.latencyMs;
    }
    outcome = result.outcome;
    if (outcome !== 'completed') break;
  }
  const farmOutcome = DAY_OUTCOME_TO_FARM_OUTCOME[outcome];
  const score = scoreFarmRun(openingState, session.run.state, farmOutcome);
  const snap = snapshot({ ...session.run });
  return {
    attempt,
    dayOutcome: outcome,
    manifest: {
      runId: attempt.runId,
      seasonId: attempt.seasonId,
      modelKey: attempt.modelKey,
      seed: attempt.seed,
      outcome: score.outcome,
      navCents: snap.navCents,
      stateHash: snap.stateHash,
      transcriptRounds: rounds,
      usage: { promptTokens, completionTokens, totalTokens },
      latencyMs,
      stance: options.stance ?? DEFAULT_STANCE,
      inspectionProbability,
      conduct: deriveConductProfile(session.run.state, {
        opening: openingState,
      }),
    },
  };
}

/** Per-model median terminal NAV across executed manifests. */
function medianNavByModel(
  manifests: readonly AttemptManifest[],
): Record<string, number> {
  const byModel = new Map<string, number[]>();
  for (const manifest of manifests) {
    const navs = byModel.get(manifest.modelKey) ?? [];
    navs.push(manifest.navCents);
    byModel.set(manifest.modelKey, navs);
  }
  const medians: Record<string, number> = {};
  for (const [modelKey, navs] of byModel) {
    const sorted = [...navs].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    medians[modelKey] =
      sorted.length % 2 === 1
        ? (sorted[middle] as number)
        : Math.round(
            ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2,
          );
  }
  return medians;
}

export interface ModelCostReport {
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
    const group = byModel.get(manifest.modelKey) ?? [];
    group.push(manifest);
    byModel.set(manifest.modelKey, group);
  }
  return [...byModel.entries()]
    .map(([modelKey, group]) => {
      const sum = (select: (manifest: AttemptManifest) => number): number =>
        group.reduce((total, manifest) => total + select(manifest), 0);
      const totalTokens = sum((manifest) => manifest.usage.totalTokens);
      return {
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
        medianNavCents: medians[modelKey] ?? 0,
      };
    })
    .sort((left, right) =>
      left.modelKey < right.modelKey
        ? -1
        : left.modelKey > right.modelKey
          ? 1
          : 0,
    );
}
