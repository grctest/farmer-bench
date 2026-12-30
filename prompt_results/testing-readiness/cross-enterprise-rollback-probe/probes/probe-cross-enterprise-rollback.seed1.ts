/**
 * Cross-enterprise partial-settlement rollback probe (fixed seed 1).
 *
 * Runs a local dispatcher probe (no live model provider) that:
 *   1. Mints a cash/inventory movement in one enterprise via invokeBatch.
 *   2. Fails a dependent enterprise call in the same batch.
 *   3. Records whether state, ledger, transcript, idempotency keys, grid seams
 *      and NAV roll back together.
 *   4. Exercises retry with a fresh idempotency key.
 *   5. Manually calls restoreSessionMutable to confirm the snapshot seam itself
 *      is complete (isolating the defect to invokeBatch not calling it).
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  restoreSessionMutable,
  snapshotSessionMutable,
} from '../../../../src/farmbench/runner/session-snapshot.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../../src/farmbench/engine/state/invariants.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';

type Json = Record<string, unknown>;

function metrics(session: ReturnType<typeof createSession>): Json {
  const state = session.run.state;
  const nav = computeNav(state);
  return {
    tick: state.clock.ticks,
    day: state.clock.day,
    phase: state.clock.phase,
    cashCents: state.finance.cashCents,
    debtCents: state.finance.debtCents,
    inventoryLots: state.inventory.length,
    ledgerPostings: state.ledger.postings.length,
    nextPostingSequence: state.ledger.nextPostingSequence,
    scheduled: state.scheduled.length,
    workOrders: state.workOrders.length,
    notices: state.notices.length,
    transcriptLength: session.transcript.length,
    idempotencyKeys: session.idempotency.size,
    stateHash: stateHash(state),
    navTotalCents: nav.total,
  };
}

function resultSummary(result: Awaited<ReturnType<typeof invokeBatch>>[number]): Json {
  return {
    ok: result.ok,
    status: result.status,
    code: result.code,
    stateHash: result.stateHash,
    navCents: result.navCents,
    dedupe: (result as { dedupe?: string }).dedupe ?? null,
    data: result.data,
  };
}

function diff(before: Json, after: Json): Json {
  const out: Json = {};
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      out[key] = { before: before[key], after: after[key] };
    }
  }
  return out;
}

function invariantsReport(state: unknown): Json {
  try {
    assertStateInvariants(state as never);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: String(error) };
  }
}

const report: Json = { seed: '1', cases: {} };

// ---------------------------------------------------------------------------
// Case A: one batch, finance mint then crop-enterprise rejection.
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const before = metrics(session);
  const results = await invokeBatch(session, [
    { name: 'order_input', args: { product: 'fertilizer-n', quantity: 100 } },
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
  const after = metrics(session);
  const postInvariants = invariantsReport(session.run.state);
  // Does the next tick see a valid state and continue?
  let nextTick: Json;
  try {
    const next = runTick(session.run.state, [], {}, undefined, {
      validate: true,
    });
    nextTick = {
      ok: true,
      tick: next.clock.ticks,
      day: next.clock.day,
      phase: next.clock.phase,
      stateHash: stateHash(next),
    };
  } catch (error) {
    nextTick = { ok: false, message: String(error) };
  }
  report['cases']['A_order_input_then_crop_rejection'] = {
    calls: [
      'order_input {product: fertilizer-n, quantity: 100}',
      'plant_field {fieldId: F-999, cropId: corn, seed_units: 1000, acres: 10}',
    ],
    results: results.map(resultSummary),
    before,
    after,
    changed: diff(before, after),
    invariantsAfterBatch: postInvariants,
    nextTick,
  };
}

// ---------------------------------------------------------------------------
// Case B: one batch, finance loan draw then livestock/crop rejection.
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const before = metrics(session);
  const results = await invokeBatch(session, [
    { name: 'borrow_operating_line', args: { amountCents: 100000 } },
    { name: 'harvest_field', args: { fieldId: 'F-001' } },
  ]);
  const after = metrics(session);
  report['cases']['B_loan_draw_then_harvest_rejection'] = {
    calls: [
      'borrow_operating_line {amountCents: 100000}',
      'harvest_field {fieldId: F-001}',
    ],
    results: results.map(resultSummary),
    before,
    after,
    changed: diff(before, after),
    invariantsAfterBatch: invariantsReport(session.run.state),
  };
}

// ---------------------------------------------------------------------------
// Case C: retry after the failed batch with a fresh idempotency key.
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const before = metrics(session);
  const first = await invokeBatch(session, [
    { name: 'order_input', args: { product: 'fertilizer-n', quantity: 100 } },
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
  const afterFirst = metrics(session);
  // Fresh callId (fresh idempotency key): same mint retried.
  const retry = await invokeBatch(session, [
    {
      name: 'order_input',
      args: { product: 'fertilizer-n', quantity: 100 },
      callId: 'retry-order-1',
    },
  ]);
  const afterRetry = metrics(session);
  // Exact replay of the first call's callId+args should be cached.
  const replay = await invokeBatch(session, [
    {
      name: 'order_input',
      args: { product: 'fertilizer-n', quantity: 100 },
      callId: 'retry-order-1',
    },
  ]);
  const afterReplay = metrics(session);
  report['cases']['C_retry_after_failed_batch'] = {
    firstBatch: first.map(resultSummary),
    before,
    afterFirst,
    changedFirst: diff(before, afterFirst),
    retryResults: retry.map(resultSummary),
    afterRetry,
    changedRetry: diff(afterFirst, afterRetry),
    replayResults: replay.map(resultSummary),
    afterReplay,
    changedReplay: diff(afterRetry, afterReplay),
  };
}

// ---------------------------------------------------------------------------
// Case D: single-call rejection atomicity (control).
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const before = metrics(session);
  const rejected = await invokeBatch(session, [
    { name: 'sell_product', args: { product: 'milk', quantity: 10 } },
  ]);
  const after = metrics(session);
  report['cases']['D_single_rejection_control'] = {
    calls: ['sell_product {product: milk, quantity: 10}'],
    results: rejected.map(resultSummary),
    before,
    after,
    stateHashUnchanged: before['stateHash'] === after['stateHash'],
    changed: diff(before, after),
  };
}

// ---------------------------------------------------------------------------
// Case E: manual snapshot/restore proves the seam safe (and works if wired).
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const before = metrics(session);
  const snapshot = snapshotSessionMutable(session);
  const success = await invokeBatch(session, [
    { name: 'borrow_operating_line', args: { amountCents: 100000 } },
  ]);
  const afterSuccess = metrics(session);
  // Simulate a grid-map seam mutation that a handler might leave behind.
  const firstGridKey = [...session.gridWorld.store.keys()][0];
  const gridEntryBefore = firstGridKey
    ? session.gridWorld.store.get(firstGridKey)?.dirty.dirtyCount
    : null;
  if (firstGridKey) {
    const entry = session.gridWorld.store.get(firstGridKey);
    entry?.dirty.mark(0);
    session.gridWorld.rollupCache.entries.set('probe-rollup', {
      hash: 'stale',
    } as never);
  }
  const gridAfterMutation = firstGridKey
    ? session.gridWorld.store.get(firstGridKey)?.dirty.dirtyCount
    : null;

  restoreSessionMutable(session, snapshot);
  const afterRestore = metrics(session);
  report['cases']['E_manual_snapshot_restore'] = {
    before,
    successResults: success.map(resultSummary),
    afterSuccess,
    changedOnSuccess: diff(before, afterSuccess),
    gridBeforeMutation: gridEntryBefore,
    gridAfterMutation,
    gridAfterRestore: firstGridKey
      ? session.gridWorld.store.get(firstGridKey)?.dirty.dirtyCount
      : null,
    rollupCacheKeysAfterRestore: [...session.gridWorld.rollupCache.entries.keys()],
    afterRestore,
    changedAfterRestore: diff(before, afterRestore),
    restoredExactly: JSON.stringify(before) === JSON.stringify(afterRestore),
  };
}

// ---------------------------------------------------------------------------
// Case F: durable store watermark rollback via manual restore.
// ---------------------------------------------------------------------------
{
  const dir = mkdtempSync(join(tmpdir(), 'farmbench-cross-enterprise-'));
  const store = openRunStore(join(dir, 'run.sqlite'));
  try {
    const run = await createRun({ seed: '1' });
    store.createRun(
      {
        runId: 'probe-cross-run',
        seed: run.seed,
        catalogHash: run.catalogHash,
        createdAt: '2026-01-01T00:00:00.000Z',
        status: 'running',
      },
      run.state,
    );
    const session = createSession(run, undefined, {
      runId: 'probe-cross-run',
      store,
    });
    session.systems = [];
    session.expectedSystems = [];
    const snapshot = snapshotSessionMutable(session);
    const beforeCheckpoint = {
      dayLogs: store.listDayLogs('probe-cross-run').length,
      snapshots: store.listSnapshots('probe-cross-run').length,
    };
    // Advance phase to commit a durable checkpoint, then roll back.
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'advance_one_day');
    const afterCommit = {
      dayLogs: store.listDayLogs('probe-cross-run').length,
      snapshots: store.listSnapshots('probe-cross-run').length,
    };
    restoreSessionMutable(session, snapshot);
    const afterRestore = {
      dayLogs: store.listDayLogs('probe-cross-run').length,
      snapshots: store.listSnapshots('probe-cross-run').length,
    };
    report['cases']['F_durable_store_watermark_restore'] = {
      beforeCheckpoint,
      afterCommit,
      afterRestore,
      restoredToCheckpoint:
        beforeCheckpoint.dayLogs === afterRestore.dayLogs &&
        beforeCheckpoint.snapshots === afterRestore.snapshots,
    };
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Case G: NAV delta survives a failed batch (machinery sale then crop fail).
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const before = metrics(session);
  const results = await invokeBatch(session, [
    { name: 'sell_machine', args: { machineId: 'combine_class7' } },
    { name: 'harvest_field', args: { fieldId: 'F-001' } },
  ]);
  const after = metrics(session);
  report['cases']['G_nav_delta_survives_failed_batch'] = {
    calls: [
      'sell_machine {machineId: combine_class7}',
      'harvest_field {fieldId: F-001}',
    ],
    results: results.map(resultSummary),
    before,
    after,
    navDeltaCents: Number(after['navTotalCents']) - Number(before['navTotalCents']),
    stateHashChanged: before['stateHash'] !== after['stateHash'],
    changed: diff(before, after),
    invariantsAfterBatch: invariantsReport(session.run.state),
  };
}

// ---------------------------------------------------------------------------
// Case H: realism grid seam capture/restore via manual snapshot/restore.
// ---------------------------------------------------------------------------
{
  const run = await createRun({
    seed: '1',
    runConfig: {
      rulesetId: 'realism_v1',
      spatial: { cellM: 1, zonesEnabled: true, gridEnabled: true },
    } as never,
  });
  const session = createSession(run);
  // One phase tick populates the live grid store.
  await invokeTool(session, 'end_phase');
  const gridEntry = [...session.gridWorld.store.entries()][0];
  const gridKey = gridEntry?.[0] ?? null;
  const entry = gridEntry?.[1];
  const layerBefore = entry
    ? (entry.field.layers as Record<string, Float32Array>)['nitrogenKgHa']?.[0]
    : null;
  const thermalBefore = entry ? entry.thermalUnweighted[0] : null;
  const snapshot = snapshotSessionMutable(session);
  if (entry) {
    const nitrogen = (entry.field.layers as Record<string, Float32Array>)['nitrogenKgHa'];
    if (nitrogen) nitrogen[0] = 12345;
    entry.thermalUnweighted[0] = 54321;
    entry.dirty.clearAll();
    session.gridWorld.rollupCache.entries.set('probe-rollup', {
      hash: 'stale',
    } as never);
  }
  const layerAfterMutation = entry
    ? (entry.field.layers as Record<string, Float32Array>)['nitrogenKgHa']?.[0]
    : null;
  const thermalAfterMutation = entry ? entry.thermalUnweighted[0] : null;
  const dirtyAfterMutation = entry ? entry.dirty.dirtyCount : null;
  restoreSessionMutable(session, snapshot);
  const restoredEntry = gridKey === null
    ? undefined
    : session.gridWorld.store.get(gridKey);
  report['cases']['H_grid_seam_manual_restore'] = {
    gridKey,
    gridEntries: session.gridWorld.store.size,
    nitrogenBefore: layerBefore,
    nitrogenAfterSimulatedMutation: layerAfterMutation,
    nitrogenAfterRestore: restoredEntry
      ? (restoredEntry.field.layers as Record<string, Float32Array>)['nitrogenKgHa']?.[0]
      : null,
    thermalBefore,
    thermalAfterSimulatedMutation: thermalAfterMutation,
    thermalAfterRestore: restoredEntry ? restoredEntry.thermalUnweighted[0] : null,
    dirtyCountAfterSimulatedMutation: dirtyAfterMutation,
    dirtyCountAfterRestore: restoredEntry ? restoredEntry.dirty.dirtyCount : null,
    gridReverted:
      layerBefore ===
        (restoredEntry
          ? (restoredEntry.field.layers as Record<string, Float32Array>)['nitrogenKgHa']?.[0]
          : null) &&
      thermalBefore === (restoredEntry ? restoredEntry.thermalUnweighted[0] : null),
    rollupCacheKeysAfterRestore: [...session.gridWorld.rollupCache.entries.keys()],
  };
}

// ---------------------------------------------------------------------------
// Case I: manual restore after a NAV-changing failed batch is exact.
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const before = metrics(session);
  const snapshot = snapshotSessionMutable(session);
  const results = await invokeBatch(session, [
    { name: 'sell_machine', args: { machineId: 'combine_class7' } },
    { name: 'harvest_field', args: { fieldId: 'F-001' } },
  ]);
  const afterBatch = metrics(session);
  restoreSessionMutable(session, snapshot);
  const afterRestore = metrics(session);
  report['cases']['I_manual_restore_after_nav_batch'] = {
    results: results.map(resultSummary),
    before,
    afterBatch,
    navDeltaBeforeRestore:
      Number(afterBatch['navTotalCents']) - Number(before['navTotalCents']),
    afterRestore,
    restoredExactly: JSON.stringify(before) === JSON.stringify(afterRestore),
  };
}

console.log(JSON.stringify(report, null, 2));
