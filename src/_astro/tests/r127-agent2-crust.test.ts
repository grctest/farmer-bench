/** Round-127 agent-2 sweep: field stand card renders the crust incident. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FieldStandCard } from '../src/components/game/field-stand-card.tsx';

describe('field stand crust incident', () => {
  test('renders the event count, last day and 48h rain', () => {
    const context = {
      fields: [
        {
          fieldId: 'F-1',
          crop: { id: 'corn' },
          crustLossPct: 12,
          crustIncident: {
            lastLossDay: 8,
            lossCount: 2,
            lossPct: 12,
            rain48hMm: 25,
          },
        },
      ],
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(FieldStandCard, { context }),
    );
    expect(html).toContain('2 events');
    expect(html).toContain('last day 8');
    expect(html).toContain('25 mm rain/48h');
  });
});
