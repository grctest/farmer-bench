/** Named Plan 21 scenario families map to shipped configuration packs. */
import { describe, expect, test } from 'bun:test';
import {
  assertScenarioFamilies,
  assertScenarioLibrary,
  FORBIDDEN_RULE_FIELDS,
  loadScenario,
  runScenario,
  SCENARIO_FAMILIES,
  SCENARIO_FIELDS,
  SCENARIOS,
  type ScenarioDef,
  scenarioFamily,
} from '../../../src/farmbench/runner/scenario-library.ts';

const BASE_SCENARIO = {
  id: 'test-scenario',
  title: 'test scenario',
  seed: 'test-seed',
  driverId: 'noop_loop',
  days: 1,
  note: 'test note',
} as const;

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

  test('scenario allowlists are exported and forbid rule fields first', () => {
    expect(SCENARIO_FIELDS.has('oracleForecast')).toBe(true);
    expect(SCENARIO_FIELDS.has('difficulty')).toBe(true);
    for (const key of [
      'rules',
      'ruleset',
      'scoring',
      'scoringFormula',
      'toolSemantics',
      'errorCodes',
      'mechanics',
    ]) {
      expect(FORBIDDEN_RULE_FIELDS.has(key)).toBe(true);
    }
    expect(() =>
      assertScenarioLibrary([{ ...BASE_SCENARIO, mechanics: {} } as never]),
    ).toThrow('may not change rules or scoring (mechanics)');
    expect(() =>
      assertScenarioLibrary([{ ...BASE_SCENARIO, unexpected: true } as never]),
    ).toThrow('unknown field unexpected');
  });

  test('runScenario validates the library before executing', async () => {
    const scenarios = SCENARIOS as unknown as ScenarioDef[];
    scenarios.push({
      ...BASE_SCENARIO,
      id: 'malformed-runtime',
      rules: {},
    } as never);
    try {
      await expect(runScenario('malformed-runtime')).rejects.toThrow(
        'may not change rules or scoring (rules)',
      );
    } finally {
      const index = scenarios.findIndex(
        (scenario) => scenario.id === 'malformed-runtime',
      );
      if (index >= 0) scenarios.splice(index, 1);
    }
  });
});
