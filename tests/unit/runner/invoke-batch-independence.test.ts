/** Transactional batches: any rejected call rolls back every accepted call. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { harnessFaultFrom } from '../../../src/farmbench/core/errors.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import {
  applyGridTickToState,
  gridEntryFor,
  gridLiveChecksum,
  queueZoneCommitDelta,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import { rollupCacheStats } from '../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
  restoreSessionMutable,
  sessionOperatorTelemetry,
  snapshotSessionMutable,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#invoke batch independence]]
describe('invoke batch independence', () => {
  test('a rejected call rolls back the batch successes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-batch-rollback-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'batch-rollback' });
      store.createRun(
        {
          runId: 'batch-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'batch-run',
        store,
      });
      session.systems = [];
      session.expectedSystems = [];

      await invokeTool(session, 'end_phase');
      const ticksBefore = session.run.state.clock.ticks;
      const hashBefore = stateHash(session.run.state);
      const transcriptBefore = session.transcript.length;
      const dayLogsBefore = store.listDayLogs('batch-run').length;
      const snapshotsBefore = store.listSnapshots('batch-run').length;
      expect(dayLogsBefore).toBeGreaterThan(0);

      const results = await invokeBatch(session, [
        { name: 'get_observation' },
        { name: 'no_such_tool_xyz' },
      ]);
      expect(results.map((result) => result.ok)).toEqual([false, false]);
      expect(results[0]?.code).toBe('BATCH_ROLLED_BACK');
      expect(results[1]?.code).toBe('UNKNOWN_TOOL');
      // The rejected call fails the whole batch: nothing survives.
      expect(session.run.state.clock.ticks).toBe(ticksBefore);
      expect(stateHash(session.run.state)).toBe(hashBefore);
      expect(session.transcript.length).toBe(transcriptBefore);
      expect(store.listDayLogs('batch-run')).toHaveLength(dayLogsBefore);
      expect(store.listSnapshots('batch-run')).toHaveLength(snapshotsBefore);
      expect(sessionOperatorTelemetry(session).lastBatchRollback).toMatchObject(
        {
          rolledBack: true,
          failedCallIndex: 1,
          preStateHash: hashBefore,
          restoredGridChecksum: gridLiveChecksum(session.gridWorld),
        },
      );
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a mixed batch leaves the grid world usable', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-grid-rollback-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'grid-rollback' });
      store.createRun(
        {
          runId: 'grid-rollback-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'grid-rollback-run',
        store,
      });
      await invokeTool(session, 'end_phase');
      const entry = [...session.gridWorld.store.values()][0];
      expect(entry).toBeDefined();
      expect(entry?.dirty.dirtyCount).toBeGreaterThanOrEqual(0);

      const results = await invokeBatch(session, [
        { name: 'get_observation' },
        { name: 'no_such_tool_xyz' },
      ]);
      expect(results.map((result) => result.ok)).toEqual([false, false]);

      const restored = [...session.gridWorld.store.values()][0];
      expect(restored?.dirty.dirtyCount).toBeGreaterThanOrEqual(0);
      // The rolled-back batch leaves the grid world in a state the next tick can use.
      await expect(invokeTool(session, 'end_phase')).resolves.toMatchObject({
        code: 'OK',
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  test('a successful batch keeps its transcript entries', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-batch-ok-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'batch-ok' });
      store.createRun(
        {
          runId: 'batch-ok-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'batch-ok-run',
        store,
      });
      session.systems = [];
      session.expectedSystems = [];
      const before = session.transcript.length;
      const results = await invokeBatch(session, [{ name: 'get_observation' }]);
      expect(results.map((result) => result.ok)).toEqual([true]);
      expect(session.transcript.length).toBe(before + 1);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a minted input order is undone when the dependent call rejects', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const before = {
      hash: stateHash(session.run.state),
      cashCents: session.run.state.finance.cashCents,
      postings: session.run.state.ledger.postings.length,
      scheduled: session.run.state.scheduled.length,
      transcript: session.transcript.length,
      idempotency: session.idempotency.size,
      nav: computeNav(session.run.state).total,
    };
    const results = await invokeBatch(session, [
      {
        name: 'order_input',
        args: { product: 'fertilizer-n', quantity: 100 },
      },
      {
        name: 'plant_field',
        args: {
          fieldId: 'F-999',
          cropId: 'corn',
          seed_units: 1000,
          acres: 10,
        },
      },
    ]);
    expect(results.map((result) => result.ok)).toEqual([false, false]);
    expect(results[0]?.code).toBe('BATCH_ROLLED_BACK');
    expect(results[0]?.data).toMatchObject({
      rolledBack: true,
      failedIndex: 1,
      preStateHash: before.hash,
    });
    expect(results[1]?.code).toBe('UNKNOWN_FIELD');
    expect(stateHash(session.run.state)).toBe(before.hash);
    expect(session.run.state.finance.cashCents).toBe(before.cashCents);
    expect(session.run.state.ledger.postings).toHaveLength(before.postings);
    expect(session.run.state.scheduled).toHaveLength(before.scheduled);
    expect(session.transcript).toHaveLength(before.transcript);
    expect(session.idempotency.size).toBe(before.idempotency);
    expect(computeNav(session.run.state).total).toBe(before.nav);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
    const diagnostic = sessionOperatorTelemetry(session).lastBatchRollback;
    expect(diagnostic).toMatchObject({
      rolledBack: true,
      failedCallIndex: 1,
      preStateHash: before.hash,
    });
    // The discarded half-settled state was distinct from the restored state.
    expect(diagnostic?.postStateHash).not.toBe(before.hash);
  });

  test('a rolled-back loan draw leaves cash and debt untouched', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const beforeCash = session.run.state.finance.cashCents;
    const beforeDebt = session.run.state.finance.debtCents;
    const beforePostings = session.run.state.ledger.postings.length;
    const results = await invokeBatch(session, [
      { name: 'borrow_operating_line', args: { amountCents: 100000 } },
      { name: 'harvest_field', args: { fieldId: 'F-001' } },
    ]);
    expect(results[1]?.code).toBe('FROST_RISK');
    expect(session.run.state.finance.cashCents).toBe(beforeCash);
    expect(session.run.state.finance.debtCents).toBe(beforeDebt);
    expect(session.run.state.ledger.postings).toHaveLength(beforePostings);
  });

  test('a rolled-back machinery sale restores NAV and the state hash', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const beforeNav = computeNav(session.run.state).total;
    const beforeHash = stateHash(session.run.state);
    const results = await invokeBatch(session, [
      { name: 'sell_machine', args: { machineId: 'combine_class7' } },
      { name: 'harvest_field', args: { fieldId: 'F-001' } },
    ]);
    expect(results[0]?.code).toBe('BATCH_ROLLED_BACK');
    expect(results[1]?.code).toBe('FROST_RISK');
    expect(computeNav(session.run.state).total).toBe(beforeNav);
    expect(stateHash(session.run.state)).toBe(beforeHash);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('a fresh-key retry after a rolled-back batch executes exactly once', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const cashBefore = session.run.state.finance.cashCents;
    const first = await invokeBatch(session, [
      {
        name: 'order_input',
        args: { product: 'fertilizer-n', quantity: 100 },
      },
      {
        name: 'plant_field',
        args: {
          fieldId: 'F-999',
          cropId: 'corn',
          seed_units: 1000,
          acres: 10,
        },
      },
    ]);
    expect(first.map((result) => result.ok)).toEqual([false, false]);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(session.run.state.scheduled).toHaveLength(0);

    const retry = await invokeBatch(session, [
      {
        name: 'order_input',
        args: { product: 'fertilizer-n', quantity: 100 },
        callId: 'retry-order-1',
      },
    ]);
    expect(retry[0]?.ok).toBe(true);
    expect(retry[0]?.code).toBe('OK');
    expect(retry[0]?.dedupe).toBe('fresh');
    expect(session.run.state.scheduled).toHaveLength(1);
    expect(session.run.state.ledger.postings).toHaveLength(2);
    const cashAfterRetry = session.run.state.finance.cashCents;
    expect(cashAfterRetry).toBeLessThan(cashBefore);

    const replay = await invokeBatch(session, [
      {
        name: 'order_input',
        args: { product: 'fertilizer-n', quantity: 100 },
        callId: 'retry-order-1',
      },
    ]);
    expect(replay[0]?.dedupe).toBe('cached');
    expect(session.run.state.scheduled).toHaveLength(1);
    expect(session.run.state.finance.cashCents).toBe(cashAfterRetry);
  });

  test('an isolated failed certification exam commits its fee and cooldown', async () => {
    const run = await createRun({ seed: 'batch-certification-failure' });
    const examWorker = {
      id: 'W-BATCH-CERT',
      role: 'field' as const,
      skill: 1,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        labour: {
          workers: [...(run.state.labour?.workers ?? []), examWorker],
          wagesPayableCents: run.state.labour?.wagesPayableCents ?? 0,
        },
      },
    });
    const cashBefore = session.run.state.finance.cashCents;
    const examCall = {
      name: 'manage_workforce',
      args: {
        action: 'certify',
        workerId: examWorker.id,
        certification: 'sprayer_applicator',
      },
    };
    const mixed = await invokeBatch(session, [
      examCall,
      { name: 'get_observation' },
    ]);
    expect(mixed[0]?.data).toMatchObject({ isolatedCallRequired: true });
    expect(session.run.state.finance.cashCents).toBe(cashBefore);

    const result = await invokeBatch(session, [examCall]);
    expect(result[0]?.code).toBe('CERT_EXAM_FAILED');
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      session.run.state.workerSeams?.find(
        (seam) => seam.workerId === examWorker.id,
      )?.certAttempts,
    ).toBe(1);
  });
  test('restoring twice keeps the snapshot immutable and re-clones the grid', async () => {
    const run = await createRun({ seed: 'rollback-immutable' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    const gridKey = [...session.gridWorld.store.keys()][0]!;
    const liveEntry = session.gridWorld.store.get(gridKey)!;
    const checksumBefore = gridLiveChecksum(session.gridWorld);
    const snapshot = snapshotSessionMutable(session);

    restoreSessionMutable(session, snapshot);
    const restoredEntry = session.gridWorld.store.get(gridKey)!;
    expect(restoredEntry).not.toBe(liveEntry);
    expect(restoredEntry).not.toBe(snapshot.gridStore.get(gridKey));
    expect(session.roundsByPhase).not.toBe(snapshot.roundsByPhase);
    expect(session.idempotency).not.toBe(snapshot.idempotency);

    restoredEntry.dirty.clearAll();
    session.gridWorld.lastStats = [];
    session.harnessErrors.push(harnessFaultFrom(new Error('fault'), 'test'));
    restoreSessionMutable(session, snapshot);
    expect(gridLiveChecksum(session.gridWorld)).toBe(checksumBefore);
    expect(session.harnessErrors).toHaveLength(0);
    expect(session.gridWorld.lastStats).toEqual(snapshot.lastStats);
  });

  test('restore keeps strike counters monotonic without mutating the snapshot', async () => {
    const run = await createRun({ seed: 'rollback-strikes-immutable' });
    const session = createSession(run);
    const snapshot = snapshotSessionMutable(session);
    await invokeTool(session, 'no_such_tool_xyz');
    expect(snapshot.failureCounts.size).toBe(0);
    restoreSessionMutable(session, snapshot);
    expect(snapshot.failureCounts.size).toBe(0);
    expect(snapshot.lockedCalls.size).toBe(0);
    expect(session.failureCounts.size).toBeGreaterThan(0);
  });

  test('restore recovers dropped transcript entries, not just the length', async () => {
    const run = await createRun({ seed: 'rollback-transcript' });
    const session = createSession(run);
    await invokeTool(session, 'get_observation');
    await invokeTool(session, 'get_observation');
    const snapshot = snapshotSessionMutable(session);
    const expected = session.transcript.slice();
    // Simulate a phase commit that trimmed the in-memory transcript.
    session.transcript.length = 0;
    restoreSessionMutable(session, snapshot);
    expect(session.transcript).toHaveLength(expected.length);
    expect(session.transcript).toEqual(expected);
  });

  test('restore clears rollup cache and restores cache version and lastStats', async () => {
    const run = await createRun({ seed: 'rollback-cache-stats' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    const cache = session.gridWorld.rollupCache;
    const snapshot = snapshotSessionMutable(session);
    cache.version += 5;
    cache.bumps += 5;
    cache.hits += 3;
    cache.lastBumpReason = 'failed-batch';
    session.gridWorld.lastStats = [];
    restoreSessionMutable(session, snapshot);
    expect(rollupCacheStats(cache)).toMatchObject({
      version: snapshot.rollupCache.version,
      bumps: snapshot.rollupCache.bumps,
      hits: snapshot.rollupCache.hits,
      lastBumpReason: snapshot.rollupCache.lastBumpReason,
      entries: 0,
      staleEntries: 0,
    });
    expect(session.gridWorld.lastStats).toEqual(snapshot.lastStats);
  });

  test('a rolled-back batch releases call ids consumed by the failed batch', async () => {
    const run = await createRun({ seed: 'rollback-call-id-release' });
    const session = createSession(run);
    const first = await invokeBatch(session, [
      { name: 'get_observation', callId: 'shared-id' },
      { name: 'no_such_tool_xyz' },
    ]);
    expect(first[0]?.code).toBe('BATCH_ROLLED_BACK');
    expect(session.callIdFingerprints.has('shared-id')).toBe(false);
    const reuse = await invokeTool(
      session,
      'get_upcoming_obligations',
      { horizonDays: 7 },
      'shared-id',
    );
    expect(reuse.dedupe).not.toBe('conflict');
    expect(reuse.code).toBe('OK');
  });

  test('observation discloses transactional batch policy before calls', async () => {
    const run = await createRun({ seed: 'rollback-orientation' });
    const session = createSession(run);
    const obs = await invokeTool(session, 'get_observation');
    expect(obs.data).toMatchObject({
      batchPolicy: 'transactional',
      rollbackAvailable: true,
    });
  });

  test('a failing step skips later calls in the batch', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const results = await invokeBatch(session, [
      {
        name: 'start_work_order',
        args: { operation: 'till', fieldId: 'F-001' },
      },
      { name: 'plant_field', args: { fieldId: 'F-001' } },
      {
        name: 'start_work_order',
        args: { operation: 'mulch', fieldId: 'F-001' },
      },
    ]);
    expect(results.map((result) => result.code)).toEqual([
      'BATCH_ROLLED_BACK',
      'VALIDATION_ERROR',
      'BATCH_ROLLED_BACK',
    ]);
    expect(session.run.state.workOrders).toHaveLength(0);
    expect(results[2]?.data).toMatchObject({
      index: 2,
      rolledBack: true,
      failedIndex: 1,
    });
  });

  test('rollback drops queued zone-commit deltas from the grid world', async () => {
    const firstRun = await createRun({ seed: '1' });
    const first = createSession(firstRun);
    const controlRun = await createRun({ seed: '1' });
    const control = createSession(controlRun);
    await invokeTool(first, 'end_phase');
    await invokeTool(control, 'end_phase');
    const key = [...first.gridWorld.store.keys()][0];
    if (key === undefined) throw new Error('expected a live grid entry');
    const fieldId = key.split('::')[1];
    if (fieldId === undefined) throw new Error('expected a field id');
    const snapshot = snapshotSessionMutable(first);
    queueZoneCommitDelta(
      { fieldId, zoneId: 'Z-01', nitrogenKgHa: 500 },
      first.gridWorld,
    );
    restoreSessionMutable(first, snapshot);
    applyGridTickToState(
      first.run.state,
      first.run.seed,
      first.run.state.clock,
      { world: first.gridWorld },
    );
    applyGridTickToState(
      control.run.state,
      control.run.seed,
      control.run.state.clock,
      { world: control.gridWorld },
    );
    const restored = gridEntryFor(first.run.seed, fieldId, first.gridWorld);
    const reference = gridEntryFor(
      control.run.seed,
      fieldId,
      control.gridWorld,
    );
    if (restored === undefined || reference === undefined) {
      throw new Error('expected a live grid entry after the tick');
    }
    expect(Array.from(restored.field.layers.nitrogenKgHa)).toEqual(
      Array.from(reference.field.layers.nitrogenKgHa),
    );
  }, 60_000);

  test('read-only snapshots skip the grid raster deep clone', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    const shallow = snapshotSessionMutable(session, { skipGridClone: true });
    expect(shallow.gridStore).toBe(session.gridWorld.store);
    const full = snapshotSessionMutable(session);
    expect(full.gridStore).not.toBe(session.gridWorld.store);
  });

  test('restore rejects a snapshot whose run state mutated in place', async () => {
    const run = await createRun({ seed: 'rollback-digest' });
    const session = createSession(run);
    const previous = process.env['FARMBENCH_VERIFY_CACHE'];
    process.env['FARMBENCH_VERIFY_CACHE'] = '1';
    try {
      const snapshot = snapshotSessionMutable(session);
      expect(snapshot.runStateHash).not.toBeNull();
      const state = snapshot.run.state as unknown as {
        finance: { cashCents: number };
      };
      state.finance.cashCents = 1;
      expect(() => restoreSessionMutable(session, snapshot)).toThrow(
        /mutated in place/,
      );
    } finally {
      if (previous === undefined) {
        delete process.env['FARMBENCH_VERIFY_CACHE'];
      } else {
        process.env['FARMBENCH_VERIFY_CACHE'] = previous;
      }
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeBatch).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
