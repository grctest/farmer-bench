import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['localStorage'] = window.localStorage;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { WorkforcePanel } = await import(
  '../src/components/game/workforce-panel.tsx'
);
const act = React.act;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('crew panel automation labour', () => {
  test('shows published automation hours saved and still required', async () => {
    const context = {
      workers: [],
      tools: [],
      desks: {
        infrastructure: {
          automation: {
            labour: {
              hoursSavedPerDay: 1.5,
              hoursStillRequiredPerDay: 0.5,
              netHoursSavedPerDay: 1,
            },
          },
        },
      },
    } as unknown as TurnContext;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        React.createElement(WorkforcePanel, {
          context,
          onUseTool: () => undefined,
        }),
      );
    });
    expect(container.textContent).toContain('1.5 h/day saved');
    expect(container.textContent).toContain('0.5 h/day still needed');
    await act(async () => root.unmount());
  });
});
