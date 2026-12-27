/** Round-164 agent-2 sweep: response grade, action labels and posted loss. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { disasterRecoveryView } from '../../farmbench/engine/disaster-recovery-view.ts';
import {
  incidentPostedLossCents,
  incidentResponseGrade,
} from '../../farmbench/engine/emergency-response.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import { ResponseRecap } from '../src/components/game/disaster-desk.tsx';

const catalog = await loadCatalogBundle();

function stateWithIncidents(): FarmState {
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
        {
          id: 'INC-2',
          kind: 'barn_fire',
          openedYearIndex: yearIndex,
          openedDay: day,
          status: 'contained',
          actions: [],
          lossPosted: false,
        },
      ],
    },
    ledger: {
      ...base.ledger,
      postings: [
        ...base.ledger.postings,
        {
          id: 'posting-incident-loss-1',
          day,
          phase: base.clock.phase,
          tick: base.clock.ticks,
          memo: 'Unmitigated incident loss: flood',
          entries: [
            { accountId: 'losses', direction: 'debit', amountCents: 16_500 },
            { accountId: 'cash', direction: 'credit', amountCents: 16_500 },
          ],
          onceKey: 'settlement:incident-loss:INC-1:flood:12',
        },
      ],
    },
  };
}

describe('response reply grade and loss attribution', () => {
  test('publishes a letter grade plus words from the contained share', () => {
    const state = stateWithIncidents();
    expect(incidentResponseGrade(state)).toEqual({
      letter: 'C',
      words: 'About half contained',
    });
    const noIncident = buildStartingState(catalog);
    expect(incidentResponseGrade(noIncident)).toEqual({
      letter: 'A',
      words: 'No incident open',
    });
  });

  test('publishes action labels and the posted per-incident loss', () => {
    const state = stateWithIncidents();
    expect(incidentPostedLossCents(state, 'INC-1')).toBe(16_500);
    expect(incidentPostedLossCents(state, 'INC-2')).toBe(0);
    const view = disasterRecoveryView(state);
    expect(view.response.gradePublished).toBe(true);
    expect(view.response.grade.letter).toBe('C');
    const incident = view.response.incidents[0];
    expect(incident?.postedLossCents).toBe(16_500);
    expect(incident?.actionLabels).toContainEqual({
      id: 'sandbag',
      label: 'Sandbag critical openings',
    });
    expect(
      view.unpublished.map((entry) => entry.field),
    ).not.toContain('Response grade');
  });

  test('ResponseRecap renders the grade, action names and loss posted', () => {
    const view = disasterRecoveryView(stateWithIncidents());
    const text = renderToStaticMarkup(
      createElement(ResponseRecap, { response: view.response }),
    );
    expect(text).toContain('About half contained');
    expect(text).toContain('Sandbag critical openings');
    expect(text).toContain('Move machinery to high ground');
    expect(text).toContain('loss posted');
    expect(text).toContain('$165.00');
  });
});
