import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { seasonManifestPath } from '../benchmark.ts';
import type { JobRegistry } from './registry.ts';

// @lat: [[operator-dashboard#Operator dashboard#Jobs and live events#Job persistence and progress#Season progress tailer]]
export interface ProgressTailer {
  stop(): void;
}

export interface TailSeasonProgressOptions {
  readonly registry: JobRegistry;
  readonly jobId: string;
  readonly dataDir: string;
  readonly seasonId: string;
  readonly intervalMs?: number;
}

function terminalStatus(status: unknown): boolean {
  return (
    status === 'completed' || status === 'failed' || status === 'interrupted'
  );
}

export function tailSeasonProgress(
  options: TailSeasonProgressOptions,
): ProgressTailer {
  const path = join(
    dirname(seasonManifestPath(options.dataDir, options.seasonId)),
    'progress.jsonl',
  );
  let stopped = false;
  let lastDone = -1;
  let lastStatus = '';
  const poll = async (): Promise<void> => {
    if (stopped) return;
    let raw: string;
    try {
      raw = await readFile(path, 'utf8');
    } catch {
      return;
    }
    let done = 0;
    let status = '';
    for (const line of raw.split('\n')) {
      if (line.trim().length === 0) continue;
      try {
        const parsed = JSON.parse(line) as { status?: unknown };
        if (terminalStatus(parsed.status)) done += 1;
        if (typeof parsed.status === 'string') status = parsed.status;
      } catch {
        // tolerate a partially written trailing line
      }
    }
    if (done === lastDone && status === lastStatus) return;
    lastDone = done;
    lastStatus = status;
    options.registry.setProgress(options.jobId, {
      attemptsDone: done,
      ...(status === '' ? {} : { currentPhase: status }),
    });
  };
  void poll();
  const timer = setInterval(() => {
    void poll();
  }, options.intervalMs ?? 2_000);
  if (typeof timer === 'object' && timer !== null && 'unref' in timer) {
    (timer as { unref(): void }).unref();
  }
  return {
    stop: () => {
      stopped = true;
      clearInterval(timer);
    },
  };
}
