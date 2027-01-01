/** Snapshot watermark regressions: cursor observability, rollback pruning,
 * nightly cursor advancement, checkpoint cursor capture and replay tooling. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  openRunStore,
  type RunStore,
} from '../../../src/farmbench/persistence/run-store.ts';
import { writeWatermarks } from '../../../src/farmbench/persistence/snapshot-storage.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const RUN_ID = 'watermark-run';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

function tempDir(label: string): string {
  return mkdtempSync(join(tmpdir(), `farmbench-${label}-`));
}

function metaFor(seed: string) {
  return {
    runId: RUN_ID,
    seed,
    catalogHash: catalog.hash,
    createdAt: CREATED_AT,
    status: 'running' as const,
  };
}

function ticked(state: FarmState, ticks: number): FarmState {
  let clock = state.clock;
  while (clock.ticks < ticks) clock = advancePhase(clock);
  return { ...state, clock };
}

function withPosting(
  state: FarmState,
  tick: number,
  amount: number,
): FarmState {
  const base = ticked(state, tick);
  return {
    ...base,
    ledger: postLedgerEntry(base.ledger, base.clock, `Posting ${amount}`, [
      { accountId: 'cash', direction: 'debit', amountCents: amount },
      { accountId: 'other_income', direction: 'credit', amountCents: amount },
    ]),
    finance: {
      ...base.finance,
      cashCents: base.finance.cashCents + amount,
    },
  };
}

function countRows(store: RunStore, table: string, runId: string): number {
  return (
    store.db
      .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE run_id = ?`)
      .get(runId) as { n: number }
  ).n;
}

describe('append cursor rollback pruning', () => {
  test('truncateRunAfter removes ledger/event rows from the discarded branch', () => {
    const dir = tempDir('wm-rollback');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const base = buildStartingState(catalog);
      store.createRun(metaFor('rollback-prune'), base);
      const first = withPosting(base, 1, 100);
      store.commitPhase(RUN_ID, 1, 'morning', 1, { n: 1 }, first);
      const checkpoint = store.checkpointRun(RUN_ID);
      expect(checkpoint.postingWatermark).toBe(first.ledger.postings.length);
      const second = withPosting(first, 2, 200);
      const withEvent: FarmState = {
        ...second,
        events: [
          ...second.events,
          {
            id: 'EV-000001',
            eventId: 'EV-000001',
            name: 'branch event',
            day: 1,
            yearIndex: 0,
            phase: 'afternoon',
            startTick: 2,
            expiresAtTick: 10,
            severity: 'low',
            affectedSystems: [],
          },
        ],
      };
      store.commitPhase(RUN_ID, 1, 'afternoon', 2, { n: 2 }, withEvent);
      expect(countRows(store, 'ledger', RUN_ID)).toBe(
        withEvent.ledger.postings.length,
      );
      expect(countRows(store, 'events', RUN_ID)).toBe(1);

      store.truncateRunAfter(RUN_ID, checkpoint);
      expect(countRows(store, 'ledger', RUN_ID)).toBe(
        first.ledger.postings.length,
      );
      expect(countRows(store, 'events', RUN_ID)).toBe(0);
      expect(store.readLedgerEvidence(RUN_ID)).toHaveLength(
        first.ledger.postings.length,
      );
      expect(store.readEventEvidence(RUN_ID)).toHaveLength(0);
      expect(store.readAppendWatermarks(RUN_ID)).toEqual({
        postingCount: first.ledger.postings.length,
        eventCount: 0,
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('nightly snapshot cursor advancement', () => {
  test('every commit advances the cursor even when no snapshot is written', () => {
    const dir = tempDir('wm-nightly');
    const store = openRunStore(join(dir, 'run.sqlite'), {
      snapshotMode: 'nightly',
    });
    try {
      const base = buildStartingState(catalog);
      store.createRun(metaFor('nightly-cursor'), base);
      const snapshotsAtCreate = countRows(store, 'state_snapshot', RUN_ID);
      const morning = withPosting(base, 1, 10);
      store.commitPhase(RUN_ID, 1, 'afternoon', 1, { n: 1 }, morning);
      expect(countRows(store, 'state_snapshot', RUN_ID)).toBe(
        snapshotsAtCreate,
      );
      expect(store.readAppendWatermarks(RUN_ID)).toEqual({
        postingCount: morning.ledger.postings.length,
        eventCount: morning.events.length,
      });
      const evening = withPosting(morning, 2, 20);
      store.commitPhase(RUN_ID, 1, 'evening', 2, { n: 2 }, evening);
      expect(store.readAppendWatermarks(RUN_ID)?.postingCount).toBe(
        evening.ledger.postings.length,
      );
      expect(countRows(store, 'ledger', RUN_ID)).toBe(
        evening.ledger.postings.length,
      );
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('append cursor tool surface', () => {
  test('get_commit_cursor returns null without persistence and the cursor with one', async () => {
    const dir = tempDir('wm-cursor-tool');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'cursor-tool-seed' });
      const bare = createSession(run);
      const bareResult = await invokeTool(bare, 'get_commit_cursor', {});
      expect(bareResult.code).toBe('OK');
      expect(
        (bareResult.data as { watermarks: unknown }).watermarks,
      ).toBeNull();

      store.createRun(metaFor(run.seed), run.state);
      const session = createSession(run, undefined, { runId: RUN_ID, store });
      const cursor = await invokeTool(session, 'get_commit_cursor', {});
      expect(cursor.code).toBe('OK');
      expect(
        (cursor.data as { watermarks: { postingCount: number } | null })
          .watermarks?.postingCount,
      ).toBe(run.state.ledger.postings.length);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('get_replay_frame pages frames and diffs two ticks', async () => {
    const dir = tempDir('wm-replay-tool');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const base = buildStartingState(catalog);
      store.createRun(metaFor('replay-tool'), base);
      const first = withPosting(base, 1, 100);
      store.commitPhase(RUN_ID, 1, 'morning', 1, { n: 1 }, first);
      const second = withPosting(first, 2, 200);
      store.commitPhase(RUN_ID, 1, 'afternoon', 2, { n: 2 }, second);
      const run = await createRun({ seed: 'replay-tool-seed' });
      const session = createSession({ ...run, state: second }, undefined, {
        runId: RUN_ID,
        store,
      });
      const page = await invokeTool(session, 'get_replay_frame', {
        cursor: 0,
        limit: 2,
      });
      expect(page.code).toBe('OK');
      const pageData = page.data as { frames: unknown[]; total: number };
      expect(pageData.frames).toHaveLength(2);
      expect(pageData.total).toBeGreaterThanOrEqual(3);

      const diff = await invokeTool(session, 'get_replay_frame', {
        fromTick: 1,
        toTick: 2,
      });
      expect(diff.code).toBe('OK');
      const diffData = diff.data as {
        diff: { addedPostingIds: string[] } | null;
      };
      expect(diffData.diff?.addedPostingIds.length).toBe(1);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('writeWatermarks guard', () => {
  test('fails loudly when the run has no metadata row', () => {
    const dir = tempDir('wm-guard');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      expect(() => writeWatermarks(store.db, 'missing-run', 1, 0)).toThrow();
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
