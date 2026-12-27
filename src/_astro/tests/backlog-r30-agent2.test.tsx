/** Round-30 apiary/market sweep: the Water tab and water readouts. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r30-agent2]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
window.requestAnimationFrame = (() =>
  0) as unknown as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() =>
  undefined) as unknown as typeof window.cancelAnimationFrame;
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['ResizeObserver'] = window.ResizeObserver;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { ApiaryDesk } = await import('../src/components/game/apiary-desk.tsx');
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

describe('apiary desk water tab', () => {
  test('renders the water reserve, cover and refill cost per hive', async () => {
    const container = await render(
      React.createElement(ApiaryDesk, {
        context: {
          session: {
            day: 100,
            yearIndex: 1,
            horizonDays: 365,
            phase: 'morning',
            roundsLeft: 3,
          },
          finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
          weather: {
            today: {
              tMaxC: 24,
              tMinC: 12,
              windMs: 3,
              precipMm: 0,
              relativeHumidityPct: 55,
            },
            days: [],
          },
          fields: [],
          herds: [],
          machines: [],
          workers: [],
          housings: [],
          inventory: [],
          crops: [],
          products: [],
          records: [],
          marketPrices: [],
          alerts: [],
          deadlines: [],
          workOrders: [],
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {
            apiary: {
              hives: [
                {
                  colonyId: 'B-001',
                  healthPct: 82,
                  honeyKg: 12.5,
                  queenStatus: 'queenright',
                  inBloom: true,
                  waterL: 18,
                  waterCapacityL: 20,
                  waterCoverDays: 4,
                  waterDrawLPerDay: 3,
                  waterHaulCostCents: 12_00,
                  waterStressed: true,
                },
              ],
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    await act(async () => {
      fireEvent.click(getByRole(container, 'tab', { name: 'Water' }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Water reserve');
    expect(text).toContain('18 L of 20 L');
    expect(text).toContain('Cover days');
    expect(text).toContain('4 d');
    expect(text).toContain('Daily draw');
    expect(text).toContain('3 L/day');
    expect(text).toContain('Refill cost');
    expect(text).toContain('$12.00');
  });
});
