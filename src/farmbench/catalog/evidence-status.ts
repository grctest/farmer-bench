import { compareCodeUnits } from '../core/canonical.ts';
import { PROVISIONAL_REGISTER } from './provisional.ts';
import { SOURCE_REGISTER, type SourceRecord } from './source-register.ts';

export type EvidenceStatus = 'provisional' | 'sourced' | 'verified';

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
}

export function evidenceStatusFor(constantId: string): EvidenceStatus {
  const record = SOURCE_BY_ID.get(constantId);
  if (record === undefined || record.confidence === 'low') return 'provisional';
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
  };
  const sourced: string[] = [];
  const verified: string[] = [];
  for (const record of SOURCE_REGISTER) {
    const status = evidenceStatusFor(record.constantId);
    byStatus[status] += 1;
    if (status === 'sourced') sourced.push(record.constantId);
    if (status === 'verified') verified.push(record.constantId);
  }
  return {
    total: SOURCE_REGISTER.length,
    byStatus,
    sourced: sourced.sort(compareCodeUnits),
    verified: verified.sort(compareCodeUnits),
  };
}
