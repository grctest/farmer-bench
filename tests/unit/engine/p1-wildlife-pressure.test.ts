/** P1 hidden-pressure integrity: damage follows pressure, controls only suppress. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  economicThresholdPressure,
  PEST_PROFILES,
  pestEconomicThresholdPressure,
  pestLossBand,
  pestStressSensitivity,
  pestTreatmentDecision,
} from '../../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  installWildlifeControl,
  wildlifeFieldFactor,
  wildlifePressure,
} from '../../../src/farmbench/engine/wildlife.ts';

// @lat: [[unit-engine#Engine unit tests#p1-wildlife-pressure]]
const catalog = await loadCatalogBundle();
const SEED = 'p1-hidden-pressure';

describe('P1 hidden wildlife pressure', () => {
  test('a scout-only field suffers damage without buying a control', () => {
    const state = buildStartingState(catalog);
    const base = state.fields[0];
    if (base === undefined) throw new TypeError('no field');
    let day = 1;
    for (let candidate = 100; candidate <= 300; candidate += 1) {
      const clock = { ...state.clock, day: candidate };
      const field = {
        ...base,
        cropStand: { cropId: 'corn', plantingYear: 0, plantingDay: 1 },
      } as typeof base;
      if ((wildlifePressure(SEED, clock, field)['deer'] ?? 0) >= 0.5) {
        day = candidate;
        break;
      }
    }
    const clock = { ...state.clock, day };
    const field = {
      ...base,
      cropStand: { cropId: 'corn', plantingYear: 0, plantingDay: 1 },
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-P1',
            yearIndex: clock.yearIndex,
            day: clock.day,
            values: { deer: 0.5 },
          },
        ],
      },
    } as unknown as FieldState;
    const scoutOnly = wildlifeFieldFactor(field, clock, SEED);
    expect(scoutOnly).toBeLessThan(1);
    const stateWithSeam = {
      ...state,
      clock,
      fields: [field, ...state.fields.slice(1)],
    };
    const installed = installWildlifeControl(
      stateWithSeam,
      field.id,
      'deer_fence',
      clock,
    );
    expect(installed.ok).toBe(true);
    if (!installed.ok) return;
    const protectedField = installed.state.fields.find(
      (candidate) => candidate.id === field.id,
    );
    expect(protectedField).toBeDefined();
    if (protectedField === undefined) return;
    const withControl = wildlifeFieldFactor(protectedField, clock, SEED);
    expect(withControl).toBeGreaterThan(scoutOnly);
    expect(withControl).toBeLessThanOrEqual(1);
  });

  test('the published pest economics helpers now drive live decisions', () => {
    const profile = PEST_PROFILES['corn_rootworm'];
    if (profile === undefined) throw new TypeError('no profile');
    const decision = pestTreatmentDecision({
      profile,
      pressure: 0.8,
      cropValueCentsPerAcre: 100_000,
      cropId: 'corn',
    });
    const threshold = pestEconomicThresholdPressure({
      profile,
      cropValueCentsPerAcre: 100_000,
      pestSensitivity: pestStressSensitivity('corn'),
    });
    expect(decision.economicThreshold).toBeCloseTo(threshold, 3);
    // The threshold follows the live `pestQuality` exponent channel, so it
    // sits above the linear break-even the old helper would have published.
    expect(decision.economicThreshold).toBeGreaterThan(
      economicThresholdPressure({
        cropValueCentsPerAcre: 100_000,
        maxYieldLossPct: profile.maxYieldLossPct,
        treatmentCostCentsPerAcre: profile.treatmentCostCentsPerAcre,
        treatmentEfficacy: profile.treatmentEfficacy,
      }),
    );
    expect(
      pestLossBand({
        profile,
        cropValueCentsPerAcre: 100_000,
        pressure: 0.8,
      }).preventableLossCentsPerAcre,
    ).toBeGreaterThan(0);
  });
});
