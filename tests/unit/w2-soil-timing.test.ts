/** Focused w2 regressions for soil/timing rotation, deadline and forage fixes. */
import { describe, expect, test } from 'bun:test';
import { RMA_CROP_PROFILES } from '../../src/farmbench/engine/calibrated-finance.ts';
import type { FieldHistoryRecord } from '../../src/farmbench/engine/field-history.ts';
import {
  plantingRotationQuality,
  withFieldHistory,
  withFieldZoneHistories,
  withPlantingHistoryQuality,
  zonedRotationPenaltyFactor,
} from '../../src/farmbench/engine/field-history.ts';
import { RESIDUAL_MIN_CM } from '../../src/farmbench/engine/grazing.ts';
import {
  COVER_FORAGE_MIN_KG_HA,
  createSoil,
  isTrafficable,
  soilTrafficabilityReason,
  TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
} from '../../src/farmbench/engine/soil.ts';
import type { FieldState } from '../../src/farmbench/engine/state/types.ts';
import {
  FINAL_PLANTING_DAYS,
  finalPlantingCoverage,
  finalPlantingDayForCrop,
  isPastFinalPlanting,
} from '../../src/farmbench/engine/timing-curves.ts';
import {
  consecutiveCornSeasons,
  continuousCornFactorForHistory,
  harvestedYield,
} from '../../src/farmbench/engine/yield.ts';

// @lat: [[unit#Unit test suite#w2-soil-timing]]
function cornHistory(years: readonly number[]): readonly FieldHistoryRecord[] {
  return years.map((yearIndex) => ({
    cropId: 'corn',
    yearIndex,
    yieldPerAcre: 180,
  }));
}

function legacyField(history?: readonly FieldHistoryRecord[]): FieldState {
  return {
    id: 'F-1',
    acres: 100,
    fieldHistory: history,
  } as unknown as FieldState;
}

function zonedField(): FieldState {
  return {
    id: 'F-2',
    acres: 100,
    zones: [
      { id: 'Z1', acres: 50 },
      { id: 'Z2', acres: 50 },
    ],
  } as unknown as FieldState;
}

describe('continuous-corn harvest ceiling', () => {
  test('each consecutive corn season lowers harvested yield', () => {
    const first = harvestedYield(200, 1, 1, {
      fieldHistory: undefined,
      cropId: 'corn',
    });
    const second = harvestedYield(200, 1, 1, {
      fieldHistory: cornHistory([0]),
      cropId: 'corn',
    });
    const third = harvestedYield(200, 1, 1, {
      fieldHistory: cornHistory([0, 1]),
      cropId: 'corn',
    });
    expect(first).toBeCloseTo(200);
    expect(second).toBeCloseTo(190);
    expect(third).toBeCloseTo(180);
    expect(second).toBeLessThan(first);
    expect(third).toBeLessThan(second);
  });

  test('non-corn crops and legacy callers keep the unpriced yield', () => {
    const history = cornHistory([0, 1, 2, 3]);
    expect(
      harvestedYield(200, 1, 1, { fieldHistory: history, cropId: 'soybean' }),
    ).toBe(200);
    expect(harvestedYield(200, 1, 1)).toBe(200);
    expect(consecutiveCornSeasons(history, 'corn')).toBe(5);
    expect(consecutiveCornSeasons(history, 'soybean')).toBe(0);
    expect(continuousCornFactorForHistory(history, 'corn')).toBeCloseTo(0.85);
  });

  test('an intervening crop resets the consecutive-corn count', () => {
    const history: readonly FieldHistoryRecord[] = [
      ...cornHistory([0, 1]),
      { cropId: 'soybean', yearIndex: 2, yieldPerAcre: 60 },
    ];
    expect(consecutiveCornSeasons(history, 'corn')).toBe(1);
    expect(continuousCornFactorForHistory(history, 'corn')).toBe(1);
  });
});

describe('zone history rotation penalty', () => {
  test('mirrored zone harvest history drives an acre-weighted penalty', () => {
    const field = zonedField();
    expect(zonedRotationPenaltyFactor(field, 'corn', 3)).toBe(1);
    const harvested = withFieldZoneHistories(field, [
      {
        zoneId: 'Z1',
        history: [
          { cropId: 'corn', yearIndex: 1, yieldPerAcre: 180 },
          { cropId: 'corn', yearIndex: 2, yieldPerAcre: 170 },
        ],
      },
      {
        zoneId: 'Z2',
        history: [{ cropId: 'soybean', yearIndex: 2, yieldPerAcre: 60 }],
      },
    ]);
    expect(harvested.zoneHistories?.['Z1']).toHaveLength(2);
    expect(harvested.fieldHistory).toHaveLength(2);
    const factor = zonedRotationPenaltyFactor(harvested, 'corn', 3);
    expect(factor).toBeLessThan(1);
    expect(plantingRotationQuality(harvested, 'corn', 3)).toBe(factor);
  });

  test('planting seeds history without a yield and inherits rotation quality', () => {
    const base = { ...legacyField(cornHistory([0, 1])), initialQuality: 1 };
    const planted = withPlantingHistoryQuality(base, 'corn', 2);
    expect(planted.fieldHistory).toHaveLength(3);
    expect(planted.fieldHistory?.[2]?.yieldPerAcre).toBeUndefined();
    expect(planted.initialQuality).toBeLessThan(1);
    const noYield = withFieldHistory(base, 'soybean', 2);
    expect(noYield.fieldHistory?.at(-1)?.cropId).toBe('soybean');
  });
});

describe('one canonical final-planting table', () => {
  test('settlement and RMA deadlines agree for insured crops', () => {
    for (const cropId of ['corn', 'soybean'] as const) {
      const rmaDay = RMA_CROP_PROFILES[cropId].finalPlantingDay;
      expect(FINAL_PLANTING_DAYS[cropId]).toBe(rmaDay);
      expect(finalPlantingDayForCrop(cropId)).toBe(rmaDay);
      expect(isPastFinalPlanting(cropId, rmaDay)).toBe(false);
      expect(isPastFinalPlanting(cropId, rmaDay + 1)).toBe(true);
      expect(finalPlantingCoverage(cropId, rmaDay + 1)).toBe('void_uninsured');
      expect(finalPlantingCoverage(cropId, rmaDay + 1, true)).toBe('covered');
    }
  });

  test('uninsured crops keep their published days', () => {
    expect(FINAL_PLANTING_DAYS['winter_wheat']).toBe(290);
    expect(finalPlantingDayForCrop('unknown_crop')).toBeNull();
  });
});

describe('explicit cover-forage floor', () => {
  test('kg/ha floor is a dedicated constant, not a sward height', () => {
    expect(RESIDUAL_MIN_CM).toBe(8);
    expect(COVER_FORAGE_MIN_KG_HA).toBe(800);
    expect(Number.isFinite(COVER_FORAGE_MIN_KG_HA)).toBe(true);
  });
});

describe('wet soil reaches the trafficability gate', () => {
  test('a wet, unfrozen field is non-trafficable and reported saturated', () => {
    const soil = createSoil('loam');
    const span = soil.fieldCapacityMm - soil.wiltingPointMm;
    const wet = {
      ...soil,
      waterMm:
        soil.wiltingPointMm +
        span * TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
    };
    expect(isTrafficable(soil)).toBe(true);
    expect(isTrafficable(wet)).toBe(false);
    expect(soilTrafficabilityReason(wet)).toBe('saturated');
  });
});
