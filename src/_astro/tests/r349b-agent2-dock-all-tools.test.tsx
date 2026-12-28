/** Round-349b agent-2 sweep: the action dock footer opens the full tool index. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActionDock } from '../src/components/game/action-dock.tsx';
import type { GameActionView } from '../src/game/types.ts';

function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'act',
    verb: 'crops',
    label: 'Do a chore',
    description: 'Do the chore.',
    toolName: 'do_chore',
    propertyKeys: [],
    suggestedValues: {},
    available: true,
    targets: [],
    inputs: [],
    ...overrides,
  };
}

function renderText(props: Parameters<typeof ActionDock>[0]): string {
  const markup = renderToStaticMarkup(createElement(ActionDock, props));
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window.document.body.textContent ?? '';
}

describe('action dock all tools control', () => {
  test('offers an All tools button when a tool-index handler is passed', () => {
    const text = renderText({
      groups: [{ verb: 'crops', actions: [action({ id: 'plant' })] }],
      advanceActions: [],
      busy: false,
      onOpen: () => undefined,
      onOpenToolIndex: () => undefined,
    });
    expect(text).toContain('All tools');
    expect(text).toContain('specialist or rare action');
  });

  test('stays hidden without a tool-index handler', () => {
    const text = renderText({
      groups: [{ verb: 'crops', actions: [action({ id: 'plant' })] }],
      advanceActions: [],
      busy: false,
      onOpen: () => undefined,
    });
    expect(text).not.toContain('All tools');
  });
});
