import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  amendmentProfileViews,
  amendmentSlots,
  fuelLadder,
  labelChecks,
  nitrogenPlannerViews,
  nutrientAdviceViews,
  nutrientGauges,
  phStatus,
  seedLots,
  varietyCatalog,
} from '../src/game/input-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#input-plan]]
function record(
  kind: string,
  id: string,
  fields?: Readonly<Record<string, string | number | boolean>>,
): EntityRecordView {
  return fields === undefined ? { kind, id } : { kind, id, fields };
}

describe('nutrient gauges', () => {
  test('reads N/P/K aliases and marks the band status', () => {
    const gauges = nutrientGauges([
      {
        fieldId: 'F-1',
        soil: {
          nitrateNitrogenKgHa: 20,
          phosphorusKgHa: 40,
          potassiumKgHa: 200,
        },
        nitrogenTargetLow: 30,
        nitrogenTargetHigh: 60,
      },
      { id: 'F-2', n: 80, nTargetLow: 30, nTargetHigh: 60 },
    ]);
    expect(gauges[0]).toEqual({
      id: 'F-1',
      n: 20,
      p: 40,
      k: 200,
      targetBand: { low: 30, high: 60 },
      status: 'low',
    });
    expect(gauges[1]).toEqual({
      id: 'F-2',
      n: 80,
      targetBand: { low: 30, high: 60 },
      status: 'high',
    });
  });

  test('omits status when no band is reported', () => {
    const [gauge] = nutrientGauges([{ id: 'F-1', nitrateNitrogenKgHa: 42 }]);
    expect(gauge).toEqual({ id: 'F-1', n: 42 });
    expect(gauge?.status).toBeUndefined();
  });
});

describe('pH status', () => {
  test('returns an empty object for fields with no pH data', () => {
    expect(phStatus([])).toEqual({});
    expect(phStatus([{ id: 'F-1' }, { id: 'F-2', acres: 40 }])).toEqual({});
  });

  test('keeps the reported pH and a lime lag note', () => {
    expect(
      phStatus([
        { id: 'F-1', ph: 6.2, limeStatus: 'applied_pending_incorporation' },
      ]),
    ).toEqual({ ph: 6.2, lagNote: 'Lime applied pending incorporation' });
  });

  test('never assumes a target', () => {
    expect(phStatus([{ id: 'F-1', ph: 5.9 }])).toEqual({ ph: 5.9 });
    expect(phStatus([{ id: 'F-1', ph: 5.9, phTarget: 6.5 }])).toEqual({
      ph: 5.9,
      target: 6.5,
    });
  });

  test('reads the engine lime advisory for pH and target', () => {
    expect(
      phStatus([
        {
          id: 'F-1',
          limeAdvice: {
            ph: 5.9,
            targetPh: 6.5,
            optimalBand: { min: 6.1, max: 6.8 },
          },
        },
      ]),
    ).toEqual({ ph: 5.9, target: 6.5 });
  });
});

describe('amendment slots', () => {
  test('builds slot text only when both values are present', () => {
    expect(
      amendmentSlots([record('amendmentSlots', 'A-1', { used: 3, cap: 6 })]),
    ).toEqual({ used: 3, cap: 6, text: '3 of 6 slots' });
    expect(
      amendmentSlots([record('field', 'F-1', { amendmentsUsed: 2 })]),
    ).toEqual({ used: 2 });
  });

  test('counts amendment records when no slot use is reported', () => {
    expect(
      amendmentSlots([
        record('amendment', 'AM-1', { amendmentId: 'compost' }),
        record('amendment', 'AM-2', { amendmentId: 'biochar' }),
      ]),
    ).toEqual({ used: 2 });
  });
});

