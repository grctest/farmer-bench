import { describe, expect, test } from 'bun:test';
import { orderAlerts } from '../src/game/alert-order.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#alert-order]]
describe('alert order', () => {
  test('puts critical work first without losing the engine order inside a band', () => {
    const ordered = orderAlerts([
      { id: 'a', kind: 'event', severity: 'low', message: 'a' },
      { id: 'b', kind: 'event', severity: 'critical', message: 'b' },
      { id: 'c', kind: 'event', message: 'c' },
      { id: 'd', kind: 'event', severity: 'high', message: 'd' },
    ]);
    expect(
      ordered.map((entry) => (entry as { id: string }).id),
    ).toEqual(['b', 'd', 'a', 'c']);
  });

  test('keeps one row per event identity', () => {
    const ordered = orderAlerts([
      { id: 'x', kind: 'event', message: 'first' },
      { id: 'x', kind: 'event', message: 'duplicate' },
      { id: 'x', kind: 'finance', message: 'different kind' },
    ]);
    expect(ordered).toHaveLength(2);
    expect((ordered[0] as { message: string }).message).toBe('first');
  });

  test('falls back to the message when no id is published', () => {
    const ordered = orderAlerts([
      { message: 'same' },
      { message: 'same' },
      { message: 'other' },
    ]);
    expect(ordered).toHaveLength(2);
  });
});
