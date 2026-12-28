/** Round-377g agent-2 sweep: fatigue thresholds are stated beside the band on the worker wizard. */
import { describe, expect, test } from 'bun:test';
import { fatigueBand } from '../src/game/crew-plan.ts';
import { taskWageEstimate } from '../src/game/worker-plan.ts';

describe('fatigue scale explanation', () => {
  test('explains the band thresholds in the worker task warning', () => {
    const estimate = taskWageEstimate(
      {
        id: 'w1',
        name: 'Ana',
        wageCentsPerHour: 2000,
        fatigue: 72,
        flags: [],
      },
      4,
    );
    expect(fatigueBand(72)).toBe('Tired');
    expect(
      estimate.warnings.some(
        (warning) =>
          warning.includes('Tired') &&
          warning.includes('Tired at 50%') &&
          warning.includes('Overloaded at 80%'),
      ),
    ).toBe(true);
  });
});
