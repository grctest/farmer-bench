import {
  clockAtTick,
  MAX_REFLECTION_ROUNDS,
  PHASE_WINDOWS,
  type Phase,
} from '../engine/clock.ts';
import { endPhase, type FarmRun } from '../engine/facade.ts';
import { clearScratchpad, type MemoryArchiveStamp } from '../engine/memory.ts';
import {
  criticalWakeAlerts,
  shouldWakeEarlyForAlerts,
} from '../engine/realism/zone-observation.ts';
import { TERMINAL_WORK_ORDER_STATUSES } from '../engine/scheduler/work-orders.ts';
import { isBankrupt } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';
import type { ToolSession } from './dispatcher.ts';
import {
  criticalAlertIds,
  MAX_END_DAY_TRANSITIONS,
  type SleepRequest,
  type SleepWakeReason,
} from './phase-controller.ts';
import { recordReflectionActivity } from './reflection.ts';
import { commitSessionPhase } from './session-commit.ts';

export type SessionPhase = Phase | 'reflection';

export interface RoundBudgetDiagnostic {
  readonly phase: SessionPhase;
  readonly roundsUsed: number;
  readonly roundLimit: number;
}

interface ScratchpadClearOptions {
  readonly retainChars?: number;
  readonly stamp?: MemoryArchiveStamp;
}

function clearRunScratchpad(
  run: FarmRun,
  options: ScratchpadClearOptions = {},
): FarmRun {
  const memory = run.state.memory;
  if (memory === undefined || memory.scratchpad.length === 0) return run;
  const cleared = clearScratchpad(
    memory,
    options.stamp ?? {
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
    },
  );
  const retainChars = options.retainChars ?? 0;
  return {
    ...run,
    state: {
      ...run.state,
      memory:
        retainChars > 0
          ? { ...cleared, scratchpad: memory.scratchpad.slice(-retainChars) }
          : cleared,
    },
  };
}

/** Remember reflection resolution. */
export function rememberReflectionResolution(session: ToolSession): void {
  if (session.reflectionDay === null || session.reflectionYearIndex === null) {
    return;
  }
  session.lastReflectionResolved = {
    yearIndex: session.reflectionYearIndex,
    day: session.reflectionDay,
  };
}

/** Phase round key. */
export function phaseRoundKey(
  yearIndex: number,
  day: number,
  phase: SessionPhase,
) {
  return `${yearIndex}:${day}:${phase}`;
}

/** Phase rounds used. */
export function phaseRoundsUsed(
  session: ToolSession,
  phase: SessionPhase,
  yearIndex = session.run.state.clock.yearIndex,
  day = session.run.state.clock.day,
): number {
  return session.roundsByPhase.get(phaseRoundKey(yearIndex, day, phase)) ?? 0;
}

/** Work order diagnostics. */
export function workOrderDiagnostics(state: FarmState) {
  return {
    queuedWorkOrderIds: state.workOrders
      .filter((order) => order.status === 'queued')
      .map((order) => order.id),
    unfinishedWorkOrderIds: state.workOrders
      .filter((order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status))
      .map((order) => order.id),
  };
}

/**
 * Moves session phase forward and applies any effects due at the new point in time.
 * `triggerTool` names the advance driver: `end_phase` steps one phase, while
 * `end_day` is the full-day cascade used by `advance_one_day` and the night
 * close — not the reflection-only `end_day` tool.
 */
