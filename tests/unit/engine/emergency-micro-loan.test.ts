/** Emergency micro-loan structured state, second-draw guard, repayment and observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  creditRateBps,
  creditRatePct,
  EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT,
  EMERGENCY_MICRO_LOAN_PREFIX,
  emergencyMicroCreditObservation,
} from '../../../src/farmbench/engine/credit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { statusNoticesNight } from '../../../src/farmbench/engine/finance/compliance-night.ts';
import {
  accrueTermLoanInterest,
  issueTermLoan,
  repayTermLoan,
  requestEmergencyMicro,
  serviceDueTermLoans,
} from '../../../src/farmbench/engine/finance.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { accruedLiabilitiesCents } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#emergency-micro-loan]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

/** Drives cash through the ledger so postings preserve the balance. */
function withCash(state: FarmState, cashCents: number): FarmState {
  const reductionCents = state.finance.cashCents - cashCents;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test cash adjustment',
    [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: reductionCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: reductionCents },
    ],
  );
  return {
    ...state,
    finance: { ...state.finance, cashCents },
    ledger,
  };
}

/** A tick-consistent clock for a crop-year day, morning phase. */
function clockForDay(day: number) {
  return clockAtTick((day - 1) * PHASES_PER_DAY);
}

/** Tops cash up through the ledger so postings preserve the balance. */
function addCash(state: FarmState, cents: number): FarmState {
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test cash top-up',
    [
      { accountId: 'cash', direction: 'debit', amountCents: cents },
      { accountId: 'utilities', direction: 'credit', amountCents: cents },
    ],
  );
  return {
    ...state,
    finance: { ...state.finance, cashCents: state.finance.cashCents + cents },
    ledger,
  };
}

describe('emergency micro-loan state', () => {
  test('records the drawn principal and refuses a second draw', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const loan = (drawn.state.finance.termLoans ?? []).find(
      (candidate) => candidate.id === drawn.loanId,
    );
    expect(loan?.principalCents).toBe(100_000);
    expect(loan?.balanceCents).toBe(100_000);
    expect(loan?.dueYearIndex).toBe(drawn.dueYearIndex);
    expect(loan?.dueDay).toBe(drawn.dueDay);

    expect(() =>
      requestEmergencyMicro(drawn.state, 50_000, drawn.state.clock),
    ).toThrow(/already open/);

    const result = requireTool('request_emergency_micro').invoke(drawn.state, {
      amountCents: 50_000,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    const data = result.data as Record<string, unknown>;
    expect(data['reason']).toBe('OPEN_EMERGENCY_LOAN');
    expect(data['loanId']).toBe(drawn.loanId);
    expect(data['balanceCents']).toBe(100_000);
    expect(data['enablingTool']).toBe('repay_term_loan');
    expect(result.state.finance.termLoans).toHaveLength(1);
  });

  test('a stale sequence counter cannot reuse a repaid loan id', () => {
    const base = buildStartingState(catalog);
    const stamped: FarmState = {
      ...base,
      programsState: {
        applications: base.programsState?.applications ?? [],
        funds: {
          ...(base.programsState?.funds ?? {}),
          emergency_micro_seq: 0,
          'term_loan_repaid:EMERG-MICRO-0-1-1': 100_000,
        },
      },
    };
    const drawn = requestEmergencyMicro(stamped, 100_000, stamped.clock);
    expect(drawn.loanId).toBe('EMERG-MICRO-0-1-2');
  });

  test('repays in full, closes the id and stamps a receipt', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const cashBefore = drawn.state.finance.cashCents;
    const repaid = repayTermLoan(drawn.state, drawn.loanId);
    // A repayment inside the first ten-day period settles the flat 8% charge
    // before principal, so the interest-free window is closed.
    expect(repaid.paidCents).toBe(108_000);
    expect(repaid.interestPortionCents).toBe(8_000);
    expect(repaid.principalPortionCents).toBe(100_000);
    expect(repaid.remainingCents).toBe(0);
    expect(repaid.closed).toBe(true);
    expect(repaid.state.finance.termLoans ?? []).toHaveLength(0);
    expect(repaid.state.finance.cashCents).toBe(cashBefore - 108_000);
    expect(
      repaid.state.programsState?.funds?.[`term_loan_repaid:${drawn.loanId}`],
    ).toBe(108_000);

    const again = requireTool('repay_term_loan').invoke(repaid.state, {
      loanId: drawn.loanId,
    });
    expect(again.code).toBe('ALREADY_CLOSED');
    const data = again.data as Record<string, unknown>;
    expect(data['paidCents']).toBe(108_000);
    expect(again.state).toBe(repaid.state);
  });

  test('a partial repayment keeps the loan open with the balance reduced', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const repaid = repayTermLoan(drawn.state, drawn.loanId, 30_000);
    expect(repaid.closed).toBe(false);
    expect(repaid.interestPortionCents).toBe(8_000);
    expect(repaid.remainingCents).toBe(78_000);
    expect(repaid.principalPortionCents).toBe(22_000);
    const loan = (repaid.state.finance.termLoans ?? []).find(
      (candidate) => candidate.id === drawn.loanId,
    );
    expect(loan?.balanceCents).toBe(78_000);
    expect(loan?.principalCents).toBe(78_000);
    // The period charge was settled by the first payment, so a second payment
    // inside the same period does not charge it again.
    const second = repayTermLoan(repaid.state, drawn.loanId);
    expect(second.paidCents).toBe(78_000);
    expect(second.interestPortionCents).toBe(0);
  });

  test('refuses a repayment the farm cannot fund and leaves debt unchanged', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const broke = withCash(drawn.state, 0);
    expect(() => repayTermLoan(broke, drawn.loanId)).toThrow(
      /insufficient cash/,
    );
    const result = requireTool('repay_term_loan').invoke(broke, {
      loanId: drawn.loanId,
    });
    expect(result.code).toBe('INSUFFICIENT_FUNDS');
    const data = result.data as Record<string, unknown>;
    expect(data['shortfallCents']).toBe(108_000);
    expect(result.state.finance.termLoans).toHaveLength(1);
  });
});

