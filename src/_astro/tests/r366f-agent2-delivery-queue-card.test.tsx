/** Round-366f agent-2 sweep: the haul delivery step shows the receiver's queue card. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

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
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { harnessContext } = await import('../src/dev/dialog-context.ts');
const { HaulSettleWizard } = await import(
  '../src/components/game/haul-settle-wizard.tsx'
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
  const base = harnessContext();
  return {
    ...base,
    desks: {
      ...(base.desks ?? {}),
      sales: {
        ...(base.desks?.sales ?? {}),
        saleableLots: [
          {
            lotId: 'L-1',
            cropId: 'corn',
            quantity: 100,
            unit: 'bu',
            grade: 'No. 2',
            basePriceCentsPerUnit: 450,
            netQuoteCentsPerUnit: 440,
            moisturePct: 15,
          },
        ],
        elevator: {
          slots: [],
          queueDays: 2,
          queueWaitHours: 5,
        },
      },
    },
  } as unknown as TurnContext;
}

describe('delivery queue card', () => {
  test('shows the elevator queue days and ETA on the delivery step', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(HaulSettleWizard, {
          context: context(),
          actions: [] as never,
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    expect(container.textContent).toContain('Delivery queue');
    expect(container.textContent).toContain('Queue 2 days');
    expect(container.textContent).toContain('ETA 5 h');
  });
});
