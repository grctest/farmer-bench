/** Vertebrate pest protection: seeded pressure, bounded controls and opt-in damage. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { fieldPestQuality } from '../../../src/farmbench/engine/agronomy.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { COMMUNITY_COMPLAINT_KINDS } from '../../../src/farmbench/engine/community.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { pestCropValueCentsPerAcre } from '../../../src/farmbench/engine/pests.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  controlEfficacy,
  economicThresholdForSpecies,
  installWildlifeControl,
  isWildlifeControlId,
  isWildlifeId,
  observedWildlifePressure,
  recordWildlifeObservation,
  WILDLIFE_CONTROLS,
  WILDLIFE_IDS,
  wildlifeAlerts,
  wildlifeFieldFactor,
  wildlifeObservation,
  wildlifePressure,
  wildlifeTreatmentDecision,
} from '../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'wildlife-tests';
const CORN_CROP_VALUE = pestCropValueCentsPerAcre(
  catalog.crops.crops.find((crop) => crop.id === 'corn'),
);

/** Builds a session with a planted corn field at a fixed run day. */
async function plantedWildlifeSession(seed: string, day: number) {
  const run = await createRun({ seed, catalog });
  const base = run.state;
  const stand = createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1000,
    plantingDay: 1,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  const state = {
    ...base,
    clock: {
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
    fields: base.fields.map((field) =>
      field.id === 'F-001' ? { ...field, cropStand: stand } : field,
    ),
  };
  return createSession({ ...run, state });
}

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
    const session = await plantedWildlifeSession('wildlife-tools', 110);
    const fieldId = 'F-001';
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
    const data = scouted.data as {
      values?: Record<string, number>;
      ownerHours?: number;
    };
    expect(data.values).toBeDefined();
    expect(data.ownerHours).toBeGreaterThan(0);
    expect(COMMUNITY_COMPLAINT_KINDS).toContain('crop_damage');
  });

  test('stale sightings omit recommendations while the settled damage factor stays visible', async () => {
    const session = await plantedWildlifeSession('1', 110);
    const fieldId = 'F-001';
    const scouted = await invokeTool(session, 'scout_wildlife', { fieldId });
    expect(scouted.code).toBe('OK');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          yearIndex: 0,
          day: 145,
          phase: 'morning',
          ticks: (145 - 1) * 4,
        },
      },
    };
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId,
    });
    expect(status.code).toBe('OK');
    const data = status.data as Record<string, unknown>;
    expect(data['observedPressure']).toBeNull();
    expect(data['staleObservation']).toBe(true);
    expect(data['lastObservation']).toBeNull();
    expect(typeof data['fieldDamageFactor']).toBe('number');
    expect(data['fieldDamageFactor'] as number).toBeLessThan(1);
    expect(typeof data['damageShare']).toBe('number');
    expect(Array.isArray(data['damageBreakdown'])).toBe(true);
    expect(data['recommendations']).toBeUndefined();
    expect(data['staleRecommendations']).toMatchObject({
      reason: 'stale-sighting',
      enablingTool: 'scout_wildlife',
    });
  });

  test('fresh recommendations come from the noisy sighting, not hidden truth', async () => {
    const session = await plantedWildlifeSession('1', 110);
    const fieldId = 'F-001';
    const scouted = await invokeTool(session, 'scout_wildlife', { fieldId });
    expect(scouted.code).toBe('OK');
    const observed = (scouted.data as { values: Record<string, number> })
      .values;
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId,
    });
    const data = status.data as {
      lastObservation: Record<string, number>;
      recommendations: readonly {
        controlId: string;
        treat: boolean;
        netBenefitCentsPerAcre: number;
      }[];
    };
    expect(data.lastObservation).toEqual(observed);
    for (const recommendation of data.recommendations) {
      const control =
        WILDLIFE_CONTROLS[
          recommendation.controlId as keyof typeof WILDLIFE_CONTROLS
        ];
      const expected = wildlifeTreatmentDecision(
        control,
        Math.max(
          ...WILDLIFE_IDS.filter((id) =>
            (control.targetIds as readonly string[]).includes(id),
          ).map((id) => observed[id] ?? 0),
        ),
        CORN_CROP_VALUE,
        observed,
      );
      expect(recommendation.treat).toBe(expected.treat);
      expect(recommendation.netBenefitCentsPerAcre).toBe(
        expected.netBenefitCentsPerAcre,
      );
    }
  });

  test('install payback enforcement requires a fresh sighting', async () => {
    const session = await plantedWildlifeSession('1', 110);
    const fieldId = 'F-001';
    const unscouted = await invokeTool(session, 'install_wildlife_control', {
      fieldId,
      controlId: 'bird_netting',
    });
    expect(unscouted.code).toBe('SCOUT_REQUIRED');
    const scouted = await invokeTool(session, 'scout_wildlife', { fieldId });
    expect(scouted.code).toBe('OK');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          yearIndex: 0,
          day: 145,
          phase: 'morning',
          ticks: (145 - 1) * 4,
        },
      },
    };
    const stale = await invokeTool(session, 'install_wildlife_control', {
      fieldId,
      controlId: 'bird_netting',
    });
    expect(stale.code).toBe('SCOUT_REQUIRED');
  });

  test('an advisory install on an unscouted field does not activate damage', async () => {
    const session = await plantedWildlifeSession('1', 120);
    const fieldId = 'F-001';
    const before = await invokeTool(session, 'get_wildlife_status', {
      fieldId,
    });
    expect(
      (before.data as Record<string, unknown>)['activationNotice'],
    ).toBeDefined();
    const advisory = await invokeTool(session, 'install_wildlife_control', {
      fieldId,
      controlId: 'bird_netting',
      advisoryOnly: true,
    });
    expect(advisory.code).toBe('OK');
    const advisoryData = advisory.data as Record<string, unknown>;
    expect(advisoryData['economicPayback']).toBeNull();
    expect(advisoryData['sightingRequired']).toBe(true);
    const after = await invokeTool(session, 'get_wildlife_status', {
      fieldId,
    });
    const afterData = after.data as Record<string, unknown>;
    expect(afterData['damageModelActive']).toBe(false);
    expect(afterData['fieldDamageFactor']).toBe(1);
    expect(afterData['activationNotice']).toBeDefined();
    const fieldAfter = session.run.state.fields.find(
      (field) => field.id === fieldId,
    );
    expect(fieldAfter).toBeDefined();
    if (fieldAfter === undefined) throw new TypeError('missing field');
    expect(wildlifeFieldFactor(fieldAfter, session.run.state.clock, '1')).toBe(
      1,
    );
  });

  test('scouting history includes wildlife sightings and controls', async () => {
    const session = await plantedWildlifeSession('1', 110);
    const fieldId = 'F-001';
    const scouted = await invokeTool(session, 'scout_wildlife', { fieldId });
    expect(scouted.code).toBe('OK');
    const history = await invokeTool(session, 'get_scouting_history', {
      fieldId,
    });
    expect(history.code).toBe('OK');
    const data = history.data as {
      wildlife: readonly {
        fieldId: string;
        observations: readonly { values: Record<string, number> }[];
        controls: readonly unknown[];
      }[];
    };
    const entry = data.wildlife.find((item) => item.fieldId === fieldId);
    expect(entry).toBeDefined();
    expect(entry?.observations.length).toBe(1);
    expect(entry?.observations[0]?.values).toEqual(
      (scouted.data as { values: Record<string, number> }).values,
    );
    expect(entry?.controls).toEqual([]);
  });

  test('scout_wildlife charges owner hours and labels engine-controlled noise', async () => {
    const session = await plantedWildlifeSession('1', 110);
    const fieldId = 'F-001';
    const workedBefore =
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId,
      noiseMultiplier: 2,
    });
    expect(scouted.code).toBe('OK');
    const data = scouted.data as Record<string, unknown>;
    expect(data['ownerHours']).toBeGreaterThan(0);
    expect(data['ignoredArgs']).toEqual(['noiseMultiplier']);
    const workedAfter =
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    expect(workedAfter).toBeCloseTo(
      workedBefore + (data['ownerHours'] as number),
      6,
    );
  });

  test('sub-threshold pressure still settles proportional damage', () => {
    const state = buildStartingState(catalog);
    const base = state.fields[0];
    if (base === undefined) throw new TypeError('no field');
    const field = {
      ...base,
      cropStand: { cropId: 'corn', plantingYear: 0, plantingDay: 1 },
    } as unknown as FieldState;
    const clock: SimClock = { ...state.clock, day: 300 };
    const truth = wildlifePressure('1', clock, field);
    expect(truth['deer']).toBeGreaterThan(0);
    expect(truth['deer']).toBeLessThan(economicThresholdForSpecies('deer'));
    const seamed = {
      ...field,
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-FLOOR',
            yearIndex: 0,
            day: 300,
            values: { deer: truth['deer'] ?? 0 },
          },
        ],
      },
    } as unknown as FieldState;
    expect(wildlifeFieldFactor(seamed, clock, '1')).toBeLessThan(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(wildlifePressure).not.toBeAny();
expectTypeOf(wildlifeFieldFactor).not.toBeAny();
expectTypeOf(installWildlifeControl).not.toBeAny();
expectTypeOf(recordWildlifeObservation).not.toBeAny();
