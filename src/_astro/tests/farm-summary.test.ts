import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { Hud } from '../src/components/game/farm-summary.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#farm-summary]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: {
      day: 12,
      yearIndex: 1,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 2,
      practice: false,
    },
    finance: { cashCents: 100_000, debtCents: 0 },
    weather: { today: null },
    fields: [],
    herds: [],
    housings: [],
    ...overrides,
  } as unknown as TurnContext;
}

function renderText(contextValue: TurnContext): string {
  const markup = renderToStaticMarkup(
    createElement(Hud, { context: contextValue, farmName: 'Sunrise Acres' }),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window.document.body.textContent ?? '';
}

describe('farm HUD', () => {
  test('shows the resolved ruleset instead of a static Standard badge', () => {
    const text = renderText(
      context({
        session: {
          day: 12,
          yearIndex: 1,
          horizonDays: 365,
          phase: 'morning',
          roundsLeft: 2,
          practice: false,
          rulesetId: 'realism_v1',
          difficulty: 'hard',
          observability: 'partial',
        },
      }),
    );
    expect(text).toContain('realism_v1 · hard');
    expect(text).toContain('fidelity: partial');
    expect(text).toContain('A missing value is not zero');
    expect(text).toContain('Scored');
    expect(text).not.toContain('Standard · scored');
  });

  test('full fidelity carries no withheld-record warning', () => {
    const text = renderText(
      context({
        session: {
          day: 12,
          yearIndex: 1,
          horizonDays: 365,
          phase: 'morning',
          roundsLeft: 2,
          practice: false,
          observability: 'full',
        },
      }),
    );
    expect(text).toContain('fidelity: full');
    expect(text).not.toContain('A missing value is not zero');
  });

  test('says the ruleset is not reported rather than guessing Standard', () => {
    const text = renderText(context());
    expect(text).toContain('Ruleset not reported');
    expect(text).not.toContain('Standard');
  });

  test('marks practice runs unranked', () => {
    const text = renderText(
      context({
        session: {
          day: 12,
          yearIndex: 1,
          horizonDays: 365,
          phase: 'morning',
          roundsLeft: 2,
          practice: true,
        },
      }),
    );
    expect(text).toContain('Practice · unranked');
  });
});

function weatherDay(offset: number, overrides: Record<string, unknown> = {}) {
  return {
    offset,
    day: 100 + offset,
    tMinC: 11 - offset,
    tMaxC: 22 - offset,
    precipMm: offset === 0 ? 0.4 : 0,
    windMs: 3,
    relativeHumidityPct: 55,
    solarMj: 18,
    ...(offset === 0
      ? { basis: 'settled' as const }
      : { basis: 'seeded-outlook' as const, estimate: true as const }),
    ...overrides,
  };
}

describe('weather strip', () => {
  const today = {
    tMinC: 11,
    tMaxC: 22,
    precipMm: 0.4,
    windMs: 3,
    relativeHumidityPct: 55,
    solarMj: 18,
    forecastBand: {
      band: 'wet',
      wetStreakDays: 4,
      dryStreakDays: 0,
      pWetTomorrow: 0.7,
      regime: 'wet',
    },
    heatDome: {
      armed: true,
      hotDayStreak: 2,
      triggerTempC: 38,
      requiredHotDays: 3,
    },
    spikeProbabilityBand: {
      probabilityPct: 5,
      minUpliftC: 5,
      maxUpliftC: 9,
      activeMonths: [6, 7, 8],
    },
    workWindow: {
      spray: { status: 'closed', code: 'LIGHTNING_WINDOW' },
      harvest: { status: 'open', code: 'OK' },
      outdoor: { status: 'open', code: 'OK' },
    },
    smokeIndex: 12,
    lightningWindow: true,
  };

  test('shows the run, regime, hazards and work windows the engine published', () => {
    const text = renderText(
      context({
        weather: {
          today,
          days: [weatherDay(0), weatherDay(1), weatherDay(2)],
        },
      }),
    );
    expect(text).toContain('regime wet');
    expect(text).toContain('wet run · day 4');
    expect(text).toContain('p(wet tomorrow) 70%');
    expect(text).toContain('heat dome armed');
    expect(text).toContain('hot streak 2/3');
    expect(text).toContain('trigger 38°C');
    expect(text).toContain('heat spike 5%');
    expect(text).toContain('smoke index 12');
    expect(text).toContain('lightning window');
    expect(text).toContain('spray: closed - lightning');
    expect(text).toContain('harvest: open');
    expect(text).toContain('Today only');
  });

  test('tags future rows as estimates and names the missing band', () => {
    const text = renderText(
      context({
        weather: {
          today,
          days: [
            weatherDay(0),
            weatherDay(1, {
              band: { tMinC: { p10: 7, p50: 9, p90: 12 } },
              basis: 'engine-band' as const,
            }),
            weatherDay(2),
          ],
        },
      }),
    );
    expect(text).toContain('settled');
    expect(text).toContain('est.');
    expect(text).toContain('7-12°');
    expect(text).toContain('band n/p');
    expect(text).toContain('uncertainty not published');
  });

  test('says what is not published instead of inventing it', () => {
    const text = renderText(
      context({ weather: { today: {}, days: [weatherDay(0)] } }),
    );
    expect(text).toContain(
      'Not published: run state, heat-dome arming, heat-spike probability.',
    );
    expect(text).toContain('Work-window verdicts not published.');
  });

  test('shows the grid state and backup nights from the power seam', () => {
    const text = renderText(
      context({
        desks: {
          infrastructure: {
            power: {
              gridUp: false,
              cause: 'storm',
              outageDaysRemaining: 3,
              generatorFuelL: 40,
              installedAutomationLoadKw: 5,
              generatorReserveHours: 8,
              pausedAutomation: [
                { assetId: 'AUTO-1', kind: 'auto_feeder', loadKw: 3 },
              ],
            },
          },
        },
      }),
    );
    expect(text).toContain('Grid DOWN (storm)');
    expect(text).toContain('Utilities: grid DOWN (storm)');
    expect(text).toContain('3 day(s) left');
    expect(text).toContain('~0.3 backup nights at load');
    expect(text).toContain('1 automation paused');
  });

  test('carries no grid line when the power seam is absent', () => {
    const text = renderText(context());
    expect(text).not.toContain('Grid up');
    expect(text).not.toContain('Grid DOWN');
  });
});

describe('farm HUD provenance and guards', () => {
  const catalogHash = 'c0ffee'.repeat(10).slice(0, 64);

  test('shows the run catalog pin as a short copyable chip', () => {
    const text = renderText(
      context({
        session: {
          day: 12,
          yearIndex: 1,
          horizonDays: 365,
          phase: 'morning',
          roundsLeft: 2,
          practice: false,
          catalogHash,
        },
      }),
    );
    expect(text).toContain('catalog');
    expect(text).toContain(catalogHash.slice(0, 12));
    expect(text).not.toContain(catalogHash);
  });

  test('says nothing about a catalog pin the server did not report', () => {
    expect(renderText(context())).not.toContain('catalog');
  });

  test('renders the strike meter and the clearing phase per locked tool', () => {
    const text = renderText(
      context({
        guards: {
          locks: [
            {
              tool: 'spray_field',
              failures: 2,
              locked: false,
              clearingPhase: 'afternoon',
            },
            {
              tool: 'sell_spot',
              failures: 3,
              locked: true,
              clearingPhase: 'afternoon',
            },
          ],
        },
      }),
    );
    expect(text).toContain('spray_field');
    expect(text).toContain('×2');
    expect(text).toContain('sell_spot');
    expect(text).toContain('locked');
    expect(text).toContain('clears afternoon');
  });
});
