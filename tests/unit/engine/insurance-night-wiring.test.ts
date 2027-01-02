/** Crop and non-crop insurance Night wiring: prevented planting, subsidy split, appeals, asset policies. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  insuranceAppealDecision,
  insuranceDenialNoticeId,
  insuranceSubsidyCents,
  PREVENTED_PLANTING_KIND,
  preventedPlantingCents,
  rmaInsurancePremiumCents,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  claimNoticeMet,
  decodeNonCropPolicy,
  encodeNonCropPolicy,
  findNonCropPolicy,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

/** Runs one finance Night against a crafted clock. */
function nightTick(state: FarmState, day: number, yearIndex = 0): FarmState {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    yearIndex,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return createFinanceSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: 'insurance-night-harness' },
  );
}

/** Invokes an insurance tool by name. */
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

/** Adds a policy-backed denial notice so an appeal has an authoritative amount. */
function withDenial(
  state: FarmState,
  policyId: string,
  claimId: string,
  deniedCents: number,
  lossDay: number,
): FarmState {
  return {
    ...state,
    insurance: {
      policies: (state.insurance?.policies ?? []).map((policy) =>
        policy.policyId === policyId
          ? {
              ...policy,
              claimYearIndex: state.clock.yearIndex,
              claimLossDay: lossDay,
              claimDocumentsComplete: true,
            }
          : policy,
      ),
    },
    programsState: {
      funds: state.programsState?.funds ?? {},
      applications: [
        ...(state.programsState?.applications ?? []),
        `acreage_report:${state.clock.yearIndex}:corn:100`,
        'program_doc:proof_of_loss:corn',
      ],
    },
    notices: [
      ...state.notices,
      {
        id: insuranceDenialNoticeId({
          policyId,
          claimId,
          deniedCents,
          lossDay,
          yearIndex: state.clock.yearIndex,
          day: lossDay,
          reason: 'adjuster denial',
        }),
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'INSURANCE_CLAIM_DENIED',
        message: 'adjuster denial',
      },
    ],
  };
}

// @lat: [[unit-engine#Engine unit tests#prevented-planting tool and Night settlement]]
describe('prevented-planting tool and Night settlement', () => {
  test('settles a filed indemnity as other_income at Night and rejects unfiled claims', async () => {
    const run = await createRun({ seed: 'prevented-planting' });
    const indemnityCents = preventedPlantingCents(10, 50_000, 0.55);
    const claimed = invokeInsurance(run.state, 'claim_prevented_planting', {
      crop: 'corn',
      acres: 10,
      guaranteeCentsPerAcre: 50_000,
    });
    expect(claimed.code).toBe('UNKNOWN_POLICY');
    expect(
      claimed.state.scheduled.some(
        (item) => item.kind === PREVENTED_PLANTING_KIND,
      ),
    ).toBe(false);
    const enrolled = invokeInsurance(run.state, 'enroll_insurance', {
      policyId: 'POL-REGRESSION',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 10,
    });
    expect(enrolled.code).toBe('OK');
    const prepared: FarmState = {
      ...enrolled.state,
      programsState: {
        applications: [
          ...(enrolled.state.programsState?.applications ?? []),
          `acreage_report:${enrolled.state.clock.yearIndex}:corn:10`,
        ],
        funds: enrolled.state.programsState?.funds ?? {},
      },
    };
    const state: FarmState = {
      ...prepared,
      scheduled: [
        ...prepared.scheduled,
        {
          id: 'PP-REGRESSION-1',
          kind: PREVENTED_PLANTING_KIND,
          dueDay: run.state.clock.day,
          dueYearIndex: run.state.clock.yearIndex,
          amountCents: indemnityCents,
          productId: 'corn',
          quantity: 10,
          unit: 'acre',
          policyId: 'POL-REGRESSION',
          eventId: 'flood',
        },
      ],
    };
    const incomeBefore = accountBalanceCents(state.ledger, 'other_income');
    const next = nightTick(state, run.state.clock.day);
    expect(accountBalanceCents(next.ledger, 'other_income')).toBe(
      incomeBefore + indemnityCents,
    );
    expect(
      next.notices.some((notice) => notice.code === 'PREVENTED_PLANTING_PAID'),
    ).toBe(true);
    expect(
      next.scheduled.some((item) => item.kind === PREVENTED_PLANTING_KIND),
    ).toBe(false);
  });

  test('rejects empty claims', async () => {
    const run = await createRun({ seed: 'prevented-planting-invalid' });
    expect(
      invokeInsurance(run.state, 'claim_prevented_planting', {
        crop: 'corn',
        acres: 0,
        guaranteeCentsPerAcre: 50_000,
      }).code,
    ).toBe('UNKNOWN_POLICY');
  });
});