describe('emergency micro-loan observation', () => {
  test('publishes terms, annual equivalent and the open loan', () => {
    expect(EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT).toBe(292);
    const base = buildStartingState(catalog);
    expect(buildObservation(base).finance.emergencyLoan).toBeUndefined();

    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const slice = buildObservation(drawn.state).finance.emergencyLoan;
    expect(slice).toBeDefined();
    expect(slice?.capCents).toBe(500_000);
    expect(slice?.periodRatePct).toBe(0.08);
    expect(slice?.periodDays).toBe(10);
    expect(slice?.annualEquivalentPct).toBe(292);
    expect(slice?.annualEquivalentBps).toBe(29_200);
    expect(slice?.openLoans).toHaveLength(1);
    const loan = slice?.openLoans[0];
    expect(loan?.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)).toBe(true);
    expect(loan?.principalCents).toBe(100_000);
    expect(loan?.accruedChargeCents).toBe(0);
    expect(loan?.dueDay).toBe(drawn.dueDay);
    expect(loan?.nextChargeCents).toBe(8_000);
    expect(loan?.defaulted).toBe(false);
  });

  test('publishes deduplicated due-soon reminders', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const nightAt = (day: number) => {
      const clock = { ...drawn.state.clock, day, phase: 'night' as const };
      return { clock, seed: 'reminder', inspectionProbability: 0 };
    };
    const seven = statusNoticesNight(drawn.state, nightAt(6));
    const reminder = seven.notices.filter(
      (notice) => notice.code === 'EMERGENCY_LOAN_DUE',
    );
    expect(reminder).toHaveLength(1);
    expect(reminder[0]?.id).toBe(`NOTICE-MICRO-DUE-7-${drawn.loanId}`);
    expect(reminder[0]?.message).toContain('due in 5 days');
    const again = statusNoticesNight(seven, nightAt(6));
    expect(
      again.notices.filter((notice) => notice.code === 'EMERGENCY_LOAN_DUE'),
    ).toHaveLength(1);
    const one = statusNoticesNight(again, nightAt(10));
    expect(
      one.notices.filter((notice) => notice.code === 'EMERGENCY_LOAN_DUE'),
    ).toHaveLength(2);
  });

  test('a missed due day publishes a default receipt', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const dueClock = {
      ...drawn.state.clock,
      yearIndex: drawn.dueYearIndex,
      day: drawn.dueDay,
    };
    const broke = withCash({ ...drawn.state, clock: dueClock }, 0);
    const unfunded: FarmState = {
      ...broke,
      finance: { ...broke.finance, operatingLineCents: 0, debtCents: 0 },
    };
    const defaulted = serviceDueTermLoans(unfunded, unfunded.clock);
    expect(defaulted.finance.defaultedLoanId).toBe(drawn.loanId);
    const slice = emergencyMicroCreditObservation(defaulted);
    expect(slice?.defaultReceipt?.loanId).toBe(drawn.loanId);
    expect(slice?.defaultReceipt?.outstandingCents).toBe(100_000);
    expect(slice?.defaultReceipt?.creditRating).toBe('C');
    expect(slice?.defaultReceipt?.enablingTool).toBe('get_insolvency_status');
    expect(slice?.openLoans[0]?.defaulted).toBe(true);
  });
});

