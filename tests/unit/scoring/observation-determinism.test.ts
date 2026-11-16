/** Task 05 — deterministic, year-correct observations: failing-first tests.
 *
 * Cross-year records must not resurface as "yesterday", and ordering on any
 * path that reaches hashes, prompts, or transcripts must be code-unit based
 * rather than locale-sensitive.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { compareCodeUnits } from '../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

// @lat: [[unit-scoring#Scoring unit tests#yesterday filters are year-aware]]
describe('yesterday filters are year-aware', () => {
  test('last-year notices do not resurface as yesterday', async () => {
    const run = await createRun({ seed: 'observe-year' });
    const state = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 1, day: 201 },
      notices: [
        {
          id: 'NOTICE-LAST-YEAR',
          day: 200,
          yearIndex: 0,
          phase: 'morning' as const,
          code: 'TEST',
          message: 'stale',
        },
      ],
    };
    const observation = buildObservation(state, {});
    expect(observation.yesterday).toBeDefined();
    expect(
      (observation.yesterday?.notices ?? []).some(
        (notice) => notice.id === 'NOTICE-LAST-YEAR',
      ),
    ).toBe(false);
  });

  test('paused orders match on day and year', async () => {
    const run = await createRun({ seed: 'observe-paused' });
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');
    // A year-0 pause must not resurface as "yesterday" in year 1.
    const proposed = createWorkOrder({
      id: 'WO-PAUSED',
      operation: 'till',
      fieldId,
      acres: 40,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 0.8,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      createdTick: 0,
    });
    const order = pauseWorkOrder(
      activateWorkOrder(reserveWorkOrder(proposed, 'M-1', 'W-1'), 1),
      'weather',
      'test pause',
      200,
      0,
    );
    const state = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 1, day: 201 },
      workOrders: [order],
    };
    const observation = buildObservation(state, {});
    expect(
      (observation.yesterday?.pausedWorkOrders ?? []).some(
        (paused) => paused.id === order.id,
      ),
    ).toBe(false);
  });
});

// @lat: [[unit-scoring#Scoring unit tests#ordering is code-unit based, not locale-sensitive]]
describe('ordering is code-unit based, not locale-sensitive', () => {
  test('mixed-case ids sort by UTF-16 code units', () => {
    // ICU collation disagrees with code units here ('B' < 'a' by code unit,
    // but case-insensitive collation ranks 'aa' first).
    expect(['aa', 'aB'].sort(compareCodeUnits)).toEqual(['aB', 'aa']);
    expect(compareCodeUnits('Z-10', 'z-2')).toBeLessThan(0);
    expect(compareCodeUnits('a', 'a')).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(compareCodeUnits).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
