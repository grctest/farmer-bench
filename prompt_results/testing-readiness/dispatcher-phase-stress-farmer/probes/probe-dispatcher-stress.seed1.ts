/**
 * Fixed-seed probe for the dispatcher / phase-budget stress farmer
 * (prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md).
 *
 * Runs entirely against the local dispatcher with seed "1"; no live model
 * provider is invoked. Covers:
 *  1. phase budgets and 3-strike locks
 *  2. night gates
 *  3. idempotency / callId reuse
 *  4. invokeBatch atomicity vs rollback
 *  5. multi-day sleep, horizon clamp, snapshot/transcript commits
 *  6. result-code to status derivation
 *  7. a full-year run with heavy call volume and persisted commits
 *
 * Run:
 *   bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-dispatcher-stress.seed1.ts
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { absoluteRunDay } from '../../../../src/farmbench/core/calendar.ts';
import {
  isInteractivePhase,
  MAX_REFLECTION_ROUNDS,
  MAX_ROUNDS_PER_DAY,
  PHASE_WINDOWS,
} from '../../../../src/farmbench/engine/clock.ts';
import { createRun, navSnapshot, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../../src/farmbench/engine/state/invariants.ts';
import { openRunStore } from '../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
  invokeToolCore,
  sessionOperatorTelemetry,
  type ToolEnvelope,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  MAX_ARGS_BYTES,
  MAX_CALL_ID_CHARS,
  MAX_TRANSCRIPT_ENTRIES,
} from '../../../../src/farmbench/runner/limits.ts';
import {
  MAX_END_DAY_TRANSITIONS,
  parseSleepRequest,
} from '../../../../src/farmbench/runner/phase-controller.ts';
import { toolStatusForCode } from '../../../../src/farmbench/tools/registry-types.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

function envelopeBrief(result: ToolEnvelope) {
  return {
    ok: result.ok,
    status: result.status,
    code: result.code,
    stateHash: result.stateHash,
    roundsUsed: result.roundsUsed,
    roundsLeft: result.roundsLeft,
    phaseClosing: result.phaseClosing,
    advisory: result.advisory ?? null,
    phaseClosed: result.phaseClosed ?? null,
    dedupe: result.dedupe ?? null,
    stateHashBefore: result.stateHashBefore ?? null,
  };
}

function telemetryBrief(session: ToolSession) {
  const telemetry = sessionOperatorTelemetry(session);
  return {
    phase: telemetry.phase,
    roundsUsed: telemetry.roundsUsed,
    roundsLeft: telemetry.roundsLeft,
    toolCallCounts: telemetry.toolCallCounts,
    errorCodeCounts: telemetry.errorCodeCounts,
    transcriptLength: telemetry.transcriptLength,
    phaseLocks: telemetry.phaseLocks,
    queuedWorkOrderIds: telemetry.queuedWorkOrderIds,
    unfinishedWorkOrderIds: telemetry.unfinishedWorkOrderIds,
  };
}

function freshSession(sessionSeed = SEED): Promise<ToolSession> {
  return createRun({ seed: sessionSeed }).then((run) => createSession(run));
}

// ---------------------------------------------------------------------------
// 1. Phase budgets, guard precedence, 3-strike lock
// ---------------------------------------------------------------------------
{
  const section: Record<string, unknown> = {
    phaseWindows: PHASE_WINDOWS,
    maxRoundsPerDay: MAX_ROUNDS_PER_DAY,
    reflectionRounds: MAX_REFLECTION_ROUNDS,
    interactive: {
      morning: isInteractivePhase('morning'),
      afternoon: isInteractivePhase('afternoon'),
      evening: isInteractivePhase('evening'),
      night: isInteractivePhase('night'),
    },
  };

  const session = await freshSession();
  section.openingClock = session.run.state.clock;
  section.openingStateHash = stateHash(session.run.state);

  const fill: Record<string, unknown>[] = [];
  for (let call = 1; call <= 11; call += 1) {
    const result = await invokeTool(session, 'get_observation');
    const data = result.data as { rounds?: unknown };
    fill.push({
      call,
      ...envelopeBrief(result),
      clock: session.run.state.clock,
      phase: session.run.state.clock.phase,
      observationRounds: data.rounds ?? null,
    });
  }
  section.budgetFilling = fill;
  section.telemetryAfterFill = telemetryBrief(session);

  const observation = await invokeTool(session, 'get_observation');
  section.observationPayload = {
    rounds: (observation.data as { rounds?: unknown }).rounds ?? null,
    phaseLocks: (observation.data as { phaseLocks?: unknown }).phaseLocks ?? null,
  };
  section.stateHashAfterFill = stateHash(session.run.state);

  // Guard precedence: a session already at the phase limit rejects non-exit
  // tools with ROUND_BUDGET_EXHAUSTED but still admits end_phase/end_day.
  const guardSession = await freshSession();
  guardSession.roundsUsed = PHASE_WINDOWS.morning.maxRounds;
  const exhausted = invokeToolCore(guardSession, 'get_observation', {}, undefined, true);
  const endPhaseBypass = invokeToolCore(guardSession, 'end_phase', {}, undefined, true);
  section.directCoreGuard = {
    nonExit: envelopeBrief(exhausted),
    endPhase: envelopeBrief(endPhaseBypass),
    afterEndPhaseClock: guardSession.run.state.clock,
  };

  // 3-strike lock on identical failing calls.
  const lockSession = await freshSession();
  const strikes: Record<string, unknown>[] = [];
  for (const callId of ['strike-a', 'strike-b', 'strike-c']) {
    const result = await invokeTool(lockSession, 'ghost_tool', { probe: 1 }, callId);
    strikes.push({
      callId,
      ...envelopeBrief(result),
      data: result.data,
    });
  }
  section.strikes = strikes;
  section.telemetryWithLock = telemetryBrief(lockSession);

  const lockedObservation = await invokeTool(lockSession, 'get_observation');
  section.lockedObservation = {
    rounds: (lockedObservation.data as { rounds?: unknown }).rounds ?? null,
    phaseLocks: (lockedObservation.data as { phaseLocks?: unknown }).phaseLocks ?? null,
  };

  await invokeTool(lockSession, 'end_phase');
  section.telemetryAfterPhaseAdvance = telemetryBrief(lockSession);
  section.clockAfterPhaseAdvance = lockSession.run.state.clock;

  // Same 3-strike rule applies to a known tool with failing args.
  const knownSession = await freshSession();
  const badArgs = { fieldId: 'NO-SUCH-FIELD', cropId: 'corn' };
  const knownStrikes: Record<string, unknown>[] = [];
  for (const callId of ['known-a', 'known-b', 'known-c']) {
    const result = await invokeTool(knownSession, 'plant_field', badArgs, callId);
    knownStrikes.push({ callId, ...envelopeBrief(result), data: result.data });
  }
  section.knownToolStrikes = knownStrikes;

  out.budgetsAndLocks = section;
}

// ---------------------------------------------------------------------------
// 2. Night gates
// ---------------------------------------------------------------------------
{
  const session = await freshSession();
  const transitions: Record<string, unknown>[] = [];
  for (let index = 0; index < 3; index += 1) {
    const result = await invokeTool(session, 'end_phase');
    transitions.push({
      index,
      ...envelopeBrief(result),
      clock: session.run.state.clock,
    });
  }
  const nightClock = session.run.state.clock;

  const plant = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'corn',
  });
  const memoryWrite = await invokeTool(session, 'update_memory', {
    section: 'notes',
    value: 'night write attempt',
  });
  const dryRunSpill = await invokeTool(session, 'record_spill', {
    material: 'diesel',
    quantity: 5,
    unit: 'L',
    dry_run: true,
  });
  const dryRunPlant = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'corn',
    dry_run: true,
  });
  const read = await invokeTool(session, 'get_observation');
  const endPhase = await invokeTool(session, 'end_phase');
  const endDay = await invokeTool(session, 'end_day');

  const available = (read.availableTools ?? []) as readonly string[];
  out.nightGates = {
    nightClock,
    transitions,
    plantField: { ...envelopeBrief(plant), data: plant.data },
    updateMemory: { ...envelopeBrief(memoryWrite), data: memoryWrite.data },
    dryRunRecordSpill: {
      ...envelopeBrief(dryRunSpill),
      data: dryRunSpill.data,
    },
    dryRunPlantField: {
      ...envelopeBrief(dryRunPlant),
      data: dryRunPlant.data,
    },
    getObservation: envelopeBrief(read),
    endPhase: {
      ...envelopeBrief(endPhase),
      clock: session.run.state.clock,
    },
    endDay: { ...envelopeBrief(endDay), data: endDay.data },
    availableTools: {
      hasGetObservation: available.includes('get_observation'),
      hasEndPhase: available.includes('end_phase'),
      hasPlantField: available.includes('plant_field'),
      hasUpdateMemory: available.includes('update_memory'),
      count: available.length,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Idempotency
// ---------------------------------------------------------------------------
{
  const session = await freshSession();
  const first = await invokeTool(session, 'get_observation', {}, 'idem-read');
  const roundsAfterFirst = session.roundsUsed;
  const transcriptAfterFirst = session.transcript.length;
  const replay = await invokeTool(session, 'get_observation', {}, 'idem-read');

  const conflict = await invokeTool(
    session,
    'get_upcoming_obligations',
    { horizonDays: 7 },
    'idem-read',
  );
  const longCallId = await invokeTool(
    session,
    'get_observation',
    {},
    'x'.repeat(MAX_CALL_ID_CHARS + 1),
  );

  const mutationSession = await freshSession();
  const beforeWorkOrders = mutationSession.run.state.workOrders.length;
  const firstWork = await invokeTool(
    mutationSession,
    'start_work_order',
    { fieldId: 'F-001', operation: 'till' },
    'work-once',
  );
  const workOrdersAfterFirst = mutationSession.run.state.workOrders.length;
  const dupWork = await invokeTool(
    mutationSession,
    'start_work_order',
    { fieldId: 'F-001', operation: 'till' },
    'work-once',
  );
  const workOrdersAfterDuplicate = mutationSession.run.state.workOrders.length;

  // Same content without a callId inside one batch dedupes on the round key.
  const batchSession = await freshSession();
  const batch = await invokeBatch(batchSession, [
    { name: 'get_observation' },
    { name: 'get_observation' },
  ]);
  const transcriptAfterBatch = batchSession.transcript.length;

  out.idempotency = {
    maxCallIdChars: MAX_CALL_ID_CHARS,
    replay: {
      first: envelopeBrief(first),
      replay: envelopeBrief(replay),
      sameEnvelope: first === replay,
      roundsAfterFirst,
      roundsAfterReplay: session.roundsUsed,
      transcriptAfterFirst,
      transcriptAfterReplay: session.transcript.length,
    },
    conflict: {
      ...envelopeBrief(conflict),
      data: conflict.data,
      roundsUsedAfter: session.roundsUsed,
    },
    oversizeCallId: { ...envelopeBrief(longCallId), data: longCallId.data },
    mutation: {
      beforeWorkOrders,
      first: { ...envelopeBrief(firstWork), data: firstWork.data },
      workOrdersAfterFirst,
      duplicate: { ...envelopeBrief(dupWork), data: dupWork.data },
      workOrdersAfterDuplicate,
      transcriptLength: mutationSession.transcript.length,
    },
    batch: {
      results: batch.map((result) => envelopeBrief(result)),
      stateHashes: batch.map((result) => result.stateHash),
      transcriptLength: transcriptAfterBatch,
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Batches: per-call atomicity (no batch-level rollback)
// ---------------------------------------------------------------------------
{
  const session = await freshSession();
  const beforeHash = stateHash(session.run.state);
  const beforeWorkOrders = session.run.state.workOrders.length;

  const batch = await invokeBatch(session, [
    { name: 'start_work_order', args: { fieldId: 'F-001', operation: 'till' } },
    { name: 'does_not_exist' },
    { name: 'get_observation' },
  ]);
  const afterHash = stateHash(session.run.state);
  const afterWorkOrders = session.run.state.workOrders.length;

  const misplaced = await invokeBatch(session, [
    { name: 'end_phase' },
    { name: 'get_observation' },
  ]);

  const roundBeforeBadBatch = session.roundsUsed;
  const badBatch = await invokeBatch(session, [
    { name: 'start_work_order', args: { fieldId: 'F-001', operation: 'till' } },
    { name: 'does_not_exist' },
  ]);
  const roundAfterBadBatch = session.roundsUsed;

  out.batches = {
    mixedBatch: {
      beforeHash,
      afterHash,
      stateChanged: beforeHash !== afterHash,
      beforeWorkOrders,
      afterWorkOrders,
      results: batch.map((result) => ({
        ...envelopeBrief(result),
        data: result.data,
      })),
      anyRolledBack: batch.some(
        (result) =>
          result.ok === false &&
          (result.data as { rolledBack?: boolean }).rolledBack === true,
      ),
    },
    misplacedEndPhase: misplaced.map((result) => ({
      ...envelopeBrief(result),
      data: result.data,
    })),
    badBatch: {
      roundBeforeBadBatch,
      roundAfterBadBatch,
      results: badBatch.map((result) => ({
        ...envelopeBrief(result),
        data: result.data,
      })),
      stateHashAfterBadBatch: stateHash(session.run.state),
      workOrdersAfterBadBatch: session.run.state.workOrders.length,
    },
    telemetry: telemetryBrief(session),
  };
}

// ---------------------------------------------------------------------------
// 5. Sleep / advance, snapshot and transcript commits
// ---------------------------------------------------------------------------
{
  const parseCases = [
    undefined,
    {},
    { wake_in_days: 0 },
    { wake_in_days: 1 },
    { wake_in_days: 2 },
    { wake_in_days: 30 },
    { wake_in_days: 31 },
    { wake_in_days: 1.5 },
    { wake_in_days: '3' },
    { wakeInDays: 7 },
    { wake_in_days: 3, interrupt: 'none' },
    { wake_in_days: 3, interrupt: 'critical' },
    { wake_in_days: 3, interrupt: 'bogus' },
  ].map((args) => ({ args, parsed: parseSleepRequest(args) }));

  const directory = mkdtempSync(join(tmpdir(), 'dispatcher-stress-sleep-'));
  const storePath = join(directory, 'run.sqlite');
  const store = openRunStore(storePath);
  try {
    const run = await createRun({ seed: SEED });
    const runId = 'probe-sleep';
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
    const snapshotsAtOpen = store.listSnapshots(runId).length;
    const session = createSession(run, undefined, { runId, store });

    const singlePhase = await invokeTool(session, 'end_phase');
    const snapshotsAfterSingle = store.listSnapshots(runId).length;
    const transcriptAfterSingle = store.listTranscriptEntries(runId).length;

    const sleepResult = await invokeTool(session, 'end_phase', {
      wake_in_days: 3,
      interrupt: 'none',
    });
    const snapshotsAfterSleep = store.listSnapshots(runId).length;
    const transcriptAfterSleep = store.listTranscriptEntries(runId).length;
    const sleepData = sleepResult.data as { sleep?: unknown };

    const horizonDirectory = mkdtempSync(join(tmpdir(), 'dispatcher-stress-horizon-'));
    const horizonStore = openRunStore(join(horizonDirectory, 'run.sqlite'));
    try {
      const horizonRun = await createRun({ seed: SEED });
      horizonStore.createRun(
        {
          runId: 'probe-horizon',
          seed: horizonRun.seed,
          catalogHash: horizonRun.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        horizonRun.state,
      );
      const horizonSession = createSession(horizonRun, undefined, undefined, {
        horizonEndAbsoluteDay: absoluteRunDay(0, 1) + 2,
      });
      const clamped = await invokeTool(horizonSession, 'end_phase', {
        wake_in_days: 7,
        interrupt: 'none',
      });

      out.sleep = {
        parseCases,
        maxEndDayTransitions: MAX_END_DAY_TRANSITIONS,
        maxTranscriptEntries: MAX_TRANSCRIPT_ENTRIES,
        maxArgsBytes: MAX_ARGS_BYTES,
        singlePhase: {
          ...envelopeBrief(singlePhase),
          clock: session.run.state.clock,
          snapshotsAtOpen,
          snapshotsAfterSingle,
          transcriptAfterSingle,
        },
        sleep: {
          ...envelopeBrief(sleepResult),
          sleep: sleepData.sleep ?? null,
          clock: session.run.state.clock,
          snapshotsAfterSleep,
          transcriptAfterSleep,
          snapshotDelta: snapshotsAfterSleep - snapshotsAfterSingle,
        },
        horizonClamp: {
          ...envelopeBrief(clamped),
          clock: horizonSession.run.state.clock,
          sleep: (clamped.data as { sleep?: unknown }).sleep ?? null,
        },
      };
    } finally {
      horizonStore.close();
    }
    store.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 6. Result codes -> status derivation
// ---------------------------------------------------------------------------
{
  const codes = [
    'OK',
    'QUEUED',
    'PARTIAL_FILL',
    'PHASE_NOT_ALLOWED',
    'VALIDATION_ERROR',
    'LIMIT_REACHED',
    'NOT_FOUND',
    'ROUND_BUDGET_EXHAUSTED',
    'BATCH_TOO_LARGE',
    'PHASE_ADVANCEMENT_NOT_FINAL',
    'BANKRUPT',
    'HARNESS_ERROR',
    'UNKNOWN_TOOL',
    'TOOL_NOT_AVAILABLE',
  ];
  const derivation = Object.fromEntries(
    codes.map((code) => [code, toolStatusForCode(code)]),
  );

  const session = await freshSession();
  const ok = await invokeTool(session, 'get_observation');
  const notFound = await invokeTool(session, 'ghost_tool');
  const validation = await invokeTool(session, 'get_observation', { dry_run: true });
  const exhaustedSession = await freshSession();
  exhaustedSession.roundsUsed = PHASE_WINDOWS.morning.maxRounds;
  const exhausted = invokeToolCore(
    exhaustedSession,
    'get_observation',
    {},
    undefined,
    true,
  );

  out.resultCodes = {
    derivation,
    envelopes: {
      ok: { code: ok.code, status: ok.status },
      notFound: { code: notFound.code, status: notFound.status },
      validation: { code: validation.code, status: validation.status },
      roundBudgetExhausted: {
        code: exhausted.code,
        status: exhausted.status,
      },
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Progress: heavy call volume, useful work, full year ends normally
// ---------------------------------------------------------------------------
if (process.env['PROBE_SKIP_YEAR'] !== '1') {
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
    const openingStateHash = stateHash(session.run.state);
    const openingNav = navSnapshot(session.run);

    // Saturate morning and afternoon phases with calls.
    const saturatedPhases: Record<string, unknown>[] = [];
    for (let phaseIndex = 0; phaseIndex < 2; phaseIndex += 1) {
      let last: ToolEnvelope | undefined;
      let phaseClosed: unknown = null;
      for (let call = 1; call <= 11; call += 1) {
        last = await invokeTool(session, 'get_observation');
        if (last.phaseClosed !== undefined) {
          phaseClosed = last.phaseClosed;
          break;
        }
      }
      saturatedPhases.push({
        startingPhase: phaseIndex === 0 ? 'morning' : 'afternoon',
        closed: phaseClosed,
        clock: session.run.state.clock,
        last: last === undefined ? null : envelopeBrief(last),
      });
    }

    // Useful work: propose a tillage work order.
    const workOrder = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const workOrdersAfterProposal = session.run.state.workOrders.length;

    // Roll the year with multi-day sleeps, then close the final day with phases.
    let sleepDays = 0;
    const sleepRecords: Record<string, unknown>[] = [];
    for (let index = 0; index < 12; index += 1) {
      const result = await invokeTool(session, 'end_phase', {
        wake_in_days: 30,
        interrupt: 'none',
      });
      console.error(
        `year-sleep ${index + 1}/12 clock=${JSON.stringify(session.run.state.clock)} code=${result.code}`,
      );
      const sleep = (result.data as { sleep?: Record<string, unknown> }).sleep;
      sleepDays += typeof sleep?.['simulatedDays'] === 'number' ? sleep['simulatedDays'] : 0;
      if (index === 0 || index === 11) {
        sleepRecords.push({
          index,
          code: result.code,
          status: result.status,
          clock: session.run.state.clock,
          simulatedDays: sleep?.['simulatedDays'] ?? null,
          wakeReason: sleep?.['wakeReason'] ?? null,
        });
      }
    }
    const fourDaySleep = await invokeTool(session, 'end_phase', {
      wake_in_days: 4,
      interrupt: 'none',
    });
    const clockBeforeFinalPhases = session.run.state.clock;
    for (let index = 0; index < 3; index += 1) {
      await invokeTool(session, 'end_phase');
    }
    const finalClock = session.run.state.clock;

    assertStateInvariants(session.run.state);
    const finalStateHash = stateHash(session.run.state);
    const finalNav = navSnapshot(session.run);
    const snapshots = store.listSnapshots(runId);
    const transcriptEntries = store.listTranscriptEntries(runId);
    const dayLogs = store.listDayLogs(runId);

    out.progress = {
      openingStateHash,
      openingNav,
      openingClock: run.state.clock,
      saturatedPhases,
      workOrder: { ...envelopeBrief(workOrder), data: workOrder.data },
      workOrdersAfterProposal,
      sleeps: sleepRecords,
      totalSimulatedDaysFromSleeps: sleepDays,
      fourDaySleep: {
        ...envelopeBrief(fourDaySleep),
        sleep: (fourDaySleep.data as { sleep?: unknown }).sleep ?? null,
      },
      clockBeforeFinalPhases,
      finalClock,
      finalStateHash,
      finalNav,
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
}

console.log(JSON.stringify(out, null, 2));
