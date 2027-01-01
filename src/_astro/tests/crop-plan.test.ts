import { describe, expect, test } from 'bun:test';
import {
  binStrip,
  cropGuide,
  cropHandlingProfile,
  fieldHistoryRow,
  fieldRisk,
  fieldStress,
  harvestReadiness,
  lossExplanations,
  plantingWindows,
  rotationHint,
} from '../src/game/crop-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#crop-plan]]
describe('fieldStress', () => {
  test('flags cold soil, low water, blocked traffic and compaction', () => {
    const chips = fieldStress({
      soilTemperatureC: 8,
      minSoilTempC: 12,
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
    expect(byLabel.get('Soil temp')?.value).toContain('gate 12 °C');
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

  test('shows rain from either the 24-hour or 48-hour total', () => {
    expect(fieldStress({ rainMmLast24h: 0, rainMmLast48h: 8 })).toEqual([
      { label: 'Rain', value: '0 mm 24h · 8 mm 48h', tone: 'info' },
    ]);
    expect(fieldStress({ rainMmLast48h: 8 })).toEqual([
      { label: 'Rain', value: '8 mm 48h', tone: 'info' },
    ]);
    expect(fieldStress({ rainMmLast24h: 12.5 })).toEqual([
      { label: 'Rain', value: '12.5 mm 24h', tone: 'info' },
    ]);
  });

  test('mentions 48-hour rain when the observation carries it', () => {
    const [chip] = fieldStress({ rainMmLast24h: 12.5, rainMmLast48h: 20 });
    expect(chip?.value).toBe('12.5 mm 24h · 20 mm 48h');
  });

  test('shows crust loss and uses the engine replant verdict for tone', () => {
    expect(fieldStress({ crustLossPct: 0 })).toEqual([]);
    expect(fieldStress({ crustLossPct: 12.5 })).toEqual([
      { label: 'Crust loss', value: '12.5% stand', tone: 'info' },
    ]);
    const [danger] = fieldStress({
      crustLossPct: 25,
      replantRecommended: true,
    });
    expect(danger?.label).toBe('Crust loss');
    expect(danger?.value).toBe('25% stand · replant recommended');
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
    ).toEqual({ after: 'soybean', note: 'soybean banked legume N in the soil' });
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

  const crops = [
    { cropId: 'soybean', name: 'Soybean' },
    { cropId: 'canola', name: 'Canola', category: 'oilseed' },
  ];

  test('names the banked soybean credit without crediting the next crop', () => {
    const hint = rotationHint(
      { id: 'F-1', cropId: 'canola', previousCropId: 'soybean' },
      [],
      crops,
    );
    expect(hint?.note).toContain('soybean banked legume N in the soil');
    expect(hint?.note).toContain('Canola fixes no nitrogen');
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

  test('reads the explain quality split and labels it an estimate', () => {
    const result = harvestReadiness(
      {
        stage: 'mature',
        explain: { qualitySplit: { moisturePct: 17.5 } },
      },
      { name: 'Corn' },
    );
    expect(result.reasons.join(' ')).toContain('Estimated moisture 17.5%');
    expect(result.reasons.join(' ')).toContain('above 15%');
  });

  test('explains a field with no stage or GDD', () => {
    const result = harvestReadiness({}, undefined);
    expect(result.ready).toBe(false);
    expect(result.reasons.join(' ')).toContain('No stage or GDD');
  });

  test('reads produce moisture as fruit water, never a drying charge', () => {
    const result = harvestReadiness(
      { stage: 'mature', moisturePct: 87 },
      {
        cropId: 'pumpkin',
        handling: {
          handlingClass: 'produce',
          idealHarvestMoisturePct: { min: 80, max: 85 },
        },
      },
    );
    expect(result.reasons.join(' ')).toContain('fruit water');
    expect(result.reasons.join(' ')).toContain('immature');
    expect(result.reasons.join(' ')).not.toContain('drying charge');
    expect(result.reasons.join(' ')).not.toContain('elevator');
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
      seasonRows: [{ cropId: 'corn' }, { cropId: 'soybean' }],
      distinctCrops: 2,
      diversityIndex: 1,
    });
    expect(fieldHistoryRow(rows, 'f-2')).toEqual({
      fieldId: 'f-2',
      seasons: [],
      seasonRows: [],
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

describe('fieldRisk', () => {
  test('reads pest pressure against the action threshold with its authority', () => {
    const chips = fieldRisk({
      pestPressure: {
        profileId: 'corn_rootworm',
        profileName: 'Corn rootworm',
        kind: 'insect',
        pressure: 0.3,
        actionThreshold: 0.2,
        degreeDayShare: 0.62,
        provisional: false,
      },
    });
    const chip = chips[0];
    expect(chip?.id).toBe('pest-pressure');
    expect(chip?.value).toBe('0.3 / 0.2 · above threshold');
    expect(chip?.tone).toBe('danger');
    expect(chip?.ratio).toBeCloseTo(1.5, 5);
    expect(chip?.authority).toBe('advisory');
    expect(chip?.detail).toContain('Corn rootworm');
    expect(chip?.detail).toContain('62% of degree days');
  });

  test('marks a provisional pressure as estimate/low without a settlement claim', () => {
    const [chip] = fieldRisk({
      pestPressure: {
        profileId: 'white_mould',
        profileName: 'White mould',
        kind: 'disease',
        pressure: 0.1,
        actionThreshold: 0.2,
        provisional: true,
      },
    });
    expect(chip?.detail).toContain('provisional - loss band is estimate/low');
    expect(chip?.value).toContain('below threshold');
  });

  test('reads persisted resistance and the last spray that moved it', () => {
    const [chip] = fieldRisk({
      sprayResistance: {
        sameModeResistance: 0.32,
        lastSpray: {
          orderId: 'WO-1',
          productId: 'Product A',
          modeOfAction: 'Group 4',
          yearIndex: 0,
          day: 120,
        },
      },
    });
    expect(chip?.id).toBe('spray-resistance');
    expect(chip?.value).toBe('32% same-mode');
    expect(chip?.tone).toBe('warning');
    expect(chip?.authority).toBe('persisted');
    expect(chip?.detail).toContain('Group 4');
    expect(chip?.detail).toContain('day 120');
  });

  test('keeps the pollination shortfall and the bloom hive hazard apart', () => {
    const [chip] = fieldRisk({
      pollination: { factor: 0.72, shortfallPct: 28, bloomSprayHiveRisk: true },
    });
    expect(chip?.label).toBe('Pollination');
    expect(chip?.value).toBe('72% set · bee hazard');
    expect(chip?.tone).toBe('danger');
    expect(chip?.detail).toContain('28% shortfall');
  });

  test('reads the weed band from the stage and bounded pressure', () => {
    const [chip] = fieldRisk({ weedStage: 'large', weedPressure: 0.9 });
    expect(chip?.label).toBe('Weed band');
    expect(chip?.value).toBe('Large · 90%');
    expect(chip?.tone).toBe('danger');
    expect(chip?.detail).toContain('raw seedbank stays hidden');
  });

  test('reads the herbicide carryover band and decay horizon', () => {
    const [chip] = fieldRisk({
      herbicideCarryover: 0.55,
      herbicideCarryoverBand: 'caution',
      herbicideDaysToSafe: 42,
      herbicidePlantBackDays: 17,
    });
    expect(chip?.label).toBe('Herbicide carryover');
    expect(chip?.value).toBe('Caution · 55% residue · safe in 42d');
    expect(chip?.tone).toBe('warning');
    expect(chip?.detail).toContain('plant-back 17 day(s)');
  });

  test('flags a stale wildlife observation and drops an absent one', () => {
    const [chip] = fieldRisk({
      wildlifeObservation: {
        pressure: null,
        observationAgeDays: 20,
        stale: true,
      },
    });
    expect(chip?.value).toBe('not published · stale');
    expect(chip?.tone).toBe('warning');
    expect(chip?.detail).toBe('scouted 20 day(s) ago');
    expect(fieldRisk({})).toEqual([]);
  });

  test('does not invent a pressure when the pest profile has none', () => {
    const [chip] = fieldRisk({
      pestPressure: { profileId: 'aphid', actionThreshold: 0.18 },
    });
    expect(chip).toBeUndefined();
  });

  test('reads amendments, soil water, stage weight and the water gate', () => {
    const chips = fieldRisk({
      amendmentCount: 3,
      soilWaterMm: 12,
      fieldCapacityMm: 60,
      wiltingPointMm: 18,
      waterBudget: {
        irrigationWindowAdvice: {
          weight: 1.5,
          inPeakWindow: true,
          peakStages: ['flowering', 'grain_fill'],
          stageWeights: { flowering: 1.5, grain_fill: 1.3 },
        },
      },
      waterService: {
        status: 'blocked',
        nextRejectionCode: 'WATER_RIGHT_EXPIRED',
        nextRejectionReason: 'The water right has expired.',
      },
    });
    const byId = new Map(chips.map((chip) => [chip.id, chip]));
    expect(byId.get('amendments')?.value).toBe('3 active');
    expect(byId.get('amendments')?.authority).toBe('persisted');
    expect(byId.get('soil-water')?.value).toBe('12 / 60 mm');
    expect(byId.get('soil-water')?.tone).toBe('warning');
    expect(byId.get('soil-water')?.detail).toBe('wilting point 18 mm');
    expect(byId.get('water-stage')?.value).toBe('×1.5 · peak window');
    expect(byId.get('water-stage')?.tone).toBe('warning');
    expect(byId.get('water-stage')?.detail).toBe('peak: flowering, grain_fill');
    expect(byId.get('water-gate')?.value).toBe('water right expired');
    expect(byId.get('water-gate')?.detail).toBe('The water right has expired.');
  });

  test('keeps water chips absent when the field publishes nothing', () => {
    expect(
      fieldRisk({
        amendmentCount: 0,
        soilWaterMm: 40,
        waterBudget: {},
        waterService: { status: 'ok' },
      }).map((chip) => chip.id),
    ).toEqual(['soil-water']);
  });
});

describe('cropHandlingProfile', () => {
  test('reads the projected handling block', () => {
    const profile = cropHandlingProfile({
      handling: {
        handlingClass: 'grain',
        moistureKind: 'grain moisture',
        idealHarvestMoisturePct: { min: 15, max: 20 },
        safeStorageMoisturePct: { min: 13, max: 15 },
        severeMoisturePct: 22,
        dryingGatePct: 15,
        drydownPctPerDay: 0.6,
        testWeightLbPerBu: { min: 56, max: 56 },
      },
    });
    expect(profile?.safeStorage).toEqual({ min: 13, max: 15 });
    expect(profile?.severeMoisturePct).toBe(22);
    expect(profile?.drydownPctPerDay).toBe(0.6);
    expect(profile?.testWeightLbPerBu).toEqual({ min: 56, max: 56 });
  });

  test('stays undefined when no band is published', () => {
    expect(cropHandlingProfile({ name: 'Corn' })).toBeUndefined();
  });
});

describe('harvestReadiness bands', () => {
  const corn = {
    name: 'Corn',
    handling: {
      idealHarvestMoisturePct: { min: 15, max: 20 },
      safeStorageMoisturePct: { min: 13, max: 15 },
      severeMoisturePct: 22,
      drydownPctPerDay: 0.6,
    },
  };

  test('uses the market band when the crop publishes one', () => {
    const result = harvestReadiness(
      { stage: 'mature', moisturePct: 17 },
      corn,
    );
    expect(result.reasons.join(' ')).toContain('15-20% market band');
    expect(result.moisture?.valuePct).toBe(17);
    expect(result.moisture?.safeStorage).toEqual({ min: 13, max: 15 });
  });

  test('reads a dry crop as inside the safe-storage band', () => {
    const result = harvestReadiness(
      { stage: 'mature', moisturePct: 14 },
      corn,
    );
    expect(result.reasons.join(' ')).toContain('13-15% safe-storage band');
  });

  test('warns above the severe gate', () => {
    const result = harvestReadiness(
      { stage: 'mature', moisturePct: 24 },
      corn,
    );
    expect(result.reasons.join(' ')).toContain('22% severe gate');
  });

  test('forecasts drydown days as an estimate', () => {
    const result = harvestReadiness(
      { stage: 'mature', moisturePct: 23 },
      corn,
    );
    expect(result.reasons.join(' ')).toContain('about 5 more day(s)');
    expect(result.reasons.join(' ')).toContain('estimate');
  });
});

describe('plantingWindows', () => {
  test('reads the catalog window and optimum window', () => {
    const windows = plantingWindows({
      plantingWindow: {
        start: { month: 4, day: 15 },
        end: { month: 6, day: 5 },
      },
      optimalPlantingWindow: {
        start: { month: 4, day: 25 },
        end: { month: 5, day: 20 },
      },
    });
    expect(windows.window).toEqual({
      startMonth: 4,
      startDay: 15,
      endMonth: 6,
      endDay: 5,
    });
    expect(windows.optimal?.startMonth).toBe(4);
  });

  test('is empty when the crop publishes no window', () => {
    expect(plantingWindows({ name: 'Corn' })).toEqual({});
  });
});

describe('harvest readiness test weight', () => {
  test('surfaces the engine quality-split test weight', () => {
    const readiness = harvestReadiness({
      id: 'F-1',
      crop: { id: 'corn', stage: 'mature' },
      explain: { qualitySplit: { testWeight: 58 } },
    });
    expect(readiness.reasons.join(' ')).toContain('Test weight 58');
  });
});
