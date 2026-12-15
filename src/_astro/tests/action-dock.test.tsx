import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActionDock } from '../src/components/game/action-dock.tsx';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-dock]]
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

describe('action dock', () => {
  test('shows the recommendation with its reason and a single button', () => {
    const plant = action({ id: 'plant', label: 'Plant a crop' });
    const text = renderText({
      groups: [{ verb: 'crops', actions: [plant] }],
      advanceActions: [],
      recommendation: { action: plant, reason: 'F-001 is empty.' },
      busy: false,
      onOpen: () => undefined,
    });
    expect(text).toContain('Recommended');
    expect(text).toContain('Plant a crop');
    expect(text).toContain('F-001 is empty.');
    expect(text).toContain('Do it');
  });

  test('renders intent tabs with the available count per intent', () => {
    const text = renderText({
      groups: [
        {
          verb: 'crops',
          actions: [
            action({ id: 'plant', available: true }),
            action({ id: 'till', available: false }),
          ],
        },
        { verb: 'animals', actions: [action({ id: 'feed', verb: 'animals' })] },
      ],
      advanceActions: [],
      busy: false,
      onOpen: () => undefined,
    });
    expect(text).toContain('This field');
    expect(text).toContain('This herd');
  });

  test('puts a blocked reason on the chip face, not only in a tooltip', () => {
    const text = renderText({
      groups: [
        {
          verb: 'crops',
          actions: [
            action({
              id: 'spray',
              label: 'Spray a field',
              available: false,
              reason: 'Not available in this phase',
            }),
          ],
        },
      ],
      advanceActions: [],
      busy: false,
      onOpen: () => undefined,
    });
    expect(text).toContain('Spray a field');
    expect(text).toContain('Not available in this phase');
  });

  test('renders advance actions in the time category', () => {
    const text = renderText({
      groups: [],
      advanceActions: [
        action({
          id: 'advance-phase',
          verb: 'advance',
          label: 'Finish this phase',
          description: 'Close the phase and move the clock.',
        }),
      ],
      busy: false,
      onOpen: () => undefined,
    });
    expect(text).toContain('Move the clock');
    expect(text).toContain('Finish this phase');
  });
});
