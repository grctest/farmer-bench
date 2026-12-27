/** Round-132 agent-2 sweep: weather strip renders the storm outlook. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { WeatherView } from '../src/api/types.ts';
import { WeatherStrip } from '../src/components/game/weather-strip.tsx';

describe('weather strip storm outlook', () => {
  test('renders upcoming hazard steps with their countdown', () => {
    const weather = {
      today: {
        tMinC: 12,
        tMaxC: 22,
        precipMm: 0,
        et0Mm: 2,
        solarMj: 10,
        windMs: 2,
        relativeHumidityPct: 60,
        stormOutlook: {
          campaignId: 'derecho_recovery',
          steps: [
            {
              kind: 'derecho',
              startDay: 32,
              endDay: 32,
              severity: 0.9,
              active: false,
              daysUntilStart: 2,
            },
          ],
        },
      },
      days: [],
    } as unknown as WeatherView;
    const html = renderToStaticMarkup(
      createElement(WeatherStrip, { weather }),
    );
    expect(html).toContain('storm outlook:');
    expect(html).toContain('derecho in 2d');
  });
});
