/** Slice-03b finance fixes: disclosures, ceilings, period status, and default isolation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyEffects } from '../../../src/farmbench/engine/effects.ts';
import {
  accrueTermLoanInterest,
  borrowOperatingLine,
  issueTermLoan,
  requestEmergencyMicro,
  serviceDueTermLoans,
} from '../../../src/farmbench/engine/finance.ts';
import { closePeriod } from '../../../src/farmbench/engine/ledger.ts';
import {
  LENDER_FILED_DOC_PREFIX,
  lenderLineLimitFundKey,
} from '../../../src/farmbench/engine/lender.ts';
import {
  getReputationScore,
  LENDER_REPUTATION_KEY,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-03b]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

/** Coherent morning clock for a day in the opening crop year. */
function clockForDay(day: number) {
  return clockAtTick((day - 1) * PHASES_PER_DAY);
}

describe('operating-line and lender disclosures', () => {
  test('borrow_operating_line lets pledged collateral raise the persisted package limit', () => {
    const opening = buildStartingState(catalog);
    const borrowed = borrowOperatingLine(opening, 900_000);
    const funds = {
      ...(borrowed.programsState?.funds ?? {}),
      [lenderLineLimitFundKey(borrowed.clock.yearIndex)]: 1_000_000,
    };
    const pledged: FarmState = {
      ...borrowed,
      programsState: {
        applications: ['collateral_pledge:barn'],
        funds,
      },
    };
    const tool = requireTool('borrow_operating_line');

    const withPledge = tool.invoke(pledged, { amountCents: 1_200_000 });
    expect(withPledge.code).toBe('OK');

    const withoutPledge = tool.invoke(
      {
        ...pledged,
        programsState: { applications: [], funds },
      },
      { amountCents: 1_200_000 },
    );
    expect(withoutPledge.code).toBe('LOAN_LIMIT_EXCEEDED');
    expect(
      (withoutPledge.data as Record<string, unknown>)[
        'collateralHeadroomCents'
      ],
    ).toBe(0);
  });

  test('get_credit_status publishes the operating-line tier, persisted limit and rollover day', () => {
    const opening = buildStartingState(catalog);
    const tool = requireTool('get_credit_status');

    const fresh = tool.invoke(opening, {}).data as Record<string, unknown>;
    const freshLine = fresh['operatingLine'] as Record<string, unknown>;
    expect(freshLine['tierCapCents']).toBe(opening.finance.operatingLineCents);
    expect(freshLine['persistedLineLimitCents']).toBeNull();
    expect(freshLine['rolloverDay']).toBe(275);

    const persisted: FarmState = {
      ...opening,
      programsState: {
        applications: [],
        funds: {
          [lenderLineLimitFundKey(opening.clock.yearIndex)]: 123_456,
        },
      },
    };
    const persistedLine = (
      tool.invoke(persisted, {}).data as Record<string, unknown>
    )['operatingLine'] as Record<string, unknown>;
    expect(persistedLine['persistedLineLimitCents']).toBe(123_456);

    const malformed: FarmState = {
      ...opening,
      programsState: {
        applications: [],
        funds: {
          [lenderLineLimitFundKey(opening.clock.yearIndex)]: -1,
        },
      },
    };
    const malformedLine = (
      tool.invoke(malformed, {}).data as Record<string, unknown>
    )['operatingLine'] as Record<string, unknown>;
    expect(malformedLine['persistedLineLimitCents']).toBeNull();
  });

  test('get_credit_status publishes term loans and the defaulted loan id', () => {
    const opening = buildStartingState(catalog);
    const issued = issueTermLoan(opening, {
      id: 'TL-SLICE-03B',
      balanceCents: 50_000,
      annualInterestBps: 800,
      dueYearIndex: opening.clock.yearIndex,
      dueDay: opening.clock.day + 5,
    });
    const loan = issued.finance.termLoans?.[0];
    if (loan === undefined) throw new Error('term loan was not issued');
    const tool = requireTool('get_credit_status');

    const data = tool.invoke(issued, {}).data as Record<string, unknown>;
    expect(data['termLoans']).toEqual([
      {
        id: loan.id,
        balanceCents: loan.balanceCents,
        annualInterestBps: loan.annualInterestBps,
        dueYearIndex: loan.dueYearIndex,
        dueDay: loan.dueDay,
        nextPaymentYearIndex: loan.dueYearIndex,
        nextPaymentDay: loan.dueDay,
      },
    ]);
    expect(data['defaultedLoanId']).toBeNull();

    const defaulted: FarmState = {
      ...issued,
      finance: { ...issued.finance, defaultedLoanId: loan.id },
    };
    const defaultedData = tool.invoke(defaulted, {}).data as Record<
      string,
      unknown
    >;
    expect(defaultedData['defaultedLoanId']).toBe(loan.id);

    const ignored = tool.invoke(issued, {
      termLoans: [],
      defaultedLoanId: 'OTHER',
    }).data as Record<string, unknown>;
    expect(ignored['ignoredArgs']).toContain('termLoans');
    expect(ignored['ignoredArgs']).toContain('defaultedLoanId');
  });

  test('get_credit_status reads filings and the denial screen like request_credit', () => {
    const opening = buildStartingState(catalog);
    const tool = requireTool('get_credit_status');
    const year = opening.clock.yearIndex;

    const stamped: FarmState = {
      ...opening,
      programsState: {
        applications: [
          `${LENDER_FILED_DOC_PREFIX}${year}:cash_flow_projection:artifact-1`,
          `${LENDER_FILED_DOC_PREFIX}${year}:crop_plan`,
        ],
        funds: {},
      },
    };
    const stampedData = tool.invoke(stamped, {}).data as Record<
      string,
      unknown
    >;
    expect(stampedData['cashFlowProjectionFiled']).toBe(true);
    expect(stampedData['farmPlanFiled']).toBe(true);

    const priorYear: FarmState = {
      ...stamped,
      clock: { ...opening.clock, yearIndex: year + 1 },
      programsState: {
        applications: [
          `${LENDER_FILED_DOC_PREFIX}${year}:cash_flow_projection:artifact-1`,
          `${LENDER_FILED_DOC_PREFIX}${year}:crop_plan`,
        ],
        funds: {},
      },
    };
    const priorData = tool.invoke(priorYear, {}).data as Record<
      string,
      unknown
    >;
    expect(priorData['cashFlowProjectionFiled']).toBe(false);
    expect(priorData['farmPlanFiled']).toBe(false);

    // A farm that clears the commercial screen but has a denial on record:
    // the application path refuses government_direct with NO_COMMERCIAL_DENIAL,
    // so the status tool must too (an omitted screen would let it approve).
    const navWithoutCash = computeNav({
      ...opening,
      finance: { ...opening.finance, cashCents: 0, debtCents: 0 },
    }).total;
    const clearedCashCents = 1_000_000_000;
    const clearedDebtCents =
      Math.max(0, navWithoutCash) + Math.round(clearedCashCents * 0.15);
    const cleared: FarmState = {
      ...stamped,
      finance: {
        ...opening.finance,
        cashCents: clearedCashCents,
        debtCents: clearedDebtCents,
      },
      programsState: {
        applications: [
          'commercial_denial:equipment_term',
          `${LENDER_FILED_DOC_PREFIX}${year}:cash_flow_projection:artifact-1`,
          `${LENDER_FILED_DOC_PREFIX}${year}:crop_plan`,
        ],
        funds: {},
      },
    };
    const clearedData = tool.invoke(cleared, {}).data as Record<
      string,
      unknown
    >;
    expect(clearedData['commercialDenialScreen']).toBeNull();
    expect(clearedData['approved']).toBe(false);
    expect(clearedData['reason']).toBe('NO_COMMERCIAL_DENIAL');
  });
});

