import { afterEach, describe, expect, test } from 'bun:test';

// @lat: [[unit-dashboard-web#Web dashboard tests#use-focus-trap]]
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
const { useFocusTrap } = await import('../src/hooks/use-focus-trap.ts');

const act = React.act;

function Trap({ active, controls = true }: { active: boolean; controls?: boolean }) {
  const ref = useFocusTrap<HTMLDivElement>(active);
  return React.createElement(
    'div',
    { ref, role: 'dialog', id: 'trap' },
    controls
      ? [
          React.createElement('button', { key: 'first', id: 'first' }, 'First'),
          React.createElement('button', { key: 'second', id: 'second' }, 'Second'),
        ]
      : 'No controls here.',
  );
}

let root: ReturnType<typeof createRoot> | undefined;
let container: HTMLElement | undefined;

async function render(active: boolean, controls = true): Promise<void> {
  if (root === undefined) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  }
  await act(async () => {
    root?.render(React.createElement(Trap, { active, controls }));
  });
}

function tab(shiftKey = false): void {
  document.dispatchEvent(
    new window.KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey,
      bubbles: true,
      cancelable: true,
    }) as unknown as Event,
  );
}

afterEach(async () => {
  if (root !== undefined) {
    const current = root;
    await act(async () => {
      current.unmount();
    });
    root = undefined;
  }
  container?.remove();
  container = undefined;
  document.body.innerHTML = '';
});

describe('useFocusTrap', () => {
  test('moves focus into the dialog and wraps Tab at both ends', async () => {
    await render(true);
    expect(document.activeElement?.id).toBe('first');
    document.getElementById('second')?.focus();
    tab();
    expect(document.activeElement?.id).toBe('first');
    tab(true);
    expect(document.activeElement?.id).toBe('second');
  });

  test('holds focus on a dialog that has no controls', async () => {
    await render(true, false);
    expect(document.activeElement?.id).toBe('trap');
    tab();
    expect(document.activeElement?.id).toBe('trap');
  });

  test('restores the previous focus when the dialog closes', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    await render(true);
    expect(document.activeElement?.id).toBe('first');
    await render(false);
    expect(document.activeElement).toBe(opener);
  });
});
