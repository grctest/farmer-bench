/** Per-snapshot grid replay reads and the agent-facing verify_grid_replay tool. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { gridLiveChecksum } from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  readGridSnapshotsForSnapshot,
  restoreGridSnapshotsForSnapshot,
} from '../../../src/farmbench/persistence/grid-snapshots.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

describe('per-snapshot grid replay reads', () => {
  test('restores the exact grid rows bound to each committed frame', async () => {
    const seed = 'grid-snapshot-frames';
    const store = openRunStore(':memory:');
    try {
      const run = await createRun({ seed });
      store.createRun(
        {
          runId: seed,
          seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: seed,
        store,
      });
      const checksums = new Map<number, string>();
      for (let phaseIndex = 0; phaseIndex < 3; phaseIndex += 1) {
        await invokeTool(session, 'end_phase');
        const tick = session.run.state.clock.ticks;
        checksums.set(tick, gridLiveChecksum(session.gridWorld));
      }
      const snapshots = store.readSnapshotStates(seed);
      const ticks = snapshots.map((entry) => entry.tick);
      expect(ticks[0]).toBe(0);
      expect(ticks.length).toBeGreaterThan(1);
      const opening = snapshots[0];
      const tickOne = snapshots.find((entry) => entry.tick === 1);
      const newest = snapshots.at(-1);
      if (
        opening === undefined ||
        tickOne === undefined ||
        newest === undefined
      )
        throw new Error('missing snapshots');
      // The tick-0 opening frame has no allocated grid; replay re-derives it.
      expect(readGridSnapshotsForSnapshot(store.db, seed, opening.id)).toEqual(
        [],
      );
      const restoredOne = restoreGridSnapshotsForSnapshot(
        store.db,
        seed,
        tickOne.id,
      );
      expect(restoredOne.recordCount).toBe(1);
      expect(restoredOne.checksum).toBe(checksums.get(1) ?? '');
      const restoredNewest = restoreGridSnapshotsForSnapshot(
        store.db,
        seed,
        newest.id,
      );
      expect(restoredNewest.checksum).toBe(checksums.get(newest.tick) ?? '');
      if (newest.tick !== tickOne.tick) {
        expect(restoredOne.checksum).not.toBe(restoredNewest.checksum);
      }
    } finally {
      store.close();
    }
  }, 60_000);
});

describe('verify_grid_replay tool', () => {
  test('compares persisted snapshots with the live world and reports live deltas', async () => {
    const seed = 'verify-grid-replay-tool';
    const store = openRunStore(':memory:');
    try {
      const run = await createRun({ seed });
      store.createRun(
        {
          runId: seed,
          seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: seed,
        store,
      });
      const fieldId = run.state.fields[0]?.id ?? '';
      const before = await invokeTool(session, 'verify_grid_replay', {});
      expect(before.code).toBe('OK');
      const beforeData = before.data as {
        persistedGrid?: boolean;
        snapshotId?: number | null;
      };
      expect(beforeData.persistedGrid).toBe(false);
      expect(beforeData.snapshotId).not.toBeNull();

      await invokeTool(session, 'end_phase');
      const liveChecksum = gridLiveChecksum(session.gridWorld);
      const after = await invokeTool(session, 'verify_grid_replay', {});
      expect(after.code).toBe('OK');
      const afterData = after.data as {
        persisted?: boolean;
        verified?: boolean;
        snapshotId?: number | null;
        persistedGrid?: boolean;
        persistedChecksum?: string | null;
        liveChecksum?: string | null;
        matches?: boolean | null;
        verifiedChecksums?: Record<string, string>;
        liveDeltas?: readonly {
          fieldId: string;
          layer: string;
          dirtyChunks: number;
          deltaChecksum: string;
        }[];
      };
      expect(afterData.persisted).toBe(true);
      expect(afterData.verified).toBe(true);
      expect(afterData.persistedGrid).toBe(true);
      expect(afterData.persistedChecksum).toBe(liveChecksum);
      expect(afterData.liveChecksum).toBe(liveChecksum);
      expect(afterData.matches).toBe(true);
      expect(afterData.verifiedChecksums?.[fieldId]).toMatch(/^[0-9a-f]{8}$/);
      const liveDelta = afterData.liveDeltas?.find(
        (entry) => entry.fieldId === fieldId,
      );
      expect(liveDelta?.layer).toBe('moistureMm');
      expect(liveDelta?.deltaChecksum).toMatch(/^[0-9a-f]{8}$/);
      expect(typeof liveDelta?.dirtyChunks).toBe('number');

      const snapshots = store.readSnapshotStates(seed);
      const opening = snapshots[0];
      if (opening === undefined) throw new Error('missing opening snapshot');
      const openingVerify = await invokeTool(session, 'verify_grid_replay', {
        snapshotId: opening.id,
      });
      expect(openingVerify.code).toBe('OK');
      expect(openingVerify.data).toMatchObject({
        persisted: true,
        snapshotId: opening.id,
        persistedGrid: false,
        matches: null,
        replayReDerivesFromSeed: true,
      });

      const unknown = await invokeTool(session, 'verify_grid_replay', {
        snapshotId: 9_999,
      });
      expect(unknown.code).toBe('NOT_FOUND');

      const invalid = await invokeTool(session, 'verify_grid_replay', {
        snapshotId: 'nope',
      });
      expect(invalid.code).toBe('VALIDATION_ERROR');

      const storeless = createSession(await createRun({ seed }));
      const noStore = await invokeTool(storeless, 'verify_grid_replay', {});
      expect(noStore.code).toBe('OK');
      expect(noStore.data).toMatchObject({
        persisted: false,
        verified: false,
      });
      const observation = buildObservation(run.state, { seed });
      expect(observation.gridSnapshot).toEqual({
        snapshotId: null,
        checksum: null,
        fieldCount: 0,
        enablingTool: 'get_grid_status',
        replayTool: 'verify_grid_replay',
      });
    } finally {
      store.close();
    }
  }, 60_000);
});

expectTypeOf(readGridSnapshotsForSnapshot).not.toBeAny();
expectTypeOf(restoreGridSnapshotsForSnapshot).not.toBeAny();
