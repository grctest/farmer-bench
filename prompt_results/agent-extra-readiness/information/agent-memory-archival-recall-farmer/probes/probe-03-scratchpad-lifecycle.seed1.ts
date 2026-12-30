/**
 * Probe 3 — seed 1: scratchpad clearing on the day boundary, archiving stamp,
 * reflection eligibility of update_memory alone, and reflect:true retention.
 * Run: bun prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer/probes/probe-03-scratchpad-lifecycle.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  applyMemoryPatch,
  emptyMemory,
} from '../../../../../src/farmbench/engine/memory.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const baseRun = await createRun({ seed: '1', catalog });
const stamp = {
  yearIndex: baseRun.state.clock.yearIndex,
  day: baseRun.state.clock.day,
};

const withScratchpad = (note: string) => ({
  ...baseRun,
  state: {
    ...baseRun.state,
    memory: applyMemoryPatch(emptyMemory(), { scratchpad: note }, stamp),
  },
});

// Session A: advance_one_day triggers a day change and should clear + archive scratchpad.
const sessionA = createSession(withScratchpad('scratch-day-1'));
const aBefore = {
  scratchpad: sessionA.run.state.memory?.scratchpad,
  clock: { ...sessionA.run.state.clock },
};
const advanceOneDay = await invokeTool(sessionA, 'advance_one_day', {});
const aAfter = {
  code: advanceOneDay.code,
  scratchpad: sessionA.run.state.memory?.scratchpad,
  clock: { ...sessionA.run.state.clock },
  archive: sessionA.run.state.memory?.archive ?? [],
};

// Session B: walk phases by hand, observing when the scratchpad clears.
const sessionB = createSession(withScratchpad('scratch-day-1'));
const phaseTrace = [];
for (let step = 0; step < 5; step += 1) {
  const before = {
    day: sessionB.run.state.clock.day,
    phase: sessionB.run.state.clock.phase,
    scratchpad: sessionB.run.state.memory?.scratchpad,
    reflectionEligible: sessionB.reflectionEligible,
    reflectionPhase: sessionB.reflectionPhase,
  };
  const result = await invokeTool(sessionB, 'end_phase', {});
  phaseTrace.push({
    before,
    code: result.code,
    after: {
      day: sessionB.run.state.clock.day,
      phase: sessionB.run.state.clock.phase,
      scratchpad: sessionB.run.state.memory?.scratchpad,
      reflectionEligible: sessionB.reflectionEligible,
      reflectionPhase: sessionB.reflectionPhase,
    },
  });
  if (
    sessionB.run.state.clock.phase === 'morning' ||
    sessionB.reflectionPhase
  ) {
    break;
  }
}

// Session C: update_memory alone should not mark the session reflected.
const sessionC = createSession(
  withScratchpad('scratch-day-1'),
);
const cReflectionBefore = sessionC.reflectionEligible;
const cUpdate = await invokeTool(sessionC, 'update_memory', {
  section: 'plans',
  value: 'note',
});
const cReflectionAfter = sessionC.reflectionEligible;

// Session D: scratchpad survives within-day phases and the reflection window,
// then clears (and archives) when the reflection window closes via end_day.
const sessionD = createSession(withScratchpad('keep-through-reflection'));
const dTrace = [];
for (let step = 0; step < 5; step += 1) {
  const clock = sessionD.run.state.clock;
  const result = await invokeTool(sessionD, 'end_phase', {});
  dTrace.push({
    code: result.code,
    enteredPhaseAt: { day: clock.day, phase: clock.phase },
    after: {
      day: sessionD.run.state.clock.day,
      phase: sessionD.run.state.clock.phase,
      scratchpad: sessionD.run.state.memory?.scratchpad,
      reflectionPhase: sessionD.reflectionPhase,
      reflectionEligible: sessionD.reflectionEligible,
      reflectionRequested: sessionD.reflectionRequested,
    },
  });
  if (sessionD.reflectionPhase) break;
}
const dClose = await invokeTool(sessionD, 'end_day', {});
const dAfterClose = {
  code: dClose.code,
  scratchpad: sessionD.run.state.memory?.scratchpad,
  reflectionPhase: sessionD.reflectionPhase,
  archive: sessionD.run.state.memory?.archive ?? [],
};

// Session A0: end_day outside a reflection window is rejected.
const sessionA0 = createSession(withScratchpad('scratch-day-1'));
const endDayAtMorning = await invokeTool(sessionA0, 'end_day', {});

const out = {
  seed: '1',
  endDayOutsideReflection: {
    code: endDayAtMorning.code,
    data: endDayAtMorning.data,
  },
  advanceOneDaySession: { before: aBefore, after: aAfter },
  phaseTrace: phaseTrace,
  updateMemoryReflection: {
    code: cUpdate.code,
    reflectionEligibleBefore: cReflectionBefore,
    reflectionEligibleAfter: cReflectionAfter,
    countedAsReflection: cReflectionAfter !== cReflectionBefore,
  },
  reflectRequestedSession: dTrace,
  reflectionClose: dAfterClose,
};
console.log(JSON.stringify(out, null, 2));
