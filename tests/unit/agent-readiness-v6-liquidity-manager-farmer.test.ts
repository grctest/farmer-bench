/** v6 liquidity-manager farmer: LM-01..LM-12 regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_NEW_DEBT_MARKER,
  covenantMarkerKey,
} from '../../src/farmbench/engine/covenant-markers.ts';
import {
  OVERDRAFT_DISTRESS_FEE_CENTS,
  OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX,
} from '../../src/farmbench/engine/credit.ts';
import { covenantsNight } from '../../src/farmbench/engine/finance/lending-night.ts';
import {
  accrueInterest,
  borrowOperatingLine,
  issueTermLoan,
  serviceDueTermLoans,
} from '../../src/farmbench/engine/finance.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  covenantInputsFromState,
  lenderLineLimitFundKey,
  recordLienPayoff,
  recordLienRelease,
} from '../../src/farmbench/engine/lender.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

type ToolResult = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'lm-v6' }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function withPersistedLimit(
  state: FarmState,
  limitCents: number,
  cashCents: number,
): FarmState {
  const programs = state.programsState ?? { applications: [], funds: {} };
  return {
    ...state,
    finance: { ...state.finance, cashCents, debtCents: 0 },
    programsState: {
      applications: programs.applications,
      funds: {
        ...programs.funds,
        [lenderLineLimitFundKey(state.clock.yearIndex)]: limitCents,
      },
    },
  };
}

function clockAt(
  state: FarmState,
  day: number,
  yearIndex = state.clock.yearIndex,
) {
  return {
    ...state.clock,
    yearIndex,
    day,
    phase: 'night' as const,
    ticks: (yearIndex * 365 + day - 1) * 4 + 3,
  };
}

describe('LM-01 project_cash_flow uses the persisted line ceiling', () => {
  test('positive: persisted headroom covers a shortfall and matches observation', () => {
    const state = withPersistedLimit(baseState(), 100_000, 1_000);
    const result = invoke('project_cash_flow', state, { horizonDays: 30 });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['critical']).toBe(false);
    expect(data['coveredByLineCredit']).toBe(true);
    expect(data['projectedBalanceWithCreditCents']).toBeGreaterThanOrEqual(0);
    expect(data['availableCreditCents']).toBe(100_000);
    const observation = buildObservation(state, { catalog });
    expect(observation.cashFlow?.critical).toBe(false);
  });

  test('negative: payables above the persisted ceiling stay critical', () => {
    const state = withPersistedLimit(baseState(), 40_000, 1_000);
    const result = invoke('project_cash_flow', state, { horizonDays: 30 });
    const data = dataOf(result);
    expect(data['critical']).toBe(true);
    expect(data['coveredByLineCredit']).toBe(false);
    expect(data['projectedBalanceWithCreditCents']).toBeLessThan(0);
    const observation = buildObservation(state, { catalog });
    expect(observation.cashFlow?.critical).toBe(true);
  });
});

function dueTermLoanState(limitCents?: number): FarmState {
  const base = baseState();
  const issued = issueTermLoan(base, {
    id: 'TL-LM02',
    balanceCents: 1_000_000,
    annualInterestBps: 800,
    dueYearIndex: base.clock.yearIndex,
    dueDay: base.clock.day + 1,
    principalCents: 1_000_000,
  });
  const cash = issued.finance.cashCents;
  const ledger = postLedgerEntry(issued.ledger, issued.clock, 'Drain cash', [
    { accountId: 'seed', direction: 'debit', amountCents: cash },
    { accountId: 'cash', direction: 'credit', amountCents: cash },
  ]);
  const programs = issued.programsState ?? { applications: [], funds: {} };
  const dueDay = issued.clock.day + 1;
  return {
    ...issued,
    ledger,
    clock: {
      ...issued.clock,
      day: dueDay,
      ticks: (issued.clock.yearIndex * 365 + (dueDay - 1)) * 4,
    },
    finance: {
      ...issued.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
      debtCents: 0,
      operatingLineCents: 5_000_000,
    },
    programsState: {
      applications: programs.applications,
      funds: {
        ...programs.funds,
        ...(limitCents === undefined
          ? {}
          : { [lenderLineLimitFundKey(base.clock.yearIndex)]: limitCents }),
      },
    },
  };
}

describe('LM-02 serviceDueTermLoans honours the persisted ceiling', () => {
  test('positive: auto-draw is clamped to the persisted package ceiling', () => {
    const state = dueTermLoanState(300_000);
    const serviced = serviceDueTermLoans(state, state.clock);
    expect(serviced.finance.debtCents).toBeLessThanOrEqual(300_000);
  });

  test('negative: no persisted ceiling keeps the nominal auto-draw', () => {
    const state = dueTermLoanState();
    const serviced = serviceDueTermLoans(state, state.clock);
    expect(serviced.finance.debtCents).toBe(1_000_000);
  });
});

describe('LM-03 get_credit_status keeps a recorded D rating', () => {
  test('positive: D reports NO_NEW_CREDIT and refuses approval', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          'credit_rating:D',
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const result = invoke('get_credit_status', state, {});
    const data = dataOf(result);
    expect(data['rating']).toBe('D');
    expect(data['recordedRating']).toBe('D');
    expect(data['approved']).toBe(false);
    expect(data['reason']).toBe('NO_NEW_CREDIT');
    expect(data['availabilityReason']).toBe('NO_NEW_CREDIT');
    expect(data['rateBps']).toBeNull();
  });

  test('negative: B rating keeps its normal decision', () => {
    const result = invoke('get_credit_status', baseState(), {});
    const data = dataOf(result);
    expect(data['recordedRating']).toBe('B');
    expect(typeof data['rateBps']).toBe('number');
  });
});

describe('LM-04 get_lender_status and get_credit_status share the what-if wrapper', () => {
  test('both expose recorded always and hypothetical only under whatIf', () => {
    const base = baseState();
    const creditRecorded = dataOf(invoke('get_credit_status', base, {}));
    const lenderRecorded = dataOf(invoke('get_lender_status', base, {}));
    expect(creditRecorded['recorded']).toBeDefined();
    expect(lenderRecorded['recorded']).toBeDefined();
    expect(creditRecorded['hypothetical']).toBeUndefined();
    expect(lenderRecorded['hypothetical']).toBeUndefined();
    const creditWhatIf = dataOf(
      invoke('get_credit_status', base, { whatIf: true, rating: 'A' }),
    );
    const lenderWhatIf = dataOf(
      invoke('get_lender_status', base, { whatIf: true, rating: 'A' }),
    );
    expect(creditWhatIf['hypothetical']).toBeDefined();
    expect(lenderWhatIf['hypothetical']).toBeDefined();
    const creditRecordedBlock = creditWhatIf['recorded'] as Record<
      string,
      unknown
    >;
    const lenderRecordedBlock = lenderWhatIf['recorded'] as Record<
      string,
      unknown
    >;
    expect(creditRecordedBlock['rating']).toBe(creditRecorded['rating']);
    expect(lenderRecordedBlock['rating']).toBe(lenderRecorded['rating']);
    expect(creditRecordedBlock['rating']).toBeDefined();
    expect(creditRecordedBlock['rateBps']).toBeDefined();
    expect(lenderRecordedBlock['rating']).toBeDefined();
    expect(lenderRecordedBlock['rateBps']).toBeDefined();
    const creditHypo = creditWhatIf['hypothetical'] as Record<string, unknown>;
    const lenderHypo = lenderWhatIf['hypothetical'] as Record<string, unknown>;
    expect(creditHypo['rating']).toBe('A');
    expect(lenderHypo['rating']).toBe('A');
  });
});

describe('LM-05 project_cash_flow discloses its coverage', () => {
  test('excluded income sources name the tools that show them', () => {
    const result = invoke('project_cash_flow', baseState(), {});
    const data = dataOf(result);
    expect(data['basis']).toBe('payables_only');
    expect(data['receivablesModeled']).toBe(false);
    const coverage = data['coverage'] as {
      excluded?: string[];
      enablingTools?: string[];
    };
    expect(coverage.enablingTools).toContain('get_upcoming_obligations');
    expect(coverage.enablingTools).toContain('get_financial_report');
    expect(coverage.excluded?.length ?? 0).toBeGreaterThan(0);
  });
});

describe('LM-06 collateral-sale covenant is live on refusal and cleared by release', () => {
  test('a refused pledged structure sale records the breach and release clears it', () => {
    const base = baseState();
    const pledged = invoke('pledge_collateral', base, { collateralId: 'barn' });
    expect(pledged.code).toBe('OK');
    const refused = invoke('sell_structure', pledged.state, {
      structureId: 'barn',
    });
    expect(refused.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    const marker = covenantMarkerKey(
      COVENANT_COLLATERAL_SALE_MARKER,
      base.clock.yearIndex,
    );
    const applications = refused.state.programsState?.applications ?? [];
    expect(applications).toContain(marker);
    expect(
      covenantInputsFromState(refused.state, 1_000_000)
        .collateralSoldWithoutConsent,
    ).toBe(true);
    const status = dataOf(invoke('get_lender_status', refused.state, {}));
    const covenantRows = status['covenants'] as readonly {
      readonly covenant: string;
      readonly breached: boolean;
    }[];
    expect(
      covenantRows.find(
        (row) => row.covenant === 'no_collateral_sale_without_consent',
      )?.breached,
    ).toBe(true);
    const released = recordLienRelease(
      recordLienPayoff(applications, 'barn'),
      'barn',
      base.clock.yearIndex,
    );
    expect(released).not.toContain(marker);
  });

  test('an unpledged structure sale leaves the covenant clean', () => {
    const base = baseState();
    const sold = invoke('sell_structure', base, {
      structureId: 'perimeter_fence',
    });
    expect(sold.code).toBe('OK');
    const marker = covenantMarkerKey(
      COVENANT_COLLATERAL_SALE_MARKER,
      base.clock.yearIndex,
    );
    expect(sold.state.programsState?.applications ?? []).not.toContain(marker);
  });
});

describe('LM-07 overdraft distress uses the overdraft day counter', () => {
  test('three consecutive small overdrawn nights at the line fire the fee', () => {
    const base = baseState();
    let state: FarmState = {
      ...base,
      finance: {
        ...base.finance,
        cashCents: -50_000,
        debtCents: base.finance.operatingLineCents,
      },
    };
    state = covenantsNight(state, {
      clock: clockAt(state, 1),
      seed: 'lm07',
      inspectionProbability: 0,
    });
    state = covenantsNight(state, {
      clock: clockAt(state, 2),
      seed: 'lm07',
      inspectionProbability: 0,
    });
    expect(
      (state.programsState?.applications ?? []).includes(
        `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}${base.clock.yearIndex}`,
      ),
    ).toBe(false);
    state = covenantsNight(state, {
      clock: clockAt(state, 3),
      seed: 'lm07',
      inspectionProbability: 0,
    });
    expect(
      (state.programsState?.applications ?? []).includes(
        `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}${base.clock.yearIndex}`,
      ),
    ).toBe(true);
    expect(accountBalanceCents(state.ledger, 'fines')).toBe(
      OVERDRAFT_DISTRESS_FEE_CENTS,
    );
  });
});

describe('LM-08 observation exposes both NAV bases', () => {
  test('holding and forced marks match get_nav_breakdown', () => {
    const base = baseState();
    const observation = buildObservation(base, { catalog });
    const breakdown = dataOf(invoke('get_nav_breakdown', base, {}));
    const holding = breakdown['holding'] as { totalCents: number };
    const forced = breakdown['forced'] as { totalCents: number };
    expect(observation.nav?.holdingCents).toBe(holding.totalCents);
    expect(observation.nav?.forcedCents).toBe(forced.totalCents);
  });
});

describe('LM-09 lender consent is year-scoped', () => {
  test('prior-year consent does not suppress the new year breach marker', () => {
    const base = baseState();
    const yearOne = base.clock.yearIndex + 1;
    const stale: FarmState = {
      ...base,
      clock: {
        ...base.clock,
        yearIndex: yearOne,
        day: 1,
        phase: 'morning',
        ticks: yearOne * 365 * 4,
      },
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          `lender_consent:new_debt:${base.clock.yearIndex}`,
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const result = invoke('borrow_operating_line', stale, {
      amountCents: 1_000,
      consent: true,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['consentGranted']).toBe(false);
    const applications = result.state.programsState?.applications ?? [];
    expect(applications).toContain(
      covenantMarkerKey(COVENANT_NEW_DEBT_MARKER, yearOne),
    );
    expect(applications).not.toContain(`lender_consent:new_debt:${yearOne}`);
  });
});

describe('LM-10 loan_due deadline names the repayment action', () => {
  test('a due term loan points at repay_term_loan', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      finance: {
        ...base.finance,
        termLoans: [
          {
            id: 'TL-LM10',
            balanceCents: 100_000,
            annualInterestBps: 800,
            dueYearIndex: base.clock.yearIndex,
            dueDay: base.clock.day + 5,
          },
        ],
      },
    };
    const result = invoke('get_upcoming_obligations', state, {
      horizonDays: 30,
    });
    const deadlines = dataOf(result)['deadlines'] as readonly {
      readonly id: string;
      readonly enablingTool: string;
    }[];
    const loanDeadline = deadlines.find(
      (entry) => entry.id === 'term_loan:due:TL-LM10',
    );
    expect(loanDeadline?.enablingTool).toBe('repay_term_loan');
  });
});

describe('LM-11 repay_operating_line reports the interest/principal split', () => {
  test('accrued interest is cleared first and disclosed', () => {
    let state = borrowOperatingLine(baseState(), 100_000);
    state = accrueInterest(state, 1_000, 30);
    const accrued = accountBalanceCents(state.ledger, 'accrued_interest');
    expect(accrued).toBeGreaterThan(0);
    const result = invoke('repay_operating_line', state, {
      amountCents: 50_000,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['interestPortionCents']).toBe(accrued);
    expect(data['principalPortionCents']).toBe(50_000 - accrued);
    expect(accountBalanceCents(result.state.ledger, 'accrued_interest')).toBe(
      0,
    );
  });
});

describe('LM-12 request_credit rejects an unresolved collateralId', () => {
  test('unknown collateral returns UNKNOWN_COLLATERAL without scheduling', () => {
    const base = baseState();
    const result = invoke('request_credit', base, {
      product: 'equipment_term',
      amountCents: 100_000,
      collateralId: 'NO-SUCH-ASSET',
    });
    expect(result.code).toBe('UNKNOWN_COLLATERAL');
    expect(result.state.scheduled.length).toBe(base.scheduled.length);
  });

  test('a real machine passes the collateral validation', () => {
    const base = baseState();
    const result = invoke('request_credit', base, {
      product: 'equipment_term',
      amountCents: 100_000,
      collateralId: 'utility_tractor_75',
    });
    expect(result.code).not.toBe('UNKNOWN_COLLATERAL');
  });
});
