/** Round-377 agent-2 sweep: the worker wizard previews fatigue before-to-after and rested alternatives. */
import { describe, expect, test } from 'bun:test';
import { alternativeWorkers, fatigueAfterHours } from '../src/game/worker-plan.ts';

describe('worker fatigue preview', () => {
  test('fatigue gain matches the engine eight-hour threshold', () => {
    expect(fatigueAfterHours(10, 4)).toBe(10);
    expect(fatigueAfterHours(10, 12)).toBe(30);
    expect(fatigueAfterHours(95, 12)).toBe(100);
  });

  test('alternatives list the rested workers first and skip the chosen one', () => {
    const workers = [
      { id: 'a', name: 'Ana', wageCentsPerHour: 1, fatigue: 80, flags: [] },
      { id: 'b', name: 'Ben', wageCentsPerHour: 1, fatigue: 5, flags: [] },
      { id: 'c', name: 'Cal', wageCentsPerHour: 1, fatigue: 20, flags: [] },
    ];
    expect(alternativeWorkers(workers, 'a').map((entry) => entry.id)).toEqual([
      'b',
      'c',
    ]);
  });
});
