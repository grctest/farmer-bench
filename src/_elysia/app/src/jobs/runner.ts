import type { Subprocess } from 'bun';
import type { JsonValue, UnknownRecord } from 'type-fest';
import { jobLimit } from '../errors.ts';
import { repositoryRoot } from '../paths.ts';
import type { JobProgressView, JobRequest, JobView } from '../protocol.ts';
import { childEnvironment } from './environment.ts';
import { type BuiltJobCommand, buildJobCommand } from './kinds.ts';
import { loadJobHistory, saveJobHistory } from './persistence.ts';
import { type ProgressTailer, tailSeasonProgress } from './progress-tailer.ts';
import { JobRegistry } from './registry.ts';

// @lat: [[operator-dashboard#Operator dashboard#Jobs and live events#Job registry and runner]]
export interface JobRunnerOptions {
  readonly dataDir: string;
  readonly maxConcurrent: number;
  readonly maxQueued: number;
  /** Process environment source; dashboard-managed keys are layered on top. */
  readonly environment?: () => Record<string, string | undefined>;
}

interface QueuedJob {
  readonly jobId: string;
  readonly command: BuiltJobCommand;
}

const MAX_OUTPUT_LINE_BYTES = 65_536;

/**
 * Splits buffered output into complete lines, flushing oversized partial lines
 * so a child that never emits a newline cannot grow the buffer without bound.
 */
export function drainOutputLines(
  buffer: string,
  emit: (line: string) => void,
): string {
  let rest = buffer;
  for (;;) {
    const index = rest.indexOf('\n');
    if (index >= 0) {
      emit(rest.slice(0, index).replace(/\r$/, ''));
      rest = rest.slice(index + 1);
      continue;
    }
    if (rest.length > MAX_OUTPUT_LINE_BYTES) {
      emit(rest.slice(0, MAX_OUTPUT_LINE_BYTES));
      rest = rest.slice(MAX_OUTPUT_LINE_BYTES);
      continue;
    }
    return rest;
  }
}

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function progressFromLine(line: string): JobProgressView | undefined {
  const trimmed = line.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return undefined;
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null) return undefined;
  const record = asRecord(parsed);
  const progressValue = record['progress'];
  const source =
    typeof progressValue === 'object' && progressValue !== null
      ? asRecord(progressValue)
      : record;
  const progress: {
    attemptsTotal?: number;
    attemptsDone?: number;
    currentDay?: number;
    currentPhase?: string;
  } = {};
  const attemptsTotal = source['attemptsTotal'];
  const attemptsDone = source['attemptsDone'];
  const currentDay = source['currentDay'];
  const currentPhase = source['currentPhase'];
  if (
    typeof attemptsTotal === 'number' &&
    Number.isSafeInteger(attemptsTotal)
  ) {
    progress.attemptsTotal = attemptsTotal;
  }
  if (typeof attemptsDone === 'number' && Number.isSafeInteger(attemptsDone)) {
    progress.attemptsDone = attemptsDone;
  }
  if (typeof currentDay === 'number' && Number.isSafeInteger(currentDay)) {
    progress.currentDay = currentDay;
  }
  if (typeof currentPhase === 'string' && currentPhase.length <= 64) {
    progress.currentPhase = currentPhase;
  }
  return Object.keys(progress).length === 0 ? undefined : progress;
}

export class JobRunner {
  readonly jobs: JobRegistry;

  private readonly dataDir: string;
  private readonly maxConcurrent: number;
  private readonly environment: () => Record<string, string | undefined>;
  private readonly queue: QueuedJob[] = [];
  private readonly processes = new Map<string, Subprocess>();
  private readonly commands = new Map<string, BuiltJobCommand>();

  constructor(options: JobRunnerOptions) {
    this.dataDir = options.dataDir;
    this.maxConcurrent = options.maxConcurrent;
    this.environment = options.environment ?? (() => process.env);
    this.jobs = new JobRegistry({
      maxConcurrent: options.maxConcurrent,
      maxQueued: options.maxQueued,
    });
  }

  /** Restores job history from disk; interrupted jobs are marked failed. */
  restore(): void {
    this.jobs.hydrate(loadJobHistory(this.dataDir));
  }

  /** Persists bounded job history; a failed write never stops a job. */
  persist(): void {
    try {
      saveJobHistory(this.dataDir, this.jobs.history());
    } catch {
      // History is operator convenience, not run evidence.
    }
  }

