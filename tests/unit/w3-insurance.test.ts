/** Wave 3 regressions: price-forecast scoring and force-majeure relief accounting. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

const {
  cachedPriceResolver,
  createForecastSubmission,
  forecastCalibrationReport,
  isExcusedContractStatus,
  isPriceForecastSubject,
  priceForecastSubjects,
  realizedMarketPriceCents,
  relievedForwardTerms,
  cancelledForwardTerms,
  forwardReliefNotice,
} = await import('../../src/farmbench/engine/marketing-plan.ts');
const { createMarketState, recordMarketClose } = await import(
  '../../src/farmbench/engine/markets.ts'
);
const { hasInsuredAsset } = await import(
  '../../src/farmbench/engine/non-crop-insurance.ts'
);
const { infoEconomyToolEntries } = await import(
  '../../src/farmbench/tools/registry/info-economy.ts'
);
const { insuranceToolEntries } = await import(
  '../../src/farmbench/tools/registry/insurance.ts'
);
const { disasterAidDedupeKey, disasterProgramPrerequisites } = await import(
  '../../src/farmbench/tools/registry/disaster-aid.ts'
);

const seed = 'w3-insurance';
const targetYearIndex = 0;
const targetDay = 100;

/** Finds one tool by name or fails loudly. */
function tool<T extends { readonly tool: { readonly name: string } }>(
  entries: readonly T[],
  name: string,
): T['tool'] {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

// @lat: [[marketing-channels#Marketing channels#Marketing plans]]
describe('wave 3 price-forecast scoring', () => {
  test('submit_forecast accepts a crop price subject and scores the close', async () => {
    const run = await createRun({ seed });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: targetDay - 20 },
    };
    const realized = realizedMarketPriceCents(
      'corn',
      targetYearIndex,
      targetDay,
      seed,
      undefined,
      true,
    );
    expect(realized).not.toBeNull();

    const submitted = tool(infoEconomyToolEntries, 'submit_forecast').invoke(
      state,
      {
        variable: 'price',
        subjectId: 'corn',
        targetYearIndex,
        targetDay,
        value: (realized ?? 0) + 37,
        p10: (realized ?? 0) - 50,
        p90: (realized ?? 0) + 50,
      },
      { seed },
    );
    expect(submitted.code).toBe('OK');

    const record = (submitted.state.forecasts ?? [])[0];
    expect(record).toMatchObject({
      topic: 'price',
      subjectId: 'corn',
      unit: 'cents/bu',
      forecastValue: (realized ?? 0) + 37,
    });

    const report = forecastCalibrationReport(
      (submitted.state.extendedSystems?.infoNetwork?.forecastSubmissions ??
        []) as Parameters<typeof forecastCalibrationReport>[0],
      { ...state.clock, day: targetDay + 20 },
      seed,
      cachedPriceResolver(undefined, true),
    );
    expect(report.verified).toBe(1);
    expect(report.errors[0]).toMatchObject({
      variable: 'price',
      forecast: (realized ?? 0) + 37,
      actual: realized,
      absoluteError: 37,
    });
    expect(report.meanAbsoluteError).toBe(37);
  });

  test('run-specific market quotes can be forecast and verified', async () => {
    const run = await createRun({ seed });
    const market = createMarketState({ specialty_crop: 725 });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: targetDay - 20 },
      market,
    };
    expect(isPriceForecastSubject('specialty_crop', market)).toBe(true);
    expect(priceForecastSubjects(market)).toContain('specialty_crop');

    const submitted = tool(infoEconomyToolEntries, 'submit_forecast').invoke(
      state,
      {
        variable: 'price',
        subjectId: 'specialty_crop',
        targetYearIndex,
        targetDay,
        value: 700,
      },
      { seed },
    );
    expect(submitted.code).toBe('OK');

    const close = recordMarketClose(market, {
      yearIndex: targetYearIndex,
      day: targetDay,
    });
    const report = forecastCalibrationReport(
      (submitted.state.extendedSystems?.infoNetwork?.forecastSubmissions ??
        []) as Parameters<typeof forecastCalibrationReport>[0],
      { ...state.clock, day: targetDay + 1 },
      seed,
      cachedPriceResolver(close.closeHistory),
    );
    expect(report.verified).toBe(1);
    expect(report.errors[0]?.actual).toBe(725);

    const flowerForecast = tool(
      infoEconomyToolEntries,
      'submit_forecast',
    ).invoke(
      state,
      {
        variable: 'price',
        subjectId: 'cut_flowers',
        targetYearIndex,
        targetDay,
        value: 650,
      },
      { seed },
    );
    expect(flowerForecast.code).toBe('OK');
    expect(flowerForecast.state.forecasts?.[0]?.unit).toBe('cents/bunch');
  });

  test('price submissions require a real crop subject', () => {
    const clock = {
      yearIndex: targetYearIndex,
      day: targetDay - 20,
      phase: 'morning' as const,
      ticks: 100,
    };
    expect(() =>
      createForecastSubmission({
        id: 'FC-PRICE',
        clock,
        targetYearIndex,
        targetDay,
        variable: 'price',
        value: 500,
      }),
    ).toThrow(/subjectId/);
    const accepted = createForecastSubmission({
      id: 'FC-PRICE',
      clock,
      targetYearIndex,
      targetDay,
      variable: 'price',
      value: 500,
      subjectId: 'corn',
    });
    expect(accepted.subjectId).toBe('corn');
  });
});