describe('seed lots', () => {
  test('keeps only seed products and merges matching records', () => {
    const lots = seedLots(
      [
        { productId: 'seed-corn', name: 'Corn seed', category: 'seed' },
        { productId: 'diesel', name: 'Diesel', category: 'fuel' },
      ],
      [
        record('lot', 'L-1', {
          productId: 'seed-corn',
          quantity: 100,
          unit: 'seeds',
          valueCents: 5_000,
          expiresDay: 120,
        }),
        record('lot', 'L-2', {
          productId: 'seed-corn',
          quantity: 50,
          unit: 'seeds',
          valueCents: 2_500,
          expiresDay: 90,
        }),
        record('lot', 'L-3', {
          productId: 'diesel',
          quantity: 50,
          unit: 'L',
          valueCents: 6_000,
        }),
      ],
    );
    expect(lots).toEqual([
      {
        productId: 'seed-corn',
        name: 'Corn seed',
        quantity: 150,
        unit: 'seeds',
        valueCents: 7_500,
        expiry: 90,
      },
    ]);
  });
});

describe('label checks', () => {
  test('keeps only present label fields', () => {
    expect(
      labelChecks([
        record('pesticide', 'P-1', { phiDays: 21, bufferM: 15 }),
        record('pesticide', 'P-2', { resistanceMode: 'Group 2' }),
        record('worker', 'W-1', { skill: 70 }),
      ]),
    ).toEqual([
      { id: 'P-1', phiDays: 21, bufferM: 15 },
      { id: 'P-2', resistanceMode: 'Group 2' },
    ]);
  });
});

describe('fuel ladder', () => {
  test('maps reported diesel prices without inventing steps', () => {
    expect(
      fuelLadder(
        [record('lot', 'L-1', { productId: 'diesel', priceCents: 128 })],
        [
          { productId: 'diesel', priceCents: 125, changeCents: 3 },
          { productId: 'propane', priceCents: 90 },
          { productId: 'corn', priceCents: 450 },
        ],
      ),
    ).toEqual([
      { productId: 'diesel', priceCents: 125, changeCents: 3 },
      { productId: 'propane', priceCents: 90 },
    ]);
  });
});

describe('nutrient advice views', () => {
  test('reads the published advisory, band, MRTN and credits', () => {
    expect(
      nutrientAdviceViews([
        {
          fieldId: 'F-1',
          nutrientAdvice: {
            soilNitrogenLbPerAcre: 118,
            soilPhosphorusLbPerAcre: 40,
            soilPotassiumLbPerAcre: 200,
            soilPh: 6.2,
            limeNeutralPh: 6.8,
            phOptimalBand: { min: 6, max: 7 },
            sufficiency: {
              nitrogen: {
                uptakeFraction: 0.44,
                status: 'deficient',
                actualUptakeKgHa: 42,
                potentialUptakeKgHa: 96,
              },
              phosphorus: { uptakeFraction: 0.8, status: 'adequate' },
              potassium: null,
              limitingNutrient: 'nitrogen',
              nutrientQuality: 0.44,
              phQuality: 0.94,
            },
            mrtn: {
              previousCropId: 'soybean',
              minimumRateLbNPerAcre: 135,
              maximumRateLbNPerAcre: 160,
              mrtnRateLbNPerAcre: 148,
              source: 'agronomy nutrient guidance',
            },
            credits: {
              residueLbPerAcre: 40,
              coverLbPerAcre: 0,
              legumeLbPerAcre: 0,
              organicMatterLbPerAcre: 30,
              totalLbPerAcre: 70,
            },
          },
        },
        { id: 'F-2', soilWaterMm: 34 },
      ]),
    ).toEqual([
      {
        id: 'F-1',
        soilNitrogenLbAc: 118,
        soilPhosphorusLbAc: 40,
        soilPotassiumLbAc: 200,
        soilPh: 6.2,
        limeNeutralPh: 6.8,
        phBand: { low: 6, high: 7 },
        nitrogen: {
          uptakeFraction: 0.44,
          status: 'deficient',
          actualKgHa: 42,
          potentialKgHa: 96,
        },
        phosphorus: { uptakeFraction: 0.8, status: 'adequate' },
        limitingNutrient: 'nitrogen',
        nutrientQuality: 0.44,
        phQuality: 0.94,
        mrtn: {
          previousCropId: 'soybean',
          lowLbAc: 135,
          highLbAc: 160,
          rateLbAc: 148,
        },
        credits: {
          residueLbAc: 40,
          coverLbAc: 0,
          legumeLbAc: 0,
          organicMatterLbAc: 30,
          totalLbAc: 70,
        },
      },
    ]);
  });

  test('keeps an advice row that publishes only soil values', () => {
    expect(
      nutrientAdviceViews([
        {
          id: 'F-3',
          nutrientAdvice: {
            soilPh: 5.9,
            sufficiency: null,
            mrtn: null,
            credits: {},
          },
        },
      ]),
    ).toEqual([{ id: 'F-3', soilPh: 5.9 }]);
    expect(nutrientAdviceViews([{ id: 'F-4' }])).toEqual([]);
  });
});

