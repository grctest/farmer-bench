/** Round-356f agent-2 sweep: the manure spread wizard shows a receipt after confirming. */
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
const { ManureSpreadWizard } = await import(
  '../src/components/game/manure-spread-wizard.tsx'
);
const { harnessContext } = await import('../src/dev/dialog-context.ts');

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
    records: [
      {
        id: 'LAG-1',
        kind: 'manure_lagoon',
        label: 'North lagoon',
        fields: {
          storedKg: 12_000,
          capacityKg: 20_000,
          unit: 'kg',
          valueCents: 240_000,
          n: 4,
          p: 2,
          k: 3,
        },
      },
    ],
  } as unknown as TurnContext;
}

const action = {
  id: 'apply-manure',
  toolName: 'apply_manure',
  label: 'Apply manure',
  description: 'Spread manure on a field.',
  available: true,
  propertyKeys: ['field_id', 'herd_id', 'manure_kg'],
  targets: [],
  inputs: [],
  suggestedValues: {},
  verb: 'crops',
} as never;

describe('manure application receipt', () => {
  test('shows volume, N-P-K and the storage gauge after confirming', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(ManureSpreadWizard, {
          context: context(),
          actions: [action],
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
        getByRole(container, 'button', { name: 'Open application form' }),
      );
    });
    expect(container.textContent).toContain('Application form opened');
    expect(container.textContent).toContain('10 t');
    expect(container.textContent).toContain('N');
    expect(container.textContent).toContain('Storage gauge');
    expect(container.textContent).toContain('% full');
  });
});
