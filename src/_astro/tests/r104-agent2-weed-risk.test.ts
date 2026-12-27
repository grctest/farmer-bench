/** Round-104 agent-2 sweep: weedScreens reads the published weedRisk field. */
import { describe, expect, test } from 'bun:test';
import { weedScreens } from '../src/game/pest-plan.ts';

describe('weed screens from the weedRisk projection', () => {
  test('reads seedbank, carryover, resistance and the three-season projection', () => {
    const rows = weedScreens(
      [
        {
          id: 'F-1',
          weedStage: 'large',
          weedPressure: 0.9,
          weedRisk: {
            seedbank: 0.65,
            stage: 'large',
            carryover: 0.45,
            resistance: 0.3,
            projection: [0.65, 0.5, 0.4],
            alerts: [],
            advisory: true,
          },
        },
      ],
      [],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.persistedSeedbank).toBe(0.65);
    expect(rows[0]?.projectedSeedbank).toBe(0.4);
    expect(rows[0]?.carryover).toBe(0.45);
    expect(rows[0]?.resistance).toBe(0.3);
    expect(rows[0]?.notes).toContain('3-season projection');
  });

  test('still renders an explicit zero seedbank', () => {
    const rows = weedScreens(
      [
        {
          id: 'F-2',
          weedRisk: {
            seedbank: 0,
            stage: 'small',
            carryover: 0,
            resistance: 0,
            projection: [0, 0, 0],
          },
        },
      ],
      [],
    );
    expect(rows[0]?.persistedSeedbank).toBe(0);
    expect(rows[0]?.projectedSeedbank).toBe(0);
  });
});
