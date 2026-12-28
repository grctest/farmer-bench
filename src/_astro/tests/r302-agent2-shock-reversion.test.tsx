/** Round-302 agent-2 sweep: the market event board states the reversion to list price. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarketEventBoard } from '../src/components/game/market-depth.tsx';

describe('market event reversion', () => {
  test('says a shock reverts to its list price when it expires', () => {
    const text = renderToStaticMarkup(
      createElement(MarketEventBoard, {
        events: [
          {
            id: 'EV-SPIKE',
            eventId: 'price_spike',
            name: 'Price spike',
            severity: 'high',
            magnitude: 0.6,
            preSpikeCloseCents: { corn: 450 },
            startDay: 12,
            expiresDay: 3,
            affectedSystems: ['markets'],
          },
        ],
      }),
    );
    expect(text).toContain('reverts to list when the shock expires');
  });
});
