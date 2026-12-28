/** Round-358 agent-2 sweep: the processing wizard shows a sell-raw comparison from the lot quote. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/game?session=A' });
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
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { ProcessingBatchWizard } = await import(
  '../src/components/game/processing-batch-wizard.tsx'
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
    session: {
      day: 10,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 3,
    },
    finance: { cashCents: 100_000, debtCents: 0 },
    weather: { today: null, days: [] },
    fields: [],
    records: [
      {
        id: 'LOT-1',
        kind: 'inventory_lot',
        label: 'Corn lot',
        fields: { productId: 'corn', quantity: 100, unit: 'bu', valueCents: 180_000 },
      },
    ],
    desks: {
      sales: {
        saleableLots: [
          {
            lotId: 'LOT-1',
            cropId: 'corn',
            quantity: 100,
            unit: 'bu',
            netQuoteCentsPerUnit: 600,
          },
        ],
      },
    },
  } as unknown as TurnContext;
}

describe('processing sell-raw comparison', () => {
  test('shows the raw-sale total from the published lot quote', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(ProcessingBatchWizard, {
          context: context(),
          actions: [] as never,
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Next' }));
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Next' }));
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Preview' }));
    });
    expect(container.textContent).toContain('Sell raw instead');
    expect(container.textContent).toContain('$600.00 at $6.00/bu');
  });
});
