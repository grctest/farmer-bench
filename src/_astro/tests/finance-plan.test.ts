import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import {
  assetLiabilityBuckets,
  borrowingBase,
  collateralRows,
  coopCapital,
  covenantRows,
  creditLine,
  emergencyCredit,
  financeCalendar,
  loanRows,
  navBreakdown,
  obligationRows,
  policyDetail,
  policyRows,
} from '../src/game/finance-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#finance-plan]]
function record(
  kind: string,
  id: string,
  fields: Readonly<Record<string, string | number | boolean>> = {},
): EntityRecordView {
  return { kind, id, fields };
}

describe('loanRows', () => {
  test('maps the terms a loan reports', () => {
    const rows = loanRows([
      record('termLoan', 'LN-1', {
        principalCents: 1_000_000,
        balanceCents: 800_000,
        annualInterestBps: 650,
        paymentCents: 25_000,
        dueDay: 120,
      }),
    ]);
    expect(rows).toEqual([
      {
        id: 'LN-1',
        kind: 'termLoan',
        principalCents: 1_000_000,
        ratePct: 6.5,
        paymentCents: 25_000,
        dueDay: 120,
        remainingCents: 800_000,
      },
    ]);
  });

  test('omits terms that are not reported', () => {
    const rows = loanRows([
      record('loan', 'LN-2'),
      record('loan', 'LN-3', { paymentDay: 10 }),
    ]);
    expect(rows).toEqual([
      { id: 'LN-2', kind: 'loan' },
      { id: 'LN-3', kind: 'loan', dueDay: 10 },
    ]);
    expect(Object.keys(rows[0] ?? {})).toEqual(['id', 'kind']);
  });

  test('ignores records that are not loans', () => {
    expect(loanRows([record('field', 'F-1', { acres: 10 })])).toEqual([]);
  });
});

describe('creditLine', () => {
  test('derives used percent from limit and drawn', () => {
    expect(
      creditLine([
        record('creditLine', 'CL-1', {
          creditLimitCents: 500_000,
          drawnCents: 125_000,
        }),
      ]),
    ).toEqual({ limitCents: 500_000, drawnCents: 125_000, usedPct: 25 });
  });

  test('keeps a reported available balance', () => {
    expect(
      creditLine([
        record('lineOfCredit', 'CL-2', {
          limitCents: 400_000,
          balanceCents: 100_000,
          availableCents: 300_000,
        }),
      ]),
    ).toEqual({
      limitCents: 400_000,
      drawnCents: 100_000,
      availableCents: 300_000,
      usedPct: 25,
    });
  });

  test('reports nothing when no line record exists', () => {
    expect(creditLine([record('loan', 'LN-1', { balanceCents: 5 })])).toEqual(
      {},
    );
  });
});

describe('collateralRows', () => {
  test('derives the lien ratio only when value and lien are both present', () => {
    const rows = collateralRows([
      record('collateral', 'C-1', {
        marketValueCents: 200_000,
        lienCents: 50_000,
      }),
      record('pledge', 'C-2', { lienCents: 10_000 }),
      record('field', 'F-1', { acres: 10 }),
    ]);
    expect(rows).toEqual([
      { id: 'C-1', valueCents: 200_000, lienCents: 50_000, ratio: 0.25 },
      { id: 'C-2', lienCents: 10_000 },
    ]);
  });
});

