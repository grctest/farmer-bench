/** Round-317 agent-2 sweep: the buyer board states what the standing estimate excludes. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  CounterpartyStandingView,
  SaleableLotView,
} from '../src/api/types.ts';
import { BuyerBoard } from '../src/components/game/market-depth.tsx';

describe('buyer board estimate note', () => {
  test('names hauling, commission, shrink and drying as ticket costs', () => {
    const blank = renderToStaticMarkup(
      createElement(BuyerBoard, {
        standing: {
          counterparties: [
            {
              counterpartyId: 'B-001',
              score: 72,
              band: 'trusted',
              priceMultiplier: 1.03,
            },
          ] as unknown as CounterpartyStandingView[],
          feeBands: [],
        },
        elevator: undefined,
        lot: {
          lotId: 'L-1',
          cropId: 'corn',
          quantity: 120,
          unit: 'bu',
          grade: 'No. 2',
          basePriceCentsPerUnit: 450,
          netQuoteCentsPerUnit: 438,
          buyerStandingMultiplier: 1,
          moisturePct: 15.5,
          testWeightLbPerBu: 56,
          wetHoldingHours: 0,
          wetHoldingLimitHours: 24,
          phiViolated: false,
          sampleGradeSuspected: false,
        } as unknown as SaleableLotView,
      }),
    );
    expect(blank).toContain(
      'Hauling, commission, shrink and drying settle at the ticket.',
    );
  });
});
