import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BuyerBoard,
  PositionBook,
  SaleableLots,
} from '../src/components/game/market-depth.tsx';

function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

describe('market depth', () => {
  test('saleable lots show quality, quote and a sell affordance', () => {
    const window = render(
      createElement(SaleableLots, {
        lots: [
          {
            lotId: 'LOT-1',
            cropId: 'corn',
            quantity: 120,
            unit: 'bu',
            grade: 'No. 2',
            basePriceCentsPerUnit: 450,
            netQuoteCentsPerUnit: 438,
            moisturePct: 15.5,
            testWeightLbPerBu: 56,
            wetHoldingHours: 4,
            wetHoldingLimitHours: 24,
            inspectionRecommended: true,
            phiViolated: false,
            sampleGradeSuspected: false,
            enablingTool: 'sell_spot',
          },
        ],
        onSell: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('LOT-1');
    expect(text).toContain('corn');
    expect(text).toContain('No. 2');
    expect(text).toContain('$4.38');
    expect(text).toContain('15.5%');
    expect(window.document.querySelector('button')).not.toBeNull();
    expect(window.document.body.textContent).not.toContain('undefined');
  });

  test('saleable lots explain an empty board', () => {
    const text = render(createElement(SaleableLots, { lots: [] })).document.body
      .textContent;
    expect(text).toContain('No saleable lots');
  });

  test('buyer board lists standing, fee bands and elevator queue', () => {
    const text = render(
      createElement(BuyerBoard, {
        standing: {
          counterparties: [
            {
              counterpartyId: 'COOP-1',
              score: 72,
              band: 'trusted',
              priceMultiplier: 1.03,
            },
          ],
          feeBands: [{ kind: 'handling', label: 'Handling', cents: 12 }],
        },
        elevator: {
          slots: [
            {
              slotId: 'S-1',
              elevatorId: 'EL-1',
              day: 12,
              capacityUnits: 100,
              bookedUnits: 40,
              availableUnits: 60,
            },
          ],
          capacityUnits: 100,
          bookedUnits: 40,
          queueDays: 2,
          handlingCentsPerBu: 12,
          freightCentsPerKm: 5,
          queueCostCentsPerHour: 250,
        },
      }),
    ).document.body.textContent;
    expect(text).toContain('COOP-1');
    expect(text).toContain('trusted');
    expect(text).toContain('score 72');
    expect(text).toContain('Handling');
    expect(text).toContain('$0.12');
    expect(text).toContain('2 days');
    expect(text).toContain('60 free');
    expect(text).toContain('$2.50/h');
  });

  test('position book flags margin risk and option status', () => {
    const text = render(
      createElement(PositionBook, {
        positions: {
          futures: [
            {
              id: 'FUT-1',
              cropId: 'corn',
              side: 'short',
              quantityBu: 5_000,
              entryPriceCents: 450,
              markCents: 470,
              unrealizedCents: -10_000,
              marginCents: 20_000,
              marginAssetCents: 8_000,
              marginCallRisk: true,
              expiryDay: 20,
              expiryYearIndex: 0,
            },
          ],
          options: [
            {
              id: 'OPT-1',
              cropId: 'corn',
              kind: 'put',
              side: 'long',
              quantity: 2,
              strikeCentsPerUnit: 450,
              premiumCentsPerUnit: 18,
              markValueCents: 2_100,
              status: 'open',
            },
          ],
        },
      }),
    ).document.body.textContent;
    expect(text).toContain('FUT-1');
    expect(text).toContain('short');
    expect(text).toContain('high');
    expect(text).toContain('Margin cover');
    expect(text).toContain('OPT-1');
    expect(text).toContain('long put');
    expect(text).toContain('$21.00');
  });
});

describe('marketing signals', () => {
  test('shows plan, advice provenance, forecasts and contract terms', async () => {
    const { MarketingSignals } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(MarketingSignals, {
        marketing: {
          planStatus: 'active',
          targets: 2,
          adviceSignal: {
            sourceId: 'ADV-1',
            kind: 'sell',
            accuracy: 0.62,
            bias: 3,
            conflictOfInterest: true,
            topic: 'price',
            value: 470,
            errorBand: 20,
            observedDay: 4,
            expiresDay: 6,
            signalRef: 'sig-1',
          },
          forecasts: [
            {
              id: 'F-1',
              topic: 'price',
              subjectId: 'corn',
              forecastValue: 480,
              horizonDays: 7,
              resolved: false,
              error: null,
            },
          ],
        },
        contracts: {
          feeBands: [{ kind: 'handling', centsPerBu: 12 }],
          settlementReceiptsCents: 90_000,
          defaultMarkers: ['B-9'],
          blacklistedBuyers: [],
          appealEvidenceReady: true,
        },
        buyerTerms: {
          standingBand: 'trusted',
          blacklisted: [],
          priceMultiplier: 1.02,
        },
        currentDay: 10,
      }),
    ).document.body.textContent;
    expect(text).toContain('active');
    expect(text).toContain('ADV-1');
    expect(text).toContain('estimate');
    expect(text).toContain('stale');
    expect(text).toContain('F-1');
    expect(text).toContain('$900.00');
    expect(text).toContain('Defaults: B-9');
    expect(text).toContain('trusted');
  });
});

describe('engine slice', () => {
  test('renders bounded primitive facts from a slice', async () => {
    const { EngineSlice } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(EngineSlice, {
        title: 'Co-op patronage',
        value: {
          cashPatronageCents: 1_000,
          taxableIncomeCents: 500,
          note: 'paid',
          rows: [{}, {}],
        },
      }),
    ).document.body.textContent;
    expect(text).toContain('Co-op patronage');
    expect(text).toContain('$10.00');
    expect(text).toContain('$5.00');
    expect(text).toContain('paid');
    expect(text).toContain('2 rows');
  });

  test('renders nothing for an empty slice', async () => {
    const { EngineSlice } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(EngineSlice, { title: 'Empty', value: undefined }),
    ).document.body.textContent;
    expect(text).toBe('');
  });
});