describe('covenantRows', () => {
  test('derives status from threshold, actual and direction', () => {
    const rows = covenantRows(
      [
        record('covenant', 'CV-1', {
          metric: 'max_debt_to_nav',
          threshold: 0.6,
          actual: 0.72,
          checkDay: 306,
        }),
        record('covenant', 'CV-2', {
          metric: 'min_working_capital',
          threshold: 500_000,
          actual: 600_000,
        }),
        record('covenant', 'CV-3', {
          metric: 'min_current_ratio',
          threshold: 1.2,
          actual: 1.25,
        }),
      ],
      100,
    );
    expect(rows[0]?.status).toBe('breach');
    expect(rows[0]?.daysLeft).toBe(206);
    expect(rows[1]?.status).toBe('ok');
    expect(rows[2]?.status).toBe('watch');
  });

  test('honours a reported status and stays unknown without a test', () => {
    const rows = covenantRows([
      record('covenant', 'CV-4', { status: 'watch', metric: 'insurance' }),
      record('covenant', 'CV-5'),
      record('covenant', 'CV-6', { breached: true }),
    ]);
    expect(rows[0]?.status).toBe('watch');
    expect(rows[1]?.status).toBe('unknown');
    expect(rows[1]?.threshold).toBeUndefined();
    expect(rows[2]?.status).toBe('breach');
  });

  test('omits days left without a current day', () => {
    const rows = covenantRows([
      record('covenant', 'CV-7', { threshold: 1, actual: 2, checkDay: 306 }),
    ]);
    expect(rows[0]?.daysLeft).toBeUndefined();
  });
});

describe('policyRows', () => {
  test('maps policy terms and claim status', () => {
    const rows = policyRows([
      record('policy', 'POL-1', {
        coverageCents: 500_000,
        premiumCents: 12_000,
        deductibleCents: 25_000,
        expiresDay: 300,
        claimStatus: 'open',
      }),
      record('policy', 'POL-2', {
        coverageLevel: 0.75,
        coverageStartDay: 10,
        premiumDueDay: 45,
      }),
      record('loan', 'LN-1', { balanceCents: 1 }),
    ]);
    expect(rows).toEqual([
      {
        id: 'POL-1',
        kind: 'policy',
        coverageCents: 500_000,
        premiumCents: 12_000,
        deductibleCents: 25_000,
        expiresDay: 300,
        claimStatus: 'open',
      },
      { id: 'POL-2', kind: 'policy' },
    ]);
  });
});

describe('policyDetail', () => {
  test('keeps only the terms a policy reports', () => {
    expect(
      policyDetail(
        record('policy', 'POL-1', {
          coverageCents: 500_000,
          premiumCents: 12_000,
          deductibleCents: 25_000,
          expiresDay: 300,
          daysLeft: 20,
          claimStatus: 'open',
          aph: 180,
          indemnityCents: 40_000,
          appealDaysLeft: 45,
        }),
      ),
    ).toEqual({
      coverageCents: 500_000,
      premiumCents: 12_000,
      deductibleCents: 25_000,
      expiresDay: 300,
      daysLeft: 20,
      claimStatus: 'open',
      aph: 180,
      indemnityCents: 40_000,
      appealDaysLeft: 45,
    });
  });

  test('omits absent terms and does not read appeal days as days left', () => {
    expect(
      policyDetail(record('policy', 'POL-2', { appealDaysLeft: 12 })),
    ).toEqual({ appealDaysLeft: 12 });
    expect(policyDetail(record('policy', 'POL-3'))).toEqual({});
  });
});

describe('borrowingBase', () => {
  test('derives headroom only when collateral and borrowed are both reported', () => {
    expect(
      borrowingBase([
        record('lender', 'L-1', {
          borrowingBaseCents: 300_000,
          outstandingCents: 120_000,
        }),
      ]),
    ).toEqual({
      collateralCents: 300_000,
      borrowedCents: 120_000,
      headroomCents: 180_000,
    });
    expect(
      borrowingBase([record('lender', 'L-2', { collateralCents: 200_000 })]),
    ).toEqual({ collateralCents: 200_000 });
  });

  test('reports lien release state from present fields', () => {
    expect(
      borrowingBase([
        record('collateral', 'C-1', {
          lienReleased: true,
          lienStatus: 'released',
        }),
      ]),
    ).toEqual({ lienReleased: true, lienStatus: 'released' });
  });
});

