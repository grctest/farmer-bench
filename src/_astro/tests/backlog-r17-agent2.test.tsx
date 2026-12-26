/** Round-17 farm/market consumers: option-contract picker, elevator shares. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { buildEntityOptions } from '../src/game/entity-options.ts';
import { BuyerBoard, SaleableLots } from '../src/components/game/market-depth.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r17-agent2]]
describe('option contract picker options', () => {
  const optionContract = {
    id: 'corn-call-nov',
    name: 'Corn call',
    underlyingCropId: 'corn',
    kind: 'call',
    unit: 'bu',
    contractSize: 5000,
    minStrikeCents: 450,
    maxStrikeCents: 550,
    premiumPct: 4,
    marginPct: 10,
    expiryMonth: 11,
    expiryDay: 1,
  };

  test('offers published option contracts on contractId', () => {
    const context = {
      session: { day: 10, phase: 'morning' },
      fields: [],
      herds: [],
      machines: [],
      workers: [],
      products: [],
      records: [],
      workOrders: [],
      inventory: [],
      housings: [],
      tools: [],
      desks: {
        catalogues: { optionsContracts: [optionContract] },
      },
    } as unknown as TurnContext;
    const options = buildEntityOptions(context);
    const contracts = options['contractId'] ?? [];
    expect(contracts.map((entry) => entry.value)).toContain('corn-call-nov');
    const option = contracts.find((entry) => entry.value === 'corn-call-nov');
    expect(option?.label).toContain('Corn call');
    expect(option?.detail).toContain('$4.50');
    expect(option?.detail).toContain('expires 11/1');
  });

  test('leaves contractId unset when no contracts are published', () => {
    const context = {
      session: { day: 10, phase: 'morning' },
      fields: [],
      herds: [],
      machines: [],
      workers: [],
      products: [],
      records: [],
      workOrders: [],
      inventory: [],
      housings: [],
      tools: [],
    } as unknown as TurnContext;
    expect(buildEntityOptions(context)['contractId']).toBeUndefined();
  });
});

describe('saleable lot hold and shelf columns', () => {
  test('renders published days held and wet shelf hours', () => {
    const html = renderToStaticMarkup(
      createElement(SaleableLots, {
        lots: [
          {
            lotId: 'L-1',
            cropId: 'corn',
            quantity: 120,
            unit: 'bu',
            grade: 'No. 2',
            basePriceCentsPerUnit: 450,
            netQuoteCentsPerUnit: 438,
            moisturePct: 15.5,
            wetHoldingHours: 4,
            wetHoldingLimitHours: 24,
            phiViolated: false,
            sampleGradeSuspected: false,
            enablingTool: 'sell_spot',
          } as never,
        ],
        daysHeld: new Map([['L-1', 6]]),
      }),
    );
    expect(html).toContain('Held');
    expect(html).toContain('Wet shelf');
    expect(html).toContain('6d');
    expect(html).toContain('20h');
  });
});

describe('elevator owner shares', () => {
  test('renders the published booked-units-by-owner table', () => {
    const html = renderToStaticMarkup(
      createElement(BuyerBoard, {
        standing: { counterparties: [], feeBands: [] },
        elevator: {
          slots: [],
          capacityUnits: 10,
          bookedUnits: 4,
          bookedUnitsByOwner: [
            { ownerId: 'npc_1', bookedUnits: 3, sharePct: 75 },
          ],
          queueDays: 1,
          queueWaitDays: 2,
          queueWaitHours: 24,
          freightCentsPerKm: 10,
          queueCostCentsPerHour: 100,
        },
      }),
    );
    expect(html).toContain('Elevator owner shares');
    expect(html).toContain('Npc 1');
    expect(html).toContain('75%');
    expect(html).toContain('next slot in 2d');
    expect(html).toContain('24h');
  });
});
