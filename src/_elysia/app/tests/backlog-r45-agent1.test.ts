import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r45-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r45-agent1',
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

interface AncillaryState {
  clock: { day: number; yearIndex: number };
  extendedSystems?: {
    ancillary?: {
      incomeCents: number;
      capYearIndex?: number;
      capDay?: number;
      capPhase?: string;
      recordedThisPhaseCents?: number;
    };
  };
}

async function financeContext(
  seed: string,
  mutate?: (state: AncillaryState) => void,
) {
  const run = await createRun({ seed });
  const session = createSession(run);
  const state = session.run.state as unknown as AncillaryState;
  mutate?.(state);
  return buildTurnContext({
    session,
    sessionView: sessionView('run-ref'),
    turnId: 'turn-1',
    round: 0,
    phase: 'morning',
  });
}

describe('round-45 finance ancillary income projection', () => {
  test('publishes the season ancillary share against the engine cap', async () => {
    const context = await financeContext('r45-ancillary-share', (state) => {
      state.extendedSystems = {
        ...state.extendedSystems,
        ancillary: {
          incomeCents: 1_000_000,
          capYearIndex: state.clock.yearIndex,
        },
      };
    });
    const ancillary = context.desks?.finance?.ancillaryIncome;
    expect(ancillary).toBeDefined();
    expect(ancillary?.seasonIncomeCents).toBe(1_000_000);
    expect(ancillary?.seasonCapCents).toBe(4_000_000);
    expect(ancillary?.remainingCents).toBe(3_000_000);
    expect(ancillary?.sharePct).toBe(25);
    expect(ancillary?.atCap).toBe(false);
  });

  test('flags the season cap when the ceiling is reached', async () => {
    const context = await financeContext('r45-ancillary-cap', (state) => {
      state.extendedSystems = {
        ...state.extendedSystems,
        ancillary: {
          incomeCents: 4_000_000,
          capYearIndex: state.clock.yearIndex,
        },
      };
    });
    const ancillary = context.desks?.finance?.ancillaryIncome;
    expect(ancillary?.remainingCents).toBe(0);
    expect(ancillary?.sharePct).toBe(100);
    expect(ancillary?.atCap).toBe(true);
  });

  test('does not carry prior-season income into the new season share', async () => {
    const context = await financeContext('r45-ancillary-newyear', (state) => {
      state.extendedSystems = {
        ...state.extendedSystems,
        ancillary: {
          incomeCents: 2_000_000,
          capYearIndex: state.clock.yearIndex - 1,
        },
      };
    });
    const ancillary = context.desks?.finance?.ancillaryIncome;
    expect(ancillary?.seasonIncomeCents).toBe(0);
    expect(ancillary?.sharePct).toBe(0);
    expect(ancillary?.atCap).toBe(false);
  });

  test('omits the slice when the farm tracks no ancillary income', async () => {
    const context = await financeContext('r45-ancillary-absent');
    expect(context.desks?.finance?.ancillaryIncome).toBeUndefined();
  });
});
