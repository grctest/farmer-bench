/** Round-373b agent-2 sweep: an over-limit wind flags a scaled setback in the label gates. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SprayerHygieneCard } from '../src/components/game/sprayer-hygiene-card.tsx';

const GATE = {
  fieldId: 'F-1',
  cropId: 'corn',
  stage: 'vegetative',
  productId: 'herbicide-grass',
  rateLbPerAcre: 1,
  maxRateLbPerAcre: 2,
  annualAppliedLbPerAcre: 0,
  annualMaxRateLbPerAcre: 10,
  bufferM: 30,
  distanceToSensitiveM: 100,
  windMaxMph: 10,
  observedWindMph: 15,
  reiHours: 12,
  hoursSinceApplication: 2,
  phiDays: 21,
  harvestDay: 110,
  plantBackDays: 10,
  plantBackElapsedDays: 3,
  modeOfAction: 'HRAC 1',
  reasons: [],
  strict: true,
  enablingTool: 'manage_sprayer',
  notPublished: [],
};

function context(): TurnContext {
  return {
    session: { day: 10, yearIndex: 0, horizonDays: 365, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    weather: { today: null, days: [] },
    fields: [],
    herds: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    alerts: [],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks: {
      sprayerHygiene: {
        machines: [
          {
            machineId: 'SPRAYER-1',
            residueProductId: 'herbicide-grass',
            residueMode: 'grass',
          },
        ],
        storage: [],
        notices: [],
        rinsate: [],
        contamination: [],
        boomSpills: [],
        cleanoutCostCents: 4_000,
        cleanoutLabourHours: 0.5,
        cleanoutWaterLitres: 200,
        rinsateDisposalCostCents: 1_500,
        illegalRinsateFineCents: 25_000,
        rinsateDetectionProbability: 0.25,
        noticeValidDays: 30,
        enablingTool: 'manage_sprayer',
        unpublished: [],
        labelCheckRows: [GATE],
      },
    },
  } as unknown as TurnContext;
}

describe('wind-scaled setback', () => {
  test('flags an over-limit wind and scales the setback', () => {
    const html = renderToStaticMarkup(
      createElement(SprayerHygieneCard, {
        context: context(),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('over the limit');
    expect(html).toContain('widen the setback');
    expect(html).toContain('1.5');
  });
});
