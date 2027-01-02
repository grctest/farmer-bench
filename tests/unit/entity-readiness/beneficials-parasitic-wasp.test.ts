/** Parasitic wasp beneficial-release regressions for PW-01..PW-10. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  activeBeneficialReleaseView,
  BENEFICIAL_PROFILES,
  beneficialEconomicsAdvisory,
  beneficialFieldEligibility,
  beneficialInputProductId,
  cropRelevantBeneficialSuppression,
  isActiveBeneficialRelease,
  releaseBeneficials,
} from '../../../src/farmbench/engine/beneficials.ts';
import { pestObservationAlerts } from '../../../src/farmbench/engine/pests.ts';
import {
  createCropStand,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertCropAnimalCareState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();
const SEED = 'parasitic-wasp-regression';
const FIELD = 'F-001';

type CornStage = 'emergence' | 'vegetative' | 'flowering' | 'grain_fill';

function stand(cropId: string, stage: CornStage = 'vegetative') {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1425,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 220,
      yieldUnit: 'bu',
      sensitivities: sensitivitiesForCrop(cropId),
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 40,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage,
    gddAccrued: 150,
  };
}

function withStand(
  state: FarmState,
  cropId: string,
  stage: CornStage = 'vegetative',
): FarmState {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === FIELD
        ? { ...candidate, cropStand: stand(cropId, stage) }
        : candidate,
    ),
  };
}

function invokeRelease(state: FarmState, args: Record<string, unknown>) {
  const tool = findTool('release_beneficials');
  if (tool === undefined) throw new Error('missing release_beneficials');
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error('missing field');
  return field;
}

describe('PW-01 corn_rootworm threshold alert offers the release alternative', () => {
  test('a corn rootworm alert advertises release_beneficials and parasitic_wasp', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                {
                  id: 'SCOUT-ROOTWORM',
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
    const biological = alerts.filter(
      (alert) => alert.enablingTool === 'release_beneficials',
    );
    expect(biological.length).toBeGreaterThan(0);
    expect(biological[0]?.message).toContain('parasitic_wasp');
  });

  test('a crop with no published beneficial does not advertise release_beneficials', () => {
    const base = withStand(buildStartingState(catalog), 'winter_wheat', 'flowering');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                {
                  id: 'SCOUT-BLIGHT',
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
    expect(
      alerts.some((alert) => alert.enablingTool === 'release_beneficials'),
    ).toBe(false);
  });
});

describe('PW-02 stage-aware eligibility', () => {
  test('a corn stand past the rootworm window is refused before any charge', () => {
    const base = withStand(buildStartingState(catalog), 'corn', 'flowering');
    const cashBefore = base.finance.cashCents;
    const result = releaseBeneficials(
      base,
      FIELD,
      'parasitic_wasp',
      base.clock,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('STAGE_INELIGIBLE');

    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(payload.code).toBe('STAGE_INELIGIBLE');
    expect((payload.data as Record<string, unknown>)['enablingTool']).toBe(
      'scout_field',
    );
    expect(payload.state.finance.cashCents).toBe(cashBefore);
    expect(
      beneficialFieldEligibility(fieldOf(base), 'parasitic_wasp', base.clock),
    ).toMatchObject({ eligible: false, reason: 'STAGE_INELIGIBLE' });
  });

  test('an emergence corn stand releases, charges the band and reports 0.6 suppression', () => {
    const base = withStand(buildStartingState(catalog), 'corn', 'emergence');
    const field = fieldOf(base);
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(payload.code).toBe('OK');
    expect(payload.data).toMatchObject({
      priceBasis: 'per_acre',
      costCents: 2600 * Math.round(field.acres),
      suppression: 0.6,
    });
  });

  test('STAGE_INELIGIBLE is a registered domain rejection', () => {
    expect(isKnownToolCode('STAGE_INELIGIBLE')).toBe(true);
    expect(isDomainRejectionCode('STAGE_INELIGIBLE')).toBe(true);
  });
});

describe('PW-03 economic viability advisory', () => {
  test('the published advisory discloses a break-even pressure above the pressure range', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const advisory = beneficialEconomicsAdvisory(
      fieldOf(base),
      'parasitic_wasp',
    );
    expect(advisory).toBeDefined();
    if (advisory === undefined) return;
    expect(advisory.breakEven).toBe(false);
    expect(advisory.costCentsPerAcre).toBe(2600);
    expect(advisory.maxYieldBenefitCentsPerAcre).toBeLessThan(2600);
    expect(advisory.breakEvenPressure).toBeGreaterThan(1);
    expect(advisory.basis).toBe('advisory-projection');
    expect(advisory.note).toContain('break-even pressure');
    // The same advisory is published to the agent on release and eligibility.
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(payload.code).toBe('OK');
    expect(
      (payload.data as Record<string, unknown>)['economics'],
    ).toMatchObject({ breakEven: false });
    expect(
      beneficialFieldEligibility(fieldOf(base), 'parasitic_wasp', base.clock)
        .economics,
    ).toMatchObject({ breakEven: false });
  });

  test('no positive economic recommendation is published for a no-pressure crop', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const advisory = beneficialEconomicsAdvisory(
      fieldOf(base),
      'parasitic_wasp',
    );
    expect(advisory?.breakEven).toBe(false);
    expect(advisory?.note).toContain('does not break even');
    // A crop the beneficial cannot target publishes no invented economics.
    expect(
      beneficialEconomicsAdvisory(
        fieldOf(withStand(buildStartingState(catalog), 'potato')),
        'parasitic_wasp',
      ),
    ).toBeUndefined();
  });
});

describe('PW-04 no double charge for a consumed lot', () => {
  test('a pre-bought parasitic wasp lot credits the per-acre band', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const field = fieldOf(base);
    const bandCents = 2600 * Math.round(field.acres);
    const withLot: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-WASP',
          productId: beneficialInputProductId('parasitic_wasp'),
          quantity: 1,
          unit: 'each',
          valueCents: 2600,
        },
      ],
    };
    const result = releaseBeneficials(
      withLot,
      FIELD,
      'parasitic_wasp',
      withLot.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.costCents).toBe(bandCents);
    expect(result.lotId).toBe('LOT-WASP');
    expect(result.state.inventory[0]?.quantity).toBe(0);
    expect(result.state.finance.cashCents).toBe(
      base.finance.cashCents - (bandCents - 2600),
    );
  });

  test('a release with no lot still charges the full band', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const field = fieldOf(base);
    const result = releaseBeneficials(
      base,
      FIELD,
      'parasitic_wasp',
      base.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.costCents).toBe(2600 * Math.round(field.acres));
    expect(result.lotId).toBeUndefined();
  });
});

describe('PW-05 truncated season window', () => {
  test('a day-350 parasitic wasp release reports a 16-day truncated window', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const late: FarmState = { ...base, clock: { ...base.clock, day: 350 } };
    const result = releaseBeneficials(
      late,
      FIELD,
      'parasitic_wasp',
      late.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.windowTruncated).toBe(true);
    expect(result.effectiveDays).toBe(16);
    const payload = invokeRelease(late, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(payload.code).toBe('OK');
    expect(payload.data).toMatchObject({
      windowTruncated: true,
      effectiveDays: 16,
    });
  });

  test('a day-1 release reports the full 25-day window and band cost', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const field = fieldOf(base);
    const result = releaseBeneficials(
      base,
      FIELD,
      'parasitic_wasp',
      base.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.windowTruncated).toBe(false);
    expect(result.effectiveDays).toBe(25);
    expect(result.costCents).toBe(2600 * Math.round(field.acres));
  });
});

describe('PW-06 duplicate active beneficial on a later day', () => {
  test('an overlapping release reports marginalSuppression 0, a post-expiry release adds suppression', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const day10: FarmState = { ...base, clock: { ...base.clock, day: 10 } };
    const first = releaseBeneficials(
      day10,
      FIELD,
      'parasitic_wasp',
      day10.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.marginalSuppression).toBe(0.4);
    const day11: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 11 },
    };
    const second = releaseBeneficials(
      day11,
      FIELD,
      'parasitic_wasp',
      day11.clock,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.marginalSuppression).toBe(0);
    const day40: FarmState = {
      ...second.state,
      clock: { ...second.state.clock, day: 40 },
    };
    const third = releaseBeneficials(
      day40,
      FIELD,
      'parasitic_wasp',
      day40.clock,
    );
    expect(third.ok).toBe(true);
    if (!third.ok) return;
    expect(third.marginalSuppression).toBe(0.4);
  });
});

describe('PW-07 documentation accuracy', () => {
  test('lat.md names the settlement seam', () => {
    const doc = readFileSync('lat.md/precision-agronomy.md', 'utf8');
    expect(doc).toContain('fieldPestSuppression');
    expect(doc).toContain('cropRelevantBeneficialSuppression');
    expect(doc).not.toContain(
      'beneficialFieldFactor scales pest damage in fieldPestQuality',
    );
  });
});

describe('PW-08 release history and invariant bounds', () => {
  test('expired releases stay in history while the active view shows only the new one', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const old = Array.from({ length: 6 }, (_, index) => ({
      id: `B-OLD-${index}`,
      beneficialId: 'parasitic_wasp',
      releasedYearIndex: base.clock.yearIndex - 1,
      releasedDay: 1,
      untilDay: 10,
    }));
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD ? { ...field, beneficials: old } : field,
      ),
    };
    const result = releaseBeneficials(
      state,
      FIELD,
      'parasitic_wasp',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = fieldOf(result.state);
    expect(field.beneficials).toHaveLength(7);
    expect(field.beneficials?.[0]?.id).toBe('B-OLD-0');
    expect(field.beneficials?.[6]?.targetPestIds).toEqual(['corn_rootworm']);
    const view = activeBeneficialReleaseView(field, state.clock);
    expect(view).toHaveLength(1);
    expect(view[0]?.id).toBe(field.beneficials?.[6]?.id);
  });

  test('releasedDay and releasedYearIndex are bounded by invariants', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const withRelease = (patch: Record<string, unknown>): FarmState => ({
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              beneficials: [
                {
                  id: 'B-BAD',
                  beneficialId: 'parasitic_wasp',
                  releasedYearIndex: 0,
                  releasedDay: 1,
                  untilDay: 10,
                  ...patch,
                },
              ],
            }
          : field,
      ),
    });
    expect(() => assertCropAnimalCareState(withRelease({}))).not.toThrow();
    expect(() =>
      assertCropAnimalCareState(withRelease({ releasedDay: 0 })),
    ).toThrow(/beneficial release/);
    expect(() =>
      assertCropAnimalCareState(withRelease({ releasedYearIndex: -1 })),
    ).toThrow(/beneficial release/);
  });
});

describe('PW-09 actionable refusals', () => {
  test('unknown product lists valid ids and refusals name a reason and tool', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const unknown = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'nope',
    });
    expect(unknown.code).toBe('UNKNOWN_PRODUCT');
    expect(unknown.data).toMatchObject({
      validBeneficialIds: Object.keys(BENEFICIAL_PROFILES),
      enablingTool: 'get_observation',
    });
    const unplanted = buildStartingState(catalog);
    const noCrop = invokeRelease(unplanted, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(noCrop.code).toBe('NO_ACTIVE_CROP');
    const noCropData = noCrop.data as Record<string, unknown>;
    expect(typeof noCropData['reason']).toBe('string');
    expect(noCropData['enablingTool']).toBe('plant_field');

    const ok = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(ok.code).toBe('OK');
    expect(ok.data).not.toHaveProperty('reason');
    expect(ok.data).not.toHaveProperty('enablingTool');
  });

  test('a same-day duplicate field release is refused without charging', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const first = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(first.code).toBe('OK');
    const second = invokeRelease(first.state, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(second.data).toMatchObject({ code: 'DUPLICATE_RELEASE' });
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
  });
});

describe('PW-10 settlement-accurate suppression readout', () => {
  test('a susceptible corn stage with pressure reports the 0.6 settlement factor', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'parasitic_wasp',
    });
    expect(payload.code).toBe('OK');
    expect((payload.data as Record<string, unknown>)['suppression']).toBe(0.6);
  });

  test('no pressured guild returns a settlement-neutral factor', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const result = releaseBeneficials(
      base,
      FIELD,
      'parasitic_wasp',
      base.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = fieldOf(result.state);
    expect(
      cropRelevantBeneficialSuppression(field, 'corn', base.clock, []),
    ).toBe(1);
    expect(
      cropRelevantBeneficialSuppression(field, 'corn', base.clock, [
        'corn_rootworm',
      ]),
    ).toBe(0.6);
  });

  test('an expired release is inactive and active views filter it out', () => {
    const release = {
      id: 'B-1',
      beneficialId: 'parasitic_wasp',
      releasedYearIndex: 0,
      releasedDay: 1,
      untilDay: 25,
    };
    const clock = { yearIndex: 0, day: 1, phase: 'morning' as const, ticks: 0 };
    expect(isActiveBeneficialRelease(release, clock)).toBe(true);
    expect(isActiveBeneficialRelease(release, { ...clock, day: 26 })).toBe(
      false,
    );
  });
});
