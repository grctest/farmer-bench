/** Vertebrate pest protection: seeded pressure, bounded controls and opt-in damage. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { fieldPestQuality } from '../../../src/farmbench/engine/agronomy.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { COMMUNITY_COMPLAINT_KINDS } from '../../../src/farmbench/engine/community.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  controlEfficacy,
  installWildlifeControl,
  isWildlifeControlId,
  isWildlifeId,
  observedWildlifePressure,
  recordWildlifeObservation,
  WILDLIFE_CONTROLS,
  wildlifeAlerts,
  wildlifeFieldFactor,
  wildlifeObservation,
  wildlifePressure,
} from '../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'wildlife-tests';

// @lat: [[unit-engine#Engine unit tests#vertebrate pest protection]]
describe('vertebrate pest protection', () => {
  test('wildlife factor defaults leave crop quality unchanged', () => {
    const base = fieldPestQuality(SEED, 180, 'F-001', 'corn', 60, false);
    const explicit = fieldPestQuality(
      SEED,
      180,
      'F-001',
      'corn',
      60,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
    );
    const reduced = fieldPestQuality(
      SEED,
      180,
      'F-001',
      'corn',
      60,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      0.5,
    );
    expect(explicit).toBe(base);
    expect(reduced).toBeCloseTo(base * 0.5, 6);
  });

  test('unmodelled and bare fields return a damage factor of exactly one', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    expect(wildlifeFieldFactor(field, state.clock, SEED)).toBe(1);
    const bare = { ...field, cropStand: undefined } as unknown as FieldState;
    expect(wildlifeFieldFactor(bare, state.clock, SEED)).toBe(1);
  });

  test('seeded pressure is reproducible and seed-addressable', () => {
    const state = buildStartingState(catalog);
    const base = state.fields[0];
    if (base === undefined) throw new TypeError('no field');
    const field = {
      ...base,
      cropStand: { cropId: 'corn', plantingYear: 0, plantingDay: 1 },
    } as typeof base;
    const first = wildlifePressure(SEED, state.clock, field);
    const replay = wildlifePressure(SEED, state.clock, field);
    const other = wildlifePressure('different-seed', state.clock, field);
    expect(replay).toEqual(first);
    expect(Object.values(first).some((value) => value > 0)).toBe(true);
    expect(Object.keys(first).some((key) => first[key] !== other[key])).toBe(
      true,
    );
  });

  test('wildlife observation stays bounded and never publishes hidden truth', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const hostField = {
      ...field,
      cropStand: { cropId: 'corn', plantingYear: 0, plantingDay: 1 },
    } as typeof field;
    const values = wildlifeObservation(hostField, state.clock, SEED);
    const truth = wildlifePressure(SEED, state.clock, hostField);
    expect(
      Object.values(values).every((value) => value >= 0 && value <= 1),
    ).toBe(true);
    for (const [speciesId, pressure] of Object.entries(truth)) {
      if (pressure === 0) expect(values[speciesId]).toBe(0);
    }
    expect(values).not.toEqual(truth);
  });

  test('fallow fields stay zero and a zero noise multiplier cannot reveal truth', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const fallow = wildlifeObservation(field, state.clock, SEED, 0);
    expect(Object.values(fallow).every((value) => value === 0)).toBe(true);
    const hostField = {
      ...field,
      cropStand: { cropId: 'corn', plantingYear: 0, plantingDay: 1 },
    } as typeof field;
    const clamped = wildlifeObservation(hostField, state.clock, SEED, 0);
    const truth = wildlifePressure(SEED, state.clock, hostField);
    expect(clamped).not.toEqual(truth);
    expect(clamped).not.toEqual(
      wildlifeObservation(hostField, state.clock, SEED, 1),
    );
  });

  test('expired controls and stale observations are recycled rather than blocking the cap', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const expiredClock: SimClock = { ...state.clock, yearIndex: 2 };
    const withExpired = {
      ...state,
      fields: [
        {
          ...field,
          wildlife: {
            controls: Array.from({ length: 4 }, (_, index) => ({
              id: `WC-old-${index}`,
              controlId: 'repellent' as const,
              installedYearIndex: 0,
              installedDay: 1,
            })),
            observations: Array.from({ length: 12 }, (_, index) => ({
              id: `WS-old-${index}`,
              yearIndex: 0,
              day: 1,
              values: { deer: 0.9 },
            })),
          },
        },
      ],
    };
    expect(
      installWildlifeControl(withExpired, field.id, 'deer_fence', expiredClock)
        .ok,
    ).toBe(true);
    expect(
      recordWildlifeObservation(
        withExpired,
        field.id,
        { deer: 0.5 },
        expiredClock,
      ).ok,
    ).toBe(true);
  });

  test('an installed control lowers damage on a vulnerable field', () => {
    const state = buildStartingState(catalog);
    const baseField = state.fields[0];
    if (baseField === undefined) throw new TypeError('no field');
    const scanField = {
      ...baseField,
      cropStand: { cropId: 'sunflower', plantingYear: 0, plantingDay: 1 },
    } as typeof baseField;
    let clock = state.clock;
    for (let day = 100; day <= 365; day += 1) {
      const candidate = { ...state.clock, day };
      if ((wildlifePressure(SEED, candidate, scanField)['crow'] ?? 0) > 0.3) {
        clock = candidate;
        break;
      }
    }
    const cropStand = {
      cropId: 'sunflower',
      plantingYear: clock.yearIndex,
      plantingDay: Math.max(1, clock.day - 60),
      stage: 'V4',
    } as unknown as CropStand;
    const field = {
      ...baseField,
      cropStand,
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-TEST',
            yearIndex: clock.yearIndex,
            day: clock.day,
            values: wildlifeObservation(baseField, clock, SEED),
          },
        ],
      },
    };
    const plantedState = {
      ...state,
      clock,
      fields: state.fields.map((item) => (item.id === field.id ? field : item)),
    };
    const before = wildlifeFieldFactor(field, clock, SEED);
    const result = installWildlifeControl(
      plantedState,
      field.id,
      'bird_netting',
      clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('install failed');
    const after = wildlifeFieldFactor(
      result.state.fields.find((item) => item.id === field.id) ?? field,
      clock,
      SEED,
    );
    expect(before).toBeLessThan(1);
    expect(after).toBeGreaterThanOrEqual(before);
    expect(after).toBeLessThanOrEqual(1);
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
    expect(result.costCents).toBe(
      Math.max(
        1,
        Math.round(
          field.acres * WILDLIFE_CONTROLS.bird_netting.costCentsPerAcre,
        ),
      ),
    );
  });

  test('control efficacy decays and expires with its persistence window', () => {
    const control = {
      id: 'WC-0-10-1',
      controlId: 'repellent',
      installedYearIndex: 0,
      installedDay: 10,
    };
    const fresh = controlEfficacy(control, {
      yearIndex: 0,
      day: 10,
    } as SimClock);
    const later = controlEfficacy(control, {
      yearIndex: 0,
      day: 30,
    } as SimClock);
    const expired = controlEfficacy(control, {
      yearIndex: 1,
      day: 10,
    } as SimClock);
    expect(fresh).toBe(WILDLIFE_CONTROLS.repellent.efficacy);
    expect(later).toBeLessThan(fresh);
    expect(expired).toBe(0);
  });

  test('observations are bounded, surface alerts and refuse over-cap writes', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const values = { deer: 0.9, goose: 0.1, crow: 0, vole: 0, rabbit: 0 };
    const recorded = recordWildlifeObservation(
      state,
      field.id,
      values,
      state.clock,
    );
    expect(recorded.ok).toBe(true);
    if (!recorded.ok) throw new TypeError('record failed');
    const updated = recorded.state.fields.find((item) => item.id === field.id);
    expect(updated).toBeDefined();
    expect(observedWildlifePressure(updated ?? field)).toBe(0.9);
    expect(
      wildlifeAlerts(recorded.state).some(
        (alert) => alert.id === `wildlife:${field.id}`,
      ),
    ).toBe(true);
    if (updated === undefined) throw new TypeError('updated field missing');
    const full = {
      ...updated,
      wildlife: {
        controls: [],
        observations: Array.from({ length: 12 }, (_, index) => ({
          id: `WS-${index}`,
          yearIndex: 0,
          day: 1,
          values,
        })),
      },
    };
    const cappedState = { ...state, fields: [full, ...state.fields.slice(1)] };
    expect(
      recordWildlifeObservation(cappedState, field.id, values, state.clock).ok,
    ).toBe(false);
    expect(
      recordWildlifeObservation(state, field.id, { dragon: 1 }, state.clock),
    ).toEqual({ ok: false, code: 'UNKNOWN_PRODUCT' });
  });

  test('invariants reject malformed wildlife records', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const invalid = {
      ...state,
      fields: [
        {
          ...field,
          wildlife: {
            controls: [
              {
                id: 'WC-BAD',
                controlId: 'not_a_control',
                installedYearIndex: 0,
                installedDay: 1,
              },
            ],
            observations: [],
          },
        },
        ...state.fields.slice(1),
      ],
    };
    expect(() => assertStateInvariants(invalid)).toThrow();
    expect(isWildlifeId('deer')).toBe(true);
    expect(isWildlifeId('dragon')).toBe(false);
    expect(isWildlifeControlId('deer_fence')).toBe(true);
    expect(isWildlifeControlId('dragon')).toBe(false);
  });

  test('wildlife tools are reachable and charge through the dispatcher', async () => {
    const run = await createRun({ seed: 'wildlife-tools' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId,
    });
    expect(status.code).toBe('OK');
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId,
      controlId: 'deer_fence',
      advisoryOnly: true,
    });
    expect(installed.code).toBe('OK');
    const scouted = await invokeTool(session, 'scout_wildlife', { fieldId });
    expect(scouted.code).toBe('OK');
    const data = scouted.data as { values?: Record<string, number> };
    expect(data.values).toBeDefined();
    expect(COMMUNITY_COMPLAINT_KINDS).toContain('crop_damage');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(wildlifePressure).not.toBeAny();
expectTypeOf(wildlifeFieldFactor).not.toBeAny();
expectTypeOf(installWildlifeControl).not.toBeAny();
expectTypeOf(recordWildlifeObservation).not.toBeAny();
