import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r22-agent1]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    turnId: 'turn-r22',
    session: { day: 200, phase: 'morning' },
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
    finance: { cashCents: 100_000 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    ...overrides,
  } as unknown as TurnContext;
}

function action(id: string, toolName: string, label: string): GameActionView {
  return {
    id,
    verb: 'specialist',
    label,
    description: label,
    toolName,
    propertyKeys: [],
    suggestedValues: {},
    targets: [],
    inputs: [],
    available: true,
  };
}

const lenderFixture = {
  pledgedCollateralIds: [],
  payoffReadyIds: [],
  releasedLienIds: [],
  pledgedLots: [],
  receiptedGrainCents: 0,
  advanceCents: 60_000,
  advancePct: 60,
  enforcementActive: true,
  nextCovenantCheckDay: 306,
  covenants: [
    {
      covenant: 'max_debt_to_nav',
      breached: true,
      observed: 0.72,
      threshold: 0.6,
    },
    {
      covenant: 'min_working_capital',
      breached: false,
      observed: 600_000,
      threshold: 500_000,
    },
  ],
  enforcement: {
    active: true,
    reasons: ['Covenant breach: max_debt_to_nav'],
    cureByDay: 313,
    waiverFeeCents: 25_000,
    rateStepUpPts: 1,
    cureTools: ['repay_operating_line', 'pledge_collateral'],
  },
  missingPackageDocuments: ['balance_sheet', 'crop_plan'],
  reviewWindow: {
    open: false,
    openDay: 1,
    closeDay: 30,
    operatingLineDueDay: 275,
  },
  cureWindowDays: 7,
  standingBand: 'RESTRICTED',
  rating: 'C',
  openBreaches: 1,
  packageComplete: false,
};

describe('round-22 lender covenant consumer', () => {
  test('explains enforcement with its reasons, remedy and exit actions', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: { lender: lenderFixture },
        }),
        detail: undefined,
        actions: [
          action('repay-line', 'repay_operating_line', 'Repay operating line'),
          action('pledge', 'pledge_collateral', 'Pledge collateral'),
        ],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Enforcement: what happens next');
    expect(markup).toContain('Covenant breach: max_debt_to_nav');
    expect(markup).toContain('Waiver fee');
    expect(markup).toContain('$250.00');
    expect(markup).toContain('Rate step-up +1 pts');
    expect(markup).toContain('Cure by day 313');
    expect(markup).toContain('Exit enforcement');
    expect(markup).toContain('Repay operating line');
    expect(markup).toContain('Pledge collateral');
  });

  test('renders the evaluated covenant table with a breached badge', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: { lender: lenderFixture },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Max Debt To Nav');
    expect(markup).toContain('0.72');
    expect(markup).toContain('0.60');
    expect(markup).toContain('Breached');
    expect(markup).toContain('Pass');
    expect(markup).toContain('$6,000.00');
  });

  test('lists the review documents missing from the package', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: { lender: lenderFixture },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Review package: missing documents');
    expect(markup).toContain('Balance Sheet');
    expect(markup).toContain('Crop Plan');
  });
});
