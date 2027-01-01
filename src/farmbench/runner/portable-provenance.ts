/** Machine-independent scored provenance projection for portable seals. */
import type { UnknownRecord } from 'type-fest';
import { canonicalHash } from '../core/canonical.ts';
import { SCORING_POLICY_HASH } from '../engine/scoring.ts';
import { ENGINE_VERSION } from '../version.ts';
import { normalizeRunUsage } from './run-usage.ts';

/** Structured scored provenance fields shared by manifests and result records. */
export interface PortableProvenanceSource {
  readonly runId?: unknown;
  readonly seasonId?: unknown;
  readonly provider?: unknown;
  readonly modelKey?: unknown;
  readonly runNumber?: unknown;
  readonly score?: unknown;
  readonly conduct?: unknown;
  readonly stewardship?: unknown;
  readonly usage?: unknown;
  readonly excludedFromRanking?: unknown;
  readonly failureClass?: unknown;
}

const PORTABLE_PROVENANCE_DOMAIN = 'farmbench-portable-provenance-v1';

const PORTABLE_SCORED_FIELDS = [
  'runId',
  'seasonId',
  'provider',
  'modelKey',
  'runNumber',
  'score',
  'conduct',
  'stewardship',
] as const;

function portableUsage(value: unknown): UnknownRecord | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const usage = value as {
    readonly promptTokens?: unknown;
    readonly completionTokens?: unknown;
    readonly totalTokens?: unknown;
  };
  if (
    typeof usage.promptTokens !== 'number' ||
    typeof usage.completionTokens !== 'number' ||
    typeof usage.totalTokens !== 'number'
  ) {
    return undefined;
  }
  const normalized = normalizeRunUsage({
    promptTokens: usage.promptTokens,
    completionTokens: usage.completionTokens,
    totalTokens: usage.totalTokens,
  });
  return {
    promptTokens: normalized.promptTokens,
    completionTokens: normalized.completionTokens,
    totalTokens: normalized.totalTokens,
  };
}

export function portableProvenanceFields(
  input: PortableProvenanceSource,
): Readonly<UnknownRecord> {
  const scoredCore: UnknownRecord = {};
  for (const field of PORTABLE_SCORED_FIELDS) {
    const value = input[field];
    if (value !== undefined) scoredCore[field] = value;
  }
  const usage = portableUsage(input.usage);
  if (usage !== undefined) scoredCore['usage'] = usage;
  if (input.excludedFromRanking === true) {
    scoredCore['excludedFromRanking'] = true;
  }
  const failureClass = input.failureClass;
  if (typeof failureClass === 'string' && failureClass.length > 0) {
    scoredCore['failureClass'] = failureClass;
  }
  return {
    domain: PORTABLE_PROVENANCE_DOMAIN,
    engineVersion: ENGINE_VERSION,
    scoringHash: SCORING_POLICY_HASH,
    scoredCore,
  };
}

// @lat: [[validity#Validity#Publication and validity#Portable seal verification]]
export function portableProvenanceHash(
  input: PortableProvenanceSource,
): string {
  return canonicalHash(portableProvenanceFields(input));
}
