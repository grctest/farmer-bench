import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  loadJobHistory,
  MAX_PERSISTED_JOBS,
  saveJobHistory,
} from '../src/jobs/persistence.ts';
import { JobRegistry } from '../src/jobs/registry.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#job-persistence]]
describe('job history persistence', () => {
  test('round-trips bounded history and marks interrupted jobs failed', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-job-history-'));
    try {
      saveJobHistory(dir, [
        {
          jobId: 'running-job',
          kind: 'season',
          status: 'running',
          argvSummary: 'farmbench season --provider mock',
          seasonId: 'web-abc12345',
          createdAt: '2026-01-01T00:00:00.000Z',
          startedAt: '2026-01-01T00:00:01.000Z',
        },
        {
          jobId: 'done-job',
          kind: 'run',
          status: 'completed',
          argvSummary: 'farmbench run --driver noop_loop',
          createdAt: '2026-01-01T00:00:00.000Z',
          exitCode: 0,
        },
      ]);
      const loaded = loadJobHistory(dir);
      expect(loaded).toHaveLength(2);
      const registry = new JobRegistry({ maxConcurrent: 1, maxQueued: 1 });
      registry.hydrate(loaded);
      const running = registry.view(registry.require('running-job'));
      expect(running.status).toBe('failed');
      expect(running.seasonId).toBe('web-abc12345');
      expect(running.lastLogLine).toContain('server restarted');
      const done = registry.view(registry.require('done-job'));
      expect(done.status).toBe('completed');
      expect(done.exitCode).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a missing or corrupt history file reads as empty', () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-job-history-'));
    try {
      expect(loadJobHistory(dir)).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('evicts the oldest terminal records beyond the retention cap', () => {
    const registry = new JobRegistry({ maxConcurrent: 1, maxQueued: 1 });
    const ids: string[] = [];
    for (let index = 0; index < MAX_PERSISTED_JOBS + 5; index += 1) {
      const record = registry.create({
        kind: 'run',
        argvSummary: `farmbench run ${index}`,
      });
      (record as { createdAt: string }).createdAt = new Date(
        Date.UTC(2026, 0, 1, 0, 0, index),
      ).toISOString();
      registry.appendLog(record.jobId, 'stdout', 'line');
      registry.finish(record.jobId, 'completed');
      ids.push(record.jobId);
    }
    expect(registry.list()).toHaveLength(MAX_PERSISTED_JOBS);
    expect(registry.history()).toHaveLength(MAX_PERSISTED_JOBS);
    expect(registry.get(ids[0] ?? '')).toBeUndefined();
    expect(registry.get(ids.at(-1) ?? '')).toBeDefined();
  });
});
