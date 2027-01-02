/** Crop-insurance claim workflow: 72-hour notice, adjuster hold, documents. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  aidFilingFor,
  DISASTER_AID_DOCUMENT_IDS,
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
  recordAidFiling,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import { disasterRecoveryView } from '../../../src/farmbench/engine/disaster-recovery-view.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import {
  CROP_ADJUSTER_HOLD_DAYS,
  CROP_CLAIM_NOTICE_DAYS,
  createInsurancePolicy,
  cropClaimReadiness,
  indemnityCentsFromPolicy,
  reportCropLossNotice,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#insurance-claims]]
function cornStand(plantingYear: number) {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 8,
      gddTarget: 1400,
      plantingDay: 121,
      plantingYear,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 10,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    cumulativeQuality: 0.9,
    biologicalYieldPerAcre: 162,
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: 400,
      phosphorusKgHa: 120,
      potassiumKgHa: 500,
    },
  };
}

function policy() {
  return createInsurancePolicy({
    policyId: 'POL-CLAIM',
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: ['F-001'],
    insuredAcres: 40,
    aph: 180,
    projectedPriceCents: 460,
    subsidyPct: 0.48,
    premiumRate: 0.078,
    cropId: 'corn',
  });
}

describe('crop-insurance claim workflow', () => {
  test('timely documented reports clear the adjuster hold', () => {
    const reported = reportCropLossNotice(
      policy(),
      { lossDay: 280, reportedDay: 281, documentsComplete: true },
      0,
    );
    expect(reported.claimNoticeMet).toBe(true);
    expect(reported.adjusterHoldUntilDay).toBe(281 + CROP_ADJUSTER_HOLD_DAYS);
    expect(reported.claimDocumentsComplete).toBe(true);
    expect(cropClaimReadiness(reported, 0, 280).reason).toBe('adjuster_hold');
    expect(cropClaimReadiness(reported, 0, 288)).toEqual({
      ready: true,
      reason: 'ready',
    });
  });

  test('late reports, missing documents and missing claims block settlement', () => {
    const late = reportCropLossNotice(
      policy(),
      {
        lossDay: 280,
        reportedDay: 280 + CROP_CLAIM_NOTICE_DAYS + 1,
        documentsComplete: true,
      },
      0,
    );
    expect(cropClaimReadiness(late, 0, 365)).toEqual({
      ready: false,
      reason: 'late_notice',
    });

    const undocumented = reportCropLossNotice(
      policy(),
      { lossDay: 280, reportedDay: 281, documentsComplete: false },
      0,
    );
    expect(cropClaimReadiness(undocumented, 0, 365)).toEqual({
      ready: false,
      reason: 'missing_documents',
    });
    expect(cropClaimReadiness(policy(), 0, 365)).toEqual({
      ready: false,
      reason: 'no_claim',
    });
  });

  test('a claim that is both late and undocumented reports both gates', () => {
    const lateUndocumented = reportCropLossNotice(
      policy(),
      {
        lossDay: 280,
        reportedDay: 280 + CROP_CLAIM_NOTICE_DAYS + 1,
        documentsComplete: false,
      },
      0,
    );
    expect(cropClaimReadiness(lateUndocumented, 0, 365)).toEqual({
      ready: false,
      reason: 'late_notice_and_missing_documents',
    });
  });

  test('loss and report days are validated', () => {
    expect(() =>
      reportCropLossNotice(
        policy(),
        { lossDay: 0, reportedDay: 1, documentsComplete: true },
        0,
      ),
    ).toThrow(RangeError);
    expect(() =>
      reportCropLossNotice(
        policy(),
        { lossDay: 301, reportedDay: 300, documentsComplete: true },
        0,
      ),
    ).toThrow(RangeError);
  });
});

describe('insurance settlement authority', () => {
  test('a prior-year stand does not dilute actual yield', async () => {
    const run = await createRun({ seed: 'indemnity-stand-year' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const standPolicy = createInsurancePolicy({
      policyId: 'POL-STAND',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [field.id],
      insuredAcres: 40,
      aph: 180,
      projectedPriceCents: 460,
      subsidyPct: 0.48,
      premiumRate: 0.078,
      cropId: 'corn',
    });
    const base: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 1, day: 200 },
      harvestLog: [
        { cropId: 'corn', yearIndex: 1, day: 100, bushels: 4000, acres: 40 },
      ],
    };
    const stale: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          acres: 40,
          cropStand: {
            cropId: 'corn',
            plantingYear: 0,
            plantingDay: 10,
          } as never,
        },
      ],
    };
    const otherCrop: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          acres: 40,
          cropStand: {
            cropId: 'soybean',
            plantingYear: 1,
            plantingDay: 10,
          } as never,
        },
      ],
    };
    expect(indemnityCentsFromPolicy(stale, standPolicy)).toBe(
      indemnityCentsFromPolicy(otherCrop, standPolicy),
    );
  });

  test('year-end indemnity is capped by aid paid on the shared event key', async () => {
    const run = await createRun({ seed: 'indemnity-recovery-cap' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const year = run.state.clock.yearIndex;
    const lossDay = 10;
    const filing = recordAidFiling(
      {
        ...run.state,
        events: [
          ...run.state.events,
          {
            id: 'EV-RECOVERY-CAP',
            eventId: 'drought',
            name: 'Drought',
            day: 1,
            yearIndex: year,
            phase: 'morning',
            startTick: 0,
            expiresAtTick: 100_000,
            severity: 'medium',
            affectedSystems: ['agronomy'],
          } as FarmState['events'][number],
        ],
      },
      {
        eventId: 'drought',
        yearIndex: year,
        lossDay,
        filedDay: lossDay,
        acres: 10,
        documents: [...DISASTER_AID_DOCUMENT_IDS],
      },
    );
    const aidCents = 60_000;
    const recoveryPolicy = {
      ...createInsurancePolicy({
        policyId: 'POL-RECOVERY',
        coverageLevel: 0.8,
        unitStructure: 'basic',
        fields: [field.id],
        insuredAcres: 40,
        aph: 180,
        projectedPriceCents: 460,
        subsidyPct: 0.48,
        premiumRate: 0.078,
        cropId: 'corn',
      }),
      claimYearIndex: year,
      claimLossDay: lossDay,
      claimReportedDay: lossDay + 1,
      claimNoticeMet: true,
      claimDocumentsComplete: true,
      adjusterHoldUntilDay: lossDay + 2,
    };
    const clock = {
      ...filing.clock,
      day: 365,
      phase: 'night' as const,
      ticks: (365 - 1) * 4 + 3,
    };
    const state: FarmState = {
      ...filing,
      clock,
      insurance: { policies: [recoveryPolicy] },
      programsState: {
        applications: [
          ...(filing.programsState?.applications ?? []),
          'filed:acreage_report:100',
          'filed:insurance_sales_closing:10',
          `acreage_report:${year}:corn:40`,
          'program_doc:proof_of_loss:corn',
        ],
        funds: {
          ...(filing.programsState?.funds ?? {}),
          [disasterRecoveryKey('drought', undefined, year)]: aidCents,
        },
      },
      harvestLog: [
        { cropId: 'corn', yearIndex: year, day: 300, bushels: 0, acres: 40 },
      ],
    };
    const settled = insuranceSettlementNight(state, {
      clock,
      seed: 'indemnity-recovery-cap',
      inspectionProbability: 0,
    });
    const settledCents = settled.insurance?.policies[0]?.settledCents ?? 0;
    expect(settledCents).toBe(10 * 12_000 - aidCents);
    expect(settledCents + aidCents).toBe(10 * 12_000);
  });

  test('insurance-only settlement is capped without an aid filing', async () => {
    const run = await createRun({ seed: 'indemnity-only-cap' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const year = run.state.clock.yearIndex;
    const lossDay = 10;
    const recoveryPolicy = {
      ...createInsurancePolicy({
        policyId: 'POL-ONLY-CAP',
        coverageLevel: 0.8,
        unitStructure: 'basic',
        fields: [field.id],
        insuredAcres: 10,
        aph: 180,
        projectedPriceCents: 460,
        subsidyPct: 0.48,
        premiumRate: 0.078,
        cropId: 'corn',
      }),
      claimYearIndex: year,
      claimLossDay: lossDay,
      claimReportedDay: lossDay + 1,
      claimNoticeMet: true,
      claimDocumentsComplete: true,
      adjusterHoldUntilDay: lossDay + 2,
    };
    const clock = {
      ...run.state.clock,
      yearIndex: year,
      day: 365,
      phase: 'night' as const,
      ticks: year * 1460 + (365 - 1) * 4 + 3,
    };
    const state: FarmState = {
      ...run.state,
      clock,
      events: [
        ...run.state.events,
        {
          id: 'EV-INDEMNITY-ONLY-CAP',
          eventId: 'drought',
          name: 'Drought',
          day: 1,
          yearIndex: year,
          phase: 'morning',
          startTick: 0,
          expiresAtTick: 100_000,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        } as FarmState['events'][number],
      ],
      insurance: { policies: [recoveryPolicy] },
      programsState: {
        applications: [
          'filed:acreage_report:100',
          'filed:insurance_sales_closing:10',
          `acreage_report:${year}:corn:10`,
          'program_doc:proof_of_loss:corn',
        ],
        funds: {},
      },
      harvestLog: [
        { cropId: 'corn', yearIndex: year, day: 300, bushels: 0, acres: 10 },
      ],
    };
    const settled = insuranceSettlementNight(state, {
      clock,
      seed: 'indemnity-only-cap',
      inspectionProbability: 0,
    });
    expect(settled.insurance?.policies[0]?.settledCents).toBe(
      disasterRecoveryCapCents(10),
    );
  });

  test('settlement does not count a prior-year stand as planted', async () => {
    const run = await createRun({ seed: 'settlement-stand-year' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const year = 1;
    const clock = {
      ...run.state.clock,
      yearIndex: year,
      day: 365,
      phase: 'night' as const,
      ticks: year * 1460 + (365 - 1) * 4 + 3,
    };
    const settlementPolicy = {
      ...createInsurancePolicy({
        policyId: 'POL-SETTLE-STAND',
        coverageLevel: 0.8,
        unitStructure: 'basic',
        fields: [field.id],
        insuredAcres: 80,
        aph: 180,
        projectedPriceCents: 460,
        subsidyPct: 0.48,
        premiumRate: 0.078,
        cropId: 'corn',
      }),
      claimYearIndex: year,
      claimLossDay: 10,
      claimReportedDay: 11,
      claimNoticeMet: true,
      claimDocumentsComplete: true,
      adjusterHoldUntilDay: 12,
    };
    const state: FarmState = {
      ...run.state,
      clock,
      insurance: { policies: [settlementPolicy] },
      programsState: {
        applications: [
          'filed:acreage_report:1:100',
          'filed:insurance_sales_closing:10',
          `acreage_report:${year}:corn:40`,
          'program_doc:proof_of_loss:corn',
        ],
        funds: {},
      },
      harvestLog: [
        {
          cropId: 'corn',
          yearIndex: year,
          day: 300,
          bushels: 4000,
          acres: 40,
        },
      ],
      fields: [
        {
          ...field,
          acres: 40,
          cropStand: cornStand(0),
        },
      ],
    };
    const settled = insuranceSettlementNight(state, {
      clock,
      seed: 'settlement-stand-year',
      inspectionProbability: 0,
    });
    expect(
      settled.notices.some(
        (notice) =>
          notice.code === 'INSURANCE_FRAUD' &&
          notice.id.includes(settlementPolicy.policyId),
      ),
    ).toBe(true);
    expect(settled.insurance?.policies[0]?.settledCents).toBe(0);
  });

  test('re-filing keeps the earliest filed day and cannot reset the notice', async () => {
    const run = await createRun({ seed: 'aid-refiling' });
    const first = recordAidFiling(run.state, {
      eventId: 'drought',
      yearIndex: run.state.clock.yearIndex,
      lossDay: 1,
      filedDay: 40,
      acres: 10,
      documents: [...DISASTER_AID_DOCUMENT_IDS],
    });
    const laundered = recordAidFiling(first, {
      eventId: 'drought',
      yearIndex: run.state.clock.yearIndex,
      lossDay: 35,
      filedDay: 40,
      acres: 10,
      documents: [...DISASTER_AID_DOCUMENT_IDS],
    });
    expect(laundered).toBe(first);
    expect(
      aidFilingFor(laundered, 'drought', run.state.clock.yearIndex)?.lossDay,
    ).toBe(1);
    const amended = recordAidFiling(first, {
      eventId: 'drought',
      yearIndex: run.state.clock.yearIndex,
      lossDay: 1,
      filedDay: 50,
      acres: 5,
      documents: [...DISASTER_AID_DOCUMENT_IDS],
    });
    expect(amended).toBe(first);
    const filing = aidFilingFor(amended, 'drought', run.state.clock.yearIndex);
    expect(filing?.filedDay).toBe(40);
    expect(filing?.acres).toBe(10);
  });

  test('the recovery cap is keyed by event and year, not caller field ids', async () => {
    const run = await createRun({ seed: 'aid-cap-key' });
    const year = run.state.clock.yearIndex;
    expect(disasterRecoveryKey('drought', 'F-001', year)).toBe(
      disasterRecoveryKey('drought', 'F-002', year),
    );
    expect(disasterRecoveryKey('drought', undefined, year)).toBe(
      disasterRecoveryKey('drought', 'F-001', year),
    );
    const state: FarmState = {
      ...run.state,
      programsState: {
        applications: [],
        funds: { [disasterRecoveryKey('drought', 'F-001', year)]: 5_000 },
      },
    };
    expect(disasterRecoveryPaidCents(state, 'drought', 'F-002', year)).toBe(
      5_000,
    );
  });

  test('a disaster-aid claim stores only aid in the shared recovery key', async () => {
    const run = await createRun({ seed: 'aid-claim-bucket' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const year = run.state.clock.yearIndex;
    const lossDay = run.state.clock.day;
    const filed = recordAidFiling(
      {
        ...run.state,
        events: [
          ...run.state.events,
          {
            id: 'EV-AID-BUCKET',
            eventId: 'drought',
            name: 'Drought',
            day: lossDay,
            yearIndex: year,
            phase: 'morning',
            startTick: 0,
            expiresAtTick: 100_000,
            severity: 'medium',
            affectedSystems: ['agronomy'],
          } as FarmState['events'][number],
        ],
      },
      {
        eventId: 'drought',
        yearIndex: year,
        lossDay,
        filedDay: lossDay,
        acres: 10,
        documents: [...DISASTER_AID_DOCUMENT_IDS],
      },
    );
    const aidCents = 20_000;
    const settledCents = 50_000;
    const state: FarmState = {
      ...filed,
      insurance: {
        policies: [
          {
            ...createInsurancePolicy({
              policyId: 'POL-AID-BUCKET',
              coverageLevel: 0.8,
              unitStructure: 'basic',
              fields: [field.id],
              insuredAcres: 10,
              aph: 180,
              projectedPriceCents: 460,
              subsidyPct: 0.48,
              premiumRate: 0.078,
              cropId: 'corn',
            }),
            settledYear: year,
            settledCents,
            claimYearIndex: year,
            claimLossDay: lossDay,
          },
          createInsurancePolicy({
            policyId: 'POL-AID-BUCKET-ACTIVE',
            coverageLevel: 0.8,
            unitStructure: 'basic',
            fields: [field.id],
            insuredAcres: 10,
            aph: 180,
            projectedPriceCents: 460,
            subsidyPct: 0.48,
            premiumRate: 0.078,
            cropId: 'corn',
          }),
        ],
      },
      programsState: {
        applications: [
          ...(filed.programsState?.applications ?? []),
          `acreage_report:${year}:corn:40`,
        ],
        funds: {
          ...(filed.programsState?.funds ?? {}),
          [disasterRecoveryKey('drought', undefined, year)]: aidCents,
        },
      },
    };
    const claim = findTool('claim_disaster_aid')?.invoke(state, {
      kind: 'feed',
      eventId: 'drought',
      acres: 10,
    });
    if (claim === undefined) throw new Error('missing claim tool');
    expect(claim.code).toBe('OK');
    const paymentCents = (claim.data as { paymentCents: number }).paymentCents;
    expect(paymentCents).toBe(50_000);
    const bucket =
      claim.state.programsState?.funds?.[
        disasterRecoveryKey('drought', undefined, year)
      ] ?? 0;
    expect(bucket).toBe(aidCents + paymentCents);
    expect(
      disasterRecoveryPaidCents(claim.state, 'drought', undefined, year),
    ).toBe(aidCents + settledCents + paymentCents);
  });

  test('the disaster desk does not claim field-scoped recovery keys', async () => {
    const run = await createRun({ seed: 'disaster-view-keys' });
    const entry = disasterRecoveryView(run.state).unpublished.find(
      (candidate) => candidate.field === 'Field-scoped recovery',
    );
    expect(entry?.reason).not.toContain('post separately');
    expect(entry?.reason).toContain('farm-scoped');
  });
});

describe('F70-2 crop-year indemnity is paid once', () => {
  test('a duplicate same-crop policy is consumed without a second indemnity', async () => {
    const run = await createRun({ seed: 'indemnity-once-per-crop' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const year = run.state.clock.yearIndex;
    const clock = {
      ...run.state.clock,
      day: 365,
      phase: 'night' as const,
      ticks: year * 1460 + (365 - 1) * 4 + 3,
    };
    const duplicatePolicy = (policyId: string) => ({
      ...createInsurancePolicy({
        policyId,
        coverageLevel: 0.8,
        unitStructure: 'basic',
        fields: [field.id],
        insuredAcres: 40,
        aph: 180,
        projectedPriceCents: 460,
        subsidyPct: 0.48,
        premiumRate: 0.078,
        cropId: 'corn',
      }),
      claimYearIndex: year,
      claimLossDay: 10,
      claimReportedDay: 11,
      claimNoticeMet: true,
      claimDocumentsComplete: true,
      adjusterHoldUntilDay: 12,
    });
    const state: FarmState = {
      ...run.state,
      clock,
      insurance: {
        policies: [duplicatePolicy('POL-DUP-A'), duplicatePolicy('POL-DUP-B')],
      },
      programsState: {
        applications: [
          'filed:acreage_report:100',
          'filed:insurance_sales_closing:10',
          `acreage_report:${year}:corn:40`,
          'program_doc:proof_of_loss:corn',
        ],
        funds: {},
      },
      harvestLog: [
        { cropId: 'corn', yearIndex: year, day: 300, bushels: 0, acres: 40 },
      ],
    };
    const settled = insuranceSettlementNight(state, {
      clock,
      seed: 'indemnity-once-per-crop',
      inspectionProbability: 0,
    });
    const policies = settled.insurance?.policies ?? [];
    expect(policies[0]?.settledCents ?? 0).toBeGreaterThan(0);
    expect(policies[1]?.settledCents ?? 0).toBe(0);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'INSURANCE_CROP_YEAR_ONCE',
      ),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CROP_ADJUSTER_HOLD_DAYS).not.toBeAny();
expectTypeOf(CROP_CLAIM_NOTICE_DAYS).not.toBeAny();
expectTypeOf(createInsurancePolicy).not.toBeAny();
expectTypeOf(cropClaimReadiness).not.toBeAny();
expectTypeOf(reportCropLossNotice).not.toBeAny();
