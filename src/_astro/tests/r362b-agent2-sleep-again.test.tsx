/** Round-362b agent-2 sweep: the boundary receipt offers a return-to-sleep action after a wake. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { Hud } from '../src/components/game/farm-summary.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

function render(options: { onSleep?: () => void }): string {
  return renderToStaticMarkup(
    createElement(Hud, {
      context: harnessContext() as unknown as TurnContext,
      farmName: 'Sunrise Acres',
      receipt: ['Slept 3 days; woke at day 45.'],
      ...(options.onSleep === undefined ? {} : { onSleep: options.onSleep }),
    }),
  );
}

describe('boundary receipt sleep again', () => {
  test('offers a Sleep again button when the sleep action is wired', () => {
    const html = render({ onSleep: () => undefined });
    expect(html).toContain('Boundary receipt');
    expect(html).toContain('Sleep again');
  });

  test('omits the button on a read-only surface', () => {
    expect(render({})).not.toContain('Sleep again');
  });
});
