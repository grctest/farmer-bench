/** Round-347f agent-2 sweep: the boundary receipt prints the requested vs clamped sleep days. */
import { describe, expect, test } from 'bun:test';
import { boundaryReceiptLines } from '../src/components/game/day-clock.tsx';

describe('sleep boundary receipt', () => {
  test('names both the request and the clamped days when the horizon pinned it', () => {
    const lines = boundaryReceiptLines(undefined, undefined, {
      requestedDays: 10,
      days: 1,
      pinned: true,
    });
    expect(lines[0]).toContain('Sleep requested 10 days');
    expect(lines[0]).toContain('clamped to 1 day');
    expect(lines[0]).toContain('season horizon');
  });

  test('prints the slept days when no clamp applied', () => {
    const lines = boundaryReceiptLines(undefined, undefined, {
      requestedDays: 3,
      days: 3,
      pinned: false,
    });
    expect(lines[0]).toContain('Slept 3 days');
  });

  test('leaves the receipt without a sleep line when none was requested', () => {
    expect(boundaryReceiptLines(undefined, undefined)).toEqual([]);
  });
});
