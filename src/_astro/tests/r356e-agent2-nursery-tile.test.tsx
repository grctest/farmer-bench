/** Round-356e agent-2 sweep: the farm board carries a Nursery tile linked to the field desk. */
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
      transplants: { batchCount: 3, readyBatches: 1, batches: [] },
    },
  } as unknown as TurnContext;
}

describe('nursery board tile', () => {
  test('summarises the transplant batches on the farm view', () => {
    const view = buildFarmView(context());
    expect(view?.nursery).toEqual({ batches: 3, ready: 1 });
  });

  test('renders the Nursery tile with a link to the field desk', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmBoard, {
        fields: [],
        herds: [],
        buildings: [],
        nursery: { batches: 3, ready: 1 },
        selection: { kind: 'field', id: 'F-1' },
        onSelect: () => undefined,
        onOpenNursery: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(window.document.body.textContent).toContain('Nursery');
    expect(window.document.body.textContent).toContain('3 batches · 1 ready');
  });
});
