/** Emergency micro-loan structured state, second-draw guard, repayment and observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT,
  EMERGENCY_MICRO_LOAN_PREFIX,
  emergencyMicroCreditObservation,
} from '../../../src/farmbench/engine/credit.ts';
import { statusNoticesNight } from '../../../src/farmbench/engine/finance/compliance-night.ts';
import {
  repayTermLoan,
  requestEmergencyMicro,
  serviceDueTermLoans,
} from '../../../src/farmbench/engine/finance.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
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
    expect(repaid.paidCents).toBe(100_000);
    expect(repaid.remainingCents).toBe(0);
    expect(repaid.closed).toBe(true);
    expect(repaid.state.finance.termLoans ?? []).toHaveLength(0);
    expect(repaid.state.finance.cashCents).toBe(cashBefore - 100_000);
    expect(
      repaid.state.programsState?.funds?.[`term_loan_repaid:${drawn.loanId}`],
    ).toBe(100_000);

    const again = requireTool('repay_term_loan').invoke(repaid.state, {
      loanId: drawn.loanId,
    });
    expect(again.code).toBe('ALREADY_CLOSED');
    const data = again.data as Record<string, unknown>;
    expect(data['paidCents']).toBe(100_000);
    expect(again.state).toBe(repaid.state);
  });

  test('a partial repayment keeps the loan open with the balance reduced', () => {
    const base = buildStartingState(catalog);
    const drawn = requestEmergencyMicro(base, 100_000, base.clock);
    const repaid = repayTermLoan(drawn.state, drawn.loanId, 30_000);
    expect(repaid.closed).toBe(false);
    expect(repaid.remainingCents).toBe(70_000);
    expect(repaid.principalPortionCents).toBe(30_000);
    const loan = (repaid.state.finance.termLoans ?? []).find(
      (candidate) => candidate.id === drawn.loanId,
    );
    expect(loan?.balanceCents).toBe(70_000);
    expect(loan?.principalCents).toBe(70_000);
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
    expect(data['shortfallCents']).toBe(100_000);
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
