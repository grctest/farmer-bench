import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r15-agent1',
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

describe('round-15 saleable lot stone load', () => {
  test('the sales projection keeps the harvest stone load', async () => {
    const run = await createRun({ seed: 'r15-agent1-stones' });
    const lot = run.state.inventory.find((row) => row.quantity > 0);
    if (lot === undefined) throw new TypeError('expected an inventory lot');
    lot.harvestReport = {
      yieldPotentialPerAcre: 0,
      biologicalYieldPerAcre: 0,
      harvestedYieldPerAcre: 0,
      cumulativeDailyQuality: 0,
      qualityHistory: [],
      stoneLoad: 2,
    };
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const row = context.desks?.sales?.saleableLots?.find(
      (entry) => entry.lotId === lot.id,
    );
    expect(row?.stoneLoad).toBe(2);
  });

  test('a lot without a harvest report publishes a null stone load', async () => {
    const run = await createRun({ seed: 'r15-agent1-no-stones' });
    const lot = run.state.inventory.find((row) => row.quantity > 0);
    if (lot === undefined) throw new TypeError('expected an inventory lot');
    delete lot.harvestReport;
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const row = context.desks?.sales?.saleableLots?.find(
      (entry) => entry.lotId === lot.id,
    );
    expect(row?.stoneLoad).toBeNull();
  });
});