// @lat: [[runner-internals#Runner internals#Phase advancement module]]
export function advanceSessionPhase(
  session: ToolSession,
  run: FarmRun,
  triggerTool: 'end_phase' | 'end_day',
  budgetDiagnostic?: RoundBudgetDiagnostic,
): FarmRun {
  const completedClock = run.state.clock;
  // Write-ahead marker: record the pass before the engine mutates state so a
  // hard kill inside endPhase leaves an explicit interrupted row to replay.
  const producedTick = completedClock.ticks + 1;
  const producedPhase = clockAtTick(producedTick).phase;
  const persisted = session.persistence;
  if (persisted !== undefined) {
    persisted.store.beginPhaseJournal(
      persisted.runId,
      producedTick,
      producedPhase,
      {
        kind: 'phase_advance',
        triggerTool,
        completedTick: completedClock.ticks,
        completedPhase: completedClock.phase,
        day: completedClock.day,
        yearIndex: completedClock.yearIndex,
      },
    );
  }
  let advanced = endPhase(run, session.systems, session.expectedSystems);
  if (advanced === run && persisted !== undefined) {
    // No state was mutated (e.g. bankruptcy freezes the clock): retire the
    // marker instead of leaving a misleading interrupted row.
    persisted.store.discardPhaseJournal(
      persisted.runId,
      producedTick,
      producedPhase,
    );
  }
  recordReflectionActivity(session, run.state, advanced.state);
  const dayChanged =
    advanced.state.clock.yearIndex !== completedClock.yearIndex ||
    advanced.state.clock.day !== completedClock.day;
  const closesWithoutReflection =
    triggerTool === 'end_day' ||
    (completedClock.phase === 'night' &&
      !session.reflectionRequested &&
      !session.reflectionEligible);
  if (dayChanged && closesWithoutReflection) {
    advanced = clearRunScratchpad(advanced, {
      stamp: {
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
      },
      ...(session.scratchpadRetainChars === undefined
        ? {}
        : { retainChars: session.scratchpadRetainChars }),
    });
  }
  if (advanced === run || session.persistence === undefined) {
    return advanced;
  }
  const phaseMetrics =
    completedClock.phase === 'night'
      ? undefined
      : {
          phase: completedClock.phase,
          roundsUsed: phaseRoundsUsed(
            session,
            completedClock.phase,
            completedClock.yearIndex,
            completedClock.day,
          ),
          roundLimit: PHASE_WINDOWS[completedClock.phase].maxRounds,
        };
  const isFinalBudgetTick =
    budgetDiagnostic !== undefined &&
    (budgetDiagnostic.phase === completedClock.phase ||
      (budgetDiagnostic.phase === 'evening' &&
        completedClock.phase === 'night'));
  const diagnostic =
    isFinalBudgetTick && budgetDiagnostic !== undefined
      ? {
          code: 'round_budget_exhausted',
          ...budgetDiagnostic,
          ...workOrderDiagnostics(advanced.state),
        }
      : undefined;
  commitSessionPhase(
    session,
    completedClock.day,
    completedClock.phase,
    completedClock.ticks,
    {
      kind: 'phase_resolution',
      triggerTool,
      ...(phaseMetrics === undefined ? {} : { phaseMetrics }),
      ...(diagnostic === undefined ? {} : { diagnostic }),
    },
    advanced.state,
  );
  return advanced;
}

/** Persist reflection resolution. */
export function persistReflectionResolution(
  session: ToolSession,
  triggerTool: 'end_phase' | 'end_day',
  budgetDiagnostic?: RoundBudgetDiagnostic,
): void {
  session.run = clearRunScratchpad(session.run, {
    ...(session.reflectionYearIndex === null || session.reflectionDay === null
      ? {}
      : {
          stamp: {
            yearIndex: session.reflectionYearIndex,
            day: session.reflectionDay,
          },
        }),
    ...(session.scratchpadRetainChars === undefined
      ? {}
      : { retainChars: session.scratchpadRetainChars }),
  });
  if (
    session.persistence === undefined ||
    session.reflectionDay === null ||
    session.reflectionYearIndex === null
  ) {
    return;
  }
  const diagnostic =
    budgetDiagnostic === undefined
      ? undefined
      : {
          code: 'round_budget_exhausted',
          ...budgetDiagnostic,
          ...workOrderDiagnostics(session.run.state),
        };
  commitSessionPhase(
    session,
    session.reflectionDay,
    'reflection',
    session.run.state.clock.ticks,
    {
      kind: 'phase_resolution',
      triggerTool,
      phaseMetrics: {
        phase: 'reflection',
        roundsUsed: phaseRoundsUsed(
          session,
          'reflection',
          session.reflectionYearIndex,
          session.reflectionDay,
        ),
        roundLimit: MAX_REFLECTION_ROUNDS,
      },
      ...(diagnostic === undefined ? {} : { diagnostic }),
    },
    session.run.state,
  );
}

