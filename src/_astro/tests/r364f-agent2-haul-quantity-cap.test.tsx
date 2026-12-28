/** Round-364f agent-2 sweep: the haul wizard bounds the quantity by the receiver's free capacity. */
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
          capacityUnits: 120,
          bookedUnits: 100,
        },
      },
    },
  } as unknown as TurnContext;
}

describe('haul quantity receiver capacity cap', () => {
  test('shows the receiver free capacity and caps the quantity there', async () => {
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
    expect(container.textContent).toContain('Receiver free capacity: 20 bu');
    expect(container.textContent).toContain('the quantity is capped there');
    const input = getByRole(container, 'spinbutton', {
      name: 'Quantity to deliver',
    }) as HTMLInputElement;
    expect(Number(input.value)).toBe(20);
  });
});
