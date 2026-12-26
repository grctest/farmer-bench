/** Round-25b farm/market: saleable-lot dockage and the per-lot outlet matrix render from published fields. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SaleableLots } from '../src/components/game/market-depth.tsx';
import type { SaleableLotView } from '../src/game/desk-views.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r25b-agent2]]
const LOT = {
  lotId: 'lot-1',
  cropId: 'soybean',
  quantity: 1000,
  unit: 'bu',
  grade: '2',
  basePriceCentsPerUnit: 1200,
  netQuoteCentsPerUnit: 1140,
  moisturePct: 13,
  testWeightLbPerBu: 60,
  wetHoldingHours: 0,
  wetHoldingLimitHours: null,
  phiViolated: false,
  sampleGradeSuspected: false,
  dockagePct: 0.02,
  enablingTool: 'sell_grain',
} as unknown as SaleableLotView;

const OUTLETS = [
  {
    lotId: 'lot-1',
    channelId: 'elevator',
    name: 'Valley Elevator',
    channelType: 'elevator',
    unit: 'bu',
    premiumPct: 0,
    effectivePremiumPct: 0,
    netCentsPerUnit: 1140,
    remainingCapacity: 5000,
    soldToday: 0,
    gradeAccepted: true,
    gateSatisfied: true,
    enablingTool: 'sell_grain',
  },
  {
    lotId: 'lot-1',
    channelId: 'malting',
    name: 'Malting Buyer',
    channelType: 'processor',
    unit: 'bu',
    premiumPct: 4,
    effectivePremiumPct: 4,
    netCentsPerUnit: 1186,
    remainingCapacity: 0,
    soldToday: 1200,
    gradeAccepted: false,
    certificationRequired: 'malting-grade',
    gateSatisfied: false,
    enablingTool: 'sell_grain',
  },
];

describe('SaleableLots dockage and outlet matrix', () => {
  test('dockage is shown as a percentage and in lot units, flagged as pre-haul', () => {
    const html = renderToStaticMarkup(
      createElement(SaleableLots, { lots: [LOT] }),
    );
    expect(html).toContain('Dockage 2%');
    expect(html).toContain('about 20 bu of this lot is docked');
    expect(html).toContain('pre-haul lot readings');
  });

  test('the per-lot outlet matrix renders premium, capacity and gate state', () => {
    const html = renderToStaticMarkup(
      createElement(SaleableLots, {
        lots: [LOT],
        outletMatrix: OUTLETS,
      }),
    );
    expect(html).toContain('Outlet matrix');
    expect(html).toContain('Valley Elevator');
    expect(html).toContain('Malting Buyer');
    expect(html).toContain('+4%');
    expect(html).toContain('5000 bu');
    expect(html).toContain('grade rejected');
  });
});
