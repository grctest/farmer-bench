/** Round 47c: drainage retention, rate and tile capacity on the field observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r47c-agent3-drainage]]
const base = await createRun({ seed: 'r47c-drainage' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r47c-drainage',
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

describe('field drainage projection', () => {
  test('publishes effective drainage rate, tile capacity and retention', async () => {
    const first = base.state.fields[0];
    if (first === undefined) throw new Error('missing field');
    const state = {
      ...base.state,
      fields: [
        {
          ...first,
          drainage: {
            acres: first.acres,
            tileInstalled: true,
            tile: {
              spacingM: 15,
              depthM: 1.1,
              drainageCoefficientMmPerDay: 12,
              installCostCentsPerAcre: 95_000,
            },
            wetSpotFraction: 0,
            waterwayFraction: 0,
            tileCondition: 1,
            outletControl: 'free',
          },
        },
        ...base.state.fields.slice(1),
      ],
    };
    const session = createSession(base);
    const patched = {
      ...session,
      run: { ...session.run, state },
    } as typeof session;
    const context = buildTurnContext({
      session: patched,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const row = context.fields.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as Record<string, unknown>)['id'] === first.id,
    ) as Record<string, unknown> | undefined;
    expect(row?.['effectiveDrainageMmPerDay']).toBe(12);
    expect(row?.['tileCapacityMmPerDay']).toBe(12);
    expect(
      (row?.['drainageRetention'] as Record<string, unknown> | undefined)?.[
        'fraction'
      ],
    ).toBe(0);
  });
});
