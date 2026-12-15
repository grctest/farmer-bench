import { describe, expect, test } from 'bun:test';
import type { SaleableLotView } from '../src/game/desk-views.ts';
import {
  buyerComparison,
  inspectionGauges,
  lotQuality,
  lotQualityToneClass,
  mixingWarning,
  storageGuidance,
  storageLotPassport,
} from '../src/game/lot-quality.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#lot-quality]]
const lot: SaleableLotView = {
  lotId: 'LOT-1',
  cropId: 'corn',
  quantity: 120,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 420,
  spotQuoteCentsPerUnit: 445,
  spotQuoteSource: 'lot-value',
  gradeDiscountRate: 0.05,
  buyerStandingMultiplier: 0.98,
  moisturePct: 16.5,
  projectedMoisturePct: 15.2,
  moistureDiscountCents: 300,
  testWeightLbPerBu: 54,
  proteinPct: 11.2,
  mycotoxinRiskIndex: 60,
  dockagePct: 0.03,
  crackedGrainPct: 0.01,
  binMixingDockagePct: 0.02,
  wetHoldingHours: 6,
  wetHoldingLimitHours: 4,
  inspectionRecommended: true,
  phiViolated: true,
  sampleGradeSuspected: true,
  traceable: false,
  enablingTool: 'sell_spot',
};

describe('lot quality', () => {
  test('explains each deduction with a reason', () => {
    const lines = lotQuality(lot, { daysHeld: 200, currentDay: 12 });
    const byLabel = new Map(lines.map((line) => [line.label, line]));
    expect(byLabel.get('Base price')?.value).toBe('$4.50/bu');
    expect(byLabel.get('Grade discount')?.reason).toBe('No. 2');
    expect(byLabel.get('Buyer standing')?.value).toBe('×0.98');
    expect(byLabel.get('Moisture discount')?.reason).toBe('shrink and drying');
    expect(byLabel.get('Moisture')?.value).toContain('projected 15.2%');
    expect(byLabel.get('Wet holding')?.tone).toBe('danger');
    expect(byLabel.get('PHI')?.tone).toBe('danger');
    expect(byLabel.get('Mycotoxin risk')?.tone).toBe('danger');
    expect(byLabel.get('Traceability')?.tone).toBe('warning');
    expect(byLabel.get('Days held')?.tone).toBe('warning');
    expect(byLabel.get('Quote as of')?.value).toBe('day 12');
  });

  test('omits absent factors instead of inventing them', () => {
    const bare: SaleableLotView = {
      lotId: 'LOT-2',
      cropId: 'wheat',
      quantity: 10,
      unit: 'bu',
      grade: null,
      basePriceCentsPerUnit: 600,
      netQuoteCentsPerUnit: 600,
      moisturePct: null,
      testWeightLbPerBu: null,
      wetHoldingHours: 0,
      wetHoldingLimitHours: null,
      phiViolated: false,
      sampleGradeSuspected: false,
      enablingTool: 'sell_spot',
    };
    const labels = lotQuality(bare).map((line) => line.label);
    expect(labels).toEqual(['Base price', 'Net quote']);
  });

  test('names flower detail as not published instead of inventing it', () => {
    const lines = lotQuality({
      ...lot,
      cropId: 'sunflower_flowers',
      unit: 'bunch',
    });
    const line = lines.find((entry) => entry.label === 'Flower detail');
    expect(line?.value).toBe('not published');
    expect(line?.reason).toContain('vase life');
  });

  test('warns about bin mixing only when dockage is positive', () => {
    expect(mixingWarning(lot)).toContain('Bin mixing dockage 2%');
    expect(mixingWarning({ ...lot, binMixingDockagePct: 0 })).toBeUndefined();
  });
});

