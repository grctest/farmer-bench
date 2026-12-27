/** Round 48c: PPE state published on the crew readiness / worker observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r48c-agent3-crew-ppe]]
const base = await createRun({ seed: 'r48c-crew-ppe' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r48c-ppe',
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

describe('crew PPE projection', () => {
  test('publishes PPE eligibility, factor and stock on each employed worker', async () => {
    const state = {
      ...base.state,
      labour: {
        workers: [
          {
            id: 'W-PPE-1',
            role: 'flower_cutter',
            skill: 0.7,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
      extendedSystems: {
        ...base.state.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
        },
      },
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
    const worker = context.workers.find(
      (entry) => entry.workerId === 'W-PPE-1',
    );
    expect(worker?.ppeStocked).toBe(true);
    expect(worker?.ppeEligible).toBe(true);
    expect(typeof worker?.ppeFactor).toBe('number');
  });
});