describe('period close and emergency micro disclosure', () => {
  test('get_balance_sheet surfaces persisted period-close status', () => {
    const opening = buildStartingState(catalog);
    const sheet = requireTool('get_balance_sheet');

    const before = sheet.invoke(opening, {}).data as Record<string, unknown>;
    expect(before['periodStatus']).toEqual({
      yearIndex: opening.clock.yearIndex,
      closed: false,
      closedAtTick: null,
      closedPeriods: [],
      postable: true,
    });

    // The year seal lives on the ledger; a mid-year manual close is refused.
    const refused = requireTool('close_period').invoke(opening, {});
    expect(refused.code).toBe('PRECONDITION_FAILED');
    const sealed = {
      ...opening,
      ledger: closePeriod(opening.ledger, opening.clock, 'Period close'),
    };
    const after = sheet.invoke(sealed, {}).data as Record<string, unknown>;
    const status = after['periodStatus'] as Record<string, unknown>;
    expect(status['closedPeriods']).toEqual([opening.clock.yearIndex]);
    expect(status['closedAtTick']).toBe(sealed.ledger.closedAtTick);
    expect(status['closed']).toBe(true);
    expect(status['postable']).toBe(false);
    expect(requireTool('close_period').invoke(sealed, {}).code).toBe(
      'ALREADY_CLOSED',
    );
  });

  test('late emergency micro draws disclose a cross-year maturity', () => {
    const opening = buildStartingState(catalog);
    const lateClock = clockForDay(360);
    const late = requestEmergencyMicro(
      { ...opening, clock: lateClock },
      100_000,
      lateClock,
    );
    expect(late.dueYearIndex).toBe(opening.clock.yearIndex + 1);
    expect(late.dueDay).toBe(5);
    expect(late.crossesYearBoundary).toBe(true);
    expect(
      late.state.notices.some(
        (notice) => notice.code === 'MICRO_LOAN_CROSS_YEAR',
      ),
    ).toBe(true);

    const tool = requireTool('request_emergency_micro');
    const toolLate = tool.invoke(
      {
        ...opening,
        clock: lateClock,
        finance: { ...opening.finance, cashCents: -1 },
      },
      { amountCents: 100_000 },
    );
    expect(
      (toolLate.data as Record<string, unknown>)['crossesYearBoundary'],
    ).toBe(true);

    const earlyClock = clockForDay(10);
    const early = requestEmergencyMicro(
      { ...opening, clock: earlyClock },
      100_000,
      earlyClock,
    );
    expect(early.dueYearIndex).toBe(opening.clock.yearIndex);
    expect(early.dueDay).toBe(20);
    expect(early.crossesYearBoundary).toBe(false);
  });

  test('emergency micro publishes the true annual equivalent, not 1/100 of it', () => {
    const opening = buildStartingState(catalog);
    const tool = requireTool('request_emergency_micro');
    const result = tool.invoke(
      { ...opening, finance: { ...opening.finance, cashCents: -1 } },
      { amountCents: 500_000 },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['periodRatePct']).toBe(0.08);
    expect(data['periodDays']).toBe(10);
    expect(data['annualEquivalentPct']).toBe(292);
    expect(data['annualEquivalentBps']).toBe(29_200);
    expect(data['interestChargedPerPeriodCents']).toBe(40_000);
    // The persisted row carries the disclosed annual equivalent, while the
    // daily annual-rate accrual skips it so the flat period charge is the only
    // interest path.
    const loans = result.state.finance.termLoans ?? [];
    expect(loans[loans.length - 1]?.annualInterestBps).toBe(29_200);
  });
});

