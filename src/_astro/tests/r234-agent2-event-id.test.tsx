/** Round-234 agent-2 sweep: the disaster event card names the event id the forms need. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { disasterRecoveryView } from '../../farmbench/engine/disaster-recovery-view.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import type { TurnContext } from '../src/api/types.ts';
import { DisasterDesk } from '../src/components/game/disaster-desk.tsx';

const catalog = await loadCatalogBundle();

function droughtState(): FarmState {
  const base = buildStartingState(catalog);
  return {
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
}

describe('disaster event id on the event card', () => {
  test('prints the event id so the claim form is answerable', () => {
    const view = disasterRecoveryView(droughtState());
    const context = { desks: { disaster: view } } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(DisasterDesk, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('Event id');
    expect(text).toContain('drought');
  });
});
