/** Round-143 agent-2 sweep: drydownSeriesOf parses the published drydown. */
import { describe, expect, test } from 'bun:test';
import { drydownSeriesOf } from '../src/game/crop-plan.ts';

describe('drydownSeriesOf', () => {
  test('reads today moisture, equilibrium, safe band and the series', () => {
    const drydown = drydownSeriesOf({
      explain: {
        drydown: {
          todayMoisturePct: 24,
          equilibriumPct: 17.4,
          drydownPctPerDay: 0.65,
          safeStorageMinPct: 13,
          safeStorageMaxPct: 15,
          series: [
            { dayOffset: 0, moisturePct: 24 },
            { dayOffset: 1, moisturePct: 23.35 },
          ],
        },
      },
    });
    expect(drydown?.todayMoisturePct).toBe(24);
    expect(drydown?.equilibriumPct).toBe(17.4);
    expect(drydown?.drydownPctPerDay).toBe(0.65);
    expect(drydown?.safeStorageMaxPct).toBe(15);
    expect(drydown?.series).toHaveLength(2);
  });

  test('returns undefined without a published drydown block', () => {
    expect(drydownSeriesOf({})).toBeUndefined();
  });
});
