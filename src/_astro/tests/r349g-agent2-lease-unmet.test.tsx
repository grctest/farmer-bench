/** Round-349g agent-2 sweep: the lease renewal wizard names the first unmet obligation. */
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
const { LeaseRenewalWizard } = await import(
  '../src/components/game/lease-renewal-wizard.tsx'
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

const context = {
  session: { day: 10, roundsLeft: 4 },
  records: [
    {
      id: 'L-1',
      kind: 'lease',
      label: 'Home place',
      fields: { annualRentCents: 400_000, acres: 160, status: 'active' },
    },
  ],
  desks: {},
} as unknown as TurnContext;

describe('lease renewal unmet obligation', () => {
  test('shows the reason and disables the confirm when the action is blocked', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(LeaseRenewalWizard, {
          context,
          actions: [
            {
              id: 'renew',
              toolName: 'renew_lease',
              label: 'Renew the lease',
              description: 'Renew a lease.',
              available: false,
              reason: 'Lease notice window has not opened.',
              propertyKeys: ['lease_id', 'term'],
            },
          ] as never,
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
    expect(container.textContent).toContain(
      'First unmet obligation: Lease notice window has not opened.',
    );
    const confirm = getByRole(container, 'button', {
      name: 'Open renewal form',
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
  });
});
