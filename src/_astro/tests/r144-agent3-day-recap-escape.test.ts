/** Round 144: day recap closes on Escape. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
window.requestAnimationFrame = (() => 0) as unknown as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() => undefined) as unknown as typeof window.cancelAnimationFrame;
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['ResizeObserver'] = window.ResizeObserver;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { DayRecapDialog } = await import('../src/components/game/day-recap-dialog.tsx');
const act = React.act;

// @lat: [[unit-dashboard-web#Web dashboard tests#r144-agent3-day-recap-escape]]
describe('day recap escape', () => {
  test('calls onClose on Escape', async () => {
    let closed = false;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        React.createElement(DayRecapDialog, {
          open: true,
          day: 4,
          nextDay: 5,
          delta: { cashDeltaCents: 0, newMessages: 0 } as never,
          suggestions: [],
          context: { session: { phase: 'morning', day: 5, yearIndex: 0 } } as unknown as TurnContext,
          onClose: () => {
            closed = true;
          },
        }),
      );
    });
    await act(async () => {
      fireEvent.keyDown(getByRole(container, 'dialog'), { key: 'Escape' });
    });
    expect(closed).toBe(true);
    await act(async () => root.unmount());
    container.remove();
  });
});
