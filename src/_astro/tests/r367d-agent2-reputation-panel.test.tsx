/** Round-367d agent-2 sweep: the office counterparty tab shows a reputation panel from the buyer standing slice. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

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
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { OfficeDialog } = await import(
  '../src/components/game/office-dialog.tsx'
);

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

function context(): TurnContext {
  return {
    session: { day: 3, phase: 'plan', yearIndex: 0 },
    calendar: { yearIndex: 0 },
    tools: [],
    fields: [],
    herds: [],
    housings: [],
    records: [],
    alerts: [],
    deadlines: [],
    marketPrices: [],
    inventory: [],
    workers: [],
    parlourCrew: [],
    finance: {
      cashCents: 100_000,
      debtCents: 0,
      navCents: 100_000,
      operatingLineCents: 50_000,
    },
    roundBudget: { left: 4 },
    desks: {
      sales: {
        buyerStanding: {
          counterparties: [
            {
              counterpartyId: 'elevator_a',
              score: 82,
              band: 'strong',
              priceMultiplier: 1.05,
            },
          ],
          feeBands: [],
        },
      },
    },
  } as unknown as TurnContext;
}

describe('office reputation panel', () => {
  test('shows score, band and multiplier on the counterparty tab', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(OfficeDialog, {
          open: true,
          focus: { tab: 'counterparty' },
          context: context(),
          detail: undefined,
          actions: [] as never,
          onOpenAction: () => undefined,
          onOpenToolIndex: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Reputation');
    expect(text).toContain('score 82');
    expect(text).toContain('strong');
    expect(text).toContain('×1.05');
  });
});
