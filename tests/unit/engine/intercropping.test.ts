/** Intercropping: companion crops, cover grazing and nitrogen termination. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  FORAGE_KG_PER_HEAD_DAY,
  MANURE_KG_PER_HEAD_DAY,
  grazeCoverCrop,
  intercropAlerts,
  intercropFactor,
  isIntercropId,
  plantIntercrop,
  terminateIntercrop,
} from '../../../src/farmbench/engine/intercropping.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const HERD = 'H-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function planted() {
  const state = base();
  const result = plantIntercrop(state, FIELD, 'clover', state.clock);
  if (!result.ok) throw new TypeError('plant failed');
  return result.state;
}

// @lat: [[unit-engine#Intercropping and polyculture]]
describe('intercropping and polyculture', () => {
  test('companion ids are a closed vocabulary', () => {
    expect(isIntercropId('clover')).toBe(true);
    expect(isIntercropId('dragon')).toBe(false);
  });

  test('planting creates standing forage and a quality penalty', () => {
    const state = planted();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(field.forageKgHa).toBe(2400);
    expect(intercropFactor(field, state.clock)).toBeLessThan(1);
    expect(intercropAlerts(state)).toHaveLength(1);
    expect(
      buildObservation(state).alerts.some((a) => a.id.startsWith('intercrop:')),
    ).toBe(true);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('grazing moves forage into feed and respects the rest window', () => {
    const state = planted();
    const herdState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === HERD ? { ...herd, speciesId: 'beef_cow_calf' } : herd,
      ),
    };
    const grazed = grazeCoverCrop(herdState, FIELD, HERD, 2, state.clock);
    expect(grazed.ok).toBe(true);
    if (!grazed.ok) throw new TypeError('graze failed');
    const field = grazed.state.fields.find((item) => item.id === FIELD);
    expect(field?.forageKgHa).toBeLessThan(2400);
    const herd = grazed.state.livestock.find((item) => item.id === HERD);
    expect(herd?.feedReserveKg).toBeGreaterThan(0);
    expect(field?.intercrop?.grazing).toHaveLength(1);
    const lowForageState = {
      ...herdState,
      fields: herdState.fields.map((candidate) =>
        candidate.id === FIELD
          ? { ...candidate, forageKgHa: 850 }
          : candidate,
      ),
    };
    const lowForageGraze = grazeCoverCrop(
      lowForageState,
      FIELD,
      HERD,
      30,
      state.clock,
    );
    expect(lowForageGraze.ok).toBe(true);
    if (!lowForageGraze.ok) throw new TypeError('low-forage graze failed');
    const lowForageHerd = lowForageGraze.state.livestock.find(
      (item) => item.id === HERD,
    );
    const initialHerd = herdState.livestock.find((item) => item.id === HERD);
    const addedFeedKg =
      (lowForageHerd?.feedReserveKg ?? 0) -
      (initialHerd?.feedReserveKg ?? 0);
    const addedManureKg =
      (lowForageHerd?.manureKg ?? 0) - (initialHerd?.manureKg ?? 0);
    expect(addedManureKg).toBeCloseTo(
      addedFeedKg * (MANURE_KG_PER_HEAD_DAY / FORAGE_KG_PER_HEAD_DAY),
      1,
    );
    const again = grazeCoverCrop(
      grazed.state,
      FIELD,
      HERD,
      2,
      grazed.state.clock,
    );
    expect(again).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
  });

  test('termination banks nitrogen and removes the quality penalty', () => {
    const state = planted();
    const nitrateBefore = state.fields.find((f) => f.id === FIELD)?.soil
      .nitrateNitrogenKgHa;
    const matureClock = { ...state.clock, day: state.clock.day + 30 };
    const ended = terminateIntercrop(state, FIELD, matureClock);
    expect(ended.ok).toBe(true);
    if (!ended.ok) throw new TypeError('terminate failed');
    const field = ended.state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(field.forageKgHa).toBe(0);
    expect(field.soil.nitrateNitrogenKgHa).toBeGreaterThan(nitrateBefore ?? 0);
    expect(intercropFactor(field, state.clock)).toBe(1);
    expect(intercropAlerts(ended.state)).toHaveLength(0);
  });

  test('invariants reject malformed intercrops', () => {
    const state = planted();
    const invalid = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              intercrop: { ...field.intercrop, companionId: 'dragon' },
            }
          : field,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('intercropping tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'intercrop-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_intercrop_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'plant_intercrop', {
      fieldId: FIELD,
      companionId: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(plantIntercrop).not.toBeAny();
expectTypeOf(grazeCoverCrop).not.toBeAny();
expectTypeOf(terminateIntercrop).not.toBeAny();
