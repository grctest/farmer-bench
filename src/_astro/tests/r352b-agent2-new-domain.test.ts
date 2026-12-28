/** Round-352b agent-2 sweep: the farm delta names a newly activated enterprise domain. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  computeFarmDelta,
  describeFarmDelta,
  snapshotFromContext,
} from '../src/game/feedback.ts';

function context(domains?: readonly string[]): TurnContext {
  return {
    session: { day: 3, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    alerts: [],
    deadlines: [],
    workOrders: [],
    ...(domains === undefined ? {} : { domains }),
  } as unknown as TurnContext;
}

describe('new domain delta', () => {
  test('reports a domain activated between snapshots', () => {
    const before = snapshotFromContext(context(['crops']), 0);
    const after = snapshotFromContext(context(['crops', 'dairy']), 0);
    const delta = computeFarmDelta(before, after);
    expect(delta.newDomains).toEqual(['dairy']);
    expect(delta.changed).toBe(true);
    expect(describeFarmDelta(delta).join(' ')).toContain(
      'New domain activated: dairy',
    );
  });

  test('stays quiet when the domains did not change', () => {
    const before = snapshotFromContext(context(['crops']), 0);
    const after = snapshotFromContext(context(['crops']), 0);
    const delta = computeFarmDelta(before, after);
    expect(delta.newDomains).toBeUndefined();
    expect(delta.changed).toBe(false);
  });
});
