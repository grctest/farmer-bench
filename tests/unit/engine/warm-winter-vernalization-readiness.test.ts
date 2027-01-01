/** Warm-winter vernalization readiness: zoned readouts, termination, grade, horizon. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CHILLING_SOIL_TEMP_C,
  nightChillHoursForSoilTemp,
  WARM_NIGHT_CHILL_SHARE,
} from '../../../src/farmbench/engine/chill-photoperiod.ts';
import {
  harvestQualityOverlay,
  plantingWindowGradeCap,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { terminationAllowedForStand } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();

function wheatStand(hours: number, gddAccrued = 1584) {
  return {
    ...createCropStand({
      cropId: 'winter_wheat',
      baseTempC: 0,
      upperTempC: 25,
      gddTarget: 1650,
      plantingDay: 250,
      plantingYear: 0,
      vernalizationIncluded: true,
      vernalizationHours: hours,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 80,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 600,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'vegetative' as const,
    gddAccrued,
  };
}

function zonedWheatState() {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const zone = field.zones?.[0];
  if (zone === undefined) throw new Error('missing starting zone');
  const stand = wheatStand(24);
  return {
    base,
    field,
    zoneId: zone.id,
    state: {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              cropStand: undefined,
              zones: candidate.zones?.map((row) =>
                row.id === zone.id ? { ...row, cropStand: stand } : row,
              ),
            }
          : candidate,
      ),
    },
  };
}

describe('F-01 zoned chilling readouts', () => {
  test('get_field_status publishes zone chill, satisfaction, stage hold and horizon', () => {
    const { state, field, zoneId } = zonedWheatState();
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(
      state,
      { fieldId: field.id },
      { catalog, seed: '1' },
    );
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    const zones = row?.['zones'] as readonly Record<string, unknown>[];
    const zone = zones.find((candidate) => candidate['zoneId'] === zoneId);
    expect(zone).toBeDefined();
    expect(zone?.['gddAccrued']).toBe(1584);
    expect(zone?.['vernalizationHours']).toBe(24);
    expect(zone?.['vernalizationProgress']).toBeCloseTo(0.04, 6);
    expect(zone?.['vernalizationSatisfied']).toBe(false);
    expect(zone?.['stageHold']).toMatchObject({
      reason: 'vernalization_chilling_short',
      wouldBeStage: 'mature',
    });
    expect(
      (zone?.['harvestHorizonNotice'] as { enablingTool?: string } | undefined)
        ?.enablingTool,
    ).toContain('730');
  });

  test('get_zone_detail publishes the same stand chill fields', () => {
    const { state, field, zoneId } = zonedWheatState();
    const tool = findTool('get_zone_detail');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(
      state,
      { fieldId: field.id, zoneId, limit: 1 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['vernalizationHours']).toBe(24);
    expect(data['vernalizationProgress']).toBeCloseTo(0.04, 6);
    expect(data['vernalizationSatisfied']).toBe(false);
    expect(data['stageHold']).toMatchObject({
      reason: 'vernalization_chilling_short',
    });
  });

  test('get_observation builds its vernalization list from zoned stands', () => {
    const { state } = zonedWheatState();
    const observation = buildObservation(state, { catalog, seed: '1' });
    expect(
      observation.infrastructure?.derived?.vernalization.length,
    ).toBeGreaterThan(0);
  });
});

describe('F-04 pre-plant chilling requirement publication', () => {
  test('get_crop_guide publishes hours, cold band and warm-night share', () => {
    const base = buildStartingState(catalog);
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(base, { crop: 'winter_wheat' }, { catalog });
    expect(result.code).toBe('OK');
    const data = result.data as {
      vernalization?: {
        requiredChillingHours?: number;
        soilTempBandC?: number;
        warmNightShare?: number;
      };
    };
    expect(data.vernalization?.requiredChillingHours).toBe(600);
    expect(data.vernalization?.soilTempBandC).toBe(CHILLING_SOIL_TEMP_C);
    expect(data.vernalization?.warmNightShare).toBe(WARM_NIGHT_CHILL_SHARE);
  });
});

describe('F-02 bounded-run harvest horizon', () => {
  test('planting a year-offset crop into a 365-day horizon is refused', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(
      base,
      {
        fieldId: field.id,
        cropId: 'winter_wheat',
        seed_units: 1300,
        trafficOverride: true,
      },
      { catalog, horizonEndAbsoluteDay: 365 },
    );
    expect(result.code).toBe('OUTSIDE_HARVEST_WINDOW');
    expect((result.data as { enablingTool?: string }).enablingTool).toContain(
      '730',
    );
  });
});

describe('F-03 chilling-short winter termination', () => {
  test('a short-chilled vernalizing stand can be abandoned, healthy corn cannot', () => {
    expect(
      terminationAllowedForStand({
        cropId: 'winter_wheat',
        stage: 'vegetative',
        vernalizationIncluded: true,
        vernalizationHours: 24,
      }),
    ).toBe(true);
    expect(
      terminationAllowedForStand({
        cropId: 'winter_wheat',
        stage: 'mature',
        vernalizationIncluded: true,
        vernalizationHours: 600,
      }),
    ).toBe(false);
    expect(
      terminationAllowedForStand({ cropId: 'corn', stage: 'vegetative' }),
    ).toBe(false);
  });
});

describe('F-06 planting fitness reaches grade', () => {
  test('late-sown winter wheat is capped at the right grade ceiling', () => {
    expect(
      plantingWindowGradeCap({
        cropId: 'winter_wheat',
        plantingFitness: 1,
        vernalizationIncluded: true,
      }),
    ).toBeNull();
    expect(
      plantingWindowGradeCap({
        cropId: 'winter_wheat',
        plantingFitness: 0.85,
        vernalizationIncluded: true,
      }),
    ).toBe('US No. 2');
    expect(
      plantingWindowGradeCap({
        cropId: 'winter_wheat',
        plantingFitness: 0.6,
        vernalizationIncluded: true,
      }),
    ).toBe('US No. 3');
  });

  test('harvestQualityOverlay carries the late-planting grade cap', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const stand = {
      ...wheatStand(600, 1650),
      plantingFitness: 0.6,
      cumulativeQuality: 0.9,
    };
    const overlay = harvestQualityOverlay({
      cropId: 'winter_wheat',
      stand,
      field,
      daysDelayed: 0,
      yearIndex: 0,
      day: 250,
      harvestMoisturePct: 12.5,
      rainDamagePct: 0,
      daysBeforeMaturity: 0,
    });
    expect(overlay.grade).toBe('US No. 3');
  });
});

describe('F-09 zoned replant economics', () => {
  test('a failed zoned stand replanted without replant:true returns REPLANT_REQUIRED', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const zone = field.zones?.[0];
    if (zone === undefined) throw new Error('missing starting zone');
    const stand = {
      ...wheatStand(600),
      stage: 'failed' as const,
      replantRecommended: true,
    };
    const state = {
      ...base,
      clock: { ...base.clock, day: 250 },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: candidate.zones?.map((row) =>
                row.id === zone.id ? { ...row, cropStand: stand } : row,
              ),
            }
          : candidate,
      ),
    };
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(
      state,
      {
        fieldId: field.id,
        cropId: 'corn',
        seed_units: 1300,
        trafficOverride: true,
        frostOverride: true,
      },
      { catalog, horizonEndAbsoluteDay: 730 },
    );
    expect(result.code).toBe('REPLANT_REQUIRED');
    expect((result.data as { replant?: unknown }).replant).toBeDefined();
  });
});

describe('F-07/F-08 chill rate and non-vernalizing readouts', () => {
  test('warm nights earn a small share so a warm winter falls short', () => {
    expect(WARM_NIGHT_CHILL_SHARE).toBeLessThan(0.1);
    expect(nightChillHoursForSoilTemp(12)).toBeCloseTo(
      24 * WARM_NIGHT_CHILL_SHARE,
      6,
    );
  });

  test('a long-day barley field does not report a vernalization fraction', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const barley = {
      ...createCropStand({
        cropId: 'barley',
        baseTempC: 5,
        gddTarget: 1400,
        plantingDay: 100,
        plantingYear: 0,
        photoperiodResponseClass: 'long_day' as const,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 90,
        yieldUnit: 'bu',
      }),
      stage: 'vegetative' as const,
      gddAccrued: 500,
    };
    const state = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: barley }
          : candidate,
      ),
    };
    const observation = buildObservation(state, { catalog, seed: '1' });
    const row = observation.fields.find(
      (candidate) => candidate.id === field.id,
    );
    expect(row?.['responseClass']).toBe('long_day');
    expect(row?.['vernalizationFraction']).toBeUndefined();
  });
});
