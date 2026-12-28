/** Round-376c agent-2 sweep: the plan tray shows per-batch preview totals. */
import { describe, expect, test } from 'bun:test';
import { planPreviewTotals } from '../src/game/plan.ts';

describe('plan preview totals', () => {
  test('sums acres and cost and counts ok/failed results', () => {
    const results = [
      {
        name: 'a',
        ok: true,
        code: 'OK',
        stateChanged: true,
        changedSections: [],
        details: { acres: 10, costCents: 5_000 },
      },
      {
        name: 'b',
        ok: false,
        code: 'NO',
        stateChanged: false,
        changedSections: [],
        details: { acres: 5, costCents: 1_000 },
      },
    ];
    expect(planPreviewTotals(results as never)).toEqual({
      ok: 1,
      failed: 1,
      acres: 15,
      costCents: 6_000,
    });
    expect(planPreviewTotals([])).toBeUndefined();
  });
});
