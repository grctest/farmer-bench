/** Round-22 farm/market: published weather regime, settlement basis and delivery policy surface on FarmDesk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  deliveryPolicyLine,
  FarmDesk,
  settlementBasisReadout,
  weatherTrafficReadout,
} from '../src/components/game/farm-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r22-agent2]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    turnId: 'turn-r22',
    session: { day: 12, phase: 'morning' },
    observation: undefined,
    weather: { today: {}, days: [] },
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

const TODAY = {
  tMinC: 8,
  tMaxC: 21,
  precipMm: 12,
  et0Mm: 3,
  solarMj: 18,
  windMs: 4,
  relativeHumidityPct: 74,
  isWetDay: true,
  dailyAnchorGapMm: 9.4,
  seasonAnchorGapMm: -22.6,
  trafficabilityByFieldId: {
    'F-001': {
      fieldId: 'F-001',
      trafficable: false,
      reason: 'saturated topsoil',
      sprayCode: 'wet',
      harvestCode: 'wet',
    },
    'F-002': {
      fieldId: 'F-002',
      trafficable: true,
      reason: 'trafficable',
      sprayCode: 'ok',
      harvestCode: 'ok',
    },
  },
  worstCase: {
    fieldId: 'F-001',
    trafficable: false,
    reason: 'saturated topsoil',
    sprayCode: 'wet',
    harvestCode: 'wet',
  },
};

describe('round-22 weather trafficability readout', () => {
  test('surfaces the published wet-day flag, rainfall gaps and worst field', () => {
    const readout = weatherTrafficReadout(
      context({ weather: { today: TODAY, days: [] } }),
    );
    expect(readout?.isWetDay).toBe(true);
    expect(readout?.dailyAnchorGapMm).toBe(9.4);
    expect(readout?.seasonAnchorGapMm).toBe(-22.6);
    expect(readout?.worstFieldId).toBe('F-001');
    expect(readout?.fields).toHaveLength(2);
    expect(readout?.fields[0]?.trafficable).toBe(false);
  });

  test('omits absent weather fields instead of defaulting them', () => {
    expect(
      weatherTrafficReadout(context({ weather: { today: {}, days: [] } })),
    ).toBeUndefined();
    expect(
      weatherTrafficReadout(context({ weather: { today: null, days: [] } })),
    ).toBeUndefined();
  });

  test('FarmDesk renders the trafficability readout and worst field', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({ weather: { today: TODAY, days: [] } }),
        actions: [],
      }),
    );
    expect(html).toContain('Weather &amp; trafficability');
    expect(html).toContain('Wet day:');
    expect(html).toContain('+9.4 mm');
    expect(html).toContain('-22.6 mm');
    expect(html).toContain('First field the ground blocks:');
    expect(html).toContain('F-001');
    expect(html).toContain('not trafficable');
  });
});

describe('round-22 settlement basis disclosure', () => {
  const basis = {
    settlement: {
      basis: 'persisted-settlement-input',
      persistedIds: ['yield:corn', 'cash:operating'],
      projectionIds: ['outlook:corn'],
      forecastIds: ['forecast-2026-014'],
      projectionsExcludedFromSettlement: true,
    },
    advisory: {
      basis: 'advisory-projection',
      settlementInput: false,
      fieldIds: ['F-001'],
      herdIds: ['H-002'],
      forecastFieldIds: ['F-001'],
      note: 'Projections stay advisory and never settle cash.',
    },
  };

  test('reads the published forecast ids and advisory note', () => {
    const readout = settlementBasisReadout(context({ basis }));
    expect(readout?.forecastIds).toEqual(['forecast-2026-014']);
    expect(readout?.persistedIds).toEqual(['yield:corn', 'cash:operating']);
    expect(readout?.projectionsExcludedFromSettlement).toBe(true);
    expect(readout?.advisoryFieldIds).toEqual(['F-001']);
    expect(readout?.advisoryHerdIds).toEqual(['H-002']);
    expect(readout?.advisoryNote).toContain('never settle cash');
  });

  test('FarmDesk cites the forecast ids and advisory note', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({ basis }),
        actions: [],
      }),
    );
    expect(html).toContain('Settlement basis');
    expect(html).toContain('persisted-settlement-input');
    expect(html).toContain('forecast-2026-014');
    expect(html).toContain('Projections stay advisory and never settle cash.');
    expect(html).toContain('herds H-002');
  });
});

describe('round-22 delivery enforcement policy', () => {
  test('names the policy before a delivery is refused', () => {
    const enabled = deliveryPolicyLine(
      context({ desks: { sales: { deliveryEnforcementEnabled: true } } }),
    );
    expect(enabled).toContain('Delivery enforcement is on');
    const off = deliveryPolicyLine(
      context({ desks: { sales: { deliveryEnforcementEnabled: false } } }),
    );
    expect(off).toContain('Delivery enforcement is off');
    expect(
      deliveryPolicyLine(context({ desks: { sales: {} } })),
    ).toBeUndefined();
  });

  test('FarmDesk renders the delivery policy line', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({
          desks: { sales: { deliveryEnforcementEnabled: true } },
        }),
        actions: [],
      }),
    );
    expect(html).toContain('Delivery enforcement is on');
  });
});
