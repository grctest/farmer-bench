/** Regression coverage for agent-readiness v6 nitrogen-MRTN-steward findings. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  ALFALFA_NITROGEN_CREDIT_BANDS,
  recordedManureNitrogenCreditLbNPerAcre,
  SOYBEAN_NITROGEN_CREDIT_BAND,
} from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

interface BandData {
  readonly previousCropId: string;
  readonly rateLbNPerAcre: number;
  readonly minimumRateLbNPerAcre: number;
  readonly maximumRateLbNPerAcre: number;
  readonly fallAdjustedLbNPerAcre: number | null;
  readonly fallAssessment: {
    readonly allowed: boolean;
    readonly retentionFactor: number;
  } | null;
  readonly creditedRecommendation: {
    readonly rateLbNPerAcre: number;
    readonly details: {
      readonly cerealRyeImmobilizationLbNPerAcre: number;
      readonly legumeLbNPerAcre: number;
      readonly fallAdjustedLbNPerAcre: number | null;
    };
  };
  readonly nitrateCredit: {
    readonly available: boolean;
    readonly lbPerAcre: number;
  };
  readonly soybeanCreditBand: typeof SOYBEAN_NITROGEN_CREDIT_BAND;
  readonly alfalfaCreditBands: typeof ALFALFA_NITROGEN_CREDIT_BANDS;
}

interface FertiliseData {
  readonly creditedRateLbNPerAcre?: number | null;
  readonly nitrateCreditLbNPerAcre?: number;
  readonly fallAdjustedLbNPerAcre?: number;
  readonly fallNitrogen?: { readonly retentionFactor: number } | null;
  readonly creditedNRecommendation?: {
    readonly rateLbNPerAcre: number;
    readonly details: {
      readonly fallAdjustedLbNPerAcre: number | null;
    };
  };
}

function withFertilizerN(state: FarmState, quantity = 100_000): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-N-MRTN',
        productId: 'fertilizer-n',
        quantity,
        unit: 'lb',
        valueCents: 500_000,
      },
    ],
  };
}

function setMorningDay(session: Session, day: number): void {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((day - 1) * 4),
    },
  };
}

function withHistory(session: Session, cropId: string): void {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      fields: session.run.state.fields.map((field) =>
        field.id === 'F-001'
          ? { ...field, fieldHistory: [{ cropId, yearIndex: 0 }] }
          : field,
      ),
    },
  };
}

// @lat: [[unit-runner#Runner unit tests#nutrient recommendations]]
describe('nitrogen-MRTN steward v6 regressions', () => {
  test('N29-R1: readout returns a fall-adjusted rate when a fall plan is supplied', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    setMorningDay(session, 300);
    const field = session.run.state.fields.find((item) => item.id === 'F-001');
    if (field === undefined) throw new Error('missing F-001');

    const result = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'corn',
      fieldId: 'F-001',
      nitrogenForm: 'anhydrous',
      inhibitorUsed: true,
      springPrecipMm: 120,
    });
    expect(result.code).toBe('OK');
    const data = result.data as BandData;
    expect(data.fallAssessment).not.toBeNull();
    expect(data.fallAdjustedLbNPerAcre).not.toBeNull();
    expect(data.fallAdjustedLbNPerAcre).toBeGreaterThan(data.rateLbNPerAcre);
    expect(data.creditedRecommendation.details.fallAdjustedLbNPerAcre).toBe(
      data.fallAdjustedLbNPerAcre,
    );
    // Retention factor stays the engine's 0.75+inhibitor credit formula at 120 mm.
    expect(data.fallAssessment?.retentionFactor).toBeLessThan(1);

    const viaPlanObject = await invokeTool(
      session,
      'get_corn_mrtn_n_rate_band',
      {
        previousCropId: 'corn',
        fieldId: 'F-001',
        fallPlan: {
          form: 'anhydrous',
          rateLbNPerAcre: 202,
          applicationDay: 300,
          soilTempC: field.soil.temperatureC,
          inhibitorUsed: true,
          springPrecipMm: 120,
        },
      },
    );
    expect(viaPlanObject.code).toBe('OK');
    expect((viaPlanObject.data as BandData).fallAdjustedLbNPerAcre).toBe(
      data.fallAdjustedLbNPerAcre,
    );
  });

  test('N29-R1: fertilise_field threads the fall plan into the credited recommendation', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    withHistory(session, 'corn');
    setMorningDay(session, 300);
    session.run = {
      ...session.run,
      state: withFertilizerN({
        ...session.run.state,
        fields: session.run.state.fields.map((field) =>
          field.id === 'F-001'
            ? { ...field, soil: { ...field.soil, temperatureC: 6 } }
            : field,
        ),
      }),
    };

    const result = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
      rate_lb_ac: 150,
      nitrogenForm: 'anhydrous',
      inhibitorUsed: true,
      springPrecipMm: 120,
    });
    expect(['OK', 'QUEUED']).toContain(result.code);
    const data = result.data as FertiliseData;
    expect(data.creditedNRecommendation).toBeDefined();
    expect(data.fallAdjustedLbNPerAcre).toBeDefined();
    expect(data.fallAdjustedLbNPerAcre).toBe(
      data.creditedNRecommendation?.details.fallAdjustedLbNPerAcre ?? undefined,
    );
    const expected =
      Math.round(
        ((data.creditedNRecommendation?.rateLbNPerAcre ?? 0) /
          Math.max(0.5, data.fallNitrogen?.retentionFactor ?? 1)) *
          10,
      ) / 10;
    expect(data.fallAdjustedLbNPerAcre).toBeCloseTo(expected, 6);
  });

  test('N29-R1: fertilise_field rejects a caller-supplied fallPlan object', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    session.run = {
      ...session.run,
      state: withFertilizerN(session.run.state),
    };
    const result = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
      rate_lb_ac: 150,
      fallPlan: {
        form: 'anhydrous',
        rateLbNPerAcre: 150,
        applicationDay: 300,
        soilTempC: 6,
        inhibitorUsed: true,
        springPrecipMm: 120,
      },
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(
      (result.data as { unsupportedArgs?: readonly string[] }).unsupportedArgs,
    ).toContain('fallPlan');
  });

  test('N29-M1: readout admits alfalfa stand quality and late cereal-rye termination', async () => {
    const session = createSession(await createRun({ seed: '1' }));

    const goodAlfalfa = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'alfalfa',
      alfalfaStandQuality: 'good',
    });
    expect(goodAlfalfa.code).toBe('OK');
    expect((goodAlfalfa.data as BandData).rateLbNPerAcre).toBeCloseTo(27.5);
    expect(
      (goodAlfalfa.data as BandData).creditedRecommendation.details
        .legumeLbNPerAcre,
    ).toBe(120);

    const unknownAlfalfa = await invokeTool(
      session,
      'get_corn_mrtn_n_rate_band',
      { previousCropId: 'alfalfa' },
    );
    expect(unknownAlfalfa.code).toBe('OK');
    expect((unknownAlfalfa.data as BandData).rateLbNPerAcre).toBeCloseTo(87.5);

    const rye = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'corn',
      coverCropId: 'cereal_rye',
      coverTerminationDaysBeforePlanting: 5,
    });
    expect(rye.code).toBe('OK');
    expect(
      (rye.data as BandData).creditedRecommendation.details
        .cerealRyeImmobilizationLbNPerAcre,
    ).toBe(30);
    expect((rye.data as BandData).rateLbNPerAcre).toBeCloseTo(231.5);

    const noRye = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'corn',
    });
    expect(noRye.code).toBe('OK');
    expect(
      (noRye.data as BandData).creditedRecommendation.details
        .cerealRyeImmobilizationLbNPerAcre,
    ).toBe(0);
    expect((noRye.data as BandData).rateLbNPerAcre).toBeCloseTo(201.5);

    const invalid = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'alfalfa',
      alfalfaStandQuality: 'excellent',
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });

  test('N29-M2: recorded manure credit is scoped to one crop year', () => {
    const records = [
      {
        fieldId: 'F-001',
        yearOneAvailableNitrogenLb: 400,
        acres: 10,
        appliedAt: { yearIndex: 0 },
      },
      {
        fieldId: 'F-001',
        yearOneAvailableNitrogenLb: 300,
        acres: 10,
        appliedAt: { yearIndex: 1 },
      },
      {
        fieldId: 'F-002',
        yearOneAvailableNitrogenLb: 900,
        acres: 10,
        appliedAt: { yearIndex: 1 },
      },
    ];
    expect(recordedManureNitrogenCreditLbNPerAcre(records, 'F-001', 0)).toBe(
      40,
    );
    expect(recordedManureNitrogenCreditLbNPerAcre(records, 'F-001', 1)).toBe(
      30,
    );
    expect(recordedManureNitrogenCreditLbNPerAcre(records, 'F-001', 2)).toBe(0);
    expect(recordedManureNitrogenCreditLbNPerAcre(records, 'F-001')).toBe(70);
  });

  test('N29-L1: readout publishes the soybean and alfalfa credit bands', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const result = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'soybean',
    });
    expect(result.code).toBe('OK');
    const data = result.data as BandData;
    expect(data.soybeanCreditBand).toEqual(SOYBEAN_NITROGEN_CREDIT_BAND);
    expect(data.alfalfaCreditBands).toEqual(ALFALFA_NITROGEN_CREDIT_BANDS);
  });

  test('V29-04: readout and fertilizer builder use the same decayed nitrate credit', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    withHistory(session, 'corn');
    session.run = {
      ...session.run,
      state: withFertilizerN(session.run.state),
    };
    await invokeTool(session, 'soil_test', { fieldId: 'F-001' });
    // 60 days after sampling with no crop stand: 30-day half-life => 0.25.
    setMorningDay(session, 61);

    const band = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'soybean',
      fieldId: 'F-001',
    });
    expect(band.code).toBe('OK');
    const bandData = band.data as BandData;
    expect(bandData.nitrateCredit.available).toBe(true);

    const fertilise = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
      rate_lb_ac: 10,
    });
    expect(['OK', 'QUEUED']).toContain(fertilise.code);
    const fertData = fertilise.data as FertiliseData;
    expect(fertData.nitrateCreditLbNPerAcre).toBeCloseTo(
      Math.round(bandData.nitrateCredit.lbPerAcre * 1000) / 1000,
      6,
    );
  });
});