describe('inspection gauges', () => {
  test('scales each present reading and labels display scales', () => {
    const gauges = inspectionGauges(lot);
    const byLabel = new Map(gauges.map((gauge) => [gauge.label, gauge]));
    expect(byLabel.get('Wet holding')?.max).toBe(4);
    expect(byLabel.get('Wet holding')?.scale).toBe('engine limit');
    expect(byLabel.get('Wet holding')?.tone).toBe('danger');
    expect(byLabel.get('Moisture')?.max).toBe(25);
    expect(byLabel.get('Moisture')?.scale).toBe('display scale');
    expect(byLabel.get('Test weight')?.max).toBe(60);
    expect(byLabel.get('Test weight')?.scale).toBe('display scale');
    expect(byLabel.get('Mycotoxin index')?.max).toBe(100);
    expect(byLabel.get('Mycotoxin index')?.scale).toBe('index scale');
    expect(byLabel.get('Dockage')?.value).toBe(3);
    expect(byLabel.get('Dockage')?.max).toBe(10);
  });

  test('scales test weight to the catalog typical for the crop', () => {
    const gauges = inspectionGauges({
      ...lot,
      cropId: 'oats',
      testWeightLbPerBu: 32,
      typicalTestWeightLbPerBu: 32,
    });
    const gauge = gauges.find((entry) => entry.label === 'Test weight');
    expect(gauge?.max).toBe(32);
    expect(gauge?.tone).toBe('success');
    expect(gauge?.scale).toBe('catalog typical');
  });

  test('shows wet holding only when a limit is present', () => {
    const gauges = inspectionGauges({
      ...lot,
      wetHoldingHours: 6,
      wetHoldingLimitHours: null,
    });
    expect(gauges.map((gauge) => gauge.label)).not.toContain('Wet holding');
  });

  test('omits absent readings instead of inventing them', () => {
    const gauges = inspectionGauges({
      ...lot,
      moisturePct: null,
      testWeightLbPerBu: null,
      mycotoxinRiskIndex: null,
      dockagePct: undefined,
      wetHoldingHours: 0,
      wetHoldingLimitHours: null,
    });
    expect(gauges).toEqual([]);
  });
});

describe('buyer comparison', () => {
  const counterparties = [
    {
      counterpartyId: 'COOP-1',
      score: 72,
      band: 'trusted',
      priceMultiplier: 1.03,
    },
    {
      counterpartyId: 'MILL-2',
      score: 55,
      band: 'neutral',
      priceMultiplier: 0.98,
    },
    {
      counterpartyId: 'PORT-3',
      score: 80,
      band: 'preferred',
      priceMultiplier: 1.1,
    },
  ];

  test('sorts best net first and labels every row an estimate', () => {
    const rows = buyerComparison(lot, counterparties);
    expect(rows.map((row) => row.counterpartyId)).toEqual([
      'PORT-3',
      'COOP-1',
      'MILL-2',
    ]);
    expect(rows.every((row) => row.estimate)).toBe(true);
  });

  test('scales the net quote by each buyer relative to the standing already applied', () => {
    const rows = buyerComparison(lot, counterparties);
    const byId = new Map(rows.map((row) => [row.counterpartyId, row]));
    const coop = byId.get('COOP-1');
    expect(coop?.relativeMultiplier).toBeCloseTo(1.03 / 0.98, 6);
    expect(coop?.netEstimateCents).toBe(Math.round(420 * (1.03 / 0.98)));
    expect(byId.get('MILL-2')?.netEstimateCents).toBe(420);
  });

  test('is empty when the lot has no standing multiplier', () => {
    expect(
      buyerComparison(
        { ...lot, buyerStandingMultiplier: undefined },
        counterparties,
      ),
    ).toEqual([]);
  });
});

