/** Round-349c agent-2 sweep: the farm delta carries debt, NAV and work-order ids. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  computeFarmDelta,
  snapshotFromContext,
} from '../src/game/feedback.ts';

function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 3, phase: 'morning' },
    finance: {
      cashCents: 100_000,
      debtCents: 50_000,
      operatingLineCents: 0,
      navCents: 900_000,
    },
    alerts: [],
    deadlines: [],
    workOrders: [{ id: 'WO-1' }],
    ...overrides,
  } as unknown as TurnContext;
}

describe('farm delta finance and work orders', () => {
  test('snapshots debt, NAV and work-order ids', () => {
    const snapshot = snapshotFromContext(context(), 0);
    expect(snapshot?.debtCents).toBe(50_000);
    expect(snapshot?.navCents).toBe(900_000);
    expect(snapshot?.workOrderIds).toEqual(['WO-1']);
  });

  test('reports debt and NAV movement and the changed work orders', () => {
    const before = snapshotFromContext(context(), 0);
    const after = snapshotFromContext(
      context({
        finance: {
          cashCents: 100_000,
          debtCents: 40_000,
          operatingLineCents: 0,
          navCents: 930_000,
        },
        workOrders: [{ id: 'WO-2' }],
      }),
      0,
    );
    const delta = computeFarmDelta(before, after);
    expect(delta.debtDeltaCents).toBe(-10_000);
    expect(delta.navDeltaCents).toBe(30_000);
    expect(delta.newWorkOrderIds).toEqual(['WO-2']);
    expect(delta.clearedWorkOrderIds).toEqual(['WO-1']);
  });

  test('stays quiet when debt, NAV and work orders are unchanged', () => {
    const before = snapshotFromContext(context(), 0);
    const after = snapshotFromContext(context(), 0);
    const delta = computeFarmDelta(before, after);
    expect(delta.navDeltaCents).toBe(0);
    expect(delta.newWorkOrderIds).toBeUndefined();
    expect(delta.changed).toBe(false);
  });
});
