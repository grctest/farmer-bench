/** Greenhouse climate: setpoints, humidity-driven disease and IPM scouting. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceGreenhouseNight,
  enableGreenhouseClimate,
  GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS,
  GREENHOUSE_ENERGY_UNPAID_CODE,
  GREENHOUSE_SCOUT_UNPAID_CODE,
  greenhouseAlerts,
  greenhouseDiseaseFactor,
  greenhouseDiseaseFactorForDay,
  greenhouseEnergyFactorForDay,
  greenhouseFor,
  releaseGreenhouseBeneficials,
  scoutGreenhouse,
  setGreenhouseClimate,
} from '../../../src/farmbench/engine/greenhouse-climate.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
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
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { greenhouseToolEntries } from '../../../src/farmbench/tools/registry/greenhouse.ts';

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

  test('a short-cash night accrues the closed-mode bill to accounts payable', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const set = setGreenhouseClimate(initial, fieldId, 'heat', 20);
    if (!set.ok) throw new TypeError('set failed');
    const broke: FarmState = {
      ...set.state,
      ledger: postLedgerEntry(set.state.ledger, set.state.clock, 'drain', [
        {
          accountId: 'repairs',
          direction: 'debit',
          amountCents: set.state.finance.cashCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: set.state.finance.cashCents,
        },
      ]),
      finance: { ...set.state.finance, cashCents: 0 },
    };
    const next = advanceGreenhouseNight(broke, broke.clock, SEED);
    const notice = next.notices.find(
      (entry) => entry.code === GREENHOUSE_ENERGY_UNPAID_CODE,
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('accrued to accounts_payable');
    expect(next.finance.cashCents).toBe(0);
    expect(
      accountBalanceCents(next.ledger, 'accounts_payable'),
    ).toBeGreaterThan(0);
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
    const fieldId = enabled.state.fields[0]?.id ?? '';
    // A first scout right after enable is allowed; the cooldown starts there.
    const first = scoutGreenhouse(
      enabled.state,
      fieldId,
      enabled.state.clock,
      SEED,
    );
    if (!first.ok) throw new TypeError('first scout failed');
    const nextYear = {
      ...first.state,
      clock: { ...first.state.clock, yearIndex: 3, day: 1 },
    };
    expect(
      scoutGreenhouse(nextYear, fieldId, nextYear.clock, SEED).ok,
    ).toBe(false);
    const later = {
      ...first.state,
      clock: { ...first.state.clock, yearIndex: 3, day: 4 },
    };
    expect(scoutGreenhouse(later, fieldId, later.clock, SEED).ok).toBe(true);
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

// @lat: [[crops#Greenhouse climate and IPM]]
describe('greenhouse environmental-readiness regressions', () => {
  test('F1 night pass keeps the advanced clock and bills once', async () => {
    const { createRun } = await import('../../../src/farmbench/index.ts');
    const { createSession, invokeTool } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? '';
    await invokeTool(session, 'build_protected_structure', {
      fieldId,
      structureKind: 'greenhouse',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId,
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'climate',
      fieldId,
      mode: 'heat',
      setpointC: 20,
    });
    await invokeTool(session, 'end_phase'); // afternoon
    await invokeTool(session, 'end_phase'); // evening
    expect(session.run.state.clock.phase).toBe('evening');
    const result = await invokeTool(session, 'end_phase');
    expect(result.code).toBe('OK');
    expect(session.run.state.clock.day).toBe(2);
    expect(session.run.state.clock.phase).toBe('morning');
    const postings = session.run.state.ledger.postings.filter(
      (posting) => posting.memo === `Greenhouse energy: ${fieldId}`,
    );
    expect(postings).toHaveLength(1);
  });

  test('F2 unpaid heat night falls back to closed mode', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const set = setGreenhouseClimate(initial, fieldId, 'heat', 20);
    if (!set.ok) throw new TypeError('set failed');
    const broke: FarmState = {
      ...set.state,
      finance: { ...set.state.finance, cashCents: 0 },
    };
    const next = advanceGreenhouseNight(broke, broke.clock, SEED);
    expect(greenhouseFor(next, fieldId)?.mode).toBe('closed');
    expect(greenhouseFor(next, fieldId)?.degreeHours).toBe(0);
    expect(
      next.notices.some(
        (entry) => entry.code === GREENHOUSE_ENERGY_UNPAID_CODE,
      ),
    ).toBe(true);
  });

  test('F3 weather override drives disease and energy helpers', () => {
    const weather = {
      ...dailyWeather(SEED, 40),
      tMinC: 0,
      tMaxC: 10,
      relativeHumidityPct: 90,
    };
    const energy = greenhouseEnergyFactorForDay(
      SEED,
      40,
      { mode: 'heat', setpointC: 20 },
      weather,
    );
    expect(energy).toBeCloseTo(2, 10);
    const disease = greenhouseDiseaseFactorForDay(
      SEED,
      40,
      { humidityPct: 90, mode: 'vent' },
      weather,
    );
    expect(disease).toBeGreaterThan(1);
  });

  test('F4 status and observation publish the mode-scaled energy rate', async () => {
    const state = enabled(structured(await base()));
    const fieldId = state.fields[0]?.id ?? '';
    const set = setGreenhouseClimate(state, fieldId, 'heat', 20);
    if (!set.ok) throw new TypeError('set failed');
    const tool = greenhouseToolEntries[0]?.tool;
    if (tool === undefined) throw new TypeError('missing tool');
    const result = tool.invoke(
      set.state,
      { action: 'status', fieldId },
      {
        seed: SEED,
      },
    );
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(row?.['energyRateCentsPerNight']).toBeGreaterThan(0);
    const observation = buildObservation(set.state, {
      navCents: 0,
      seed: SEED,
    });
    const observed = observation.fields.find((field) => field.id === fieldId);
    expect(
      (observed?.greenhouse as Record<string, unknown> | undefined)?.[
        'energyRateCentsPerNight'
      ],
    ).toBeGreaterThan(0);
  });

  test('F5 sticky-card pressure spans the achievable degree-hour range', async () => {
    const baseState = enabled(structured(await base()));
    const fieldId = baseState.fields[0]?.id ?? '';
    let maxZero = 0;
    let maxFull = 0;
    for (let day = 4; day < 60; day += 1) {
      const clock = { ...baseState.clock, day };
      const withHours = (hours: number): FarmState => ({
        ...baseState,
        clock,
        fields: baseState.fields.map((field) =>
          field.id === fieldId
            ? {
                ...field,
                greenhouseClimate: {
                  ...field.greenhouseClimate!,
                  degreeHours: hours,
                  lastScoutDay: 0,
                  lastScoutYearIndex: 0,
                },
              }
            : field,
        ),
      });
      const zero = scoutGreenhouse(withHours(0), fieldId, clock, SEED);
      const full = scoutGreenhouse(withHours(30), fieldId, clock, SEED);
      if (!zero.ok || !full.ok) throw new TypeError('scout failed');
      maxZero = Math.max(
        maxZero,
        greenhouseFor(zero.state, fieldId)?.stickyCount ?? 0,
      );
      maxFull = Math.max(
        maxFull,
        greenhouseFor(full.state, fieldId)?.stickyCount ?? 0,
      );
    }
    expect(maxZero).toBeLessThanOrEqual(10);
    expect(maxFull).toBeGreaterThanOrEqual(20);
  });

  test('F6 short-cash scouting fails closed with a scout notice', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const state: FarmState = {
      ...initial,
      clock: { ...initial.clock, day: 5 },
      finance: { ...initial.finance, cashCents: 0 },
    };
    const result = scoutGreenhouse(state, fieldId, state.clock, SEED);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('INSUFFICIENT_FUNDS');
    expect(greenhouseFor(result.state, fieldId)?.stickyCount).toBe(0);
    expect(
      result.state.notices.some(
        (notice) => notice.code === GREENHOUSE_SCOUT_UNPAID_CODE,
      ),
    ).toBe(true);
  });

  test('F7 greenhouse release mirrors the field record expiry', async () => {
    const initial = enabled(structured(await base()));
    const fieldId = initial.fields[0]?.id ?? '';
    const cropped: FarmState = {
      ...initial,
      fields: initial.fields.map((field) =>
        field.id === fieldId
          ? {
              ...field,
              cropStand: {
                cropId: 'soybean',
              } as FarmState['fields'][number]['cropStand'],
            }
          : field,
      ),
    };
    const tool = greenhouseToolEntries[0]?.tool;
    if (tool === undefined) throw new TypeError('missing tool');
    const result = tool.invoke(
      cropped,
      {
        action: 'beneficials',
        fieldId,
        beneficialId: 'lady_beetle',
      },
      { seed: SEED },
    );
    expect(result.code).toBe('OK');
    const field = result.state.fields.find((item) => item.id === fieldId);
    const fieldRelease = field?.beneficials?.at(-1);
    const climateRecord =
      field?.greenhouseClimate?.beneficialReleaseRecords?.at(-1);
    if (fieldRelease === undefined || climateRecord === undefined) {
      throw new TypeError('missing release records');
    }
    expect(climateRecord.expiresOrdinal).toBe(
      fieldRelease.releasedYearIndex * 365 + fieldRelease.untilDay,
    );
  });

  test('F8 observation disease factor scales by protected cover share', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const wide: FarmState = {
      ...state,
      fields: [{ ...field, acres: 40 }, ...state.fields.slice(1)],
    };
    const built = buildProtectedStructure(
      wide,
      field.id,
      'greenhouse',
      wide.clock,
    );
    if (!built.ok) throw new TypeError('build failed');
    const enabledState = enableGreenhouseClimate(
      built.state,
      field.id,
      built.state.clock,
    );
    if (!enabledState.ok) throw new TypeError('enable failed');
    const humid: FarmState = {
      ...enabledState.state,
      fields: enabledState.state.fields.map((item) =>
        item.id === field.id
          ? {
              ...item,
              greenhouseClimate: {
                ...item.greenhouseClimate!,
                humidityPct: 98,
              },
            }
          : item,
      ),
    };
    const observation = buildObservation(humid, { navCents: 0, seed: SEED });
    const row = observation.fields.find((item) => item.id === field.id);
    const factor = (row?.greenhouse as Record<string, unknown> | undefined)?.[
      'diseaseFactor'
    ] as number;
    expect(factor).toBeGreaterThan(1);
    expect(factor).toBeLessThan(1.05);
  });
});
