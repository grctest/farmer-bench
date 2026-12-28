import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r18-agent1]]
// The shop list is virtualized with react-window; happy-dom has no layout so
// animation frames are stubbed the same way virtual-shop-actions.test.tsx does.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
window.requestAnimationFrame = (() =>
  0) as unknown as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() =>
  undefined) as unknown as typeof window.cancelAnimationFrame;
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { ShopDialog } = await import('../src/components/game/shop-dialog.tsx');

const act = React.act;

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(element: React.ReactElement): Promise<void> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
}

async function interact(run: () => void): Promise<void> {
  await act(async () => {
    run();
  });
}

function context(): TurnContext {
  return {
    turnId: 'turn-1',
    session: {
      sessionId: 'session-1',
      runRef: 'run-ref',
      mode: 'manual',
      status: 'awaiting_turn',
      participant: 'local',
      seedVisible: false,
      day: 3,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 4,
      cashCents: 10_000,
      debtCents: 0,
      autonomyLabel: 'human',
      practice: false,
      resumable: false,
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
    },
    observation: {},
    weather: { today: null, days: [] },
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
    finance: { cashCents: 10_000, debtCents: 0, operatingLineCents: 0 },
    tools: [],
    roundBudget: { used: 1, left: 4, max: 5 },
    desks: {
      equipment: {
        forageLots: [],
        forageWindrows: [],
        dealerMachines: [
          {
            id: 'EQ-USED',
            name: 'Used Tractor',
            kind: 'tractor',
            tier: 'T1',
            powerHp: 75,
            purchasePriceCents: 1_000_000,
            usedPriceCents: 600_000,
            usedCondition: 58,
            usedEngineHours: 2000,
            leaseCentsPerMonth: 25_000,
            leaseTermMonths: 12,
            leadTimeDays: 0,
            capabilities: ['traction'],
            cropScope: [],
          },
        ],
      },
    },
  };
}

afterEach(async () => {
  if (mounted !== undefined) {
    const { root, container } = mounted;
    await act(async () => {
      root.unmount();
    });
    container.remove();
    mounted = undefined;
  }
  document.body.innerHTML = '';
});

describe('round-18 dealer machine condition and lease term', () => {
  test('a used listing shows its condition, engine hours and lease term', async () => {
    await render(
      <ShopDialog
        open
        context={context()}
        orderProductKey="product"
        onChoose={() => undefined}
        onClose={() => undefined}
      />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: /equipment/i }),
      ),
    );
    const text = document.body.textContent ?? '';
    expect(text).toContain('58% condition');
    expect(text).toContain('2000 h');
    expect(text).toContain('12 mo');
  });
});

describe('round-18 flower cooler card', () => {
  test('renders bunch capacity, spoilage factor and per-lot spoilage', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { FloristBench } = await import(
      '../src/components/game/florist-bench.tsx'
    );
    const markup = renderToStaticMarkup(
      React.createElement(FloristBench, {
        context: {
          records: [],
          marketPrices: [],
          domains: ['flower'],
          desks: {
            storage: {
              active: true,
              structures: [],
              lots: [
                {
                  lotId: 'L-R18-FLOWER',
                  productId: 'sunflower_flowers',
                  quantity: 10,
                  unit: 'bunch',
                  storageStructureId: 'r18-cooler',
                  flowerGrade: 'Fancy',
                  vaseLifeDaysRemaining: 6,
                  holdingTempC: 3.5,
                  holdingRhPct: 92.5,
                  spoilageFactor: 1.4,
                },
              ],
            },
            flowerCooler: [
              {
                structureId: 'r18-cooler',
                assetId: 'r18-cooler',
                conditionPct: 80,
                failed: false,
                capacityBunches: 2400,
                heldBunches: 10,
                remainingBunches: 2390,
                holdingTempC: 3.5,
                holdingRhPct: 92.5,
                spoilageFactor: 1.4,
                enablingTool: 'manage_storage',
              },
            ],
          },
        } as unknown as TurnContext,
      }),
    );
    expect(markup).toContain('Bunch capacity');
    expect(markup).toContain('10/');
    expect(markup).toContain('2400');
    expect(markup).toContain('spoilage ×1.4');
  });

  test('renders the published flower budget cost per cut', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { FloristBench } = await import(
      '../src/components/game/florist-bench.tsx'
    );
    const markup = renderToStaticMarkup(
      React.createElement(FloristBench, {
        context: {
          records: [],
          marketPrices: [],
          domains: ['flower'],
          desks: {
            flowerEnterprise: {
              revenueCents: 120_000,
              labourCents: 30_000,
              coolerCents: 5_000,
              packingCents: 2_000,
              cullLossCents: 3_000,
              costCents: 40_000,
              marginCents: 80_000,
              costPerCutCents: 8_000,
              cullSharePct: 5,
              demandCapBunches: 100,
              settledBunches: 20,
              headroomBunches: 80,
              byCrop: [
                {
                  cropId: 'sunflower',
                  yearIndex: 0,
                  revenueCents: 120_000,
                  labourCents: 30_000,
                  coolerCents: 5_000,
                  packingCents: 2_000,
                  cullLossCents: 3_000,
                  costCents: 40_000,
                  marginCents: 80_000,
                  cutCount: 5,
                  costPerCutCents: 8_000,
                  bunchesOnHand: 10,
                  cullBunches: 1,
                  cullSharePct: 5,
                  demandCapBunches: 100,
                  settledBunches: 20,
                  headroomBunches: 80,
                  costStack: [],
                },
              ],
            },
          },
        } as unknown as TurnContext,
      }),
    );
    expect(markup).toContain('cost per cut $80.00');
    expect(markup).toContain('cost/cut $80.00');
  });
});
