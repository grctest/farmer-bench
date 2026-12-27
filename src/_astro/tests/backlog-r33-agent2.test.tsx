/** Round-33 protocol sweep: forecast filing and realised fields render. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarketingSignals } from '../src/components/game/market-depth.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r33-agent2]]
describe('marketing forecast filing and realised fields', () => {
  test('renders day filed, realized value and scoring day', () => {
    const markup = renderToStaticMarkup(
      createElement(MarketingSignals, {
        marketing: {
          planStatus: null,
          targets: 0,
          adviceSignal: null,
          forecasts: [
            {
              id: 'FC-1',
              topic: 'price',
              subjectId: 'corn',
              forecastValue: 450,
              unit: 'c/bu',
              yearIndex: 0,
              day: 120,
              horizonDays: 30,
              resolved: true,
              resolvedYearIndex: 0,
              resolvedDay: 150,
              realizedValue: 432,
              error: 18,
            },
          ],
        },
        buyerTerms: undefined,
      }),
    );
    expect(markup).toContain('filed day 120 y0');
    expect(markup).toContain('realized 432');
    expect(markup).toContain('scored day 150');
  });
});
