import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { NurseryCard } from '../src/components/game/nursery-card.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#nursery-card]]
function contextWith(overrides: Partial<TurnContext>): TurnContext {
  return {
    weather: {
      today: null,
      days: [
        {
          offset: 0,
          day: 40,
          tMinC: 3,
          tMaxC: 18,
          precipMm: 0,
          windMs: 2,
          relativeHumidityPct: 60,
          solarMj: 10,
          basis: 'engine-band',
          band: { tMinC: { p10: -1, p50: 3, p90: 6 } },
        },
      ],
    },
    ...overrides,
  } as unknown as TurnContext;
}

function textOf(element: ReactElement): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

function nursery(overrides: Record<string, unknown> = {}) {
  return {
    batchCount: 1,
    readyBatches: 1,
    nightMinC: 3,
    weatherFactor: 0.95,
    establishmentBasis:
      'seeded night minimum times batch health; an estimate, never a settlement input',
    batches: [
      {
        batchId: 'TRANS-0-1',
        cropId: 'pumpkin',
        nurseryFieldId: 'F-001',
        cells: 100,
        healthPct: 96,
        readyYearIndex: 0,
        readyDay: 1,
        readyThroughYearIndex: 0,
        readyThroughDay: 30,
        readyNow: true,
        daysToReady: 0,
        windowDaysRemaining: 20,
        nightMinC: 3,
        nightWeatherFactor: 0.95,
        expectedEstablishmentPct: 91,
        frostGated: true,
        frostRequiresOverride: false,
        frostFailedStandRisk: 0,
        frostWarnings: [],
        frostBasis: 'open-ground planting gate',
      },
    ],
    alerts: [],
    ...overrides,
  };
}

describe('NurseryCard', () => {
  test('shows readiness, plugs, night band and the establishment estimate', () => {
    const text = textOf(
      createElement(NurseryCard, {
        context: contextWith({ desks: { transplants: nursery() } }),
        onOpenAction: () => undefined,
      } as unknown as Parameters<typeof NurseryCard>[0]),
    );
    expect(text).toContain('TRANS-0-1');
    expect(text).toContain('Pumpkin');
    expect(text).toContain('100');
    expect(text).toContain('Health');
    expect(text).toContain('96%');
    expect(text).toContain('Tonight');
    expect(text).toContain('3 °C');
    expect(text).toContain('band -1–6 °C');
    expect(text).toContain('Expected establishment');
    expect(text).toContain('91');
    expect(text).toContain('Plant this batch');
    expect(text).toContain('Raise a batch');
    expect(text).not.toContain('undefined');
  });

  test('warns at a frost gate and keeps the reason for absent values', () => {
    const text = textOf(
      createElement(NurseryCard, {
        context: contextWith({
          desks: {
            transplants: nursery({
              nightMinC: undefined,
              batches: [
                {
                  ...nursery().batches[0],
                  nightMinC: undefined,
                  nightWeatherFactor: undefined,
                  expectedEstablishmentPct: undefined,
                  frostGated: true,
                  frostRequiresOverride: true,
                  frostFailedStandRisk: 0.65,
                },
              ],
            }),
          },
        }),
        onOpenAction: undefined,
      } as unknown as Parameters<typeof NurseryCard>[0]),
    );
    expect(text).toContain('Frost gate');
    expect(text).toContain('65%');
    expect(text).toContain('Not published');
    expect(text).toContain('without a run seed');
    expect(text).toContain('Warm-window counterfactual');
    expect(text).toContain('Hardening-off progress');
  });

  test('explains an empty nursery and quiet alerts', () => {
    const text = textOf(
      createElement(NurseryCard, {
        context: contextWith({}),
        onOpenAction: () => undefined,
      } as unknown as Parameters<typeof NurseryCard>[0]),
    );
    expect(text).toContain('No nursery batches raised yet');
  });

  test('compares tonight with the next warm night from the engine forecast', () => {
    const baseBatch = nursery().batches[0];
    const text = textOf(
      createElement(NurseryCard, {
        context: contextWith({
          desks: {
            transplants: nursery({
              batches: [
                {
                  ...baseBatch,
                  windowForecast: [
                    {
                      dayOffset: 0,
                      yearIndex: 0,
                      day: 40,
                      nightMinC: 3,
                      weatherFactor: 0.95,
                      expectedEstablishmentPct: 91,
                      frostGated: true,
                      frostRequiresOverride: false,
                      frostFailedStandRisk: 0,
                    },
                    {
                      dayOffset: 2,
                      yearIndex: 0,
                      day: 42,
                      nightMinC: 9,
                      weatherFactor: 1,
                      expectedEstablishmentPct: 96,
                      frostGated: false,
                      frostRequiresOverride: false,
                      frostFailedStandRisk: 0,
                    },
                  ],
                },
              ],
            }),
          },
        }),
        onOpenAction: () => undefined,
      } as unknown as Parameters<typeof NurseryCard>[0]),
    );
    expect(text).toContain('Warm window');
    expect(text).toContain('day 42');
    expect(text).toContain('96%');
    expect(text).toContain('vs 91% tonight');
    expect(text).toContain('2 days of waiting');
  });

  test('warns when the planting window closes before the warm night', () => {
    const baseBatch = nursery().batches[0];
    const text = textOf(
      createElement(NurseryCard, {
        context: contextWith({
          desks: {
            transplants: nursery({
              batches: [
                {
                  ...baseBatch,
                  windowDaysRemaining: 1,
                  windowForecast: [
                    {
                      dayOffset: 0,
                      yearIndex: 0,
                      day: 40,
                      nightMinC: 3,
                      weatherFactor: 0.95,
                      expectedEstablishmentPct: 91,
                      frostGated: true,
                      frostRequiresOverride: false,
                      frostFailedStandRisk: 0,
                    },
                    {
                      dayOffset: 4,
                      yearIndex: 0,
                      day: 44,
                      nightMinC: 11,
                      weatherFactor: 1,
                      expectedEstablishmentPct: 96,
                      frostGated: false,
                      frostRequiresOverride: true,
                      frostFailedStandRisk: 0,
                    },
                  ],
                },
              ],
            }),
          },
        }),
        onOpenAction: () => undefined,
      } as unknown as Parameters<typeof NurseryCard>[0]),
    );
    expect(text).toContain('the planting window closes first');
    expect(text).toContain('frost override still required');
  });
});

