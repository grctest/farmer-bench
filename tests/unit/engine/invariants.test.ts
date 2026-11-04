import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';

const catalog = await loadCatalogBundle();

describe('state invariants', () => {
  test('passing fixture: starting state', () => {
    const state = buildStartingState(catalog);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('violating fixture: bad clock', () => {
    const state = buildStartingState(catalog);
    const bad = { ...state, clock: { ...state.clock, day: 400 } };
    expect(() => assertStateInvariants(bad)).toThrow();
  });

  test('violating fixture: duplicate machine', () => {
    const state = buildStartingState(catalog);
    const bad = {
      ...state,
      machinery: {
        machines: [
          ...state.machinery.machines,
          {
            ...(state.machinery
              .machines[0] as (typeof state.machinery.machines)[number]),
          },
        ],
      },
    };
    expect(() => assertStateInvariants(bad)).toThrow(/duplicate/);
  });

  test('violating fixture: negative cash', () => {
    const state = buildStartingState(catalog);
    const bad = {
      ...state,
      finance: { ...state.finance, cashCents: -1 },
    };
    expect(() => assertStateInvariants(bad)).toThrow();
  });
});
