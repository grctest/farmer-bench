/** Round-377c agent-2 sweep: the farm board carries a Machine tile (ordered vs delivered). */
import { describe, expect, test } from 'bun:test';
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
    machines: [
      { machineId: 'M-1', name: 'Tractor', condition: 90, availableDay: 95 },
      { machineId: 'M-2', name: 'Combine', condition: 90, availableDay: 110 },
    ],
    records: [],
  } as unknown as TurnContext;
}

describe('machine board tile', () => {
  test('counts delivered and ordered machines on the farm view', () => {
    const view = buildFarmView(context());
    expect(view?.machines).toEqual({ ordered: 1, delivered: 1 });
  });

  test('renders the Machines tile with a link to the equipment panel', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmBoard, {
        fields: [],
        herds: [],
        buildings: [],
        machines: { ordered: 1, delivered: 1 },
        selection: { kind: 'field', id: 'F-1' },
        onSelect: () => undefined,
        onOpenMachines: () => undefined,
      }),
    );
    expect(markup).toContain('1 delivered · 1 ordered');
  });
});
