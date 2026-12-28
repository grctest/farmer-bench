/** Round-352f agent-2 sweep: the manure spread storage picker names kind, stored kg and capacity. */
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
        fields: { storedKg: 12_000, capacityKg: 20_000, unit: 'kg' },
      },
    ],
  } as unknown as TurnContext;
}

describe('manure storage picker', () => {
  test('names the storage kind, stored mass and capacity', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(ManureSpreadWizard, {
          context: context(),
          actions: [],
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    const select = container.querySelector(
      'select[aria-label="Storage source"]',
    );
    expect(select?.textContent).toContain('North lagoon');
    expect(select?.textContent).toContain('manure_lagoon');
    expect(select?.textContent).toContain('12000 kg stored');
    expect(select?.textContent).toContain('/ 20000 kg');
    expect(select?.textContent).toContain('60%');
  });
});
