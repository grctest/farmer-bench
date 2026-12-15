import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  dischargePlan,
  priorityStack,
  recoveryRows,
  settlementRecap,
} from '../src/game/settlement-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#settlement-plan]]
function record(
  kind: string,
  id: string,
  fields: Readonly<Record<string, string | number | boolean>> = {},
): EntityRecordView {
  return { kind, id, fields };
}

describe('priorityStack', () => {
  test('orders every reported tier by rank', () => {
    const rows = priorityStack([
      record('coop', 'COOP-1', { equityCents: 50_000 }),
      record('obligation', 'OB-1', { amountCents: 10_000, dueDay: 30 }),
      record('finance', 'FIN-1', {
        cashCents: 5_000,
        debtCents: 40_000,
        operatingLineCents: 200_000,
      }),
      record('worker', 'W-1', { wagesPayableCents: 15_000 }),
      record('taxLiability', 'TAX-1', { amountCents: 20_000 }),
      record('termLoan', 'LN-1', {
        balanceCents: 100_000,
        annualInterestBps: 650,
      }),
    ]);
    expect(rows).toEqual([
      {
        rank: 1,
        label: 'Secured debt',
        amountCents: 100_000,
        status: 'reported',
      },
      { rank: 2, label: 'Taxes', amountCents: 20_000, status: 'reported' },
      { rank: 3, label: 'Wages', amountCents: 15_000, status: 'reported' },
      {
        rank: 4,
        label: 'Operating line',
        amountCents: 40_000,
        status: 'reported',
      },
      {
        rank: 5,
        label: 'Unsecured creditors',
        amountCents: 10_000,
        status: 'reported',
      },
      { rank: 6, label: 'Equity', amountCents: 50_000, status: 'reported' },
    ]);
  });

  test('sums several records that report the same tier', () => {
    const rows = priorityStack([
      record('termLoan', 'LN-1', { balanceCents: 100_000 }),
      record('mortgage', 'MT-1', { balanceCents: 50_000 }),
    ]);
    expect(rows).toEqual([
      {
        rank: 1,
        label: 'Secured debt',
        amountCents: 150_000,
        status: 'reported',
      },
    ]);
  });

  test('returns nothing when no priority concept is reported', () => {
    expect(priorityStack([])).toEqual([]);
    expect(priorityStack([record('field', 'F-1', { acres: 10 })])).toEqual([]);
  });

  test('keeps a matched tier without inventing an amount', () => {
    const rows = priorityStack([
      record('loan', 'LN-2', { annualInterestBps: 700 }),
      record('finance', 'FIN-2', { taxPrepaidCents: 5_000 }),
    ]);
    expect(rows).toEqual([
      { rank: 1, label: 'Secured debt', status: 'not reported' },
      { rank: 2, label: 'Taxes', status: 'not reported' },
    ]);
    expect(rows[0]?.amountCents).toBeUndefined();
  });

  test('marks a reported zero as cleared', () => {
    expect(
      priorityStack([record('loan', 'LN-3', { balanceCents: 0 })]),
    ).toEqual([
      { rank: 1, label: 'Secured debt', amountCents: 0, status: 'cleared' },
    ]);
  });
});

describe('recoveryRows', () => {
  test('values each recoverable source from its records', () => {
    const rows = recoveryRows([
      record('land', 'P-1', { marketValueCents: 300_000 }),
      record('machine', 'M-1', { resaleValueCents: 80_000 }),
      record('contract', 'C-1', { receivableCents: 25_000 }),
      record('lot', 'L-1', { valueCents: 12_000, quantity: 100 }),
      record('finance', 'FIN-1', { cashCents: 50_000, debtCents: 40_000 }),
    ]);
    expect(rows).toEqual([
      {
        source: 'Collateral',
        valueCents: 380_000,
        status: 'valued',
        note: 'Pledged and owned asset value (2 records)',
      },
      {
        source: 'Receivables',
        valueCents: 25_000,
        status: 'valued',
        note: 'Amounts owed to the farm (1 record)',
      },
      {
        source: 'Inventory',
        valueCents: 12_000,
        status: 'valued',
        note: 'Unsold stock at book value (1 record)',
      },
      {
        source: 'Cash',
        valueCents: 50_000,
        status: 'valued',
        note: 'Cash on hand and in the bank (1 record)',
      },
    ]);
  });

  test('returns nothing when no source carries a value', () => {
    expect(recoveryRows([])).toEqual([]);
    expect(
      recoveryRows([
        record('land', 'P-2', { lienCents: 5_000 }),
        record('lot', 'L-2', { quantity: 10 }),
      ]),
    ).toEqual([]);
  });

  test('keeps a reported zero as an empty source', () => {
    expect(
      recoveryRows([record('finance', 'FIN-3', { cashCents: 0 })]),
    ).toEqual([
      {
        source: 'Cash',
        valueCents: 0,
        status: 'empty',
        note: 'Cash on hand and in the bank (1 record)',
      },
    ]);
  });
});

