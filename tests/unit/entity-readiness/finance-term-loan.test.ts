/**
 * Entity-readiness regressions for the term-loan findings TL-07 .. TL-18
 * (prompt_results/entity-readiness/finance/term-loan).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CALIBRATED_LENDERS } from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  CREDIT_DISBURSEMENT_KIND,
  CREDIT_RATING_PREFIX,
  creditDisbursementRateKey,
  creditRateBps,
  DEFAULT_PRIME_PCT,
  quotedCreditRateBps,
} from '../../../src/farmbench/engine/credit.ts';
import { covenantsNight } from '../../../src/farmbench/engine/finance/lending-night.ts';
import {
  accrueTermLoanInterest,
  issueTermLoan,
  repayTermLoan,
  requestEmergencyMicro,
  serviceDueTermLoans,
  settleDueCreditDisbursements,
} from '../../../src/farmbench/engine/finance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  adjustReputation,
  createReputationState,
  LENDER_REPUTATION_KEY,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  accruedLiabilitiesCents,
  terminalSettlementPayout,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const SEED = 'term-loan-entity-readiness';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function atDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex: 0,
      day,
      ticks: (day - 1) * 4,
      phase: 'morning',
    },
  };
}

function firstMachineId(state: FarmState): string {
  const machine = state.machinery?.machines?.[0];
  if (machine === undefined) throw new Error('starting state has no machine');
  return machine.machineId;
}

describe('TL-07 term loans amortise on a monthly schedule', () => {
  test('a 5-year equipment term carries 60 monthly instalments and pays them down', () => {
    let state = issueTermLoan(base(), {
      id: 'CREDIT-equipment_term-TEST-1',
      balanceCents: 1_000_000,
      principalCents: 1_000_000,
      annualInterestBps: 1200,
      dueYearIndex: 5,
      dueDay: 1,
    });
    const loan = state.finance.termLoans?.[0];
    expect(loan).toBeDefined();
    expect(loan?.remainingInstallments).toBe(60);
    expect(loan?.installmentCents).toBeGreaterThan(0);
    expect(loan?.nextInstallmentDay).toBe(31);

    for (let month = 0; month < 12; month += 1) {
      const absolute = 31 + month * 30;
      const yearIndex = Math.floor((absolute - 1) / 365);
      const day = absolute - yearIndex * 365;
      const clock = {
        ...state.clock,
        yearIndex,
        day,
        ticks: yearIndex * 1460 + (day - 1) * 4,
        phase: 'night' as const,
      };
      state = accrueTermLoanInterest(state, clock);
      state = serviceDueTermLoans(state, clock);
    }
    const after = state.finance.termLoans?.[0];
    expect(after).toBeDefined();
    expect(after?.remainingInstallments).toBe(48);
    expect(after?.balanceCents).toBeLessThan(1_000_000);
    expect(after?.nextInstallmentYearIndex).toBe(1);
    expect(after?.nextInstallmentDay).toBe(26);
  });

  test('a missed instalment defaults once and does not compound', () => {
    let state = issueTermLoan(base(), {
      id: 'CREDIT-equipment_term-TEST-2',
      balanceCents: 1_000_000,
      principalCents: 1_000_000,
      annualInterestBps: 1200,
      dueYearIndex: 5,
      dueDay: 1,
    });
    state = {
      ...state,
      finance: {
        ...state.finance,
        cashCents: 0,
        debtCents: state.finance.operatingLineCents,
      },
    };
    const clock = {
      ...state.clock,
      day: 31,
      ticks: 30 * 4,
      phase: 'night' as const,
    };
    const once = serviceDueTermLoans(state, clock);
    expect(once.finance.defaultedLoanId).toBe('CREDIT-equipment_term-TEST-2');
    const ratingAfterOne = (once.programsState?.applications ?? []).filter(
      (entry) => entry.startsWith(CREDIT_RATING_PREFIX),
    );
    const twice = serviceDueTermLoans(once, clock);
    const ratingAfterTwo = (twice.programsState?.applications ?? []).filter(
      (entry) => entry.startsWith(CREDIT_RATING_PREFIX),
    );
    expect(ratingAfterTwo).toEqual(ratingAfterOne);
    expect(
      twice.programsState?.funds?.[
        'term_loan_default_settled:CREDIT-equipment_term-TEST-2'
      ],
    ).toBe(1);
  });

  test('an emergency micro-loan keeps its single 10-day maturity', () => {
    const requested = requestEmergencyMicro(
      {
        ...base(),
        finance: { ...base().finance, cashCents: -1 },
      },
      100_000,
    );
    const loan = requested.state.finance.termLoans?.[0];
    expect(loan).toBeDefined();
    expect(loan?.installmentCents).toBeUndefined();
    expect(loan?.remainingInstallments).toBeUndefined();
    expect(requested.dueDay).toBe(11);
  });
});

describe('TL-08 covenant pass runs for a term-loan-only farm', () => {
  test('the day-306 covenant check applies to term debt', () => {
    const state = issueTermLoan(base(), {
      id: 'CREDIT-equipment_term-CT-1',
      balanceCents: 1_000_000,
      principalCents: 1_000_000,
      annualInterestBps: 1200,
      dueYearIndex: 5,
      dueDay: 1,
    });
    const clock = {
      ...state.clock,
      yearIndex: 0,
      day: 306,
      ticks: 305 * 4 + 3,
      phase: 'night' as const,
    };
    const next = covenantsNight(state, {
      clock,
      seed: 'term-loan-covenant',
      inspectionProbability: 0,
    });
    expect(next.programsState?.applications ?? []).toContain(
      'covenant_breach_open:0:insurance_maintained',
    );
  });
});

describe('TL-09 equipment terms require collateral', () => {
  test('a request without collateral is refused without mutating state', () => {
    const state = atDay(base(), 1);
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = dataOf(result);
    expect(data['reason']).toBe('COLLATERAL_REQUIRED');
    expect(data['enablingTool']).toBe('record_collateral_pledge');
    expect(result.state).toBe(state);
  });

  test('a request with a valid machine collateral approves and records a pending pledge', () => {
    const state = atDay(base(), 1);
    const machineId = firstMachineId(state);
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
      collateralId: machineId,
    });
    expect(result.code).toBe('OK');
    expect(result.state.programsState?.applications ?? []).toContain(
      `collateral_pledge_pending:${dataOf(result)['scheduledId']}:${machineId}`,
    );
  });
});

describe('TL-10 the commercial underwriting screen denies a commercial term', () => {
  test('a debt-to-asset farm is refused before approval', () => {
    const state = atDay(
      {
        ...base(),
        finance: {
          ...base().finance,
          cashCents: 0,
          debtCents: 900_000_000,
        },
      },
      1,
    );
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
      collateralId: firstMachineId(base()),
    });
    expect(result.code).toBe('CREDIT_DENIED');
    expect(String(dataOf(result)['reason'])).toContain('COMMERCIAL_DENIAL:');
  });
});

describe('TL-11 and TL-17 pricing', () => {
  test('equipment rates sit inside the calibrated band and differ by rating', () => {
    const band = CALIBRATED_LENDERS.equipmentTerm;
    const a = creditRateBps('equipment_term', 'A', DEFAULT_PRIME_PCT);
    const b = creditRateBps('equipment_term', 'B', DEFAULT_PRIME_PCT);
    const c = creditRateBps('equipment_term', 'C', DEFAULT_PRIME_PCT);
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
    for (const rate of [a, b, c]) {
      expect(rate).toBeGreaterThanOrEqual(Math.round(band.minRatePct * 100));
      expect(rate).toBeLessThanOrEqual(Math.round(band.maxRatePct * 100));
    }
  });

  test('quoted rate applies the persisted standing factor', () => {
    const state = adjustReputation(
      base(),
      LENDER_REPUTATION_KEY,
      -20,
      'credit denial',
      base().clock,
    );
    const quoted = quotedCreditRateBps(state, 'equipment_term', 'B');
    expect(quoted).toBe(
      Math.round(
        creditRateBps('equipment_term', 'B', DEFAULT_PRIME_PCT) *
          (2 - 0.9 - 30 / 500),
      ),
    );
  });

  test('get_credit_status quote matches the charged standing-adjusted rate', () => {
    const state = adjustReputation(
      base(),
      LENDER_REPUTATION_KEY,
      -20,
      'credit denial',
      base().clock,
    );
    const status = invoke('get_credit_status', state, {
      whatIf: true,
      product: 'equipment_term',
      rating: 'B',
    });
    expect(dataOf(status)['rateBps']).toBe(
      quotedCreditRateBps(state, 'equipment_term', 'B'),
    );
  });
});

describe('TL-12 observation exposes term loans', () => {
  test('a term loan appears in the lender block and finance readout', () => {
    const state = issueTermLoan(base(), {
      id: 'CREDIT-equipment_term-OBS-1',
      balanceCents: 500_000,
      principalCents: 500_000,
      annualInterestBps: 1200,
      dueYearIndex: 1,
      dueDay: 60,
    });
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.lender).toBeDefined();
    expect(observation.finance.termLoanBalanceCents).toBe(500_000);
    expect(observation.finance.termLoanNextDue?.loanId).toBe(
      'CREDIT-equipment_term-OBS-1',
    );
    expect(observation.finance.termLoanNextDue?.dueDay).toBe(31);
  });
});

describe('TL-13 terminal settlement does not double-count capitalized interest', () => {
  test('accrued liabilities exclude interest already posted to the balance', () => {
    const state = issueTermLoan(base(), {
      id: 'TL-13',
      balanceCents: 100_000,
      annualInterestBps: 1200,
      dueYearIndex: 1,
      dueDay: 100,
    });
    expect(accruedLiabilitiesCents(state)).toBe(0);
    const settlement = terminalSettlementPayout(state, undefined, 365);
    expect(settlement.accruedLiabilitiesCents).toBe(0);
  });
});

describe('TL-14 a second defaulted loan cannot be refinanced', () => {
  test('refinance refuses a loan marked default-settled', () => {
    const state: FarmState = {
      ...base(),
      finance: {
        ...base().finance,
        defaultedLoanId: 'TL-A',
        termLoans: [
          {
            id: 'TL-A',
            balanceCents: 100_000,
            annualInterestBps: 1200,
            dueYearIndex: 2,
            dueDay: 10,
          },
          {
            id: 'TL-B',
            balanceCents: 100_000,
            annualInterestBps: 1200,
            dueYearIndex: 2,
            dueDay: 10,
          },
        ],
      },
      programsState: {
        applications: [],
        funds: { 'term_loan_default_settled:TL-B': 1 },
      },
    };
    const result = invoke('refinance_loan', state, { loanId: 'TL-B' });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('TL-15 credit-product loans persist principalCents', () => {
  test('settlement records principal and a repayment splits interest', () => {
    const scheduledId = 'CRD-0-2-1';
    const state: FarmState = {
      ...atDay(base(), 2),
      scheduled: [
        {
          id: scheduledId,
          kind: CREDIT_DISBURSEMENT_KIND,
          dueDay: 2,
          dueYearIndex: 0,
          amountCents: 100_000,
          productId: 'equipment_term',
        },
      ],
      programsState: {
        applications: [],
        funds: { [creditDisbursementRateKey(scheduledId)]: 1200 },
      },
    };
    const settled = settleDueCreditDisbursements(state, state.clock);
    const loan = settled.finance.termLoans?.[0];
    expect(loan?.principalCents).toBe(100_000);
    expect(loan).toBeDefined();
    let accrued = accrueTermLoanInterest(settled, {
      ...settled.clock,
      day: 3,
      ticks: 8,
      phase: 'night',
    });
    accrued = {
      ...accrued,
      finance: { ...accrued.finance, cashCents: 1_000_000 },
    };
    const repaid = repayTermLoan(accrued, loan?.id ?? '', undefined, {
      ...accrued.clock,
      day: 3,
      ticks: 9,
      phase: 'day',
    });
    expect(repaid.interestPortionCents).toBeGreaterThan(0);
    expect(repaid.principalPortionCents).toBe(100_000);
  });
});

describe('TL-16 COUNTERPARTY includes lender', () => {
  test('a fresh reputation graph pre-seeds the lender', () => {
    const graph = createReputationState();
    expect(graph.counterparties[LENDER_REPUTATION_KEY]?.score).toBe(50);
  });
});

describe('TL-18 whatIf status describes the requested product', () => {
  test('whatIf storage_facility reports its own availability and rate', () => {
    const state = base();
    const result = invoke('get_credit_status', state, {
      whatIf: true,
      product: 'storage_facility',
      rating: 'B',
    });
    const data = dataOf(result);
    expect(data['availabilityReason']).toBe('NEW_STORAGE_REQUIRED');
    expect(data['rateBps']).toBe(
      quotedCreditRateBps(state, 'storage_facility', 'B'),
    );
  });
});
