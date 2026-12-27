/** Round-49: canopy susceptibility shares published per stand stage. */
import { describe, expect, test } from 'bun:test';
import { canopySusceptibilityForStage } from '../../src/farmbench/engine/crop-zones.ts';

// @lat: [[unit#Unit test suite#backlog-r49-agent1]]
describe('canopy susceptibility by stage', () => {
  test('maps the stand stage to the published 0..1 share', () => {
    expect(canopySusceptibilityForStage('flowering')).toBe(1);
    expect(canopySusceptibilityForStage('vegetative')).toBe(0.65);
    expect(canopySusceptibilityForStage('planted')).toBe(0);
  });

  test('falls back to the engine default when the stage is unknown', () => {
    expect(canopySusceptibilityForStage(undefined)).toBe(0.65);
    expect(canopySusceptibilityForStage('unknown_stage')).toBe(0.65);
  });
});
