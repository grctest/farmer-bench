/** Round-356g agent-2 sweep: the manure wizard exposes the application method and incorporation timer. */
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

const action = {
  id: 'apply-manure',
  toolName: 'apply_manure',
  label: 'Apply manure',
  description: 'Spread manure on a field.',
  available: true,
  propertyKeys: [
    'field_id',
    'herd_id',
    'manure_kg',
    'application_method',
    'hours_to_incorporation',
  ],
  targets: [],
  inputs: [],
  suggestedValues: {},
  verb: 'crops',
} as never;

describe('manure application method control', () => {
  test('exposes the method choice and timer, and carries the chosen method into the preview', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(ManureSpreadWizard, {
          context: harnessContext() as unknown as TurnContext,
          actions: [action],
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    const method = getByRole(container, 'combobox', {
      name: 'Application method',
    }) as HTMLSelectElement;
    expect(method.value).toBe('incorporated_within_1_to_4_days');
    expect(container.textContent).toContain('Hours to incorporation');
    await act(async () => {
      fireEvent.change(method, { target: { value: 'surface_broadcast' } });
    });
    expect(container.textContent).not.toContain('Hours to incorporation');
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    expect(container.textContent).toContain('Application method');
    expect(container.textContent).toContain('surface broadcast');
  });
});
