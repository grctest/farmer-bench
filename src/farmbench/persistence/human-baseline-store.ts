/** Lightweight human-baseline record store shared with read-only tools. */
import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { decodeJsonArtifact } from './persisted-json.ts';

/** Structural shape of one persisted human-baseline record. */
export interface HumanBaselineRecordShape {
  readonly schemaVersion: 1;
  readonly kind: 'human_baseline';
  readonly participantId: string;
  readonly cohort: 'novice' | 'experienced' | 'expert';
  readonly scenarioId: string;
  readonly scorePct: number;
  readonly passed: boolean;
  readonly terminalNavCents: number;
  readonly createdAt: string;
}

const KNOWN_HUMAN_COHORTS: readonly HumanBaselineRecordShape['cohort'][] = [
  'novice',
  'experienced',
  'expert',
];

/** Returns the deterministic human-baseline record path under the data directory. */
export function humanBaselineRecordsPath(dataDir: string): string {
  if (!isAbsolute(dataDir)) {
    throw new RangeError('run data directory must be an absolute path');
  }
  return resolve(dataDir, 'human-baselines', 'records.json');
}

/** Shape-check for persisted human-only records. */
export function isHumanBaselineRecord(
  value: unknown,
): value is HumanBaselineRecordShape {
  if (value === null || typeof value !== 'object') return false;
  const record = value as Partial<HumanBaselineRecordShape>;
  return (
    record.schemaVersion === 1 &&
    record.kind === 'human_baseline' &&
    typeof record.participantId === 'string' &&
    record.participantId.trim().length > 0 &&
    typeof record.cohort === 'string' &&
    KNOWN_HUMAN_COHORTS.includes(
      record.cohort as HumanBaselineRecordShape['cohort'],
    ) &&
    typeof record.scenarioId === 'string' &&
    record.scenarioId.trim().length > 0 &&
    typeof record.scorePct === 'number' &&
    Number.isFinite(record.scorePct) &&
    record.scorePct >= 0 &&
    record.scorePct <= 100 &&
    typeof record.passed === 'boolean' &&
    typeof record.terminalNavCents === 'number' &&
    Number.isSafeInteger(record.terminalNavCents) &&
    typeof record.createdAt === 'string' &&
    !Number.isNaN(Date.parse(record.createdAt))
  );
}

/** Synchronously reads stored human-baseline records for read-only tools. */
export function readHumanBaselineRecordsSync(
  dataDir: string,
): readonly HumanBaselineRecordShape[] {
  const path = humanBaselineRecordsPath(dataDir);
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  const parsed = decodeJsonArtifact(text, `human baseline records ${path}`);
  if (!Array.isArray(parsed) || !parsed.every(isHumanBaselineRecord)) {
    throw new TypeError(`Invalid human baseline records: ${path}`);
  }
  return parsed;
}
