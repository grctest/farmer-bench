/** Round-26 business/market: manure MMP construction-permit review renders from published fields. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r26-agent2]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { ManureDesk } = await import('../src/components/game/manure-desk.tsx');

const act = React.act;

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

afterEach(() => {
  mounted?.root.unmount();
  mounted?.container.remove();
  mounted = undefined;
});

async function render(element: React.ReactElement): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
  return container;
}

function desk(mmp: Record<string, unknown>): React.ReactElement {
  return React.createElement(ManureDesk, {
    context: {
      records: [],
      deadlines: [],
      alerts: [],
      notices: [],
      session: { day: 10, yearIndex: 0 },
      desks: {
        manure: {
          facilities: [],
          storageKinds: [],
          windrows: [],
          applications: [],
          mmp: {
            planFiled: true,
            annualUpdateDue: false,
            annualUpdateOverdue: false,
            overduePenaltyCents: 0,
            recordCount: 0,
            thresholdAu: 500,
            initialFeePaid: false,
            anniversaryMonth: null,
            ...mmp,
          },
          unpublished: [],
        },
      },
    } as unknown as TurnContext,
    detail: undefined,
    actions: [],
    onOpenAction: () => undefined,
  });
}

async function complianceText(mmp: Record<string, unknown>): Promise<string> {
  const container = await render(desk(mmp));
  await act(async () => {
    fireEvent.click(getByRole(container, 'tab', { name: 'Compliance' }));
  });
  return container.textContent ?? '';
}

describe('manure MMP construction permit review', () => {
  test('renders the published construction-permit requirement, threshold and fee quote', async () => {
    const text = await complianceText({
      effectiveAnimalUnits: 640,
      constructionPermitAuThreshold: 500,
      constructionPermitRequired: true,
      constructionPermitFeeQuoteCents: 12_500,
    });
    expect(text).toContain('Construction permit review:');
    expect(text).toContain('required at 640 AU');
    expect(text).toContain('threshold 500 AU');
    expect(text).toContain('fee quote $125.00');
  });

  test('says not required when the published permit flag is false', async () => {
    const text = await complianceText({
      effectiveAnimalUnits: 210,
      constructionPermitAuThreshold: 500,
      constructionPermitRequired: false,
    });
    expect(text).toContain('Construction permit review: not required');
    expect(text).toContain('at 210 AU');
  });

  test('stays honest when the construction permit fields are unpublished', async () => {
    const text = await complianceText({});
    expect(text).toContain('Construction permit review');
    expect(text).toContain('does not report a construction permit review');
  });
});

describe('finance desk crop insurance guarantees', () => {
  test('renders the published guarantee formula factors and claim flags', async () => {
    const { FinanceDesk } = await import(
      '../src/components/game/finance-desk.tsx'
    );
    const { renderToStaticMarkup } = await import('react-dom/server');
    const markup = renderToStaticMarkup(
      React.createElement(FinanceDesk, {
        context: {
          turnId: 'turn-r26',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 20_000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {
            insurance: {
              policies: [
                {
                  policyId: 'POL-1',
                  cropId: 'corn',
                  status: 'active',
                  covering: true,
                  coverageLevel: 0.75,
                  unitStructure: 'basic',
                  fields: ['F-1'],
                  insuredAcres: 120,
                  aph: 180,
                  projectedPriceCents: 450,
                  guaranteeCentsPerAcre: 60_750,
                  guaranteeCents: 7_290_000,
                  premiumCents: 82_000,
                  subsidyPct: 62,
                  salesClosingDay: 42,
                  acreageReportDay: 75,
                  premiumDueDay: 240,
                  claimReportedDay: 190,
                  claimNoticeMet: false,
                  claimDocumentsComplete: true,
                  adjusterHoldUntilDay: 205,
                },
              ],
              totalGuaranteeCents: 7_290_000,
              totalPremiumCents: 82_000,
              coveringPolicies: 1,
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Crop insurance guarantees');
    expect(markup).toContain('APH × coverage level × projected price');
    expect(markup).toContain('75%');
    expect(markup).toContain('120');
    expect(markup).toContain('$607.50/ac');
    expect(markup).toContain('$72,900.00');
    expect(markup).toContain('62% subsidised');
    expect(markup).toContain('close d42');
    expect(markup).toContain('notice late');
    expect(markup).toContain('documents complete');
    expect(markup).toContain('adjuster hold to day 205');
  });
});

describe('animals desk poultry next actions', () => {
  test('renders published poultry next-action chips on the lifecycle tab', async () => {
    window.requestAnimationFrame = (() =>
      0) as unknown as typeof window.requestAnimationFrame;
    window.cancelAnimationFrame = (() =>
      undefined) as unknown as typeof window.cancelAnimationFrame;
    globals['requestAnimationFrame'] =
      window.requestAnimationFrame.bind(window);
    globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
    globals['ResizeObserver'] = window.ResizeObserver;
    globals['HTMLInputElement'] = window.HTMLInputElement;

    const { AnimalsDesk } = await import(
      '../src/components/game/animals-desk.tsx'
    );
    const container = await render(
      React.createElement(AnimalsDesk, {
        context: {
          session: { day: 3, phase: 'plan', yearIndex: 0 },
          calendar: { yearIndex: 0 },
          tools: [],
          fields: [],
          herds: [
            {
              id: 'H-1',
              species: 'layer',
              head: 40,
              healthPct: 90,
              housingId: 'HOUSE-1',
            },
          ],
          housings: [{ housingId: 'HOUSE-1', name: 'Coop', capacityHead: 200 }],
          records: [],
          alerts: [],
          deadlines: [],
          marketPrices: [],
          inventory: [],
          workers: [],
          parlourCrew: [],
          finance: { cashCents: 100_000, debtCents: 0, navCents: 100_000 },
          roundBudget: { left: 4 },
          desks: {},
          poultryNextActions: [
            {
              id: 'poultry-1',
              kind: 'collect_eggs',
              message: 'Eggs are ready to collect.',
              severity: 'medium',
              enablingTool: 'collect_eggs',
            },
          ],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Open herd page for H-1' }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'tab', { name: /Lifecycle/i }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Eggs are ready to collect.');
    expect(text).toContain('Collect Eggs');
    expect(text).toContain('next step:');
  });
});

describe('sale gate not-published disclosure', () => {
  test('collapses not-published checks behind a disclosure after the leading block', async () => {
    const { SaleGateBanner } = await import(
      '../src/components/game/sale-gate-banner.tsx'
    );
    const { renderToStaticMarkup } = await import('react-dom/server');
    const markup = renderToStaticMarkup(
      React.createElement(SaleGateBanner, {
        gate: {
          blocked: true,
          blocks: [
            {
              id: 'withdrawal',
              label: 'Treatment withdrawal',
              status: 'blocked',
              detail: 'A treatment withdrawal blocks this sale.',
              daysRemaining: 4,
            },
            {
              id: 'phi',
              label: 'Pre-harvest interval',
              status: 'not-published',
              detail: 'No PHI record is published for this herd.',
            },
          ],
        },
        actions: [],
      }),
    );
    const detailsIndex = markup.indexOf('<details');
    const blockedIndex = markup.indexOf('Treatment withdrawal');
    const notCheckedIndex = markup.indexOf('Pre-harvest interval');
    expect(detailsIndex).toBeGreaterThan(-1);
    expect(markup).toContain('1 check not published');
    expect(blockedIndex).toBeGreaterThan(-1);
    expect(blockedIndex).toBeLessThan(detailsIndex);
    expect(notCheckedIndex).toBeGreaterThan(detailsIndex);
  });

  test('shows not-published checks inline when no leading check exists', async () => {
    const { SaleGateBanner } = await import(
      '../src/components/game/sale-gate-banner.tsx'
    );
    const { renderToStaticMarkup } = await import('react-dom/server');
    const markup = renderToStaticMarkup(
      React.createElement(SaleGateBanner, {
        gate: {
          blocked: false,
          blocks: [
            {
              id: 'phi',
              label: 'Pre-harvest interval',
              status: 'not-published',
              detail: 'No PHI record is published for this herd.',
            },
          ],
        },
        actions: [],
      }),
    );
    expect(markup).not.toContain('<details');
    expect(markup).toContain('Pre-harvest interval');
  });
});