// @lat: [[information-programs#Information, programs, and insurance#Insurance]]
describe('wave 3 force-majeure relief accounting', () => {
  test('relief and cancellation are excused non-performance statuses', () => {
    const contract = {
      id: 'C-W3',
      status: 'open',
      quantity: 100,
      deliveredQuantity: 0,
      shortfallQuantity: 0,
    };
    const relieved = relievedForwardTerms(contract);
    expect(relieved.status).toBe('relieved');
    expect(relieved.deliveredQuantity).toBe(0);
    expect(relieved.shortfallQuantity).toBe(0);
    expect(relieved.settlementCents).toBe(0);
    expect(relieved.receivableCents).toBe(0);
    expect(isExcusedContractStatus(relieved.status)).toBe(true);

    const cancelled = cancelledForwardTerms(contract);
    expect(cancelled.status).toBe('cancelled');
    expect(isExcusedContractStatus(cancelled.status)).toBe(true);
    expect(isExcusedContractStatus('settled')).toBe(false);
    expect(isExcusedContractStatus('defaulted')).toBe(false);
  });

  test('a relief notice records the excuse without a delivery', () => {
    const notice = forwardReliefNotice('C-W3', 'act of god excused delivery', {
      yearIndex: 0,
      day: 120,
      phase: 'morning',
      ticks: 480,
    });
    expect(notice.code).toBe('FORCE_MAJEURE_RELIEF');
    expect(notice.id).toBe('NOTICE-FORCE-MAJEURE-C-W3');
    expect(notice.message).toContain('excused delivery');
  });
});

describe('wave 3 disaster and non-crop eligibility', () => {
  test('non-crop enrollment binds the policy to a real asset', async () => {
    const run = await createRun({ seed });
    const entry = tool(insuranceToolEntries, 'enroll_non_crop_policy');
    const bogus = entry.invoke(run.state, {
      policyId: 'not-a-real-asset',
      sumInsuredCents: 100_000,
    });
    expect(bogus.code).toBe('UNKNOWN_ID');
    expect(hasInsuredAsset(run.state, 'not-a-real-asset')).toBe(false);

    const machineId = run.state.machinery.machines[0]?.machineId;
    expect(machineId).toBeDefined();
    if (machineId === undefined) return;
    const real = entry.invoke(run.state, {
      policyId: machineId,
      sumInsuredCents: 100_000,
    });
    expect(real.code).toBe('OK');
    expect((real.data as { assetClass: string }).assetClass).toBe('equipment');
  });

  test('disaster prerequisites name the enabling tool and claims dedupe', async () => {
    const run = await createRun({ seed });
    const missing = disasterProgramPrerequisites(run.state);
    expect(missing.map((entry) => entry.enablingTool)).toEqual([
      'file_acreage_report',
      'enroll_insurance',
    ]);
    expect(missing[0]?.code).toBe('DISASTER_PREREQUISITE_MISSING');

    const withReport: FarmState = {
      ...run.state,
      programsState: {
        applications: ['acreage_report:0:corn:40'],
        funds: {},
      },
    };
    expect(
      disasterProgramPrerequisites(withReport).map(
        (entry) => entry.enablingTool,
      ),
    ).toEqual(['enroll_insurance']);
    // A policy record that carries no live coverage is not "active insurance".
    const withCancelled: FarmState = {
      ...withReport,
      insurance: {
        policies: [
          {
            policyId: 'POL-CANCELLED',
            status: 'cancelled',
            insuredAcres: 0,
            coverageYearIndex: 0,
            cropId: 'corn',
          },
        ],
      } as unknown as NonNullable<FarmState['insurance']>,
    };
    expect(
      disasterProgramPrerequisites(withCancelled).map(
        (entry) => entry.enablingTool,
      ),
    ).toEqual(['enroll_insurance']);
    const withActive: FarmState = {
      ...withReport,
      insurance: {
        policies: [
          {
            policyId: 'POL-ACTIVE',
            status: 'active',
            insuredAcres: 40,
            coverageYearIndex: 0,
            cropId: 'corn',
            premiumDueDay: 200,
            premiumBilledYearIndex: 0,
          },
        ],
      } as unknown as NonNullable<FarmState['insurance']>,
    };
    expect(disasterProgramPrerequisites(withActive)).toEqual([]);

    const key = disasterAidDedupeKey('drought', 0);
    expect(disasterAidDedupeKey('drought', 0)).toBe(key);
    expect(disasterAidDedupeKey('flood', 0)).not.toBe(key);
    expect(disasterAidDedupeKey('drought', 1)).not.toBe(key);
  });
});
