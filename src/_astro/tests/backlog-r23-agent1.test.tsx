import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r23-agent1]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    turnId: 'turn-r23',
    session: { day: 20, phase: 'morning' },
    observation: undefined,
    weather: { today: {}, days: [] },
    alerts: [],
    deadlines: [],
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
    finance: { cashCents: 20_000 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    ...overrides,
  } as unknown as TurnContext;
}

const payablesFixture = {
  horizonDays: 30,
  asOfYearIndex: 0,
  asOfDay: 20,
  totalCents: 66_000,
  overdueCents: 12_000,
  cashCents: 20_000,
  shortfallCents: 46_000,
  items: [
    {
      id: 'late-booking',
      kind: 'contractor_booking',
      label: 'Scheduled contractor booking late',
      dueYearIndex: 0,
      dueDay: 5,
      daysUntil: -15,
      amountCents: 12_000,
      overdue: true,
      overdueDays: 15,
      severity: 'overdue',
    },
    {
      id: 'lease-rent-1',
      kind: 'lease_rent',
      label: 'Lease rent home_place_40 installment 1',
      dueYearIndex: 0,
      dueDay: 21,
      daysUntil: 1,
      amountCents: 54_000,
      overdue: false,
      overdueDays: 0,
      severity: 'high',
    },
  ],
};

describe('round-23 payable wall consumer', () => {
  test('renders the dated wall against cash with true lateness', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: { finance: { payables: payablesFixture } },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Payable wall');
    expect(markup).toContain('Due in 30 days');
    expect(markup).toContain('$660.00');
    expect(markup).toContain('Cash on hand');
    expect(markup).toContain('$200.00');
    expect(markup).toContain('Shortfall');
    expect(markup).toContain('$460.00');
    expect(markup).toContain('15 days late');
    expect(markup).toContain('Lease rent home_place_40 installment 1');
    expect(markup).toContain('$540.00');
    expect(markup).toContain('due Y0 day 21');
  });

  test('states an empty wall instead of inventing payables', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({ desks: { finance: {} } }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Payable wall');
    expect(markup).toContain('No payables reported');
  });

  test('shows the operating line review window and due day in obligations', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: {
            finance: {},
            lender: {
              enforcementActive: false,
              advanceCents: 0,
              receiptedGrainCents: 0,
              nextCovenantCheckDay: 0,
              payoffReadyIds: [],
              releasedLienIds: [],
              pledgedCollateralIds: [],
              pledgedLots: [],
              covenants: [],
              missingPackageDocuments: [],
              reviewWindow: {
                open: true,
                openDay: 15,
                closeDay: 30,
                operatingLineDueDay: 45,
              },
            },
          },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Operating line review window day 15-30');
    expect(markup).toContain('(open now)');
    expect(markup).toContain('line due day 45');
  });
});
