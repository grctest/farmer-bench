import { isRecord } from '../core/records.ts';
import {
  countRankedSamples,
  isRankable,
  type RankabilityRecord,
  type RankedSampleIdentity,
} from '../runner/rankability.ts';

/**
 * Independent V10 count from a sealed attempts manifest. The smallest
 * per-provider-model ranked sample decides the count, so a merged bucket or
 * a padded board row cannot raise the apparent sample. A sample is one
 * effective seed (with its replicate index): a same-seed replacement
 * collapses into its original while every replicate counts. Accepts a season
 * manifest bundle, a bare attempts array, or an object carrying `attempts`;
 * anything else yields 0 so V10 fails closed.
 */
export function rankedAttemptCountFromManifest(value: unknown): number {
  const attempts: readonly unknown[] =
    isRecord(value) && Array.isArray(value['attempts'])
      ? value['attempts']
      : Array.isArray(value)
        ? value
        : [];
  const perModel = new Map<string, RankedSampleIdentity[]>();
  for (const attempt of attempts) {
    if (!isRecord(attempt)) continue;
    if (!isRankable(attempt as unknown as RankabilityRecord)) continue;
    const provider = attempt['provider'];
    const modelKey = attempt['modelKey'];
    if (typeof provider !== 'string' || typeof modelKey !== 'string') continue;
    // Two providers serving the same model name are distinct ranked models:
    // the minimum sample must hold per provider-model, never on a merged
    // bare-model bucket.
    const key = JSON.stringify([provider, modelKey]);
    const group = perModel.get(key) ?? [];
    group.push({
      ...(typeof attempt['seed'] === 'string' ? { seed: attempt['seed'] } : {}),
      ...(typeof attempt['baseSeed'] === 'string'
        ? { baseSeed: attempt['baseSeed'] }
        : {}),
      ...(typeof attempt['runNumber'] === 'number'
        ? { runNumber: attempt['runNumber'] }
        : {}),
      ...(typeof attempt['runId'] === 'string'
        ? { runId: attempt['runId'] }
        : {}),
    });
    perModel.set(key, group);
  }
  const counts = [...perModel.values()].map(countRankedSamples);
  return counts.length === 0 ? 0 : Math.min(...counts);
}
