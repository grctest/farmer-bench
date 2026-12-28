/** Round-349e agent-2 sweep: CoverMixRow offers a termination control guarded by the window. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FieldPassPlanner } from '../src/components/game/field-pass-planner.tsx';

function fields() {
  return [
    {
      id: 'F-1',
      coverMix: {
        forageKgHa: 1200,
        stage: 'growing',
        nextTool: 'terminate_crop',
        terminationWindow: { startDay: 60, endDay: 151 },
      },
    },
  ];
}

describe('cover-mix terminate control', () => {
  test('offers Terminate cover inside the window', () => {
    const html = renderToStaticMarkup(
      createElement(FieldPassPlanner, {
        fields: fields(),
        today: 100,
        onOpen: () => undefined,
      }),
    );
    expect(html).toContain('Terminate cover');
    expect(html).not.toContain('Outside the termination window');
  });

  test('disables Terminate cover with a reason outside the window', () => {
    const html = renderToStaticMarkup(
      createElement(FieldPassPlanner, {
        fields: fields(),
        today: 40,
        onOpen: () => undefined,
      }),
    );
    expect(html).toContain('Outside the termination window (day 60-151)');
  });
});
