/** Round 45: year-aware infrastructure due countdowns on the asset watch. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import {
  infrastructureDaysUntilDue,
  infrastructureOverdueDays,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import { projectAssetWatch } from '../../src/farmbench/engine/observe-views.ts';
import type { InfrastructureAssetState } from '../../src/farmbench/engine/infrastructure-assets.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#r45-agent3-due-date]]
const base = await createRun({ seed: 'r45-due-date' });

const asset: InfrastructureAssetState = {
  id: 'IF-1',
  kind: 'pump',
  conditionPct: 80,
  dueDay: 300,
  repairCostCents: 5000,
  lastInspectedYearIndex: 0,
};

function stateAt(yearIndex: number, day: number): FarmState {
  return {
    ...base.state,
    clock: { ...base.state.clock, yearIndex, day },
    extendedSystems: {
      ...base.state.extendedSystems,
      infrastructure: {
        ...base.state.extendedSystems?.infrastructure,
        assets: [asset],
      },
    },
  } as FarmState;
}

describe('year-aware infrastructure countdown', () => {
  test('crosses the New Year boundary without resetting overdue days', () => {
    // The year-0 inspection satisfied year 0, so the next deadline is the
    // year-1 due day (300). On day 5 the asset is 295 days from due, not 70
    // days overdue.
    const state = stateAt(1, 5);
    expect(infrastructureOverdueDays(state, asset)).toBe(0);
    expect(infrastructureDaysUntilDue(state, asset)).toBe(295);
  });

  test('reports overdue days once the next annual deadline passes', () => {
    const state = stateAt(1, 305);
    expect(infrastructureOverdueDays(state, asset)).toBe(5);
    expect(infrastructureDaysUntilDue(state, asset)).toBe(-5);
  });

  test('publishes daysUntilDue on the asset watch row', () => {
    const rows = projectAssetWatch(stateAt(1, 5));
    expect(rows.find((row) => row.assetId === 'IF-1')?.daysUntilDue).toBe(295);
  });
});
