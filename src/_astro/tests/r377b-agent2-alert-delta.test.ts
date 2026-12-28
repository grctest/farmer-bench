/** Round-377b agent-2 sweep: the farm delta carries alert source/severity and lists new/cleared alerts. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { harnessContext } from '../src/dev/dialog-context.ts';
import {
  computeFarmDelta,
  describeFarmDelta,
  snapshotFromContext,
} from '../src/game/feedback.ts';

describe('farm delta alerts', () => {
  test('carries source and severity and names new and cleared alerts', () => {
    const base = harnessContext();
    const beforeCtx = {
      ...base,
      alerts: [
        { id: 'al-1', kind: 'finance', message: 'Overdue', severity: 'high' },
      ],
    } as unknown as TurnContext;
    const afterCtx = {
      ...base,
      alerts: [
        { id: 'al-2', kind: 'event', message: 'Spray window', severity: 'critical' },
      ],
    } as unknown as TurnContext;
    const delta = computeFarmDelta(
      snapshotFromContext(beforeCtx, 0),
      snapshotFromContext(afterCtx, 0),
    );
    expect(delta.newAlerts?.[0]).toEqual({
      id: 'al-2',
      reason: 'event',
      source: 'event',
      severity: 'critical',
    });
    expect(delta.clearedAlerts?.[0]).toEqual({
      id: 'al-1',
      reason: 'finance',
      source: 'finance',
      severity: 'high',
    });
    const lines = describeFarmDelta(delta);
    expect(lines.some((line) => line.includes('New alert: al-2 (event critical)'))).toBe(true);
    expect(lines.some((line) => line.includes('Cleared alert: al-1 (finance high)'))).toBe(true);
  });
});
