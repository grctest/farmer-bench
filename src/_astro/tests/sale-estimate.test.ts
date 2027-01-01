import { describe, expect, test } from 'bun:test';
import {
  estimateSale,
  grainMoistureGates,
  grainSaleGate,
} from '../src/game/sale-estimate.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#sale-estimate]]
const lot = {
  lotId: 'LOT-1',
  cropId: 'corn',
  quantity: 120,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 438,
  gradeDiscountRate: 0.02,
  buyerStandingMultiplier: 0.95,
  moisturePct: 15,
  moistureDiscountCents: 12,
  dockagePct: 0.021,
  testWeightLbPerBu: 56,
  wetHoldingHours: 0,
  wetHoldingLimitHours: 24,
  phiViolated: false,
  sampleGradeSuspected: false,
  enablingTool: 'sell_spot',
};

describe('sale estimate', () => {
  test('settles the estimate net last, like the elevator ticket', () => {
    const estimate = estimateSale(lot);
    const labels = estimate.rows.map((row) => row.label);
    expect(labels.at(-1)).toBe('Net quote');
    expect(labels.indexOf('Gross at base price')).toBeLessThan(
      labels.indexOf('Net quote'),
    );
  });

  test('itemizes the haircut and totals to net', () => {
    const estimate = estimateSale(lot);
    expect(estimate.haircutCentsPerUnit).toBe(12);
    expect(estimate.grossCents).toBe(54_000);
    expect(estimate.netCents).toBe(52_560);
    const labels = estimate.rows.map((row) => row.label);
    expect(labels).toContain('Grade discount (No. 2)');
    expect(labels).toContain('Buyer standing');
    expect(labels).toContain('Moisture discount');
    expect(labels).toContain('Dockage');
    expect(labels).toContain('Haircut (engine quote)');
    expect(
      estimate.rows.find((row) => row.label === 'Gross at base price')?.value,
    ).toBe('$540.00');
  });

  test('shows the published factors in a base-to-net ladder', () => {
    const estimate = estimateSale(lot);
    expect(estimate.ladder.map((row) => row.label)).toEqual([
      'Base',
      'Grade',
      'Standing',
      'Net',
    ]);
    expect(estimate.ladder.find((row) => row.label === 'Grade')?.value).toBe(
      'No. 2 · -2%',
    );
    expect(
      estimate.ladder.find((row) => row.label === 'Standing')?.value,
    ).toBe('×0.95');
    expect(estimate.ladder.find((row) => row.label === 'Net')?.value).toBe(
      '$4.38/bu',
    );
  });

  test('omits the haircut row at a full quote', () => {
    const estimate = estimateSale({
      ...lot,
      netQuoteCentsPerUnit: 450,
    });
    expect(estimate.haircutCentsPerUnit).toBe(0);
    expect(estimate.rows.map((row) => row.label)).not.toContain(
      'Haircut (engine quote)',
    );
  });

  test('says standing is not published when the lot lacks it', () => {
    const { buyerStandingMultiplier: _standing, ...bare } = lot;
    const estimate = estimateSale(bare);
    expect(
      estimate.ladder.find((row) => row.label === 'Standing')?.value,
    ).toBe('not published');
  });
});

describe('grain sale gate', () => {
  test('names PHI, traceability, moisture and grade checks in order', () => {
    const gate = grainSaleGate(
      { ...lot, phiViolated: true, traceable: false, moisturePct: 19 },
      { severeMoisturePct: 18, dryingGatePct: 15.5 },
    );
    expect(gate.blocks.map((block) => block.id)).toEqual([
      'contract',
      'phi',
      'traceability',
      'moisture',
      'sample-grade',
      'don',
      'buyer-test',
    ]);
    expect(gate.blocked).toBe(true);
    expect(gate.blocks[1]?.status).toBe('blocked');
    expect(gate.blocks[2]?.status).toBe('blocked');
    const moisture = gate.blocks[3];
    expect(moisture?.status).toBe('blocked');
    expect(moisture?.remedy).toContain('Dry the batch in the Storage desk');
    expect(gate.blocks[0]?.status).toBe('not-published');
    expect(
      gate.blocks.find((block) => block.id === 'buyer-test')?.status,
    ).toBe('not-published');
  });

  test('above the drying gate warns, inside it stays clear', () => {
    const drying = grainSaleGate(lot, {
      severeMoisturePct: 18,
      dryingGatePct: 14,
    });
    expect(
      drying.blocks.find((block) => block.id === 'moisture')?.status,
    ).toBe('warn');
    const clear = grainSaleGate(lot, {
      severeMoisturePct: 18,
      dryingGatePct: 15.5,
    });
    expect(
      clear.blocks.find((block) => block.id === 'moisture')?.status,
    ).toBe('open');
  });

  test('a non-bushel lot says the moisture gate does not apply', () => {
    const gate = grainSaleGate({ ...lot, unit: 'bunch', moisturePct: null });
    expect(
      gate.blocks.find((block) => block.id === 'moisture')?.status,
    ).toBe('not-published');
    expect(
      gate.blocks.find((block) => block.id === 'moisture')?.detail,
    ).toContain('bunch');
  });

  test('reads moisture gates from the published crop handling rows', () => {
    const gates = grainMoistureGates([
      {
        cropId: 'corn',
        handling: { severeMoisturePct: 18, dryingGatePct: 15.5 },
      },
      { cropId: 'wheat' },
      'not-a-row',
    ]);
    expect(gates.get('corn')).toEqual({
      severeMoisturePct: 18,
      dryingGatePct: 15.5,
    });
    expect(gates.has('wheat')).toBe(false);
  });
});