describe('storageLotPassport', () => {
  test('lists quality rows and flags risky holding', () => {
    const passport = storageLotPassport({
      lotId: 'LOT-9',
      productId: 'corn',
      quantity: 1200,
      unit: 'bu',
      moisturePct: 18,
      grade: 'hold',
      holdingTempC: 31,
      elapsedHoldingDays: 30,
      holdingWindowDays: 21,
      holdingWindowExceeded: true,
      siloHeatingRisk: true,
      sampleGradeSuspected: true,
      wetHoldingHours: 4,
    });
    expect(passport.lotId).toBe('LOT-9');
    expect(passport.rows.map((row) => row.label)).toEqual(
      expect.arrayContaining(['Moisture', 'Grade', 'Held', 'Wet holding']),
    );
    expect(passport.flags).toEqual(
      expect.arrayContaining([
        'Moisture above the safe storage band; dry or aerate.',
        'Holding window exceeded; sell, dry or move the lot.',
        'Silo heating risk; aerate now.',
        'Sample grade suspected; the elevator may dock the lot.',
      ]),
    );
  });

  test('keeps zone provenance and the cut number on a zoned lot', () => {
    const passport = storageLotPassport({
      lotId: 'L-F-001-Z-03-cut_flowers-Y1-cut2',
      productId: 'cut_flowers',
      fieldId: 'F-001',
      zoneId: 'Z-03',
      cutNumber: 2,
    });
    expect(passport.rows).toEqual(
      expect.arrayContaining([
        { label: 'Field', value: 'F-001' },
        { label: 'Zone', value: 'Z-03' },
        { label: 'Cut', value: 'cut 2' },
      ]),
    );
    expect(
      storageLotPassport({ lotId: 'LOT-1', productId: 'wheat' }).rows.map(
        (row) => row.label,
      ),
    ).not.toEqual(expect.arrayContaining(['Zone']));
  });

  test('reports an empty state and no flags for a clean lot', () => {
    const passport = storageLotPassport({ lotId: 'LOT-1', productId: 'wheat' });
    expect(passport.flags).toEqual([]);
    expect(passport.rows).toEqual([
      { label: 'Quality', value: 'not reported' },
    ]);

    const clean = storageLotPassport({
      lotId: 'LOT-2',
      productId: 'wheat',
      moisturePct: 13,
      holdingTempC: 12,
    });
    expect(clean.flags).toEqual([]);
  });
});

