/** Pest pressure. */
import { describe, expect, test } from 'bun:test';
import {
  advancePestPressure,
  pestQuality,
} from '../../../src/farmbench/engine/pests.ts';

describe('pest pressure', () => {
  test('untreated pressure grows', () => {
    const next = advancePestPressure(
      { weeds: 0.1, insects: 0.1, disease: 0.1 },
      {
        untreatedWeedGrowth: 0.1,
        untreatedInsectGrowth: 0.1,
        untreatedDiseaseGrowth: 0.1,
        herbicideEfficacy: 0,
        insecticideEfficacy: 0,
        fungicideEfficacy: 0,
      },
    );
    expect(next.weeds).toBeCloseTo(0.2);
    expect(pestQuality(next)).toBeLessThan(1);
  });

  test('effective treatment suppresses growth', () => {
    const next = advancePestPressure(
      { weeds: 0.1, insects: 0.1, disease: 0.1 },
      {
        untreatedWeedGrowth: 0.1,
        untreatedInsectGrowth: 0.1,
        untreatedDiseaseGrowth: 0.1,
        herbicideEfficacy: 1,
        insecticideEfficacy: 1,
        fungicideEfficacy: 1,
      },
    );
    expect(next.weeds).toBe(0.1);
  });
});
