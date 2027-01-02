import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../src/farmbench/engine/crop-operations.ts';
import { refinedRotationQualityFactor } from '../src/farmbench/engine/crop-quality.ts';
import { applyZoneDECommit } from '../src/farmbench/engine/crop-zone-commit.ts';
import {
  mergeFieldZoneHistoriesToField,
  plantingRotationQuality,
  rotationAcceptance,
  withFieldZoneHistories,
} from '../src/farmbench/engine/field-history.ts';
import { SOIL_SERVICE_CREDIT_MEMO } from '../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertHistoryAndGradedLots } from '../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';

// @lat: [[unit-root#Top-level tests#field-history]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function fieldFixture(
  zones?: readonly { readonly id: string; readonly acres: number }[],
): FarmState['fields'][number] {
  return {
    id: 'F-HIST',
    acres: 100,
    ...(zones === undefined ? {} : { zones }),
    fieldHistory: [],
  } as unknown as FarmState['fields'][number];
}

describe('zone history consumption', () => {
  test('mirrored series are deduped by crop-year, sorted and capped', () => {
    const field = fieldFixture([{ id: 'Z-01', acres: 100 }]);
    const mirrored = withFieldZoneHistories(field, [
      {
        zoneId: 'Z-01',
        history: [
          { cropId: 'corn', yearIndex: 3 },
          { cropId: 'cover_mix', yearIndex: 0 },
          { cropId: 'corn', yearIndex: 3 },
          { cropId: 'cover_mix', yearIndex: 0 },
          { cropId: 'soybean', yearIndex: 1 },
        ],
      },
    ]);
    expect(mirrored.zoneHistories?.['Z-01']).toEqual([
      { cropId: 'cover_mix', yearIndex: 0 },
      { cropId: 'soybean', yearIndex: 1 },
      { cropId: 'corn', yearIndex: 3 },
    ]);
    expect(mirrored.fieldHistory).toHaveLength(3);
  });

  test('zone-less fields are returned untouched', () => {
    const field = fieldFixture();
    expect(
      withFieldZoneHistories(field, [
        { zoneId: 'Z-01', history: [{ cropId: 'corn', yearIndex: 0 }] },
      ]),
    ).toBe(field);
  });

  test('harvest commit mirrors the zone history contribution', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 100,
      plantingDay: 120,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const zone = {
      id: 'Z-HIST',
      acres: field.acres,
      standStatus: 'active',
      cropStand: { ...stand, stage: 'mature', gddAccrued: 100 },
    } as unknown as NonNullable<FarmState['fields'][number]['zones']>[number];
    const zonedState: FarmState = {
      ...base,
      fields: [{ ...field, zones: [zone], zoneHistories: {} }],
    };
    const order = {
      id: 'WO-HIST-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      zones: [zone],
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
      status: 'complete',
    } as unknown as Parameters<typeof applyZoneDECommit>[1];
    const after = applyZoneDECommit(
      zonedState,
      order,
      zone.id,
      { ...base.clock, day: 250, yearIndex: 0 },
      requireCatalog().crops,
    );
    expect(after.fields[0]?.zoneHistories?.['Z-HIST']).toEqual([
      { cropId: 'corn', yearIndex: 0, yieldPerAcre: expect.any(Number) },
    ]);
    expect(after.fields[0]?.fieldHistory?.at(-1)?.cropId).toBe('corn');
  });
});

