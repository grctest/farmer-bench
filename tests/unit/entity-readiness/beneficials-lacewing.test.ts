/** Lacewing beneficial-release regressions for LW-02, LW-03, LW-05,
 * LW-07, LW-08, LW-09 and LW-10. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  BENEFICIAL_PROFILES,
  beneficialFieldEligibility,
  beneficialInputProductId,
  releaseBeneficials,
} from '../../../src/farmbench/engine/beneficials.ts';
import { pestObservationAlerts } from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertCropAnimalCareState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'lacewing-regression';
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

describe('LW-02 depleted lot does not block the cash path', () => {
  test('a zero-quantity matching lot is skipped when lotId is omitted', () => {
    const state: FarmState = {
      ...withStand(buildStartingState(catalog), 'soybean'),
      inventory: [
        {
          id: 'LOT-EMPTY',
          productId: beneficialInputProductId('lacewing'),
          quantity: 0,
          unit: 'each',
          valueCents: 0,
        },
      ],
    };
    const cashBefore = state.finance.cashCents;
    const result = releaseBeneficials(state, FIELD, 'lacewing', state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lotId).toBeUndefined();
    expect(result.costCents).toBe(Math.round(40 * 2200));
    expect(result.state.finance.cashCents).toBe(cashBefore - result.costCents);
  });

  test('an explicit exhausted lot is still refused without charging', () => {
    const state: FarmState = {
      ...withStand(buildStartingState(catalog), 'soybean'),
      inventory: [
        {
          id: 'LOT-EMPTY',
          productId: beneficialInputProductId('lacewing'),
          quantity: 0,
          unit: 'each',
          valueCents: 0,
        },
      ],
    };
    const cashBefore = state.finance.cashCents;
    expect(
      releaseBeneficials(state, FIELD, 'lacewing', state.clock, {
        lotId: 'LOT-EMPTY',
      }),
    ).toEqual({ ok: false, code: 'INSUFFICIENT_INVENTORY' });
    expect(state.finance.cashCents).toBe(cashBefore);
  });
});

describe('LW-05 truncated release window is reported', () => {
  test('a day-350 release reports a 16-day truncated window', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const late: FarmState = {
      ...base,
      clock: { ...base.clock, day: 350 },
    };
    const result = releaseBeneficials(late, FIELD, 'lacewing', late.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.windowTruncated).toBe(true);
    expect(result.effectiveDays).toBe(16);
    const payload = invokeRelease(late, {
      fieldId: FIELD,
      beneficialId: 'lacewing',
    });
    expect(payload.code).toBe('OK');
    expect(payload.data).toMatchObject({
      windowTruncated: true,
      effectiveDays: 16,
    });
  });

  test('an early-season release reports the full 35-day window', () => {
    const state = withStand(buildStartingState(catalog), 'soybean');
    const result = releaseBeneficials(state, FIELD, 'lacewing', state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.windowTruncated).toBe(false);
    expect(result.effectiveDays).toBe(
      BENEFICIAL_PROFILES.lacewing.persistenceDays,
    );
  });
});

describe('LW-07 second active release reports marginal suppression', () => {
  test('an overlapping release adds no suppression, a post-expiry release does', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const day10: FarmState = { ...base, clock: { ...base.clock, day: 10 } };
    const first = releaseBeneficials(day10, FIELD, 'lacewing', day10.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.marginalSuppression).toBe(0.3);
    const day11: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 11 },
    };
    const second = releaseBeneficials(day11, FIELD, 'lacewing', day11.clock);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.marginalSuppression).toBe(0);
    const day60: FarmState = {
      ...second.state,
      clock: { ...second.state.clock, day: 60 },
    };
    const third = releaseBeneficials(day60, FIELD, 'lacewing', day60.clock);
    expect(third.ok).toBe(true);
    if (!third.ok) return;
    expect(third.marginalSuppression).toBe(0.3);
  });
});

describe('LW-08 refusal payloads are actionable', () => {
  test('unknown product lists valid ids and both refusals name a reason', () => {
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
      beneficialId: 'lacewing',
    });
    expect(noCrop.code).toBe('NO_ACTIVE_CROP');
    const noCropData = noCrop.data as Record<string, unknown>;
    expect(typeof noCropData['reason']).toBe('string');
    expect(noCropData['enablingTool']).toBe('plant_field');
    const broke: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 0 },
    };
    const noFunds = invokeRelease(broke, {
      fieldId: FIELD,
      beneficialId: 'lacewing',
    });
    expect(noFunds.code).toBe('INSUFFICIENT_FUNDS');
    expect((noFunds.data as Record<string, unknown>)['enablingTool']).toBe(
      'get_profit_levers',
    );
  });
});

describe('LW-09 suppression readout follows pressured guilds', () => {
  test('a stage past the susceptible window is refused as STAGE_INELIGIBLE', () => {
    const base = withStand(
      buildStartingState(catalog),
      'soybean',
      'grain_fill',
    );
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'lacewing',
    });
    expect(payload.code).toBe('STAGE_INELIGIBLE');
    expect((payload.data as Record<string, unknown>)['enablingTool']).toBe(
      'scout_field',
    );
  });

  test('a susceptible stage reports the settlement suppression factor', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const payload = invokeRelease(base, {
      fieldId: FIELD,
      beneficialId: 'lacewing',
    });
    expect(payload.code).toBe('OK');
    expect((payload.data as Record<string, unknown>)['suppression']).toBe(0.7);
  });
});

describe('LW-10 history, invariants and eligibility', () => {
  test('expired releases stay in field history after a new release', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const old = Array.from({ length: 6 }, (_, index) => ({
      id: `B-OLD-${index}`,
      beneficialId: 'lacewing',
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
    const result = releaseBeneficials(state, FIELD, 'lacewing', state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = result.state.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    expect(field?.beneficials).toHaveLength(7);
    expect(field?.beneficials?.[0]?.id).toBe('B-OLD-0');
  });

  test('releasedDay and releasedYearIndex are bounded by invariants', () => {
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
                  beneficialId: 'lacewing',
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

  test('eligibility reports insufficient funds when cash cannot cover the release', () => {
    const state = withStand(buildStartingState(catalog), 'soybean');
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const broke: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 0 },
    };
    expect(
      beneficialFieldEligibility(field, 'lacewing', state.clock, broke),
    ).toMatchObject({ eligible: false, reason: 'INSUFFICIENT_FUNDS' });
    expect(
      beneficialFieldEligibility(field, 'lacewing', state.clock, state),
    ).toMatchObject({ eligible: true });
  });
});

describe('get_field_status discloses active beneficial releases', () => {
  test('a field status row publishes the active release view', () => {
    const state = withStand(buildStartingState(catalog), 'soybean');
    const released = invokeRelease(state, {
      fieldId: FIELD,
      beneficialId: 'lacewing',
    });
    expect(released.code).toBe('OK');
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing get_field_status');
    const status = tool.invoke(
      released.state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    expect(status.code).toBe('OK');
    const fields =
      (
        status.data as {
          readonly fields?: readonly {
            readonly fieldId: string;
            readonly beneficialReleases?: readonly {
              readonly beneficialId: string;
            }[];
          }[];
        }
      ).fields ?? [];
    const row = fields.find((candidate) => candidate.fieldId === FIELD);
    expect(row?.beneficialReleases?.[0]?.beneficialId).toBe('lacewing');
  });
});

describe('LW-03 threshold alert offers the biological alternative', () => {
  test('a corn rootworm alert advertises release_beneficials', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: stand('corn'),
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
    const biological = alerts.filter(
      (alert) => alert.enablingTool === 'release_beneficials',
    );
    expect(biological.length).toBeGreaterThan(0);
    expect(biological[0]?.message).toContain('lacewing');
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
                  id: 'SCOUT-LATE-BLIGHT',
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
