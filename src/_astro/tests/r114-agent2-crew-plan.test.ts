/** Round-114 agent-2 sweep: resignation risk coverage gap. */
import { describe, expect, test } from 'bun:test';
import { coverageGaps } from '../src/game/crew-plan.ts';

describe('crew resignation risk gap', () => {
  test('flags a worker at or above the resignation-risk threshold', () => {
    const gaps = coverageGaps([
      { workerId: 'W-1', name: 'Worker 1', resignationRisk: 0.85 },
    ]);
    const gap = gaps.find((entry) => entry.reason === 'resignation-risk');
    expect(gap?.detail).toContain('resignation risk 85%');
  });

  test('ignores a below-threshold resignation risk', () => {
    const gaps = coverageGaps([
      { workerId: 'W-2', name: 'Worker 2', resignationRisk: 0.2 },
    ]);
    expect(gaps.some((entry) => entry.reason === 'resignation-risk')).toBe(
      false,
    );
  });
});
