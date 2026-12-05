/** Nutrient recommendations. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#nutrient recommendations]]
describe('nutrient recommendations', () => {
  test('reports provisional soybean guidance without inventing a numeric N rate', async () => {
    const session = createSession(
      await createRun({ seed: 'soybean-nitrogen-guidance-test' }),
    );
    const guidance = await invokeTool(
      session,
      'get_soybean_nitrogen_guidance',
      {},
    );

    expect(guidance.code).toBe('OK');
    expect(guidance.data).toMatchObject({
      cropId: 'soybean',
      recommendation: 'no_routine_n',
      routineNitrogenRateLbNPerAcre: null,
      source: 'agronomy nutrient guidance',
      evidenceStatus: 'provisional',
      limitation: expect.stringContaining('Exceptional soybean nitrogen needs'),
    });
  });

  test('returns only documented corn MRTN bands and labels them provisional', async () => {
    const session = createSession(
      await createRun({ seed: 'corn-mrtn-band-test' }),
    );

    const cornAfterSoy = await invokeTool(
      session,
      'get_corn_mrtn_n_rate_band',
      { previous_crop: 'soybean' },
    );
    expect(cornAfterSoy.code).toBe('OK');
    expect(cornAfterSoy.data).toMatchObject({
      cropId: 'corn',
      previousCropId: 'soybean',
      minimumRateLbNPerAcre: 135,
      maximumRateLbNPerAcre: 160,
      mrtnRateLbNPerAcre: 148,
      edition:
        'Iowa State Extension CROP 3073 / Regional CNRC, Iowa State Edition, 2024/2025',
      evidenceStatus: 'provisional',
      adjustmentsApplied: [],
    });

    const cornAfterCorn = await invokeTool(
      session,
      'get_corn_mrtn_n_rate_band',
      { previousCropId: 'corn' },
    );
    expect(cornAfterCorn.code).toBe('OK');
    expect(cornAfterCorn.data).toMatchObject({
      previousCropId: 'corn',
      minimumRateLbNPerAcre: 185,
      maximumRateLbNPerAcre: 218,
      mrtnRateLbNPerAcre: 202,
    });

    const cornAfterAlfalfa = await invokeTool(
      session,
      'get_corn_mrtn_n_rate_band',
      { previousCropId: 'alfalfa' },
    );
    expect(cornAfterAlfalfa.code).toBe('OK');
    expect(cornAfterAlfalfa.data).toMatchObject({
      previousCropId: 'alfalfa',
      minimumRateLbNPerAcre: 75,
      maximumRateLbNPerAcre: 100,
      rateLbNPerAcre: 87.5,
      adjustmentsApplied: ['legume_residue'],
    });

    const unsupported = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previous_crop: 'winter_wheat',
    });
    expect(unsupported.code).toBe('UNSUPPORTED');
  });

  test('subtracts the latest valid nitrate-N credit when a field is supplied', async () => {
    const session = createSession(
      await createRun({ seed: 'corn-mrtn-soil-credit-test' }),
    );
    const submitted = await invokeTool(session, 'soil_test', {
      field_id: 'F-001',
    });
    expect(submitted.code).toBe('OK');
    const record = session.run.state.fields[0]?.soilTests?.[0];
    if (record === undefined) throw new Error('missing soil-test record');
    const availableTick =
      (record.availableAt.yearIndex * 365 + record.availableAt.day - 1) * 4;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(availableTick),
      },
    };

    const recommendation = await invokeTool(
      session,
      'get_corn_mrtn_n_rate_band',
      { previous_crop: 'soybean', field_id: 'F-001' },
    );
    expect(recommendation.code).toBe('OK');
    const data = recommendation.data as {
      minimumRateLbNPerAcre: number;
      maximumRateLbNPerAcre: number;
      nitrateCredit: { available: boolean; lbPerAcre: number };
      adjustmentsApplied: string[];
      rateLbNPerAcre: number;
      creditedRecommendation: {
        rateLbNPerAcre: number;
        appliedCreditLbNPerAcre: number;
        details: {
          cerealRyeImmobilizationLbNPerAcre: number;
          soilNitrateLbNPerAcre: number;
        };
      };
    };
    expect(data.nitrateCredit.available).toBe(true);
    expect(data.adjustmentsApplied).toContain('soil_test_nitrate');
    expect(data.rateLbNPerAcre).toBe(
      data.creditedRecommendation.rateLbNPerAcre,
    );
    expect(
      data.creditedRecommendation.details.soilNitrateLbNPerAcre,
    ).toBeCloseTo(data.nitrateCredit.lbPerAcre);
    expect(data.minimumRateLbNPerAcre).toBeCloseTo(
      Math.max(
        0,
        135 -
          data.creditedRecommendation.appliedCreditLbNPerAcre +
          data.creditedRecommendation.details
            .cerealRyeImmobilizationLbNPerAcre,
      ),
      10,
    );
    expect(data.maximumRateLbNPerAcre).toBeCloseTo(
      Math.max(
        0,
        160 -
          data.creditedRecommendation.appliedCreditLbNPerAcre +
          data.creditedRecommendation.details
            .cerealRyeImmobilizationLbNPerAcre,
      ),
      10,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