describe('emergency micro-loan review regressions', () => {
  test('EM-05 refinance_loan refuses an emergency micro loan', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const refused = requireTool('refinance_loan').invoke(drawn.state, {
      loanId: drawn.loanId,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    const refusedData = refused.data as Record<string, unknown>;
    expect(refusedData['reason']).toBe('EMERGENCY_MICRO_NOT_REFINANCEABLE');
    expect(refusedData['enablingTool']).toBe('repay_term_loan');
    expect(refused.state).toBe(drawn.state);
    expect(refused.state.finance.termLoans ?? []).toHaveLength(1);

    // An ordinary term loan still refinances normally.
    const equipment = issueTermLoan(base, {
      id: 'EQUIP-REFI-SOURCE',
      balanceCents: 100_000,
      annualInterestBps: 800,
      dueYearIndex: base.clock.yearIndex + 1,
      dueDay: 1,
    });
    const rolled = requireTool('refinance_loan').invoke(equipment, {
      loanId: 'EQUIP-REFI-SOURCE',
    });
    expect(rolled.code).toBe('OK');
    const ids = (rolled.state.finance.termLoans ?? []).map((loan) => loan.id);
    expect(ids.some((id) => id.startsWith('EQUIP-REFI-SOURCE-refi-'))).toBe(
      true,
    );
  });

  test('EM-06 repaying inside the ten-day window settles the flat period charge', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const day9: FarmState = {
      ...drawn.state,
      clock: clockForDay(9),
    };
    const result = requireTool('repay_term_loan').invoke(day9, {
      loanId: drawn.loanId,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['paidCents']).toBe(108_000);
    expect(data['interestPortionCents']).toBe(8_000);
    expect(data['closed']).toBe(true);
    expect(result.state.finance.termLoans ?? []).toHaveLength(0);
  });

  test('EM-07 the row discloses the annual equivalent and a pending period charge', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const loan = (drawn.state.finance.termLoans ?? [])[0];
    expect(loan?.annualInterestBps).toBe(29_200);
    // The pending flat charge is the accrued liability while the period runs.
    expect(accruedLiabilitiesCents(drawn.state)).toBe(8_000);
    // The daily annual-rate accrual never adds a second charge on a micro loan.
    expect(accrueTermLoanInterest(drawn.state)).toBe(drawn.state);

    const status = requireTool('get_credit_status').invoke(drawn.state, {});
    const data = status.data as Record<string, unknown>;
    const termLoans = data['termLoans'] as Array<Record<string, unknown>>;
    expect(termLoans[0]?.['annualInterestBps']).toBe(29_200);
    expect(termLoans[0]?.['periodRatePct']).toBe(0.08);
    expect(termLoans[0]?.['periodDays']).toBe(10);
  });

  test('EM-08 creditRatePct reports the 292% annual equivalent, not 2.92%', () => {
    expect(creditRatePct('emergency_micro', 'B', 8)).toBe(292);
    expect(creditRateBps('emergency_micro', 'B', 8)).toBe(29_200);
    const base = buildStartingState(catalog);
    const result = requireTool('get_credit_status').invoke(base, {
      whatIf: true,
      product: 'emergency_micro',
    });
    expect(result.code).toBe('OK');
    const hypothetical = (result.data as Record<string, unknown>)[
      'hypothetical'
    ] as Record<string, unknown>;
    expect(hypothetical['rateBps']).toBe(29_200);
  });

  test('EM-10 a solvent, loan-free farm reads the emergency terms', () => {
    const base = buildStartingState(catalog);
    const result = requireTool('get_credit_status').invoke(base, {});
    expect(result.code).toBe('OK');
    expect(result.state).toBe(base);
    const terms = (result.data as Record<string, unknown>)[
      'emergencyMicroTerms'
    ] as Record<string, unknown>;
    expect(terms['capCents']).toBe(500_000);
    expect(terms['periodRatePct']).toBe(0.08);
    expect(terms['periodDays']).toBe(10);
    expect(terms['annualEquivalentBps']).toBe(29_200);
    expect(terms['distressGating']).toBe(true);
  });

  test('EM-11 a loan default records a loan-default reputation reason', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const dueClock = {
      ...drawn.state.clock,
      yearIndex: drawn.dueYearIndex,
      day: drawn.dueDay,
    };
    const broke = withCash({ ...drawn.state, clock: dueClock }, 0);
    const unfunded: FarmState = {
      ...broke,
      finance: { ...broke.finance, operatingLineCents: 0, debtCents: 0 },
    };
    const defaulted = serviceDueTermLoans(unfunded, unfunded.clock);
    const lender = defaulted.reputation?.counterparties['lender'];
    const events = lender?.events ?? [];
    expect(events.some((event) => event.reason === 'loan defaulted')).toBe(
      true,
    );
  });

  test('EM-12 the draw response publishes the engine per-period charge', () => {
    const base = buildStartingState(catalog);
    const distressed: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: -1_000 },
    };
    const result = requireTool('request_emergency_micro').invoke(distressed, {
      amountCents: 123_457,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['interestChargedPerPeriodCents']).toBe(
      Math.round(123_457 * 0.08),
    );
  });

  test('EM-09 a defaulted micro loan is curable through repay_term_loan', async () => {
    const run = await createRun({ seed: 'emergency-micro-cure' });
    const drawn = requestEmergencyMicro(run.state, 100_000, run.state.clock);
    const dueClock = clockForDay(drawn.dueDay);
    const broke = withCash({ ...drawn.state, clock: dueClock }, 0);
    const unfunded: FarmState = {
      ...broke,
      finance: { ...broke.finance, operatingLineCents: 0, debtCents: 0 },
    };
    const defaulted = serviceDueTermLoans(unfunded, unfunded.clock);
    expect(defaulted.finance.defaultedLoanId).toBe(drawn.loanId);
    const funded = addCash(defaulted, 200_000);
    const session = createSession({ ...run, state: funded });

    // A non-cure mutation stays blocked under the terminal contract.
    const blocked = await invokeTool(session, 'plant_field', {});
    expect(blocked.ok).toBe(false);

    const cure = await invokeTool(session, 'repay_term_loan', {
      loanId: drawn.loanId,
    });
    expect(cure.ok).toBe(true);
    expect((cure.data as Record<string, unknown>)['clearedDefault']).toBe(true);
    expect(session.run.state.finance.defaultedLoanId).toBeUndefined();
    expect(session.run.state.finance.termLoans ?? []).toHaveLength(0);
  });
});
