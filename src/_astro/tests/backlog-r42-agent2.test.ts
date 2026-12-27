/** Round-42 sweep: applied wear multiplier reaches the machine's live metrics. */
import { describe, expect, test } from 'bun:test';
import { liveMetricsFor } from '../src/game/record-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r42-agent2]]
describe('machine applied wear multiplier live metric', () => {
  test('exposes appliedWearMultiplier on the machine live metrics', () => {
    const metrics = liveMetricsFor(
      { kind: 'machine', id: 'M-1' } as never,
      {
        machines: [
          {
            machineId: 'M-1',
            appliedWearMultiplier: 1.35,
          },
        ],
      } as never,
    );
    expect(
      metrics.find((metric) => metric.label === 'appliedWearMultiplier')?.value,
    ).toBe(1.35);
  });
});
