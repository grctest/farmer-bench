/** Round-183 agent-2 sweep: ordered playbook preview and charge receipt. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { disasterRecoveryView } from '../../farmbench/engine/disaster-recovery-view.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import { ResponseRecap } from '../src/components/game/disaster-desk.tsx';

const catalog = await loadCatalogBundle();

function stateWithFloodIncident(): FarmState {
  const base = buildStartingState(catalog);
  const yearIndex = base.clock.yearIndex;
  const day = base.clock.day;
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      incidents: [
        {
          id: 'INC-1',
          kind: 'flood',
          openedYearIndex: yearIndex,
          openedDay: day,
          status: 'open',
          actions: [
            {
              action: 'sandbag',
              yearIndex,
              day,
              costCents: 2_500,
            },
          ],
          lossPosted: false,
        },
      ],
    },
  } as FarmState;
}

describe('incident playbook preview and charge receipt', () => {
  test('publishes ordered steps with engine prices and taken state', () => {
    const view = disasterRecoveryView(stateWithFloodIncident());
    const incident = view.response.incidents[0];
    expect(incident?.playbook).toEqual([
      {
        id: 'move_machinery',
        label: 'Move machinery to high ground',
        costCents: 3_500,
        taken: false,
      },
      {
        id: 'sandbag',
        label: 'Sandbag critical openings',
        costCents: 2_500,
        taken: true,
      },
      {
        id: 'pump',
        label: 'Pump standing water',
        costCents: 3_000,
        taken: false,
      },
    ]);
    expect(incident?.playbookTotalCostCents).toBe(9_000);
    expect(incident?.crewCostCents).toBe(2_500);
  });

  test('ResponseRecap renders the playbook and the charge receipt', () => {
    const view = disasterRecoveryView(stateWithFloodIncident());
    const text = renderToStaticMarkup(
      createElement(ResponseRecap, { response: view.response }),
    );
    expect(text).toContain('Playbook');
    expect(text).toContain('Move machinery to high ground');
    expect(text).toContain('$35.00');
    expect(text).toContain('Sandbag critical openings');
    expect(text).toContain('$25.00');
    expect(text).toContain('Pump standing water');
    expect(text).toContain('$30.00');
    expect(text).toContain('taken');
    expect(text).toContain('outstanding');
    expect(text).toContain('Charge receipt: 1 step charged');
    expect(text).toContain('of $90.00 full plan');
  });
});
