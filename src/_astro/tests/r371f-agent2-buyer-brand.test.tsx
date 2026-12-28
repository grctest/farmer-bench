/** Round-371f agent-2 sweep: the buyer board names the buyer brand behind the best net estimate. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BuyerBoard } from '../src/components/game/market-depth.tsx';

const standing = {
  counterparties: [
    {
      counterpartyId: 'elevator_a',
      score: 82,
      band: 'strong',
      priceMultiplier: 1.05,
    },
    {
      counterpartyId: 'processor_b',
      score: 60,
      band: 'steady',
      priceMultiplier: 0.95,
    },
  ],
  feeBands: [],
};

const lot = {
  lotId: 'L-1',
  cropId: 'corn',
  quantity: 100,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 500,
  netQuoteCentsPerUnit: 480,
  moisturePct: 15,
  buyerStandingMultiplier: 1,
};

describe('buyer brand card', () => {
  test('names the top buyer brand with band, score and multiplier', () => {
    const html = renderToStaticMarkup(
      createElement(BuyerBoard, {
        standing: standing as never,
        elevator: undefined,
        lot: lot as never,
      }),
    );
    expect(html).toContain('Buyer brand: elevator_a');
    expect(html).toContain('strong');
    expect(html).toContain('score 82');
    expect(html).toContain('×1.05');
  });
});
