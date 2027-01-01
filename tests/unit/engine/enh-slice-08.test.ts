/** Insurance slice regressions: covenant timing, deadlines, claim identity, PP and policy terms. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  coverageVoidForFilings,
  createInsurancePolicy,
  cropClaimReadiness,
  cropPolicyActiveFor,
  RMA_INSURANCE_DEADLINES,
  reportCropLossNotice,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  findNonCropPolicy,
  nonCropSettledClaimKey,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-08]]
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

function onDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
    },
  };
}

function withMachine(
  state: FarmState,
  machineId: string,
  valueCents: number,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: [
        ...state.machinery.machines,
        {
          machineId,
          condition: 100,
          engineHours: 0,
          resaleValueCents: valueCents,
          fullConditionValueCents: valueCents,
        },
      ],
    },
  };
}

function withDocuments(
  state: FarmState,
  crop = 'corn',
  acres = 100,
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({
          yearIndex: state.clock.yearIndex,
          crop,
          filedAcres: acres,
        }),
        programDocFiledKey(`proof_of_loss:${crop}`),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withIncident(
  state: FarmState,
  openedDay: number,
  assetId: string,
  damageWriteDownCents: number,
  id = 'INC-SLICE-1',
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      incidents: [
        {
          id,
          kind: 'barn_fire',
          openedYearIndex: state.clock.yearIndex,
          openedDay,
          status: 'open',
          actions: [],
          lossPosted: false,
          assetIds: [assetId],
          damageWriteDownCents,
        },
      ],
    },
  };
}

function cropPolicy(policyId: string) {
  return createInsurancePolicy({
    policyId,
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: [],
    insuredAcres: 100,
    aph: 180,
    projectedPriceCents: 460,
    subsidyPct: 0.48,
    premiumRate: 0.078,
    cropId: 'corn',
  });
}

describe('insurance slice: covenant and calendar', () => {
  test('a billed premium keeps insurance_maintained after the due day', async () => {
    const run = await createRun({ seed: 'slice08-covenant' });
    const policy = cropPolicy('POL-SLICE-COV');
    const late: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 306 },
      insurance: { policies: [policy] },
    };
    expect(cropPolicyActiveFor(late, 'corn')).toBe(false);
    const billed: FarmState = {
      ...late,
      insurance: {
        policies: [
          {
            ...policy,
            premiumBilledYearIndex: late.clock.yearIndex,
          },
        ],
      },
    };
    expect(cropPolicyActiveFor(billed, 'corn')).toBe(true);
    const cancelled: FarmState = {
      ...billed,
      insurance: {
        policies: [
          {
            ...policy,
            status: 'cancelled',
            premiumBilledYearIndex: billed.clock.yearIndex,
          },
        ],
      },
    };
    expect(cropPolicyActiveFor(cancelled, 'corn')).toBe(false);
  });

  test('legacy policy defaults use the live RMA calendar', () => {
    const policy = cropPolicy('POL-SLICE-CAL');
    expect(policy.salesClosingDay).toBe(
      RMA_INSURANCE_DEADLINES.salesClosingDay,
    );
    expect(policy.acreageReportDay).toBe(
      RMA_INSURANCE_DEADLINES.acreageReportDay,
    );
    expect(policy.premiumDueDay).toBe(RMA_INSURANCE_DEADLINES.premiumDueDay);
    expect(policy.dec10CutoffDay).toBe(RMA_INSURANCE_DEADLINES.dec10CutoffDay);
    const explicit = createInsurancePolicy({
      policyId: 'POL-SLICE-CAL-2',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 10,
      aph: 180,
      projectedPriceCents: 460,
      subsidyPct: 0.48,
      premiumRate: 0.078,
      cropId: 'corn',
      deadlines: {
        salesClosingDay: 1,
        acreageReportDay: 2,
        premiumDueDay: 3,
      },
    });
    expect(explicit.salesClosingDay).toBe(1);
    expect(explicit.acreageReportDay).toBe(2);
    expect(explicit.premiumDueDay).toBe(3);
  });
});

describe('insurance slice: crop claim identity', () => {
  test('a caller documents flag cannot override the persisted record', () => {
    const base = cropPolicy('POL-SLICE-DOC');
    const documented = reportCropLossNotice(
      base,
      { lossDay: 300, reportedDay: 301, documentsComplete: true },
      0,
    );
    expect(cropClaimReadiness(documented, 0, 308)).toEqual({
      ready: true,
      reason: 'ready',
    });
    expect(cropClaimReadiness(documented, 0, 308, false)).toEqual({
      ready: false,
      reason: 'missing_documents',
    });
    const undocumented = reportCropLossNotice(
      base,
      { lossDay: 300, reportedDay: 301, documentsComplete: false },
      0,
    );
    expect(cropClaimReadiness(undocumented, 0, 365, true)).toEqual({
      ready: false,
      reason: 'missing_documents',
    });
  });

  test('a later re-report keeps the first adjuster hold', async () => {
    const run = await createRun({ seed: 'slice08-re-report' });
    const enrolled = invokeInsurance(onDay(run.state, 1), 'enroll_insurance', {
      policyId: 'POL-SLICE-RE',
      coverageLevel: 0.8,
      insuredAcres: 100,
    });
    expect(enrolled.code).toBe('OK');
    const documented = withDocuments(onDay(enrolled.state, 2));
    const first = invokeInsurance(documented, 'report_crop_loss', {
      policyId: 'POL-SLICE-RE',
      lossDay: 1,
    });
    expect(first.code).toBe('OK');
    const firstPolicy = first.state.insurance?.policies?.find(
      (candidate) => candidate.policyId === 'POL-SLICE-RE',
    );
    expect(firstPolicy?.adjusterHoldUntilDay).toBe(9);
    const later = invokeInsurance(onDay(first.state, 4), 'report_crop_loss', {
      policyId: 'POL-SLICE-RE',
      lossDay: 1,
    });
    expect(later.code).toBe('ALREADY_FILED');
    const laterPolicy = later.state.insurance?.policies?.find(
      (candidate) => candidate.policyId === 'POL-SLICE-RE',
    );
    expect(laterPolicy?.adjusterHoldUntilDay).toBe(9);
    expect(
      later.state.notices.filter((notice) =>
        notice.id.startsWith('NOTICE-INS-CLAIM-POL-SLICE-RE'),
      ),
    ).toHaveLength(1);
  });

  test('a prevented-planting event after the final planting day is refused', async () => {
    const run = await createRun({ seed: 'slice08-pp-deadline' });
    const enrolled = invokeInsurance(onDay(run.state, 1), 'enroll_insurance', {
      policyId: 'POL-SLICE-PP',
      coverageLevel: 0.8,
      insuredAcres: 100,
    });
    expect(enrolled.code).toBe('OK');
    const finalPlantingRunDay = (
      enrolled.data as { finalPlantingRunDay?: number }
    ).finalPlantingRunDay;
    if (finalPlantingRunDay === undefined)
      throw new Error('missing final planting run day');
    const lateDay = finalPlantingRunDay + 1;
    const state = onDay(withDocuments(enrolled.state), lateDay);
    const withEvent: FarmState = {
      ...state,
      events: [
        ...state.events,
        {
          id: 'EV-SLICE-PP',
          eventId: 'flood',
          name: 'Flood',
          day: lateDay,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          startTick: state.clock.ticks,
          expiresAtTick: state.clock.ticks + 40,
          severity: 'high',
          affectedSystems: ['fields'],
        },
      ],
    };
    const claimed = invokeInsurance(withEvent, 'claim_prevented_planting', {
      policyId: 'POL-SLICE-PP',
      eventId: 'flood',
      acres: 10,
    });
    expect(claimed.code).toBe('DEADLINE_PASSED');
    expect(
      (claimed.data as { finalPlantingRunDay?: number }).finalPlantingRunDay,
    ).toBe(finalPlantingRunDay);
  });

  test('PP-06: enrollment writes the sales-closing marker so coverage is not voided', async () => {
    const run = await createRun({ seed: 'slice08-pp06' });
    const enrolled = invokeInsurance(onDay(run.state, 1), 'enroll_insurance', {
      policyId: 'POL-SLICE-PP06',
      coverageLevel: 0.8,
      insuredAcres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const applications = enrolled.state.programsState?.applications ?? [];
    expect(applications).toContain('filed:insurance_sales_closing:1');
    expect(coverageVoidForFilings(applications).reasons).not.toContain(
      'insurance_sales_closing',
    );
  });

  test('F70-2: enrollment refuses a second active policy for the same crop-year', async () => {
    const run = await createRun({ seed: 'slice08-one-policy' });
    const first = invokeInsurance(onDay(run.state, 1), 'enroll_insurance', {
      policyId: 'POL-ONE-A',
      coverageLevel: 0.8,
      insuredAcres: 40,
    });
    expect(first.code).toBe('OK');
    const second = invokeInsurance(first.state, 'enroll_insurance', {
      policyId: 'POL-ONE-B',
      coverageLevel: 0.8,
      insuredAcres: 40,
    });
    expect(second.code).toBe('ALREADY_FILED');
    expect((second.data as { reason?: string }).reason).toBe(
      'one active crop policy per crop year',
    );
  });
});

describe('insurance slice: non-crop policy terms', () => {
  test('a second enrollment for the same policy id is ALREADY_FILED', async () => {
    const run = await createRun({ seed: 'slice08-noncrop-duplicate' });
    const state = withMachine(run.state, 'NC-SLICE-DUP', 1_000_000);
    const first = invokeInsurance(state, 'enroll_non_crop_policy', {
      policyId: 'NC-SLICE-DUP',
      sumInsuredCents: 500_000,
      renewalDay: 365,
      carriedCents: 400_000,
    });
    expect(first.code).toBe('OK');
    const second = invokeInsurance(first.state, 'enroll_non_crop_policy', {
      policyId: 'NC-SLICE-DUP',
      sumInsuredCents: 100,
      renewalDay: 300,
      carriedCents: 100,
    });
    expect(second.code).toBe('ALREADY_FILED');
    const stored = findNonCropPolicy(
      second.state.programsState?.applications ?? [],
      'NC-SLICE-DUP',
    );
    expect(stored?.sumInsuredCents).toBe(500_000);
    expect(stored?.renewalDay).toBe(365);
  });

  test('enrollment rejects unpayable terms and defaults carried', async () => {
    const run = await createRun({ seed: 'slice08-noncrop-terms' });
    const state = onDay(
      withMachine(run.state, 'NC-SLICE-TERMS', 1_000_000),
      100,
    );
    expect(
      invokeInsurance(state, 'enroll_non_crop_policy', {
        policyId: 'NC-SLICE-TERMS',
        sumInsuredCents: 0,
        renewalDay: 365,
      }).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      invokeInsurance(state, 'enroll_non_crop_policy', {
        policyId: 'NC-SLICE-TERMS',
        sumInsuredCents: 1_000,
        deductibleCents: 1_000,
        renewalDay: 365,
      }).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      invokeInsurance(state, 'enroll_non_crop_policy', {
        policyId: 'NC-SLICE-TERMS',
        sumInsuredCents: 1_000,
        renewalDay: 99,
      }).code,
    ).toBe('VALIDATION_ERROR');
    const enrolled = invokeInsurance(state, 'enroll_non_crop_policy', {
      policyId: 'NC-SLICE-TERMS',
      sumInsuredCents: 1_000,
      renewalDay: 365,
    });
    expect(enrolled.code).toBe('OK');
    expect((enrolled.data as { carriedCents: number }).carriedCents).toBe(
      1_000,
    );
  });

  test('the quote exposes terms and the consumed settled key', async () => {
    const run = await createRun({ seed: 'slice08-noncrop-status' });
    const state = onDay(
      withIncident(
        withMachine(run.state, 'NC-SLICE-STATUS', 1_000_000),
        2,
        'NC-SLICE-STATUS',
        45_000,
      ),
      2,
    );
    const enrolled = invokeInsurance(state, 'enroll_non_crop_policy', {
      policyId: 'NC-SLICE-STATUS',
      sumInsuredCents: 1_000_000,
      renewalDay: 365,
      deductibleCents: 0,
      carriedCents: 800_000,
    });
    expect(enrolled.code).toBe('OK');
    const claimState = onDay(enrolled.state, 4);
    const quote = invokeInsurance(claimState, 'get_non_crop_insurance', {
      policyId: 'NC-SLICE-STATUS',
      incidentId: 'INC-SLICE-1',
    });
    expect(quote.code).toBe('OK');
    const quoted = quote.data as {
      carriedCents: number;
      requiredCents: number;
      renewalDay: number;
      alreadySettled: boolean;
    };
    expect(quoted.carriedCents).toBe(800_000);
    expect(quoted.requiredCents).toBe(800_000);
    expect(quoted.renewalDay).toBe(365);
    expect(quoted.alreadySettled).toBe(false);
    const claim = invokeInsurance(claimState, 'claim_non_crop_loss', {
      policyId: 'NC-SLICE-STATUS',
      incidentId: 'INC-SLICE-1',
    });
    expect(claim.code).toBe('OK');
    const after = invokeInsurance(
      onDay(claim.state, 5),
      'get_non_crop_insurance',
      {
        policyId: 'NC-SLICE-STATUS',
        incidentId: 'INC-SLICE-1',
      },
    );
    expect(after.code).toBe('OK');
    const settled = after.data as {
      alreadySettled: boolean;
      payoutCents: number;
      settledKey: string;
    };
    expect(settled.alreadySettled).toBe(true);
    expect(settled.payoutCents).toBe(0);
    expect(settled.settledKey).toBe(
      nonCropSettledClaimKey('NC-SLICE-STATUS', 'INC-SLICE-1', 0),
    );
  });
});