describe('dischargePlan', () => {
  test('lists every step the engine reports', () => {
    const steps = dischargePlan([
      record('settlement', 'S-1', {
        liquidationOrder: 'cash, equipment, land, livestock, inventory',
        recoveredCents: 75_000,
        dischargedCents: 70_000,
        remainingDebtCents: 30_000,
        payoutCents: 5_000,
      }),
    ]);
    expect(steps.map((step) => [step.label, step.done])).toEqual([
      ['Liquidation order', true],
      ['Recovery', true],
      ['Discharge', true],
      ['Remaining debt', true],
      ['Payout', true],
    ]);
    expect(steps[1]?.detail).toBe('$750.00');
    expect(steps[0]?.detail).toContain('cash');
  });

  test('returns nothing when no discharge field is reported', () => {
    expect(dischargePlan([])).toEqual([]);
    expect(
      dischargePlan([record('ticket', 'T-1', { netCents: 1_000 })]),
    ).toEqual([]);
  });

  test('leaves steps pending on a partial record', () => {
    const steps = dischargePlan([
      record('settlement', 'S-2', { dischargedCents: 1_000 }),
    ]);
    expect(steps).toHaveLength(5);
    expect(steps.map((step) => step.done)).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
    expect(steps[2]).toEqual({
      step: 3,
      label: 'Discharge',
      done: true,
      detail: '$10.00',
    });
    expect(steps[0]?.detail).toBe('Not reported.');
  });
});

describe('settlementRecap', () => {
  test('computes a shortfall when both sides are known', () => {
    const recap = settlementRecap([
      record('termLoan', 'LN-1', { balanceCents: 100_000 }),
      record('finance', 'FIN-1', {
        cashCents: 40_000,
        debtCents: 10_000,
        operatingLineCents: 200_000,
      }),
      record('lot', 'L-1', { valueCents: 20_000 }),
    ]);
    expect(recap?.obligationsCents).toBe(110_000);
    expect(recap?.resourcesCents).toBe(60_000);
    expect(recap?.shortfallCents).toBe(50_000);
    expect(recap?.surplusCents).toBeUndefined();
    expect(recap?.summary).toContain('Shortfall of $500.00');
  });

  test('computes a surplus when resources exceed obligations', () => {
    const recap = settlementRecap([
      record('obligation', 'OB-1', { amountCents: 10_000 }),
      record('finance', 'FIN-1', { cashCents: 100_000 }),
    ]);
    expect(recap?.obligationsCents).toBe(10_000);
    expect(recap?.resourcesCents).toBe(100_000);
    expect(recap?.shortfallCents).toBeUndefined();
    expect(recap?.surplusCents).toBe(90_000);
    expect(recap?.summary).toContain('Surplus of $900.00');
  });

  test('returns undefined when nothing is reported', () => {
    expect(settlementRecap([])).toBeUndefined();
    expect(
      settlementRecap([record('field', 'F-1', { acres: 10 })]),
    ).toBeUndefined();
  });

  test('keeps a known side and omits the difference when the other side is missing', () => {
    const recap = settlementRecap([
      record('finance', 'FIN-1', { cashCents: 50_000 }),
    ]);
    expect(recap?.resourcesCents).toBe(50_000);
    expect(recap?.obligationsCents).toBeUndefined();
    expect(recap?.shortfallCents).toBeUndefined();
    expect(recap?.surplusCents).toBeUndefined();
    expect(recap?.summary).toContain('Resources');
    expect(recap?.summary).toContain('obligations are not');
  });

  test('adds ticket proceeds to resources and ticket amounts due to obligations', () => {
    const recap = settlementRecap(
      [record('finance', 'FIN-1', { cashCents: 10_000 })],
      record('ticket', 'T-1', { netCents: 5_000, amountDueCents: 2_000 }),
    );
    expect(recap?.obligationsCents).toBe(2_000);
    expect(recap?.resourcesCents).toBe(15_000);
    expect(recap?.surplusCents).toBe(13_000);
  });

  test('reports an exact cover as a zero surplus', () => {
    const recap = settlementRecap([
      record('obligation', 'OB-1', { amountCents: 10_000 }),
      record('finance', 'FIN-1', { cashCents: 10_000 }),
    ]);
    expect(recap?.shortfallCents).toBeUndefined();
    expect(recap?.surplusCents).toBe(0);
  });
});
