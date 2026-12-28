/** Round-376 agent-2 sweep: the orchard tile shows the establishing stage beside bearing blocks. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FarmBoard } from '../src/components/game/farm-board.tsx';
import { buildFarmView } from '../src/game/view-model.ts';

function context(): TurnContext {
  return {
    session: { day: 100, yearIndex: 0, horizonDays: 365, phase: 'morning', roundsLeft: 3 },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    weather: { today: null, days: [] },
    fields: [
      { id: 'F-1', perennialBlock: { yearsToBearing: 0 } },
      { id: 'F-2', perennialBlock: { yearsToBearing: 2 } },
    ],
    herds: [],
    buildings: [],
    machines: [],
    records: [],
    desks: {},
  } as unknown as TurnContext;
}

describe('orchard establishing stage', () => {
  test('summarises establishing blocks on the farm view', () => {
    const view = buildFarmView(context());
    expect(view?.orchard).toEqual({ blocks: 2, bearing: 1, establishing: 1 });
  });

  test('renders the establishing count in the orchard tile', () => {
    const html = renderToStaticMarkup(
      createElement(FarmBoard, {
        fields: [],
        herds: [],
        buildings: [],
        orchard: { blocks: 2, bearing: 1, establishing: 1 },
        onOpenOrchard: () => undefined,
        selection: { kind: 'field', id: 'F-1' },
        onSelect: () => undefined,
      }),
    );
    expect(html).toContain('2 blocks');
    expect(html).toContain('1 bearing');
    expect(html).toContain('1 establishing');
  });
});
