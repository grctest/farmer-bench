/** Records result errata: versioned corrections without rewriting history. */

export interface ErrataRecord {
  readonly id: string;
  readonly affectedVersions: readonly string[];
  readonly summary: string;
  readonly correction: string;
  readonly publishedAtIso: string;
  readonly requiresRerun: boolean;
}

/**
 * Issued errata. Empty today: no reporting bugs have been confirmed against
 * saved records. Rule changes always require new runs; errata only correct
 * the reading of preserved records, never the records themselves.
 */
export const ERRATA_REGISTER: readonly ErrataRecord[] = [];

/** Validates one errata record before it is published. */
export function assertErrataRecord(record: ErrataRecord): void {
  if (!/^ERR-\d{4}$/.test(record.id)) {
    throw new TypeError(`errata id must look like ERR-0001, got ${record.id}`);
  }
  if (record.affectedVersions.length === 0) {
    throw new TypeError(`errata ${record.id} must name affected versions`);
  }
  for (const version of record.affectedVersions) {
    if (!/^\d+\.\d+\.\d+$/.test(version)) {
      throw new TypeError(`errata ${record.id} has a bad version ${version}`);
    }
  }
  if (record.summary.length === 0 || record.correction.length === 0) {
    throw new TypeError(`errata ${record.id} needs a summary and correction`);
  }
  if (Number.isNaN(Date.parse(record.publishedAtIso))) {
    throw new TypeError(`errata ${record.id} publish date is invalid`);
  }
}

/** Validates a register: rows valid and ids unique. */
export function assertErrataRegister(records: readonly ErrataRecord[]): void {
  const seen = new Set<string>();
  for (const record of records) {
    assertErrataRecord(record);
    if (seen.has(record.id)) {
      throw new TypeError(`errata register duplicates ${record.id}`);
    }
    seen.add(record.id);
  }
}

/** Errata affecting one released version, oldest first. */
export function errataAffecting(
  records: readonly ErrataRecord[],
  version: string,
): readonly ErrataRecord[] {
  return records
    .filter((record) => record.affectedVersions.includes(version))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** True when a rule change forces new runs instead of errata. */
export function requiresRerunForRuleChange(
  changedRules: readonly string[],
): boolean {
  return changedRules.length > 0;
}
