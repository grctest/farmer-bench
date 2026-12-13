import { describe, expect, test } from 'bun:test';
import {
  binStrip,
  cropGuide,
  fieldHistoryRow,
  fieldStress,
  harvestReadiness,
  lossExplanations,
  rotationHint,
} from '../src/game/crop-plan.ts';

describe('fieldStress', () => {
  test('flags cold soil, low water, blocked traffic and compaction', () => {
    const chips = fieldStress({
      soilTemperatureC: 8,
      soilWaterMm: 5,
      wiltingPointMm: 10,
      fieldCapacityMm: 30,
      gddFraction: 0.42,
      trafficable: false,
      compaction: 0.6,
      tillageSystem: 'no-till',
      stage: 'growing',
    });
    const byLabel = new Map(chips.map((chip) => [chip.label, chip]));
    expect(byLabel.get('Soil temp')?.tone).toBe('warning');
    expect(byLabel.get('Soil water')?.value).toContain('low');
    expect(byLabel.get('Soil water')?.tone).toBe('warning');
    expect(byLabel.get('Season GDD')?.value).toBe('42%');
    expect(byLabel.get('Field access')?.tone).toBe('danger');
    expect(byLabel.get('Compaction')?.tone).toBe('warning');
    expect(byLabel.get('Tillage')?.value).toBe('no-till');
    expect(byLabel.get('Stage')?.value).toBe('growing');
  });

  test('omits missing values and only marks water low or high with a band', () => {
    const chips = fieldStress({
      soilTemperatureC: 18,
      soilWaterMm: 5,
      trafficable: true,
    });
    const byLabel = new Map(chips.map((chip) => [chip.label, chip]));
    expect(byLabel.get('Soil temp')?.tone).toBe('info');
    expect(byLabel.get('Soil water')?.value).toBe('5 mm');
    expect(byLabel.has('Field access')).toBe(false);
    expect(byLabel.has('Season GDD')).toBe(false);
    expect(byLabel.has('Rain')).toBe(false);
    expect(byLabel.has('Crust loss')).toBe(false);
    expect(chips).toHaveLength(2);
  });

  test('marks high water when the band upper bound is exceeded', () => {
    const chips = fieldStress({
      soilWaterMm: 40,
      soilWaterBand: { low: 10, high: 30 },
    });
    expect(chips[0]?.value).toContain('high');
    expect(chips[0]?.tone).toBe('warning');
  });

  test('shows rain only when it rained in the last 24 hours', () => {
    expect(fieldStress({ rainMmLast24h: 0, rainMmLast48h: 8 })).toEqual([]);
    expect(fieldStress({ rainMmLast24h: 12.5 })).toEqual([
      { label: 'Rain', value: '12.5 mm 24h', tone: 'info' },
    ]);
  });

  test('mentions 48-hour rain when the observation carries it', () => {
    const [chip] = fieldStress({ rainMmLast24h: 12.5, rainMmLast48h: 20 });
    expect(chip?.value).toBe('12.5 mm 24h · 20 mm 48h');
  });

  test('shows crust loss as a warning and escalates above 20%', () => {
    expect(fieldStress({ crustLossPct: 0 })).toEqual([]);
    expect(fieldStress({ crustLossPct: 12.5 })).toEqual([
      { label: 'Crust loss', value: '12.5% stand', tone: 'warning' },
    ]);
    const [danger] = fieldStress({ crustLossPct: 25 });
    expect(danger?.label).toBe('Crust loss');
    expect(danger?.value).toBe('25% stand');
    expect(danger?.tone).toBe('danger');
  });

  test('names the trafficability reason, or says blocked until dry', () => {
    expect(
      fieldStress({ trafficable: false, trafficabilityReason: 'saturated' }),
    ).toContainEqual({
      label: 'Field access',
      value: 'saturated',
      tone: 'danger',
    });
    const [fallback] = fieldStress({
      trafficable: false,
      trafficabilityReason: '  ',
    });
    expect(fallback?.value).toBe('blocked until dry');
    expect(
      fieldStress({ trafficable: true, trafficabilityReason: 'trafficable' }),
    ).toEqual([]);
  });

  test('shows season GDD as an info percent', () => {
    expect(fieldStress({ gddFraction: 0.42 })).toEqual([
      { label: 'Season GDD', value: '42%', tone: 'info' },
    ]);
    expect(fieldStress({ crop: { gddFraction: 0.9 } })[0]?.value).toBe('90%');
  });

  test('orders acute stress first and caps the card at seven chips', () => {
    const chips = fieldStress({
      rainMmLast24h: 12,
      rainMmLast48h: 18,
      crustLossPct: 25,
      trafficable: false,
      trafficabilityReason: 'saturated',
      gddFraction: 0.5,
      soilTemperatureC: 12,
      soilWaterMm: 20,
      compaction: 0.4,
      tillageSystem: 'no-till',
      stage: 'growing',
    });
    expect(chips).toHaveLength(7);
    expect(chips.map((chip) => chip.label)).toEqual([
      'Rain',
      'Crust loss',
      'Field access',
      'Season GDD',
      'Soil temp',
      'Soil water',
      'Compaction',
    ]);
  });

  test('returns no chips for an empty field', () => {
    expect(fieldStress({})).toEqual([]);
    expect(fieldStress(undefined)).toEqual([]);
  });
});

