/**
 * Entity-readiness regressions for the cheese processing line:
 * idempotency key replay/conflict, finished-lot selection, source-quality
 * finished pricing, cross-lot direct sale refusal, required-argument schema
 * entries, dairy grade ladder, value-added invariants, calendar constant and
 * the published payback readout.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { DAYS_PER_CROP_YEAR } from '../../../src/farmbench/core/calendar.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertValueAddedState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  finishedGoodSaleGate,
  MILK_GRADE_MULTIPLIERS,
  PROCESSING_LINES,
  processingLinePaybackDays,
  processValueAddedBatch,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import { valueAddedToolEntries } from '../../../src/farmbench/tools/registry/value-added-processing.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function toolEntry(
  entries: readonly {
    tool: {
      name: string;
      invoke: (state: FarmState, args: unknown, context?: unknown) => unknown;
    };
  }[],
  name: string,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool entry ${name}`);
  return entry.tool;
}

function fundedState(cashCents = 50_000_000): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents },
  };
}

function cheeseFixture(
  milkKg = 300,
  grade?: string,
  netPriceMultiplier?: number,
) {
  const base = fundedState();
  const built = buildProcessingLine(base, 'cheese', base.clock);
  if (!built.ok) throw new TypeError('cheese line build failed');
  const lotId = 'LOT-MILK-CHEESE';
  const milkLot = {
    id: lotId,
    productId: 'milk',
    quantity: milkKg,
    unit: 'kg',
    valueCents: Math.max(1, Math.round(milkKg * 100)),
    ...(grade === undefined ? {} : { grade }),
    ...(netPriceMultiplier === undefined ? {} : { netPriceMultiplier }),
  } as FarmState['inventory'][number];
  return {
    state: {
      ...built.state,
      inventory: [...built.state.inventory, milkLot],
    },
    lineId: built.data.id,
    lotId,
  };
}

describe('cheese processing line entity readiness', () => {
  test('F-01 requestId replays the batch and refuses a conflicting reuse', () => {
    const { state, lineId, lotId } = cheeseFixture();
    const tool = toolEntry(valueAddedToolEntries, 'process_value_added_batch');
    const args = { lineId, lotId, requestId: 'cheese-request-1' };
    const first = tool.invoke(state, args, { catalog }) as {
      state: FarmState;
      code: string;
      data: { id?: string; idempotentReplay?: boolean };
    };
    expect(first.code).toBe('OK');
    const replay = tool.invoke(first.state, args, { catalog }) as {
      state: FarmState;
      code: string;
      data: { id?: string; idempotentReplay?: boolean };
    };
    expect(replay.code).toBe('OK');
    expect(replay.data.id).toBe(first.data.id);
    expect(replay.data.idempotentReplay).toBe(true);
    expect(
      first.state.extendedSystems?.valueAdded?.batches.filter(
        (batch) => batch.idempotencyKey === 'cheese-request-1',
      ),
    ).toHaveLength(1);

    const otherMilk = {
      id: 'LOT-MILK-OTHER',
      productId: 'milk',
      quantity: 50,
      unit: 'kg',
      valueCents: 5_000,
    } as FarmState['inventory'][number];
    const conflict = tool.invoke(
      { ...first.state, inventory: [...first.state.inventory, otherMilk] },
      { lineId, lotId: 'LOT-MILK-OTHER', requestId: 'cheese-request-1' },
      { catalog },
    ) as { code: string };
    expect(conflict.code).toBe('CALL_ID_CONFLICT');

    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'process_value_added_batch',
    );
    const properties = (
      schema?.inputSchema as { properties?: Record<string, unknown> }
    )?.properties;
    expect(properties?.['request_id']).toBeDefined();
    const processTool = findTool('process_value_added_batch');
    if (processTool === undefined) {
      throw new TypeError('missing process_value_added_batch');
    }
    expect(
      validateToolArgs(processTool, {
        line_id: 'L1',
        lot_id: 'L2',
        requestId: 'r1',
      }).ok,
    ).toBe(true);
  });

  test('F-02 sell_product honours the requested finished lot id', () => {
    const { state, lineId, lotId } = cheeseFixture(200);
    const first = processValueAddedBatch(state, lineId, lotId, state.clock);
    if (!first.ok) throw new TypeError('first batch failed');
    const second = processValueAddedBatch(first.state, lineId, lotId, {
      ...first.state.clock,
      day: first.state.clock.day + 1,
    });
    if (!second.ok) throw new TypeError('second batch failed');
    const lots = second.state.inventory.filter(
      (lot) => lot.productId === 'processed_cheese',
    );
    expect(lots).toHaveLength(2);
    const older = lots[0];
    const newer = lots[1];
    if (older === undefined || newer === undefined) {
      throw new TypeError('missing finished lots');
    }
    const sellProduct = toolEntry(marketsToolEntries, 'sell_product');
    const sold = sellProduct.invoke(
      second.state,
      {
        product: 'processed_cheese',
        quantity: 1,
        lotId: newer.id,
      },
      { catalog },
    ) as {
      state: FarmState;
      code: string;
      data: { lotId?: string; lotSelection?: string };
    };
    expect(sold.code).toBe('OK');
    expect(sold.data.lotId).toBe(newer.id);
    expect(sold.data.lotSelection).toBe('requested');
    const olderAfter = sold.state.inventory.find((lot) => lot.id === older.id);
    expect(olderAfter?.quantity).toBe(older.quantity);

    const unknown = sellProduct.invoke(
      second.state,
      { product: 'processed_cheese', quantity: 1, lotId: 'NOPE' },
      { catalog },
    ) as { code: string };
    expect(unknown.code).toBe('NO_SUCH_LOT');
  });

  test('F-03 finished pricing follows source quality and ignores caller grade', () => {
    const premium = cheeseFixture(100, 'premium');
    const utility = cheeseFixture(100, 'utility');
    const p = processValueAddedBatch(
      premium.state,
      premium.lineId,
      premium.lotId,
      premium.state.clock,
    );
    const u = processValueAddedBatch(
      utility.state,
      utility.lineId,
      utility.lotId,
      utility.state.clock,
    );
    expect(p.ok).toBe(true);
    expect(u.ok).toBe(true);
    if (!p.ok || !u.ok) throw new TypeError('cheese batch failed');

    const sellProduct = toolEntry(marketsToolEntries, 'sell_product');
    const sell = (state: FarmState, extra: Record<string, unknown> = {}) =>
      sellProduct.invoke(
        state,
        { product: 'processed_cheese', quantity: 1, ...extra },
        { catalog },
      ) as { code: string; data: { priceCentsPerKg?: number } };
    const premiumSale = sell(p.state);
    const utilitySale = sell(u.state);
    expect(premiumSale.code).toBe('OK');
    expect(utilitySale.code).toBe('OK');
    expect(premiumSale.data.priceCentsPerKg ?? 0).toBeGreaterThan(
      utilitySale.data.priceCentsPerKg ?? 0,
    );

    const forged = sell(u.state, { grade: 'artisan' });
    expect(forged.code).toBe('OK');
    expect(forged.data.priceCentsPerKg).toBe(utilitySale.data.priceCentsPerKg);
  });

  test('F-04 sell_direct plans and refuses a cross-lot finished sale', () => {
    const { state, lineId, lotId } = cheeseFixture(300);
    const first = processValueAddedBatch(state, lineId, lotId, state.clock);
    if (!first.ok) throw new TypeError('first batch failed');
    const second = processValueAddedBatch(first.state, lineId, lotId, {
      ...first.state.clock,
      day: first.state.clock.day + 1,
    });
    if (!second.ok) throw new TypeError('second batch failed');
    const lots = second.state.inventory.filter(
      (lot) => lot.productId === 'processed_cheese',
    );
    expect(lots).toHaveLength(2);
    const totalAvailable = lots.reduce((total, lot) => total + lot.quantity, 0);
    const sellDirect = toolEntry(marketChannelsToolEntries, 'sell_direct');

    const plan = sellDirect.invoke(
      second.state,
      {
        channel: 'direct_local',
        crop: 'processed_cheese',
        quantity: (lots[0]?.quantity ?? 0) + 1,
      },
      { catalog },
    ) as { code: string; data: { lots?: readonly unknown[] } };
    expect(plan.code).toBe('LOT_SPLIT_REQUIRED');
    expect(plan.data.lots?.length).toBeGreaterThanOrEqual(1);

    const refused = sellDirect.invoke(
      second.state,
      {
        channel: 'direct_local',
        crop: 'processed_cheese',
        quantity: totalAvailable + 10,
      },
      { catalog },
    ) as { state: FarmState; code: string; data: { totalAvailable?: number } };
    expect(refused.code).toBe('INSUFFICIENT_LOT_QUANTITY');
    expect(refused.data.totalAvailable).toBeCloseTo(totalAvailable, 5);
    expect(
      refused.state.inventory
        .filter((lot) => lot.productId === 'processed_cheese')
        .reduce((total, lot) => total + lot.quantity, 0),
    ).toBeCloseTo(totalAvailable, 5);
  });

  test('F-05 required-argument alternatives reject empty processing calls', () => {
    for (const name of [
      'build_processing_line',
      'process_value_added_batch',
      'dispose_expired_finished_good',
      'decommission_processing_line',
    ]) {
      const tool = findTool(name);
      if (tool === undefined) throw new TypeError(`missing tool ${name}`);
      expect(validateToolArgs(tool, {}).ok).toBe(false);
    }
    const process = findTool('process_value_added_batch');
    const decommission = findTool('decommission_processing_line');
    if (process === undefined || decommission === undefined) {
      throw new TypeError('missing processing tools');
    }
    expect(validateToolArgs(process, { line_id: 'L1', lot_id: 'L2' }).ok).toBe(
      true,
    );
    expect(validateToolArgs(decommission, { line_id: 'L1' }).ok).toBe(true);
  });

  test('F-06 milk grade ladder orders premium > standard > utility', () => {
    expect(MILK_GRADE_MULTIPLIERS.premium).toBeGreaterThan(
      MILK_GRADE_MULTIPLIERS.standard,
    );
    expect(MILK_GRADE_MULTIPLIERS.standard).toBeGreaterThan(
      MILK_GRADE_MULTIPLIERS.utility,
    );
    const premium = cheeseFixture(100, 'premium');
    const utility = cheeseFixture(100, 'utility');
    const p = processValueAddedBatch(
      premium.state,
      premium.lineId,
      premium.lotId,
      premium.state.clock,
    );
    const u = processValueAddedBatch(
      utility.state,
      utility.lineId,
      utility.lotId,
      utility.state.clock,
    );
    if (!p.ok || !u.ok) throw new TypeError('cheese batch failed');
    expect(p.data.sourceValueCents ?? 0).toBeGreaterThan(
      u.data.sourceValueCents ?? 0,
    );
  });

  test('F-07 invariants cross-check structures, line kinds and batch lineage', () => {
    const { state, lineId, lotId } = cheeseFixture();
    const built = processValueAddedBatch(state, lineId, lotId, state.clock);
    if (!built.ok) throw new TypeError('batch failed');
    expect(() => assertValueAddedState(built.state)).not.toThrow();

    const withoutStructure: FarmState = {
      ...built.state,
      structures: built.state.structures.filter(
        (structure) => structure.id !== lineId,
      ),
    };
    expect(() => assertValueAddedState(withoutStructure)).toThrow(TypeError);

    const duplicateKind: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          ...(state.extendedSystems?.valueAdded as NonNullable<
            FarmState['extendedSystems']
          >['valueAdded']),
          lines: [
            ...(state.extendedSystems?.valueAdded?.lines ?? []),
            {
              id: 'VAL-cheese-0-1-2',
              kind: 'cheese',
              installedYearIndex: 0,
              installedDay: 1,
            },
          ],
        },
      },
    };
    expect(() => assertValueAddedState(duplicateKind)).toThrow(TypeError);

    const wrongLotProduct: FarmState = {
      ...built.state,
      inventory: built.state.inventory.map((lot) =>
        lot.productId === 'processed_cheese'
          ? { ...lot, productId: 'processed_butter' }
          : lot,
      ),
    };
    expect(() => assertValueAddedState(wrongLotProduct)).toThrow(TypeError);
  });

  test('F-08 the sale gate uses the shared crop-year constant', () => {
    const { state, lineId, lotId } = cheeseFixture();
    const built = processValueAddedBatch(state, lineId, lotId, state.clock);
    if (!built.ok) throw new TypeError('batch failed');
    const lot = built.state.inventory.find(
      (candidate) => candidate.productId === 'processed_cheese',
    );
    if (lot === undefined) throw new TypeError('missing finished lot');
    const shelfLife = PROCESSING_LINES.cheese.shelfLifeDays;
    const sameYear = {
      ...built.state,
      clock: { ...built.state.clock, day: 1 + shelfLife - 1 },
    };
    expect(finishedGoodSaleGate(sameYear, lot, sameYear.clock)).toBeNull();
    const expired = {
      ...built.state,
      clock: { ...built.state.clock, day: 1 + shelfLife },
    };
    expect(finishedGoodSaleGate(expired, lot, expired.clock)).toBe(
      'EXPIRED_PRODUCT',
    );
    expect(DAYS_PER_CROP_YEAR).toBe(365);
  });

  test('E-01 every published line clears variable cost and pays back within three seasons', () => {
    for (const [kind, profile] of Object.entries(PROCESSING_LINES)) {
      const revenuePerInputKg =
        profile.yieldRatio * profile.salePriceCentsPerKg;
      const variableCostPerInputKg =
        profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE +
        profile.energyCentsPerKg;
      expect(revenuePerInputKg, kind).toBeGreaterThan(variableCostPerInputKg);
      const payback = processingLinePaybackDays(profile);
      expect(payback, kind).not.toBeNull();
      expect(payback ?? Number.POSITIVE_INFINITY, kind).toBeLessThanOrEqual(
        3 * DAYS_PER_CROP_YEAR,
      );
    }
    const { state } = cheeseFixture();
    const status = toolEntry(valueAddedToolEntries, 'get_value_added_status');
    const result = status.invoke(state, {}, { catalog }) as {
      code: string;
      data: { lines?: readonly { paybackDays?: number | null }[] };
    };
    expect(result.code).toBe('OK');
    const line = result.data.lines?.[0];
    expect(line?.paybackDays).toBe(
      processingLinePaybackDays(PROCESSING_LINES.cheese),
    );
    expect(line?.paybackDays).not.toBeNull();
  });
});
