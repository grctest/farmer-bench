/** Round-146 agent-2 sweep: cropGuide reads the published yield ceiling. */
import { describe, expect, test } from 'bun:test';
import { cropGuide } from '../src/game/crop-plan.ts';

describe('crop guide yield ceiling', () => {
  test('reads the ceiling quantity and unit', () => {
    const guide = cropGuide({
      cropId: 'corn',
      yieldCeiling: { quantity: 240, unit: 'bu/ac' },
    });
    expect(guide.yieldCeiling).toEqual({ quantity: 240, unit: 'bu/ac' });
  });

  test('omits the ceiling when not published', () => {
    expect(cropGuide({ cropId: 'corn' }).yieldCeiling).toBeUndefined();
  });
});
