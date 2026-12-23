/** Rain inside the rainfast window reaches the spray efficacy. */
import { describe, expect, test } from 'bun:test';
import { sprayCoverageEfficacy } from '../../../src/farmbench/engine/crop-interventions.ts';

// @lat: [[unit-engine#Engine unit tests#spray wash-off wiring]]
describe('spray wash-off reaches efficacy', () => {
  test('rain inside the rainfast window reduces coverage efficacy', () => {
    const base = {
      baseEfficacy: 1,
      setupFactor: 1,
      driftFactor: 1,
      scoutingFactor: 1,
      subLabelFactor: 1,
    };
    const dry = sprayCoverageEfficacy(base);
    const wet = sprayCoverageEfficacy({ ...base, washoffFactor: 0.2 });
    expect(wet).toBeLessThan(dry);
  });
});
