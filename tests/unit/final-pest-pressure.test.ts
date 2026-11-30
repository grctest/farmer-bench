/** Acceptance: profile-aware live pressure, pest alerts, DON risk and lime credit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  fieldPestQuality,
  pestPressureComponents,
} from '../../src/farmbench/engine/agronomy.ts';
import {
  donAdjustedMycotoxinRisk,
  MALTING_DON_REJECT_RISK_PCT,
} from '../../src/farmbench/engine/crop-quality.ts';
import {
  advancePestPressureAccumulator,
  createPestPressureAccumulator,
  PEST_PROFILES,
  type PestUpdate,
  pestAccumulatorPressure,
  pestObservationAlerts,
  pestPressureIncidentView,
  pestSettledValueFactor,
} from '../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { applyLime, createSoil } from '../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

describe('final pest: live pressure follows the selected profile', () => {
  test('only the selected guild contributes and susceptible stages gate it', () => {
    const profile = PEST_PROFILES['corn_rootworm'];
    if (profile === undefined) throw new Error('missing profile');
    const vegetative = pestPressureComponents(
      'seed',
      150,
      FIELD,
      'corn',
      30,
      profile,
      'vegetative',
    );
    expect(vegetative.insects).toBeGreaterThan(0);
    expect(vegetative.weeds).toBe(0);
    expect(vegetative.disease).toBe(0);
    const flowering = pestPressureComponents(
      'seed',
      150,
      FIELD,
      'corn',
      30,
      profile,
      'flowering',
    );
    expect(flowering).toEqual({ weeds: 0, insects: 0, disease: 0 });
    expect(
      fieldPestQuality(
        'seed',
        150,
        FIELD,
        'corn',
        30,
        false,
        false,
        false,
        false,
        0,
        0,
        1,
        1,
        1,
        1,
        profile,
        'flowering',
      ),
    ).toBe(1);
  });
});

describe('final pest: observation alert', () => {
  test('an above-threshold scouting read publishes an actionable alert', () => {
    const base: FarmState = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: {
                ...field.cropStand,
                cropId: 'corn',
                stage: 'vegetative',
              },
              scoutingHistory: [
                {
                  id: 'SCOUT-HIGH',
                  yearIndex: base.clock.yearIndex,
                  day: base.clock.day,
                  pressure: 0.9,
                  uncertainty: 0.08,
                  source: 'walk' as const,
                },
              ],
            }
          : field,
      ) as FarmState['fields'],
    };
    const alerts = pestObservationAlerts(state);
    expect(alerts.some((alert) => alert.id.includes('corn_rootworm'))).toBe(
      true,
    );
    expect(alerts[0]?.enablingTool).toBe('spray_field');
  });
});

// @lat: [[unit-engine#Engine unit tests#pest pressure]]
describe('final pest: bounded accumulated pressure posts graduated loss', () => {
  test('consecutive wet days accrue a capped pressure and an incident loss', () => {
    const update: PestUpdate = {
      untreatedWeedGrowth: 0,
      untreatedInsectGrowth: 0,
      untreatedDiseaseGrowth: 1,
      herbicideEfficacy: 0,
      insecticideEfficacy: 0,
      fungicideEfficacy: 0,
    };
    let accumulator = createPestPressureAccumulator();
    for (let day = 1; day <= 8; day += 1) {
      accumulator = advancePestPressureAccumulator(accumulator, update, {
        day,
      });
    }
    const view = pestPressureIncidentView(accumulator);
    expect(view.lossPosted).toBe(true);
    expect(view.lossCount).toBe(8);
    expect(view.lastLossDay).toBe(8);
    expect(pestAccumulatorPressure(accumulator).disease).toBe(1);

    const profile = PEST_PROFILES['potato_late_blight'];
    if (profile === undefined) throw new Error('missing profile');
    const pressure = pestAccumulatorPressure(accumulator).disease;
    const graduated = pestSettledValueFactor({
      profile,
      pressure,
      consecutiveDays: accumulator.consecutiveDays,
    });
    const full = pestSettledValueFactor({ profile, pressure });
    expect(graduated).toBeGreaterThan(full);
  });
});

describe('final pest: Fusarium DON risk reaches the mycotoxin index', () => {
  test('field-derived DON risk raises an otherwise clean storage index', () => {
    expect(donAdjustedMycotoxinRisk(0, 80)).toBe(80);
    expect(donAdjustedMycotoxinRisk(20, 80)).toBe(80);
    expect(donAdjustedMycotoxinRisk(70, 20)).toBe(70);
    expect(donAdjustedMycotoxinRisk(0, undefined)).toBe(0);
    expect(MALTING_DON_REJECT_RISK_PCT).toBe(50);
  });
});

describe('final inputs: incorporated lime takes full pH credit', () => {
  test('a full incorporated rate reaches the neutral target', () => {
    const loam = createSoil('loam');
    const incorporated = applyLime(loam, 2);
    expect(incorporated.ph).toBeCloseTo(6.8, 6);
    const surface = applyLime(loam, 0.6);
    expect(surface.ph).toBeGreaterThan(loam.ph);
    expect(surface.ph).toBeLessThan(incorporated.ph);
  });
});
