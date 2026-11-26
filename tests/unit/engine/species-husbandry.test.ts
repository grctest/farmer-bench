/** Species-specific husbandry: chores, species gates and egg collection. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  isSpeciesChoreId,
  performSpeciesChore,
  registerSpeciesDetail,
  speciesChoreAlerts,
} from '../../../src/farmbench/engine/species-husbandry.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const HERD = 'H-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function poultry() {
  const state = base();
  const result = registerSpeciesDetail(state, HERD);
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

// @lat: [[unit-engine#Species-specific husbandry]]
describe('species-specific husbandry', () => {
  test('chore ids are a closed vocabulary', () => {
    expect(isSpeciesChoreId('collect_eggs')).toBe(true);
    expect(isSpeciesChoreId('dragon')).toBe(false);
  });

  test('registration is species-gated and cannot be duplicated', () => {
    const state = base();
    expect(registerSpeciesDetail(state, 'W-owner')).toEqual({
      ok: false,
      code: 'UNKNOWN_HERD',
    });
    const registered = poultry();
    expect(registerSpeciesDetail(registered, HERD)).toEqual({
      ok: false,
      code: 'PRECONDITION_FAILED',
    });
    expect(() => assertStateInvariants(registered)).not.toThrow();
  });

  test('poultry chores improve litter, health and egg units', () => {
    const registered = poultry();
    const state: FarmState = {
      ...registered,
      livestock: registered.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              productUnits: 24,
              poultryCycle: {
                batches: [
                  {
                    id: 'B-LAY',
                    kind: 'layers' as const,
                    phase: 'laying' as const,
                    eggsSet: 100,
                    hatched: 60,
                    birdCount: 60,
                    photoperiodHours: 14,
                  },
                ],
                incubatorCapacityEggs: 100,
                moltCount: 0,
              },
            }
          : herd,
      ),
    };
    const litter = performSpeciesChore(
      state,
      HERD,
      'manage_litter',
      state.clock,
    );
    expect(litter.ok).toBe(true);
    if (!litter.ok) throw new TypeError('litter failed');
    const eggs = performSpeciesChore(
      litter.state,
      HERD,
      'collect_eggs',
      litter.state.clock,
    );
    expect(eggs.ok).toBe(true);
    if (!eggs.ok) throw new TypeError('eggs failed');
    const herd = eggs.state.livestock.find((item) => item.id === HERD);
    expect(herd?.speciesDetail?.eggsCollectedDozens).toBeGreaterThan(0);
    expect(herd?.productUnits).toBeGreaterThan(0);
    expect(herd?.speciesDetail?.litterConditionPct).toBe(80);
    const litterAlert = speciesChoreAlerts(eggs.state).find(
      (alert) => alert.id === `species:${HERD}:manage_litter`,
    );
    expect(litterAlert).toBeUndefined();
    const again = performSpeciesChore(
      eggs.state,
      HERD,
      'collect_eggs',
      eggs.state.clock,
    );
    expect(again).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
  });

  test('incompatible species chores are refused', () => {
    const state = base();
    expect(performSpeciesChore(state, HERD, 'hoof_check', state.clock)).toEqual(
      {
        ok: false,
        code: 'WRONG_SPECIES',
      },
    );
    const sheepState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === HERD ? { ...herd, speciesId: 'sheep' } : herd,
      ),
    };
    const registered = registerSpeciesDetail(sheepState, HERD);
    expect(registered.ok).toBe(true);
    if (!registered.ok) throw new TypeError('register failed');
    const checked = performSpeciesChore(
      registered.state,
      HERD,
      'hoof_check',
      registered.state.clock,
    );
    expect(checked.ok).toBe(true);
  });

  test('due chores surface as alerts and observation', () => {
    const state = poultry();
    expect(speciesChoreAlerts(state).length).toBeGreaterThan(0);
    expect(
      buildObservation(state).alerts.some((a) =>
        a.id.startsWith(`species:${HERD}:`),
      ),
    ).toBe(true);
  });

  test('invariants reject malformed species detail', () => {
    const state = poultry();
    const invalid = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              speciesDetail: { ...herd.speciesDetail, kind: 'dragon' },
            }
          : herd,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('species tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'species-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_species_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'perform_species_chore', {
      herdId: HERD,
      choreId: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_TASK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(performSpeciesChore).not.toBeAny();
expectTypeOf(registerSpeciesDetail).not.toBeAny();
expectTypeOf(speciesChoreAlerts).not.toBeAny();
