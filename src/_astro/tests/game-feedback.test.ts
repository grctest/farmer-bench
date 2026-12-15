import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  computeFarmDelta,
  describeFarmDelta,
  snapshotFromContext,
} from '../src/game/feedback.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#game-feedback]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 3, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    alerts: [{}],
    deadlines: [{}, {}],
    ...overrides,
  } as unknown as TurnContext;
}

describe('farm feedback', () => {
  test('detects cash, message, alert, and clock changes', () => {
    const before = snapshotFromContext(context(), 2);
    const after = snapshotFromContext(
      context({
        session: { day: 3, phase: 'afternoon' },
        finance: { cashCents: 104_000, debtCents: 0, operatingLineCents: 0 },
        alerts: [{}, {}],
        deadlines: [{}],
      }),
      4,
    );
    const delta = computeFarmDelta(before, after);
    expect(delta.changed).toBe(true);
    expect(delta.cashDeltaCents).toBe(4_000);
    expect(delta.newMessages).toBe(2);
    expect(delta.alertDelta).toBe(1);
    expect(delta.deadlineDelta).toBe(-1);
    expect(delta.phaseChanged).toBe(true);
  });

  test('reports no change for identical snapshots', () => {
    const snapshot = snapshotFromContext(context(), 2);
    expect(computeFarmDelta(snapshot, snapshot).changed).toBe(false);
  });

  test('handles a missing side', () => {
    expect(computeFarmDelta(undefined, undefined).changed).toBe(false);
  });

  test('describes a delta in plain language', () => {
    const lines = describeFarmDelta({
      changed: true,
      cashDeltaCents: -2_500,
      newMessages: 1,
      alertDelta: 2,
      deadlineDelta: -1,
      dayChanged: false,
      phaseChanged: true,
    });
    expect(lines).toContain('Cash -$25.00');
    expect(lines).toContain('1 new message');
    expect(lines).toContain('2 more alerts');
    expect(lines).toContain('1 deadline cleared');
  });
});