describe('nitrogen planner', () => {
  const field = {
    fieldId: 'F-1',
    soilNitrateKgHa: 22,
    soilAmmoniumKgHa: 4,
    activeOrganicNKgHa: 60,
    residueKgHa: 900,
    nitrogenProcessFlux: {
      mineralizationKgHa: 1.2,
      denitrificationKgHa: 0.4,
      leachingKgHa: 2.5,
    },
    nutrientAdvice: {
      soilNitrogenLbPerAcre: 118,
      sufficiency: {
        nitrogen: {
          uptakeFraction: 0.44,
          status: 'deficient',
          actualUptakeKgHa: 42,
          potentialUptakeKgHa: 96,
        },
      },
      mrtn: {
        previousCropId: 'soybean',
        minimumRateLbNPerAcre: 135,
        maximumRateLbNPerAcre: 160,
        mrtnRateLbNPerAcre: 148,
      },
      credits: {
        residueLbPerAcre: 40,
        legumeLbPerAcre: 12,
        organicMatterLbPerAcre: 30,
        totalLbPerAcre: 82,
      },
    },
  };

  test('joins the soil pool, flux, MRTN, credits and the fertilizer quote', () => {
    expect(
      nitrogenPlannerViews(
        [field, { id: 'F-2', soilWaterMm: 34 }],
        [{ productId: 'fertilizer-n', priceCents: 55, unit: 'lb' }],
      ),
    ).toEqual([
      {
        id: 'F-1',
        soilNitrateKgHa: 22,
        soilAmmoniumKgHa: 4,
        activeOrganicNKgHa: 60,
        residueKgHa: 900,
        mineralisationKgHa: 1.2,
        denitrificationKgHa: 0.4,
        leachingKgHa: 2.5,
        soilNitrogenLbAc: 118,
        uptakeFraction: 0.44,
        uptakeStatus: 'deficient',
        actualUptakeKgHa: 42,
        potentialUptakeKgHa: 96,
        mrtn: {
          previousCropId: 'soybean',
          lowLbAc: 135,
          highLbAc: 160,
          rateLbAc: 148,
        },
        credits: {
          residueLbAc: 40,
          legumeLbAc: 12,
          organicMatterLbAc: 30,
          totalLbAc: 82,
        },
        fertilizerPriceCentsPerLb: 55,
        mrtnCostCents: 8140,
      },
    ]);
  });

  test('falls back to the field leaching reading and drops an unusable quote', () => {
    const [row] = nitrogenPlannerViews(
      [{ id: 'F-3', leachingKgHa: 1.5 }],
      [{ productId: 'fertilizer-n', priceCents: 55, unit: 'ton' }],
    );
    expect(row).toEqual({
      id: 'F-3',
      leachingKgHa: 1.5,
      notMeasured: [
        { analyte: 'nitrate', reason: 'not in the field observation' },
        { analyte: 'ammonium', reason: 'not in the field observation' },
        { analyte: 'organic_n', reason: 'not in the field observation' },
      ],
    });
    expect(nitrogenPlannerViews([{ id: 'F-4' }])).toEqual([]);
  });

  test('publishes the barley protein read and malting band', () => {
    const [row] = nitrogenPlannerViews([
      {
        id: 'F-5',
        projectedGrainProteinPct: 11.4,
        maltingProteinBandPct: [9, 12.5],
      },
    ]);
    expect(row).toMatchObject({
      id: 'F-5',
      projectedGrainProteinPct: 11.4,
      maltingProteinBandPct: [9, 12.5],
    });
  });
});

