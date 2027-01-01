/**
 * Pilot evaluation design and runner. Official policy: N=5 (odd, so the median
 * is a real attempt) with median aggregation; means are diagnostics only and
 * never rank models. The pilot never ranks models for publication, only judges
 * whether the setup is stable enough for a full season. No provider calls.
 */
import { countBy } from 'remeda';
import { canonicalHash } from '../core/canonical.ts';
import { MIN_RANKED_ATTEMPTS } from '../runner/rankability.ts';
import { median as pilotMedian } from '../runner/stats.ts';
import type { AttemptManifest } from './orchestration.ts';

// @lat: [[season-workflows#Season workflows#Pilots and human baselines]]
/**
 * Official pilot run count: odd so the median is a real attempt. Pinned to the
 * publication minimum with a literal annotation, so the two constants cannot
 * drift without a compile error.
 */
export const PILOT_OFFICIAL_N: 5 = MIN_RANKED_ATTEMPTS;

/** Official aggregation policy: median of N, never the mean. */
export const PILOT_AGGREGATION_POLICY = 'median-of-N' as const;

export interface PilotCapabilityEvidence {
  readonly batchedItems?: boolean;
  readonly multiDaySleep?: boolean;
}

/** Structured pilot attempt exchanged between pilot callers. */
export interface PilotAttempt {
  /** Source manifest run ID; distinguishes a replaced harness failure. */
  readonly runId?: string;
  readonly provider: string;
  readonly modelKey: string;
  readonly seed: string;
  readonly runNumber: number;
  readonly navCents: number;
  readonly failed: boolean;
  readonly failureClass: string | null;
  readonly costCents: number | null;
  readonly latencyMs: number;
  readonly batchedItems: boolean | null;
  readonly multiDaySleep: boolean | null;
  readonly capabilityEvidence?: PilotCapabilityEvidence;
}

/** Structured pilot model stats exchanged between pilot callers. */
export interface PilotModelStats {
  readonly provider: string;
  readonly modelKey: string;
  readonly runCount: number;
  readonly seeds: readonly string[];
  readonly medianNavCents: number;
  readonly meanNavCents: number;
  readonly varianceNavCents: number;
  readonly minNavCents: number;
  readonly maxNavCents: number;
  readonly failureRate: number;
  readonly failureClasses: Readonly<Record<string, number>>;
  readonly meanCostCents: number | null;
  readonly meanLatencyMs: number;
  readonly batchedItemsRate: number | null;
  readonly multiDaySleepRate: number | null;
  readonly capabilityEvidence?: PilotCapabilityEvidence;
}

/** Structured pilot recommendation exchanged between pilot callers. */
export interface PilotRecommendation {
  readonly officialN: typeof PILOT_OFFICIAL_N;
  readonly policy: typeof PILOT_AGGREGATION_POLICY;
  readonly stable: boolean;
  readonly reason: string;
}

/** Structured pilot report exchanged between pilot callers. */
export interface PilotReport {
  readonly schemaVersion: 1;
  readonly fingerprint: string;
  readonly models: readonly PilotModelStats[];
  readonly sharedSeeds: readonly string[];
  readonly repeatsPerSeed: number;
  readonly recommendation: PilotRecommendation;
}

/** Median of a non-empty sample (single shared definition; see runner/stats.ts). */
export { pilotMedian };

