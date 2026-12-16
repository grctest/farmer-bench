/** Named Plan 21 scenario families map to shipped configuration packs. */
import { describe, expect, test } from 'bun:test';
import {
  assertScenarioFamilies,
  loadScenario,
  SCENARIO_FAMILIES,
  scenarioFamily,
} from '../../../src/farmbench/runner/scenario-library.ts';

// @lat: [[unit-runner#Runner unit tests#scenario-families]]
describe('named scenario families', () => {
  test('all 26 Plan 21 families resolve to shipped scenarios', () => {
    expect(SCENARIO_FAMILIES.length).toBe(26);
    expect(() => assertScenarioFamilies()).not.toThrow();
    for (const family of SCENARIO_FAMILIES) {
      expect(family.scenarioIds.length).toBeGreaterThan(0);
      for (const id of family.scenarioIds) {
        expect(() => loadScenario(id)).not.toThrow();
      }
    }
  });

  test('families are unique and cover weather, market, operational and composite', () => {
    const ids = SCENARIO_FAMILIES.map((family) => family.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const prefix of ['S-W', 'S-M', 'S-O', 'S-C']) {
      expect(ids.some((id) => id.startsWith(prefix))).toBe(true);
    }
    expect(scenarioFamily('S-W1')?.title).toBe('Wet spring');
  });
});
