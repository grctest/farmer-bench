/** Final engine acceptance: persona counterfactual lenses are registered and priced. */
import { describe, expect, test } from 'bun:test';
import {
  lensCounterfactualSpec,
  V6_PERSONA_LENS_IDS,
  V6_PERSONA_LENSES,
} from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
const NEW_LENS_IDS = [
  'v6-paid-weather-service-farmer',
  'v6-veterinarian-farmer',
  'v6-weed-seedbank-care-farmer',
  'v6-herbicide-carryover-care-farmer',
  'v6-spray-resistance-care-farmer',
] as const;

describe('finaleng counterfactual lens count', () => {
  test('the registry carries twenty-four unique persona lenses', () => {
    expect(V6_PERSONA_LENSES).toHaveLength(24);
    expect(V6_PERSONA_LENS_IDS).toHaveLength(24);
    expect(new Set(V6_PERSONA_LENS_IDS).size).toBe(24);
    for (const lens of V6_PERSONA_LENSES) {
      expect(V6_PERSONA_LENS_IDS).toContain(lens.id);
    }
  });

  test('all five new advisory lenses are registered with priced proxy seams', () => {
    for (const id of NEW_LENS_IDS) {
      const spec = lensCounterfactualSpec(id);
      expect(spec.id, id).toBe(id);
      expect(spec.proxy, id).toBe(true);
      expect(spec.seam.length, id).toBeGreaterThan(0);
      expect(
        V6_PERSONA_LENSES.some((lens) => lens.id === id),
        id,
      ).toBe(true);
    }
  });
});
