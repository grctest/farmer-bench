import { randomUUID } from 'node:crypto';
import type {
  JobEvent,
  JobKind,
  JobProgressView,
  JobStatus,
  JobView,
  LogLine,
} from '../protocol.ts';

const MAX_LOG_LINES = 5_000;
const MAX_LOG_BYTES = 2_097_152;
const MAX_EVENT_RING = 500;

export interface JobEventEntry {
  readonly id: number;
  readonly event: JobEvent;
}

export type JobEventListener = (entry: JobEventEntry) => void;

export interface JobRecord {
  readonly jobId: string;
  readonly kind: JobKind;
  readonly argvSummary: string;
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
    readonly status?: JobStatus;
  }): JobRecord {
    const record: JobRecord = {
      jobId: randomUUID(),
      kind: input.kind,
      argvSummary: input.argvSummary,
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

  list(status?: JobStatus): JobView[] {
    const views: JobView[] = [];
    for (const record of this.jobs.values()) {
      if (status !== undefined && record.status !== status) continue;
      views.push(this.view(record));
    }
    return views.sort((left, right) =>
      left.createdAt < right.createdAt
        ? 1
        : left.createdAt > right.createdAt
          ? -1
          : 0,
    );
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
}
