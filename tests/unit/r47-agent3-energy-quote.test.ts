/** Round 47: energy conversion quotes published on the diversified desk view. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r47-agent3-energy-quote]]
const base = await createRun({ seed: 'r47-energy-quote' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r47-energy',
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

describe('diversified energy quotes', () => {
  test('publishes a conversion quote for each field and technology', async () => {
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const diversified = context.desks?.ecology?.diversified as
      | {
          energyQuotes?: readonly {
            fieldId: string;
            technology: string;
            capitalCents: number;
            capacityKw: number;
            paybackYears: number;
          }[];
        }
      | undefined;
    const quotes = diversified?.energyQuotes ?? [];
    const fieldId = base.state.fields[0]?.id;
    expect(fieldId).toBeDefined();
    const solar = quotes.find(
      (quote) => quote.fieldId === fieldId && quote.technology === 'solar',
    );
    const wind = quotes.find(
      (quote) => quote.fieldId === fieldId && quote.technology === 'wind',
    );
    expect(solar?.capitalCents).toBeGreaterThan(0);
    expect(solar?.capacityKw).toBeGreaterThan(0);
    expect(solar?.paybackYears).toBeGreaterThan(0);
    expect(wind?.capitalCents).toBeGreaterThan(solar?.capitalCents ?? 0);
  });
});