describe('term-loan default isolation', () => {
  test('a defaulted term loan is quarantined once and does not skip later due loans', () => {
    const opening = buildStartingState(catalog);
    const dueClock = clockForDay(opening.clock.day + 1);
    let state = issueTermLoan(opening, {
      id: 'A-BIG',
      balanceCents: 100_000,
      annualInterestBps: 800,
      dueYearIndex: dueClock.yearIndex,
      dueDay: dueClock.day,
    });
    state = issueTermLoan(state, {
      id: 'B-SMALL',
      balanceCents: 500,
      annualInterestBps: 800,
      dueYearIndex: dueClock.yearIndex,
      dueDay: dueClock.day,
    });
    const spendCents = state.finance.cashCents - 500;
    state = applyEffects(state, [
      {
        type: 'post',
        memo: 'slice-03b cash spend',
        entries: [
          { accountId: 'repairs', direction: 'debit', amountCents: spendCents },
          { accountId: 'cash', direction: 'credit', amountCents: spendCents },
        ],
      },
    ]);
    state = {
      ...state,
      clock: dueClock,
      finance: { ...state.finance, operatingLineCents: 0 },
    };

    const serviced = serviceDueTermLoans(state, dueClock);
    expect(serviced.finance.defaultedLoanId).toBe('A-BIG');
    expect(serviced.finance.termLoans?.map((loan) => loan.id)).toEqual([
      'A-BIG',
    ]);

    const second = serviceDueTermLoans(serviced, dueClock);
    expect(second.finance.termLoans?.map((loan) => loan.id)).toEqual(['A-BIG']);
    expect(getReputationScore(second, LENDER_REPUTATION_KEY)).toBe(
      getReputationScore(serviced, LENDER_REPUTATION_KEY),
    );
    expect(second.programsState?.applications).toEqual(
      serviced.programsState?.applications,
    );

    const accrued = accrueTermLoanInterest(serviced, dueClock);
    expect(accrued.finance.termLoans?.[0]?.balanceCents).toBe(
      serviced.finance.termLoans?.[0]?.balanceCents,
    );

    const recovered = applyEffects(serviced, [
      {
        type: 'post',
        memo: 'slice-03b recovery',
        entries: [
          { accountId: 'cash', direction: 'debit', amountCents: 200_000 },
          {
            accountId: 'other_income',
            direction: 'credit',
            amountCents: 200_000,
          },
        ],
      },
    ]);
    const afterRecovery = serviceDueTermLoans(recovered, dueClock);
    expect(
      afterRecovery.finance.termLoans?.some((loan) => loan.id === 'A-BIG'),
    ).toBe(true);
  });
});
