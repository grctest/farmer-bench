import { afterEach, describe, expect, test } from 'bun:test';

// @lat: [[unit-dashboard-web#Web dashboard tests#use-hotkeys]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/game' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { useHotkeys } = await import('../src/hooks/use-hotkeys.ts');
type HotkeyHandlers = Parameters<typeof useHotkeys>[0];

const act = React.act;

function Harness({ handlers }: { handlers: HotkeyHandlers }) {
  useHotkeys(handlers);
  return null;
}

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(handlers: HotkeyHandlers): Promise<void> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(React.createElement(Harness, { handlers }));
  });
}

async function rerender(handlers: HotkeyHandlers): Promise<void> {
  if (mounted === undefined) return;
  await act(async () => {
    mounted?.root.render(React.createElement(Harness, { handlers }));
  });
}

function press(
  key: string,
  init: { repeat?: boolean; target?: EventTarget } = {},
): void {
  const event = new window.KeyboardEvent('keydown', {
    key,
    repeat: init.repeat ?? false,
    bubbles: true,
    cancelable: true,
  });
  const target = (init.target ?? window) as unknown as EventTarget;
  target.dispatchEvent(event as unknown as Event);
}

function counters() {
  const state = { advance: 0, rest: 0, help: 0, tray: [] as string[] };
  const handlers: HotkeyHandlers = {
    onAdvance: () => {
      state.advance += 1;
    },
    onRest: () => {
      state.rest += 1;
    },
    onHelp: () => {
      state.help += 1;
    },
    onTray: (tab) => {
      state.tray.push(tab);
    },
  };
  return { state, handlers };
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
});

describe('useHotkeys', () => {
  test('ignores a held key', async () => {
    const { state, handlers } = counters();
    await render(handlers);
    press('n');
    expect(state.advance).toBe(1);
    press('n', { repeat: true });
    press('n', { repeat: true });
    expect(state.advance).toBe(1);
  });

  test('blocks advance and rest while a submission is in flight', async () => {
    const { state, handlers } = counters();
    await render({ ...handlers, inFlight: true });
    press('n');
    press('r');
    expect(state.advance).toBe(0);
    expect(state.rest).toBe(0);
    press('?');
    press('j');
    expect(state.help).toBe(1);
    expect(state.tray).toEqual(['journal']);
  });

  test('allows advance again once the submission settles', async () => {
    const { state, handlers } = counters();
    await render({ ...handlers, inFlight: true });
    press('n');
    expect(state.advance).toBe(0);
    await rerender({ ...handlers, inFlight: false });
    press('n');
    expect(state.advance).toBe(1);
  });

  test('ignores shortcuts while typing or behind a modal', async () => {
    const { state, handlers } = counters();
    await render(handlers);
    const input = document.createElement('input');
    document.body.appendChild(input);
    press('n', { target: input });
    expect(state.advance).toBe(0);
    const modal = document.createElement('div');
    modal.setAttribute('aria-modal', 'true');
    document.body.appendChild(modal);
    press('n');
    expect(state.advance).toBe(0);
  });
});
