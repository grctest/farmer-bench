/**
 * Fixed-seed full-year rollover probe for the dispatcher stress audit.
 *
 * The host container is slow when all physics systems run for 1460 ticks, so
 * this probe disables the physics tick systems after session creation and
 * exercises the dispatcher/clock/persistence plumbing: heavy calls in three
 * phases, a useful work order, multi-day sleeps that cover the full 365-day
 * year, and year rollover to yearIndex 1. A separate full-system probe covers
 * heavy phases with the standard systems enabled.
 *
 * Run:
 *   bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-year-rollover.seed1.ts
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun, navSnapshot, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../../src/farmbench/engine/state/invariants.ts';
import { openRunStore } from '../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
  type ToolEnvelope,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

function brief(result: ToolEnvelope) {
  return {
    ok: result.ok,
    status: result.status,
    code: result.code,
    roundsUsed: result.roundsUsed,
    roundsLeft: result.roundsLeft,
    phaseClosed: result.phaseClosed ?? null,
    stateHash: result.stateHash,
  };
}

const directory = mkdtempSync(join(tmpdir(), 'dispatcher-stress-year-'));
const store = openRunStore(join(directory, 'run.sqlite'));
try {
  const run = await createRun({ seed: SEED });
  const runId = 'probe-year';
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
  // Plumbing-only year: remove physics systems so 1460 phase commits are feasible.
  session.systems = [];
  session.expectedSystems = [];

  const openingStateHash = stateHash(session.run.state);
  const openingNav = navSnapshot(session.run);
  const saturatedPhases: Record<string, unknown>[] = [];

  for (const expectedPhase of ['morning', 'afternoon', 'evening']) {
    const startedAt = session.run.state.clock;
    const calls: Record<string, unknown>[] = [];
    for (let call = 1; call <= 11; call += 1) {
      const result = await invokeTool(session, 'get_observation');
      const closed = result.phaseClosed ?? null;
      calls.push({
        call,
        code: result.code,
        status: result.status,
        roundsUsed: result.roundsUsed,
        roundsLeft: result.roundsLeft,
        phaseClosed: closed,
      });
      if (closed !== null) break;
    }
    saturatedPhases.push({
      expectedPhase,
      startedAt,
      endedClock: session.run.state.clock,
      calls,
    });
  }

  const workOrder = await invokeTool(session, 'start_work_order', {
    fieldId: 'F-001',
    operation: 'till',
  });
  const workOrderData = workOrder.data as { id?: string; status?: string };
  const workOrdersAfterProposal = session.run.state.workOrders.length;

  let totalSimulatedDays = 0;
  const sleepWaypoints: Record<string, unknown>[] = [];
  for (let index = 0; index < 12; index += 1) {
    const result = await invokeTool(session, 'end_phase', {
      wake_in_days: 30,
      interrupt: 'none',
    });
    const sleep = (result.data as { sleep?: Record<string, unknown> }).sleep;
    const simulated = sleep?.['simulatedDays'];
    totalSimulatedDays += typeof simulated === 'number' ? simulated : 0;
    if (index === 0 || index === 5 || index === 11) {
      sleepWaypoints.push({
        index,
        code: result.code,
        clock: session.run.state.clock,
        simulatedDays: simulated ?? null,
        wakeReason: sleep?.['wakeReason'] ?? null,
      });
    }
  }
  const fourDay = await invokeTool(session, 'end_phase', {
    wake_in_days: 4,
    interrupt: 'none',
  });
  const clockBeforeFinalPhases = session.run.state.clock;
  const finalPhases: Record<string, unknown>[] = [];
  for (let index = 0; index < 3; index += 1) {
    const result = await invokeTool(session, 'end_phase');
    finalPhases.push({
      index,
      code: result.code,
      clock: session.run.state.clock,
    });
  }
  const finalClock = session.run.state.clock;
  assertStateInvariants(session.run.state);
  const snapshots = store.listSnapshots(runId);
  const transcriptEntries = store.listTranscriptEntries(runId);
  const dayLogs = store.listDayLogs(runId);

  out.year = {
    openingStateHash,
    openingNav,
    openingClock: run.state.clock,
    saturatedPhases,
    workOrder: { ...brief(workOrder), data: workOrder.data },
    workOrderId: workOrderData.id ?? null,
    workOrderStatus: workOrderData.status ?? null,
    workOrdersAfterProposal,
    totalSimulatedDaysFromSleeps: totalSimulatedDays,
    sleepWaypoints,
    fourDaySleep: {
      ...brief(fourDay),
      sleep: (fourDay.data as { sleep?: unknown }).sleep ?? null,
    },
    clockBeforeFinalPhases,
    finalPhases,
    finalClock,
    finalStateHash: stateHash(session.run.state),
    finalNav: navSnapshot(session.run),
    invariantsPassed: true,
    persisted: {
      snapshotCount: snapshots.length,
      lastSnapshotTick: snapshots[snapshots.length - 1]?.tick ?? null,
      transcriptEntryCount: transcriptEntries.length,
      dayLogCount: dayLogs.length,
    },
    finalWorkOrders: session.run.state.workOrders.map((order) => ({
      id: order.id,
      status: order.status,
      operation: order.operation,
    })),
  };
  store.close();
} finally {
  rmSync(directory, { recursive: true, force: true });
}

console.log(JSON.stringify(out, null, 2));
