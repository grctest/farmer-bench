/** Round-54b agent-2 sweep: APH history window projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r54b',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 10,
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

describe('insurance APH history', () => {
  test('publishes the averaging window beside the used-year count', async () => {
    const base = await createRun({ seed: 'r54b-aph' });
    const session = createSession(base);
    const state = {
      ...base.state,
      extendedSystems: {
        ...base.state.extendedSystems,
        insurance: {
          policies: [
            {
              policyId: 'POL-1',
              status: 'active',
              insuredAcres: 40,
              coverageYearIndex: 0,
              cropId: 'corn',
              coverageLevel: 0.8,
              unitStructure: 'enterprise',
              fields: ['F-001'],
              aph: 195,
              aphHistoryYears: 3,
              projectedPriceCents: 462,
              premiumCents: 51_400,
              subsidyPct: 0.62,
              salesClosingDay: 1,
              acreageReportDay: 1,
              premiumDueDay: 1,
            },
          ],
        },
      },
    };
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
    const policy = context.desks?.insurance?.policies[0];
    expect(policy?.aphHistoryYears).toBe(3);
    expect(policy?.aphHistoryMinimumYears).toBe(4);
    expect(policy?.aphHistoryMaximumYears).toBe(10);
  });
});
