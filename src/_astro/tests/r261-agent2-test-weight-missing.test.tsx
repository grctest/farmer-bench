/** Round-261 agent-2 sweep: inspection panel names a missing test weight instead of omitting it. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SaleableLotView } from '../src/api/types.ts';
import { SaleableLots } from '../src/components/game/market-depth.tsx';

const baseLot = {
  lotId: 'L-1',
  cropId: 'corn',
  quantity: 100,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 440,
  moisturePct: 15,
  safeStorageMoistureMinPct: 13,
  safeStorageMoistureMaxPct: 15.5,
  wetHoldingHours: 0,
  wetHoldingLimitHours: 24,
  phiViolated: false,
  sampleGradeSuspected: false,
  enablingTool: 'sell_spot',
};

describe('inspection test weight absent label', () => {
  test('states the test weight is not reported when the lot has none', () => {
    const html = renderToStaticMarkup(
      createElement(SaleableLots, {
        lots: [{ ...baseLot, testWeightLbPerBu: null } as SaleableLotView],
      }),
    );
    expect(html).toContain('Test weight: not reported on this lot.');
  });

  test('does not show the missing label when the lot reports test weight', () => {
    const html = renderToStaticMarkup(
      createElement(SaleableLots, {
        lots: [
          {
            ...baseLot,
            testWeightLbPerBu: 56,
            typicalTestWeightLbPerBu: 56,
          } as SaleableLotView,
        ],
      }),
    );
    expect(html).not.toContain('Test weight: not reported on this lot.');
    expect(html).toContain('Test weight');
  });
});
