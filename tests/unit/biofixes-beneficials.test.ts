/** Biofix acceptance tests: beneficial release cap, ids, lots, crop gate and provenance. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  PROVISIONAL_REGISTER,
  untaggedProvisional,
} from '../../src/farmbench/catalog/provisional.ts';
import {
  findSource,
  SOURCE_REGISTER,
} from '../../src/farmbench/catalog/source-register.ts';
import {
  activeBeneficialReleaseView,
  BENEFICIAL_PROFILES,
  beneficialCapSummary,
  beneficialFieldEligibility,
  beneficialInputProductId,
  beneficialTargetKind,
  cropRelevantBeneficialSuppression,
  isActiveBeneficialRelease,
  isBeneficialWindowTruncated,
  releaseBeneficials,
  strongestBeneficialRelease,
} from '../../src/farmbench/engine/beneficials.ts';
import type { SimClock } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { PEST_PROFILES } from '../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { toolStatusForCode } from '../../src/farmbench/tools/registry-types.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit#Unit test suite#biofixes-beneficials]]
const catalog = await loadCatalogBundle();
const clock: SimClock = {
  yearIndex: 1,
  day: 20,
  ticks: 1,
  phase: 'morning',
};

function baseState() {
  return buildStartingState(catalog);
}

/** Canonical full stand: partial `{ cropId }` fixtures fail state invariants. */
function valuedStand(cropId: string) {
  return createCropStand({
    cropId,
    baseTempC: 10,
    gddTarget: 1000,
    plantingDay: 1,
    plantingYear: clock.yearIndex,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 50,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1000,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

function withField(fieldId: string, patch: Record<string, unknown>) {
  const state = baseState();
  const index = state.fields.findIndex((field) => field.id === fieldId);
  if (index < 0) throw new Error(`missing field ${fieldId}`);
  const fields = [...state.fields];
  fields[index] = { ...fields[index], ...patch } as (typeof fields)[number];
  return { ...state, fields };
}

describe('biofixes: beneficial releases', () => {
  test('retired releases stop consuming the six-release cap', () => {
    const expired = Array.from({ length: 6 }, (_, index) => ({
      id: `B-OLD-${index}`,
      beneficialId: 'lady_beetle',
      releasedYearIndex: 0,
      releasedDay: 1,
      untilDay: 10,
    }));
    expect(
      expired.every((release) => !isActiveBeneficialRelease(release, clock)),
    ).toBe(true);
    const state = withField('F-001', {
      beneficials: expired,
      cropStand: valuedStand('soybean'),
    });
    const result = releaseBeneficials(state, 'F-001', 'lady_beetle', clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = result.state.fields.find((item) => item.id === 'F-001');
    // Expired releases are retained in history, not compacted away; only the
    // active cap ignores them.
    expect(field?.beneficials?.length).toBe(7);
    expect(field?.beneficials?.[0]?.id).toBe('B-OLD-0');
    expect(field?.beneficials?.at(-1)?.id).toMatch(/^BEN-/);
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });

  test('six currently active releases still reject a seventh without charge', () => {
    const active = Array.from({ length: 6 }, (_, index) => ({
      id: `B-ACTIVE-${index}`,
      beneficialId: 'lady_beetle',
      releasedYearIndex: 1,
      releasedDay: 1,
      untilDay: 200,
    }));
    const state = withField('F-001', {
      beneficials: active,
      cropStand: valuedStand('soybean'),
    });
    const result = releaseBeneficials(state, 'F-001', 'lady_beetle', clock);
    expect(result).toEqual({ ok: false, code: 'RECORD_CAP_EXCEEDED' });
  });

  test('release ids are unique across fields on the same day', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plantedField = {
      ...field,
      cropStand: valuedStand('soybean'),
    };
    const twoFields = {
      ...base,
      fields: [plantedField, { ...plantedField, id: 'F-002' }],
    };
    const first = releaseBeneficials(twoFields, 'F-001', 'lady_beetle', clock);
    const second = first.ok
      ? releaseBeneficials(first.state, 'F-002', 'lady_beetle', clock)
      : first;
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(first.releaseId).not.toBe(second.releaseId);
  });

  test('a persisted beneficial input lot is consumed exactly once', () => {
    const productId = beneficialInputProductId('lady_beetle');
    const base = baseState();
    const state = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === 'F-001'
          ? { ...field, cropStand: valuedStand('soybean') }
          : field,
      ),
      inventory: [
        {
          id: 'LOT-BEN-1',
          productId,
          quantity: 2,
          unit: 'each',
          valueCents: 1800,
        },
      ],
    };
    const result = releaseBeneficials(state, 'F-001', 'lady_beetle', clock, {
      lotId: 'LOT-BEN-1',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lotId).toBe('LOT-BEN-1');
    expect(result.state.inventory[0]?.quantity).toBe(1);
    const short = releaseBeneficials(
      { ...state, inventory: [] },
      'F-001',
      'lady_beetle',
      clock,
      { lotId: 'LOT-BEN-1' },
    );
    expect(short).toEqual({ ok: false, code: 'INSUFFICIENT_INVENTORY' });
  });

  test('the crop/pest gate refuses a beneficial with no target guild', () => {
    const corn = withField('F-001', {
      cropStand: valuedStand('corn'),
    });
    expect(releaseBeneficials(corn, 'F-001', 'lady_beetle', clock)).toEqual({
      ok: false,
      code: 'INCOMPATIBLE_BENEFICIAL',
    });
    const soybean = withField('F-001', {
      cropStand: valuedStand('soybean'),
    });
    expect(releaseBeneficials(soybean, 'F-001', 'lady_beetle', clock).ok).toBe(
      true,
    );
  });

  test('every beneficial target resolves to a published pest or disease profile', () => {
    for (const profile of Object.values(BENEFICIAL_PROFILES)) {
      for (const pestId of profile.targetPestIds) {
        expect(['insect', 'disease']).toContain(PEST_PROFILES[pestId]?.kind);
      }
    }
    expect(BENEFICIAL_PROFILES.predatory_mite.targetPestIds).toEqual([
      'two_spotted_spider_mite',
    ]);
  });

  test('predatory mites suppress spider mites, never another guild', () => {
    const field = {
      id: 'F-001',
      beneficials: [
        {
          id: 'B-MITE',
          beneficialId: 'predatory_mite' as const,
          releasedYearIndex: clock.yearIndex,
          releasedDay: clock.day,
          untilDay: clock.day + 20,
        },
      ],
    };
    expect(
      cropRelevantBeneficialSuppression(field as never, 'soybean', clock, [
        'two_spotted_spider_mite',
      ]),
    ).toBeLessThan(1);
    expect(
      cropRelevantBeneficialSuppression(field as never, 'soybean', clock, [
        'soybean_aphid',
      ]),
    ).toBe(1);
  });

  test('an empty field cannot accept a paid beneficial release', () => {
    const state = baseState();
    const result = releaseBeneficials(state, 'F-001', 'lady_beetle', clock);
    expect(result).toEqual({ ok: false, code: 'NO_ACTIVE_CROP' });
    expect(state.finance.cashCents).toBeGreaterThan(0);
  });

  test('single-guild suppression is live on a target crop only', () => {
    const field = {
      id: 'F-001',
      beneficials: [
        {
          id: 'B-1',
          beneficialId: 'lady_beetle' as const,
          releasedYearIndex: 1,
          releasedDay: 1,
          untilDay: 40,
        },
      ],
    };
    expect(
      cropRelevantBeneficialSuppression(field as never, 'soybean', clock),
    ).toBeLessThan(1);
    expect(
      cropRelevantBeneficialSuppression(field as never, 'winter_wheat', clock),
    ).toBe(1);
  });

  test('active releases are observable with days remaining and suppression', () => {
    const state = withField('F-001', {
      beneficials: [
        {
          id: 'B-VIEW',
          beneficialId: 'lady_beetle',
          releasedYearIndex: 1,
          releasedDay: 1,
          untilDay: 40,
        },
      ],
    });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    expect(activeBeneficialReleaseView(field, clock)).toEqual([
      {
        id: 'B-VIEW',
        beneficialId: 'lady_beetle',
        targetPestIds: ['soybean_aphid'],
        targetKind: 'pest',
        daysRemaining: 21,
        untilDay: 40,
        windowTruncated: false,
        suppression: 0.65,
        provenanceId: 'beneficial-lady-beetle-release-band',
        provisional: true,
        consumedLotId: null,
        enablingTool: 'release_beneficials',
      },
    ]);
    const later = { ...clock, day: 41 };
    expect(activeBeneficialReleaseView(field, later)).toEqual([]);
  });

  test('INCOMPATIBLE_BENEFICIAL is a registered domain rejection', () => {
    expect(isKnownToolCode('INCOMPATIBLE_BENEFICIAL')).toBe(true);
    expect(isDomainRejectionCode('INCOMPATIBLE_BENEFICIAL')).toBe(true);
    expect(toolStatusForCode('INCOMPATIBLE_BENEFICIAL')).toBe('rejected');
  });

  test('an incompatible greenhouse release is rejected, not a harness fault', async () => {
    const run = await createRun({ seed: 'biofixes-incompatible' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: [
          {
            ...field,
            cropStand: valuedStand('corn'),
          } as typeof field,
          ...run.state.fields.slice(1),
        ],
      },
    });
    const response = await invokeTool(session, 'manage_greenhouse', {
      action: 'beneficials',
      fieldId: 'F-001',
      beneficialId: 'lady_beetle',
    });
    expect(response.code).toBe('INCOMPATIBLE_BENEFICIAL');
    expect(response.status).toBe('rejected');
  });

  test('greenhouse releases require a seam and reject same-day duplicates', async () => {
    const run = await createRun({ seed: 'biofixes-greenhouse-release' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const preparedState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              protectedStructure: {
                kind: 'greenhouse' as const,
                installedYearIndex: run.state.clock.yearIndex,
                installedDay: run.state.clock.day,
              },
              cropStand: valuedStand('soybean'),
            }
          : candidate,
      ),
    };
    const cashBefore = preparedState.finance.cashCents;
    const missingSeamSession = createSession({ ...run, state: preparedState });
    const missingSeam = await invokeTool(
      missingSeamSession,
      'manage_greenhouse',
      {
        action: 'beneficials',
        fieldId: field.id,
        beneficialId: 'lady_beetle',
      },
    );
    expect(missingSeam.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(missingSeamSession.run.state.finance.cashCents).toBe(cashBefore);

    const enableSession = createSession({ ...run, state: preparedState });
    const enabled = await invokeTool(enableSession, 'manage_greenhouse', {
      action: 'enable',
      fieldId: field.id,
    });
    expect(enabled.code).toBe('OK');
    const firstSession = createSession({
      ...run,
      state: enableSession.run.state,
    });
    const first = await invokeTool(firstSession, 'manage_greenhouse', {
      action: 'beneficials',
      fieldId: field.id,
      beneficialId: 'lady_beetle',
    });
    expect(first.code).toBe('OK');
    const duplicateSession = createSession({
      ...run,
      state: firstSession.run.state,
    });
    const duplicate = await invokeTool(duplicateSession, 'manage_greenhouse', {
      action: 'beneficials',
      fieldId: field.id,
      beneficialId: 'lady_beetle',
    });
    expect(duplicate.code).toBe('PRECONDITION_FAILED');
    expect(duplicate.data).toMatchObject({ code: 'DUPLICATE_RELEASE' });
    expect(duplicateSession.run.state.finance.cashCents).toBe(
      firstSession.run.state.finance.cashCents,
    );
  });

  test('beneficial efficacy bands carry provisional provenance', () => {
    const required = Object.keys(BENEFICIAL_PROFILES).map(
      (id) => `beneficial-${id.replaceAll('_', '-')}-release-band`,
    );
    expect(
      untaggedProvisional(PROVISIONAL_REGISTER, required).untagged,
    ).toEqual([]);
    for (const id of required) {
      const source = findSource(SOURCE_REGISTER, id);
      expect(source?.confidence).toBe('low');
    }
  });

  test('target kind, cap summary and strongest release are observable', () => {
    const state = withField('F-001', {
      cropStand: valuedStand('soybean'),
      beneficials: [
        {
          id: 'B-LOW',
          beneficialId: 'lady_beetle',
          releasedYearIndex: 1,
          releasedDay: 1,
          untilDay: 40,
        },
        {
          id: 'B-HIGH',
          beneficialId: 'parasitic_wasp',
          releasedYearIndex: 1,
          releasedDay: 1,
          untilDay: 30,
        },
      ],
    });
    const field = state.fields.find((item) => item.id === 'F-001');
    if (field === undefined) throw new Error('missing field');
    expect(beneficialTargetKind('lady_beetle')).toBe('pest');
    expect(beneficialCapSummary(field, clock)).toEqual({
      active: 2,
      max: 6,
      remaining: 4,
    });
    expect(strongestBeneficialRelease(field, clock)).toMatchObject({
      id: 'B-HIGH',
      beneficialId: 'parasitic_wasp',
      efficacy: 0.4,
    });
  });

  test('field eligibility names the crop and cap refusals', () => {
    const state = withField('F-001', {
      cropStand: valuedStand('soybean'),
    });
    const field = state.fields.find((item) => item.id === 'F-001');
    if (field === undefined) throw new Error('missing field');
    expect(
      beneficialFieldEligibility(field, 'lady_beetle', clock),
    ).toMatchObject({ eligible: true, cropId: 'soybean' });
    expect(
      beneficialFieldEligibility(field, 'parasitic_wasp', clock),
    ).toMatchObject({
      eligible: false,
      reason: 'INCOMPATIBLE_BENEFICIAL',
      cropId: 'soybean',
    });
    const full = withField('F-001', {
      cropStand: valuedStand('soybean'),
      beneficials: Array.from({ length: 6 }, (_, index) => ({
        id: `B-FULL-${index}`,
        beneficialId: 'lady_beetle',
        releasedYearIndex: 1,
        releasedDay: 1,
        untilDay: 40,
      })),
    });
    const fullField = full.fields.find((item) => item.id === 'F-001');
    if (fullField === undefined) throw new Error('missing field');
    expect(
      beneficialFieldEligibility(fullField, 'lady_beetle', clock),
    ).toMatchObject({ eligible: false, reason: 'RECORD_CAP_EXCEEDED' });
  });

  test('a window clipped at the year boundary is flagged as truncated', () => {
    const release = {
      id: 'B-LATE',
      beneficialId: 'lady_beetle',
      releasedYearIndex: 1,
      releasedDay: 350,
      untilDay: 365,
    };
    expect(isBeneficialWindowTruncated(release)).toBe(true);
    const early = {
      id: 'B-EARLY',
      beneficialId: 'lady_beetle',
      releasedYearIndex: 1,
      releasedDay: 10,
      untilDay: 39,
    };
    expect(isBeneficialWindowTruncated(early)).toBe(false);
  });

  test('a consumed beneficial lot is recorded on the persisted release', () => {
    const state = withField('F-001', {
      cropStand: valuedStand('soybean'),
    });
    const productId = beneficialInputProductId('lady_beetle');
    const withLot = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'LOT-BEN-1',
          productId,
          quantity: 3,
          unit: 'unit',
          valueCents: 5400,
        },
      ],
    };
    const result = releaseBeneficials(
      withLot as unknown as typeof state,
      'F-001',
      'lady_beetle',
      clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = result.state.fields.find((item) => item.id === 'F-001');
    if (field === undefined) throw new Error('missing field');
    expect(field.beneficials?.[0]?.consumedLotId).toBe('LOT-BEN-1');
    const view = activeBeneficialReleaseView(field, clock);
    expect(view[0]?.consumedLotId).toBe('LOT-BEN-1');
  });
});
