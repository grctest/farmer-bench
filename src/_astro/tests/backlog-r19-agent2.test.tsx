/** Round-19 farm/market consumers: buyer-board price stamp and slot names. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BuyerBoard } from '../src/components/game/market-depth.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r19-agent2]]
const lot = {
  lotId: 'L-1',
  cropId: 'sorghum',
  quantity: 120,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 438,
  buyerStandingMultiplier: 1,
  moisturePct: 13,
  wetHoldingHours: 0,
  wetHoldingLimitHours: 24,
  phiViolated: false,
  sampleGradeSuspected: false,
  quoteDay: 12,
  quoteYearIndex: 0,
  quoteAgeDays: 0,
  enablingTool: 'sell_spot',
};

describe('buyer-board price stamp', () => {
  test('names the crop, base price and quote day beside the comparison', () => {
    const html = renderToStaticMarkup(
      createElement(BuyerBoard, {
        standing: {
          counterparties: [
            {
              counterpartyId: 'elevator',
              score: 60,
              band: 'steady',
              priceMultiplier: 1,
            },
          ],
          feeBands: [],
        },
        elevator: undefined,
        lot: lot as never,
      }),
    );
    expect(html).toContain('Price stamp');
    expect(html).toContain('Sorghum');
    expect(html).toContain('$4.50/bu');
    expect(html).toContain('$4.38/bu');
    expect(html).toContain('day 12 close');
  });

  test('leaves the stamp off when no lot is selected', () => {
    const html = renderToStaticMarkup(
      createElement(BuyerBoard, {
        standing: { counterparties: [], feeBands: [] },
        elevator: undefined,
      }),
    );
    expect(html).not.toContain('Price stamp');
  });
});

describe('elevator slot names', () => {
  test('humanises the elevator and owner ids instead of printing raw ids', () => {
    const html = renderToStaticMarkup(
      createElement(BuyerBoard, {
        standing: { counterparties: [], feeBands: [] },
        elevator: {
          slots: [
            {
              slotId: 'slot-1',
              elevatorId: 'grain_elevator',
              day: 3,
              capacityUnits: 100,
              bookedUnits: 40,
              ownerId: 'npc_1',
            },
          ],
          capacityUnits: 100,
          bookedUnits: 40,
          queueDays: 1,
          freightCentsPerKm: 10,
          queueCostCentsPerHour: 100,
        },
      }),
    );
    expect(html).toContain('Grain Elevator');
    expect(html).toContain('owner Npc 1');
    expect(html).not.toContain('>grain_elevator<');
  });
});
