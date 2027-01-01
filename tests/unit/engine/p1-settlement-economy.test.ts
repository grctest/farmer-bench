/** P1 settlement integrity: valued processing, consumed lots and digestate input. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyDigestate,
  buildDigester,
  ENERGY_SETTLEMENT_DAYS,
  settleBiogasRevenue,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { consumeInventoryQuantity } from '../../../src/farmbench/engine/storage-logistics.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';

// @lat: [[unit-engine#Engine unit tests#p1-settlement-economy]]
const catalog = await loadCatalogBundle();

function stateWithMilkLot(valueCents: number) {
  const base = buildStartingState(catalog);
  const funded = {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
  };
  const built = buildProcessingLine(funded, 'cheese', funded.clock);
  if (!built.ok) throw new TypeError('line build failed');
  return {
    state: {
      ...built.state,
      inventory: [
        ...built.state.inventory,
        {
          id: 'LOT-MILK-TEST',
          productId: 'milk',
          quantity: 100,
          unit: 'kg',
          valueCents,
        },
      ],
    },
    lineId: built.data.id,
  };
}

describe('P1 settlement integrity', () => {
  test('processing books consumed source value plus posted cost, not register price', () => {
    const { state, lineId } = stateWithMilkLot(42_000);
    const processed = processValueAddedBatch(
      state,
      lineId,
      'LOT-MILK-TEST',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) return;
    const finished = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(finished?.valueCents).toBe(
      (processed.data as Record<string, unknown>)['outputValueCents'] as number,
    );
    expect(finished?.valueCents).toBe(42_000 + processed.data.costCents!);
    expect(finished?.valueCents).toBeLessThan(93_500);
    expect(
      processed.state.inventory.some((lot) => lot.id === 'LOT-MILK-TEST'),
    ).toBe(false);
    assertLedgerBalanced(processed.state.ledger);
  });

  test('two different source values cannot mint the same finished value', () => {
    const cheap = stateWithMilkLot(42_000);
    const dear = stateWithMilkLot(500_000);
    const first = processValueAddedBatch(
      cheap.state,
      cheap.lineId,
      'LOT-MILK-TEST',
      cheap.state.clock,
    );
    const second = processValueAddedBatch(
      dear.state,
      dear.lineId,
      'LOT-MILK-TEST',
      dear.state.clock,
    );
    if (!first.ok || !second.ok) throw new TypeError('processing failed');
    expect(first.data.outputValueCents).not.toBe(second.data.outputValueCents);
  });

  test('an unvalued source lot has no provenance and is rejected', () => {
    const { state, lineId } = stateWithMilkLot(0);
    expect(
      processValueAddedBatch(state, lineId, 'LOT-MILK-TEST', state.clock),
    ).toEqual({ ok: false, code: 'NO_PROVENANCE' });
  });

  test('a full inventory draw removes the lot instead of leaving a zero row', () => {
    const base = buildStartingState(catalog);
    const lot = {
      id: 'LOT-DRAW-TEST',
      productId: 'milk',
      quantity: 10,
      unit: 'kg',
      valueCents: 1_000,
    };
    const inventory = [lot, ...base.inventory];
    expect(consumeInventoryQuantity(inventory, lot.id, 10)).not.toContain(lot);
    const partial = consumeInventoryQuantity(inventory, lot.id, 4);
    expect(partial.find((entry) => entry.id === lot.id)?.quantity).toBe(6);
  });

  test('digestate application consumes a valued lot and is idempotent per day', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
      livestock: base.livestock.map((herd) => ({
        ...herd,
        head: 150,
        manureKg: 150 * 50,
      })),
    };
    const built = buildDigester(rich, rich.clock);
    if (!built.ok) throw new TypeError('digester failed');
    const noInput = applyDigestate(built.state, 'F-001', rich.clock);
    if (noInput.ok) throw new TypeError('digestate should require an input');
    expect(noInput.code).toBe('NO_DIGESTATE_INPUT');
    const settled = settleBiogasRevenue(built.state, {
      ...rich.clock,
      day: ENERGY_SETTLEMENT_DAYS,
    });
    if (!settled.ok) throw new TypeError('settlement failed');
    const lot = settled.state.inventory.find(
      (item) => item.productId === 'digestate',
    );
    expect(lot).toBeDefined();
    const applied = applyDigestate(settled.state, 'F-001', rich.clock);
    if (!applied.ok) throw new TypeError('digestate failed');
    const remaining =
      applied.state.inventory.find((item) => item.id === lot?.id)?.quantity ??
      0;
    expect(remaining).toBeLessThan(lot?.quantity ?? 0);
    expect(applied.state.ledger.postings.length).toBeGreaterThan(
      settled.state.ledger.postings.length,
    );
    assertLedgerBalanced(applied.state.ledger);
    const repeat = applyDigestate(applied.state, 'F-001', rich.clock);
    if (repeat.ok) throw new TypeError('repeat application should be refused');
    expect(repeat.code).toBe('ALREADY_APPLIED');
  });
});
