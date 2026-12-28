/** Round-353d agent-2 sweep: the lime card multiplies tons by the shop lime price for a cost preview. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { LimeCard, limeShopPrice } from '../src/components/game/lime-card.tsx';

const PRODUCTS = [
  { productId: 'lime', name: 'Agricultural lime', basePriceCents: 3500, unit: 't' },
  { productId: 'seed', name: 'Seed corn', basePriceCents: 900, unit: 'bag' },
];

function context(): TurnContext {
  return {
    fields: [
      {
        fieldId: 'F-1',
        acres: 10,
        limeAdvice: {
          ph: 5.8,
          targetPh: 6.5,
          optimalBand: { min: 6.2, max: 7 },
          status: 'acidic',
          tonsPerAcre: 2,
          totalTons: 20,
        },
      },
    ],
    machines: [],
    inventory: [],
    records: [],
    products: PRODUCTS,
  } as unknown as TurnContext;
}

describe('lime cost preview', () => {
  test('finds the lime product price from the shop shelf', () => {
    expect(limeShopPrice(PRODUCTS)).toEqual({
      productId: 'lime',
      priceCents: 3500,
      unit: 't',
    });
    expect(limeShopPrice([])).toBeUndefined();
  });

  test('shows tons times shop price as a labelled estimate', () => {
    const html = renderToStaticMarkup(
      createElement(LimeCard, {
        context: context(),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Cost preview: 20 t × $35.00/t = $700.00');
    expect(html).toContain('estimate; the shop prices at order');
  });
});