describe('coopCapital', () => {
  test('reads co-op capital fields and ignores non-co-op records', () => {
    expect(
      coopCapital([
        record('coop', 'COOP-1', {
          cashPatronageCents: 45_000,
          equityCents: 220_000,
          capitalCallCents: 22_000,
          capitalCallDueDay: 130,
          lastPatronageYearIndex: 2,
        }),
        record('loan', 'LN-1', { equityCents: 1, dueDay: 10 }),
      ]),
    ).toEqual({
      patronageCents: 45_000,
      retainedEquityCents: 220_000,
      capitalCallCents: 22_000,
      dueDay: 130,
    });
  });

  test('reports nothing without a co-op record', () => {
    expect(coopCapital([record('field', 'F-1', { acres: 10 })])).toEqual({});
  });
});

describe('financeCalendar', () => {
  test('marks upcoming loan payments, policy expiry and capital calls', () => {
    const days = financeCalendar(
      [
        record('loan', 'LN-1', { dueDay: 105 }),
        record('policy', 'POL-1', { expiresDay: 107 }),
        record('coop', 'COOP-1', {
          capitalCallCents: 22_000,
          capitalCallDueDay: 110,
        }),
        record('loan', 'LN-2', { dueDay: 90 }),
      ],
      [
        { id: 'D-1', kind: 'loan_payment', daysUntil: 3, amountCents: 25_000 },
        { id: 'D-2', kind: 'harvest_window', daysUntil: 4 },
      ],
      100,
    );
    expect(days.map((entry) => entry.day)).toEqual([103, 105, 107, 110]);
    expect(days[0]?.marker).toBe('loan payment');
    expect(days[0]?.tone).toBe('warning');
    expect(days[1]?.marker).toBe('loan payment');
    expect(days[2]?.marker).toBe('policy expiry');
    expect(days[3]?.marker).toBe('capital call');
  });

  test('returns no entries without finance events', () => {
    expect(financeCalendar([], [], 100)).toEqual([]);
  });
});

describe('assetLiabilityBuckets', () => {
  test('reads only present asset entries and omits the residual without NAV', () => {
    const buckets = assetLiabilityBuckets({
      landAssetCents: 900_000,
      machineryAssetCents: 300_000,
      inventoryValueCents: 120_000,
      acres: 40,
      note: 'spring',
    });
    expect(buckets).toEqual({
      assets: [
        { label: 'landAssetCents', cents: 900_000 },
        { label: 'machineryAssetCents', cents: 300_000 },
        { label: 'inventoryValueCents', cents: 120_000 },
      ],
      liabilities: [],
    });
    expect(buckets.navCents).toBeUndefined();
    expect(buckets.residualCents).toBeUndefined();
  });

  test('derives a passing residual when assets, liabilities and NAV agree', () => {
    const buckets = assetLiabilityBuckets({
      assetsCents: 1_000_000,
      liabilitiesCents: 400_000,
      navCents: 600_000,
    });
    expect(buckets.assets).toEqual([
      { label: 'assetsCents', cents: 1_000_000 },
    ]);
    expect(buckets.liabilities).toEqual([
      { label: 'liabilitiesCents', cents: 400_000 },
    ]);
    expect(buckets.navCents).toBe(600_000);
    expect(buckets.residualCents).toBe(0);
  });

  test('reports a non-zero residual when the identity does not hold', () => {
    const buckets = assetLiabilityBuckets({
      totalAssetsCents: 1_000_000,
      totalLiabilitiesCents: 400_000,
      navCents: 550_000,
    });
    expect(buckets.residualCents).toBe(50_000);
  });

  test('skips non-money keys and non-scalar values', () => {
    const buckets = assetLiabilityBuckets({
      creditLimitCents: 500_000,
      loanRatePct: 6.5,
      nested: { assetsCents: 1 },
    });
    expect(buckets).toEqual({ assets: [], liabilities: [] });
  });
});

