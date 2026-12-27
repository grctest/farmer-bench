/** Round-204 agent-2 sweep: aid document get-it paths on the disaster event card. */
import { describe, expect, test } from 'bun:test';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { recordAidFiling } from '../../farmbench/engine/disaster-aid.ts';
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

const actions = [
  {
    id: 'file-docs',
    toolName: 'file_disaster_aid_documents',
    label: 'File aid documents',
    description: 'File the missing aid documents',
    available: true,
    propertyKeys: [],
  },
] as unknown as ComponentProps<typeof DisasterDesk>['actions'];

describe('aid document get-it path', () => {
  test('every checklist row publishes the filing tool', () => {
    const view = disasterRecoveryView(filedDroughtState());
    const rows = view.events[0]?.documentChecklist ?? [];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.enablingTool).toBe('file_disaster_aid_documents');
    }
  });

  test('DisasterDesk renders the get-it path and filing action for missing docs', () => {
    const view = disasterRecoveryView(filedDroughtState());
    const context = { desks: { disaster: view } } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(DisasterDesk, {
        context,
        actions,
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('get it: File disaster aid documents');
    expect(text).toContain('File aid documents');
  });
});
