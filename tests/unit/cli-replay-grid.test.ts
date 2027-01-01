/** CLI replay verification against persisted grid rows. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCli } from '../../src/farmbench/cli.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { gridLiveChecksum } from '../../src/farmbench/engine/spatial/grid-tick.ts';
import { openRunStore } from '../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

async function seededRun(
  dir: string,
  runId: string,
  seed: string,
  phases: number,
): Promise<{ readonly ticks: number; readonly checksum: string }> {
  const run = await createRun({ seed });
  const store = openRunStore(join(dir, 'run.sqlite'), {
    snapshotRetention: 16,
  });
  try {
    store.createRun(
      {
        runId,
        seed: run.seed,
        catalogHash: run.catalogHash,
        createdAt: '2026-01-01T00:00:00.000Z',
        status: 'running',
      },
      run.state,
    );
    const session = createSession(run, undefined, { runId, store });
    for (let index = 0; index < phases; index += 1) {
      await invokeTool(session, 'end_phase');
    }
    return {
      ticks: session.run.state.clock.ticks,
      checksum: gridLiveChecksum(session.gridWorld),
    };
  } finally {
    store.close();
  }
}

describe('replay grid verification', () => {
  test('replay --resume restores the resumed frame grid and verifies the target', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-replay-grid-resume-'));
    try {
      const dir = join(root, 'run');
      mkdirSync(dir);
      await seededRun(dir, 'run-grid-resume', 'replay-grid-resume', 5);
      const output: string[] = [];
      const errors: string[] = [];
      const exit = await runCli(
        ['replay', dir, '--resume', '--until-day', '2', '--strict'],
        (text) => output.push(text),
        (text) => errors.push(text),
      );
      expect(errors).toEqual([]);
      expect(exit).toBe(0);
      const parsed = JSON.parse(output[0] ?? '{}') as {
        equal?: boolean;
        gridEqual?: boolean | null;
        persistedGridChecksum?: string | null;
        resumedChecksum?: string;
        restoredSnapshotId?: number;
      };
      expect(parsed.equal).toBe(true);
      expect(parsed.gridEqual).toBe(true);
      expect(parsed.persistedGridChecksum).toMatch(/^[0-9a-f]{8}$/);
      expect(parsed.resumedChecksum).toBe(parsed.persistedGridChecksum ?? '');
      expect(typeof parsed.restoredSnapshotId).toBe('number');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60_000);

  test('replay --probe re-derives the opening grid and matches the persisted target', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-replay-grid-probe-'));
    try {
      const dir = join(root, 'run');
      mkdirSync(dir);
      await seededRun(dir, 'run-grid-probe', 'replay-grid-probe', 3);
      const output: string[] = [];
      const errors: string[] = [];
      const exit = await runCli(
        ['replay', dir, '--probe'],
        (text) => output.push(text),
        (text) => errors.push(text),
      );
      expect(errors).toEqual([]);
      expect(exit).toBe(0);
      const parsed = JSON.parse(output[0] ?? '{}') as {
        equal?: boolean;
        gridEqual?: boolean | null;
        persistedGridChecksum?: string | null;
        firstGridChecksum?: string;
        secondGridChecksum?: string;
      };
      expect(parsed.equal).toBe(true);
      expect(parsed.gridEqual).toBe(true);
      expect(parsed.persistedGridChecksum).toMatch(/^[0-9a-f]{8}$/);
      expect(parsed.firstGridChecksum).toBe(parsed.persistedGridChecksum ?? '');
      expect(parsed.secondGridChecksum).toBe(
        parsed.persistedGridChecksum ?? '',
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60_000);
});
