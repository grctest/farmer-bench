/** Greenhouse climate: setpoints, humidity-driven disease and IPM scouting. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceGreenhouseNight,
  enableGreenhouseClimate,
  GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS,
  GREENHOUSE_ENERGY_UNPAID_CODE,
  greenhouseAlerts,
  greenhouseDiseaseFactor,
  greenhouseFor,
  releaseGreenhouseBeneficials,
  scoutGreenhouse,
  setGreenhouseClimate,
} from '../../../src/farmbench/engine/greenhouse-climate.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  advanceProtectedNight,
  buildProtectedStructure,
  frostBufferC,
  PROTECTED_STRUCTURES,
  protectedCoverShare,
  protectedSeasonExtensionDays,
  protectedYieldFactor,
} from '../../../src/farmbench/engine/protected-cultivation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const SEED = 'greenhouse-tests';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function structured(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  return {
    ...state,
    fields: [
      {
        ...field,
        protectedStructure: {
          kind: 'greenhouse',
          installedYearIndex: 0,
          installedDay: 1,
        },
      },
      ...state.fields.slice(1),
    ],
  };
}

function enabled(state: FarmState): FarmState {
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new TypeError('no field');
  const result = enableGreenhouseClimate(state, fieldId, state.clock);
  if (!result.ok) throw new TypeError('enable failed');
  return result.state;
}

// @lat: [[crops#Greenhouse climate and IPM]]
// @lat: [[unit-engine#Greenhouse climate and IPM]]
describe('greenhouse climate and IPM', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(greenhouseFor(state, state.fields[0]?.id ?? '')).toBeUndefined();
    expect(greenhouseAlerts(state)).toHaveLength(0);
    expect(greenhouseDiseaseFactor({ humidityPct: 70 })).toBe(1);
  });

  test('enable requires a protected structure', async () => {
    const plain = await base();
    const fieldId = plain.fields[0]?.id ?? '';
    expect(enableGreenhouseClimate(plain, fieldId, plain.clock).ok).toBe(false);
    const ready = enabled(structured(plain));
    expect(greenhouseFor(ready, fieldId)?.mode).toBe('closed');
    expect(() => assertStateInvariants(ready)).not.toThrow();
  });

  test('setpoints are validated and change mode', async () => {
    const state = enabled(structured(await base()));
    const fieldId = state.fields[0]?.id ?? '';
    expect(setGreenhouseClimate(state, fieldId, 'vent', 22).ok).toBe(true);
    expect(
      greenhouseFor(
        setGreenhouseClimate(state, fieldId, 'vent', 22).state,
        fieldId,
      )?.mode,
    ).toBe('vent');
    expect(setGreenhouseClimate(state, fieldId, 'heat', 99).ok).toBe(false);
  });

  test('night pass drifts humidity and charges energy', async () => {
    const state = setGreenhouseClimate(
      enabled(structured(await base())),
      (await base()).fields[0]?.id ?? '',
      'heat',
      20,
    );
    if (!state.ok) throw new TypeError('set failed');
    const cash = state.state.finance.cashCents;
    const next = advanceGreenhouseNight(state.state, state.state.clock, SEED);
    expect(next.finance.cashCents).toBeLessThan(cash);
    expect(
      greenhouseFor(next, state.state.fields[0]?.id ?? '')?.degreeHours,
    ).toBeGreaterThan(0);
  });

  test('degree-hour pressure tracks the latest night, not the season', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const set = setGreenhouseClimate(initial, fieldId, 'heat', 20);
    if (!set.ok) throw new TypeError('set failed');
    const first = advanceGreenhouseNight(set.state, set.state.clock, SEED);
    const nextClock = { ...set.state.clock, day: set.state.clock.day + 1 };
    const second = advanceGreenhouseNight(
      { ...first, clock: nextClock },
      nextClock,
      SEED,
    );
    const fresh = enabled(structured(await base()));
    const freshSet = setGreenhouseClimate(fresh, fieldId, 'heat', 20);
    if (!freshSet.ok) throw new TypeError('set failed');
    const freshNight = advanceGreenhouseNight(
      { ...freshSet.state, clock: nextClock },
      nextClock,
      SEED,
    );
    const secondDay = greenhouseFor(second, fieldId)?.degreeHours ?? 0;
    const freshDay = greenhouseFor(freshNight, fieldId)?.degreeHours ?? 0;
    expect(secondDay).toBe(freshDay);
    expect(secondDay).toBeLessThan(
      (greenhouseFor(first, fieldId)?.degreeHours ?? 0) + freshDay,
    );
  });

  test('a short-cash night emits a priced notice and posts nothing', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const set = setGreenhouseClimate(initial, fieldId, 'heat', 20);
    if (!set.ok) throw new TypeError('set failed');
    const broke: FarmState = {
      ...set.state,
      finance: { ...set.state.finance, cashCents: 0 },
    };
    const next = advanceGreenhouseNight(broke, broke.clock, SEED);
    const notice = next.notices.find(
      (entry) => entry.code === GREENHOUSE_ENERGY_UNPAID_CODE,
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('cents due');
    expect(next.finance.cashCents).toBe(0);
    expect(next.ledger.postings).toEqual(broke.ledger.postings);
    expect(greenhouseFor(next, fieldId)?.degreeHours).toBe(
      greenhouseFor(broke, fieldId)?.degreeHours,
    );
  });

  test('an aggregated protected-energy posting suppresses the per-structure charge', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const withStructure: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        protectedStructures: [
          {
            id: 'PROTECTED-GUARD',
            fieldId: field.id,
            kind: 'greenhouse',
            installedYearIndex: 0,
            installedDay: 1,
          },
        ],
      },
    };
    const unguarded = advanceGreenhouseNight(withStructure, state.clock, SEED);
    expect(unguarded.finance.cashCents).toBeLessThan(
      withStructure.finance.cashCents,
    );
    const ledger = postLedgerEntry(
      withStructure.ledger,
      state.clock,
      'Protected-structure energy',
      [
        { accountId: 'utilities', direction: 'debit', amountCents: 100 },
        { accountId: 'cash', direction: 'credit', amountCents: 100 },
      ],
    );
    const posted: FarmState = {
      ...withStructure,
      ledger,
      finance: {
        ...withStructure.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
    const guarded = advanceGreenhouseNight(posted, state.clock, SEED);
    expect(guarded.finance.cashCents).toBe(posted.finance.cashCents);
    expect(
      guarded.ledger.postings.filter((entry) =>
        entry.memo.includes('Protected-structure energy'),
      ),
    ).toHaveLength(1);
  });

  test('humidity above threshold raises disease factor', () => {
    expect(greenhouseDiseaseFactor({ humidityPct: 90 })).toBeGreaterThan(1);
    expect(greenhouseDiseaseFactor({ humidityPct: 70 })).toBe(1);
  });

  test('beneficial releases dampen the humidity pressure', () => {
    const plain = greenhouseDiseaseFactor({
      humidityPct: 90,
      beneficialReleases: 0,
    });
    const treated = greenhouseDiseaseFactor({
      humidityPct: 90,
      beneficialReleases: 4,
    });
    expect(treated).toBeLessThan(plain);
    expect(treated).toBeGreaterThanOrEqual(1);
  });

  test('invalid modes are rejected', async () => {
    const state = structured(await base());
    expect(setGreenhouseClimate(state, 'x', 'turbo' as never, 20).ok).toBe(
      false,
    );
    expect(setGreenhouseClimate(state, 'x', 'vent' as never, 99).ok).toBe(
      false,
    );
  });

  test('scouting respects the cadence across the year boundary', async () => {
    const state = structured(await base());
    const enabled = enableGreenhouseClimate(
      { ...state, clock: { ...state.clock, yearIndex: 2, day: 364 } },
      state.fields[0]?.id ?? '',
      { ...state.clock, yearIndex: 2, day: 364 },
    );
    if (!enabled.ok) throw new TypeError('enable failed');
    const nextYear = {
      ...enabled.state,
      clock: { ...enabled.state.clock, yearIndex: 3, day: 1 },
    };
    expect(
      scoutGreenhouse(
        nextYear,
        nextYear.fields[0]?.id ?? '',
        nextYear.clock,
        SEED,
      ).ok,
    ).toBe(false);
    const later = {
      ...enabled.state,
      clock: { ...enabled.state.clock, yearIndex: 3, day: 4 },
    };
    expect(
      scoutGreenhouse(later, later.fields[0]?.id ?? '', later.clock, SEED).ok,
    ).toBe(true);
  });

  test('scouting is seeded and rate-limited; beneficials add a release', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const state = {
      ...initial,
      clock: { ...initial.clock, day: initial.clock.day + 4 },
    };
    const scouted = scoutGreenhouse(state, fieldId, state.clock, SEED);
    expect(scouted.ok).toBe(true);
    if (!scouted.ok) throw new TypeError('scout failed');
    expect(scoutGreenhouse(scouted.state, fieldId, state.clock, SEED).ok).toBe(
      false,
    );
    const later = {
      ...scouted.state,
      clock: { ...scouted.state.clock, day: scouted.state.clock.day + 4 },
    };
    expect(scoutGreenhouse(later, fieldId, later.clock, SEED).ok).toBe(true);
    const released = releaseGreenhouseBeneficials(state, fieldId);
    expect(released.ok).toBe(true);
    if (released.ok) {
      expect(greenhouseFor(released.state, fieldId)?.beneficialReleases).toBe(
        1,
      );
    }
  });

  test('greenhouse releases expire and free a later release slot', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const released = releaseGreenhouseBeneficials(initial, fieldId);
    expect(released.ok).toBe(true);
    if (!released.ok) throw new TypeError('release failed');
    const laterClock = {
      ...initial.clock,
      day: initial.clock.day + GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS + 1,
    };
    const expired = advanceGreenhouseNight(
      { ...released.state, clock: laterClock },
      laterClock,
      SEED,
    );
    expect(greenhouseFor(expired, fieldId)?.beneficialReleases).toBe(0);
    expect(
      releaseGreenhouseBeneficials({ ...expired, clock: laterClock }, fieldId)
        .ok,
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(enableGreenhouseClimate).not.toBeAny();
expectTypeOf(advanceGreenhouseNight).not.toBeAny();
expectTypeOf(greenhouseDiseaseFactor).not.toBeAny();

describe('protected structure acreage', () => {
  test('a 1-acre structure only affects its covered share of a field', async () => {
    const catalog = await loadCatalogBundle();
    const opening = buildStartingState(catalog);
    const field = opening.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const structure = {
      kind: 'greenhouse' as const,
      installedYearIndex: 0,
      installedDay: 1,
    };
    const wide = { ...field, acres: 40, protectedStructure: structure };
    const narrow = { ...field, acres: 1, protectedStructure: structure };
    expect(frostBufferC(wide)).toBeLessThan(frostBufferC(narrow));
    expect(protectedYieldFactor(wide)).toBeLessThan(
      protectedYieldFactor(narrow),
    );
    expect(protectedYieldFactor(narrow)).toBe(
      PROTECTED_STRUCTURES.greenhouse?.yieldMultiplier,
    );
    expect(protectedCoverShare(wide)).toBeCloseTo(1 / 40, 10);
  });
});

describe('protected structure condition', () => {
  test('a failed cover prices no frost buffer, yield lift or season extension', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const built = buildProtectedStructure(
      state,
      fieldId,
      'greenhouse',
      state.clock,
    );
    if (!built.ok) throw new TypeError('build failed');
    const structureId =
      built.state.extendedSystems?.protectedStructures?.at(-1)?.id;
    const failed: FarmState = {
      ...built.state,
      structures: built.state.structures.map((structure) =>
        structure.id === structureId
          ? { ...structure, condition: 0 }
          : structure,
      ),
    };
    const synced = advanceProtectedNight(failed);
    const field = synced.fields.find((item) => item.id === fieldId);
    if (field === undefined) throw new TypeError('missing field');
    expect(field.protectedStructure?.conditionPct).toBe(0);
    expect(frostBufferC(field)).toBe(0);
    expect(protectedYieldFactor(field)).toBe(1);
    expect(protectedSeasonExtensionDays(field)).toBe(0);

    const healthy = advanceProtectedNight(built.state);
    const healthyField = healthy.fields.find((item) => item.id === fieldId);
    if (healthyField === undefined) throw new TypeError('missing field');
    expect(healthyField.protectedStructure?.conditionPct).toBe(100);
    expect(protectedYieldFactor(healthyField)).toBeGreaterThan(1);
    expect(frostBufferC(healthyField)).toBeGreaterThan(0);
  });

  test('a failed climate cover stops its loop and names repair_structure', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const built = buildProtectedStructure(
      state,
      fieldId,
      'greenhouse',
      state.clock,
    );
    if (!built.ok) throw new TypeError('build failed');
    const enabled = enableGreenhouseClimate(built.state, fieldId, state.clock);
    if (!enabled.ok) throw new TypeError('enable failed');
    const structureId =
      enabled.state.extendedSystems?.protectedStructures?.at(-1)?.id;
    const failed: FarmState = {
      ...enabled.state,
      structures: enabled.state.structures.map((structure) =>
        structure.id === structureId
          ? { ...structure, condition: 0 }
          : structure,
      ),
    };
    const next = advanceGreenhouseNight(failed, failed.clock, SEED);
    const notice = next.notices.find(
      (entry) => entry.code === 'PROTECTED_STRUCTURE_FAILED',
    );
    expect(notice?.enablingTool).toBe('repair_structure');
    expect(next.ledger.postings).toEqual(failed.ledger.postings);
  });
});
