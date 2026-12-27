/** Round-106 agent-2 sweep: harvestReadiness surfaces barley DON risk. */
import { describe, expect, test } from 'bun:test';
import { harvestReadiness } from '../src/game/crop-plan.ts';

describe('harvest readiness DON risk', () => {
  test('reads donRiskPct and adds a reason', () => {
    const readiness = harvestReadiness({
      explain: { donRiskPct: 60 },
      crop: { stage: 'mature' },
      gddFraction: 1,
    });
    expect(readiness.donRiskPct).toBe(60);
    expect(readiness.reasons.join(' ')).toContain('Fusarium/DON risk 60%');
  });

  test('omits the DON readout when the crop publishes none', () => {
    const readiness = harvestReadiness({ crop: { stage: 'mature' } });
    expect(readiness.donRiskPct).toBeUndefined();
  });
});
