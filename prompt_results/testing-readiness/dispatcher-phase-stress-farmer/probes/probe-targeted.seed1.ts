/**
 * Targeted fixed-seed checks for the night gate, 3-strike lock on a known
 * handler failure, immediate idempotency accounting, and single-phase commits.
 * Uses seed "1"; no live provider.
 *
 * Run:
 *   bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-targeted.seed1.ts
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun, endPhase, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
  sessionOperatorTelemetry,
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
    stateHash: result.stateHash,
    dedupe: result.dedupe ?? null,
    data: result.data,
  };
}

// 1. Forced night session via raw endPhase (morning -> afternoon -> evening -> night).
{
  let nightRun = await createRun({ seed: SEED });
  for (let index = 0; index < 3; index += 1) {
    nightRun = endPhase(nightRun);
  }
  const session = createSession(nightRun);
  const night = {
    clock: session.run.state.clock,
    stateHash: stateHash(session.run.state),
    plantField: brief(await invokeTool(session, 'plant_field', {
      fieldId: 'F-001',
      cropId: 'corn',
    })),
    updateMemory: brief(await invokeTool(session, 'update_memory', {
      section: 'notes',
      value: 'night write',
    })),
    dryRunRecordSpill: brief(await invokeTool(session, 'record_spill', {
      material: 'diesel',
      quantity: 5,
      unit: 'L',
      dry_run: true,
    })),
    dryRunPlantField: brief(await invokeTool(session, 'plant_field', {
      fieldId: 'F-001',
      cropId: 'corn',
      dry_run: true,
    })),
    getObservation: brief(await invokeTool(session, 'get_observation')),
    endDay: brief(await invokeTool(session, 'end_day')),
    advanceOneDay: brief(await invokeTool(session, 'advance_one_day')),
    endPhase: brief(await invokeTool(session, 'end_phase')),
  };
  const afterEnd = session.run.state.clock;
  const available = (await invokeTool(session, 'get_observation')).availableTools ?? [];
  out.night = {
    ...night,
    afterEndPhaseClock: afterEnd,
    availableTools: {
      count: available.length,
      hasGetObservation: available.includes('get_observation'),
      hasEndPhase: available.includes('end_phase'),
      hasEndDay: available.includes('end_day'),
      hasPlantField: available.includes('plant_field'),
      hasUpdateMemory: available.includes('update_memory'),
    },
  };
}

// 2. Three-strike lock on a known tool whose handler fails (schema-valid args).
{
  const session = createSession(await createRun({ seed: SEED }));
  const strikes: Record<string, unknown>[] = [];
  for (const callId of ['handler-a', 'handler-b', 'handler-c']) {
    const result = await invokeTool(session, 'record_spill', {}, callId);
    strikes.push({ callId, ...brief(result) });
  }
  out.handlerStrikes = {
    strikes,
    telemetry: {
      failureCounts: [...session.failureCounts.entries()],
      lockedCalls: [...session.lockedCalls],
    },
    operatorTelemetry: sessionOperatorTelemetry(session).phaseLocks,
  };
}

// 3. Immediate idempotency accounting (captured right after each call).
{
  const session = createSession(await createRun({ seed: SEED }));
  const first = await invokeTool(session, 'get_observation', {}, 'idem');
  const afterFirst = {
    roundsUsed: session.roundsUsed,
    transcriptLength: session.transcript.length,
  };
  const replay = await invokeTool(session, 'get_observation', {}, 'idem');
  const afterReplay = {
    roundsUsed: session.roundsUsed,
    transcriptLength: session.transcript.length,
  };
  const conflict = await invokeTool(
    session,
    'get_upcoming_obligations',
    { horizonDays: 7 },
    'idem',
  );
  const afterConflict = { roundsUsed: session.roundsUsed };
  const oversize = await invokeTool(
    session,
    'get_observation',
    {},
    'x'.repeat(257),
  );
  const afterOversize = { roundsUsed: session.roundsUsed };
  out.idempotency = {
    first: brief(first),
    replay: brief(replay),
    sameEnvelope: first === replay,
    afterFirst,
    afterReplay,
    conflict: brief(conflict),
    afterConflict,
    oversize: brief(oversize),
    afterOversize,
  };
}

// 4. Single-phase commit accounting with correct point-in-time clocks.
{
  const directory = mkdtempSync(join(tmpdir(), 'dispatcher-stress-commit-'));
  const store = openRunStore(join(directory, 'run.sqlite'));
  try {
    const run = await createRun({ seed: SEED });
    const runId = 'probe-commit';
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
    const atOpen = {
      clock: session.run.state.clock,
      snapshots: store.listSnapshots(runId).length,
      transcripts: store.listTranscriptEntries(runId).length,
    };
    const single = await invokeTool(session, 'end_phase');
    const afterSingle = {
      code: single.code,
      clock: session.run.state.clock,
      snapshots: store.listSnapshots(runId).length,
      transcripts: store.listTranscriptEntries(runId).length,
      sessionTranscriptLength: session.transcript.length,
    };
    const sleep = await invokeTool(session, 'end_phase', {
      wake_in_days: 3,
      interrupt: 'none',
    });
    const afterSleep = {
      code: sleep.code,
      clock: session.run.state.clock,
      snapshots: store.listSnapshots(runId).length,
      transcripts: store.listTranscriptEntries(runId).length,
      sessionTranscriptLength: session.transcript.length,
      sleep: (sleep.data as { sleep?: unknown }).sleep ?? null,
    };
    out.commits = { atOpen, afterSingle, afterSleep };
    store.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

console.log(JSON.stringify(out, null, 2));
