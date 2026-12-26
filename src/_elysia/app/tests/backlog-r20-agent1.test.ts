import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r20-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r20-agent1',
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

describe('round-20 weather projection fields', () => {
  test('each outlook day carries the seeded convective cell and heat-spike uplift', async () => {
    const run = await createRun({ seed: 'r20-weather-fields' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const days = context.weather.days;
    expect(days).toHaveLength(7);
    for (const day of days) {
      expect(day.convectiveCell).toBeDefined();
      expect(Number.isFinite(day.convectiveCell?.xM)).toBe(true);
      expect(Number.isFinite(day.convectiveCell?.yM)).toBe(true);
      expect(day.convectiveCell?.intensity).toBeGreaterThanOrEqual(0);
      expect(day.convectiveCell?.intensity).toBeLessThanOrEqual(1);
      expect(day.heatSpikeUpliftC).toBeGreaterThanOrEqual(0);
    }
  });

  test('field outlooks publish convective intensity and correlation', async () => {
    const run = await createRun({ seed: 'r20-field-weather' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const rawField = context.fields[0];
    expect(rawField?.weatherOutlook).toBeDefined();
    const outlook = context.desks?.weather?.fieldOutlooks?.[0];
    expect(outlook?.convectiveCellIntensity).toBeGreaterThanOrEqual(0);
    expect(outlook?.convectiveCellIntensity).toBeLessThanOrEqual(1);
    expect(outlook?.convectiveCorrelation).toBeGreaterThan(0);
    expect(outlook?.convectiveCorrelation).toBeLessThanOrEqual(1);
    expect(outlook?.convectiveCellIntensity).toBe(
      rawField?.weatherOutlook?.convectiveCellIntensity,
    );
    expect(outlook?.convectiveCorrelation).toBe(
      rawField?.weatherOutlook?.convectiveCorrelation,
    );
  });

  test('species chores publish the herd they belong to', async () => {
    const run = await createRun({ seed: 'r20-species-chore' });
    const base = createSession(run);
    const state = base.run.state;
    const source = state.livestock[0]!;
    const patched = {
      ...state,
      livestock: [
        {
          ...source,
          id: 'H-R20',
          speciesId: 'layer',
          head: 40,
          speciesDetail: { kind: 'poultry' },
        },
      ],
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r20-chore',
      round: 0,
      phase: 'morning',
    });
    const chores = context.desks?.speciesChores?.chores ?? [];
    const chore = chores.find((row) => row.herdId === 'H-R20');
    expect(chore).toBeDefined();
    expect(chore?.herdId).toBe('H-R20');
    expect(chore?.choreId.length).toBeGreaterThan(0);
  });
});
