/** Enhanced audit F61-1: a finished bouquet's persisted grade prices the sale. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { GRADE_DISCOUNTS } from '../../../src/farmbench/engine/grade-discounts.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { finishedGoodPriceCentsPerKg } from '../../../src/farmbench/engine/value-added-processing.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';

// @lat: [[unit-engine#Engine unit tests#enh-bouquet-grade]]
const sellDirectTool = marketChannelsToolEntries.find(
  (entry) => entry.tool.name === 'sell_direct',
)?.tool;
if (sellDirectTool === undefined) throw new Error('sell_direct missing');

const QUANTITY = 10;
const REGISTER_CENTS_PER_KG =
  finishedGoodPriceCentsPerKg('processed_bouquet') ?? 0;

interface SaleData {
  grade: string;
  priceCentsPerUnit: number;
  revenueCents: number;
  labourCents: number;
  ignoredArgs?: string[];
}

// direct_local publishes a 10% headline premium, scaled by standing (50) to
// an effective 5% before the persisted grade discount.
const DIRECT_LOCAL_PRICE = Math.round(REGISTER_CENTS_PER_KG * 1.05);

type BouquetContext = Awaited<ReturnType<typeof bouquetContext>>;

/**
 * Fresh run carrying one finished bouquet lot plus its source lot and batch
 * lineage. Booked value (1,000 c/kg) is deliberately below the register quote
 * so a cost-basis cap would flatten the grade difference.
 */
async function bouquetContext(seed: string, grade: string) {
  const run = await createRun({ seed });
  const state = run.state;
  const sourceLot = {
    id: 'L-FLOWER-SOURCE',
    productId: 'cut_flowers',
    quantity: QUANTITY,
    unit: 'bunch',
    valueCents: 5_000,
    grade,
  } satisfies FarmState['inventory'][number];
  const bouquetLot = {
    id: 'L-BOUQUET',
    productId: 'processed_bouquet',
    quantity: QUANTITY,
    unit: 'kg',
    valueCents: 1_000,
    grade,
    processedFromLotId: sourceLot.id,
  } satisfies FarmState['inventory'][number];
  const nextState: FarmState = {
    ...state,
    livestock: [],
    inventory: [...state.inventory, sourceLot, bouquetLot],
    extendedSystems: {
      ...state.extendedSystems,
      marketSalePaths: { contracts: 0 },
      valueAdded: {
        lines: [],
        batches: [
          {
            id: 'VAL-BATCH-BOUQUET',
            lineId: 'VAL-BOUQUET-0',
            outputLotId: bouquetLot.id,
            sourceLotId: sourceLot.id,
            sourceProductId: sourceLot.productId,
            kind: 'bouquet',
            producedYearIndex: state.clock.yearIndex,
            producedDay: state.clock.day,
            shelfLifeDays: 10,
            spoiled: false,
          },
        ],
      },
    },
  };
  return { ...run, state: nextState };
}

/** Sells the bouquet through the direct outlet and reports cash and inventory. */
function sellBouquet(
  context: BouquetContext,
  extraArgs: Record<string, unknown> = {},
) {
  const cashBefore = accountBalanceCents(context.state.ledger, 'cash');
  const tool = sellDirectTool;
  if (tool === undefined) throw new Error('sell_direct missing');
  const result = tool.invoke(
    context.state,
    {
      channel: 'direct_local',
      crop: 'processed_bouquet',
      quantity: QUANTITY,
      lotId: 'L-BOUQUET',
      ...extraArgs,
    },
    { catalog: context.catalog, seed: context.seed },
  );
  const remaining =
    result.state.inventory.find((lot) => lot.id === 'L-BOUQUET')?.quantity ?? 0;
  return {
    result,
    data: result.data as SaleData,
    cashDelta: accountBalanceCents(result.state.ledger, 'cash') - cashBefore,
    consumed: QUANTITY - remaining,
  };
}

describe('finished bouquet grade pricing', () => {
  test('florist_a bouquet sells above florist_c for the same quantity', async () => {
    const premium = sellBouquet(
      await bouquetContext('bouquet-grade-a', 'florist_a'),
    );
    const standard = sellBouquet(
      await bouquetContext('bouquet-grade-c', 'florist_c'),
    );
    expect(premium.result.code).toBe('OK');
    expect(standard.result.code).toBe('OK');
    expect(premium.data.grade).toBe('florist_a');
    expect(standard.data.grade).toBe('florist_c');
    expect(premium.data.priceCentsPerUnit).toBe(DIRECT_LOCAL_PRICE);
    expect(standard.data.priceCentsPerUnit).toBe(
      Math.round(
        DIRECT_LOCAL_PRICE * (1 - (GRADE_DISCOUNTS['florist_c'] ?? 0)),
      ),
    );
    expect(premium.data.priceCentsPerUnit).toBeGreaterThan(
      standard.data.priceCentsPerUnit,
    );
    expect(premium.data.revenueCents).toBeGreaterThan(
      standard.data.revenueCents,
    );
    expect(premium.consumed).toBe(QUANTITY);
    expect(standard.consumed).toBe(QUANTITY);
    expect(premium.cashDelta).toBe(
      premium.data.revenueCents - premium.data.labourCents,
    );
    expect(standard.cashDelta).toBe(
      standard.data.revenueCents - standard.data.labourCents,
    );
  });

  test('a caller grade label cannot upgrade a florist_c bouquet', async () => {
    const honest = sellBouquet(
      await bouquetContext('bouquet-grade-caller', 'florist_c'),
    );
    const upgraded = sellBouquet(
      await bouquetContext('bouquet-grade-caller', 'florist_c'),
      { grade: 'florist_a', gradeId: 'florist_a' },
    );
    expect(upgraded.result.code).toBe('OK');
    expect(upgraded.data.grade).toBe('florist_c');
    expect(upgraded.data.ignoredArgs).toEqual(
      expect.arrayContaining(['grade', 'gradeId']),
    );
    expect(upgraded.data.priceCentsPerUnit).toBe(honest.data.priceCentsPerUnit);
    expect(upgraded.data.revenueCents).toBe(honest.data.revenueCents);
  });
});
