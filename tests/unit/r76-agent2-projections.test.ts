/** Round-76 agent-2 sweep: nitrogen not-measured reasons. */
import { describe, expect, test } from 'bun:test';
import { nitrogenPlannerViews } from '../../src/_astro/src/game/input-plan.ts';

describe('nitrogen planner not-measured rows', () => {
  test('carries missing analytes with a reason for a crop field', () => {
    const rows = nitrogenPlannerViews([
      { id: 'F-1', crop: { id: 'corn' } },
    ]);
    const row = rows.find((entry) => entry.id === 'F-1');
    expect(row?.notMeasured?.map((entry) => entry.analyte)).toEqual([
      'nitrate',
      'ammonium',
      'organic_n',
    ]);
    expect(row?.notMeasured?.[0]?.reason).toContain('not in the field observation');
  });
});