describe('rotationHint', () => {
  test('returns nothing when no previous crop is recorded', () => {
    expect(rotationHint({ id: 'F-1', cropId: 'corn' }, [])).toBeUndefined();
  });

  test('does not borrow a rotation record from another field', () => {
    const records = [
      {
        kind: 'rotation',
        id: 'R-1',
        fields: { lastCrop: 'soybean' },
        links: ['F-1'],
      },
    ];
    expect(
      rotationHint({ id: 'F-2', cropId: 'corn' }, records),
    ).toBeUndefined();
  });

  test('credits a legume predecessor', () => {
    expect(
      rotationHint(
        { id: 'F-1', cropId: 'corn', previousCropId: 'soybean' },
        [],
      ),
    ).toEqual({ after: 'soybean', note: 'legume N credit possible' });
  });

  test('reads the previous crop from a linked record', () => {
    const records = [
      {
        kind: 'rotation',
        id: 'R-1',
        fields: { lastCrop: 'alfalfa' },
        links: ['F-1'],
      },
    ];
    expect(rotationHint({ id: 'F-1', cropId: 'corn' }, records)).toEqual({
      after: 'alfalfa',
      note: 'legume N credit possible',
    });
  });

  test('warns about a repeated crop', () => {
    expect(
      rotationHint({ id: 'F-1', cropId: 'corn', lastCropId: 'corn' }, []),
    ).toEqual({ after: 'corn', note: 'continuous-crop penalty risk' });
  });

  test('adds no note for an unknown predecessor', () => {
    expect(
      rotationHint({ id: 'F-1', cropId: 'corn', previousCrop: 'sorghum' }, []),
    ).toEqual({ after: 'sorghum' });
  });
});

describe('cropGuide', () => {
  test('maps a crop catalog entry', () => {
    expect(
      cropGuide({
        cropId: 'corn',
        name: 'Corn',
        category: 'grain',
        daysToMaturity: 120,
        seedRateQuantity: 32,
        seedRateUnit: 'lb/ac',
        standLifeYears: 3,
      }),
    ).toEqual({
      name: 'Corn',
      category: 'grain',
      daysToMaturity: 120,
      seedRate: '32 lb/ac',
      standLifeYears: 3,
    });
  });

  test('omits absent values and falls back to the crop id', () => {
    expect(cropGuide({ cropId: 'dry_bean' })).toEqual({ name: 'Dry Bean' });
  });
});

describe('harvestReadiness', () => {
  test('is ready when the stage is mature', () => {
    const result = harvestReadiness(
      { stage: 'mature', moisturePct: 13 },
      { name: 'Corn' },
    );
    expect(result.ready).toBe(true);
    expect(result.reasons.join(' ')).toContain('harvest-ready');
    expect(result.reasons.join(' ')).toContain('15%');
  });

  test('is not ready while growing with short GDD and wet grain', () => {
    const result = harvestReadiness(
      { stage: 'growing', gddFraction: 0.5, moisturePct: 18 },
      { name: 'Corn' },
    );
    expect(result.ready).toBe(false);
    expect(result.reasons.join(' ')).toContain('not mature yet');
    expect(result.reasons.join(' ')).toContain('50%');
    expect(result.reasons.join(' ')).toContain('above 15%');
  });

  test('GDD completion alone marks it ready', () => {
    expect(harvestReadiness({ gddFraction: 1 }, undefined).ready).toBe(true);
  });

  test('explains a field with no stage or GDD', () => {
    const result = harvestReadiness({}, undefined);
    expect(result.ready).toBe(false);
    expect(result.reasons.join(' ')).toContain('No stage or GDD');
  });
});

