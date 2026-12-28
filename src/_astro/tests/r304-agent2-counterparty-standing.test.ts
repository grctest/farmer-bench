/** Round-304 agent-2 sweep: estimateSale accepts a counterparty standing override. */
import { describe, expect, test } from 'bun:test';
import { estimateSale } from '../src/game/sale-estimate.ts';

const lot = {
  lotId: 'L-1',
  cropId: 'corn',
  quantity: 100,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 440,
  buyerStandingMultiplier: 0.95,
  moisturePct: 15,
  testWeightLbPerBu: 56,
  wetHoldingHours: 0,
  wetHoldingLimitHours: 24,
  phiViolated: false,
  sampleGradeSuspected: false,
  enablingTool: 'sell_spot',
};

describe('counterparty standing override', () => {
  test('uses the selected counterparty multiplier in the estimate', () => {
    const estimate = estimateSale(lot as never, 100, 1.05);
    expect(
      estimate.rows.find((row) => row.label === 'Buyer standing')?.value,
    ).toBe('×1.05');
    expect(
      estimate.ladder.find((row) => row.label === 'Standing')?.value,
    ).toBe('×1.05');
  });

  test('falls back to the lot standing when no counterparty is picked', () => {
    const estimate = estimateSale(lot as never, 100);
    expect(
      estimate.ladder.find((row) => row.label === 'Standing')?.value,
    ).toBe('×0.95');
  });
});
