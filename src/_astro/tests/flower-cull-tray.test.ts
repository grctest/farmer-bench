import { describe, expect, test } from 'bun:test';
import {
  flowerCullActionPrefill,
  flowerCullActions,
  flowerCullRows,
  flowerDisposalRecords,
} from '../src/game/flower-cull-tray.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#flower-cull-tray]]
function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'sell-direct',
    verb: 'market',
    label: 'Sell to a direct channel',
    description: 'Sell a lot straight to a buyer.',
    toolName: 'sell_direct',
    propertyKeys: ['lot_id', 'channel', 'quantity'],
    available: true,
    suggestedValues: {},
    targets: [],
    inputs: [],
    ...overrides,
  };
}

describe('flower cull tray', () => {
  test('keeps only cull flower lots and publishes bunches, value and cost', () => {
    const rows = flowerCullRows(
      [
        {
          lotId: 'FL-2',
          productId: 'cut_flowers',
          quantity: 8,
          unit: 'bunch',
          flowerGrade: 'cull',
        },
        {
          lotId: 'FL-1',
          productId: 'cut_flowers',
          quantity: 4,
          unit: 'bunch',
          flowerGrade: 'florist_b',
        },
        {
          lotId: 'FL-3',
          productId: 'sunflower_flowers',
          quantity: 6,
          unit: 'bunch',
          flowerGrade: null,
          grade: 'cull',
        },
      ],
      [{ productId: 'cut_flowers', priceCents: 1200, unit: 'bunch' }],
      [{ lotId: 'FL-2', costCents: 200 }],
    );
    expect(rows.map((row) => row.lotId)).toEqual(['FL-2', 'FL-3']);
    expect(rows[0]).toEqual({
      lotId: 'FL-2',
      productId: 'cut_flowers',
      bunches: 8,
      unit: 'bunch',
      valueCents: 9600,
      disposalCostCents: 200,
    });
    expect(rows[1]?.valueCents).toBeUndefined();
    expect(rows[1]?.disposalCostCents).toBeUndefined();
  });

  test('reads a disposal cost from the ledger posting that carries it', () => {
    const records = flowerDisposalRecords([
      {
        memo: 'Flower disposal: cut_flowers (FL-2)',
        entries: [
          { accountId: 'losses', direction: 'debit', amountCents: 200 },
          { accountId: 'cash', direction: 'credit', amountCents: 200 },
        ],
      },
      {
        memo: 'Seed purchase',
        entries: [
          { accountId: 'inputs', direction: 'debit', amountCents: 500 },
          { accountId: 'cash', direction: 'credit', amountCents: 500 },
        ],
      },
    ]);
    expect(records).toEqual([{ lotId: 'FL-2', costCents: 200 }]);
  });

  test('offers lot actions ahead of unrelated ones and prefills declared keys', () => {
    const sell = action({});
    const unrelated = action({
      id: 'sell-machine',
      toolName: 'sell_machine',
      label: 'Sell a machine',
      description: 'Sell a machine you no longer need.',
      propertyKeys: ['machineId'],
    });
    const waste = action({
      id: 'dispose',
      toolName: 'collect_waste',
      label: 'Dispose or compost waste',
      description: 'Collect waste or start compost.',
      propertyKeys: ['collected'],
      available: false,
    });
    const selected = flowerCullActions([unrelated, waste, sell]);
    expect(selected.map((entry) => entry.id)).toEqual([
      'sell-direct',
      'dispose',
    ]);
    expect(
      flowerCullActionPrefill(sell, {
        lotId: 'FL-2',
        productId: 'cut_flowers',
      }),
    ).toEqual({ lot_id: 'FL-2' });
    expect(
      flowerCullActionPrefill(waste, {
        lotId: 'FL-2',
        productId: 'cut_flowers',
      }),
    ).toEqual({});
  });
});
