/** Lady beetle beneficial-release regressions for M-01 and L-01..L-08. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  activeBeneficialReleaseView,
  BENEFICIAL_PROFILES,
  beneficialInputProductId,
  isActiveBeneficialRelease,
  releaseBeneficials,
} from '../../../src/farmbench/engine/beneficials.ts';
import { pestObservationAlerts } from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertCropAnimalCareState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'lady-beetle-regression';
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
    ),
  };
}

function invokeRelease(state: FarmState, args: Record<string, unknown>) {
  const tool = findTool('release_beneficials');
  if (tool === undefined) throw new Error('missing release_beneficials');
  return tool.invoke(state, args, { catalog, seed: SEED });
}

describe('M-01 aphid alert offers the release alternative', () => {
  test('a soybean aphid alert advertises release_beneficials and lady_beetle', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: stand('soybean'),
              scoutingHistory: [
                {
                  id: 'SCOUT-APHID',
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
    expect(biological[0]?.message).toContain('lady_beetle');
  });

  test('a pest with no published beneficial does not advertise release_beneficials', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: stand('canola', 'grain_fill'),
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
    expect(alerts.length).toBeGreaterThan(0);
    expect(
      alerts.some((alert) => alert.enablingTool === 'release_beneficials'),
    ).toBe(false);
  });
});

describe('L-01 truncated season window is reported', () => {
  test('a day-350 lady_beetle release reports a 16-day truncated window', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const late: FarmState = { ...base, clock: { ...base.clock, day: 350 } };
    const result = releaseBeneficials(late, FIELD, 'lady_beetle', late.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.windowTruncated).toBe(true);
    expect(result.effectiveDays).toBe(16);
    const payload = invokeRelease(late, {
      fieldId: FIELD,
      beneficialId: 'lady_beetle',
    });
    expect(payload.code).toBe('OK');
    expect(payload.data).toMatchObject({
      windowTruncated: true,
      effectiveDays: 16,
    });
  });

  test('a day-1 release reports the full 30-day window and band cost', () => {
    const state = withStand(buildStartingState(catalog), 'soybean');
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const result = releaseBeneficials(state, FIELD, 'lady_beetle', state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.windowTruncated).toBe(false);
    expect(result.effectiveDays).toBe(30);
    expect(result.costCents).toBe(1800 * Math.round(field.acres));
  });
});

describe('L-02 a consumed lot is credited against the per-acre band', () => {
  test('a pre-bought lot is not double charged and an empty inventory still succeeds', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const bandCents = 1800 * Math.round(field.acres);
    // A matching lot carries the 1,800c purchase value. Releasing must credit
    // that value against the per-acre band instead of charging the full band.
    const withLot: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-LADY',
          productId: beneficialInputProductId('lady_beetle'),
          quantity: 1,
          unit: 'each',
          valueCents: 1800,
        },
      ],
    };
    const result = releaseBeneficials(
      withLot,
      FIELD,
      'lady_beetle',
      withLot.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.costCents).toBe(bandCents);
    expect(result.lotId).toBe('LOT-LADY');
    expect(result.state.inventory[0]?.quantity).toBe(0);
    expect(result.state.finance.cashCents).toBe(
      base.finance.cashCents - (bandCents - 1800),
    );

    const noLot = releaseBeneficials(base, FIELD, 'lady_beetle', base.clock);
    expect(noLot.ok).toBe(true);
    if (!noLot.ok) return;
    expect(noLot.costCents).toBe(bandCents);
  });
});

describe('L-03 a second active release reports marginal suppression', () => {
  test('an overlapping release adds nothing, a post-expiry release does', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const day10: FarmState = { ...base, clock: { ...base.clock, day: 10 } };
    const first = releaseBeneficials(day10, FIELD, 'lady_beetle', day10.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.marginalSuppression).toBe(0.35);
    const day11: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 11 },
    };
    const second = releaseBeneficials(day11, FIELD, 'lady_beetle', day11.clock);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.marginalSuppression).toBe(0);
    const day50: FarmState = {
      ...second.state,
      clock: { ...second.state.clock, day: 50 },
    };
    const third = releaseBeneficials(day50, FIELD, 'lady_beetle', day50.clock);
    expect(third.ok).toBe(true);
    if (!third.ok) return;
    expect(third.marginalSuppression).toBe(0.35);
  });
});

describe('L-04 lat.md names the settlement seam', () => {
  test('the Beneficial insects section is not stale', () => {
    const doc = readFileSync('lat.md/precision-agronomy.md', 'utf8');
    expect(doc).toContain('fieldPestSuppression');
    expect(doc).toContain('cropRelevantBeneficialSuppression');
    expect(doc).not.toContain(
      'beneficialFieldFactor scales pest damage in fieldPestQuality',
    );
  });
});

describe('L-05 refusal payloads are actionable', () => {
  test('unknown product lists valid ids and refusals name a reason and tool', () => {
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
    const unplanted = buildStartingState(catalog);
    const noCrop = invokeRelease(unplanted, {
      fieldId: FIELD,
      beneficialId: 'lady_beetle',
    });
    expect(noCrop.code).toBe('NO_ACTIVE_CROP');
    const noCropData = noCrop.data as Record<string, unknown>;
    expect(typeof noCropData['reason']).toBe('string');
    expect(noCropData['enablingTool']).toBe('plant_field');

    const ok = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'lady_beetle',
    });
    expect(ok.code).toBe('OK');
    expect(ok.data).not.toHaveProperty('reason');
    expect(ok.data).not.toHaveProperty('enablingTool');
  });
});

describe('L-06 suppression readout follows pressured guilds', () => {
  test('a stage past the aphid window is refused as STAGE_INELIGIBLE', () => {
    const base = withStand(
      buildStartingState(catalog),
      'soybean',
      'grain_fill',
    );
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'lady_beetle',
    });
    expect(payload.code).toBe('STAGE_INELIGIBLE');
    expect((payload.data as Record<string, unknown>)['enablingTool']).toBe(
      'scout_field',
    );
  });

  test('a susceptible stage reports the 0.65 lady beetle factor', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'lady_beetle',
    });
    expect(payload.code).toBe('OK');
    expect((payload.data as Record<string, unknown>)['suppression']).toBe(0.65);
  });
});

describe('L-07 history, targets and invariants', () => {
  test('expired releases stay in history while the active view shows only the new one', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const old = Array.from({ length: 6 }, (_, index) => ({
      id: `B-OLD-${index}`,
      beneficialId: 'lady_beetle',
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
    const result = releaseBeneficials(state, FIELD, 'lady_beetle', state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = result.state.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    expect(field?.beneficials).toHaveLength(7);
    expect(field?.beneficials?.[0]?.id).toBe('B-OLD-0');
    expect(field?.beneficials?.[6]?.targetPestIds).toEqual(['soybean_aphid']);
    if (field === undefined) throw new Error('missing field');
    const view = activeBeneficialReleaseView(field, state.clock);
    expect(view).toHaveLength(1);
    expect(view[0]?.id).toBe(field.beneficials?.[6]?.id);
    expect(view[0]?.targetPestIds).toEqual(['soybean_aphid']);
  });

  test('releasedDay, releasedYearIndex and targetPestIds are bounded', () => {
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
                  beneficialId: 'lady_beetle',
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
    expect(() =>
      assertCropAnimalCareState(
        withRelease({ targetPestIds: ['no_such_pest'] }),
      ),
    ).toThrow(/beneficial release/);
  });

  test('a fixture release is active only inside its released-day window', () => {
    const release = {
      id: 'B-1',
      beneficialId: 'lady_beetle',
      releasedYearIndex: 0,
      releasedDay: 1,
      untilDay: 30,
    };
    const clock = { yearIndex: 0, day: 1, phase: 'morning' as const, ticks: 0 };
    expect(isActiveBeneficialRelease(release, clock)).toBe(true);
    expect(isActiveBeneficialRelease(release, { ...clock, day: 31 })).toBe(
      false,
    );
  });
});
