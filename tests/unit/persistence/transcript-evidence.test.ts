/** Transcript persistence: atomic phase commits, checkpoints, truncation, dual-basis scores. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  openRunStore,
  type PersistedTranscriptEntry,
} from '../../../src/farmbench/persistence/run-store.ts';

const catalog = await loadCatalogBundle();

/** Opens a scratch store with one created run. */
function setup(seed: string) {
  const dir = mkdtempSync(join(tmpdir(), 'farmbench-transcript-'));
  const store = openRunStore(join(dir, 'run.sqlite'));
  const state = buildStartingState(catalog);
  store.createRun(
    {
      runId: 'run-1',
      seed,
      catalogHash: catalog.hash,
      createdAt: '2026-01-01T00:00:00.000Z',
      status: 'running',
    },
    state,
  );
  return { dir, store, state };
}

/** Closes and removes a scratch store. */
function teardown(dir: string, store: { close(): void }) {
  store.close();
  rmSync(dir, { recursive: true, force: true });
}

/** Entry. */
function entry(
  tick: number,
  round: number,
  name: string,
): PersistedTranscriptEntry {
  return {
    tick,
    phase: 'morning',
    round,
    toolCalls: [name],
    errorCode: null,
  };
}

// @lat: [[unit-persistence#Persistence unit tests#transcript evidence]]
describe('transcript evidence', () => {
  test('commitPhase persists the transcript slice atomically; reopening reproduces it', () => {
    const { dir, store, state } = setup('transcript-atomic');
    try {
      store.commitPhase('run-1', 1, 'morning', 0, { action: 'phase' }, state, [
        entry(0, 1, 'get_observation'),
        entry(0, 2, 'get_weather_forecast'),
      ]);
      const listed = store.listTranscriptEntries('run-1');
      expect(listed).toHaveLength(2);
      expect(listed[0]).toMatchObject({
        seq: 1,
        tick: 0,
        phase: 'morning',
        round: 1,
        toolCalls: ['get_observation'],
        errorCode: null,
      });
      expect(listed[1]).toMatchObject({ seq: 2, round: 2 });
      store.close();
      const reopened = openRunStore(join(dir, 'run.sqlite'));
      try {
        const again = reopened.listTranscriptEntries('run-1');
        expect(again).toHaveLength(2);
        expect(again.map((row) => row.toolCalls)).toEqual([
          ['get_observation'],
          ['get_weather_forecast'],
        ]);
        expect(reopened.listDayLogs('run-1')).toHaveLength(1);
      } finally {
        reopened.close();
      }
    } finally {
      teardown(dir, store);
    }
  });

  test('checkpoint and truncate roll back day-logs, snapshots, tasks, and transcript', () => {
    const { dir, store, state } = setup('transcript-truncate');
    try {
      const ticked = (ticks: number): FarmState => ({
        ...state,
        clock: { ...state.clock, ticks },
      });
      store.commitPhase('run-1', 1, 'morning', 0, { n: 1 }, ticked(0), [
        entry(0, 1, 'get_observation'),
      ]);
      const checkpoint = store.checkpointRun('run-1');
      store.commitPhase('run-1', 1, 'afternoon', 1, { n: 2 }, ticked(1), [
        entry(1, 1, 'end_phase'),
      ]);
      expect(store.listDayLogs('run-1')).toHaveLength(2);
      expect(store.listTranscriptEntries('run-1')).toHaveLength(2);
      store.truncateRunAfter('run-1', checkpoint);
      expect(store.listDayLogs('run-1')).toHaveLength(1);
      expect(store.listTranscriptEntries('run-1')).toHaveLength(1);
      expect(store.listTranscriptEntries('run-1')[0]).toMatchObject({
        round: 1,
        toolCalls: ['get_observation'],
      });
      expect(store.readLatestSnapshot('run-1')?.clock.ticks).toBe(0);
    } finally {
      teardown(dir, store);
    }
  });

  test('scoreRunAtStop persists both NAV bases; reopening reproduces them', () => {
    const { dir, store, state } = setup('transcript-score');
    try {
      const ticked: FarmState = {
        ...state,
        clock: clockAtTick(4),
      };
      store.commitPhase('run-1', 1, 'morning', 0, {}, state);
      store.commitPhase('run-1', 2, 'morning', 4, {}, ticked);
      const score = store.scoreRunAtStop('run-1');
      expect(score.openingBases?.holding.total).toBe(score.opening.total);
      expect(score.terminalBases).toBeDefined();
      store.close();
      const reopened = openRunStore(join(dir, 'run.sqlite'));
      try {
        const reread = reopened.readRunScore('run-1');
        expect(reread).toEqual(score);
        expect(reread?.terminalBases?.holding.total).toBe(
          score.terminalBases?.holding.total,
        );
      } finally {
        reopened.close();
      }
    } finally {
      teardown(dir, store);
    }
  });
  test('persists the state-delta readings attached to a transcript entry', () => {
    const { dir, store, state } = setup('transcript-deltas');
    try {
      store.commitPhase('run-1', 1, 'morning', 0, { n: 1 }, state, [
        {
          ...entry(0, 1, 'sell_spot'),
          deltas: [
            {
              key: 'cash',
              label: 'Cash',
              before: 100_000,
              after: 90_000,
              delta: -10_000,
              unit: 'USD',
            },
          ],
        },
      ]);
      const listed = store.listTranscriptEntries('run-1');
      expect(listed[0]?.deltas).toEqual([
        {
          key: 'cash',
          label: 'Cash',
          before: 100_000,
          after: 90_000,
          delta: -10_000,
          unit: 'USD',
        },
      ]);
      const reopened = openRunStore(join(dir, 'run.sqlite'));
      try {
        expect(
          reopened.listTranscriptEntries('run-1')[0]?.deltas?.[0]?.delta,
        ).toBe(-10_000);
      } finally {
        reopened.close();
      }
    } finally {
      teardown(dir, store);
    }
  });
  test('persists the bound-read digest that keeps a truncated result auditable', () => {
    const { dir, store, state } = setup('transcript-bounded-result');
    try {
      store.commitPhase('run-1', 1, 'morning', 0, { n: 1 }, state, [
        {
          ...entry(0, 1, 'get_observation'),
          resultDigest: 'a'.repeat(64),
          resultBytes: 633_115,
          resultLimit: 524_288,
        },
      ]);
      const listed = store.listTranscriptEntries('run-1');
      expect(listed[0]?.resultDigest).toBe('a'.repeat(64));
      expect(listed[0]?.resultBytes).toBe(633_115);
      expect(listed[0]?.resultLimit).toBe(524_288);
      const reopened = openRunStore(join(dir, 'run.sqlite'));
      try {
        expect(reopened.listTranscriptEntries('run-1')[0]?.resultDigest).toBe(
          'a'.repeat(64),
        );
      } finally {
        reopened.close();
      }
    } finally {
      teardown(dir, store);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
