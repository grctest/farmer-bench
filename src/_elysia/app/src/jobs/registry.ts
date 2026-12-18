import { randomUUID } from 'node:crypto';
import { sortBy } from 'remeda';
import type {
  JobEvent,
  JobKind,
  JobProgressView,
  JobStatus,
  JobView,
  LogLine,
} from '../protocol.ts';
import { MAX_PERSISTED_JOBS, type PersistedJob } from './persistence.ts';

// @lat: [[operator-dashboard#Operator dashboard#Jobs and live events#Job registry and runner]]
const MAX_LOG_LINES = 5_000;
const MAX_LOG_BYTES = 2_097_152;
const MAX_EVENT_RING = 500;
const MAX_RETAINED_JOBS = MAX_PERSISTED_JOBS;
const TERMINAL_JOB_STATUSES: ReadonlySet<JobStatus> = new Set([
  'completed',
  'failed',
  'canceled',
]);

export interface JobEventEntry {
  readonly id: number;
  readonly event: JobEvent;
}

export type JobEventListener = (entry: JobEventEntry) => void;

export interface JobRecord {
  readonly jobId: string;
  readonly kind: JobKind;
  readonly argvSummary: string;
  readonly seasonId?: string;
  readonly createdAt: string;
  status: JobStatus;
  startedAt?: string;
  finishedAt?: string;
  exitCode?: number;
  progress?: JobProgressView;
  lastLogLine?: string;
  cancelRequested: boolean;
  readonly logs: LogLine[];
  logBytes: number;
  logSeq: number;
  readonly events: JobEventEntry[];
  nextEventId: number;
  readonly listeners: Set<JobEventListener>;
}

export interface JobRegistryOptions {
  readonly maxConcurrent: number;
  readonly maxQueued: number;
}

export class JobRegistry {
  private readonly jobs = new Map<string, JobRecord>();
  private readonly maxConcurrent: number;
  private readonly maxQueued: number;

  constructor(options: JobRegistryOptions) {
    this.maxConcurrent = options.maxConcurrent;
    this.maxQueued = options.maxQueued;
  }

  get concurrencyLimit(): number {
    return this.maxConcurrent;
  }

  get queueLimit(): number {
    return this.maxQueued;
  }

  create(input: {
    readonly kind: JobKind;
    readonly argvSummary: string;
    readonly seasonId?: string;
    readonly status?: JobStatus;
  }): JobRecord {
    const record: JobRecord = {
      jobId: randomUUID(),
      kind: input.kind,
      argvSummary: input.argvSummary,
      ...(input.seasonId === undefined ? {} : { seasonId: input.seasonId }),
      createdAt: new Date().toISOString(),
      status: input.status ?? 'queued',
      cancelRequested: false,
      logs: [],
      logBytes: 0,
      logSeq: 0,
      events: [],
      nextEventId: 1,
      listeners: new Set(),
    };
    this.jobs.set(record.jobId, record);
    return record;
  }

  get(jobId: string): JobRecord | undefined {
    return this.jobs.get(jobId);
  }

  require(jobId: string): JobRecord {
    const record = this.jobs.get(jobId);
    if (record === undefined) throw new RangeError(`unknown job ${jobId}`);
    return record;
  }

  /** Loads persisted history; jobs interrupted by a restart are marked failed. */
  hydrate(entries: readonly PersistedJob[]): void {
    for (const entry of entries) {
      if (this.jobs.has(entry.jobId)) continue;
      const interrupted =
        entry.status === 'running' || entry.status === 'queued';
      const finishedAt = interrupted
        ? new Date().toISOString()
        : entry.finishedAt;
      this.jobs.set(entry.jobId, {
        jobId: entry.jobId,
        kind: entry.kind,
        argvSummary: entry.argvSummary,
        ...(entry.seasonId === undefined ? {} : { seasonId: entry.seasonId }),
        createdAt: entry.createdAt,
        status: interrupted ? 'failed' : entry.status,
        ...(entry.startedAt === undefined
          ? {}
          : { startedAt: entry.startedAt }),
        ...(finishedAt === undefined ? {} : { finishedAt }),
        ...(entry.exitCode === undefined ? {} : { exitCode: entry.exitCode }),
        ...(interrupted
          ? { lastLogLine: 'server restarted before the job finished' }
          : entry.lastLogLine === undefined
            ? {}
            : { lastLogLine: entry.lastLogLine }),
        cancelRequested: false,
        logs: [],
        logBytes: 0,
        logSeq: 0,
        events: [],
        nextEventId: 1,
        listeners: new Set(),
      });
    }
  }

  /** Newest records in their persisted shape (logs are not kept on disk). */
  history(): PersistedJob[] {
    return sortBy(
      [...this.jobs.values()],
      [(record) => record.createdAt, 'desc'],
    )
      .slice(0, MAX_PERSISTED_JOBS)
      .map((record) => ({
        jobId: record.jobId,
        kind: record.kind,
        status: record.status,
        argvSummary: record.argvSummary,
        createdAt: record.createdAt,
        ...(record.seasonId === undefined ? {} : { seasonId: record.seasonId }),
        ...(record.startedAt === undefined
          ? {}
          : { startedAt: record.startedAt }),
        ...(record.finishedAt === undefined
          ? {}
          : { finishedAt: record.finishedAt }),
        ...(record.exitCode === undefined ? {} : { exitCode: record.exitCode }),
        ...(record.lastLogLine === undefined
          ? {}
          : { lastLogLine: record.lastLogLine }),
      }));
  }

