/** Round-50b: the market desk renders the published fuel bulk tier ladder. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { MarketDesk } from '../src/components/game/market-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r50b-agent1]]
describe('market desk fuel tier ladder', () => {
  test('renders the bulk discount tiers from the fuel desk slice', () => {
    const base = harnessContext();
    const markup = renderToStaticMarkup(
      createElement(MarketDesk, {
        context: {
          ...base,
          desks: {
            ...base.desks,
            fuel: {
              yardDieselL: 400,
              quoteCentsPerL: 120,
              bulkTiers: [
                { minLitres: 1000, discountRate: 0.05 },
                { minLitres: 500, discountRate: 0.02 },
              ],
              lowReserveCount: 0,
              machines: [],
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Fuel tier ladder');
    expect(markup).toContain('1,000 L and up');
    expect(markup).toContain('5% off');
    expect(markup).toContain('500 L and up');
    expect(markup).toContain('2% off');
  });

  test('omits the ladder when no fuel tiers are published', () => {
    const markup = renderToStaticMarkup(
      createElement(MarketDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).not.toContain('Fuel tier ladder');
  });
});
