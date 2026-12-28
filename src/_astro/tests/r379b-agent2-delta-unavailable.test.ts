/** Round-379b agent-2 sweep: a missing snapshot makes the farm delta say it is unavailable. */
import { describe, expect, test } from 'bun:test';
import { computeFarmDelta, describeFarmDelta } from '../src/game/feedback.ts';

describe('farm delta unavailable state', () => {
  test('flags unavailable and says so instead of an empty delta', () => {
    const delta = computeFarmDelta(undefined, undefined);
    expect(delta.unavailable).toBe(true);
    expect(delta.changed).toBe(false);
    const lines = describeFarmDelta(delta);
    expect(lines[0]).toContain('Delta unavailable');
  });
});