// @lat: [[unit-engine#Engine unit tests#premium subsidy split]]
describe('premium subsidy split', () => {
  test('Night posts only the farmer-paid share on the due day', async () => {
    const run = await createRun({ seed: 'premium-split' });
    const enrolled = invokeInsurance(run.state, 'enroll_insurance', {
      policyId: 'POL-SPLIT',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: run.state.fields.reduce(
        (total, field) => total + field.acres,
        0,
      ),
    });
    expect(enrolled.code).toBe('OK');
    const policy = (enrolled.data ?? {}) as {
      premiumCents: number;
      subsidyPct: number;
      premiumDueDay: number;
    };
    // The stored premium is already the producer share: no second subsidy.
    const farmerPaid = policy.premiumCents;
    expect(farmerPaid).toBeGreaterThan(0);
    const insuranceBefore = accountBalanceCents(
      enrolled.state.ledger,
      'insurance',
    );
    const next = nightTick(enrolled.state, policy.premiumDueDay);
    expect(accountBalanceCents(next.ledger, 'insurance')).toBe(
      insuranceBefore + farmerPaid,
    );
  });

  test('PP-05: stored premium is the exact catalog producer premium and is not resubsidised', async () => {
    const run = await createRun({ seed: 'premium-exact-cents' });
    const acres = run.state.fields.reduce(
      (total, field) => total + field.acres,
      0,
    );
    const enrolled = invokeInsurance(run.state, 'enroll_insurance', {
      policyId: 'POL-EXACT',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: acres,
    });
    expect(enrolled.code).toBe('OK');
    const policy = (enrolled.data ?? {}) as {
      premiumCents: number;
      subsidyPct: number;
      premiumDueDay: number;
    };
    const expectedProducerPremium = rmaInsurancePremiumCents('corn', 80, acres);
    expect(policy.premiumCents).toBe(expectedProducerPremium);
    expect(policy.premiumCents).toBe(1285 * acres);
    // The subsidy share is disclosed on the policy but never charged again.
    expect(policy.subsidyPct).toBeCloseTo(0.48, 5);
    const before = accountBalanceCents(enrolled.state.ledger, 'insurance');
    const next = nightTick(enrolled.state, policy.premiumDueDay);
    expect(accountBalanceCents(next.ledger, 'insurance')).toBe(
      before + expectedProducerPremium,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#insurance appeal with the 60-day window]]
describe('insurance appeal with the 60-day window', () => {
  test('overturns a recorded denial inside the window and pays its amount', async () => {
    const run = await createRun({ seed: 'insurance-appeal' });
    const enrolled = invokeInsurance(run.state, 'enroll_insurance', {
      policyId: 'POL-APPEAL',
      coverageLevel: 0.8,
      insuredAcres: 100,
    });
    expect(enrolled.code).toBe('OK');
    const denied = withDenial(
      enrolled.state,
      'POL-APPEAL',
      'CLAIM-APPEAL',
      25_000,
      1,
    );
    const appealed = invokeInsurance(denied, 'appeal_insurance_denial', {
      policyId: 'POL-APPEAL',
      claimId: 'CLAIM-APPEAL',
      deniedCents: 1,
      appealDay: 1,
    });
    expect(appealed.code).toBe('OK');
    expect((appealed.data as Record<string, unknown>)['paidCents']).toBe(
      25_000,
    );
    expect(accountBalanceCents(appealed.state.ledger, 'other_income')).toBe(
      25_000,
    );
  });

  test('rejects late appeals past the 60-day window', async () => {
    const run = await createRun({ seed: 'insurance-appeal-late' });
    const enrolled = invokeInsurance(run.state, 'enroll_insurance', {
      policyId: 'POL-APPEAL-LATE',
      coverageLevel: 0.8,
      insuredAcres: 100,
    });
    expect(enrolled.code).toBe('OK');
    const denied = withDenial(
      {
        ...enrolled.state,
        clock: { ...enrolled.state.clock, day: 100 },
      },
      'POL-APPEAL-LATE',
      'CLAIM-APPEAL-LATE',
      25_000,
      1,
    );
    const appealed = invokeInsurance(denied, 'appeal_insurance_denial', {
      policyId: 'POL-APPEAL-LATE',
      claimId: 'CLAIM-APPEAL-LATE',
      evidenceComplete: true,
    });
    expect(appealed.code).toBe('APPEAL_DENIED');
    expect(appealed.state.ledger).toBe(denied.ledger);
  });

  test('engine window math matches the tool path', () => {
    expect(
      insuranceAppealDecision({
        deniedCents: 1_000,
        denied: true,
        lossDay: 10,
        appealDay: 70,
        evidenceComplete: true,
        windowDays: 60,
      }).overturned,
    ).toBe(true);
    expect(
      insuranceAppealDecision({
        deniedCents: 1_000,
        denied: true,
        lossDay: 10,
        appealDay: 71,
        evidenceComplete: true,
        windowDays: 60,
      }).reason,
    ).toBe('late');
  });
});

// @lat: [[unit-engine#Engine unit tests#non-crop asset-policy registry and Night postings]]
describe('non-crop asset-policy registry and Night postings', () => {
  test('enrolls a policy on the additive applications seam', async () => {
    const run = await createRun({ seed: 'noncrop-enroll' });
    const withBuilding: FarmState = {
      ...run.state,
      structures: [
        ...(run.state.structures ?? []),
        {
          id: 'BLDG-1',
          name: 'Insured building',
          capacity: 1,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: 1_000_000,
        },
      ],
    };
    const enrolled = invokeInsurance(withBuilding, 'enroll_non_crop_policy', {
      policyId: 'BLDG-1',
      sumInsuredCents: 1_000_000,
      rate: 0.05,
      renewalDay: 200,
      deductibleCents: 10_000,
      carriedCents: 800_000,
      requiredCents: 800_000,
    });
    expect(enrolled.code).toBe('OK');
    const record = findNonCropPolicy(
      enrolled.state.programsState?.applications ?? [],
      'BLDG-1',
    );
    expect(record?.sumInsuredCents).toBe(1_000_000);
    expect(enrolled.state.extendedSystems?.nonCropInsurance?.policies).toBe(1);
  });

  test('Night posts the premium on the renewal day only', async () => {
    const run = await createRun({ seed: 'noncrop-premium' });
    const withBuilding: FarmState = {
      ...run.state,
      structures: [
        ...(run.state.structures ?? []),
        {
          id: 'BLDG-2',
          name: 'Insured building',
          capacity: 1,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: 1_000_000,
        },
      ],
    };
    const enrolled = invokeInsurance(withBuilding, 'enroll_non_crop_policy', {
      policyId: 'BLDG-2',
      sumInsuredCents: 1_000_000,
      rate: 0.05,
      renewalDay: 200,
      deductibleCents: 0,
      carriedCents: 1_000_000,
      requiredCents: 800_000,
    });
    expect((enrolled.data as { rate: number }).rate).toBe(0.015);
    expect(
      (enrolled.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('rate');
    const insuranceBefore = accountBalanceCents(
      enrolled.state.ledger,
      'insurance',
    );
    const early = nightTick(enrolled.state, 100);
    expect(accountBalanceCents(early.ledger, 'insurance')).toBe(
      insuranceBefore,
    );
    const due = nightTick(enrolled.state, 200);
    expect(accountBalanceCents(due.ledger, 'insurance')).toBe(
      insuranceBefore + 15_000,
    );
    expect(
      due.notices.some((notice) => notice.code === 'NON_CROP_PREMIUM_DUE'),
    ).toBe(true);
    // Exactly once per year.
    const again = nightTick(due, 200);
    expect(accountBalanceCents(again.ledger, 'insurance')).toBe(
      insuranceBefore + 15_000,
    );
  });

  test('claims pay inside the 30-day window and deny when lapsed', async () => {
    const run = await createRun({ seed: 'noncrop-claim' });
    const withBuilding: FarmState = {
      ...run.state,
      structures: [
        ...(run.state.structures ?? []),
        {
          id: 'BLDG-3',
          name: 'Insured building',
          capacity: 1,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: 1_000_000,
        },
      ],
    };
    const enrolled = invokeInsurance(withBuilding, 'enroll_non_crop_policy', {
      policyId: 'BLDG-3',
      sumInsuredCents: 1_000_000,
      rate: 0.05,
      renewalDay: 100,
      deductibleCents: 10_000,
      carriedCents: 800_000,
      requiredCents: 800_000,
    });
    expect(enrolled.code).toBe('OK');
    const insuredState = enrolled.state;
    // Active on day 100 (renewal day): full coinsurance, minus deductible.
    const paidState: FarmState = {
      ...insuredState,
      clock: { ...insuredState.clock, day: 100 },
      extendedSystems: {
        ...insuredState.extendedSystems,
        incidents: [
          {
            id: 'INC-BLDG-3',
            kind: 'barn_fire',
            openedYearIndex: 0,
            openedDay: 90,
            status: 'open',
            actions: [],
            lossPosted: false,
            assetIds: ['BLDG-3'],
            damageWriteDownCents: 500_000,
          },
        ],
      },
    };
    const paid = invokeInsurance(paidState, 'claim_non_crop_loss', {
      policyId: 'BLDG-3',
      incidentId: 'INC-BLDG-3',
      lossCents: 100_000,
      lossDay: 90,
      reportedDay: 100,
    });
    expect(paid.code).toBe('OK');
    expect((paid.data as Record<string, unknown>)['payoutCents']).toBe(90_000);
    // Lapsed on day 200 with no re-enrolment: denied, nothing posts.
    const lapsedState: FarmState = {
      ...insuredState,
      clock: { ...insuredState.clock, day: 200 },
      extendedSystems: {
        ...insuredState.extendedSystems,
        incidents: [
          {
            id: 'INC-BLDG-3-LATE',
            kind: 'barn_fire',
            openedYearIndex: 0,
            openedDay: 190,
            status: 'open',
            actions: [],
            lossPosted: false,
            assetIds: ['BLDG-3'],
            damageWriteDownCents: 500_000,
          },
        ],
      },
    };
    const denied = invokeInsurance(lapsedState, 'claim_non_crop_loss', {
      policyId: 'BLDG-3',
      incidentId: 'INC-BLDG-3-LATE',
      lossCents: 100_000,
      lossDay: 190,
      reportedDay: 200,
    });
    expect(denied.code).toBe('CLAIM_DENIED');
    expect((denied.data as Record<string, unknown>)['reason']).toBe(
      'policy lapsed; re-enrol before claiming',
    );
    // Renewal restores response for later losses, not a loss that predates it.
    const renewed = invokeInsurance(lapsedState, 'renew_non_crop_policy', {
      policyId: 'BLDG-3',
    });
    expect(renewed.code).toBe('OK');
    const repaid = invokeInsurance(renewed.state, 'claim_non_crop_loss', {
      policyId: 'BLDG-3',
      incidentId: 'INC-BLDG-3-LATE',
      lossCents: 100_000,
      lossDay: 190,
      reportedDay: 200,
    });
    expect(repaid.code).toBe('CLAIM_DENIED');
    expect((repaid.data as Record<string, unknown>)['reason']).toBe(
      'loss predates re-enrolment',
    );
    const afterRenewal: FarmState = {
      ...renewed.state,
      clock: { ...renewed.state.clock, day: 203 },
      extendedSystems: {
        ...renewed.state.extendedSystems,
        incidents: [
          {
            id: 'INC-BLDG-3-NEW',
            kind: 'barn_fire',
            openedYearIndex: 0,
            openedDay: 201,
            status: 'open',
            actions: [],
            lossPosted: false,
            assetIds: ['BLDG-3'],
            damageWriteDownCents: 500_000,
          },
        ],
      },
    };
    const afterClaim = invokeInsurance(afterRenewal, 'claim_non_crop_loss', {
      policyId: 'BLDG-3',
      incidentId: 'INC-BLDG-3-NEW',
      lossCents: 100_000,
      lossDay: 201,
      reportedDay: 203,
    });
    expect(afterClaim.code).toBe('OK');
  });

  test('notice window uses CLAIM_NOTICE_DAYS=30', () => {
    expect(claimNoticeMet(10, 40)).toBe(true);
    expect(claimNoticeMet(10, 41)).toBe(false);
  });

  test('registry codec round-trips and ignores foreign keys', () => {
    const encoded = encodeNonCropPolicy({
      policyId: 'BLDG-9',
      sumInsuredCents: 500_000,
      rate: 0.04,
      renewalDay: 150,
      deductibleCents: 5_000,
      carriedCents: 400_000,
      requiredCents: 400_000,
    });
    expect(decodeNonCropPolicy(encoded)?.policyId).toBe('BLDG-9');
    expect(decodeNonCropPolicy('crp:P-1')).toBeNull();
    expect(findNonCropPolicy(['crp:P-1'], 'BLDG-9')).toBeNull();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(claimNoticeMet).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(decodeNonCropPolicy).not.toBeAny();
expectTypeOf(encodeNonCropPolicy).not.toBeAny();
expectTypeOf(findNonCropPolicy).not.toBeAny();
expectTypeOf(insuranceAppealDecision).not.toBeAny();
expectTypeOf(insuranceSubsidyCents).not.toBeAny();
expectTypeOf(insuranceToolEntries).not.toBeAny();
expectTypeOf(preventedPlantingCents).not.toBeAny();
