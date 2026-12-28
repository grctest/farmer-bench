/** Round-353e agent-2 sweep: the farm board carries a Power tile linked to the power panel. */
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
    records: [
      {
        id: 'GEN-1',
        kind: 'generator',
        label: 'Standby generator',
        fields: {
          name: 'Standby generator',
          kw: 45,
          fuelL: 40,
          fuelCapacityL: 80,
          backup: true,
        },
      },
    ],
  } as unknown as TurnContext;
}

describe('power board tile', () => {
  test('summarises the published power assets on the farm view', () => {
    const view = buildFarmView(context());
    expect(view?.power?.assets).toBe(1);
    expect(view?.power?.totalKw).toBe(45);
    expect(view?.power?.backupCount).toBe(1);
  });

  test('renders the Power tile with a link to the power panel', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmBoard, {
        fields: [],
        herds: [],
        buildings: [],
        power: { assets: 1, totalKw: 45, fuelPct: 50, backupCount: 1 },
        selection: { kind: 'field', id: 'F-1' },
        onSelect: () => undefined,
        onOpenPower: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(window.document.body.textContent).toContain('Power & backup');
    expect(window.document.body.textContent).toContain('1 asset');
    expect(window.document.body.textContent).toContain('45 kW');
    expect(window.document.body.textContent).toContain('1 backup');
  });
});
