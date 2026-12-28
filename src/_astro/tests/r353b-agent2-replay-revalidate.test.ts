/** Round-353b agent-2 sweep: invalidateAll revalidates the replay store and a replay refresh exists. */
import { describe, expect, test } from 'bun:test';
import {
  $replay,
  invalidateAll,
  refreshReplay,
} from '../src/api/queries.ts';

describe('replay cache revalidation', () => {
  test('invalidateAll revalidates $replay and refreshReplay refreshes it alone', () => {
    const original = $replay.revalidate;
    let calls = 0;
    $replay.revalidate = (() => {
      calls += 1;
    }) as typeof original;
    try {
      invalidateAll();
      expect(calls).toBe(1);
      refreshReplay();
      expect(calls).toBe(2);
    } finally {
      $replay.revalidate = original;
    }
  });
});
