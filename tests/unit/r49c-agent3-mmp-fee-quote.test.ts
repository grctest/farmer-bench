/** Round 49c: MMP fee quote and schedule published on the manure desk. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r49c-agent3-mmp-fee-quote]]
const base = await createRun({ seed: 'r49c-mmp-fee-quote' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r49c-mmp',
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

describe('manure desk MMP fee quote', () => {
  test('publishes the initial and annual fee quotes and schedule bounds', async () => {
    const state = {
      ...base.state,
      livestock: [
        ...base.state.livestock,
        {
          id: 'H-BIG',
          speciesId: 'beef_cow_calf',
          head: 600,
          valueCents: 0,
        },
      ],
      extendedSystems: {
        ...base.state.extendedSystems,
        compliance: {
          ...base.state.extendedSystems?.compliance,
          manureManagementPlan: {
            initialFeePaid: false,
            filings: [],
          },
        },
      },
    } as unknown as typeof base.state;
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
    const mmp = context.desks?.manure?.mmp;
    expect(mmp?.mmpRequired).toBe(true);
    expect(mmp?.initialFilingFeeQuoteCents).toBeGreaterThan(0);
    expect(mmp?.annualFeeQuoteCents).toBeGreaterThan(0);
    expect(mmp?.annualFeeCentsPerAu).toBeGreaterThan(0);
    expect(mmp?.annualFeeMinCents).toBeGreaterThan(0);
    expect(mmp?.annualFeeCapCents).toBeGreaterThan(0);
  });
});
