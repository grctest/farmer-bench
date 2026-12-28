/** Round-366 agent-2 sweep: the farm delta carries a covenant breach change and the recap names it. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  computeFarmDelta,
  describeFarmDelta,
  snapshotFromContext,
} from '../src/game/feedback.ts';

function context(openBreaches: number): TurnContext {
  return {
    session: { day: 5, phase: 'morning' },
    finance: { cashCents: 100, debtCents: 0 },
    alerts: [],
    deadlines: [],
    workOrders: [],
    opportunities: [],
    desks: { lender: { openBreaches } },
  } as unknown as TurnContext;
}

describe('covenant breach delta', () => {
  test('captures open breaches on the snapshot', () => {
    const snapshot = snapshotFromContext(context(2), 0);
    expect(snapshot?.openBreaches).toBe(2);
  });

  test('reports a new breach and a cleared breach in the recap lines', () => {
    const before = snapshotFromContext(context(1), 0);
    const after = snapshotFromContext(context(2), 0);
    const up = computeFarmDelta(before, after);
    expect(up.changed).toBe(true);
    expect(up.breachDelta).toBe(1);
    expect(describeFarmDelta(up)).toContain('Covenant: 1 new breach');

    const down = computeFarmDelta(after, before);
    expect(down.breachDelta).toBe(-1);
    expect(describeFarmDelta(down)).toContain('Covenant: 1 breach cleared');
  });
});
