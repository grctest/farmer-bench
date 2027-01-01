/** Debt-spiral reporting gaps: commercial screen, term-loan underwriting, draw ceilings, covenant default, overdraft clock. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  borrowOperatingLine,
  serviceDueTermLoans,
} from '../../../src/farmbench/engine/finance.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  checkLenderCovenants,
  underwritingInputsFromState,
} from '../../../src/farmbench/engine/lender.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#debt spiral underwriting enforcement]]
const CONTEXT = { seed: 'debt-spiral-underwriting' } as const;

/** Invokes a registered tool by name. */
function invoke(
  state: FarmState,
  name: string,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing ${name}`);
  return tool.invoke(state, args, CONTEXT);
}

/** Reads a tool result body as a plain record. */
function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Drives cash through the ledger so Night postings preserve it. */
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
    { completedClock: clock, seed: 'debt-spiral-night' },
  );
}

describe('debt spiral underwriting enforcement', () => {
  test('a commercial denial screen refuses commercial products', async () => {
    const run = await createRun({ seed: 'debt-spiral-screen' });
    // Levered past the 0.7 debt-to-asset trigger; the operating line is not
    // drawn at all, so only the full balance sheet exposes the leverage.
    const levered: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, debtCents: 15_000_000 },
    };
    const denied = invoke(levered, 'request_credit', {
      product: 'equipment_term',
      amountCents: 500_000,
    });
    expect(denied.code).toBe('CREDIT_DENIED');
    const data = dataOf(denied);
    expect(data['reason']).toBe('COMMERCIAL_DENIAL: debt_to_asset_above_0_70');
    expect(data['commercialScreen']).toBe('debt_to_asset_above_0_70');
    expect(data['approved']).toBe(false);
    expect(data['enablingTool']).toBe('file_lender_package');
    expect(data['availabilityReason']).toBe(
      'COMMERCIAL_DENIAL: debt_to_asset_above_0_70',
    );

    const status = invoke(levered, 'get_credit_status', {});
    expect(status.code).toBe('OK');
    const statusData = dataOf(status);
    expect(statusData['commercialDenialScreen']).toBe(
      'debt_to_asset_above_0_70',
    );
    expect(statusData['approved']).toBe(false);
  });

  test('underwriting debt includes term loans and accrued interest', async () => {
    const run = await createRun({ seed: 'debt-spiral-term-debt' });
    const withTermLoan: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        debtCents: 0,
        termLoans: [
          {
            id: 'LOAN-TERM-1',
            balanceCents: 20_000_000,
            annualInterestBps: 600,
            dueYearIndex: 0,
            dueDay: 200,
          },
        ],
      },
    };
    const nav = computeNav(withTermLoan).total;
    const inputs = underwritingInputsFromState(withTermLoan, Math.max(0, nav));
    expect(inputs.debtToAsset).toBeGreaterThan(0.7);
    expect(inputs.dscr).toBeLessThan(1.15);

    const denied = invoke(withTermLoan, 'request_credit', {
      product: 'equipment_term',
      amountCents: 500_000,
    });
    expect(denied.code).toBe('CREDIT_DENIED');
    expect(dataOf(denied)['commercialScreen']).toBe('debt_to_asset_above_0_70');
  });

  test('term-loan servicing auto-draw respects the persisted lender limit', async () => {
    const run = await createRun({ seed: 'debt-spiral-service-cap' });
    // Seed the term loan on both the ledger and the loan list, then spend the
    // cash down to zero so servicing has to draw.
    let ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Seed loan',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 900_000 },
        { accountId: 'term_loan', direction: 'credit', amountCents: 900_000 },
      ],
    );
    const cashAfterLoan = accountBalanceCents(ledger, 'cash');
    ledger = postLedgerEntry(ledger, run.state.clock, 'Spend cash', [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: cashAfterLoan,
      },
      { accountId: 'cash', direction: 'credit', amountCents: cashAfterLoan },
    ]);
    const limited: FarmState = {
      ...run.state,
      ledger,
      programsState: {
        applications: run.state.programsState?.applications ?? [],
        funds: {
          ...(run.state.programsState?.funds ?? {}),
          'lender_line_limit:0:cents': 800_000,
        },
      },
      finance: {
        ...run.state.finance,
        cashCents: 0,
        debtCents: 0,
        termLoans: [
          {
            id: 'LOAN-DUE-1',
            balanceCents: 900_000,
            annualInterestBps: 0,
            dueYearIndex: 0,
            dueDay: 1,
          },
        ],
      },
    };
    const next = serviceDueTermLoans(limited, limited.clock);
    expect(next.finance.debtCents).toBe(800_000);
    expect(next.finance.defaultedLoanId).toBe('LOAN-DUE-1');
  });

  test('an uncured covenant default freezes the line and blocks draws', async () => {
    const run = await createRun({ seed: 'debt-spiral-covenant-default' });
    const borrowed = borrowOperatingLine(run.state, 50_000);
    const clock = {
      ...borrowed.clock,
      day: 314,
      phase: 'night' as const,
    };
    const state: FarmState = {
      ...borrowed,
      clock,
      programsState: {
        applications: [
          ...(borrowed.programsState?.applications ?? []),
          'covenant_breach_open:0:insurance_maintained',
          'covenant_waiver:0:insurance_maintained',
          'covenant_waiver:0',
          'lender_cure_by:0:313',
        ],
        funds: borrowed.programsState?.funds ?? {},
      },
    };
    const defaulted = checkLenderCovenants(
      state,
      clock,
      computeNav(state).total,
    );
    expect(
      (defaulted.programsState?.applications ?? []).includes(
        'covenant_default:0',
      ),
    ).toBe(true);
    expect(defaulted.finance.operatingLineCents).toBe(
      defaulted.finance.debtCents,
    );

    const refused = invoke(defaulted, 'borrow_operating_line', {
      amountCents: 1_000,
    });
    expect(refused.code).toBe('COVENANT_DEFAULT');
    expect(dataOf(refused)['enablingTool']).toBe('get_lender_status');
    expect(() => borrowOperatingLine(defaulted, 1_000)).toThrow(
      'covenant default',
    );
  });

  test('project_cash_flow counts only drawable credit under the persisted cap', async () => {
    const run = await createRun({ seed: 'debt-spiral-projection' });
    const state: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents: 1_000,
        debtCents: 50_000,
      },
      programsState: {
        applications: run.state.programsState?.applications ?? [],
        funds: {
          ...(run.state.programsState?.funds ?? {}),
          'lender_line_limit:0:cents': 100_000,
        },
      },
    };
    const result = invoke(state, 'project_cash_flow', { horizonDays: 30 });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['availableCreditCents']).toBe(50_000);
    expect(data['coveredByLineCredit']).toBe(false);
  });

  test('any overdraft counts toward the distress fee clock', async () => {
    const run = await createRun({ seed: 'debt-spiral-overdraft-clock' });
    const drawn = borrowOperatingLine(
      run.state,
      run.state.finance.operatingLineCents,
    );
    // A small overdraft at the line: the -200,000c persistent counter stays
    // zero while the distress clock advances.
    const overdrawn = withCash(drawn, -100);
    const oneNight = nightTick(overdrawn, 60);
    expect(oneNight.finance.overdraftDays).toBe(1);
    expect(oneNight.finance.negativeCashDays).toBe(0);

    const nearlyFined: FarmState = {
      ...oneNight,
      finance: { ...oneNight.finance, overdraftDays: 3 },
    };
    const fined = nightTick(nearlyFined, 63);
    expect(
      fined.notices.some((notice) => notice.code === 'OVERDRAFT_DISTRESS'),
    ).toBe(true);
  });
});
