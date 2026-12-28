/** Round-352 agent-2 sweep: the farm board carries an Orchard tile linked to the Perennial desk. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FarmBoard } from '../src/components/game/farm-board.tsx';
import { buildFarmView } from '../src/game/view-model.ts';

function context(): TurnContext {
  return {
    session: {
      day: 100,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 3,
    },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    weather: { today: null, days: [] },
    fields: [
      {
        fieldId: 'F-1',
        acres: 10,
        perennialBlock: {
          cropId: 'strawberry',
          yearsToBearing: 1,
          nextHarvestYearIndex: 1,
        },
      },
    ],
    herds: [],
    buildings: [],
    records: [],
  } as unknown as TurnContext;
}

describe('orchard board tile', () => {
  test('summarises perennial blocks from the field observations', () => {
    const view = buildFarmView(context());
    expect(view?.orchard).toEqual({ blocks: 1, bearing: 0, establishing: 1 });
  });

  test('renders the Orchard tile with a link to the Perennial desk', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmBoard, {
        fields: [],
        herds: [],
        buildings: [],
        orchard: { blocks: 2, bearing: 1 },
        selection: { kind: 'field', id: 'F-1' },
        onSelect: () => undefined,
        onOpenOrchard: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(window.document.body.textContent).toContain('Orchard & vine blocks');
    expect(window.document.body.textContent).toContain('2 blocks');
    expect(window.document.body.textContent).toContain('1 bearing');
  });
});
