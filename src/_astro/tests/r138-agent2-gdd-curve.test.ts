/** Round-138 agent-2 sweep: gddCurveOf reads the published demand curve. */
import { describe, expect, test } from 'bun:test';
import { gddCurveOf } from '../src/game/crop-plan.ts';

describe('gddCurveOf', () => {
  test('reads the target, accrual, daily demand and stage thresholds', () => {
    const curve = gddCurveOf({
      gddCurve: {
        targetGdd: 1425,
        accruedGdd: 300,
        dailyDemandGdd: 12,
        currentStage: 'vegetative',
        stages: [
          { stage: 'vegetative', fraction: 0.15, gdd: 213.8 },
          { stage: 'flowering', fraction: 0.5, gdd: 712.5 },
        ],
      },
    });
    expect(curve?.targetGdd).toBe(1425);
    expect(curve?.accruedGdd).toBe(300);
    expect(curve?.dailyDemandGdd).toBe(12);
    expect(curve?.stages).toHaveLength(2);
    expect(curve?.stages[1]?.gdd).toBe(712.5);
  });

  test('returns undefined without a published curve', () => {
    expect(gddCurveOf({})).toBeUndefined();
  });
});
