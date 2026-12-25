import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-machineview-r5',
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

describe('machine view round-5 auction and repair projections', () => {
  test('publishes a seeded auction estimate and four repair options', async () => {
    const run = await createRun({ seed: 'machineview-r5' });
    const base = createSession(run);
    const context = buildTurnContext({
      session: base,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r5',
      round: 0,
      phase: 'morning',
    });
    const machine = context.machines.find(
      (candidate) => candidate.machineId === 'utility_tractor_75',
    );
    expect(machine).toBeDefined();
    const estimate = machine?.auctionEstimate;
    expect(estimate).toBeDefined();
    expect(estimate?.bookCents).toBeGreaterThanOrEqual(0);
    expect(estimate?.hammerCents).toBeGreaterThanOrEqual(0);
    expect(estimate?.commissionCents).toBe(
      Math.round((estimate?.hammerCents ?? 0) * 0.03),
    );
    expect(estimate?.netCents).toBe(
      Math.max(
        0,
        (estimate?.hammerCents ?? 0) -
          (estimate?.commissionCents ?? 0) -
          (estimate?.transportCents ?? 0),
      ),
    );
    const options = machine?.repairOptions ?? [];
    expect(options.length).toBe(4);
    const yard = options.find(
      (option) => option.vendor === 'yard' && !option.express,
    );
    const dealer = options.find(
      (option) => option.vendor === 'dealer' && !option.express,
    );
    const express = options.find(
      (option) => option.vendor === 'dealer' && option.express,
    );
    expect(yard).toBeDefined();
    expect(dealer).toBeDefined();
    expect(express).toBeDefined();
    expect((yard?.totalCents ?? 0) <= (dealer?.totalCents ?? 0)).toBe(true);
    expect((express?.totalCents ?? 0) > (dealer?.totalCents ?? 0)).toBe(true);
    expect(yard?.conditionAfter ?? 0).toBeGreaterThan(machine?.condition ?? 0);
    expect(dealer?.conditionAfter).toBe(yard?.conditionAfter);
  });
});
