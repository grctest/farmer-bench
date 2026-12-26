/** Round-23 farm/market: per-field weather outlooks and the yard upkeep backlog surface on FarmDesk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  FarmDesk,
  fieldOutlookReadouts,
  upkeepReadout,
} from '../src/components/game/farm-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r23-agent2]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    turnId: 'turn-r23',
    session: { day: 12, phase: 'morning' },
    observation: undefined,
    weather: { today: null, days: [] },
    alerts: [],
    deadlines: [],
    fields: [],
    herds: [],
    workOrders: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    finance: { cashCents: 100_000, debtCents: 0 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    ...overrides,
  } as unknown as TurnContext;
}

const FIELD_OUTLOOKS = [
  {
    fieldId: 'F-001',
    day: 12,
    settled: {
      tMinC: 8,
      tMaxC: 21,
      precipMm: 12,
      relativeHumidityPct: 74,
    },
    forecast: {
      basis: 'advisory-forecast',
      settlementInput: false,
      tMinC: 9,
      tMaxC: 20,
      precipMm: 10,
      relativeHumidityPct: 70,
      band: {
        targetDay: 12,
        horizonDays: 1,
        uncertaintyLabel: 'medium',
        basis: 'advisory-forecast',
        settlementInput: false,
        tMinC: { p10: 7, p50: 9, p90: 11 },
        tMaxC: { p10: 18, p50: 20, p90: 22 },
        precipMm: { p10: 4, p50: 10, p90: 16 },
        et0Mm: { p10: 2, p50: 3, p90: 4 },
        solarMj: { p10: 14, p50: 18, p90: 22 },
        windMs: { p10: 2, p50: 4, p90: 6 },
        relativeHumidityPct: { p10: 65, p50: 70, p90: 75 },
      },
    },
    convectiveCellIntensity: 0.4,
    convectiveCorrelation: 0.7,
    enablingTool: 'get_weather_forecast',
  },
];

const UPKEEP = {
  itemCount: 4,
  dueCount: 2,
  deferredCount: 1,
  debtProxyCents: 123_400,
  enablingTool: 'get_upkeep',
};

describe('round-23 per-field weather outlook', () => {
  test('reads settled values beside the published forecast band', () => {
    const readouts = fieldOutlookReadouts(
      context({
        desks: {
          weather: { today: null, days: [], fieldOutlooks: FIELD_OUTLOOKS },
        },
      }),
    );
    expect(readouts).toHaveLength(1);
    expect(readouts[0]?.fieldId).toBe('F-001');
    expect(readouts[0]?.settledMinC).toBe(8);
    expect(readouts[0]?.forecastPrecipMm).toBe(10);
    expect(readouts[0]?.precipBand).toEqual({ p10: 4, p50: 10, p90: 16 });
    expect(readouts[0]?.uncertaintyLabel).toBe('medium');
    expect(readouts[0]?.settlementInput).toBe(false);
    expect(readouts[0]?.convectiveCorrelation).toBe(0.7);
  });

  test('omits the outlook when the observation published none', () => {
    expect(fieldOutlookReadouts(context())).toEqual([]);
  });

  test('FarmDesk renders the field outlook, band and advisory flag', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({
          desks: {
            weather: { today: null, days: [], fieldOutlooks: FIELD_OUTLOOKS },
          },
        }),
        actions: [],
      }),
    );
    expect(html).toContain('Field weather outlook');
    expect(html).toContain('F-001');
    expect(html).toContain('8/21 °C settled');
    expect(html).toContain('9/20 °C');
    expect(html).toContain('(4-16 mm)');
    expect(html).toContain('advisory only');
    expect(html).toContain('convective cell intensity 0.4');
  });
});

describe('round-23 yard upkeep backlog', () => {
  test('reads the published due and deferred counts with the debt proxy', () => {
    const readout = upkeepReadout(
      context({ desks: { infrastructure: { upkeep: UPKEEP } } }),
    );
    expect(readout?.itemCount).toBe(4);
    expect(readout?.dueCount).toBe(2);
    expect(readout?.deferredCount).toBe(1);
    expect(readout?.debtProxyCents).toBe(123_400);
    expect(readout?.enablingTool).toBe('get_upkeep');
  });

  test('is undefined when the observation publishes no upkeep slice', () => {
    expect(upkeepReadout(context())).toBeUndefined();
    expect(
      upkeepReadout(context({ desks: { infrastructure: {} } })),
    ).toBeUndefined();
  });

  test('FarmDesk renders the backlog counts and debt proxy', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({ desks: { infrastructure: { upkeep: UPKEEP } } }),
        actions: [],
      }),
    );
    expect(html).toContain('Yard upkeep');
    expect(html).toContain('Backlog:');
    expect(html).toContain('2</span> due');
    expect(html).toContain('1</span> deferred');
    expect(html).toContain('$1,234.00');
  });
});
