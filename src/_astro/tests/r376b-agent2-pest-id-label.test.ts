/** Round-376b agent-2 sweep: pest ids read as player words instead of raw snake_case. */
import { describe, expect, test } from 'bun:test';
import { pestIdLabel } from '../src/game/pest-plan.ts';

describe('pest id label', () => {
  test('humanises snake_case ids', () => {
    expect(pestIdLabel('beneficial_release')).toBe('Beneficial Release');
    expect(pestIdLabel('aphid')).toBe('Aphid');
    expect(pestIdLabel('')).toBe('');
  });
});
