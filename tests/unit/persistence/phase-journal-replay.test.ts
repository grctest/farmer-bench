/** Write-ahead phase journal and crash-resume replay contracts. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runCli } from '../../../src/farmbench/cli.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const RUN_ID = 'journal-run';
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

describe('write-ahead phase journal', () => {
  test('records a pass before mutation and settles it on commit', async () => {
    const dir = tempDir('journal-advance');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'journal-advance-seed' });
      store.createRun(metaFor(run.seed), run.state);
      const session = createSession(run, undefined, {
        runId: RUN_ID,
        store,
      });
      // morning -> afternoon -> evening -> night -> morning
      for (let index = 0; index < 4; index += 1) {
        await invokeTool(session, 'end_phase');
      }
      const journal = store.listPhaseJournal(RUN_ID);
      expect(journal.length).toBeGreaterThan(0);
      const night = journal.find((entry) => entry.tick === 3);
      expect(night).toBeDefined();
      expect(night?.phase).toBe('night');
      expect(night?.state).toBe('committed');
      expect(journal.every((entry) => entry.state === 'committed')).toBe(true);
      expect(store.listPendingPhaseJournal(RUN_ID)).toEqual([]);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  test('leaves a started row for an interrupted pass and reports it on resume', async () => {
    const dir = tempDir('journal-pending');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'journal-pending-seed' });
      const session = createSession(run);
      await invokeTool(session, 'end_phase');
      const tickedState = session.run.state;
      store.createRun(metaFor(run.seed), run.state);
      store.writeSnapshot(RUN_ID, tickedState);
      // Simulate a hard kill after the write-ahead marker, before commit.
      store.beginPhaseJournal(RUN_ID, 2, 'evening', {
        kind: 'phase_advance',
        triggerTool: 'end_phase',
      });
      expect(store.listPendingPhaseJournal(RUN_ID)).toHaveLength(1);
    } finally {
      store.close();
    }
    const output: string[] = [];
    const errors: string[] = [];
    const exit = await runCli(
      ['replay', dir, '--resume', '--strict'],
      (text) => output.push(text),
      (text) => errors.push(text),
    );
    expect(exit).toBe(0);
    const parsed = JSON.parse(output[0] ?? '{}') as {
      replayPerformed?: boolean;
      resumeTick?: number;
      verifiedTick?: number;
      equal?: boolean;
      pendingPhaseJournal?: { tick: number; phase: string; state: string }[];
    };
    expect(parsed.replayPerformed).toBe(true);
    expect(parsed.resumeTick).toBe(0);
    expect(parsed.verifiedTick).toBe(1);
    expect(parsed.equal).toBe(true);
    expect(parsed.pendingPhaseJournal).toEqual([
      expect.objectContaining({ tick: 2, phase: 'evening', state: 'started' }),
    ]);
    rmSync(dir, { recursive: true, force: true });
  }, 60_000);
});

describe('replay --resume without --until-day', () => {
  async function writeReplayRun(dir: string, seed: string): Promise<void> {
    const dbPath = join(dir, 'run.sqlite');
    const run = await createRun({ seed });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    const second = session.run.state;
    await invokeTool(session, 'end_phase');
    const third = session.run.state;
    const store = openRunStore(dbPath);
    try {
      store.createRun(metaFor(seed), run.state);
      store.writeSnapshot(RUN_ID, second);
      store.writeSnapshot(RUN_ID, third);
    } finally {
      store.close();
    }
  }

  test('replays the last committed frame instead of comparing it with itself', async () => {
    const dir = tempDir('replay-default');
    try {
      await writeReplayRun(dir, 'replay-default-seed');
      const output: string[] = [];
      const exit = await runCli(
        ['replay', dir, '--resume', '--strict'],
        (text) => output.push(text),
        () => {},
      );
      expect(exit).toBe(0);
      const parsed = JSON.parse(output[0] ?? '{}') as {
        replayPerformed?: boolean;
        resumeTick?: number;
        verifiedTick?: number;
        advancedPhases?: number;
        equal?: boolean;
      };
      expect(parsed.replayPerformed).toBe(true);
      expect(parsed.advancedPhases ?? 0).toBeGreaterThan(0);
      expect(parsed.resumeTick).toBe(1);
      expect(parsed.verifiedTick).toBe(2);
      expect(parsed.equal).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  test('rejects a run with a single snapshot rather than self-comparing', async () => {
    const dir = tempDir('replay-single');
    try {
      const dbPath = join(dir, 'run.sqlite');
      const run = await createRun({ seed: 'replay-single-seed' });
      const store = openRunStore(dbPath);
      try {
        store.createRun(metaFor(run.seed), run.state);
      } finally {
        store.close();
      }
      const errors: string[] = [];
      const exit = await runCli(
        ['replay', dir, '--resume'],
        () => {},
        (text) => errors.push(text),
      );
      expect(exit).toBe(2);
      expect(errors[0] ?? '').toContain(
        'no committed snapshot before the verification target',
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});

describe('snapshot dedupe uniqueness', () => {
  test('writeSnapshot is idempotent and the dedupe index rejects duplicates', async () => {
    const dir = tempDir('snapshot-dedupe');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'snapshot-dedupe-seed' });
      store.createRun(metaFor(run.seed), run.state);
      const before = store.listSnapshots(RUN_ID).length;
      store.writeSnapshot(RUN_ID, run.state);
      expect(store.listSnapshots(RUN_ID).length).toBe(before);
      expect(() =>
        store.db
          .prepare(
            `INSERT INTO state_snapshot
               (run_id, tick, state_json, state_hash, created_at, year_index, day, phase)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            RUN_ID,
            run.state.clock.ticks,
            '{}',
            'duplicate-hash',
            CREATED_AT,
            run.state.clock.yearIndex,
            run.state.clock.day,
            run.state.clock.phase,
          ),
      ).not.toThrow();
      expect(() =>
        store.db
          .prepare(
            `INSERT INTO state_snapshot
               (run_id, tick, state_json, state_hash, created_at, year_index, day, phase)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            RUN_ID,
            run.state.clock.ticks,
            '{}',
            'duplicate-hash',
            CREATED_AT,
            run.state.clock.yearIndex,
            run.state.clock.day,
            run.state.clock.phase,
          ),
      ).toThrow();
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('truncateRunAfter watermarks', () => {
  test('restores the checkpoint snapshot ledger/event lengths', () => {
    const dir = tempDir('truncate-watermarks');
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const base = buildStartingState(catalog);
      const first: FarmState = {
        ...base,
        ledger: postLedgerEntry(base.ledger, base.clock, 'First income', [
          { accountId: 'cash', direction: 'debit', amountCents: 100 },
          {
            accountId: 'other_income',
            direction: 'credit',
            amountCents: 100,
          },
        ]),
      };
      const advanced = ticked(first, 1);
      const second: FarmState = {
        ...advanced,
        ledger: postLedgerEntry(
          advanced.ledger,
          advanced.clock,
          'Second income',
          [
            { accountId: 'cash', direction: 'debit', amountCents: 200 },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: 200,
            },
          ],
        ),
      };
      store.createRun(metaFor('truncate-seed'), base);
      const checkpoint = store.checkpointRun(RUN_ID);
      store.commitPhase(RUN_ID, 1, 'morning', 0, { n: 1 }, first);
      store.commitPhase(RUN_ID, 1, 'afternoon', 1, { n: 2 }, second);
      expect(store.readAppendWatermarks(RUN_ID)?.postingCount).toBe(
        second.ledger.postings.length,
      );
      store.truncateRunAfter(RUN_ID, checkpoint);
      expect(store.readAppendWatermarks(RUN_ID)).toEqual({
        postingCount: base.ledger.postings.length,
        eventCount: base.events.length,
      });
      expect(store.readLatestSnapshot(RUN_ID)?.clock.ticks).toBe(0);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
