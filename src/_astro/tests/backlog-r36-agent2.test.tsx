/** Round-36 market sweep: futures curve change-versus-spot column. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FuturesCurveBoard } from '../src/components/game/market-depth.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r36-agent2]]
describe('futures curve change versus spot', () => {
  test('shows the delta under each forward quote', () => {
    const markup = renderToStaticMarkup(
      createElement(FuturesCurveBoard, {
        curves: [
          {
            cropId: 'corn',
            spotCents: 40_000,
            points: [
              { deliveryDay: 30, daysAhead: 30, quoteCents: 42_000 },
              { deliveryDay: 60, daysAhead: 60, quoteCents: 39_000 },
            ],
          },
        ],
      }),
    );
    expect(markup).toContain('+$20.00');
    expect(markup).toContain('-$10.00');
    expect(markup).toContain('change versus spot');
  });
});
