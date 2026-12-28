/** Round-352g agent-2 sweep: an empty elevator board names alternative outlets. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { DestinationBoard } from '../src/components/game/destination-board.tsx';

function context(): TurnContext {
  return {
    session: { day: 10, yearIndex: 0 },
    crops: [
      {
        cropId: 'corn',
        marketOutlets: [
          { id: 'spot_elevator', name: 'Local elevator', channelType: 'elevator' },
          { id: 'direct_csa', name: 'Valley CSA', channelType: 'direct' },
        ],
      },
    ],
    desks: {
      sales: {
        saleableLots: [{ lotId: 'L-1', cropId: 'corn', quantity: 100, unit: 'bu' }],
        elevator: { slots: [], capacityUnits: 1000, bookedUnits: 200 },
      },
    },
  } as unknown as TurnContext;
}

describe('destination board with no elevator buyers', () => {
  test('says no elevators are buying and lists the alternative outlets', () => {
    const html = renderToStaticMarkup(
      createElement(DestinationBoard, {
        context: context(),
        lotId: 'L-1',
      }),
    );
    expect(html).toContain('No elevators are buying corn right now.');
    expect(html).toContain('Alternative outlets:');
    expect(html).toContain('Valley CSA (direct)');
  });
});