  start(request: JobRequest): JobView {
    const command = buildJobCommand(request, { dataDir: this.dataDir });
    const record = this.jobs.create({
      kind: command.kind,
      argvSummary: command.argvSummary,
      ...(command.seasonId === undefined ? {} : { seasonId: command.seasonId }),
      status: 'queued',
    });
    this.commands.set(record.jobId, command);
    this.persist();
    if (this.jobs.runningCount() >= this.maxConcurrent) {
      if (this.queue.length >= this.jobs.queueLimit) {
        this.jobs.finish(record.jobId, 'failed');
        throw jobLimit('Too many queued jobs');
      }
      this.queue.push({ jobId: record.jobId, command });
      return this.jobs.view(record);
    }
    this.launch(record.jobId);
    return this.jobs.view(this.jobs.require(record.jobId));
  }

  cancel(jobId: string): JobView {
    const record = this.jobs.require(jobId);
    if (record.status === 'queued') {
      const index = this.queue.findIndex((entry) => entry.jobId === jobId);
      if (index >= 0) this.queue.splice(index, 1);
      this.jobs.finish(jobId, 'canceled');
      this.persist();
      return this.jobs.view(record);
    }
    if (record.status === 'running') {
      this.jobs.requestCancel(jobId);
      const proc = this.processes.get(jobId);
      if (proc !== undefined) {
        try {
          proc.kill('SIGTERM');
        } catch {
          // already exited
        }
        const timer = setTimeout(() => {
          try {
            proc.kill('SIGKILL');
          } catch {
            // already exited
          }
        }, 5_000);
        if (typeof timer === 'object' && timer !== null && 'unref' in timer) {
          (timer as { unref(): void }).unref();
        }
      }
    }
    return this.jobs.view(record);
  }

  shutdown(): void {
    for (const [jobId, proc] of this.processes) {
      this.jobs.requestCancel(jobId);
      try {
        proc.kill('SIGTERM');
      } catch {
        // already exited
      }
    }
    for (const queued of this.queue.splice(0)) {
      this.jobs.finish(queued.jobId, 'canceled');
    }
    this.persist();
  }

  private launch(jobId: string): void {
    const command = this.commands.get(jobId);
    if (command === undefined) return;
    this.jobs.markRunning(jobId);
    this.persist();
    let proc: Subprocess;
    try {
      proc = Bun.spawn([...command.argv], {
        cwd: repositoryRoot,
        env: childEnvironment(this.dataDir, this.environment()),
        stdout: 'pipe',
        stderr: 'pipe',
      });
    } catch (error) {
      this.jobs.appendLog(
        jobId,
        'stderr',
        error instanceof Error ? error.message : 'failed to spawn job',
      );
      this.jobs.finish(jobId, 'failed');
      this.persist();
      this.commands.delete(jobId);
      this.pumpQueue();
      return;
    }
    this.processes.set(jobId, proc);
    const tailer: ProgressTailer | undefined =
      command.kind === 'season' && command.seasonId !== undefined
        ? tailSeasonProgress({
            registry: this.jobs,
            jobId,
            dataDir: this.dataDir,
            seasonId: command.seasonId,
          })
        : undefined;
    void this.pump(jobId, proc.stdout, 'stdout');
    void this.pump(jobId, proc.stderr, 'stderr');
    void proc.exited.then((exitCode) => {
      tailer?.stop();
      this.processes.delete(jobId);
      const record = this.jobs.require(jobId);
      const status = record.cancelRequested
        ? 'canceled'
        : exitCode === 0
          ? 'completed'
          : 'failed';
      this.jobs.finish(jobId, status, exitCode);
      this.persist();
      this.commands.delete(jobId);
      this.pumpQueue();
    });
  }

  private pumpQueue(): void {
    while (
      this.jobs.runningCount() < this.maxConcurrent &&
      this.queue.length > 0
    ) {
      const next = this.queue.shift();
      if (next !== undefined) this.launch(next.jobId);
    }
  }

  private async pump(
    jobId: string,
    stream: ReadableStream<Uint8Array> | number | null | undefined,
    name: 'stdout' | 'stderr',
  ): Promise<void> {
    if (stream === null || stream === undefined || typeof stream === 'number') {
      return;
    }
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer = drainOutputLines(
          buffer + decoder.decode(value, { stream: true }),
          (line) => this.recordLine(jobId, name, line),
        );
      }
      buffer += decoder.decode();
      buffer = drainOutputLines(buffer, (line) =>
        this.recordLine(jobId, name, line),
      );
      if (buffer.length > 0) this.recordLine(jobId, name, buffer);
    } finally {
      reader.releaseLock();
    }
  }

  private recordLine(
    jobId: string,
    name: 'stdout' | 'stderr',
    line: string,
  ): void {
    this.jobs.appendLog(jobId, name, line);
    const progress = progressFromLine(line);
    if (progress !== undefined) this.jobs.setProgress(jobId, progress);
  }
}
