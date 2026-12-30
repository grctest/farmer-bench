/** Seed-1 dispatcher probe: multi-day sleep vs single-phase stepping, commit parity and horizon clamp. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PHASES } from '../../../../../src/farmbench/engine/clock.ts';
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';

async function newPersistedSession(runId: string) {
  const dir = mkdtempSync(join(tmpdir(), `farmbench-${runId}-`));
  const store = openRunStore(join(dir, 'run.sqlite'));
  const run = await createRun({ seed: '1' });
  store.createRun(
    {
      runId,
      seed: run.seed,
      catalogHash: run.catalogHash,
      createdAt: '2026-12-29T00:00:00.000Z',
      status: 'running',
    },
    run.state,
  );
  const session = createSession(run, undefined, { runId, store });
  return {
    session,
    store,
    cleanup: () => {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

function phaseLogs(store: ReturnType<typeof openRunStore>, runId: string) {
  return store
    .listDayLogs(runId)
    .filter((row) => (PHASES as readonly string[]).includes(row.phase))
    .map((row) => ({ tick: row.tick, day: row.day, phase: row.phase }));
}

// A. Multi-day sleep: 2 days in one call.
const sleep = await newPersistedSession('sleep-probe');
let sleepEnvelope: Awaited<ReturnType<typeof invokeTool>>;
try {
  sleepEnvelope = await invokeTool(sleep.session, 'end_phase', {
    wake_in_days: 2,
    interrupt: 'none',
  });
} finally {
  // read logs before cleanup
}
const sleepLogs = phaseLogs(sleep.store, 'sleep-probe');
const sleepResult = {
  code: sleepEnvelope.code,
  clock: sleep.session.run.state.clock,
  stateHash: snapshot(sleep.session.run).stateHash,
  sleepData: (sleepEnvelope.data as Record<string, unknown>)['sleep'],
  phaseCommittedTicks: sleepLogs.map((row) => row.tick),
  phaseCommittedPhases: sleepLogs.map((row) => row.phase),
  phaseCommits: sleepLogs.length,
};
sleep.cleanup();

// B. Step-by-step: same 8 ticks, closing reflection when it opens.
const step = await newPersistedSession('step-probe');
const stepCalls: unknown[] = [];
let stepEnvelope: Awaited<ReturnType<typeof invokeTool>> | undefined;
try {
  while (step.session.run.state.clock.ticks < 8) {
    const before = { ...step.session.run.state.clock };
    const toolName = step.session.reflectionPhase ? 'end_day' : 'end_phase';
    stepEnvelope = await invokeTool(step.session, toolName);
    stepCalls.push({
      tool: toolName,
      code: stepEnvelope.code,
      before,
      after: { ...step.session.run.state.clock },
    });
  }
} finally {
}
const stepLogs = phaseLogs(step.store, 'step-probe');
const stepResult = {
  code: stepEnvelope?.code,
  clock: step.session.run.state.clock,
  stateHash: snapshot(step.session.run).stateHash,
  phaseCommittedTicks: stepLogs.map((row) => row.tick),
  phaseCommittedPhases: stepLogs.map((row) => row.phase),
  phaseCommits: stepLogs.length,
  calls: stepCalls,
};
step.cleanup();

// C. Horizon clamp at the attempt horizon: sleep must not cross it.
const clamp = await newPersistedSession('clamp-probe');
const clampEnvelope = await invokeTool(clamp.session, 'end_phase', {
  wake_in_days: 2,
  interrupt: 'none',
});
// clamp session has no horizon configured; then rebuild with horizon 0 at tick 0.
clamp.cleanup();
const clampRun = await createRun({ seed: '1' });
const clampSession = createSession(clampRun, undefined, undefined, {
  horizonEndAbsoluteDay: 0,
});
const horizonEnvelope = await invokeTool(clampSession, 'end_phase', {
  wake_in_days: 5,
  interrupt: 'none',
});
const horizonResult = {
  code: horizonEnvelope.code,
  clock: clampSession.run.state.clock,
  sleepData: (horizonEnvelope.data as Record<string, unknown>)['sleep'],
  note: 'horizonEndAbsoluteDay=0 at run start so remaining days clamp to 0',
};

console.log(
  JSON.stringify(
    {
      seed: '1',
      sleep: sleepResult,
      step: stepResult,
      sameFinalClock:
        JSON.stringify(sleepResult.clock) === JSON.stringify(stepResult.clock),
      sameFinalStateHash:
        sleepResult.stateHash === stepResult.stateHash,
      horizonClamp: horizonResult,
    },
    null,
    2,
  ),
);
