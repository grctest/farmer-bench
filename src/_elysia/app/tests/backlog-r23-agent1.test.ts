import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r23-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r23-agent1',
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

interface PayableState {
  clock: { day: number; yearIndex: number };
  scheduled: Record<string, unknown>[];
  obligations: Record<string, unknown>[];
  finance: Record<string, unknown>;
}

async function payableContext(
  seed: string,
  mutate?: (state: PayableState) => void,
) {
  const run = await createRun({ seed });
  const session = createSession(run);
  const state = session.run.state as unknown as PayableState;
  mutate?.(state);
  return buildTurnContext({
    session,
    sessionView: sessionView('run-ref'),
    turnId: 'turn-1',
    round: 0,
    phase: 'morning',
  });
}

describe('round-23 payable wall projection', () => {
  test('publishes the engine obligation window sorted by due day', async () => {
    const context = await payableContext('r23-payables-sorted');
    const payables = context.desks?.finance?.payables;
    expect(payables).toBeDefined();
    expect(payables?.horizonDays).toBe(30);
    expect(payables?.items.length).toBeGreaterThan(0);
    const days = payables?.items.map((item) => item.daysUntil) ?? [];
    expect([...days].sort((left, right) => left - right)).toEqual(days);
    const lease = payables?.items.find((item) => item.id.startsWith('lease-'));
    expect(lease?.amountCents).toBe(54_000);
    expect(lease?.severity).toBe('high');
    expect(payables?.totalCents).toBe(54_000);
  });

  test('reports true lateness instead of flooring overdue days', async () => {
    const context = await payableContext('r23-payables-late', (state) => {
      state.clock.day = 20;
      state.scheduled.push({
        id: 'late-booking',
        kind: 'contractor_booking',
        dueYearIndex: 0,
        dueDay: 5,
        amountCents: 12_000,
      });
    });
    const payables = context.desks?.finance?.payables;
    const late = payables?.items.find((item) => item.id === 'late-booking');
    expect(late).toBeDefined();
    expect(late?.overdue).toBe(true);
    expect(late?.overdueDays).toBe(15);
    expect(late?.daysUntil).toBe(-15);
    expect(late?.severity).toBe('overdue');
    expect(payables?.overdueCents).toBeGreaterThanOrEqual(12_000);
    expect(late?.dueDay).toBe(5);
    expect(late?.dueYearIndex).toBe(0);
  });

  test('measures the wall against cash on hand', async () => {
    const context = await payableContext('r23-payables-cash', (state) => {
      state.finance.cashCents = 20_000;
    });
    const payables = context.desks?.finance?.payables;
    expect(payables?.cashCents).toBe(20_000);
    expect(payables?.shortfallCents).toBe(34_000);
  });
});
