/** Greenhouse climate: setpoints, humidity-driven disease and IPM scouting. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceGreenhouseNight,
  enableGreenhouseClimate,
  greenhouseAlerts,
  greenhouseDiseaseFactor,
  greenhouseFor,
  releaseGreenhouseBeneficials,
  scoutGreenhouse,
  setGreenhouseClimate,
} from '../../../src/farmbench/engine/greenhouse-climate.ts';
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
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(enableGreenhouseClimate).not.toBeAny();
expectTypeOf(advanceGreenhouseNight).not.toBeAny();
expectTypeOf(greenhouseDiseaseFactor).not.toBeAny();
