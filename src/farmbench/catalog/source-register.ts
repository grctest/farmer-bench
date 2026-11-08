/** Registers one row per sourced constant with provenance and tolerance. */

export type SourceConfidence = 'low' | 'medium' | 'high';

export interface SourceRecord {
  readonly constantId: string;
  readonly source: string;
  readonly citation: string;
  readonly tolerancePct: number | null;
  readonly retrievedAtIso: string | null;
  readonly url: string | null;
  readonly confidence: SourceConfidence;
}

export interface SourceCoverage {
  readonly required: number;
  readonly covered: number;
  readonly coveragePct: number;
  readonly missing: readonly string[];
}

/**
 * Seed rows grounded in shipped code and catalogs. URLs stay null until a
 * real retrieval is recorded; citations use the plan-reference convention
 * already used across the engine.
 */
export const SOURCE_REGISTER: readonly SourceRecord[] = [
  {
    constantId: 'corn-mrtn-band-soybean-previous',
    source: 'isu_extension',
    citation: 'Plan 04 §2',
    tolerancePct: 10,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
  },
  {
    constantId: 'fall-anhydrous-max-soil-temp-c',
    source: 'isu_extension',
    citation: 'Plan 04 §2; calendar fall anhydrous window',
    tolerancePct: 5,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
  },
  {
    constantId: 'tile-install-cost-cents-per-acre',
    source: 'estimate',
    citation: 'engine provisional rate pending M2-14 replacement',
    tolerancePct: 50,
    retrievedAtIso: null,
    url: null,
    confidence: 'low',
  },
];

/** Validates one source row before it enters the register. */
export function assertSourceRecord(record: SourceRecord): void {
  if (record.constantId.length === 0) {
    throw new TypeError('source constant id must be non-empty');
  }
  if (record.source.length === 0 || record.citation.length === 0) {
    throw new TypeError(
      `source ${record.constantId} needs a source and citation`,
    );
  }
  if (
    record.tolerancePct !== null &&
    (!Number.isFinite(record.tolerancePct) || record.tolerancePct < 0)
  ) {
    throw new TypeError(
      `source ${record.constantId} tolerance is out of range`,
    );
  }
  if (
    record.retrievedAtIso !== null &&
    Number.isNaN(Date.parse(record.retrievedAtIso))
  ) {
    throw new TypeError(
      `source ${record.constantId} retrieval date is invalid`,
    );
  }
  if (record.url !== null && !/^https?:\/\/\S+$/.test(record.url)) {
    throw new TypeError(`source ${record.constantId} URL is invalid`);
  }
}

/** Validates a whole register: rows valid and constant IDs unique. */
export function assertSourceRegister(records: readonly SourceRecord[]): void {
  const seen = new Set<string>();
  for (const record of records) {
    assertSourceRecord(record);
    if (seen.has(record.constantId)) {
      throw new TypeError(`source register duplicates ${record.constantId}`);
    }
    seen.add(record.constantId);
  }
}

/** Finds the source row for a constant, or null when untracked. */
export function findSource(
  records: readonly SourceRecord[],
  constantId: string,
): SourceRecord | null {
  return records.find((record) => record.constantId === constantId) ?? null;
}

/** Aggregate coverage of required constants, for gap reporting. */
export function aggregateCoverage(
  records: readonly SourceRecord[],
  requiredConstantIds: readonly string[],
): SourceCoverage {
  const have = new Set(records.map((record) => record.constantId));
  const missing = requiredConstantIds.filter((id) => !have.has(id));
  const required = requiredConstantIds.length;
  const covered = required - missing.length;
  return {
    required,
    covered,
    coveragePct: required === 0 ? 100 : (covered / required) * 100,
    missing,
  };
}
