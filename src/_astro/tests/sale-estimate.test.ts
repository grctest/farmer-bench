import { describe, expect, test } from 'bun:test';
import { estimateSale } from '../src/game/sale-estimate.ts';

const lot = {
  lotId: 'LOT-1',
  cropId: 'corn',
  quantity: 120,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 438,
  moisturePct: 15,
  testWeightLbPerBu: 56,
  wetHoldingHours: 0,
  wetHoldingLimitHours: 24,
  phiViolated: false,
  sampleGradeSuspected: false,
  enablingTool: 'sell_spot',
};

describe('sale estimate', () => {
  test('itemizes the haircut and totals to net', () => {
    const estimate = estimateSale(lot);
    expect(estimate.haircutCentsPerUnit).toBe(12);
    expect(estimate.grossCents).toBe(54_000);
    expect(estimate.netCents).toBe(52_560);
    expect(estimate.rows.map((row) => row.label)).toContain(
      'Grade / standing haircut',
    );
    expect(
      estimate.rows.find((row) => row.label === 'Gross estimate')?.value,
    ).toBe('$540.00');
  });

  test('omits the haircut row at a full quote', () => {
    const estimate = estimateSale({
      ...lot,
      netQuoteCentsPerUnit: 450,
    });
    expect(estimate.haircutCentsPerUnit).toBe(0);
    expect(estimate.rows.map((row) => row.label)).not.toContain(
      'Grade / standing haircut',
    );
  });
});
