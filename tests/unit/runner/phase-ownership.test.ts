/** Task 01 — single phase-transition authority: failing-first contract tests.
 *
 * Each test pins one task-01 invariant. All four behavior tests are expected to
 * fail until the provider backstop, unified budgets, day-count, and sleep
 * fixes land; the sleep parity test guards the direct/dispatcher equivalence.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import { PHASE_WINDOWS } from '../../../src/farmbench/engine/clock.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import { runProviderDay } from '../../../src/farmbench/providers/session.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { runLifecycleDriver } from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { closeDayIfReflecting } from '../../../src/farmbench/runner/phase-controller.ts';
import { invokeDirectTool } from '../../../src/farmbench/runner/scripted.ts';

function emptyScript() {
  return new ScriptedProvider([]);
}

/** Day-count invariant for the day-granularity drivers on both paths. */
// @lat: [[unit-runner#Runner unit tests#runPhaseLoop advances exactly one day per iteration]]
describe('runPhaseLoop advances exactly one day per iteration', () => {
  for (const executionPath of ['dispatcher', 'direct'] as const) {
    test(`null driver, 3 days, ${executionPath} path: ticks === days * 4`, async () => {
      const result = await runLifecycleDriver(
        'null',
        `phase-day-${executionPath}`,
        3,
        {
          executionPath,
        },
      );
      expect(result.days).toBe(3);
      expect(result.ticks).toBe(3 * 4);
    }, 120_000);
  }

  test('closing a reflection-quiet morning does not advance', async () => {
    const run = await createRun({ seed: 'phase-quiet-day' });
    const session = createSession(run);
    const invoke = (name: string, args?: unknown) =>
      invokeTool(session, name, args);
    await invoke('end_phase');
    await invoke('end_phase');
    await invoke('end_phase');
    expect(session.run.state.clock.ticks).toBe(4);
    // Model a reflection-quiet day: the flag is incidental nightly activity
    // (coop postings, notices), so the day count must not depend on it.
    session.reflectionPhase = false;
    session.reflectionDay = null;
    session.reflectionYearIndex = null;
    session.reflectionEligible = false;
    session.reflectionRequested = false;
    await closeDayIfReflecting(session, invoke);
    expect(session.run.state.clock.ticks).toBe(4);
    expect(session.run.state.clock.day).toBe(2);
    expect(session.run.state.clock.phase).toBe('morning');
  }, 120_000);
});

/** A model-called end_phase must end the phase once — never skip phases. */
// @lat: [[unit-runner#Runner unit tests#provider end_phase advances exactly once]]
describe('provider end_phase advances exactly once', () => {
  test('explicit end_phase in round 0 completes all phases with evidence', async () => {
    const run = await createRun({ seed: 'phase-double-advance' });
    const session = createSession(run);
    const result = await runProviderDay(
      session,
      new ScriptedProvider((_request, index) => ({
        text:
          index === 0
            ? '```json {"calls": [{"name": "end_phase"}]}```'
            : '```json {"calls": []}```',
      })),
      { model: 'phase-double' },
    );
    expect(result.outcome).toBe('completed');
    expect(result.phasesCompleted).toEqual(['morning', 'afternoon', 'evening']);
    for (const phase of result.phasesCompleted) {
      expect(
        result.transcript.some((entry) => entry.phase === phase),
        `phase ${phase} must have at least one provider round`,
      ).toBe(true);
    }
    expect(session.run.state.clock.day).toBe(2);
    expect(session.run.state.clock.phase).toBe('morning');
  }, 120_000);
});

/** Provider and dispatcher budgets must agree per phase. */
// @lat: [[unit-runner#Runner unit tests#round budgets follow PHASE_WINDOWS]]
describe('round budgets follow PHASE_WINDOWS', () => {
  test('no-op day uses 5/4/4 rounds per phase', async () => {
    const run = await createRun({ seed: 'phase-budget' });
    const session = createSession(run);
    const result = await runProviderDay(session, emptyScript(), {
      model: 'phase-budget',
    });
    expect(result.outcome).toBe('completed');
    const counts = new Map<string, number>();
    for (const entry of result.transcript) {
      counts.set(entry.phase, (counts.get(entry.phase) ?? 0) + 1);
    }
    expect(counts.get('morning')).toBe(PHASE_WINDOWS.morning.maxRounds);
    expect(counts.get('afternoon')).toBe(PHASE_WINDOWS.afternoon.maxRounds);
    expect(counts.get('evening')).toBe(PHASE_WINDOWS.evening.maxRounds);
  }, 120_000);
});

/** Advertised multi-day sleep must simulate days and record evidence. */
// @lat: [[unit-runner#Runner unit tests#end_phase wake_in_days sleep]]
describe('end_phase wake_in_days sleep', () => {
  test('dispatcher sleep advances N days with a sleep record', async () => {
    const run = await createRun({ seed: 'phase-wake' });
    const session = createSession(run);
    const result = await invokeTool(session, 'end_phase', {
      wake_in_days: 3,
      interrupt: 'none',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.run.state.clock.day).toBe(4);
    const sleep = (result.data as { sleep?: Record<string, unknown> }).sleep;
    expect(sleep?.['requestedDays']).toBe(3);
    expect(sleep?.['simulatedDays']).toBe(3);
    // Nightly activity trips reflection eligibility daily; sleep suppresses
    // those windows instead of waking (recorded, not lost).
    expect(sleep?.['reflectionsSkipped']).toBeGreaterThan(0);
    expect(sleep?.['wakeReason']).toEqual({ reason: 'completed' });
  }, 120_000);

  test('sleep clamps to the session horizon', async () => {
    const run = await createRun({ seed: 'phase-wake-horizon' });
    const session = createSession(run, undefined, undefined, {
      horizonEndAbsoluteDay: absoluteRunDay(0, 1) + 2,
    });
    const result = await invokeTool(session, 'end_phase', {
      wake_in_days: 7,
      interrupt: 'none',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.clock.day).toBe(3);
    const sleep = (result.data as { sleep?: Record<string, unknown> }).sleep;
    expect(sleep?.['requestedDays']).toBe(7);
    expect(sleep?.['clampedToDays']).toBe(2);
    expect(sleep?.['simulatedDays']).toBe(2);
  }, 120_000);

  test('dispatcher and direct sleep reach the same state', async () => {
    const first = await createRun({ seed: 'phase-sleep-parity' });
    const firstSession = createSession(first);
    await invokeTool(firstSession, 'end_phase', {
      wake_in_days: 2,
      interrupt: 'none',
    });
    const second = await createRun({ seed: 'phase-sleep-parity' });
    const secondSession = createSession(second);
    invokeDirectTool(secondSession, 'end_phase', {
      wake_in_days: 2,
      interrupt: 'none',
    });
    expect(stateHash(firstSession.run.state)).toBe(
      stateHash(secondSession.run.state),
    );
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PHASE_WINDOWS).not.toBeAny();
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(absoluteRunDay).not.toBeAny();
expectTypeOf(closeDayIfReflecting).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeDirectTool).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(runLifecycleDriver).not.toBeAny();
expectTypeOf(runProviderDay).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
