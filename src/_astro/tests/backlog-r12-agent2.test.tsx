/** Round-12 market option chain surface. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OptionChainBoard, PositionBook } from '../src/components/game/market-depth.tsx';
import { receiptLinesFromDetails } from '../src/game/settlement-preview.ts';
import type {
  MarketPositionsView,
  OptionContractOfferView,
} from '../src/game/desk-views.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r12-agent2]]
const contracts: OptionContractOfferView[] = [
  {
    id: 'opt-corn-call-dec',
    name: 'Corn December call',
    underlyingCropId: 'corn',
    kind: 'call',
    unit: 'bu',
    contractSize: 5000,
    minStrikeCents: 400,
    maxStrikeCents: 800,
    premiumPct: 4,
    marginPct: 15,
    expiryMonth: 11,
    expiryDay: 20,
  },
];

describe('option chain board', () => {
  test('renders strikes, premium, margin, expiry and worst-case loss', () => {
    const html = renderToStaticMarkup(
      createElement(OptionChainBoard, {
        contracts,
        spotByCrop: new Map([['corn', 500]]),
      }),
    );
    expect(html).toContain('Option chain');
    expect(html).toContain('Corn December call');
    expect(html).toContain('$4.00');
    expect(html).toContain('$8.00');
    expect(html).toContain('4%');
    expect(html).toContain('15%');
    expect(html).toContain('11/20');
    expect(html).toContain('$800.00');
    expect(html).toContain('$3,000.00');
    expect(html).toContain('spot $5.00');
  });

  test('renders nothing when the catalog publishes no option series', () => {
    const html = renderToStaticMarkup(
      createElement(OptionChainBoard, { contracts: [] }),
    );
    expect(html).toBe('');
  });
});

describe('position book cap indicator', () => {
  test('states how many positions were sliced out of the view', () => {
    const positions: MarketPositionsView = {
      futures: [
        {
          id: 'FUT-1',
          cropId: 'corn',
          side: 'long',
          quantityBu: 1000,
          entryPriceCents: 500,
          markCents: 510,
          unrealizedCents: 10_000,
          marginCents: 40_000,
          marginAssetCents: 40_000,
          marginCallRisk: false,
          expiryDay: 120,
          expiryYearIndex: 0,
        },
      ],
      options: [],
      futuresTotal: 6,
    };
    const html = renderToStaticMarkup(
      createElement(PositionBook, { positions }),
    );
    expect(html).toContain('Showing 1 of 6 futures and 0 options.');
  });
});

describe('contract settlement receipt lines', () => {
  test('itemizes shrink, drying, shortfall and price from a settlements array', () => {
    const lines = receiptLinesFromDetails({
      settlements: [
        {
          cropId: 'corn',
          priceCentsPerUnit: 500,
          deliveredQuantity: 1000,
          scaleShrinkQuantity: 25,
          dryingFeeCents: 1_200,
          shortfallQuantity: 10,
          settlementCents: 480_000,
        },
      ],
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Price per unit')).toBe('$5.00');
    expect(byLabel.get('Scale shrink')).toBe('25');
    expect(byLabel.get('Drying fee')).toBe('$12.00');
    expect(byLabel.get('Shortfall')).toBe('10');
    expect(byLabel.get('Settlement')).toBe('$4,800.00');
  });
});
