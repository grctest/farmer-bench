/** Round-356b agent-2 sweep: the farm delta carries opened and expired opportunities. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  computeFarmDelta,
  describeFarmDelta,
  snapshotFromContext,
} from '../src/game/feedback.ts';

function context(ids: readonly string[]): TurnContext {
  return {
    session: { day: 5, phase: 'morning' },
    finance: { cashCents: 100, debtCents: 0 },
    alerts: [],
    deadlines: [],
    workOrders: [],
    opportunities: ids.map((id) => ({ id, label: id })),
  } as unknown as TurnContext;
}

describe('opportunity delta', () => {
  test('records the opportunity ids present on a snapshot', () => {
    const snapshot = snapshotFromContext(context(['O-1', 'O-2']), 0);
    expect(snapshot?.opportunityIds).toEqual(['O-1', 'O-2']);
  });

  test('reports opened and expired opportunities and a changed delta', () => {
    const before = snapshotFromContext(context(['O-1', 'O-2']), 0);
    const after = snapshotFromContext(context(['O-2', 'O-3']), 0);
    const delta = computeFarmDelta(before, after);
    expect(delta.changed).toBe(true);
    expect(delta.newOpportunityIds).toEqual(['O-3']);
    expect(delta.clearedOpportunityIds).toEqual(['O-1']);
    const lines = describeFarmDelta(delta);
    expect(lines).toContain('1 opportunity opened: O-3');
    expect(lines).toContain('1 opportunity expired: O-1');
  });
});
