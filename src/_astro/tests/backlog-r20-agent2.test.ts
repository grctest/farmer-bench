/** Round-20 farm/market receipts: named outcome lines on a committed receipt. */
import { describe, expect, test } from 'bun:test';
import { receiptLinesFromDetails } from '../src/game/settlement-preview.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r20-agent2]]
describe('settlement receipt outcome lines', () => {
  test('keeps the residual-risk and no-charge confirmation lines', () => {
    const lines = receiptLinesFromDetails({
      residualRisk: 'Runoff risk still sits with the next rain event.',
      noCharge: 'PVY and blackleg found no chargeable defect.',
      netCents: 9_000,
    });
    const labels = lines.map((line) => line.label);
    expect(labels).toContain('Residual risk');
    expect(labels).toContain('No charge');
  });

  test('keeps a priced breach acknowledgement and its receipt labels', () => {
    const lines = receiptLinesFromDetails({
      breachPriceCents: 4_200,
      acknowledgement: 'Applied after the 7-day pre-harvest interval.',
      netCents: 9_000,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Breach price')).toBe('$42.00');
    expect(byLabel.get('Acknowledgement')).toBe(
      'Applied after the 7-day pre-harvest interval.',
    );
  });

  test('itemizes specialty premium, failed-lot discount and feed fallback', () => {
    const lines = receiptLinesFromDetails({
      premiumCents: 1_500,
      failedLotDiscountCents: 900,
      feedFallbackCents: 600,
      netCents: 10_800,
    });
    const labels = lines.map((line) => line.label);
    expect(labels).toContain('Premium');
    expect(labels).toContain('Failed-lot discount');
    expect(labels).toContain('Feed fallback');
  });
});
