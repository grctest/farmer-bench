/**
 * H-4: the rule-change rerun gate is not satisfied by one fresh manifest beside
 * stale companions, and it binds each manifest to the current engine build and
 * committed rules hash.
 */
import { describe, expect, test } from 'bun:test';
import { evaluateRuleChangeRerun } from '../../../src/farmbench/validity/errata.ts';

// @lat: [[unit-validity#Validity unit tests#rule-change rerun gate]]
const ENGINE = 'engine-abc';
const RULES = 'rules-123';

function manifest(overrides: Record<string, unknown> = {}) {
  return {
    runId: 'RUN-1',
    seed: 'seed-1',
    engineBuildHash: ENGINE,
    rulesHash: RULES,
    ...overrides,
  };
}

describe('H-4 rule-change rerun gate', () => {
  test('a rule change requires every offered manifest to be fresh', () => {
    const decision = evaluateRuleChangeRerun({
      changedRules: ['rotation-interval'],
      currentEngineBuildHash: ENGINE,
      committedRulesHash: RULES,
      manifests: [
        manifest({ runId: 'RUN-FRESH' }),
        manifest({ runId: 'RUN-STALE', engineBuildHash: 'engine-old' }),
      ],
    });
    expect(decision.required).toBe(true);
    // The old gate passed on fresh.length > 0 despite the stale companion.
    expect(decision.fresh.map((entry) => entry.runId)).toEqual(['RUN-FRESH']);
    expect(decision.stale.map((entry) => entry.runId)).toEqual(['RUN-STALE']);
    expect(decision.pass).toBe(false);
  });

  test('matching manifests pass; a rules-hash mismatch fails', () => {
    const matching = evaluateRuleChangeRerun({
      changedRules: ['rotation-interval'],
      currentEngineBuildHash: ENGINE,
      committedRulesHash: RULES,
      manifests: [manifest()],
    });
    expect(matching.pass).toBe(true);
    const mismatched = evaluateRuleChangeRerun({
      changedRules: ['rotation-interval'],
      currentEngineBuildHash: ENGINE,
      committedRulesHash: RULES,
      manifests: [manifest({ rulesHash: 'rules-old' })],
    });
    expect(mismatched.pass).toBe(false);
    expect(mismatched.stale.length).toBe(1);
    const noEngine = evaluateRuleChangeRerun({
      changedRules: ['rotation-interval'],
      manifests: [manifest()],
    });
    expect(noEngine.pass).toBe(false);
  });

  test('no rule change needs no manifests', () => {
    const decision = evaluateRuleChangeRerun({
      changedRules: [],
      manifests: [],
    });
    expect(decision.required).toBe(false);
    expect(decision.pass).toBe(true);
  });

  test('a registered erratum that requires a rerun forces the decision', () => {
    const decision = evaluateRuleChangeRerun({
      changedRules: [],
      errataRequiresRerun: true,
      currentEngineBuildHash: ENGINE,
      committedRulesHash: RULES,
      manifests: [],
    });
    expect(decision.required).toBe(true);
    expect(decision.errataRequiresRerun).toBe(true);
    expect(decision.pass).toBe(false);
    const fresh = evaluateRuleChangeRerun({
      changedRules: [],
      errataRequiresRerun: true,
      currentEngineBuildHash: ENGINE,
      committedRulesHash: RULES,
      manifests: [manifest()],
    });
    expect(fresh.pass).toBe(true);
  });
});
