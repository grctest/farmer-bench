/** Round-346g agent-2 sweep: the grain sale gate names the DON/fusarium check from the lot fields. */
import { describe, expect, test } from 'bun:test';
import type { SaleableLotView } from '../src/game/desk-views.ts';
import {
  grainMoistureGates,
  grainSaleGate,
} from '../src/game/sale-estimate.ts';

const lot = {
  lotId: 'L-1',
  cropId: 'barley',
  quantity: 100,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 500,
  netQuoteCentsPerUnit: 490,
  moisturePct: 13.5,
  testWeightLbPerBu: 56,
  wetHoldingHours: 0,
  wetHoldingLimitHours: 24,
  phiViolated: false,
  sampleGradeSuspected: false,
  donRiskPct: null,
} as unknown as SaleableLotView;

describe('don sale gate', () => {
  test('warns when a lot carries a DON risk reading', () => {
    const gate = grainSaleGate({ ...lot, donRiskPct: 12 });
    const don = gate.blocks.find((block) => block.id === 'don');
    expect(don?.status).toBe('warn');
    expect(don?.detail).toContain('12%');
  });

  test('blocks a lot the head-blight window rejected for fusarium', () => {
    const gate = grainSaleGate({ ...lot, donRiskPct: 40, fusariumRejected: true });
    const don = gate.blocks.find((block) => block.id === 'don');
    expect(don?.status).toBe('blocked');
    expect(gate.blocked).toBe(true);
  });

  test('stays open at zero risk and not-published when absent', () => {
    const open = grainSaleGate({ ...lot, donRiskPct: 0 });
    expect(open.blocks.find((block) => block.id === 'don')?.status).toBe('open');
    const unknown = grainSaleGate({ ...lot, donRiskPct: null });
    expect(unknown.blocks.find((block) => block.id === 'don')?.status).toBe(
      'not-published',
    );
  });

  test('carries the catalog commodity reference into the gate stamp', () => {
    const gates = grainMoistureGates([
      {
        cropId: 'barley',
        handling: { severeMoisturePct: 18, dryingGatePct: 15 },
        referencePriceCentsPerUnit: 450,
        referencePriceUnit: 'bu',
      },
    ]);
    const gate = grainSaleGate(lot, gates.get('barley'));
    expect(gate.blocks[0]?.detail).toContain('Commodity reference');
    expect(gate.blocks[0]?.detail).toContain('/bu');
  });
});
