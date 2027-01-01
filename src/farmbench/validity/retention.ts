/** Immutable evidence retention and discovery helpers (M13-06). */
import { canonicalHash } from '../core/canonical.ts';

/** Published retention policy exposed to orientation tools and reports. */
export const RETENTION_POLICY = {
  replacementOnlyForHarnessError: true,
  requiresSameSeed: true,
  requiresOriginalEvidenceRetained: true,
  overwritesHistoricalEvidence: false,
} as const;

/** Structured retained evidence record exchanged between retention callers. */
export interface RetainedEvidenceRecord {
  readonly runId: string;
  readonly seasonId: string;
  readonly modelKey: string;
  /** Effective run seed; a replacement must reuse the failed attempt's seed. */
  readonly seed?: string;
  readonly archivePath?: string;
  readonly transcriptPath?: string;
  readonly failed?: boolean;
  readonly failureClass?: string;
  readonly replacementOfRunId?: string;
}

/** Structured evidence index exchanged between retention callers. */
export interface EvidenceIndex {
  readonly records: ReadonlyMap<string, RetainedEvidenceRecord>;
  readonly fingerprint: string;
}

/** Indexes retained records by run id and rejects duplicate identity. */
export function indexRetainedEvidence(
  records: readonly RetainedEvidenceRecord[],
  options: { readonly validatePaths?: boolean } = {},
): EvidenceIndex {
  const indexed = new Map<string, RetainedEvidenceRecord>();
  for (const record of records) {
    if (record.runId.length === 0) {
      throw new TypeError('retained evidence run id must be non-empty');
    }
    if (indexed.has(record.runId)) {
      throw new TypeError(`retained evidence duplicates ${record.runId}`);
    }
    if (
      options.validatePaths === true &&
      record.archivePath === undefined &&
      record.transcriptPath === undefined
    ) {
      throw new TypeError(`retained evidence ${record.runId} has no bytes`);
    }
    indexed.set(record.runId, record);
  }
  return {
    records: indexed,
    fingerprint: canonicalHash(
      [...indexed.values()].sort((left, right) =>
        left.runId < right.runId ? -1 : left.runId > right.runId ? 1 : 0,
      ),
    ),
  };
}

/** Discovers evidence for a run without trusting a path supplied by a model. */
export function discoverRetainedEvidence(
  index: EvidenceIndex,
  runId: string,
): RetainedEvidenceRecord {
  const record = index.records.get(runId);
  if (record === undefined) {
    throw new RangeError(`no retained evidence for run ${runId}`);
  }
  if (record.archivePath === undefined && record.transcriptPath === undefined) {
    throw new Error(`run ${runId} has no retained archive or transcript`);
  }
  return record;
}

// @lat: [[validity-evidence#Validity evidence#Errata and retention]]
/**
 * Only a verified harness error can be replaced, and only on the same seed.
 * The original evidence record is retained beside its replacement.
 */
export function assertReplacementOnlyForHarnessError(input: {
  readonly failed: RetainedEvidenceRecord;
  readonly replacement: RetainedEvidenceRecord;
  readonly sameSeed: boolean;
}): void {
  if (input.failed.failureClass !== 'harness_error') {
    throw new Error('only a harness_error attempt can be replaced');
  }
  if (input.failed.failed !== true) {
    throw new Error('replacement source must be a failed attempt');
  }
  if (!input.sameSeed) {
    throw new Error('harness replacement must reuse the original seed');
  }
  if (input.replacement.replacementOfRunId !== input.failed.runId) {
    throw new Error('replacement record must link to the failed run');
  }
  if (
    input.failed.archivePath === undefined &&
    input.failed.transcriptPath === undefined
  ) {
    throw new Error('failed attempt must retain evidence before replacement');
  }
}

export function assertReplacementChain(
  index: EvidenceIndex,
  failedRunId: string,
  replacementRunId: string,
): void {
  const failed = discoverRetainedEvidence(index, failedRunId);
  const replacement = discoverRetainedEvidence(index, replacementRunId);
  assertReplacementOnlyForHarnessError({
    failed,
    replacement,
    // Seed identity, not season identity; an unknown seed fails closed.
    sameSeed: failed.seed !== undefined && failed.seed === replacement.seed,
  });
}