describe('lossExplanations', () => {
  test('keeps only alerts that mention the field', () => {
    const alerts = [
      { message: 'F-1: frost damage' },
      { message: 'F-2: pest pressure' },
      { message: 'Something else', data: { fieldId: 'F-1' } },
    ];
    expect(lossExplanations(alerts, 'F-1')).toEqual([
      'F-1: frost damage',
      'Something else',
    ]);
  });

  test('caps the list at eight lines', () => {
    const alerts = Array.from({ length: 10 }, (_, index) => ({
      message: `F-1 loss ${index}`,
    }));
    expect(lossExplanations(alerts, 'F-1')).toHaveLength(8);
  });

  test('returns nothing without a field id', () => {
    expect(lossExplanations([{ message: 'F-1 loss' }], '')).toEqual([]);
  });
});

describe('binStrip', () => {
  test('maps storage lots and keeps only set risk flags', () => {
    const rows = binStrip([
      {
        lotId: 'L-1',
        productId: 'corn',
        storageStructureId: 'B-1',
        moisturePct: 14.5,
        holdingWindowExceeded: true,
        siloHeatingRisk: false,
      },
      { lotId: 'L-2', productId: 'soybean' },
      { productId: 'orphan' },
    ]);
    expect(rows).toEqual([
      {
        lotId: 'L-1',
        productId: 'corn',
        structureId: 'B-1',
        moisturePct: 14.5,
        holdingWindowExceeded: true,
      },
      { lotId: 'L-2', productId: 'soybean' },
    ]);
  });
});

describe('fieldHistoryRow', () => {
  test('reads the bounded history projection for the matching field', () => {
    const rows = [
      {
        fieldId: 'f-1',
        seasons: ['corn', 'soybean'],
        distinctCrops: 2,
        diversityIndex: 1,
      },
      { fieldId: 'f-2', seasons: [], distinctCrops: 0 },
    ];
    expect(fieldHistoryRow(rows, 'f-1')).toEqual({
      fieldId: 'f-1',
      seasons: ['corn', 'soybean'],
      distinctCrops: 2,
      diversityIndex: 1,
    });
    expect(fieldHistoryRow(rows, 'f-2')).toEqual({
      fieldId: 'f-2',
      seasons: [],
      distinctCrops: 0,
    });
    expect(fieldHistoryRow(rows, 'f-3')).toBeUndefined();
    expect(fieldHistoryRow(undefined, 'f-1')).toBeUndefined();
  });

  test('derives distinct crops and skips malformed seasons', () => {
    const row = fieldHistoryRow(
      [{ fieldId: 'f-1', seasons: ['corn', 7, 'corn', 'alfalfa'] }],
      'f-1',
    );
    expect(row?.seasons).toEqual(['corn', 'corn', 'alfalfa']);
    expect(row?.distinctCrops).toBe(2);
  });
});

describe('fieldHistoryRow rotation', () => {
  test('parses the engine rotation verdict', () => {
    const row = fieldHistoryRow(
      [
        {
          fieldId: 'f-1',
          seasons: ['corn', 'corn'],
          distinctCrops: 1,
          rotation: {
            cropId: 'corn',
            accepted: false,
            rejected: true,
            penaltyFactor: 0.86,
            requiredIntervalYears: 2,
            consecutiveYears: 1,
            reasons: ['corn on 2 consecutive seasons'],
            advice: 'rotate corn to another crop',
          },
        },
      ],
      'f-1',
    );
    expect(row?.rotation).toEqual({
      cropId: 'corn',
      accepted: false,
      rejected: true,
      penaltyFactor: 0.86,
      requiredIntervalYears: 2,
      consecutiveYears: 1,
      reasons: ['corn on 2 consecutive seasons'],
      advice: 'rotate corn to another crop',
    });
  });

  test('omits rotation when the projection has none', () => {
    const row = fieldHistoryRow(
      [{ fieldId: 'f-1', seasons: ['corn'], distinctCrops: 1 }],
      'f-1',
    );
    expect(row?.rotation).toBeUndefined();
  });
});
