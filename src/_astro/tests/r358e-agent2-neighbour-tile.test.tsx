/** Round-358e agent-2 sweep: the farm board carries a Neighbours tile linked to the neighbours desk. */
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
    fields: [],
    herds: [],
    buildings: [],
    machines: [],
    records: [],
    desks: {
      community: {
        neighbours: [
          { id: 'N-1', standing: 60 },
          { id: 'N-2', standing: 80 },
        ],
      },
    },
  } as unknown as TurnContext;
}

describe('neighbour board tile', () => {
  test('summarises the neighbour count and average standing on the farm view', () => {
    const view = buildFarmView(context());
    expect(view?.neighbours).toEqual({ count: 2, averageStanding: 70 });
  });

  test('renders the Neighbours tile with a link to the neighbours desk', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmBoard, {
        fields: [],
        herds: [],
        buildings: [],
        neighbours: { count: 2, averageStanding: 70 },
        selection: { kind: 'field', id: 'F-1' },
        onSelect: () => undefined,
        onOpenNeighbours: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(window.document.body.textContent).toContain('Neighbours');
    expect(window.document.body.textContent).toContain(
      '2 neighbours · avg standing 70',
    );
  });
});
