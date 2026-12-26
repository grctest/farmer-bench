import { describe, expect, test } from 'bun:test';
import { structureStatus } from '../src/components/game/storage-desk.tsx';
import type { SaleableLotView } from '../src/game/desk-views.ts';
import {
  inspectionGauges,
  lotQuality,
  storageGuidance,
  storageLotPassport,
} from '../src/game/lot-quality.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r21-agent1]]
function saleableLot(
  overrides: Partial<SaleableLotView> & Record<string, unknown>,
): SaleableLotView {
  return {
    lotId: 'LOT-OATS',
    cropId: 'oats',
    quantity: 1000,
    unit: 'bu',
    grade: 'B',
    basePriceCentsPerUnit: 900,
    netQuoteCentsPerUnit: 850,
    moisturePct: 14,
    testWeightLbPerBu: 38,
    wetHoldingHours: 0,
    wetHoldingLimitHours: null,
    phiViolated: false,
    sampleGradeSuspected: false,
    enablingTool: 'sell_spot',
    ...overrides,
  } as SaleableLotView;
}
describe('round-21 crop-safe moisture band consumer', () => {
  test('grain guidance reads the catalog band the engine publishes', () => {
    const guidance = storageGuidance({
      lotId: 'LOT-OATS',
      productId: 'oats',
      unit: 'bu',
      moisturePct: 14,
      safeStorageMoistureMinPct: 12,
      safeStorageMoistureMaxPct: 13,
    });
    expect(guidance.className).toBe('grain');
    expect(guidance.risks.join(' ')).toContain('12-13% safe band');
    expect(guidance.drying).toContain('13% moisture or below');
  });

  test('grain guidance falls back to the local band when none is published', () => {
    const guidance = storageGuidance({
      lotId: 'LOT-CORN',
      productId: 'corn',
      unit: 'bu',
      moisturePct: 19,
    });
    expect(guidance.risks.join(' ')).toContain('15% safe band');
  });

  test('the lot passport shows the published band as the moisture reason', () => {
    const passport = storageLotPassport({
      lotId: 'LOT-OATS',
      productId: 'oats',
      unit: 'bu',
      moisturePct: 14,
      safeStorageMoistureMinPct: 12,
      safeStorageMoistureMaxPct: 13,
    });
    const moisture = passport.rows.find((entry) => entry.label === 'Moisture');
    expect(moisture?.reason).toBe('safe band 12-13% for this crop');
    expect(moisture?.tone).toBe('warning');
  });

  test('the saleable lot readout and gauge use the published band', () => {
    const lot = saleableLot({
      safeStorageMoistureMinPct: 12,
      safeStorageMoistureMaxPct: 13,
    });
    const lines = lotQuality(lot);
    const moisture = lines.find((entry) => entry.label === 'Moisture');
    expect(moisture?.tone).toBe('warning');
    expect(moisture?.reason).toContain('12-13% safe band');

    const gauge = inspectionGauges(lot).find(
      (entry) => entry.label === 'Moisture',
    );
    expect(gauge?.tone).toBe('warning');
    expect(gauge?.safeBand).toBe('12-13%');
  });

  test('the storage chip prefers the engine status verdict when published', () => {
    expect(structureStatus({ condition: 90, status: 'heating' })).toEqual({
      label: 'Heating',
      tone: 'danger',
      reason: 'the engine published status heating',
    });
    expect(structureStatus({ condition: 90, status: 'watch' }).label).toBe(
      'Watch',
    );
    expect(structureStatus({ condition: 90, status: 'healthy' }).label).toBe(
      'Healthy',
    );
  });
});