describe('navBreakdown', () => {
  test('merges the finance slice with NAV-like records and dedupes labels', () => {
    const breakdown = navBreakdown(
      [
        record('navBalance', 'NB-1', {
          landAssetCents: 111,
          debtCents: 200_000,
        }),
        record('field', 'F-1', { landAssetCents: 1 }),
      ],
      {
        cashAssetCents: 100_000,
        landAssetCents: 900_000,
        liabilitiesCents: 200_000,
        debtCents: 200_000,
        navCents: 600_000,
      },
    );
    expect(breakdown.assets).toEqual([
      { label: 'cashAssetCents', cents: 100_000 },
      { label: 'landAssetCents', cents: 900_000 },
    ]);
    expect(breakdown.liabilities).toEqual([
      { label: 'liabilitiesCents', cents: 200_000 },
      { label: 'debtCents', cents: 200_000 },
    ]);
    expect(breakdown.navCents).toBe(600_000);
    expect(breakdown.residualCents).toBe(0);
  });

  test('ignores records whose kind is not NAV-like', () => {
    const breakdown = navBreakdown(
      [record('crop', 'C-1', { inventoryValueCents: 50_000 })],
      {},
    );
    expect(breakdown).toEqual({ assets: [], liabilities: [] });
  });

  test('bounds each list to 20 rows', () => {
    const fields: Record<string, number> = {};
    for (let index = 0; index < 25; index += 1) {
      fields[`asset${index}Cents`] = index;
      fields[`liability${index}Cents`] = index;
    }
    const breakdown = navBreakdown([], fields);
    expect(breakdown.assets).toHaveLength(20);
    expect(breakdown.liabilities).toHaveLength(20);
    expect(breakdown.assets[0]?.label).toBe('asset0Cents');
    expect(breakdown.liabilities[19]?.label).toBe('liability19Cents');
  });
});

