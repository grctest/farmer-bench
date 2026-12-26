import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, createSession } from '../src/benchmark.ts';
import type {
  DiversifiedDeskView,
  WeatherTodayView,
  WeatherView,
} from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r21-agent2]]
describe('round-21 typed weather today and ecology slices', () => {
  test('WeatherView.today is a typed read, not unknown', () => {
    expectTypeOf<WeatherView['today']>().toEqualTypeOf<
      WeatherTodayView | null
    >();
  });

  test('the observation forwards today weather as the typed record', async () => {
    const run = await createRun({ seed: 'r21-weather-today' });
    const session = createSession(run);
    const context = await buildTurnContext({
      session,
      sessionView: {
        sessionId: 'session-r21-agent2',
        runRef: 'run-ref',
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
      },
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const today = context.weather.today;
    expect(today).not.toBeNull();
    expect(typeof today?.tMinC).toBe('number');
    expect(typeof today?.tMaxC).toBe('number');
    expect(typeof today?.relativeHumidityPct).toBe('number');
    expect(typeof context.desks?.weather?.today?.precipMm).toBe('number');
  });

  test('ecology.diversified is a typed counts slice', () => {
    expectTypeOf<DiversifiedDeskView['events']>().toEqualTypeOf<number>();
    expectTypeOf<DiversifiedDeskView['energySites']>().toEqualTypeOf<number>();
    expectTypeOf<DiversifiedDeskView['digesters']>().toEqualTypeOf<number>();
    expectTypeOf<DiversifiedDeskView['energySiteFieldIds']>().toEqualTypeOf<
      readonly string[] | undefined
    >();
  });
});
