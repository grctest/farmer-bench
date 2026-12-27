/** Round-48b: the grain drying card draws moisture against the engine target. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { StorageDesk } from '../src/components/game/storage-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r48b-agent1]]
describe('grain drying moisture gauge', () => {
  test('draws the engine target beside the lot moisture', () => {
    const markup = renderToStaticMarkup(
      createElement(StorageDesk, {
        context: {
          session: { day: 100, yearIndex: 0 },
          weather: { today: null, days: [] },
          records: [],
          deadlines: [],
          alerts: [],
          fields: [],
          inventory: [],
          herds: [],
          machines: [],
          workOrders: [],
          workers: [],
          crops: [],
          products: [],
          marketPrices: [],
          tools: [],
          roundBudget: { used: 1, left: 4, max: 5 },
          desks: {
            storage: {
              active: true,
              structures: [],
              lots: [],
              rootLots: [],
              alerts: [],
              dryingBatches: [],
              dryer: {
                id: 'DRYER-1',
                capacityBuPerHour: 100,
                fuelLitresPerBu: 0.5,
                outOfService: false,
              },
              drying: [
                {
                  lotId: 'LOT-1',
                  productId: 'corn',
                  moisturePct: 21,
                  quantityBu: 1000,
                  safeMinPct: 13,
                  safeMaxPct: 15,
                  targetMoisturePct: 15,
                  moisturePointsToSafePct: 6,
                  rateCentsPerBu: 25,
                  costCents: 1500,
                  hours: 10,
                  fuelGallons: 50,
                  fuelGallonsPerPoint: 2.5,
                  maxBushelsPerPass: 400,
                  maxHoursPerPass: 4,
                  capacityBuPerHour: 100,
                  enablingTool: 'manage_storage',
                },
              ],
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Grain moisture · engine target 15%');
    expect(markup).toContain('21');
  });
});
