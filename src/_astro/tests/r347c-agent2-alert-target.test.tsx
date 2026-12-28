/** Round-347c agent-2 sweep: an alert's enabling tool carries its zone/field target. */
import { afterEach, describe, expect, test } from 'bun:test';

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
const { getByRole } = await import('@testing-library/dom');
const { AlertsTab } = await import('../src/components/game/journal-panel.tsx');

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

describe('alert enabling tool target', () => {
  test('passes the alert zone/field id through onOpenTool', async () => {
    const calls: [string, string | undefined][] = [];
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(AlertsTab, {
          alerts: [
            {
              id: 'alert-1',
              kind: 'field',
              message: 'F-001 is low on moisture',
              severity: 'medium',
              enablingTool: 'irrigate_field',
              data: { fieldId: 'F-001' },
            },
          ],
          records: [],
          onOpenTool: (tool: string, targetId?: string) => {
            calls.push([tool, targetId]);
          },
        }),
      );
    });
    const button = getByRole(container, 'button', { name: /irrigate/i });
    await act(async () => {
      button.click();
    });
    expect(calls).toEqual([['irrigate_field', 'F-001']]);
  });
});
