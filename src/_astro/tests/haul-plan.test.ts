import { describe, expect, test } from 'bun:test';
import type { SaleableLotView } from '../src/game/desk-views.ts';
import {
  DELIVERY_ACTION,
  deliveryStage,
  haulEstimate,
} from '../src/game/haul-plan.ts';

const lot: SaleableLotView = {
  lotId: 'LOT-1',
  cropId: 'corn',
  quantity: 120,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 420,
  moisturePct: 16,
  testWeightLbPerBu: 56,
  wetHoldingHours: 0,
  wetHoldingLimitHours: null,
  phiViolated: false,
  sampleGradeSuspected: false,
  enablingTool: 'sell_spot',
};

describe('haul plan', () => {
  test('maps delivery status to the next chain stage', () => {
    expect(deliveryStage(undefined)).toBe('unknown');
    expect(deliveryStage('booked for day 4')).toBe('haul');
    expect(deliveryStage('hauled')).toBe('settle');
    expect(deliveryStage('received at elevator')).toBe('settle');
    expect(deliveryStage('settled')).toBe('done');
    expect(deliveryStage('weird')).toBe('unknown');
    expect(DELIVERY_ACTION.schedule).toBe('schedule-delivery');
    expect(DELIVERY_ACTION.haul).toBe('haul-load');
    expect(DELIVERY_ACTION.settle).toBe('settle-elevator');
  });

  test('estimates gross, handling and net', () => {
    const estimate = haulEstimate({
      lot,
      quantity: 100,
      handlingCentsPerBu: 12,
    });
    expect(
      estimate.rows.find((row) => row.label === 'Gross estimate')?.value,
    ).toBe('$420.00');
    expect(estimate.rows.find((row) => row.label === 'Handling')?.value).toBe(
      '-$12.00',
    );
    expect(estimate.netCents).toBe(40_800);
    expect(estimate.dryingOffer).toBeUndefined();
  });

  test('offers drying from the engine moisture dock', () => {
    const estimate = haulEstimate({
      lot: { ...lot, moistureDiscountCents: 300 },
    });
    expect(
      estimate.rows.find((row) => row.label === 'Handling'),
    ).toBeUndefined();
    expect(estimate.dryingOffer).toContain('$3.00');
  });
});
