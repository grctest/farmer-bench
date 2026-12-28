/** Round-299 agent-2 sweep: haul & settle wizard stays open on a receipt stage after confirm. */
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

describe('haul settle receipt stage', () => {
  test('shows a receipt after confirming the delivery form', async () => {
    const base = harnessContext();
    const context = {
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
              wetHoldingHours: 0,
              wetHoldingLimitHours: 24,
              phiViolated: false,
              sampleGradeSuspected: false,
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const actions = [
      {
        id: 'schedule-delivery',
        toolName: 'schedule_delivery',
        label: 'Schedule delivery',
        description: 'Schedule a delivery booking',
        available: true,
        propertyKeys: ['lot_id', 'quantity', 'day'],
      },
    ];
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(HaulSettleWizard, {
          context,
          actions: actions as never,
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Schedule delivery' }),
      );
    });
    expect(container.textContent).toContain('Haul form opened');
  });
});