describe('NurseryCard stand reconciliation', () => {
  test('pairs a persisted transplant credit with the stand it produced', () => {
    const text = textOf(
      createElement(NurseryCard, {
        context: contextWith({
          desks: { transplants: nursery() },
          fields: [
            {
              id: 'F-4',
              crop: { id: 'pumpkin' },
              emergedPlantsPerAcre: 4_370,
              targetPlantsPerAcre: 4_900,
              populationBonusSplit: {
                population: 4_370,
                target: 4_900,
                establishmentBonusPct: 2,
                basis: 'emerged plants are population truth',
                enablingTool: 'raise_transplants',
              },
            },
            { id: 'F-5', crop: { id: 'corn' }, emergedPlantsPerAcre: 24_000 },
          ],
        }),
        onOpenAction: undefined,
      } as unknown as Parameters<typeof NurseryCard>[0]),
    );
    expect(text).toContain('Stand reconciliation');
    expect(text).toContain('F-4');
    expect(text).toContain('credit 2%');
    expect(text).toContain('stand 4,370 of 4,900 target');
    expect(text).toContain('next step Raise transplants');
    expect(text).not.toContain('next step raise_transplants');
    expect(text).not.toContain('F-5 credit');
  });

  test('names the empty reconciliation when no field carries a credit', () => {
    const text = textOf(
      createElement(NurseryCard, {
        context: contextWith({
          desks: { transplants: nursery() },
          fields: [{ id: 'F-5', crop: { id: 'corn' } }],
        }),
        onOpenAction: undefined,
      } as unknown as Parameters<typeof NurseryCard>[0]),
    );
    expect(text).toContain('Stand reconciliation');
    expect(text).toContain(
      'no field carries a transplant establishment credit',
    );
  });
});
