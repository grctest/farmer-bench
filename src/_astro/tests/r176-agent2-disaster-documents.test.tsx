/** Round-176 agent-2 sweep: aid document source and status on the disaster event. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { DISASTER_AID_DOCUMENT_IDS, recordAidFiling } from '../../farmbench/engine/disaster-aid.ts';
import { disasterRecoveryView } from '../../farmbench/engine/disaster-recovery-view.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import type { TurnContext } from '../src/api/types.ts';
import { DisasterDesk } from '../src/components/game/disaster-desk.tsx';

const catalog = await loadCatalogBundle();

function filedDroughtState(): FarmState {
  const base = buildStartingState(catalog);
  const withEvent: FarmState = {
    ...base,
    events: [
      ...base.events,
      {
        id: 'EV-drought',
        eventId: 'drought',
        name: 'Drought',
        day: base.clock.day,
        yearIndex: base.clock.yearIndex,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 10_000,
        severity: 'medium',
        affectedSystems: ['agronomy'],
      } as FarmState['events'][number],
    ],
  };
  return recordAidFiling(withEvent, {
    eventId: 'drought',
    yearIndex: base.clock.yearIndex,
    lossDay: base.clock.day,
    acres: 10,
    documents: ['feed_inventory', 'loss_evidence'],
  });
}

describe('disaster aid document checklist', () => {
  test('publishes a source and status per required document', () => {
    const view = disasterRecoveryView(filedDroughtState());
    const event = view.events[0];
    expect(event?.documentChecklist).toHaveLength(
      DISASTER_AID_DOCUMENT_IDS.length,
    );
    expect(event?.documentChecklist).toEqual([
      {
        id: 'feed_inventory',
        label: 'Feed inventory',
        source: 'feed and forage inventory lots',
        status: 'filed',
        enablingTool: 'file_disaster_aid_documents',
      },
      {
        id: 'pasture_records',
        label: 'Pasture records',
        source: 'paddock rotation records',
        status: 'missing',
        enablingTool: 'file_disaster_aid_documents',
      },
      {
        id: 'loss_evidence',
        label: 'Loss evidence',
        source: 'active disaster event record',
        status: 'filed',
        enablingTool: 'file_disaster_aid_documents',
      },
    ]);
  });

  test('DisasterDesk renders the document source beside the status', () => {
    const view = disasterRecoveryView(filedDroughtState());
    const context = {
      desks: { disaster: view },
    } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(DisasterDesk, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('Pasture records');
    expect(text).toContain('source: paddock rotation records');
    expect(text).toContain('source: active disaster event record');
    expect(text).toContain('source: feed and forage inventory lots');
    expect(text).toContain('missing');
    expect(text).toContain('filed');
  });
});
