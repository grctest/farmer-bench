/** Biofix acceptance tests: vertebrate control catalogue, seasonality and economics. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../src/farmbench/engine/clock.ts';
import { validateRegisteredToolReference } from '../../src/farmbench/engine/enabling-tool-integrity.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FieldState,
  WildlifeControlRecord,
} from '../../src/farmbench/engine/state/field-state.ts';
import {
  controlEfficacy,
  daysPlantedFor,
  installWildlifeControl,
  MAX_WILDLIFE_DAMAGE_SHARE,
  targetObservedPressure,
  WILDLIFE_CONTROLS,
  WILDLIFE_IDS,
  WILDLIFE_PROFILES,
  wildlifeAlerts,
  wildlifeControlCatalogue,
  wildlifeDamageRemainingForSpecies,
  wildlifeFieldFactor,
  wildlifePressure,
  wildlifeTreatmentDecision,
  wildlifeVulnerableOnDay,
} from '../../src/farmbench/engine/wildlife.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit#Unit test suite#biofixes-wildlife]]
const catalog = await loadCatalogBundle();
const SEED = 'biofixes-wildlife';
const baseClock: SimClock = {
  yearIndex: 0,
  day: 210,
  ticks: 1,
  phase: 'morning',
};

function hostField(cropId = 'corn', plantingDay = 1): FieldState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...field,
    cropStand: {
      cropId,
      plantingYear: 0,
      plantingDay,
      stage: 'vegetative',
    },
  } as unknown as FieldState;
}

function observedField(values: Record<string, number>): FieldState {
  return {
    ...hostField('soybean'),
    wildlife: {
      controls: [],
      observations: [
        {
          id: 'WS-BIOFIX',
          yearIndex: 0,
          day: baseClock.day,
          values,
        },
      ],
    },
  } as unknown as FieldState;
}

describe('biofixes: wildlife model', () => {
  test('the control catalogue is agent-discoverable', () => {
    const entries = wildlifeControlCatalogue();
    expect(entries.length).toBe(Object.keys(WILDLIFE_CONTROLS).length);
    expect(entries.length).toBeGreaterThanOrEqual(4);
    for (const entry of entries) {
      expect(entry.targetIds.length).toBeGreaterThan(0);
      expect(entry.costCentsPerAcre).toBeGreaterThan(0);
      expect(entry.efficacy).toBeGreaterThan(0);
      expect(entry.persistenceDays).toBeGreaterThan(0);
      expect(entry.enablingTool).toBe('install_wildlife_control');
      expect(validateRegisteredToolReference(entry.enablingTool).ok).toBe(true);
    }
  });

  test('vulnerability and seasonal peak share the run-day coordinate', () => {
    const field = hostField('corn', 200);
    const clock = { ...baseClock, yearIndex: 1, day: 40 };
    expect(daysPlantedFor(field, clock)).toBeGreaterThan(140);
    expect(wildlifeVulnerableOnDay('goose', field, clock)).toBe(true);
    expect(
      wildlifeVulnerableOnDay('goose', field, { ...clock, day: 200 }),
    ).toBe(false);
    for (const id of WILDLIFE_IDS) {
      const profile = WILDLIFE_PROFILES[id];
      const host = hostField((profile.crops as readonly string[])[0] ?? 'corn');
      expect(
        wildlifeVulnerableOnDay(id, host, {
          ...baseClock,
          day: profile.peakDay,
        }),
      ).toBe(true);
    }
  });

  test('species are absent beyond their seasonal spread', () => {
    const field = hostField('corn');
    const beyond = wildlifePressure(SEED, { ...baseClock, day: 340 }, field);
    expect(beyond['goose']).toBe(0);
    expect(beyond['crow']).toBe(0);
    expect(wildlifePressure(SEED, baseClock, field)['deer']).toBeGreaterThan(0);
  });

  test('remaining-damage helper reports the surviving fraction', () => {
    const control: WildlifeControlRecord = {
      id: 'WC-BIOFIX',
      controlId: 'deer_fence',
      installedYearIndex: 0,
      installedDay: baseClock.day,
    };
    const field = {
      ...hostField('corn'),
      wildlife: { controls: [control], observations: [] },
    } as unknown as FieldState;
    expect(controlEfficacy(control, baseClock)).toBe(0.78);
    expect(
      wildlifeDamageRemainingForSpecies(field, 'deer', baseClock),
    ).toBeCloseTo(0.22, 6);
    expect(wildlifeDamageRemainingForSpecies(field, 'vole', baseClock)).toBe(1);
  });

  test('the damage cap is reachable at published damage bands', () => {
    const sum = WILDLIFE_IDS.reduce(
      (total, id) => total + WILDLIFE_PROFILES[id].damagePerAnimalDay,
      0,
    );
    expect(sum).toBeGreaterThan(MAX_WILDLIFE_DAMAGE_SHARE);
    expect(MAX_WILDLIFE_DAMAGE_SHARE).toBeLessThan(0.4);
    const field = {
      ...hostField('soybean'),
      wildlife: { controls: [], observations: [] },
    } as unknown as FieldState;
    const factor = wildlifeFieldFactor(field, baseClock, SEED);
    expect(factor).toBeGreaterThanOrEqual(1 - MAX_WILDLIFE_DAMAGE_SHARE);
  });

  test('economic payback uses only the control target species', () => {
    const birdNet = WILDLIFE_CONTROLS.bird_netting;
    const cross = wildlifeTreatmentDecision(birdNet, 0.9, 100_000, {
      deer: 0.9,
      crow: 0,
      goose: 0,
    });
    expect(cross.preventableLossCentsPerAcre).toBe(0);
    expect(cross.treat).toBe(false);
    const targeted = wildlifeTreatmentDecision(birdNet, 0, 100_000, {
      deer: 0,
      crow: 0.9,
      goose: 0,
    });
    expect(targeted.preventableLossCentsPerAcre).toBeGreaterThan(0);
    // Payback prices the season loss the damage path actually applies, so a
    // 0.9 crow sighting does not repay a 3,400 c/acre net on a 100,000 c/acre
    // crop; the threshold sits far above the attainable pressure band.
    expect(targeted.treat).toBe(false);
    expect(targeted.economicThreshold).toBeGreaterThan(1);
    expect(targeted.netBenefitCentsPerAcre).toBeLessThan(0);
    expect(targetObservedPressure(birdNet, { deer: 0.9, crow: 0 })).toBe(0);
  });

  test('duplicate installs and below-payback installs are rejected', () => {
    const state = buildStartingState(catalog);
    const fieldIndex = state.fields.findIndex((field) => field.id === 'F-001');
    if (fieldIndex < 0) throw new Error('missing field');
    const field = observedField({ deer: 0.9 });
    const withSeam = {
      ...state,
      fields: state.fields.map((item, index) =>
        index === fieldIndex ? field : item,
      ),
    };
    const first = installWildlifeControl(
      withSeam,
      'F-001',
      'deer_fence',
      baseClock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const duplicate = installWildlifeControl(
      first.state,
      'F-001',
      'deer_fence',
      baseClock,
    );
    expect(duplicate).toMatchObject({
      ok: false,
      code: 'DUPLICATE_CONTROL',
      data: { enablingTool: 'get_wildlife_status' },
    });
    expect(isKnownToolCode('DUPLICATE_CONTROL')).toBe(true);
    expect(isDomainRejectionCode('DUPLICATE_CONTROL')).toBe(true);
    const below = installWildlifeControl(
      withSeam,
      'F-001',
      'deer_fence',
      baseClock,
      { requireEconomicPayback: true },
    );
    // Payback prices the integrated season loss: a 0.9 deer sighting cannot
    // repay a 5,200 c/acre fence on a 100,000 c/acre crop either.
    expect(below).toMatchObject({
      ok: false,
      code: 'BELOW_ECONOMIC_THRESHOLD',
      data: { enablingTool: 'scout_wildlife', observedPressure: 0.9 },
    });
    const noPayback = installWildlifeControl(
      {
        ...withSeam,
        fields: withSeam.fields.map((item, index) =>
          index === fieldIndex
            ? ({
                ...item,
                wildlife: {
                  controls: [],
                  observations: [
                    {
                      id: 'WS-LOW',
                      yearIndex: 0,
                      day: baseClock.day,
                      values: { deer: 0 },
                    },
                  ],
                },
              } as unknown as FieldState)
            : item,
        ),
      },
      'F-001',
      'deer_fence',
      baseClock,
      { requireEconomicPayback: true },
    );
    expect(noPayback).toMatchObject({
      ok: false,
      code: 'BELOW_ECONOMIC_THRESHOLD',
      data: { enablingTool: 'scout_wildlife', observedPressure: 0 },
    });
    expect(isDomainRejectionCode('BELOW_ECONOMIC_THRESHOLD')).toBe(true);
  });

  test('alerts publish a provider-visible enabling tool', () => {
    const state = buildStartingState(catalog);
    const field = observedField({ deer: 0.9 });
    const alerts = wildlifeAlerts({
      ...state,
      clock: baseClock,
      fields: [field, ...state.fields.slice(1)],
    });
    const pressure = alerts.find((alert) => alert.enablingTool !== undefined);
    expect(pressure?.enablingTool).toBe('install_wildlife_control');
    expect(
      validateRegisteredToolReference(pressure?.enablingTool ?? '').ok,
    ).toBe(true);
  });

  test('a stale sighting does not rewrite hidden-pressure damage', () => {
    const makeField = (observationDay: number): FieldState =>
      ({
        ...hostField('corn'),
        wildlife: {
          controls: [],
          observations: [
            {
              id: `WS-${observationDay}`,
              yearIndex: 0,
              day: observationDay,
              values: { deer: 0.9 },
            },
          ],
        },
      }) as unknown as FieldState;
    const clock = { ...baseClock, day: 100 };
    expect(wildlifeFieldFactor(makeField(1), clock, SEED)).toBe(
      wildlifeFieldFactor(makeField(100), clock, SEED),
    );
  });
});
