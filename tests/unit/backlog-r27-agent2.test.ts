/** Round-27 engine projections: per-domain state invariant verdicts. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  stateInvariantVerdicts,
  stateUniquenessChecks,
} from '../../src/farmbench/engine/state/invariants.ts';

const catalog = await loadCatalogBundle();

describe('state invariant verdicts', () => {
  test('returns one pass/fail row per invariant domain for the starter state', () => {
    const state = buildStartingState(catalog);
    const verdicts = stateInvariantVerdicts(state);
    expect(verdicts.length).toBeGreaterThan(50);
    expect(verdicts.find((verdict) => verdict.domain === 'clock')?.ok).toBe(
      true,
    );
    expect(verdicts.every((verdict) => verdict.ok)).toBe(true);
  });
});

test('reports per-collection uniqueness counts for the starter state', () => {
  const state = buildStartingState(catalog);
  const checks = stateUniquenessChecks(state);
  expect(checks.length).toBeGreaterThanOrEqual(14);
  expect(checks.every((check) => check.unique)).toBe(true);
  const herd = checks.find((check) => check.collection === 'herd');
  expect(herd?.count).toBe(state.livestock.length);
});
