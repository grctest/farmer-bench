/** Season progress journal: durable append/read contract for resume evidence. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  appendSeasonProgress,
  readSeasonProgress,
  seasonProgressPath,
} from '../../../src/farmbench/season/progress.ts';

// @lat: [[unit-season#Season unit tests#season progress journal]]
describe('season progress journal', () => {
  test('appends and reads ordered attempt events', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-progress-'));
    try {
      await appendSeasonProgress(dataDir, {
        seasonId: 'season-progress',
        runId: 'run-1',
        status: 'started',
        provider: 'scripted',
        modelKey: 'model',
      });
      await appendSeasonProgress(dataDir, {
        seasonId: 'season-progress',
        runId: 'run-1',
        status: 'interrupted',
        message: 'operator abort',
      });

      const events = await readSeasonProgress(dataDir, 'season-progress');
      expect(events.map((event) => event.status)).toEqual([
        'started',
        'interrupted',
      ]);
      expect(events[0]?.provider).toBe('scripted');
      expect(events[1]?.message).toBe('operator abort');
      expect(seasonProgressPath(dataDir, 'season-progress')).toContain(
        'progress.jsonl',
      );
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('missing journals read as empty', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-progress-empty-'));
    try {
      expect(await readSeasonProgress(dataDir, 'no-such-season')).toEqual([]);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(appendSeasonProgress).not.toBeAny();
expectTypeOf(readSeasonProgress).not.toBeAny();
expectTypeOf(seasonProgressPath).not.toBeAny();