describe('storageGuidance', () => {
  const grain = {
    lotId: 'LOT-G',
    productId: 'corn',
    unit: 'bu',
  };
  const potato = {
    lotId: 'LOT-R',
    productId: 'potato',
    unit: 'cwt',
  };
  const hay = { lotId: 'LOT-F', productId: 'hay', unit: 'kg' };
  const flowers = {
    lotId: 'LOT-C',
    productId: 'cut_flowers',
    unit: 'bunch',
  };
  const milk = { lotId: 'LOT-M', productId: 'milk', unit: 'lb' };

  test('classifies grain and dries it to the safe moisture band', () => {
    const safe = storageGuidance({ ...grain, moisturePct: 13.5 });
    expect(safe.className).toBe('grain');
    expect(safe.drying).toContain('15%');
    expect(safe.risks).toEqual([]);

    const wet = storageGuidance({ ...grain, moisturePct: 19 });
    expect(wet.className).toBe('grain');
    expect(wet.risks.join(' ')).toContain('19%');
    expect(wet.risks.join(' ')).toContain('15%');
    expect(wet.actionHint).toContain('aer');
  });

  test('flags grain heating only from a reported warm temperature', () => {
    const hot = storageGuidance({
      ...grain,
      moisturePct: 19,
      holdingTempC: 27,
    });
    expect(hot.risks.join(' ')).toContain('27 °C');
    const noTemp = storageGuidance({ ...grain, moisturePct: 19 });
    expect(noTemp.risks.join(' ')).not.toContain('°C');
  });

  test('classifies root crops and prescribes curing before cool holding', () => {
    const guidance = storageGuidance({ ...potato, holdingTempC: 18 });
    expect(guidance.className).toBe('root');
    expect(guidance.curing).toContain('Cure');
    expect(guidance.curing).toContain('10-14 days');
    expect(guidance.drying).not.toContain('safe band');
    expect(guidance.risks.join(' ')).toContain('18 °C');
    expect(guidance.risks.join(' ')).toContain('4-10 °C');

    const cold = storageGuidance({ ...potato, holdingTempC: 1 });
    expect(cold.risks.join(' ')).toContain('frost');
  });

  test('classifies forage and warns about bale combustion', () => {
    const wet = storageGuidance({ ...hay, moisturePct: 24 });
    expect(wet.className).toBe('forage');
    expect(wet.risks.join(' ')).toContain('24%');
    expect(wet.risks.join(' ')).toContain('18%');
    expect(wet.risks.join(' ')).toContain('combustion');

    const safe = storageGuidance({ ...hay, moisturePct: 14 });
    expect(safe.risks).toEqual([]);
  });

  test('classifies flowers and holds them cool for shelf life', () => {
    const guidance = storageGuidance({ ...flowers, holdingTempC: 18 });
    expect(guidance.className).toBe('flower');
    expect(guidance.drying).toContain('2-5 °C');
    expect(guidance.drying).toContain('shelf life');
    expect(guidance.risks.join(' ')).toContain('18 °C');
    expect(guidance.risks.join(' ')).toContain('vase life');
  });

  test('classifies produce and warns below the 10 °C chilling floor', () => {
    const pumpkin = { lotId: 'LOT-P', productId: 'pumpkin', unit: 'lb' };
    const cool = storageGuidance({ ...pumpkin, holdingTempC: 12 });
    expect(cool.className).toBe('produce');
    expect(cool.drying).toContain('No grain drying');
    expect(cool.drying).toContain('10-13 °C');
    expect(cool.drying).toContain('70-75%');
    expect(cool.risks).toEqual([]);

    const chilled = storageGuidance({ ...pumpkin, holdingTempC: 6 });
    expect(chilled.risks.join(' ')).toContain('chilling');
    expect(chilled.risks.join(' ')).toContain('10 °C');
    expect(chilled.actionHint).toContain('7-14 day');
  });

  test('treats pumpkin moisture as fruit water in the lot passport', () => {
    const passport = storageLotPassport({
      lotId: 'LOT-P',
      productId: 'pumpkin',
      moisturePct: 87,
      holdingTempC: 8,
    });
    expect(passport.rows).toEqual(
      expect.arrayContaining([{ label: 'Moisture', value: '87% fruit water' }]),
    );
    expect(passport.flags.join(' ')).not.toContain('Moisture above');
    expect(passport.flags.join(' ')).toContain('chills');
  });

  test('classifies livestock products and keeps the cold chain', () => {
    const guidance = storageGuidance({ ...milk, holdingTempC: 12 });
    expect(guidance.className).toBe('livestock-product');
    expect(guidance.drying).toContain('4 °C');
    expect(guidance.risks.join(' ')).toContain('12 °C');
    expect(guidance.risks.join(' ')).toContain('cold chain');
  });

  test('classifies sugar beet as a root even though its id says beet', () => {
    expect(
      storageGuidance({ lotId: 'LOT-S', productId: 'sugar_beet', unit: 't' })
        .className,
    ).toBe('root');
    expect(
      storageGuidance({ lotId: 'LOT-S', productId: 'winter_wheat', unit: 'bu' })
        .className,
    ).toBe('grain');
  });

  test('falls back to the unit when the product id is unfamiliar', () => {
    expect(
      storageGuidance({
        lotId: 'LOT-U',
        productId: 'mystery-crop',
        unit: 'bale',
      }).className,
    ).toBe('forage');
    expect(
      storageGuidance({ lotId: 'LOT-U', productId: 'mystery-crop', unit: 'bu' })
        .className,
    ).toBe('grain');
  });

  test('never invents numbers for missing values', () => {
    const guidance = storageGuidance({ lotId: 'LOT-0', productId: 'corn' });
    expect(guidance.className).toBe('grain');
    expect(guidance.risks).toEqual([]);
    expect(guidance.drying).toContain('15%');
    expect(guidance.drying).not.toContain('undefined');
    expect(guidance.risks.join(' ')).not.toContain('NaN');

    const nulls = storageGuidance({
      lotId: 'LOT-0',
      productId: 'potato',
      moisturePct: null,
      holdingTempC: null,
      storability: null,
      grade: null,
    });
    expect(nulls.risks).toEqual([]);
    expect(nulls.drying).not.toMatch(/\d+% moisture/);
  });

  test('returns a neutral line for an unknown product and unit', () => {
    const guidance = storageGuidance({
      lotId: 'LOT-X',
      productId: 'widget',
      unit: 'each',
      moisturePct: 80,
    });
    expect(guidance.className).toBe('other');
    expect(guidance.curing).toBeUndefined();
    expect(guidance.drying).toBeUndefined();
    expect(guidance.risks).toEqual([]);
    expect(guidance.actionHint).toContain('No class-specific');
  });
});

describe('lotQualityToneClass', () => {
  test('maps tones to text classes', () => {
    expect(lotQualityToneClass('danger')).toBe('text-destructive');
    expect(lotQualityToneClass('warning')).toContain('amber');
    expect(lotQualityToneClass(undefined)).toBe('');
  });
});
