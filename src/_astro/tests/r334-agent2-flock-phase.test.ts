/** Round-334 agent-2 sweep: flock phase is published and rendered on the wildlife season wheel. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../_elysia/app/src/benchmark.ts';
import type { SessionView } from '../../_elysia/app/src/protocol.ts';
import { buildTurnContext } from '../../_elysia/app/src/sessions/observation.ts';
import { wildlifeFlockPhase } from '../../farmbench/engine/wildlife.ts';
import {
  wildlifeCatalogue,
  wildlifeSpeciesCards,
} from '../src/game/pest-plan.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r334-agent2',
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

const goose = {
  peakDay: 120,
  spreadDays: 90,
  vulnerableFromDay: 0,
  vulnerableToDay: 150,
};

describe('wildlife flock phase', () => {
  test('derives arriving, peak, leaving and absent from the season rule', () => {
    expect(wildlifeFlockPhase(goose, 60)).toBe('arriving');
    expect(wildlifeFlockPhase(goose, 120)).toBe('peak');
    expect(wildlifeFlockPhase(goose, 140)).toBe('leaving');
    expect(wildlifeFlockPhase(goose, 200)).toBe('absent');
  });

  test('publishes the flock phase on the session wildlife catalogue', async () => {
    const run = await createRun({ seed: 'r334-flock-phase' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r334-flock-phase',
      round: 0,
      phase: 'morning',
    });
    const species = context.desks?.ecology?.wildlife?.species ?? [];
    expect(species.length).toBeGreaterThan(0);
    for (const profile of species) {
      expect(typeof profile.flockPhase).toBe('string');
    }
    const deer = species.find((entry) => entry.id === 'deer');
    expect(deer?.flockPhase).toBe(
      wildlifeFlockPhase(
        {
          peakDay: deer?.peakDay ?? 0,
          spreadDays: deer?.spreadDays ?? 0,
          vulnerableFromDay: deer?.vulnerableFromDay ?? 0,
          vulnerableToDay: deer?.vulnerableToDay ?? 365,
        },
        context.session.day,
      ),
    );
  });

  test('carries flock phase through the species cards and season wheel bounds', () => {
    const catalogue = wildlifeCatalogue({
      controls: [],
      species: [
        {
          id: 'goose',
          name: 'Geese',
          crops: ['corn'],
          peakDay: 120,
          spreadDays: 90,
          vulnerableFromDay: 0,
          vulnerableToDay: 150,
          damagePerAnimalDay: 0.03,
          economicThreshold: 0.1,
          flockPhase: 'arriving',
        },
      ],
    });
    expect(catalogue.species[0]?.flockPhase).toBe('arriving');
    const cards = wildlifeSpeciesCards(catalogue, [], 60, [
      { crop: 'corn' },
    ]);
    expect(cards[0]?.flockPhase).toBe('arriving');
    expect(cards[0]?.inSeason).toBe(true);
    expect(cards[0]?.peakDay).toBe(120);
    expect(cards[0]?.vulnerableToDay).toBe(150);
  });
});
