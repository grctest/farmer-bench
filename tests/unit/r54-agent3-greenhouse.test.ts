/** Round 54: greenhouse climate published on the flat field observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r54-agent3-greenhouse]]
const base = await createRun({ seed: 'r54-greenhouse' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r54-greenhouse',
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

describe('field greenhouse projection', () => {
  test('publishes humidity, mode, disease factor and enabling tool', async () => {
    const first = base.state.fields[0];
    if (first === undefined) throw new Error('missing field');
    const state = {
      ...base.state,
      fields: [
        {
          ...first,
          greenhouseClimate: {
            mode: 'heat',
            setpointC: 18,
            humidityPct: 85,
            targetHumidityPct: 70,
            degreeHours: 12,
            stickyCount: 0,
            lastScoutDay: 1,
            beneficialReleases: 1,
          },
        },
        ...base.state.fields.slice(1),
      ],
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
    const row = context.fields.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as Record<string, unknown>)['id'] === first.id,
    ) as Record<string, unknown> | undefined;
    const greenhouse = row?.['greenhouse'] as Record<string, unknown> | undefined;
    expect(greenhouse?.['mode']).toBe('heat');
    expect(greenhouse?.['humidityPct']).toBe(85);
    expect(greenhouse?.['diseaseFactor']).toBeGreaterThan(1);
    expect(greenhouse?.['enablingTool']).toBe('manage_greenhouse action=climate');
  });
});
