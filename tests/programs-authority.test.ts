/** Program authority: calibrated rates, state-bound gates and once-only posting. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  CALIBRATED_PROGRAMS,
  crpPaymentDay as calibratedCrpPaymentDay,
  eqipReimbursementLagDays,
  FSA_DEADLINE_BASIS_DAY,
  FSA_ELECTION_WINDOWS,
  fsaElectionDeadlineFor,
} from '../src/farmbench/engine/calibrated-finance.ts';
import {
  crpPaymentDay,
  crpRentalNight,
} from '../src/farmbench/engine/finance/transfers-night.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../src/farmbench/engine/ledger.ts';
import { namedDeadlines } from '../src/farmbench/engine/observe-alerts.ts';
import {
  CRP_PAID_PREFIX,
  crpCatalogParcelEligible,
  crpEnrollmentEffects,
  crpEnrollmentGateCode,
  crpPaidForYear,
  crpPaidKey,
  evaluateExtendedProgram,
  extendedProgramPaymentCents,
  FSA_AUTHORITATIVE_DEADLINE_DAY,
  hasProgramPreapproval,
  programPreapprovalKey,
  programSignupOpen,
  programSignupWindow,
} from '../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#programs-authority]]
const catalog = await loadCatalogBundle();

function baseState(day = 137): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, day, yearIndex: 1 } };
}

const definition = {
  id: 'eqip',
  kind: 'cost_share' as const,
  deadlineDay: 336,
  paymentLagDays: eqipReimbursementLagDays(),
  requiredDocuments: [] as readonly string[],
  conflictsWith: ['crp'] as readonly string[],
  poolCents: CALIBRATED_PROGRAMS.eqip.aggregateCapCents,
  rateCentsPerAcre: 4_000,
  costSharePct: 50,
  requiresApprovalBeforePractice: true,
  conservationRequired: true,
};

function application(overrides: Record<string, unknown> = {}) {
  return {
    programId: 'eqip',
    applicationDay: 100,
    acres: 10,
    eligibleCostCents: 40_000,
    filedDocuments: [] as readonly string[],
    activeProgramIds: [] as readonly string[],
    practiceStarted: false,
    approved: true,
    conservationCompliant: true,
    ...overrides,
  };
}

describe('calibrated program authority', () => {
  test('EQIP lag and CRP payment day come from one calibrated source', () => {
    expect(eqipReimbursementLagDays()).toBe(
      (CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays +
        CALIBRATED_PROGRAMS.eqip.reimbursementLagMaxDays) /
        2,
    );
    expect(crpPaymentDay()).toBe(calibratedCrpPaymentDay());
    expect(crpPaymentDay()).toBe(
      Math.round(((CALIBRATED_PROGRAMS.crp.paymentMonth - 1) / 12) * 365) + 1,
    );
  });

  test('caller-declared practice cost is rejected and state cost is authoritative', () => {
    const rejected = evaluateExtendedProgram(
      definition,
      application({ declaredCostCents: 1 }),
    );
    expect(rejected.code).toBe('CALLER_COST_REJECTED');
    expect(rejected.ignoredArgs).toContain('declaredCostCents');
    expect(rejected.paymentCents).toBe(0);

    const priced = extendedProgramPaymentCents(definition, application());
    const stateBound = extendedProgramPaymentCents(
      definition,
      application({ stateBoundCostCents: 20_000, eligibleCostCents: 0 }),
    );
    expect(stateBound).toBe(priced / 2);
    expect(evaluateExtendedProgram(definition, application()).code).toBe('OK');
  });

  test('preapproval must be a persisted state-bound artifact', () => {
    const key = programPreapprovalKey('eqip', 1);
    expect(key).toStartWith('program_preapproval:');
    expect(hasProgramPreapproval([key], 'eqip', 1)).toBe(true);
    expect(hasProgramPreapproval([], 'eqip', 1)).toBe(false);

    const missing = evaluateExtendedProgram(
      definition,
      application({ preapprovalRecords: [], preapprovalKey: key }),
    );
    expect(missing.code).toBe('PREAPPROVAL_REQUIRED');
    const ready = evaluateExtendedProgram(
      definition,
      application({ preapprovalRecords: [key], preapprovalKey: key }),
    );
    expect(ready.code).toBe('OK');
  });
});

describe('CRP enrollment gates and once-only posting', () => {
  test('catalog parcel, acreage report and signup window gates block effects', () => {
    const eligible = {
      catalogParcelEligible: true,
      acreageReportFiled: true,
      acreageReportTimely: true,
      signupOpen: true,
    };
    expect(crpCatalogParcelEligible({ features: ['program_eligible'] })).toBe(
      true,
    );
    expect(crpCatalogParcelEligible({ features: [] })).toBe(false);
    expect(crpEnrollmentGateCode(eligible)).toBe('OK');
    expect(
      crpEnrollmentGateCode({ ...eligible, catalogParcelEligible: false }),
    ).toBe('PARCEL_NOT_PROGRAM_ELIGIBLE');
    expect(
      crpEnrollmentGateCode({ ...eligible, acreageReportFiled: false }),
    ).toBe('MISSING_ACREAGE_REPORT');
    expect(
      crpEnrollmentGateCode({ ...eligible, acreageReportTimely: false }),
    ).toBe('ACREAGE_REPORT_LATE');
    expect(crpEnrollmentGateCode({ ...eligible, signupOpen: false })).toBe(
      'SIGNUP_WINDOW_CLOSED',
    );
    const blocked = crpEnrollmentEffects(40, 10, false, false, {
      ...eligible,
      signupOpen: false,
    });
    expect(blocked.gateCode).toBe('SIGNUP_WINDOW_CLOSED');
    expect(blocked.plantableAcres).toBe(40);
    expect(
      crpEnrollmentEffects(40, 10, false, false, eligible).plantableAcres,
    ).toBe(30);
    expect(programSignupOpen(programSignupWindow().endDay)).toBe(true);
  });

  test('CRP rental publishes crp_paid:<year> and never posts twice', () => {
    const state = baseState();
    const parcel = state.land.parcels[0];
    if (parcel === undefined) throw new Error('missing parcel');
    const enrolled: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: crpPaymentDay() },
      land: {
        ...state.land,
        parcels: state.land.parcels.map((candidate) =>
          candidate.parcelId === parcel.parcelId
            ? { ...candidate, tenure: 'owned' as const, acres: 10 }
            : candidate,
        ),
      },
      programsState: {
        applications: [`crp:${parcel.parcelId}`],
        funds: {},
      },
    };
    const paid = crpRentalNight(enrolled, {
      clock: enrolled.clock,
      seed: 'programs-authority',
      inspectionProbability: 0,
    });
    expect(crpPaidForYear(paid.programsState?.funds, 1)).toBe(true);
    expect(paid.programsState?.funds?.[crpPaidKey(1)]).toBe(1);
    expect(`${CRP_PAID_PREFIX}1`).toBe(crpPaidKey(1));
    expect(paid.ledger.postings.length).toBe(
      enrolled.ledger.postings.length + 1,
    );
    expect(
      paid.ledger.postings.some((posting) => posting.onceKey !== undefined),
    ).toBe(true);
    expect(accountBalanceCents(paid.ledger, 'cash')).toBeGreaterThan(
      accountBalanceCents(enrolled.ledger, 'cash'),
    );
    assertLedgerBalanced(paid.ledger);

    const repeated = crpRentalNight(paid, {
      clock: paid.clock,
      seed: 'programs-authority',
      inspectionProbability: 0,
    });
    expect(repeated).toBe(paid);
  });

  test('postLedgerEntry once-key is idempotent', () => {
    const state = baseState();
    const clock = {
      day: 1,
      phase: state.clock.phase,
      ticks: state.clock.ticks,
    };
    const entries = [
      { accountId: 'cash', direction: 'debit' as const, amountCents: 100 },
      {
        accountId: 'gov_payments',
        direction: 'credit' as const,
        amountCents: 100,
      },
    ];
    const first = postLedgerEntry(state.ledger, clock, 'once', entries, 'k');
    const second = postLedgerEntry(first, clock, 'once', entries, 'k');
    expect(second).toBe(first);
    expect(second.postings).toHaveLength(first.postings.length);
  });
});

describe('single-sourced acreage deadline readout', () => {
  test('the active election window is the only published deadline', () => {
    expect(FSA_DEADLINE_BASIS_DAY).toBe(30);
    expect(FSA_AUTHORITATIVE_DEADLINE_DAY).toBe(programSignupWindow().endDay);
    const applications = ['arc_plc:PLC:corn', 'crp:home_place_40'];
    const dayOne = namedDeadlines(
      {
        ...baseState(1),
        programsState: { applications, funds: {} },
      },
      1,
      1,
    );
    expect(dayOne.find((item) => item.kind === 'fsa_election')?.dueDay).toBe(
      30,
    );
    expect(dayOne.some((item) => item.kind === 'fsa_election_basis')).toBe(
      false,
    );
    expect(dayOne.find((item) => item.kind === 'crp_rental')?.dueDay).toBe(
      crpPaymentDay(),
    );

    const windowDay = namedDeadlines(
      {
        ...baseState(300),
        programsState: { applications, funds: {} },
      },
      1,
      300,
    );
    expect(windowDay.find((item) => item.kind === 'fsa_election')?.dueDay).toBe(
      programSignupWindow().endDay,
    );
  });

  test('finance tool publishes the calibrated windows and active deadline', () => {
    const tool = findTool('file_acreage_report');
    if (tool === undefined) throw new Error('missing file_acreage_report');
    const result = tool.invoke(
      baseState(),
      { crop: 'corn', filedAcres: 20 },
      {
        catalog,
        seed: 'programs-authority',
      },
    );
    const data = result.data as Record<string, unknown>;
    expect(data['electionWindows']).toEqual([...FSA_ELECTION_WINDOWS]);
    expect(data['electionDeadlineDay']).toBe(fsaElectionDeadlineFor(137));
    expect(data['signupWindow']).toEqual(programSignupWindow());
  });
});
