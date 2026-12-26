import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r24-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r24-agent1',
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

async function contextFor(
  seed: string,
  mutate?: (state: Record<string, unknown>) => void,
) {
  const run = await createRun({ seed });
  const session = createSession(run);
  mutate?.(session.run.state as unknown as Record<string, unknown>);
  return buildTurnContext({
    session,
    sessionView: sessionView('run-ref'),
    turnId: 'turn-1',
    round: 0,
    phase: 'morning',
  });
}

describe('round-24 tax desk projection', () => {
  test('publishes the engine refund alongside the tax sheet', async () => {
    const context = await contextFor('r24-tax-refund');
    const tax = context.desks?.tax;
    expect(tax).toBeDefined();
    expect(typeof tax?.refundCents).toBe('number');
    expect(tax?.refundCents).toBe(
      Math.max(0, (tax?.prepaidCents ?? 0) - (tax?.taxDueCents ?? 0)),
    );
  });
});

describe('round-24 ledger posting history', () => {
  test('carries more than the old 12-posting tail and keeps the total', async () => {
    const context = await contextFor('r24-ledger-postings', (state) => {
      const ledger = state['ledger'] as Record<string, unknown>;
      const postings = Array.from({ length: 20 }, (_, index) => ({
        id: `r24-posting-${index}`,
        memo: `round-24 memo ${index}`,
        day: index + 1,
        phase: 'morning',
        tick: index,
        entries: [
          { accountId: 'cash', direction: 'credit', amountCents: 100 },
        ],
      }));
      ledger['postings'] = postings;
    });
    const ledger = context.desks?.ledger;
    expect(ledger?.postings.length).toBe(20);
    expect(ledger?.postingTotal).toBe(20);
    expect(ledger?.postings[0]?.id).toBe('r24-posting-0');
  });
});

describe('round-24 market seasonal close history', () => {
  test('keeps recentCloses bounded but publishes deeper seasonal history', async () => {
    const context = await contextFor('r24-seasonal-closes', (state) => {
      const market = state['market'] as Record<string, unknown>;
      market['closeHistory'] = Array.from({ length: 60 }, (_, index) => ({
        yearIndex: 0,
        day: index + 1,
        pricesCents: { corn: 1000 + index },
      }));
    });
    const market = context.desks?.market;
    expect(market?.recentCloses.length).toBe(40);
    expect(market?.seasonalCloses?.length).toBe(60);
    expect(market?.seasonalCloses?.[0]?.day).toBe(1);
  });
});
