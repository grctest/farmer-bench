/** Simulation clock. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type {
  Phase,
  PhaseWindow,
  SimClock,
} from '../../../src/farmbench/engine/clock.ts';
import {
  advancePhase,
  clockAtTick,
  initialClock,
  isInteractivePhase,
  MAX_REFLECTION_ROUNDS,
  MAX_ROUNDS_PER_DAY,
  PHASE_WINDOWS,
  PHASES,
  phaseWindow,
} from '../../../src/farmbench/engine/clock.ts';

// @lat: [[unit-engine#Engine unit tests#simulation clock]]
describe('simulation clock', () => {
  test('advances through all four phase-end ticks', () => {
    let clock = initialClock();
    const visited = [clock.phase];
    for (let index = 0; index < PHASES.length; index += 1) {
      clock = advancePhase(clock);
      visited.push(clock.phase);
    }

    expect(visited).toEqual([
      'morning',
      'afternoon',
      'evening',
      'night',
      'morning',
    ]);
    expect(clock.day).toBe(2);
    expect(clock.ticks).toBe(4);
  });

  test('rolls from day 365 into the next crop year', () => {
    const clock = advancePhase({
      yearIndex: 0,
      day: 365,
      phase: 'night',
      ticks: 1459,
    });
    expect(clock).toEqual({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
      ticks: 1460,
    });
  });

  test('maps ticks to calendar dates across crop-year boundaries', () => {
    expect(clockAtTick(0)).toEqual(initialClock());
    expect(clockAtTick(1459)).toEqual({
      yearIndex: 0,
      day: 365,
      phase: 'night',
      ticks: 1459,
    });
    expect(clockAtTick(1460)).toEqual({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
      ticks: 1460,
    });
    expect(() => clockAtTick(-1)).toThrow(RangeError);
    expect(() => clockAtTick(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });

  test('publishes phase windows and action budgets', () => {
    expect(PHASE_WINDOWS.morning).toMatchObject({
      startHour: 6,
      endHour: 12,
      interactive: true,
      maxRounds: 10,
    });
    expect(PHASE_WINDOWS.night).toMatchObject({
      startHour: 21,
      endHour: 6,
      interactive: false,
      maxRounds: 0,
    });
    expect(phaseWindow('evening').maxRounds).toBe(10);
    expect(isInteractivePhase('night')).toBe(false);
    expect(
      PHASES.reduce((total, phase) => total + phaseWindow(phase).maxRounds, 0) +
        MAX_REFLECTION_ROUNDS,
    ).toBe(MAX_ROUNDS_PER_DAY);
  });

  test('rejects invalid clock state', () => {
    expect(() =>
      advancePhase({ yearIndex: 0, day: 366, phase: 'night', ticks: 0 }),
    ).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MAX_REFLECTION_ROUNDS).not.toBeAny();
expectTypeOf<typeof MAX_REFLECTION_ROUNDS>().toEqualTypeOf<10>();
expectTypeOf(MAX_ROUNDS_PER_DAY).not.toBeAny();
expectTypeOf(PHASES).not.toBeAny();
expectTypeOf(PHASES).toEqualTypeOf<
  readonly ['morning', 'afternoon', 'evening', 'night']
>();
expectTypeOf(PHASE_WINDOWS).not.toBeAny();
expectTypeOf(advancePhase).not.toBeAny();
expectTypeOf(advancePhase).parameter(0).toEqualTypeOf<SimClock>();
expectTypeOf(advancePhase).returns.toEqualTypeOf<SimClock>();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(clockAtTick).parameter(0).toBeNumber();
expectTypeOf(clockAtTick).returns.toEqualTypeOf<SimClock>();
expectTypeOf(initialClock).not.toBeAny();
expectTypeOf(initialClock()).toEqualTypeOf<SimClock>();
expectTypeOf(isInteractivePhase).not.toBeAny();
expectTypeOf(isInteractivePhase).parameter(0).toEqualTypeOf<Phase>();
expectTypeOf(isInteractivePhase).returns.toBeBoolean();
expectTypeOf(phaseWindow).not.toBeAny();
expectTypeOf(phaseWindow).parameter(0).toEqualTypeOf<Phase>();
expectTypeOf(phaseWindow).returns.toEqualTypeOf<PhaseWindow>();
