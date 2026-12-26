import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r17-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r17-agent1',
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

describe('round-17 security status projection', () => {
  test('infrastructure publishes the engine security status and its factor breakdown', async () => {
    const run = await createRun({ seed: 'r17-security-status' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const status = context.desks?.infrastructure?.securityStatus;
    expect(status).toBeDefined();
    expect(status?.theftDeterrenceFactors?.factor).toBe(
      status?.theftDeterrenceFactor,
    );
    expect(status?.theftDeterrenceFactors?.cameraShare).toBeDefined();
    expect(status?.theftDeterrenceFactors?.controlShare).toBeDefined();
    expect(status?.theftDeterrenceFactors?.patrolShare).toBeDefined();
    expect(status?.theftDeterrenceFactors?.exposureShare).toBeDefined();
  });

  test('apiary colonies publish the per-gate forage terms', async () => {
    const run = await createRun({ seed: 'r17-apiary-gates' });
    Object.assign(run.state, {
      apiary: [
        {
          colony: {
            id: 'R17-COLONY',
            healthPct: 90,
            population: 20_000,
            honeyKg: 12,
            miteLevel: 0.1,
            waterL: 2,
          },
          valueCents: 50_000,
        },
      ],
    });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-2',
      round: 0,
      phase: 'morning',
    });
    const colony = context.desks?.apiary?.find(
      (entry) => entry.colonyId === 'R17-COLONY',
    );
    expect(colony?.forageGates).toBeDefined();
    expect(colony?.forageGates?.temperature).toBeDefined();
    expect(colony?.forageGates?.grounded).toBeDefined();
  });
});
