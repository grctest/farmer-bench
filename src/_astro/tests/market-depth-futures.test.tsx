import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FuturesCurveBoard } from '../src/components/game/market-depth.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#market-depth-futures]]
describe('FuturesCurveBoard shape label', () => {
  test('names contango when deferred quotes rise above the front', () => {
    const html = renderToStaticMarkup(
      createElement(FuturesCurveBoard, {
        curves: [
          {
            cropId: 'corn',
            spotCents: 460,
            points: [
              { deliveryDay: 10, daysAhead: 30, quoteCents: 470 },
              { deliveryDay: 40, daysAhead: 60, quoteCents: 485 },
            ],
          },
        ],
      }),
    );
    expect(html).toContain('contango');
  });

  test('names backwardation when deferred quotes fall', () => {
    const html = renderToStaticMarkup(
      createElement(FuturesCurveBoard, {
        curves: [
          {
            cropId: 'corn',
            spotCents: 460,
            points: [
              { deliveryDay: 10, daysAhead: 30, quoteCents: 470 },
              { deliveryDay: 40, daysAhead: 60, quoteCents: 452 },
            ],
          },
        ],
      }),
    );
    expect(html).toContain('backwardation');
  });
});
