/** Final engine acceptance: one owner-availability decision for work and income. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  isOwnerAvailableForWork,
  ownerAvailableFromState,
} from '../../../src/farmbench/engine/owner-health.ts';
import {
  createOwnerLifecycle,
  recordOwnerDeath,
  recordOwnerIllness,
  retireOwner,
} from '../../../src/farmbench/engine/owner-lifecycle.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createOwnerInjurySeam,
  isOwnerUnavailable,
} from '../../../src/farmbench/engine/wellbeing-system.ts';

const catalog = await loadCatalogBundle();

describe('finaleng owner availability predicate', () => {
  test('a healthy active owner with no seams stays available', () => {
    expect(isOwnerAvailableForWork(undefined, undefined)).toBe(true);
    expect(isOwnerAvailableForWork(undefined, createOwnerLifecycle())).toBe(
      true,
    );
    expect(isOwnerUnavailable(undefined, createOwnerLifecycle())).toBe(false);
    const state = buildStartingState(catalog);
    expect(ownerAvailableFromState(state)).toBe(true);
  });

  test('real illness, injury, retirement and death block work', () => {
    const ill = recordOwnerIllness({
      severityPct: 75,
      days: 30,
      current: createOwnerLifecycle(),
    });
    expect(isOwnerAvailableForWork(undefined, ill)).toBe(false);
    expect(isOwnerUnavailable(undefined, ill)).toBe(true);
    expect(
      isOwnerAvailableForWork(
        createOwnerInjurySeam({ unavailable: true }),
        createOwnerLifecycle(),
      ),
    ).toBe(false);
    expect(
      isOwnerAvailableForWork(
        undefined,
        retireOwner({ day: 120, current: createOwnerLifecycle() }),
      ),
    ).toBe(false);
    expect(
      isOwnerAvailableForWork(
        undefined,
        recordOwnerDeath({
          day: 200,
          yearIndex: 1,
          current: createOwnerLifecycle(),
        }),
      ),
    ).toBe(false);
  });

  test('cleared illness and recovered injury restore availability', () => {
    expect(
      isOwnerAvailableForWork(undefined, {
        status: 'ill',
        illnessDaysRemaining: 0,
        landlordMode: false,
      }),
    ).toBe(true);
    const recoveredInjury = {
      ...createOwnerInjurySeam({ unavailable: true }),
      recoveryDaysRemaining: 0,
    };
    expect(
      isOwnerAvailableForWork(recoveredInjury, createOwnerLifecycle()),
    ).toBe(true);
    const state: FarmState = {
      ...buildStartingState(catalog),
      extendedSystems: {
        ...buildStartingState(catalog).extendedSystems,
        ownerLifecycle: recordOwnerIllness({
          severityPct: 60,
          days: 14,
          current: createOwnerLifecycle(),
        }),
      },
    };
    expect(ownerAvailableFromState(state)).toBe(false);
  });
});