describe('legume predecessor quality credit', () => {
  test('an eligible successor after a legume gains the 2% credit once in refined quality', () => {
    const history = [
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'soybean', yearIndex: 1 },
    ];
    const base = rotationAcceptance({
      history,
      cropId: 'corn',
      currentYearIndex: 2,
    }).penaltyFactor;
    const field = {
      ...fieldFixture(),
      fieldHistory: history,
    } as FarmState['fields'][number];
    // plantingRotationQuality owns only the acceptance factor; the legume
    // credit lives in refinedRotationQualityFactor and is never doubled.
    expect(plantingRotationQuality(field, 'corn', 2)).toBeCloseTo(base);
    const nonLegumePredecessor = [
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'barley', yearIndex: 1 },
    ];
    expect(refinedRotationQualityFactor(history, 'corn')).toBeGreaterThan(
      refinedRotationQualityFactor(nonLegumePredecessor, 'corn'),
    );
  });

  test('ineligible and non-legume predecessors keep the uncredited factor', () => {
    const history = [
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'soybean', yearIndex: 1 },
    ];
    const field = {
      ...fieldFixture(),
      fieldHistory: history,
    } as FarmState['fields'][number];
    expect(plantingRotationQuality(field, 'canola', 2)).toBe(1);
    expect(refinedRotationQualityFactor(history, 'canola')).toBe(1);
    const nonLegume = {
      ...fieldFixture(),
      fieldHistory: [{ cropId: 'corn', yearIndex: 1 }],
    } as FarmState['fields'][number];
    expect(plantingRotationQuality(nonLegume, 'corn', 2)).toBe(
      rotationAcceptance({
        history: nonLegume.fieldHistory,
        cropId: 'corn',
        currentYearIndex: 2,
      }).penaltyFactor,
    );
  });
});

describe('cover-mix service credit once per crop year', () => {
  test('a repeat termination posts one history row and one credit', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const stand = createCropStand({
      cropId: 'cover_mix',
      baseTempC: 0,
      gddTarget: 750,
      plantingDay: 250,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 0,
      yieldUnit: 'lb',
    });
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: { ...stand, stage: 'vegetative', gddAccrued: 750 },
          forageKgHa: 6000,
        },
      ],
    };
    const order = {
      id: 'WO-HIST-TERM',
      operation: 'terminate_cover',
      fieldId: field.id,
      acres: field.acres,
      status: 'complete',
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const once = applyFieldOperationCompletion(state, order, state.clock);
    const twice = applyFieldOperationCompletion(once, order, state.clock);
    const rows = (twice.fields[0]?.fieldHistory ?? []).filter(
      (entry) =>
        entry.cropId === 'cover_mix' &&
        entry.yearIndex === state.clock.yearIndex,
    );
    expect(rows).toHaveLength(1);
    expect(twice.ledger.postings.length).toBe(once.ledger.postings.length);
    expect(
      twice.ledger.postings.some((posting) =>
        posting.memo.startsWith(`${SOIL_SERVICE_CREDIT_MEMO}:`),
      ),
    ).toBe(true);
    expect(twice.fields[0]?.serviceCreditPostedYearIndex).toBe(
      state.clock.yearIndex,
    );
  });
});

describe('zone history invariants', () => {
  test('a zone series is capped, year-ascending and unique per crop-year', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const withSeries = (
      history: readonly {
        readonly cropId: string;
        readonly yearIndex: number;
      }[],
    ): FarmState => ({
      ...base,
      fields: [
        {
          ...field,
          zoneHistories: { 'Z-HIST': history },
          fieldHistory: mergeFieldZoneHistoriesToField({ 'Z-HIST': history }),
        },
      ],
    });
    expect(() =>
      assertHistoryAndGradedLots(
        withSeries([
          { cropId: 'corn', yearIndex: 0 },
          { cropId: 'soybean', yearIndex: 1 },
        ]),
      ),
    ).not.toThrow();
    expect(() =>
      assertHistoryAndGradedLots(
        withSeries([
          { cropId: 'corn', yearIndex: 0 },
          { cropId: 'corn', yearIndex: 0 },
        ]),
      ),
    ).toThrow(/zone history/);
    expect(() =>
      assertHistoryAndGradedLots(
        withSeries([
          { cropId: 'corn', yearIndex: 2 },
          { cropId: 'soybean', yearIndex: 1 },
        ]),
      ),
    ).toThrow(/zone history/);
    expect(() =>
      assertHistoryAndGradedLots(
        withSeries([
          { cropId: 'corn', yearIndex: 0 },
          { cropId: 'corn', yearIndex: 1 },
          { cropId: 'soybean', yearIndex: 2 },
          { cropId: 'corn', yearIndex: 3 },
          { cropId: 'soybean', yearIndex: 4 },
        ]),
      ),
    ).toThrow(/exceeds its cap/);
  });
});
