/** Round-43 sweep: future-day work-window verdicts render in the weather strip. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WeatherStrip } from '../src/components/game/weather-strip.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r43-agent2]]
describe('weather strip future work windows', () => {
  test('renders the published workWindowForecast chips', () => {
    const markup = renderToStaticMarkup(
      createElement(WeatherStrip, {
        weather: {
          today: {
            workWindow: {
              spray: { status: 'open', code: 'OK' },
              harvest: { status: 'open', code: 'OK' },
              outdoor: { status: 'open', code: 'OK' },
            },
            workWindowForecast: [
              {
                dayOffset: 1,
                yearIndex: 0,
                day: 121,
                spray: { status: 'closed', code: 'TRAFFICABILITY' },
                harvest: { status: 'open', code: 'OK' },
                outdoor: { status: 'restricted', code: 'SMOKE_RESTRICTED' },
              },
            ],
          },
          days: [],
        } as never,
      }),
    );
    expect(markup).toContain('+1d');
    expect(markup).toContain('closed - ground too wet');
    expect(markup).toContain('spray closed - ground too wet');
  });
});