/** Population variance of a sample; 0 for a single observation. */
export function pilotVariance(values: readonly number[]): number {
  if (values.length === 0) {
    throw new RangeError('pilot variance requires at least one value');
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return (
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length
  );
}

/** Projects scored season manifests into pilot attempts (tokens proxy cost). */
export function pilotAttemptsFromManifests(
  manifests: readonly AttemptManifest[],
  priceCentsPerToken?: number,
  capabilityEvidence?: Readonly<Record<string, PilotCapabilityEvidence>>,
): PilotAttempt[] {
  return manifests.map((manifest, index) => {
    const evidence =
      capabilityEvidence?.[manifest.runId] ??
      capabilityEvidence?.[manifest.modelKey];
    return {
      runId: manifest.runId,
      provider: manifest.provider,
      modelKey: manifest.modelKey,
      seed: manifest.seed,
      runNumber: manifest.runNumber ?? index + 1,
      navCents: manifest.navCents,
      failed: manifest.excludedFromRanking,
      failureClass: manifest.failureClass,
      costCents:
        priceCentsPerToken === undefined
          ? null
          : Math.round(manifest.usage.totalTokens * priceCentsPerToken),
      latencyMs: manifest.latencyMs,
      batchedItems: evidence?.batchedItems ?? null,
      multiDaySleep: evidence?.multiDaySleep ?? null,
      ...(evidence === undefined ? {} : { capabilityEvidence: evidence }),
    };
  });
}

/** Groups pilot attempts by model and summarizes cost/variance/failures. */
export function evaluatePilot(attempts: readonly PilotAttempt[]): PilotReport {
  if (attempts.length === 0) {
    throw new RangeError('pilot evaluation requires at least one attempt');
  }
  const seenAttempts = new Set<string>();
  for (const attempt of attempts) {
    // A same-seed replacement reuses (provider, modelKey, seed, runNumber) but
    // is a distinct run; its run ID keeps it from looking like a duplicate row.
    const identity = JSON.stringify([
      attempt.provider,
      attempt.modelKey,
      attempt.seed,
      attempt.runNumber,
      attempt.runId ?? null,
    ]);
    if (seenAttempts.has(identity)) {
      throw new RangeError(
        `duplicate pilot attempt: ${attempt.provider}/${attempt.modelKey} seed=${attempt.seed} run=${attempt.runNumber}`,
      );
    }
    seenAttempts.add(identity);
  }
  const byModel = new Map<string, PilotAttempt[]>();
  for (const attempt of attempts) {
    const key = JSON.stringify([attempt.provider, attempt.modelKey]);
    const group = byModel.get(key);
    if (group === undefined) byModel.set(key, [attempt]);
    else group.push(attempt);
  }
  const models: PilotModelStats[] = [...byModel.values()].map((group) => {
    const head = group[0];
    if (head === undefined) {
      throw new RangeError('pilot model group must not be empty');
    }
    const { provider, modelKey } = head;
    const navs = group.map((attempt) => attempt.navCents);
    const failures = group.filter((attempt) => attempt.failed);
    const failureClasses = countBy(
      failures,
      (attempt) => attempt.failureClass ?? 'unknown',
    );
    const costs = group
      .map((attempt) => attempt.costCents)
      .filter((cost): cost is number => cost !== null);
    const batched = group.filter((attempt) => attempt.batchedItems !== null);
    const slept = group.filter((attempt) => attempt.multiDaySleep !== null);
    const evidence = group.find(
      (attempt) => attempt.capabilityEvidence !== undefined,
    )?.capabilityEvidence;
    return {
      provider,
      modelKey,
      runCount: group.length,
      seeds: [...new Set(group.map((attempt) => attempt.seed))].sort(),
      medianNavCents: pilotMedian(navs),
      meanNavCents: Math.round(
        navs.reduce((sum, nav) => sum + nav, 0) / navs.length,
      ),
      varianceNavCents: Math.round(pilotVariance(navs)),
      minNavCents: Math.min(...navs),
      maxNavCents: Math.max(...navs),
      failureRate: failures.length / group.length,
      failureClasses,
      meanCostCents:
        costs.length === 0
          ? null
          : Math.round(
              costs.reduce((sum, cost) => sum + cost, 0) / costs.length,
            ),
      meanLatencyMs: Math.round(
        group.reduce((sum, attempt) => sum + attempt.latencyMs, 0) /
          group.length,
      ),
      batchedItemsRate:
        batched.length === 0
          ? null
          : batched.filter((attempt) => attempt.batchedItems === true).length /
            batched.length,
      multiDaySleepRate:
        slept.length === 0
          ? null
          : slept.filter((attempt) => attempt.multiDaySleep === true).length /
            slept.length,
      ...(evidence === undefined ? {} : { capabilityEvidence: evidence }),
    };
  });
  models.sort((left, right) =>
    left.provider !== right.provider
      ? left.provider < right.provider
        ? -1
        : 1
      : left.modelKey < right.modelKey
        ? -1
        : left.modelKey > right.modelKey
          ? 1
          : 0,
  );
  const sharedSeeds = [
    ...new Set(attempts.map((attempt) => attempt.seed)),
  ].sort();
  const modelGroupKeys = [
    ...new Set(
      attempts.map((attempt) =>
        JSON.stringify([attempt.provider, attempt.modelKey]),
      ),
    ),
  ];
  const repeatsPerSeed = Math.min(
    ...sharedSeeds.flatMap((seed) =>
      modelGroupKeys.map(
        (groupKey) =>
          new Set(
            attempts
              .filter(
                (attempt) =>
                  attempt.seed === seed &&
                  JSON.stringify([attempt.provider, attempt.modelKey]) ===
                    groupKey,
              )
              .map((attempt) => attempt.runNumber),
          ).size,
      ),
    ),
  );
  const unstable = models.filter(
    (model) => model.failureRate > 0.2 || model.runCount < PILOT_OFFICIAL_N,
  );
  const tooFewRepeats = repeatsPerSeed < 2;
  const problems: string[] = [];
  if (unstable.length > 0) {
    problems.push(
      `unstable models: ${unstable.map((model) => `${model.provider === '' ? model.modelKey : `${model.provider}/${model.modelKey}`} (n=${model.runCount}, failures=${Math.round(model.failureRate * 100)}%)`).join(', ')}`,
    );
  }
  if (tooFewRepeats) {
    problems.push(`fewer than 2 shared-seed repeats (${repeatsPerSeed})`);
  }
  const recommendation: PilotRecommendation =
    problems.length === 0
      ? {
          officialN: PILOT_OFFICIAL_N,
          policy: PILOT_AGGREGATION_POLICY,
          stable: true,
          reason: `every model finished ${PILOT_OFFICIAL_N}+ attempts with failure rate <= 20%; ${repeatsPerSeed} shared-seed repeats; median-of-${PILOT_OFFICIAL_N} stands`,
        }
      : {
          officialN: PILOT_OFFICIAL_N,
          policy: PILOT_AGGREGATION_POLICY,
          stable: false,
          reason: `${problems.join('; ')}; fix harnesses before the full season`,
        };
  return {
    schemaVersion: 1,
    fingerprint: canonicalHash({
      models: models.map((model) => ({
        provider: model.provider,
        modelKey: model.modelKey,
        runCount: model.runCount,
        medianNavCents: model.medianNavCents,
      })),
      sharedSeeds,
    }),
    models,
    sharedSeeds,
    repeatsPerSeed,
    recommendation,
  };
}