describe('finance desk', () => {
  test('renders the loan, credit, collateral, covenant and policy surfaces', () => {
    const context = {
      turnId: 'turn-1',
      session: { day: 100, yearIndex: 0, phase: 'planning' },
      observation: undefined,
      weather: { today: {}, days: [] },
      alerts: [],
      deadlines: [
        { id: 'D-1', kind: 'loan_payment', daysUntil: 5, amountCents: 25_000 },
      ],
      fields: [],
      herds: [],
      workOrders: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [
        {
          kind: 'creditLine',
          id: 'CL-1',
          fields: { creditLimitCents: 500_000, drawnCents: 125_000 },
        },
        {
          kind: 'termLoan',
          id: 'LN-1',
          fields: {
            principalCents: 100_000,
            annualInterestBps: 650,
            paymentCents: 5_000,
            dueDay: 120,
            balanceCents: 80_000,
          },
        },
        {
          kind: 'policy',
          id: 'POL-1',
          fields: { coverageCents: 500_000, premiumCents: 12_000 },
        },
        {
          kind: 'covenant',
          id: 'CV-1',
          fields: {
            metric: 'max_debt_to_nav',
            threshold: 0.6,
            actual: 0.72,
            checkDay: 306,
          },
        },
        {
          kind: 'collateral',
          id: 'C-1',
          fields: { marketValueCents: 200_000, lienCents: 50_000 },
        },
      ],
      marketPrices: [],
      finance: {
        cashCents: 100_000,
        debtCents: 50_000,
        operatingLineCents: 200_000,
        navCents: 400_000,
      },
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    for (const text of [
      'Credit line',
      'Loans',
      'LN-1',
      'POL-1',
      'CV-1',
      'C-1',
      '25%',
      '206d',
      'No finance actions available right now.',
    ]) {
      expect(markup).toContain(text);
    }
  });

  test('renders the borrowing base, co-op capital and finance calendar', () => {
    const context = {
      turnId: 'turn-2',
      session: { day: 100, yearIndex: 0, phase: 'planning' },
      observation: undefined,
      weather: { today: {}, days: [] },
      alerts: [],
      deadlines: [
        {
          id: 'D-1',
          kind: 'capital_call',
          daysUntil: 5,
          amountCents: 22_000,
        },
      ],
      fields: [],
      herds: [],
      workOrders: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [
        {
          kind: 'lender',
          id: 'L-1',
          fields: {
            borrowingBaseCents: 300_000,
            outstandingCents: 120_000,
            lienStatus: 'active',
          },
        },
        {
          kind: 'coop',
          id: 'COOP-1',
          fields: {
            cashPatronageCents: 45_000,
            equityCents: 220_000,
            capitalCallCents: 22_000,
            capitalCallDueDay: 110,
          },
        },
        {
          kind: 'policy',
          id: 'POL-9',
          fields: { coverageCents: 100_000, expiresDay: 107 },
        },
      ],
      marketPrices: [],
      finance: {
        cashCents: 100_000,
        debtCents: 50_000,
        operatingLineCents: 200_000,
        navCents: 400_000,
      },
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    for (const text of [
      'Borrowing base',
      'Borrowing headroom · derived',
      '$3,000.00',
      '$1,800.00',
      'active',
      'Co-op capital',
      'Retained equity',
      'Capital call',
      'day 110',
      'Finance calendar',
      'D105',
      'D107',
    ]) {
      expect(markup).toContain(text);
    }
  });
});

describe('emergencyCredit', () => {
  test('reads the published terms and open loans', () => {
    const credit = emergencyCredit({
      emergencyLoan: {
        capCents: 500_000,
        periodRatePct: 0.08,
        periodDays: 10,
        annualEquivalentPct: 292,
        distressReason: 'NEGATIVE_CASH',
        openLoans: [
          {
            id: 'EMERG-MICRO-0-10-1',
            principalCents: 100_000,
            balanceCents: 108_000,
            accruedChargeCents: 8_000,
            dueYearIndex: 0,
            dueDay: 20,
            nextChargeYearIndex: 0,
            nextChargeDay: 20,
            nextChargeCents: 8_640,
            defaulted: false,
          },
        ],
      },
    });
    expect(credit.capCents).toBe(500_000);
    expect(credit.periodRatePct).toBe(8);
    expect(credit.periodDays).toBe(10);
    expect(credit.annualEquivalentPct).toBe(292);
    expect(credit.distressReason).toBe('NEGATIVE_CASH');
    expect(credit.loans).toEqual([
      {
        id: 'EMERG-MICRO-0-10-1',
        principalCents: 100_000,
        balanceCents: 108_000,
        accruedChargeCents: 8_000,
        dueYearIndex: 0,
        dueDay: 20,
        nextChargeYearIndex: 0,
        nextChargeDay: 20,
        nextChargeCents: 8_640,
        defaulted: false,
      },
    ]);
  });

  test('reads the distress clock fields when published', () => {
    const credit = emergencyCredit({
      emergencyLoan: {
        negativeCashDays: 2,
        distressFeeThresholdDays: 3,
        distressFeeCents: 10_000,
        distressFeePosted: false,
      },
    });
    expect(credit.negativeCashDays).toBe(2);
    expect(credit.distressFeeThresholdDays).toBe(3);
    expect(credit.distressFeeCents).toBe(10_000);
    expect(credit.distressFeePosted).toBe(false);
  });

  test('is empty without a slice and never derives the annual equivalent', () => {
    expect(emergencyCredit(undefined)).toEqual({ loans: [] });
    const credit = emergencyCredit({ emergencyLoan: { periodRatePct: 0.08 } });
    expect(credit.periodRatePct).toBe(8);
    expect(credit.annualEquivalentPct).toBeUndefined();
    expect(credit.loans).toEqual([]);
  });
});

describe('emergency credit card', () => {
  const baseContext = {
    turnId: 'turn-emergency',
    session: { day: 10, yearIndex: 0, phase: 'planning' },
    observation: undefined,
    weather: { today: {}, days: [] },
    alerts: [],
    deadlines: [
      {
        id: 'term_loan:due:EMERG-MICRO-0-10-1',
        kind: 'term_loan_due',
        daysUntil: 2,
        amountCents: 108_000,
        enablingTool: 'repay_term_loan',
      },
    ],
    fields: [],
    herds: [],
    workOrders: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    finance: {
      cashCents: -50_000,
      debtCents: 0,
      operatingLineCents: 0,
      navCents: 400_000,
    },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
  };

  test('renders the distress draw card with the annual equivalent', () => {
    const context = {
      ...baseContext,
      desks: {
        finance: {
          emergencyLoan: {
            capCents: 500_000,
            periodRatePct: 0.08,
            periodDays: 10,
            annualEquivalentPct: 292,
            distressReason: 'NEGATIVE_CASH',
            openLoans: [],
          },
        },
      },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Emergency credit');
    expect(markup).toContain('Cash short');
    expect(markup).toContain('every 10 days');
    expect(markup).toContain('about');
    expect(markup).toContain('292%');
    expect(markup).toContain('Borrow up to');
    expect(markup).toContain('Repay by day 20');
  });

  test('renders the open loan with a repay action and the empty state', () => {
    const context = {
      ...baseContext,
      desks: {
        finance: {
          emergencyLoan: {
            capCents: 500_000,
            periodRatePct: 0.08,
            periodDays: 10,
            annualEquivalentPct: 292,
            openLoans: [
              {
                id: 'EMERG-MICRO-0-10-1',
                principalCents: 100_000,
                balanceCents: 108_000,
                accruedChargeCents: 8_000,
                dueYearIndex: 0,
                dueDay: 20,
                nextChargeYearIndex: 0,
                nextChargeDay: 20,
                defaulted: false,
              },
            ],
          },
        },
      },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('EMERG-MICRO-0-10-1');
    expect(markup).toContain('Principal');
    expect(markup).toContain('Accrued charge');
    expect(markup).toContain('Repay');
    expect(markup).toContain('Emergency loan due');

    const empty = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: baseContext as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(empty).toContain(
      'No emergency loan. This option appears only when cash is short.',
    );
  });
});

describe('obligationRows', () => {
  const action = (id: string, toolName: string, available = true) => ({
    id,
    label: `Do ${id}`,
    toolName,
    available,
  });

  test('orders by severity then days and attaches the inline verb', () => {
    const rows = obligationRows(
      [
        { id: 'later', kind: 'insurance', daysUntil: 12, amountCents: 500 },
        { id: 'undated', kind: 'tax' },
        {
          id: 'late',
          kind: 'payroll',
          daysUntil: -2,
          amountCents: 900,
          dueYearIndex: 1,
          dueDay: 30,
          enablingTool: 'pay_payroll',
        },
        { id: 'soon', kind: 'rent', daysUntil: 5 },
        { id: 'critical', kind: 'filing', daysUntil: 1 },
      ],
      [action('pay-payroll', 'pay_payroll')],
    );
    expect(rows.map((row) => row.id)).toEqual([
      'late',
      'critical',
      'soon',
      'later',
      'undated',
    ]);
    const late = rows[0];
    expect(late).toMatchObject({
      severity: 'overdue',
      amountCents: 900,
      dueYearIndex: 1,
      dueDay: 30,
      enablingTool: 'pay_payroll',
      actionId: 'pay-payroll',
      actionLabel: 'Do pay-payroll',
      actionAvailable: true,
    });
    expect(rows[4]?.severity).toBe('undated');
    expect(rows[4]?.daysUntil).toBeUndefined();
  });

  test('keeps an unavailable verb visible but marked unavailable', () => {
    const rows = obligationRows(
      [{ id: 'file', kind: 'filing', daysUntil: 2, enablingTool: 'file_tax' }],
      [action('file-tax', 'file_tax', false)],
    );
    expect(rows[0]).toMatchObject({
      actionId: 'file-tax',
      actionAvailable: false,
      severity: 'critical',
    });
  });

  test('leaves the tool name when no action matches', () => {
    const rows = obligationRows([
      { id: 'fuel', kind: 'fuel', daysUntil: 9, enablingTool: 'refuel' },
    ]);
    expect(rows[0]?.enablingTool).toBe('refuel');
    expect(rows[0]?.actionId).toBeUndefined();
    expect(rows[0]?.actionAvailable).toBe(false);
  });
});
