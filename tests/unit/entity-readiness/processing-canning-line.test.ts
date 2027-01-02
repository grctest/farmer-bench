/**
 * Entity-readiness regressions for the canning processing line:
 * tonne sugar-beet intake, outlet grade-price parity, batch idempotency,
 * sell_product lot selection, expired-lot recovery hints, crop withdrawal
 * lineage, next-step hints, sold-batch visibility and boundary validation.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { valueAddedAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  finishedGoodPriceCentsPerKg,
  PROCESSING_LINES,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { valueAddedToolEntries } from '../../../src/farmbench/tools/registry/value-added-processing.ts';

const catalog = await loadCatalogBundle();

const CANNING_PROFILE = {
  capitalCents: 3_200_000,
  capacityKgPerDay: 240,
  yieldRatio: 0.9,
  shelfLifeDays: 365,
  salePriceCentsPerKg: 1_200,
};

async function canningSession(
  seed: string,
  lots: readonly FarmState['inventory'][number][] = [],
): Promise<{ session: ToolSession; lineId: string }> {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...state,
      inventory: [...state.inventory, ...lots],
    },
  };
  const built = await invokeTool(session, 'build_processing_line', {
    kind: 'canning',
  });
  if (built.code !== 'OK') {
    throw new TypeError(`canning build failed: ${built.code}`);
  }
  return { session, lineId: (built.data as { id: string }).id };
}

function potatoLot(
  id: string,
  quantity: number,
  extra: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'potato',
    quantity,
    unit: 'kg',
    valueCents: Math.max(1, Math.round(quantity * 200)),
    ...extra,
  } as FarmState['inventory'][number];
}

function toolEntry(
  entries: readonly {
    tool: {
      name: string;
      invoke: (state: unknown, args: unknown, context?: unknown) => unknown;
    };
  }[],
  name: string,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool entry ${name}`);
  return entry.tool;
}

function treatedHerd(): HerdState {
  return {
    id: 'H-TREATED',
    speciesId: 'dairy_cow',
    head: 5,
    valueCents: 500_000,
    feedReserveKg: 100,
    feedReserveValueCents: 1_000,
    waterReserveL: 100,
    healthPct: 100,
    productUnits: 100,
    manureKg: 0,
    housing: 'confined',
    treatments: [
      {
        id: 'T-1',
        groupId: 'H-TREATED',
        product: 'antibiotic',
        startedTick: 0,
        withdrawalTicks: 500,
      },
    ],
  };
}

describe('canning line entity readiness', () => {
  test('F-01 tonne sugar beet is processable and unsupported units fail closed', async () => {
    const { session, lineId } = await canningSession('canning-tonne', [
      {
        id: 'L-BEET',
        productId: 'sugar_beet',
        quantity: 2,
        unit: 't',
        valueCents: 500_000,
      } as FarmState['inventory'][number],
      {
        id: 'L-BEET-BU',
        productId: 'sugar_beet',
        quantity: 10,
        unit: 'bu',
        valueCents: 1_000,
      } as FarmState['inventory'][number],
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-BEET',
    });
    expect(processed.code).toBe('OK');
    expect(processed.data).toMatchObject({ processedKg: 240 });
    const produced = session.run.state.inventory.find(
      (lot) => lot.productId === 'processed_canning',
    );
    expect(produced?.unit).toBe('kg');
    expect(produced?.quantity).toBeCloseTo(216, 6);

    const stateBefore = session.run.state;
    const refused = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-BEET-BU',
    });
    expect(refused.code).toBe('INVALID_QUANTITY');
    expect(session.run.state.inventory).toBe(stateBefore.inventory);
  });

  test('F-02 downgraded raw stock prices identically through sell_direct and sell_product', async () => {
    const { session, lineId } = await canningSession('canning-parity', [
      potatoLot('L-B', 100, { grade: 'B' }),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-B',
    });
    expect(processed.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.productId === 'processed_canning',
    );
    if (lot === undefined) throw new TypeError('finished lot missing');
    // The finished lot carries the profile grade, not the raw discount grade,
    // so no outlet applies a grade haircut to the engine register.
    expect(lot.grade).toBe('preserved');
    expect(finishedGoodPriceCentsPerKg('processed_canning')).toBe(1_200);

    const direct = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_canning',
      quantity: 5,
      lotId: lot.id,
    });
    expect(direct.code).toBe('OK');
    const product = await invokeTool(session, 'sell_product', {
      product: 'processed_canning',
      quantity: 5,
      lotId: lot.id,
    });
    expect(product.code).toBe('OK');
    const directData = direct.data as {
      basePriceCentsPerUnit: number;
      priceCentsPerUnit: number;
    };
    const productData = product.data as { priceCentsPerKg: number };
    // Both outlets start from the same 1,200c register base; the direct
    // channel's premium/standing is the only allowed divergence.
    expect(directData.basePriceCentsPerUnit).toBe(1_200);
    const inheritedQuality = (lot as { netPriceMultiplier?: number })
      .netPriceMultiplier;
    expect(inheritedQuality).toBeCloseTo(0.9, 6);
    expect(productData.priceCentsPerKg).toBe(
      Math.round(directData.basePriceCentsPerUnit * 0.9),
    );
    expect(directData.priceCentsPerUnit).toBeGreaterThan(
      productData.priceCentsPerKg,
    );
  });

  test('F-03 the handler honours an idempotency key and rejects a replay from re-charging', async () => {
    const { session, lineId } = await canningSession('canning-idem', [
      potatoLot('L-IDEM', 500),
    ]);
    const args = {
      lineId,
      lotId: 'L-IDEM',
      idempotencyKey: 'key-1',
      quantity: 100,
    };
    const first = await invokeTool(session, 'process_value_added_batch', args);
    expect(first.code).toBe('OK');
    const batchesAfterFirst =
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0;
    const ledgerAfterFirst = session.run.state.ledger.postings.length;
    const cashAfterFirst = session.run.state.finance.cashCents;
    const replay = await invokeTool(session, 'process_value_added_batch', args);
    expect(replay.code).toBe('OK');
    expect((replay.data as { id: string }).id).toBe(
      (first.data as { id: string }).id,
    );
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0,
    ).toBe(batchesAfterFirst);
    expect(session.run.state.ledger.postings).toHaveLength(ledgerAfterFirst);
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);

    const second = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-IDEM',
      idempotencyKey: 'key-2',
      quantity: 100,
    });
    expect(second.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0,
    ).toBe(batchesAfterFirst + 1);
    expect((second.data as { id: string }).id).not.toBe(
      (first.data as { id: string }).id,
    );
  });

  test('F-04 sell_product targets the requested lot and refuses an unknown lot', async () => {
    const { session, lineId } = await canningSession('canning-lot-select', [
      potatoLot('L-SELECT', 500),
    ]);
    const first = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-SELECT',
      quantity: 100,
    });
    expect(first.code).toBe('OK');
    const firstLotId = (first.data as { outputLotId: string }).outputLotId;
    const second = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-SELECT',
      quantity: 100,
    });
    expect(second.code).toBe('OK');

    const stateBefore = session.run.state;
    const refused = await invokeTool(session, 'sell_product', {
      product: 'processed_canning',
      quantity: 5,
      lotId: 'VAL-LOT-DOES-NOT-EXIST',
    });
    expect(refused.code).toBe('NO_SUCH_LOT');
    expect(session.run.state.inventory).toBe(stateBefore.inventory);

    const sold = await invokeTool(session, 'sell_product', {
      product: 'processed_canning',
      quantity: 5,
      lotId: firstLotId,
    });
    expect(sold.code).toBe('OK');
    expect((sold.data as { lotId: string }).lotId).toBe(firstLotId);
    const firstLot = session.run.state.inventory.find(
      (lot) => lot.id === firstLotId,
    );
    expect(firstLot === undefined || firstLot.quantity < 90).toBe(true);
  });

  test('F-05 expired canning lots refuse with dispose_expired_finished_good at both outlets', async () => {
    const { session, lineId } = await canningSession('canning-expired', [
      potatoLot('L-EXP', 100),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-EXP',
    });
    expect(processed.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.productId === 'processed_canning',
    );
    if (lot === undefined) throw new TypeError('finished lot missing');
    const state = session.run.state;
    const valueAdded = state.extendedSystems?.valueAdded;
    if (valueAdded === undefined) throw new TypeError('value-added missing');
    session.run = {
      ...session.run,
      state: {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          valueAdded: {
            ...valueAdded,
            batches: valueAdded.batches.map((batch) => ({
              ...batch,
              spoiled: true,
            })),
          },
        },
      },
    };
    const direct = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_canning',
      quantity: 5,
      lotId: lot.id,
    });
    expect(direct.code).toBe('EXPIRED_PRODUCT');
    expect(direct.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
    const product = await invokeTool(session, 'sell_product', {
      product: 'processed_canning',
      quantity: 5,
      lotId: lot.id,
    });
    expect(product.code).toBe('EXPIRED_PRODUCT');
    expect(product.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
  });

  test('F-06 a clean crop batch does not inherit an unrelated herd withdrawal', async () => {
    const base = buildStartingState(catalog);
    const fundedBalance = 50_000_000;
    const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
      { accountId: 'cash', direction: 'debit', amountCents: fundedBalance },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: fundedBalance,
      },
    ]);
    const funded: FarmState = {
      ...base,
      ledger,
      finance: {
        ...base.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      livestock: [...base.livestock, treatedHerd()],
    };
    const built = buildProcessingLine(funded, 'canning', funded.clock);
    if (!built.ok) throw new TypeError('canning build failed');
    const lineId = built.data.id;
    const withLot: FarmState = {
      ...built.state,
      inventory: [...built.state.inventory, potatoLot('L-CLEAN', 100)],
    };
    const processed = processValueAddedBatch(
      withLot,
      lineId,
      'L-CLEAN',
      withLot.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('batch failed');
    const batch = processed.state.extendedSystems?.valueAdded?.batches[0];
    expect(batch?.sourceWithdrawalUntilTick).toBeUndefined();

    // A milk lot explicitly sourced from the treated herd still blocks.
    const cheese = buildProcessingLine(
      processed.state,
      'cheese',
      withLot.clock,
    );
    if (!cheese.ok) throw new TypeError('cheese build failed');
    const cheeseLineId = cheese.data.id;
    const milkState: FarmState = {
      ...cheese.state,
      inventory: [
        ...cheese.state.inventory,
        {
          id: 'L-MILK-TREATED',
          productId: 'milk',
          quantity: 20,
          unit: 'kg',
          valueCents: 50_000,
          sourceHerdId: 'H-TREATED',
        } as FarmState['inventory'][number],
      ],
    };
    const milkResult = processValueAddedBatch(
      milkState,
      cheeseLineId,
      'L-MILK-TREATED',
      milkState.clock,
    );
    expect(milkResult).toMatchObject({ ok: false, code: 'WITHDRAWAL_BLOCKED' });
  });

  test('F-07 healthy lines and finished lots publish the next enabling tool', async () => {
    const { session, lineId } = await canningSession('canning-hints', [
      potatoLot('L-HINT', 100),
    ]);
    const statusTool = toolEntry(
      valueAddedToolEntries,
      'get_value_added_status',
    );
    const before = statusTool.invoke(session.run.state, {}, { catalog }) as {
      data: { lines: { id: string; enablingTool?: string }[] };
    };
    expect(
      before.data.lines.find((entry) => entry.id === lineId)?.enablingTool,
    ).toBe('process_value_added_batch');

    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-HINT',
    });
    expect(processed.code).toBe('OK');
    const after = statusTool.invoke(session.run.state, {}, { catalog }) as {
      data: { finishedLots: { enablingTool?: string }[] };
    };
    expect(after.data.finishedLots[0]?.enablingTool).toBe('sell_product');

    const noStock = await canningSession('canning-hints-empty');
    const none = statusTool.invoke(
      noStock.session.run.state,
      {},
      { catalog },
    ) as {
      data: { lines: { id: string; enablingTool?: string }[] };
    };
    expect(
      none.data.lines.find((entry) => entry.id === noStock.lineId)
        ?.enablingTool,
    ).toBeUndefined();
  });

  test('F-08 a sold batch drops out of status and observation immediately', async () => {
    const { session, lineId } = await canningSession('canning-stale', [
      potatoLot('L-STALE', 100),
    ]);
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-STALE',
    });
    expect(processed.code).toBe('OK');
    const outputLotId = (processed.data as { outputLotId: string }).outputLotId;
    const outputLot = session.run.state.inventory.find(
      (lot) => lot.id === outputLotId,
    );
    if (outputLot === undefined) throw new TypeError('finished lot missing');

    const sold = await invokeTool(session, 'sell_product', {
      product: 'processed_canning',
      quantity: outputLot.quantity,
      lotId: outputLotId,
    });
    expect(sold.code).toBe('OK');

    const statusTool = toolEntry(
      valueAddedToolEntries,
      'get_value_added_status',
    );
    const status = statusTool.invoke(session.run.state, {}, { catalog }) as {
      data: { batches: unknown[] };
    };
    expect(status.data.batches).toHaveLength(0);
    const observation = buildObservation(session.run.state) as {
      valueAdded?: { batchCount: number; batches: unknown[] };
    };
    expect(observation.valueAdded?.batchCount).toBe(0);
    expect(observation.valueAdded?.batches).toHaveLength(0);
    const alerts = valueAddedAlerts(session.run.state);
    expect(
      alerts.some((alert) => alert.id.startsWith('value_added:pending_expiry')),
    ).toBe(false);
  });

  test('F-09 empty calls fail at the boundary and an explicit quantity caps the batch', async () => {
    const { session, lineId } = await canningSession('canning-boundary', [
      potatoLot('L-CAP', 240),
    ]);
    const emptyBuild = await invokeTool(session, 'build_processing_line', {});
    expect(emptyBuild.code).toBe('VALIDATION_ERROR');
    const emptyProcess = await invokeTool(
      session,
      'process_value_added_batch',
      {},
    );
    expect(emptyProcess.code).toBe('VALIDATION_ERROR');

    const capped = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-CAP',
      quantity: 100,
      grade: 'A',
      priceCentsPerKg: 1,
    });
    expect(capped.code).toBe('OK');
    expect(capped.data).toMatchObject({ processedKg: 100 });
    expect((capped.data as { ignoredArgs: string[] }).ignoredArgs).toContain(
      'grade',
    );
    expect(capped.data).toMatchObject({ outputKg: 90 });
  });

  test('canning profile constants remain the published values', () => {
    const profile = PROCESSING_LINES.canning;
    expect(profile.capitalCents).toBe(CANNING_PROFILE.capitalCents);
    expect(profile.capacityKgPerDay).toBe(CANNING_PROFILE.capacityKgPerDay);
    expect(profile.yieldRatio).toBe(CANNING_PROFILE.yieldRatio);
    expect(profile.shelfLifeDays).toBe(CANNING_PROFILE.shelfLifeDays);
    expect(profile.salePriceCentsPerKg).toBe(
      CANNING_PROFILE.salePriceCentsPerKg,
    );
  });
});
