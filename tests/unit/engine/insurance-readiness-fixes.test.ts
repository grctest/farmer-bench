/** Risk-and-insurance readiness fixes: non-crop caps, RMA wiring, compliance void, notice hygiene, insolvency. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { statusNoticesNight } from '../../../src/farmbench/engine/finance/compliance-night.ts';
import { insolvencyRecovery } from '../../../src/farmbench/engine/fsa.ts';
import {
  coverageVoidForFilings,
  createInsurancePolicy,
  RMA_INSURANCE_DEADLINES,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  claimPayoutCents,
  coinsurancePayoutCents,
  deductiblePayoutCents,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

// @lat: [[unit-engine#Engine unit tests#insurance-readiness-fixes]]
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

/** A qualifying natural event is the persisted evidence that dates a loss. */
function withLossEvent(state: FarmState, day: number): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EVT-LOSS-${day}`,
        eventId: 'drought',
        name: 'Drought',
        day,
        yearIndex: state.clock.yearIndex,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

describe('RF-17 non-crop recovery cap', () => {
  test('engine helpers never pay more than the carried sum insured', () => {
    expect(coinsurancePayoutCents(50_000_000, 100, 80)).toBe(100);
    expect(deductiblePayoutCents(50_000_000, 0, 100, 80)).toBe(100);
    expect(
      claimPayoutCents(50_000_000, {
        noticeMet: true,
        policyActive: true,
        carriedCents: 100,
        requiredCents: 80,
        deductibleCents: 0,
        sumInsuredCents: 100,
      }),
    ).toBe(100);
  });

  test('a claim or quote above the sum insured is rejected as INVALID_AMOUNT', async () => {
    const run = await createRun({ seed: 'rf17-noncrop-cap' });
    const withStructure: FarmState = {
      ...run.state,
      structures: [
        ...(run.state.structures ?? []),
        {
          id: 'NC-SMALL',
          name: 'Insured structure',
          capacity: 1,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: 100,
        },
      ],
    };
    const enrolled = invokeInsurance(withStructure, 'enroll_non_crop_policy', {
      policyId: 'NC-SMALL',
      sumInsuredCents: 100,
      rate: 0.05,
      renewalDay: 365,
      deductibleCents: 0,
      carriedCents: 100,
    });
    expect(enrolled.code).toBe('OK');

    const cashBefore = enrolled.state.finance.cashCents;
    const claim = invokeInsurance(enrolled.state, 'claim_non_crop_loss', {
      policyId: 'NC-SMALL',
      lossCents: 50_000_000,
      lossDay: 1,
      reportedDay: 1,
    });
    expect(claim.code).toBe('INVALID_AMOUNT');
    expect((claim.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'reportedDay',
    );
    expect(claim.state.finance.cashCents).toBe(cashBefore);

    const quote = invokeInsurance(enrolled.state, 'get_non_crop_insurance', {
      policyId: 'NC-SMALL',
      lossCents: 50_000_000,
      lossDay: 1,
      reportedDay: 2,
      carriedCents: 1_000_000,
      requiredCents: 1,
    });
    expect(quote.code).toBe('INVALID_AMOUNT');
  });

  test('a valid claim cannot exceed the policy limit even with caller overrides', async () => {
    const run = await createRun({ seed: 'rf17-noncrop-limit' });
    const withStructure: FarmState = {
      ...run.state,
      structures: [
        ...(run.state.structures ?? []),
        {
          id: 'NC-LIMIT',
          name: 'Insured structure',
          capacity: 1,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: 100,
        },
      ],
    };
    const enrolled = invokeInsurance(withStructure, 'enroll_non_crop_policy', {
      policyId: 'NC-LIMIT',
      sumInsuredCents: 100,
      rate: 0.05,
      renewalDay: 365,
      deductibleCents: 0,
      carriedCents: 100,
      requiredCents: 1,
    });
    const claimState: FarmState = {
      ...enrolled.state,
      clock: { ...enrolled.state.clock, day: 3 },
      extendedSystems: {
        ...enrolled.state.extendedSystems,
        incidents: [
          {
            id: 'INC-NC-LIMIT',
            kind: 'barn_fire',
            openedYearIndex: enrolled.state.clock.yearIndex,
            openedDay: 1,
            status: 'open',
            actions: [],
            lossPosted: false,
            assetIds: ['NC-LIMIT'],
            damageWriteDownCents: 100,
          },
        ],
      },
    };
    const claim = invokeInsurance(claimState, 'claim_non_crop_loss', {
      policyId: 'NC-LIMIT',
      incidentId: 'INC-NC-LIMIT',
      lossCents: 100,
      lossDay: 1,
      reportedDay: 3,
      carriedCents: 50_000_000,
      requiredCents: 1,
      sumInsuredCents: 50_000_000,
    });
    expect(claim.code).toBe('OK');
    expect(
      (claim.data as { payoutCents: number }).payoutCents,
    ).toBeLessThanOrEqual(100);
  });
});

describe('RF-5 RMA calendar wiring', () => {
  test('enrollment after the sales-closing day is refused', async () => {
    const run = await createRun({ seed: 'rf5-sales-closing' });
    const late = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: RMA_INSURANCE_DEADLINES.salesClosingDay + 1,
      },
    };
    const result = invokeInsurance(late, 'enroll_insurance', {
      policyId: 'POL-LATE',
      coverageLevel: 0.8,
      insuredAcres: 10,
    });
    expect(result.code).toBe('DEADLINE_PASSED');
    expect((result.data as { salesClosingDay: number }).salesClosingDay).toBe(
      RMA_INSURANCE_DEADLINES.salesClosingDay,
    );
  });

  test('crop-loss reports apply the Dec 10 hard cutoff', async () => {
    const run = await createRun({ seed: 'rf5-dec10' });
    const enrolled = invokeInsurance(run.state, 'enroll_insurance', {
      policyId: 'POL-DATE',
      coverageLevel: 0.8,
      insuredAcres: 10,
    });
    expect(enrolled.code).toBe('OK');
    const documented: FarmState = {
      ...enrolled.state,
      programsState: {
        applications: [
          ...(enrolled.state.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: enrolled.state.clock.yearIndex,
            crop: 'corn',
            filedAcres: 10,
          }),
          programDocFiledKey('proof_of_loss:corn'),
        ],
        funds: enrolled.state.programsState?.funds ?? {},
      },
    };
    // The published Dec-10 cutoff is a run-day deadline (day 285), so a
    // timely notice must be dated on or before it.
    const timelyLossDay = RMA_INSURANCE_DEADLINES.dec10CutoffDay - 1;
    const timelyDay = {
      ...withLossEvent(documented, timelyLossDay),
      clock: {
        ...documented.clock,
        day: RMA_INSURANCE_DEADLINES.dec10CutoffDay,
      },
    };
    const timely = invokeInsurance(timelyDay, 'report_crop_loss', {
      policyId: 'POL-DATE',
      lossDay: timelyLossDay,
      reportedDay: RMA_INSURANCE_DEADLINES.dec10CutoffDay,
      documentsComplete: true,
    });
    expect(timely.code).toBe('OK');
    expect((timely.data as { timelinessReason: string }).timelinessReason).toBe(
      'timely',
    );

    const afterCutoffDay = {
      ...withLossEvent(documented, RMA_INSURANCE_DEADLINES.dec10CutoffDay + 1),
      clock: {
        ...documented.clock,
        day: RMA_INSURANCE_DEADLINES.dec10CutoffDay + 2,
      },
    };
    const afterCutoff = invokeInsurance(afterCutoffDay, 'report_crop_loss', {
      policyId: 'POL-DATE',
      lossDay: RMA_INSURANCE_DEADLINES.dec10CutoffDay + 1,
      reportedDay: RMA_INSURANCE_DEADLINES.dec10CutoffDay + 2,
      documentsComplete: true,
    });
    expect(afterCutoff.code).toBe('CLAIM_LATE');
    expect(
      (afterCutoff.data as { timelinessReason: string }).timelinessReason,
    ).toBe('after_dec10_hard_cutoff');
  });

  test('catalog-bound policies carry final-planting and harvest-price terms', () => {
    const policy = createInsurancePolicy({
      policyId: 'POL-TERMS',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 10,
      aph: 200,
      projectedPriceCents: 460,
      subsidyPct: 0.48,
      premiumRate: 0,
      cropId: 'corn',
      deadlines: RMA_INSURANCE_DEADLINES,
    });
    expect(policy.finalPlantingDay).toBeGreaterThan(0);
    expect(policy.harvestPriceCentsPerBu).toBeGreaterThan(0);
    expect(policy.dec10CutoffDay).toBe(RMA_INSURANCE_DEADLINES.dec10CutoffDay);
  });
});

describe('RF-15 compliance coverage void', () => {
  test('missing or late coverage voiding filings are surfaced', () => {
    expect(coverageVoidForFilings([])).toEqual({
      voided: true,
      reasons: ['acreage_report', 'insurance_sales_closing'],
    });
    expect(
      coverageVoidForFilings([
        'filed:acreage_report:137',
        'filed:insurance_sales_closing:15',
      ]),
    ).toEqual({ voided: false, reasons: [] });
    expect(
      coverageVoidForFilings(['filed:acreage_report:200']).reasons,
    ).toContain('acreage_report');
  });
});

describe('RF-10 nightly notice hygiene', () => {
  test('the standing non-crop notice is no longer posted every night', async () => {
    const run = await createRun({ seed: 'rf10-notice' });
    const state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        nonCropInsurance: { policies: 1 },
        compliance: { filings: 0 },
      },
    };
    const ctx = {
      clock: { ...state.clock, day: 10 },
      seed: 'rf10-notice',
      inspectionProbability: 0.1,
    };
    const next = statusNoticesNight(state, ctx);
    expect(
      next.notices.some((notice) => notice.code === 'NON_CROP_INSURANCE'),
    ).toBe(false);
    expect(
      next.notices.some((notice) => notice.code === 'COMPLIANCE_STATUS'),
    ).toBe(true);
  });
});

describe('RF-12 insolvency mechanics', () => {
  test('recovery respects liquidation priority and discharges debt in order', () => {
    const plan = insolvencyRecovery({
      debtCents: 1_000,
      assetsCents: 100,
      recoveriesCents: { land: 300, cash: 200, equipment: 400 },
    });
    expect(plan.insolvent).toBe(true);
    expect(plan.liquidationOrder).toEqual(['cash', 'equipment', 'land']);
    expect(plan.recoveredCents).toBe(900);
    expect(plan.dischargedCents).toBe(900);
    expect(plan.remainingDebtCents).toBe(100);
  });
});