  list(status?: JobStatus): JobView[] {
    const views: JobView[] = [];
    for (const record of this.jobs.values()) {
      if (status !== undefined && record.status !== status) continue;
      views.push(this.view(record));
    }
    return sortBy(views, [(view) => view.createdAt, 'desc']);
  }

  runningCount(): number {
    return this.countByStatus('running');
  }

  queuedCount(): number {
    return this.countByStatus('queued');
  }

  countByStatus(status: JobStatus): number {
    let count = 0;
    for (const record of this.jobs.values()) {
      if (record.status === status) count += 1;
    }
    return count;
  }

  markRunning(jobId: string): void {
    const record = this.require(jobId);
    record.status = 'running';
    record.startedAt = new Date().toISOString();
    this.emit(record, {
      kind: 'job_started',
      jobId,
      at: record.startedAt,
    });
  }

  appendLog(jobId: string, stream: 'stdout' | 'stderr', line: string): void {
    const record = this.require(jobId);
    const at = new Date().toISOString();
    const entry: LogLine = {
      seq: record.logSeq,
      stream,
      line: line.slice(0, 4_000),
      at,
    };
    record.logSeq += 1;
    record.logs.push(entry);
    record.logBytes += entry.line.length;
    while (
      record.logs.length > MAX_LOG_LINES ||
      record.logBytes > MAX_LOG_BYTES
    ) {
      const dropped = record.logs.shift();
      if (dropped === undefined) break;
      record.logBytes -= dropped.line.length;
    }
    record.lastLogLine = entry.line;
    this.emit(record, {
      kind: 'log',
      jobId,
      stream,
      line: entry.line,
      at,
    });
  }

  setProgress(jobId: string, progress: JobProgressView): void {
    const record = this.require(jobId);
    record.progress = { ...record.progress, ...progress };
    this.emit(record, {
      kind: 'progress',
      jobId,
      progress: record.progress,
      at: new Date().toISOString(),
    });
  }

  finish(jobId: string, status: JobStatus, exitCode?: number): void {
    const record = this.require(jobId);
    record.status = status;
    record.finishedAt = new Date().toISOString();
    if (exitCode !== undefined) record.exitCode = exitCode;
    const event: JobEvent = {
      kind: 'job_finished',
      jobId,
      status,
      ...(exitCode === undefined ? {} : { exitCode }),
      at: record.finishedAt,
    };
    this.emit(record, event);
    record.listeners.clear();
    this.evictTerminal();
  }

  requestCancel(jobId: string): JobRecord {
    const record = this.require(jobId);
    record.cancelRequested = true;
    return record;
  }

  logs(jobId: string): readonly LogLine[] {
    return this.require(jobId).logs;
  }

  view(record: JobRecord): JobView {
    return {
      jobId: record.jobId,
      kind: record.kind,
      status: record.status,
      createdAt: record.createdAt,
      ...(record.startedAt === undefined
        ? {}
        : { startedAt: record.startedAt }),
      ...(record.finishedAt === undefined
        ? {}
        : { finishedAt: record.finishedAt }),
      ...(record.exitCode === undefined ? {} : { exitCode: record.exitCode }),
      argvSummary: record.argvSummary,
      ...(record.seasonId === undefined ? {} : { seasonId: record.seasonId }),
      ...(record.lastLogLine === undefined
        ? {}
        : { lastLogLine: record.lastLogLine }),
      ...(record.progress === undefined ? {} : { progress: record.progress }),
    };
  }

  subscribe(jobId: string, listener: JobEventListener): () => void {
    const record = this.require(jobId);
    record.listeners.add(listener);
    return () => record.listeners.delete(listener);
  }

  replayAfter(jobId: string, lastEventId: number | undefined): JobEventEntry[] {
    const record = this.require(jobId);
    if (lastEventId === undefined) return [...record.events];
    return record.events.filter((entry) => entry.id > lastEventId);
  }

  private emit(record: JobRecord, event: JobEvent): void {
    const entry: JobEventEntry = { id: record.nextEventId, event };
    record.nextEventId += 1;
    record.events.push(entry);
    while (record.events.length > MAX_EVENT_RING) record.events.shift();
    for (const listener of record.listeners) {
      try {
        listener(entry);
      } catch {
        // a broken subscriber must not break the job
      }
    }
  }

  private evictTerminal(): void {
    const terminal = [...this.jobs.values()]
      .filter((record) => TERMINAL_JOB_STATUSES.has(record.status))
      .sort((left, right) =>
        left.createdAt < right.createdAt
          ? -1
          : left.createdAt > right.createdAt
            ? 1
            : 0,
      );
    for (const record of terminal.slice(
      0,
      Math.max(0, terminal.length - MAX_RETAINED_JOBS),
    )) {
      this.jobs.delete(record.jobId);
      record.listeners.clear();
      record.logs.length = 0;
      record.events.length = 0;
      record.logBytes = 0;
    }
  }
}