/** Advance interactive phase. */
export function advanceInteractivePhase(
  session: ToolSession,
  run: FarmRun,
  phase: SessionPhase,
  budgetDiagnostic?: RoundBudgetDiagnostic,
): { readonly run: FarmRun; readonly entersReflection: boolean } {
  if (phase === 'reflection') {
    return { run, entersReflection: false };
  }
  let advanced = advanceSessionPhase(
    session,
    run,
    'end_phase',
    phase === 'evening' ? undefined : budgetDiagnostic,
  );
  if (phase !== 'evening' || advanced.state.clock.phase !== 'night') {
    return { run: advanced, entersReflection: false };
  }
  advanced = advanceSessionPhase(
    session,
    advanced,
    'end_phase',
    budgetDiagnostic,
  );
  if (advanced.state.clock.phase !== 'morning') {
    return { run: advanced, entersReflection: false };
  }
  const entersReflection =
    session.reflectionRequested || session.reflectionEligible;
  if (entersReflection) {
    session.reflectionDay = run.state.clock.day;
    session.reflectionYearIndex = run.state.clock.yearIndex;
  } else {
    session.reflectionDay = null;
    session.reflectionYearIndex = null;
  }
  session.reflectionEligible = false;
  session.reflectionRequested = false;
  return {
    run: advanced,
    entersReflection,
  };
}

/** Structured multi-day sleep outcome exchanged between sleep callers. */
interface SleepOutcome {
  readonly run: FarmRun;
  readonly simulatedDays: number;
  readonly reflectionsSkipped: number;
  readonly wakeReason: SleepWakeReason;
}

/**
 * Simulates a multi-day sleep phase-by-phase, counting each morning as a
 * simulated day. Stops early with a reason on critical alerts or bankruptcy;
 * reflection windows are suppressed and counted. An immediate critical alert
 * wakes with zero days (matching wouldWakeNow); phases are already committed.
 */
export function advanceSleepDays(
  session: ToolSession,
  run: FarmRun,
  request: SleepRequest,
): SleepOutcome {
  if (
    request.interrupt === 'critical' &&
    shouldWakeEarlyForAlerts(criticalWakeAlerts(run.state), 'critical')
  ) {
    return {
      run,
      simulatedDays: 0,
      reflectionsSkipped: 0,
      wakeReason: {
        reason: 'critical_alert',
        alertIds: criticalAlertIds(run.state),
      },
    };
  }
  let current = run;
  let mornings = 0;
  let reflectionsSkipped = 0;
  let guard = 0;
  while (mornings < request.wakeInDays) {
    // Bankruptcy freezes the clock, so check before stepping, not after.
    if (isBankrupt(current.state)) {
      return {
        run: current,
        simulatedDays: mornings,
        reflectionsSkipped,
        wakeReason: { reason: 'bankrupt' },
      };
    }
    const transition = advanceInteractivePhase(
      session,
      current,
      current.state.clock.phase,
    );
    current = transition.run;
    session.run = current;
    guard += 1;
    if (guard > request.wakeInDays * MAX_END_DAY_TRANSITIONS) {
      throw new Error('sleep failed to advance the simulation clock');
    }
    if (current.state.clock.phase === 'morning') {
      mornings += 1;
      if (
        mornings < request.wakeInDays &&
        request.interrupt === 'critical' &&
        shouldWakeEarlyForAlerts(criticalWakeAlerts(current.state), 'critical')
      ) {
        return {
          run: current,
          simulatedDays: mornings,
          reflectionsSkipped,
          wakeReason: {
            reason: 'critical_alert',
            alertIds: criticalAlertIds(current.state),
          },
        };
      }
    }
    if (transition.entersReflection) {
      // Sleep suppresses the window instead of waking: the model chose not to interact,
      // and waking would make multi-day sleep unusable. The skipped window is counted.
      reflectionsSkipped += 1;
      session.reflectionPhase = false;
      session.reflectionDay = null;
      session.reflectionYearIndex = null;
    }
  }
  if (reflectionsSkipped > 0) {
    current = clearRunScratchpad(current, {
      ...(session.scratchpadRetainChars === undefined
        ? {}
        : { retainChars: session.scratchpadRetainChars }),
    });
    session.run = current;
  }
  return {
    run: current,
    simulatedDays: mornings,
    reflectionsSkipped,
    wakeReason: { reason: 'completed' },
  };
}
