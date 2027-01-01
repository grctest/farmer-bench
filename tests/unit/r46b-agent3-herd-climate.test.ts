/** Round 46b: herd climate fields published on the flat herd observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r46b-agent3-herd-climate]]
const base = await createRun({ seed: 'r46b-herd-climate' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r46b-herd',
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

describe('herd climate projection', () => {
  test('publishes THI, danger bands, ceilings and forage cover on each herd', async () => {
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.herds.length).toBeGreaterThan(0);
    const herd = context.herds[0] as unknown as Record<string, unknown>;
    expect(typeof herd['thi']).toBe('number');
    expect(typeof herd['windChillC']).toBe('number');
    expect(typeof herd['thermalThreshold']).toBe('number');
    expect(typeof herd['heatCeilingC']).toBe('number');
    expect(typeof herd['heatFertilityCeilingC']).toBe('number');
    expect(typeof herd['droughtForageFactor']).toBe('number');
    expect(typeof herd['coverDaysRemaining']).toBe('number');
    expect(herd['thermalEnablingTool']).toBe('manage_livestock action:shelter');
  });
});
