/** Round 52c: labour desk PPE coverage and stock lines. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r52c-agent3-labour-ppe]]
const base = await createRun({ seed: 'r52c-labour-ppe' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r52c-ppe',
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

describe('labour desk PPE projection', () => {
  test('publishes eligible workers, hazard factor and PPE stock lines', async () => {
    const state = {
      ...base.state,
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
    const ppe = context.desks?.labour?.ppe;
    expect(ppe?.lines).toEqual([
      { ppeId: 'cut_gloves', quantity: 2, allocated: 1 },
    ]);
    expect(typeof ppe?.eligibleWorkers).toBe('number');
    expect(typeof ppe?.factor).toBe('number');
  });
});
