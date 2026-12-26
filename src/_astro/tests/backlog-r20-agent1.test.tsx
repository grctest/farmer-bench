/** Round-20 weather-strip convective cell and heat-spike uplift rendering. */
import { describe, expect, test } from 'bun:test';
import type { WeatherView } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r20-agent1]]
const React = await import('react');
const { renderToStaticMarkup } = await import('react-dom/server');
const { WeatherStrip } = await import(
  '../src/components/game/weather-strip.tsx'
);

const weather: WeatherView = {
  today: null,
  days: [
    {
      offset: 0,
      day: 200,
      tMinC: 17,
      tMaxC: 30,
      precipMm: 4,
      windMs: 3,
      relativeHumidityPct: 62,
      solarMj: 19,
      basis: 'settled',
      heatSpikeUpliftC: 6.4,
      convectiveCell: { xM: 1200, yM: -3400, intensity: 0.72 },
    },
  ],
};

describe('weather strip convective cell and spike uplift', () => {
  test('renders the daily cell intensity, centroid chip and spike uplift', () => {
    const html = renderToStaticMarkup(
      React.createElement(WeatherStrip, { weather }),
    );
    expect(html).toContain('cell 72%');
    expect(html).toContain('cell (1200, -3400)');
    expect(html).toContain('heat spike +6.4°C');
  });
});
