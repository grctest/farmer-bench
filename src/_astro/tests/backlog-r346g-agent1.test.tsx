/** Round-346g: shop product rows show the supply shock matching their category. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r346g-agent1]]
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
const { ShopDialog } = await import('../src/components/game/shop-dialog.tsx');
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

describe('shop supply shock chip', () => {
  test('shows the shock effect on a matching product row', async () => {
    const context = {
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
      products: [
        {
          productId: 'seed-corn',
          name: 'Corn seed',
          category: 'seed',
          basePriceCents: 100,
          unit: 'kg',
          stockQuantity: 5,
        },
      ],
      records: [],
      marketPrices: [],
      finance: { cashCents: 10_000, debtCents: 0, operatingLineCents: 0 },
      tools: [],
      roundBudget: { used: 1, left: 4, max: 5 },
      desks: {
        market: {
          events: [],
          recentCloses: [],
          futuresCurve: [],
          supplyShocks: [
            {
              id: 'shock-1',
              shockId: 'seed-export-halt',
              category: 'seed',
              severity: 0.4,
              priceMultiplier: 1.15,
              expiresYearIndex: 0,
              expiresDay: 30,
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const container = await render(
      React.createElement(ShopDialog, {
        open: true,
        context,
        orderProductKey: 'product_id',
        onChoose: () => undefined,
        onClose: () => undefined,
      }),
    );
    const text = container.textContent ?? '';
    expect(text).toContain('Supply shock:');
    expect(text).toContain('×1.15');
  });
});
