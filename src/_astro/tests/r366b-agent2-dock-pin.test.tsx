/** Round-366b agent-2 sweep: the Action dock chips can be pinned into favoriteToolsStore. */
import { afterEach, describe, expect, test } from 'bun:test';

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
const { ActionDock } = await import(
  '../src/components/game/action-dock.tsx'
);
const { favoriteToolsStore } = await import('../src/state/ui-state.ts');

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
  favoriteToolsStore.set([]);
});

const action = {
  id: 'plant',
  toolName: 'plant_field',
  verb: 'plant',
  label: 'Plant a crop',
  description: 'Plant a crop into a field.',
  available: true,
  propertyKeys: [],
  suggestedValues: {},
  targets: [],
  inputs: [],
} as never;

describe('action dock pinning', () => {
  test('pins a chore tool into favoriteToolsStore from its chip', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(ActionDock, {
          groups: [{ verb: 'plant', actions: [action] }],
          advanceActions: [] as never,
          busy: false,
          onOpen: () => undefined,
        }),
      );
    });
    const pin = getByRole(container, 'button', {
      name: 'Pin Plant a crop',
    });
    await act(async () => {
      fireEvent.click(pin);
    });
    expect(favoriteToolsStore.get()).toContain('plant_field');
    expect(getByRole(container, 'button', { name: 'Unpin Plant a crop' })).toBeTruthy();
  });
});
