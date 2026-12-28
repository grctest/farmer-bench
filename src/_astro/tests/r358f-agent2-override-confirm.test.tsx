/** Round-358f agent-2 sweep: the manure override needs an explicit second confirmation and stays off by default. */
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
  propertyKeys: ['field_id', 'herd_id', 'manure_kg'],
  targets: [],
  inputs: [],
  suggestedValues: {},
  verb: 'crops',
} as never;

describe('manure override confirmation', () => {
  test('keeps the override off until a second confirmation', async () => {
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
    await act(async () => {
      fireEvent.change(
        getByRole(container, 'spinbutton', {
          name: 'Distance to water or well in metres',
        }),
        { target: { value: '10' } },
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    expect(container.textContent).toContain('Cannot apply');
    expect(container.textContent).not.toContain('Override confirmed');
    const checkbox = getByRole(container, 'checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    await act(async () => {
      fireEvent.click(checkbox);
    });
    expect(container.textContent).toContain('Confirm override');
    expect(container.textContent).not.toContain('Override confirmed');
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Confirm override' }),
      );
    });
    expect(container.textContent).toContain('Override confirmed');
  });
});
