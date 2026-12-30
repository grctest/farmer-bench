/** Seed-1 dispatcher probe for the four-phase clock base, windows, order, commits and orientation. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
} from '../../../../../src/farmbench/core/calendar.ts';
import {
  CANONICAL_SYSTEM_ORDER,
} from '../../../../../src/farmbench/engine/tick.ts';
import {
  advancePhase,
  clockAtTick,
  initialClock,
  MAX_REFLECTION_ROUNDS,
  MAX_ROUNDS_PER_DAY,
  PHASE_WINDOWS,
  PHASES,
} from '../../../../../src/farmbench/engine/clock.ts';
import {
  createRun,
  snapshot,
} from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const report: Record<string, unknown> = {};

// 1. Pure 1460-tick cycle proof.
let pureClock = initialClock();
const phaseCounts: Record<string, number> = {
  morning: 0,
  afternoon: 0,
  evening: 0,
  night: 0,
};
const trace: string[] = [];
for (let index = 0; index < TICKS_PER_CROP_YEAR; index += 1) {
  trace.push(`${pureClock.ticks}:${pureClock.yearIndex}:${pureClock.day}:${pureClock.phase}`);
  pureClock = advancePhase(pureClock);
}
for (const [index, phase] of trace.entries()) {
  const expected = PHASES[index % PHASES.length];
  if (phase.split(':')[3] !== expected) {
    throw new Error(`phase trace mismatch at tick ${index}: ${phase} != ${expected}`);
  }
  phaseCounts[expected] = (phaseCounts[expected] ?? 0) + 1;
}
report.tickBase = {
  daysPerCropYear: DAYS_PER_CROP_YEAR,
  phasesPerDay: PHASES_PER_DAY,
  ticksPerCropYear: TICKS_PER_CROP_YEAR,
  after1460Ticks: pureClock,
  clockAtTick1459: clockAtTick(1459),
  clockAtTick1460: clockAtTick(1460),
  phaseCounts,
  uniquePhaseSequence: trace.slice(0, 8),
  traceLength: trace.length,
};
report.phaseWindows = {
  windows: PHASE_WINDOWS,
  maxReflectionRounds: MAX_REFLECTION_ROUNDS,
  maxRoundsPerDay: MAX_ROUNDS_PER_DAY,
};

// 2. Orientation + end_day contract.
const run = await createRun({ seed: '1' });
const openingHash = snapshot(run).stateHash;
const session = createSession(run);
const obs0 = await invokeTool(session, 'get_observation');
const endDay = await invokeTool(session, 'end_day');
const obsData = obs0.data as Record<string, unknown>;
report.orientation = {
  openingHash,
  observationCode: obs0.code,
  tick: obsData['tick'],
  yearIndex: obsData['yearIndex'],
  day: obsData['day'],
  phase: obsData['phase'],
  date: obsData['date'],
  hasTicksRemaining: Object.hasOwn(obsData, 'ticksRemaining'),
  hasHorizon: Object.hasOwn(obsData, 'horizonEndAbsoluteDay'),
  hasTicksPerCropYear: Object.hasOwn(obsData, 'ticksPerCropYear'),
  observedSystems: obsData['systems'],
  endDayCode: endDay.code,
  endDayData: endDay.data,
  endDayToolDescription: findTool('end_day')?.description,
  advanceOneDayToolDescription: findTool('advance_one_day')?.description,
};

// 3. Canonical order + expected set.
const expectedNames = session.expectedSystems as readonly string[];
const canonicalOrder = [...CANONICAL_SYSTEM_ORDER];
const indices = expectedNames.map((name) => canonicalOrder.indexOf(name));
report.canonicalOrder = {
  canonical: canonicalOrder,
  expectedNames,
  ordered: indices.every((value, index) => index === 0 || value > (indices[index - 1] ?? -1)),
  unknownNames: expectedNames.filter((name) => !canonicalOrder.includes(name)),
  reservedNotInExpected: canonicalOrder.filter((name) => !expectedNames.includes(name)),
};

// 4. Night phase gate and round budget.
const nightRun = {
  ...run,
  state: { ...run.state, clock: clockAtTick(3) },
};
const nightSession = createSession(nightRun);
const nightMutation = await invokeTool(nightSession, 'plant_field', {});
const nightRead = await invokeTool(nightSession, 'get_observation');
report.nightGate = {
  clockAtTick3: clockAtTick(3),
  mutationCode: nightMutation.code,
  mutationData: nightMutation.data,
  readCode: nightRead.code,
};

const budgetRun = await createRun({ seed: '1' });
const budgetSession = createSession(budgetRun);
let lastBudgetEnvelope: Awaited<ReturnType<typeof invokeTool>> | undefined;
for (let round = 0; round < PHASE_WINDOWS.morning.maxRounds; round += 1) {
  lastBudgetEnvelope = await invokeTool(budgetSession, 'get_observation');
}
report.roundBudget = {
  phaseAfterTenReads: {
    tick: budgetSession.run.state.clock.ticks,
    phase: budgetSession.run.state.clock.phase,
  },
  tenthEnvelopeCode: lastBudgetEnvelope?.code,
  phaseClosed: lastBudgetEnvelope?.phaseClosed,
  roundsUsed: lastBudgetEnvelope?.roundsUsed,
  roundsLeft: lastBudgetEnvelope?.roundsLeft,
};

// 5. Dispatcher phase trace + per-tick commits (2 full days = 8 ticks).
const dir = mkdtempSync(join(tmpdir(), 'farmbench-clock-probe-'));
const store = openRunStore(join(dir, 'run.sqlite'));
try {
  const run2 = await createRun({ seed: '1' });
  store.createRun(
    {
      runId: 'clock-probe',
      seed: run2.seed,
      catalogHash: run2.catalogHash,
      createdAt: '2026-12-29T00:00:00.000Z',
      status: 'running',
    },
    run2.state,
  );
  const traced = createSession(run2, undefined, {
    runId: 'clock-probe',
    store,
  });
  const calls: unknown[] = [];
  while (traced.run.state.clock.ticks < 8) {
    const before = { ...traced.run.state.clock };
    const wasReflection = traced.reflectionPhase;
    const toolName = wasReflection ? 'end_day' : 'end_phase';
    const result = await invokeTool(traced, toolName);
    const after = { ...traced.run.state.clock };
    const logs = store.listDayLogs('clock-probe').map((row) => ({
      tick: row.tick,
      day: row.day,
      phase: row.phase,
    }));
    calls.push({
      tool: toolName,
      code: result.code,
      before,
      after,
      dayLogCount: logs.length,
    });
  }
  const logs = store.listDayLogs('clock-probe').map((row) => ({
    tick: row.tick,
    day: row.day,
    phase: row.phase,
  }));
  const phaseTicks = logs.filter((row) =>
    (PHASES as readonly string[]).includes(row.phase),
  );
  report.commitTrace = {
    calls,
    committedTicks: logs.map((row) => row.tick),
    committedPhases: logs.map((row) => row.phase),
    phaseCommittedTicks: phaseTicks.map((row) => row.tick),
    phaseCommittedPhases: phaseTicks.map((row) => row.phase),
    phaseCommitsPerTick: phaseTicks.length,
    finalClock: traced.run.state.clock,
    finalStateHash: snapshot(traced.run).stateHash,
  };
} finally {
  store.close();
  rmSync(dir, { recursive: true, force: true });
}

console.log(JSON.stringify(report, null, 2));
