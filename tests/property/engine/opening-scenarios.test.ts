/** Seed-varied opening scenario pack (A2-03). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { endPhase, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  buildOpeningState,
  CANONICAL_OPENING_ID,
  listOpeningScenarios,
  loadOpeningScenario,
  SEED_VARIED_OPENINGS,
} from '../../../src/farmbench/engine/state/opening-scenarios.ts';

const catalog = await loadCatalogBundle();

// @lat: [[property-engine#Engine property tests#seed-varied opening scenario pack (A2-03)]]
describe('seed-varied opening scenario pack (A2-03)', () => {
  test('the canonical standard opening is byte-for-byte the fixed opening', () => {
    const standard = buildOpeningState(catalog, CANONICAL_OPENING_ID);
    expect(stateHash(standard)).toBe(stateHash(buildStartingState(catalog)));
    expect(buildOpeningState(catalog)).toEqual(buildStartingState(catalog));
    expect(
      listOpeningScenarios().find(
        (scenario) => scenario.id === CANONICAL_OPENING_ID,
      )?.seed,
    ).toBe('');
  });

  test('each variant is deterministic, valid and distinct from the standard', () => {
    const standardHash = stateHash(buildStartingState(catalog));
    const hashes = new Set<string>([standardHash]);
    for (const scenario of SEED_VARIED_OPENINGS) {
      const first = buildOpeningState(catalog, scenario.id);
      const second = buildOpeningState(catalog, scenario.id);
      expect(stateHash(first)).toBe(stateHash(second));
      assertStateInvariants(first);
      if (scenario.id === CANONICAL_OPENING_ID) {
        expect(stateHash(first)).toBe(standardHash);
      } else {
        expect(stateHash(first)).not.toBe(standardHash);
        hashes.add(stateHash(first));
      }
    }
    expect(hashes.size).toBe(SEED_VARIED_OPENINGS.length);
  });

  test('variants stay deterministic across ticks and diverge from standard', () => {
    const standard = {
      seed: 'opening-replay',
      catalogHash: catalog.hash,
      catalog,
      state: buildOpeningState(catalog, CANONICAL_OPENING_ID),
    };
    let standardRun = standard;
    for (let index = 0; index < 8; index += 1) {
      standardRun = endPhase(standardRun);
    }
    let variantRun = {
      ...standard,
      state: buildOpeningState(catalog, 'seed-varied-a'),
    };
    let replay = variantRun;
    for (let index = 0; index < 8; index += 1) {
      variantRun = endPhase(variantRun);
      replay = endPhase(replay);
    }
    expect(stateHash(variantRun.state)).toBe(stateHash(replay.state));
    expect(stateHash(variantRun.state)).not.toBe(stateHash(standardRun.state));
  });

  test('rejects an unknown opening id', () => {
    expect(() => loadOpeningScenario('missing-opening')).toThrow(
      /unknown opening scenario/,
    );
    expect(() => buildOpeningState(catalog, 'missing-opening')).toThrow(
      /unknown opening scenario/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CANONICAL_OPENING_ID).not.toBeAny();
expectTypeOf(SEED_VARIED_OPENINGS).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildOpeningState).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(listOpeningScenarios).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(loadOpeningScenario).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
