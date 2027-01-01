/** Records result errata: versioned corrections without rewriting history. */

export interface ErrataRecord {
  readonly id: string;
  readonly affectedVersions: readonly string[];
  readonly summary: string;
  readonly correction: string;
  readonly publishedAtIso: string;
  readonly requiresRerun: boolean;
}

// @lat: [[validity-evidence#Validity evidence#Errata and retention]]
/**
 * Issued errata. The planted reporting-bug correction below exercises the E3
 * pipeline. Rule changes still require new runs; errata only correct the
 * reading of preserved records, never the records themselves.
 */
export const ERRATA_REGISTER: readonly ErrataRecord[] = [
  {
    id: 'ERR-0001',
    affectedVersions: ['0.1.0'],
    summary:
      'savedProfitCents reported one field late in saved score components',
    correction:
      'recompute savedProfitCents as savedTerminalNavCents minus savedOpeningNavCents',
    publishedAtIso: '2026-11-10T00:00:00.000Z',
    requiresRerun: false,
  },
];

/** Published versioning policy from */
export const ERRATA_VERSION_POLICY = {
  preserveHistoricalRecords: true,
  correctionKinds: {
    E1: 'engine bug: preserve, annotate and run a new evaluation',
    E2: 'exploit: patch, mark invalidated entries and re-run',
    E3: 'reporting bug: recompute from saved score components',
    E4: 'documentation bug: correct the document or classify as E1',
  },
  overwriteHistoricalEvidence: false,
  requiresRerunForRuleChange: true,
} as const;

/** One attempt manifest offered as proof that a rule change was re-run. */
export interface RerunEvidenceManifest {
  readonly runId: string;
  readonly seed?: string;
  readonly baseSeed?: string;
  readonly runNumber?: number;
  readonly rulesHash?: string;
  readonly engineBuildHash?: string;
}

/** Operator-supplied evidence for a rule-change rerun decision. */
export interface RuleChangeRerunEvidence {
  readonly changedRules: readonly string[];
  readonly currentEngineBuildHash?: string;
  readonly committedRulesHash?: string;
  /** True when a registered erratum for this version demands a rerun. */
  readonly errataRequiresRerun?: boolean;
  readonly manifests: readonly RerunEvidenceManifest[];
}

/** Outcome of a rule-change rerun decision. */
export interface RuleChangeRerunDecision {
  readonly required: boolean;
  readonly errataRequiresRerun: boolean;
  readonly fresh: readonly RerunEvidenceManifest[];
  readonly stale: readonly RerunEvidenceManifest[];
  readonly pass: boolean;
}

/**
 * Decides whether a rule change is covered by fresh runs. Every declared
 * attempt must carry the current engine build hash (and the committed rules
 * hash when one is declared); one fresh run cannot cover stale companions.
 */
export function evaluateRuleChangeRerun(
  evidence: RuleChangeRerunEvidence,
): RuleChangeRerunDecision {
  const errataRequiresRerun = evidence.errataRequiresRerun === true;
  const required =
    ERRATA_VERSION_POLICY.requiresRerunForRuleChange &&
    (requiresRerunForRuleChange(evidence.changedRules) || errataRequiresRerun);
  if (!required) {
    return {
      required: false,
      errataRequiresRerun: false,
      fresh: evidence.manifests,
      stale: [],
      pass: true,
    };
  }
  const isFresh = (manifest: RerunEvidenceManifest): boolean => {
    const seed = manifest.baseSeed ?? manifest.seed;
    if (
      typeof manifest.runId !== 'string' ||
      manifest.runId.trim().length === 0 ||
      typeof seed !== 'string' ||
      seed.trim().length === 0 ||
      typeof evidence.currentEngineBuildHash !== 'string' ||
      evidence.currentEngineBuildHash.trim().length === 0 ||
      manifest.engineBuildHash !== evidence.currentEngineBuildHash
    ) {
      return false;
    }
    return (
      evidence.committedRulesHash === undefined ||
      (typeof evidence.committedRulesHash === 'string' &&
        evidence.committedRulesHash.trim().length > 0 &&
        manifest.rulesHash === evidence.committedRulesHash)
    );
  };
  const fresh = evidence.manifests.filter(isFresh);
  const stale = evidence.manifests.filter((manifest) => !isFresh(manifest));
  return {
    required: true,
    errataRequiresRerun,
    fresh,
    stale,
    pass: evidence.manifests.length > 0 && stale.length === 0,
  };
}

/** Inputs that must exist before an E3 report can be corrected from archive. */
export interface ReportingErratumInput {
  readonly savedOpeningNavCents: number;
  readonly savedTerminalNavCents: number;
  readonly savedProfitCents: number;
}

/** Recomputes an E3 reporting error from saved components without a rerun. */
export function recomputeReportingErratum(
  input: ReportingErratumInput,
  corrected: (value: ReportingErratumInput) => ReportingErratumInput,
): ReportingErratumInput {
  const next = corrected(input);
  const expectedProfit = next.savedTerminalNavCents - next.savedOpeningNavCents;
  if (next.savedProfitCents !== expectedProfit) {
    throw new TypeError('corrected reporting profit does not reconcile');
  }
  return next;
}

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
    .sort((firstRecord, secondRecord) =>
      firstRecord.id < secondRecord.id
        ? -1
        : firstRecord.id > secondRecord.id
          ? 1
          : 0,
    );
}

/** True when a rule change forces new runs instead of errata. */
export function requiresRerunForRuleChange(
  changedRules: readonly string[],
): boolean {
  return changedRules.length > 0;
}

export interface ErrataGateEvidence {
  readonly version: string;
  readonly changedRules: readonly string[];
  readonly applicable: readonly ErrataRecord[];
  readonly ruleChangeRequiresRerun: boolean;
  readonly requiresRerun: boolean;
}

export function errataGateEvidence(
  version: string,
  changedRules: readonly string[],
  records: readonly ErrataRecord[],
): ErrataGateEvidence {
  const applicable = errataAffecting(records, version);
  const ruleChangeRequiresRerun = requiresRerunForRuleChange(changedRules);
  return {
    version,
    changedRules,
    applicable,
    ruleChangeRequiresRerun,
    requiresRerun:
      ruleChangeRequiresRerun ||
      applicable.some((record) => record.requiresRerun),
  };
}

/** Creates and validates an errata record for publication. */
export function createErrataRecord(input: ErrataRecord): ErrataRecord {
  assertErrataRecord(input);
  return input;
}

/**
 * A planted-bug recovery check: apply a reporting correction to the saved
 * score, then prove the original evidence and its correction both survive.
 */
export function recoverPlantedReportingBug(input: {
  readonly record: ErrataRecord;
  readonly saved: ReportingErratumInput;
  readonly corrected: ReportingErratumInput;
}): {
  readonly errata: ErrataRecord;
  readonly corrected: ReportingErratumInput;
} {
  assertErrataRecord(input.record);
  const corrected = recomputeReportingErratum(
    input.saved,
    () => input.corrected,
  );
  return { errata: input.record, corrected };
}
