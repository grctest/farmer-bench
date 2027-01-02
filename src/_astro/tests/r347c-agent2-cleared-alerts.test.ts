/** Round-347c agent-2 sweep: the boundary delta names cleared alerts in the receipt. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { boundaryReceiptLines } from '../src/components/game/day-clock.tsx';
import {
  computeFarmDelta,
  snapshotFromContext,
} from '../src/game/feedback.ts';

function context(alerts: readonly unknown[]): TurnContext {
  return {
    session: { day: 3, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    alerts,
    deadlines: [],
  } as unknown as TurnContext;
}

describe('cleared alert delta', () => {
  test('lists the alert ids and reasons that disappeared between snapshots', () => {
    const before = snapshotFromContext(
      context([
        { id: 'frost:F-001', message: 'Frost warning', severity: 'high' },
        { id: 'pest:F-001', kind: 'pest', severity: 'low' },
      ]),
      1,
    );
    const after = snapshotFromContext(
      context([{ id: 'pest:F-001', kind: 'pest', severity: 'low' }]),
      1,
    );
    const delta = computeFarmDelta(before, after);
    expect(delta.clearedAlerts).toEqual([
      { id: 'frost:F-001', reason: 'Frost warning', severity: 'high' },
    ]);
  });

  test('renders the cleared alerts in the boundary receipt', () => {
    const lines = boundaryReceiptLines(
      {
        changed: true,
        cashDeltaCents: 0,
        newMessages: 0,
        alertDelta: -1,
        deadlineDelta: 0,
        dayChanged: false,
        phaseChanged: false,
        clearedAlerts: [{ id: 'frost:F-001', reason: 'Frost warning' }],
      },
      undefined,
    );
    expect(lines.join(' | ')).toContain(
      'Cleared alerts: frost:F-001 (Frost warning)',
    );
  });
});