describe('amendment profile drawer', () => {
  const field = {
    fieldId: 'F-1',
    amendmentProfile: {
      records: [
        {
          id: 'AM-1',
          amendmentId: 'compost',
          name: 'Finished compost',
          uptakeFactor: 1.04,
          waterHoldingUplift: 0.08,
          nitrogenCreditKgHa: 18,
          appliedYearIndex: 0,
          appliedDay: 20,
          durationDays: 365,
          elapsedDays: 40,
          remainingDays: 325,
          active: true,
          overApplicationPenaltyCents: 900,
        },
      ],
      slotsUsed: 1,
      slotsCap: 6,
      uptakeFactor: 1.04,
      uptakeCap: 1.2,
      waterFactor: 1.08,
      nitrogenCreditKgHa: 18,
      maxActivePerId: 2,
      penaltyCentsPerAcre: 900,
      profiles: [
        {
          id: 'compost',
          name: 'Finished compost',
          costCentsPerAcre: 4200,
          uptakeFactor: 1.04,
          waterHoldingUplift: 0.08,
          nitrogenCreditKgHa: 18,
          persistenceDays: 365,
        },
        {
          id: 'mycorrhizal_inoculant',
          name: 'Mycorrhizal inoculant',
          costCentsPerAcre: 2600,
          uptakeFactor: 1.12,
          waterHoldingUplift: 0,
          nitrogenCreditKgHa: 0,
          persistenceDays: 120,
        },
      ],
    },
  };

  test('reads the published slice and ranks the catalog on its own numbers', () => {
    const [view] = amendmentProfileViews([field]);
    expect(view?.fieldId).toBe('F-1');
    expect(view?.slotsUsed).toBe(1);
    expect(view?.records[0]).toMatchObject({
      amendmentId: 'compost',
      elapsedDays: 40,
      durationDays: 365,
      active: true,
    });
    expect(view?.profiles.find((p) => p.id === 'compost')?.bestFor).toBe(
      'Best water holding +8% · N credit 18 kg/ha · Longest persistence 365 d',
    );
    expect(
      view?.profiles.find((p) => p.id === 'mycorrhizal_inoculant')?.bestFor,
    ).toBe('Best uptake +12% · Shortest commitment 120 d');
  });

  test('omits a field without the slice and tolerates malformed rows', () => {
    expect(amendmentProfileViews([{ fieldId: 'F-2' }])).toEqual([]);
    const [view] = amendmentProfileViews([
      {
        fieldId: 'F-3',
        amendmentProfile: {
          records: [{ id: 'broken' }],
          profiles: [{ id: 'half' }],
        },
      },
    ]);
    expect(view?.records).toEqual([]);
    expect(view?.profiles).toEqual([]);
  });
});

describe('variety catalog', () => {
  test('reads published variety rows and drops incomplete ones', () => {
    const rows = varietyCatalog([
      {
        cropId: 'corn',
        varieties: [
          {
            id: 'corn_early_95rm',
            name: 'Corn early 95RM',
            maturityOffsetDays: -8,
            yieldPotentialPct: 96,
            diseaseResistancePct: 55,
            seedCostPremiumPct: -4,
          },
          { id: 'half' },
        ],
      },
      { cropId: 'oats' },
    ]);
    expect(rows).toEqual([
      {
        cropId: 'corn',
        id: 'corn_early_95rm',
        name: 'Corn early 95RM',
        maturityOffsetDays: -8,
        yieldPotentialPct: 96,
        diseaseResistancePct: 55,
        seedCostPremiumPct: -4,
      },
    ]);
  });
});
