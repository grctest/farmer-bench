/** Round-298 agent-2 sweep: pagination flags an invalid or out-of-range cursor reset. */
import { describe, expect, test } from 'bun:test';
import { paginate } from '../../farmbench/engine/zone-observability.ts';

describe('pagination cursor reset', () => {
  test('flags a reset when the cursor is invalid or out of range', () => {
    const bad = paginate([1, 2, 3, 4], -1, 2);
    expect(bad.cursorReset).toBe(true);
    expect(bad.rows).toEqual([1, 2]);
    const beyond = paginate([1, 2, 3], 10, 2);
    expect(beyond.cursorReset).toBe(true);
  });

  test('leaves a valid cursor unflagged', () => {
    const ok = paginate([1, 2, 3], 1, 2);
    expect(ok.cursorReset).toBeUndefined();
    expect(ok.rows).toEqual([2, 3]);
  });
});
