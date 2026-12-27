/** Round-192 agent-2 sweep: weather days publish leaf wetness with n/p fallback. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRun, createSession } from '../../_elysia/app/src/benchmark.ts';
import type { SessionView, WeatherView } from '../../_elysia/app/src/protocol.ts';
import { buildTurnContext } from '../../_elysia/app/src/sessions/observation.ts';
import { WeatherStrip } from '../src/components/game/weather-strip.tsx';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r192-agent2',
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

describe('weather leaf wetness', () => {
  test('publishes leaf wetness hours on each weather day', async () => {
    const run = await createRun({ seed: 'r192-leaf-wetness' });
    const session = createSession(run);
    const context = await buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const day = context.weather?.days[0];
    expect(typeof day?.leafWetnessHours).toBe('number');
    expect(day?.leafWetnessHours).toBeGreaterThanOrEqual(0);
    expect(day?.leafWetnessHours).toBeLessThanOrEqual(24);
  });

  test('WeatherStrip shows the hours and names an unknown reading', () => {
    const weather = {
      today: null,
      days: [
        {
          offset: 0,
          day: 1,
          tMinC: 12,
          tMaxC: 24,
          precipMm: 3,
          windMs: 2,
          relativeHumidityPct: 70,
          solarMj: 18,
          basis: 'settled',
          leafWetnessHours: 14.5,
        },
        {
          offset: 1,
          day: 2,
          tMinC: 12,
          tMaxC: 24,
          precipMm: 0,
          windMs: 2,
          relativeHumidityPct: 55,
          solarMj: 18,
          basis: 'seeded-outlook',
        },
      ],
    } as unknown as WeatherView;
    const text = renderToStaticMarkup(
      createElement(WeatherStrip, { weather, climate: undefined, fields: [] }),
    );
    expect(text).toContain('leaf wetness 14.5h');
    expect(text).toContain('leaf wetness n/p');
  });
});
