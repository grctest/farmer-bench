/** Predatory-mite beneficial-release regressions for P-01..P-10. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { SOURCE_REGISTER } from '../../../src/farmbench/catalog/source-register.ts';
import {
  activeBeneficialReleaseView,
  BENEFICIAL_PROFILES,
  beneficialInputProductId,
  beneficialTargetsCrop,
  cropRelevantBeneficialSuppression,
  isActiveBeneficialRelease,
  releaseBeneficials,
} from '../../../src/farmbench/engine/beneficials.ts';
import {
  PEST_PROFILES,
  pestObservationAlerts,
} from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertCropAnimalCareState,
  assertHistoryAndGradedLots,
} from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'predatory-mite-regression';
const FIELD = 'F-001';

function stand(
  cropId: string,
  stage: 'vegetative' | 'grain_fill' = 'vegetative',
) {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 50,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 1000,
        harvestCostCentsPerUnit: 100,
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
  stage: 'vegetative' | 'grain_fill' = 'vegetative',
): FarmState {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === FIELD
        ? { ...candidate, cropStand: stand(cropId, stage) }
        : candidate,
    ) as FarmState['fields'],
  };
}

function invokeRelease(state: FarmState, args: Record<string, unknown>) {
  const tool = findTool('release_beneficials');
  if (tool === undefined) throw new Error('missing release_beneficials');
  return tool.invoke(state, args, { catalog, seed: SEED });
}

describe('P-01 consumed lot value is written down', () => {
  test('a two-unit lot loses one unit of book value and leaves zero at zero units', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const withLot: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-MITE-1',
          productId: beneficialInputProductId('predatory_mite'),
          quantity: 2,
          unit: 'each',
          valueCents: 4000,
        },
      ],
    };
    const once = releaseBeneficials(
      withLot,
      FIELD,
      'predatory_mite',
      withLot.clock,
    );
    expect(once.ok).toBe(true);
    if (!once.ok) return;
    expect(once.state.inventory[0]?.quantity).toBe(1);
    expect(once.state.inventory[0]?.valueCents).toBe(2000);

    const twice = releaseBeneficials(once.state, FIELD, 'predatory_mite', {
      ...once.state.clock,
      day: once.state.clock.day + 1,
    });
    expect(twice.ok).toBe(true);
    if (!twice.ok) return;
    expect(twice.state.inventory[0]?.quantity).toBe(0);
    expect(twice.state.inventory[0]?.valueCents).toBe(0);
    expect(() => assertHistoryAndGradedLots(twice.state)).not.toThrow();
  });

  test('the zero-quantity value invariant rejects a stale lot value', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const stale: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-MITE-STALE',
          productId: beneficialInputProductId('predatory_mite'),
          quantity: 0,
          unit: 'each',
          valueCents: 2000,
        },
      ],
    };
    expect(() => assertHistoryAndGradedLots(stale)).toThrow(
      /carries value with no units left/,
    );
  });

  test('a refused release leaves quantity and value untouched', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const broke: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 0 },
      inventory: [
        {
          id: 'LOT-MITE-2',
          productId: beneficialInputProductId('predatory_mite'),
          quantity: 2,
          unit: 'each',
          valueCents: 4000,
        },
      ],
    };
    const refused = releaseBeneficials(
      broke,
      FIELD,
      'predatory_mite',
      broke.clock,
    );
    expect(refused).toEqual({ ok: false, code: 'INSUFFICIENT_FUNDS' });
    expect(broke.inventory[0]?.quantity).toBe(2);
    expect(broke.inventory[0]?.valueCents).toBe(4000);
  });
});

describe('P-02 target metadata matches the profile', () => {
  test('the source register names two-spotted spider mite on soybean', () => {
    const row = SOURCE_REGISTER.find(
      (entry) => entry.constantId === 'beneficial-predatory-mite-release-band',
    );
    expect(row).toBeDefined();
    const range = String(row?.applicableRange ?? '');
    expect(range).toContain('two-spotted spider mite');
    expect(range).toContain('soybean');
    expect(range).not.toContain('gray leaf spot');
    expect(range).not.toContain('corn');
  });

  test('every beneficial target resolves to a pest profile on a host crop', () => {
    for (const profile of Object.values(BENEFICIAL_PROFILES)) {
      for (const target of profile.targetPestIds) {
        const pest = PEST_PROFILES[target];
        expect(pest).toBeDefined();
        expect(pest?.cropIds?.length ?? 0).toBeGreaterThan(0);
      }
    }
    expect(BENEFICIAL_PROFILES.predatory_mite.targetPestIds).toEqual([
      'two_spotted_spider_mite',
    ]);
    expect(beneficialTargetsCrop('predatory_mite', 'soybean')).toBe(true);
    expect(beneficialTargetsCrop('predatory_mite', 'corn')).toBe(false);
  });

  test('a predatory-mite release on corn is refused as incompatible', () => {
    const state = withStand(buildStartingState(catalog), 'corn');
    const result = invokeRelease(state, {
      fieldId: FIELD,
      beneficialId: 'predatory_mite',
    });
    expect(result.code).toBe('INCOMPATIBLE_BENEFICIAL');
    expect((result.data as Record<string, unknown>)['targetPestIds']).toEqual([
      'two_spotted_spider_mite',
    ]);
  });
});

describe('P-03 documentation names the settlement seam', () => {
  test('the Beneficial insects section names the settlement seam', () => {
    const doc = readFileSync('lat.md/precision-agronomy.md', 'utf8');
    expect(doc).toContain('fieldPestSuppression');
    expect(doc).toContain('cropRelevantBeneficialSuppression');
    expect(doc).toContain('beneficialFieldFactor');
    expect(doc).not.toContain(
      'beneficialFieldFactor scales pest damage in fieldPestQuality',
    );
  });
});

describe('P-04 one economic price at the lot path', () => {
  test('a pre-bought lot is credited against the per-acre band', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const bandCents = 2000 * Math.round(field.acres);
    const withLot: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-MITE-3',
          productId: beneficialInputProductId('predatory_mite'),
          quantity: 1,
          unit: 'each',
          valueCents: 2000,
        },
      ],
    };
    const result = releaseBeneficials(
      withLot,
      FIELD,
      'predatory_mite',
      withLot.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.costCents).toBe(bandCents);
    expect(result.lotId).toBe('LOT-MITE-3');
    expect(result.state.finance.cashCents).toBe(
      base.finance.cashCents - (bandCents - 2000),
    );
    const payout = base.finance.cashCents - result.state.finance.cashCents;
    expect(payout + 2000).toBe(bandCents);

    const noLot = releaseBeneficials(base, FIELD, 'predatory_mite', base.clock);
    expect(noLot.ok).toBe(true);
    if (!noLot.ok) return;
    expect(noLot.costCents).toBe(bandCents);
    expect(noLot.state.finance.cashCents).toBe(
      base.finance.cashCents - bandCents,
    );
  });
});

describe('P-05 truncated window is reported', () => {
  test('a day-350 release reports untilDay 365, truncated, 16 effective days', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const late: FarmState = { ...base, clock: { ...base.clock, day: 350 } };
    const payload = invokeRelease(late, {
      fieldId: FIELD,
      beneficialId: 'predatory_mite',
    });
    expect(payload.code).toBe('OK');
    expect(payload.data).toMatchObject({
      untilDay: 365,
      windowTruncated: true,
      effectiveDays: 16,
    });
  });

  test('a day-1 release reports untilDay 28, not truncated, 28 effective days', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const day1: FarmState = { ...base, clock: { ...base.clock, day: 1 } };
    const payload = invokeRelease(day1, {
      fieldId: FIELD,
      beneficialId: 'predatory_mite',
    });
    expect(payload.code).toBe('OK');
    expect(payload.data).toMatchObject({
      untilDay: 28,
      windowTruncated: false,
      effectiveDays: 28,
    });
  });
});

describe('P-06 settlement-accurate suppression readout', () => {
  test('the release result suppression is the pressured-guild factor', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'predatory_mite',
    });
    expect(payload.code).toBe('OK');
    expect((payload.data as Record<string, unknown>)['suppression']).toBe(0.75);
  });

  test('with no pressured guild the settlement factor is exactly 1', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const released = releaseBeneficials(
      base,
      FIELD,
      'predatory_mite',
      base.clock,
    );
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    const releasedField = released.state.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    if (releasedField === undefined) throw new Error('missing field');
    expect(
      cropRelevantBeneficialSuppression(
        releasedField,
        'soybean',
        released.state.clock,
        [],
      ),
    ).toBe(1);
    expect(
      cropRelevantBeneficialSuppression(
        releasedField,
        'soybean',
        released.state.clock,
        ['two_spotted_spider_mite'],
      ),
    ).toBe(0.75);
    // Unreleased sibling field stays neutral.
    expect(
      cropRelevantBeneficialSuppression(field, 'soybean', base.clock, [
        'two_spotted_spider_mite',
      ]),
    ).toBe(1);
  });
});

describe('P-07 threshold alert offers the biological alternative', () => {
  function withSoybeanScoutPressure(base: FarmState): FarmState {
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    return {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              scoutingHistory: [
                {
                  id: 'SCOUT-MITE',
                  yearIndex: base.clock.yearIndex,
                  day: base.clock.day,
                  pressure: 0.9,
                  uncertainty: 0.08,
                  source: 'walk' as const,
                },
              ],
            }
          : candidate,
      ) as FarmState['fields'],
    };
  }

  test('a pressured soybean field advertises release_beneficials', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const state = withSoybeanScoutPressure(base);
    const alerts = pestObservationAlerts(state);
    const biological = alerts.filter(
      (alert) => alert.enablingTool === 'release_beneficials',
    );
    expect(biological.length).toBeGreaterThan(0);
  });

  test('an active beneficial removes the redundant release alert', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const state = withSoybeanScoutPressure(base);
    const released = releaseBeneficials(
      state,
      FIELD,
      'lady_beetle',
      state.clock,
    );
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    const alerts = pestObservationAlerts(released.state);
    expect(
      alerts.some((alert) => alert.enablingTool === 'release_beneficials'),
    ).toBe(false);
  });

  test('no alert offers predatory_mite on a corn field', () => {
    const base = withStand(buildStartingState(catalog), 'corn');
    const state = withSoybeanScoutPressure(base);
    const alerts = pestObservationAlerts(state);
    for (const alert of alerts) {
      expect(alert.message).not.toContain('predatory_mite');
    }
  });
});

describe('P-08 actionable refusals', () => {
  test('unknown product lists valid ids and an enabling tool', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const unknown = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'nope',
    });
    expect(unknown.code).toBe('UNKNOWN_PRODUCT');
    expect(unknown.data).toMatchObject({
      validBeneficialIds: Object.keys(BENEFICIAL_PROFILES),
      enablingTool: 'get_observation',
    });
  });

  test('engine refusals name a reason and recovery tool', () => {
    const unplanted = buildStartingState(catalog);
    const noCrop = invokeRelease(unplanted, {
      fieldId: FIELD,
      beneficialId: 'predatory_mite',
    });
    expect(noCrop.code).toBe('NO_ACTIVE_CROP');
    expect((noCrop.data as Record<string, unknown>)['reason']).toBe(
      'field has no active crop',
    );
    expect((noCrop.data as Record<string, unknown>)['enablingTool']).toBe(
      'plant_field',
    );

    const base = withStand(buildStartingState(catalog), 'soybean');
    const ok = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'predatory_mite',
    });
    expect(ok.code).toBe('OK');
    expect(ok.data).not.toHaveProperty('reason');
    expect(ok.data).not.toHaveProperty('enablingTool');
  });
});

describe('P-09 expired release history is retained', () => {
  test('a new release appends without dropping expired records', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const old = Array.from({ length: 6 }, (_, index) => ({
      id: `B-OLD-${index}`,
      beneficialId: 'predatory_mite',
      releasedYearIndex: base.clock.yearIndex - 1,
      releasedDay: 1,
      untilDay: 10,
    }));
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD ? { ...field, beneficials: old } : field,
      ) as FarmState['fields'],
    };
    const result = releaseBeneficials(
      state,
      FIELD,
      'predatory_mite',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = result.state.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    expect(field?.beneficials).toHaveLength(7);
    expect(field?.beneficials?.[0]?.id).toBe('B-OLD-0');
    if (field === undefined) throw new Error('missing field');
    const view = activeBeneficialReleaseView(field, state.clock);
    expect(view).toHaveLength(1);
    expect(view[0]?.id).toBe(field.beneficials?.[6]?.id);
    expect(view[0]?.targetPestIds).toEqual(['two_spotted_spider_mite']);
  });
});

describe('P-10 invariant bounds', () => {
  test('releasedDay and releasedYearIndex are bounded', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const withRelease = (patch: Record<string, unknown>): FarmState => ({
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              beneficials: [
                {
                  id: 'B-BAD',
                  beneficialId: 'predatory_mite',
                  releasedYearIndex: 0,
                  releasedDay: 1,
                  untilDay: 10,
                  ...patch,
                },
              ],
            }
          : field,
      ) as FarmState['fields'],
    });
    expect(() => assertCropAnimalCareState(withRelease({}))).not.toThrow();
    expect(() =>
      assertCropAnimalCareState(withRelease({ releasedDay: 0 })),
    ).toThrow(/beneficial release/);
    expect(() =>
      assertCropAnimalCareState(withRelease({ releasedDay: 366 })),
    ).toThrow(/beneficial release/);
    expect(() =>
      assertCropAnimalCareState(withRelease({ releasedYearIndex: -1 })),
    ).toThrow(/beneficial release/);
    const release = {
      id: 'B-1',
      beneficialId: 'predatory_mite',
      releasedYearIndex: 0,
      releasedDay: 1,
      untilDay: 28,
    };
    const clock = { yearIndex: 0, day: 1, phase: 'morning' as const, ticks: 0 };
    expect(isActiveBeneficialRelease(release, clock)).toBe(true);
    expect(isActiveBeneficialRelease(release, { ...clock, day: 29 })).toBe(
      false,
    );
  });
});
