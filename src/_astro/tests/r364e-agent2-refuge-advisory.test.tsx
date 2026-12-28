/** Round-364e agent-2 sweep: the seed card shows a refuge advisory with an explicit opportunity-credit line. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SeedProductionCard } from '../src/components/game/seed-production-card.tsx';

function context(): TurnContext {
  return {
    session: { day: 10, yearIndex: 0 },
    products: [],
    desks: {
      seed: {
        lots: [
          {
            lotId: 'SEED-1',
            productId: 'seed-corn',
            quantity: 20,
            unit: 'unit',
            valueCents: 100_000,
            seedLotKey: 'k1',
            contaminationKind: 'none',
            contaminationSharePct: 0,
            refugeAcres: 5,
            refugeTotalAcres: 20,
            refugeRequiredPct: 0.2,
            refugeMet: false,
            traitLicensed: true,
            savedSeed: false,
            stewardshipBlocked: false,
            fineCents: 0,
          },
        ],
        tickets: [],
        savedSeedHolds: 0,
        purityBreaches: 0,
        fineCents: 0,
        unpublished: [],
      },
    },
  } as unknown as TurnContext;
}

describe('seed refuge advisory', () => {
  test('renders the refuge advisory and the opportunity-credit line', () => {
    const html = renderToStaticMarkup(
      createElement(SeedProductionCard, {
        context: context(),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Refuge advisory');
    expect(html).toContain('20% of the field');
    expect(html).toContain('1 lot short');
    expect(html).toContain('Opportunity credit for the refuge');
  });
});
