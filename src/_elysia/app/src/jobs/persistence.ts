/** Durable job history for the operator dashboard. */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isIncludedIn } from 'remeda';
import type { JsonValue, UnknownRecord } from 'type-fest';
import type { JobKind, JobStatus } from '../protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Jobs and live events#Job persistence and progress#Job history persistence]]
/** One job record as persisted across server restarts (logs are not kept). */
export interface PersistedJob {
  readonly jobId: string;
  readonly kind: JobKind;
  readonly status: JobStatus;
  readonly argvSummary: string;
  readonly seasonId?: string;
  readonly createdAt: string;
  readonly startedAt?: string;
  readonly finishedAt?: string;
  readonly exitCode?: number;
  readonly lastLogLine?: string;
}

export const JOB_HISTORY_FILE = 'operator-jobs.json';

/** Newest jobs retained on disk. */
export const MAX_PERSISTED_JOBS = 50;

const JOB_KINDS = ['run', 'season'] as const satisfies readonly JobKind[];

const JOB_STATUSES = [
  'queued',
  'running',
  'completed',
  'failed',
  'canceled',
] as const satisfies readonly JobStatus[];

export function jobHistoryPath(dataDir: string): string {
  return join(dataDir, JOB_HISTORY_FILE);
}

function asRecord(value: unknown): UnknownRecord {
  return value !== null && typeof value === 'object'
    ? (value as UnknownRecord)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/** Reads persisted job history, tolerating a missing or corrupt file. */
export function loadJobHistory(dataDir: string): PersistedJob[] {
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(readFileSync(jobHistoryPath(dataDir), 'utf8'));
  } catch {
    return [];
  }
  const jobsValue = asRecord(parsed)['jobs'];
  const entries = Array.isArray(jobsValue) ? jobsValue : [];
  const jobs: PersistedJob[] = [];
  for (const entry of entries) {
    const record = asRecord(entry);
    const jobId = text(record['jobId']);
    const createdAt = text(record['createdAt']);
    const argvSummary = text(record['argvSummary']);
    const kind = record['kind'];
    const status = record['status'];
    if (
      jobId === undefined ||
      createdAt === undefined ||
      argvSummary === undefined ||
      !isIncludedIn(kind, JOB_KINDS) ||
      !isIncludedIn(status, JOB_STATUSES)
    ) {
      continue;
    }
    const seasonId = text(record['seasonId']);
    const startedAt = text(record['startedAt']);
    const finishedAt = text(record['finishedAt']);
    const lastLogLine = text(record['lastLogLine']);
    const exitCode = record['exitCode'];
    jobs.push({
      jobId,
      kind,
      status,
      argvSummary,
      createdAt,
      ...(seasonId === undefined ? {} : { seasonId }),
      ...(startedAt === undefined ? {} : { startedAt }),
      ...(finishedAt === undefined ? {} : { finishedAt }),
      ...(typeof exitCode === 'number' && Number.isSafeInteger(exitCode)
        ? { exitCode }
        : {}),
      ...(lastLogLine === undefined ? {} : { lastLogLine }),
    });
  }
  return jobs;
}

/** Writes job history atomically; errors propagate to the caller's guard. */
export function saveJobHistory(
  dataDir: string,
  jobs: readonly PersistedJob[],
): void {
  const path = jobHistoryPath(dataDir);
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(
    temp,
    `${JSON.stringify({ schemaVersion: 1, jobs: jobs.slice(0, MAX_PERSISTED_JOBS) }, null, 2)}\n`,
  );
  renameSync(temp, path);
}
