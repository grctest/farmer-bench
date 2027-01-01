import { compareCodeUnits } from '../core/canonical.ts';
import { PROVISIONAL_REGISTER } from './provisional.ts';
import {
  aggregateCoverage,
  provenanceEvidenceFor,
  REQUIRED_SOURCE_CONSTANT_IDS,
  retrievalEvidenceFor,
  SOURCE_REGISTER,
  type SourceCoverage,
  type SourceRecord,
} from './source-register.ts';

// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]
export type EvidenceStatus =
  | 'provisional'
  | 'sourced'
  | 'verified'
  | 'operator-supplied'
  | 'untracked';

const PROVISIONAL_IDS: ReadonlySet<string> = new Set(
  PROVISIONAL_REGISTER.map((estimate) => estimate.constantId),
);

const SOURCE_BY_ID: ReadonlyMap<string, SourceRecord> = new Map(
  SOURCE_REGISTER.map((record) => [record.constantId, record]),
);

export interface EvidenceStatusReport {
  total: number;
  byStatus: Readonly<Record<EvidenceStatus, number>>;
  sourced: readonly string[];
  verified: readonly string[];
  retrievalBacked: readonly string[];
  operatorSupplied: readonly string[];
  /** Provisional source rows with no retrieval-backed evidence or document. */
  provisionalGaps: readonly string[];
  provisionalGapTotal: number;
}

export interface ProvenanceGapReport {
  readonly coverage: SourceCoverage;
  readonly retrievalBacked: readonly string[];
  readonly provisionalGaps: readonly string[];
  /** Length of `provisionalGaps`; the coverage total is `coverage.required`. */
  readonly provisionalGapCount: number;
}

function isDocumentedOperatorRow(record: SourceRecord): boolean {
  const evidence = provenanceEvidenceFor(record);
  return (
    evidence.evidenceKind === 'operator-dataset' && evidence.documentBacked
  );
}

export function evidenceStatusFor(constantId: string): EvidenceStatus {
  const record = SOURCE_BY_ID.get(constantId);
  if (record === undefined) return 'untracked';
  if (isDocumentedOperatorRow(record)) return 'operator-supplied';
  if (record.confidence === 'low') return 'provisional';
  if (record.url === null || record.retrievedAtIso === null)
    return 'provisional';
  if (record.confidence === 'high' && !PROVISIONAL_IDS.has(constantId)) {
    return 'verified';
  }
  return 'sourced';
}

export function evidenceStatusReport(): EvidenceStatusReport {
  const byStatus: Record<EvidenceStatus, number> = {
    provisional: 0,
    sourced: 0,
    verified: 0,
    'operator-supplied': 0,
    untracked: 0,
  };
  const sourced: string[] = [];
  const verified: string[] = [];
  const retrievalBacked: string[] = [];
  const operatorSupplied: string[] = [];
  const provisionalGaps: string[] = [];
  for (const record of SOURCE_REGISTER) {
    const status = evidenceStatusFor(record.constantId);
    byStatus[status] += 1;
    if (status === 'sourced') sourced.push(record.constantId);
    if (status === 'verified') verified.push(record.constantId);
    if (status === 'operator-supplied') {
      operatorSupplied.push(record.constantId);
    }
    const retrieval = retrievalEvidenceFor(record);
    if (retrieval.retrievalBacked) {
      retrievalBacked.push(record.constantId);
    }
    if (
      !retrieval.retrievalBacked &&
      !isDocumentedOperatorRow(record) &&
      status === 'provisional'
    ) {
      provisionalGaps.push(record.constantId);
    }
  }
  return {
    total: SOURCE_REGISTER.length,
    byStatus,
    sourced: sourced.sort(compareCodeUnits),
    verified: verified.sort(compareCodeUnits),
    retrievalBacked: retrievalBacked.sort(compareCodeUnits),
    operatorSupplied: operatorSupplied.sort(compareCodeUnits),
    provisionalGaps: provisionalGaps.sort(compareCodeUnits),
    provisionalGapTotal: provisionalGaps.length,
  };
}

export function provenanceGapReport(): ProvenanceGapReport {
  const status = evidenceStatusReport();
  return {
    coverage: aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS),
    retrievalBacked: status.retrievalBacked,
    provisionalGaps: status.provisionalGaps,
    provisionalGapCount: status.provisionalGapTotal,
  };
}
