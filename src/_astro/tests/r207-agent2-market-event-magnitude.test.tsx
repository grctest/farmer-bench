/** Round-207 agent-2 sweep: market events publish and render their engine magnitude. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRun, createSession } from '../../_elysia/app/src/benchmark.ts';
import { eventMagnitude } from '../../farmbench/engine/events-breadth.ts';
import type { SessionView } from '../../_elysia/app/src/protocol.ts';
import { buildTurnContext } from '../../_elysia/app/src/sessions/observation.ts';
import { MarketEventBoard } from '../src/components/game/market-depth.tsx';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r207-agent2',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('market event magnitude', () => {
  test('desk projection publishes the engine magnitude for an active event', async () => {
    const run = await createRun({ seed: 'r207-event-magnitude' });
    const session = createSession(run);
    const clock = session.run.state.clock;
    const event = {
      id: 'EV-SPIKE',
      eventId: 'price_spike',
      name: 'Price spike',
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      startTick: 0,
      expiresAtTick: clock.ticks + 8,
      severity: 'high' as const,
      affectedSystems: ['markets'],
    };
    const state = {
      ...session.run.state,
      events: [...session.run.state.events, event],
    };
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const row = context.desks?.market?.events?.find(
      (entry) => entry.id === 'EV-SPIKE',
    );
    expect(row).toBeDefined();
    expect(row?.magnitude).toBe(eventMagnitude('price_spike', 'high'));
    expect(row?.preSpikeCloseCents).toEqual(
      session.run.state.market?.basePricesCents ?? {},
    );
  });

  test('MarketEventBoard renders the magnitude beside the event name', () => {
    const text = renderToStaticMarkup(
      createElement(MarketEventBoard, {
        events: [
          {
            id: 'EV-SPIKE',
            eventId: 'price_spike',
            name: 'Price spike',
            severity: 'high',
            magnitude: eventMagnitude('price_spike', 'high'),
            preSpikeCloseCents: { corn: 450 },
            startDay: 12,
            expiresDay: 3,
            affectedSystems: ['markets'],
          },
        ],
      }),
    );
    expect(text).toContain('Price spike');
    expect(text).toContain(`magnitude ${eventMagnitude('price_spike', 'high')}`);
    expect(text).toContain('list corn $4.50');
  });
});
