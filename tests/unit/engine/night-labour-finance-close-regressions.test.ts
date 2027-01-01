/** Regression tests for the night-labour-finance-close findings (F2, F5). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#night-labour-finance-close-regressions]]
const catalog = await loadCatalogBundle();
const SEED = 'night-labour-finance-close-regressions';

function criticalTasks(count: number): TaskAssignmentState[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `TASK-0-1-${index + 1}`,
    kind: 'ditch_mowing',
    workerId: 'W-1',
    managerId: 'W-owner',
    yearIndex: 0,
    day: 1,
    status: 'accepted' as const,
  }));
}

function withTasks(count: number): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, yearIndex: 0, day: 2 },
    taskAssignments: criticalTasks(count),
  };
}

describe('night-labour-finance-close regressions', () => {
  test('F2: the observation owner block records the published owner work outcome', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: {
          ...(base.extendedSystems?.wellbeing ?? {
            fatigue: 0,
            sleepDebt: 0,
            stress: 20,
            consecutiveWorkDays: 0,
          }),
          workedHoursToday: 7,
        },
      },
    };
    const owner = buildObservation(state, { seed: SEED }).owner;
    expect(owner?.hoursWorked).toBe(7);
    expect(owner?.ownerWorkCostCents).toBe(0);
  });

  test('F5: the observation publishes task-ledger pressure and escalates the review alert', () => {
    const normal = buildObservation(withTasks(5), { seed: SEED });
    expect(normal.taskLedger).toEqual({ used: 5, limit: 120, remaining: 115 });
    expect(
      normal.alerts.find((alert) => alert.id === 'crew:review_backlog')
        ?.severity,
    ).toBe('medium');

    const pressured = buildObservation(withTasks(80), { seed: SEED });
    expect(
      pressured.alerts.find((alert) => alert.id === 'crew:review_backlog')
        ?.severity,
    ).toBe('high');

    const full = buildObservation(withTasks(120), { seed: SEED });
    expect(full.taskLedger).toEqual({ used: 120, limit: 120, remaining: 0 });
    expect(
      full.alerts.find((alert) => alert.id === 'crew:review_backlog')?.severity,
    ).toBe('critical');
  });
});
