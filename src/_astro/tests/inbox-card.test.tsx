import { afterEach, describe, expect, test } from 'bun:test';
import type { InboxEntryView } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#inbox-card]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['localStorage'] = window.localStorage;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { queryByText } = await import('@testing-library/dom');
const { InboxCard } = await import('../src/components/play/inbox-card.tsx');

const act = React.act;

const inbox: readonly InboxEntryView[] = [
  {
    id: 'message-1',
    tool: 'get_weather',
    code: 'OK',
    text: 'Rain expected tomorrow.',
    at: '2026-12-08T06:00:00.000Z',
  },
];

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(element: React.ReactElement): Promise<void> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
}

async function rerender(element: React.ReactElement): Promise<void> {
  if (mounted === undefined) return;
  await act(async () => {
    mounted?.root.render(element);
  });
}

afterEach(async () => {
  if (mounted !== undefined) {
    const { root, container } = mounted;
    await act(async () => {
      root.unmount();
    });
    container.remove();
    mounted = undefined;
  }
  document.body.innerHTML = '';
  window.localStorage.clear();
});

describe('inbox dismissals', () => {
  test('do not leak from one session into the next', async () => {
    window.localStorage.setItem(
      'farmbench:inbox:dismissed:session-a',
      JSON.stringify(['message-1']),
    );
    await render(
      React.createElement(InboxCard, { inbox, sessionId: 'session-a' }),
    );
    expect(queryByText(document.body, 'Rain expected tomorrow.')).toBeNull();

    await rerender(
      React.createElement(InboxCard, { inbox, sessionId: 'session-b' }),
    );
    expect(
      queryByText(document.body, 'Rain expected tomorrow.'),
    ).not.toBeNull();
  });
});
