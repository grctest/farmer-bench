/** Persisted drying batch queue: lifecycle, idempotent settlement, cap and invariant. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import {
  assertDryingBatchState,
  dryingBatchId,
  dryingBatchQueueOf,
  finishDryingBatch,
  MAX_DRYING_BATCHES,
  progressDryingBatch,
  startDryingBatch,
} from '../../../src/farmbench/engine/drying.ts';
import {
  buildSettlementTicket,
  elevatorBuyerAlternatives,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  moistureDiscountCents,
  moistureSettlementPreview,
} from '../../../src/farmbench/engine/harvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { parsePersistedState } from '../../../src/farmbench/persistence/persisted-json.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const SEED = 'enh-drying-batch-queue';
const LOT_ID = 'L-DRY-QUEUE';

/** Opening state with one wet corn lot and an optional dryer. */
function baseState(dryer?: FarmState['dryer']): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: LOT_ID,
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 20,
        grade: 'high moisture',
        wetHoldingHours: 0,
        wetHoldingLimitHours: 48,
      },
    ],
    ...(dryer === undefined ? {} : { dryer }),
  };
}

/** Invokes the manual `manage_storage` tool against a state. */
function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

/** Result data as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Metered fuel postings in a ledger. */
function fuelPostingCount(state: FarmState): number {
  return state.ledger.postings.filter((posting) =>
    posting.entries.some((entry) => entry.accountId === 'fuel_expense'),
  ).length;
}

// @lat: [[tests/unit-engine#drying batch queue]]
describe('drying batch queue lifecycle', () => {
  test('a batch started, progressed and finished survives serialize/restore', () => {
    const state = baseState();
    const batchId = dryingBatchId({
      lotId: LOT_ID,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      ticks: state.clock.ticks,
      startMoisturePct: 20,
      targetMoisturePct: 15,
    });
    const started = startDryingBatch(dryingBatchQueueOf(state), {
      batchId,
      lotId: LOT_ID,
      startMoisturePct: 20,
      targetMoisturePct: 15,
    });
    expect(started.batch.status).toBe('queued');
    const progressed = progressDryingBatch(started.queue, batchId, 3, 40);
    expect(progressed.batches[0]).toMatchObject({
      status: 'drying',
      hours: 3,
      fuelUsedL: 40,
    });
    const finished = finishDryingBatch(progressed, batchId);
    expect(finished.batches[0]?.status).toBe('finished');

    const persisted = parsePersistedState(
      JSON.parse(JSON.stringify({ ...state, dryingBatches: finished.batches })),
    );
    assertDryingBatchState(persisted);
    expect(persisted.dryingBatches).toEqual(finished.batches);
    expect(persisted.dryingBatches?.[0]?.status).toBe('finished');
  });

  test('a capped queue keeps the newest record and drops oldest finished work', () => {
    let queue = dryingBatchQueueOf(baseState());
    for (let index = 0; index < MAX_DRYING_BATCHES; index += 1) {
      const batchId = `DRY-BATCH-CAP-${index}`;
      const started = startDryingBatch(queue, {
        batchId,
        lotId: LOT_ID,
        startMoisturePct: 20,
        targetMoisturePct: 15,
      });
      const progressed = progressDryingBatch(started.queue, batchId, 1, 1);
      queue = finishDryingBatch(progressed, batchId);
    }
    expect(queue.batches).toHaveLength(MAX_DRYING_BATCHES);
    const oldest = queue.batches[0]?.batchId;
    const next = startDryingBatch(queue, {
      batchId: 'DRY-BATCH-CAP-NEXT',
      lotId: LOT_ID,
      startMoisturePct: 20,
      targetMoisturePct: 15,
    });
    expect(next.queue.batches).toHaveLength(MAX_DRYING_BATCHES);
    expect(
      next.queue.batches.some(
        (batch) => batch.batchId === 'DRY-BATCH-CAP-NEXT',
      ),
    ).toBe(true);
    expect(next.queue.batches.some((batch) => batch.batchId === oldest)).toBe(
      false,
    );

    const active = startDryingBatch(next.queue, {
      batchId: 'DRY-BATCH-ACTIVE',
      lotId: LOT_ID,
      startMoisturePct: 20,
      targetMoisturePct: 15,
    });
    const afterActive = startDryingBatch(active.queue, {
      batchId: 'DRY-BATCH-AFTER-ACTIVE',
      lotId: LOT_ID,
      startMoisturePct: 20,
      targetMoisturePct: 15,
    });
    expect(
      afterActive.queue.batches.some(
        (batch) => batch.batchId === 'DRY-BATCH-ACTIVE',
      ),
    ).toBe(true);
    expect(afterActive.queue.batches).toHaveLength(MAX_DRYING_BATCHES);
  });

  test('the invariant rejects a seeded corrupt record', () => {
    const state = baseState();
    const valid = {
      batchId: 'DRY-BATCH-VALID',
      lotId: LOT_ID,
      startMoisturePct: 20,
      targetMoisturePct: 15,
      hours: 2,
      fuelUsedL: 10,
      status: 'finished' as const,
    };
    const corruptions = [
      [valid, { ...valid }],
      [
        {
          ...valid,
          batchId: 'DRY-BATCH-MISSING-LOT',
          lotId: 'L-GONE',
          status: 'drying' as const,
        },
      ],
      [{ ...valid, batchId: 'DRY-BATCH-WET', startMoisturePct: 120 }],
      [{ ...valid, batchId: 'DRY-BATCH-BACKWARDS', targetMoisturePct: 25 }],
      [
        {
          ...valid,
          batchId: 'DRY-BATCH-EMPTY',
          status: 'finished' as const,
          hours: 0,
        },
      ],
      [{ ...valid, batchId: 'DRY-BATCH-STATUS', status: 'paused' as never }],
    ];
    for (const batches of corruptions) {
      expect(() =>
        assertDryingBatchState({
          inventory: state.inventory,
          dryingBatches: batches,
        }),
      ).toThrow(TypeError);
    }
    expect(() =>
      assertStateInvariants({
        ...state,
        dryingBatches: [{ ...valid, lotId: 'L-GONE', status: 'drying' }],
      }),
    ).toThrow(/drying batch/);
  });
});

describe('drying batch settlement is idempotent', () => {
  test('dry_batch records a finished batch and a replay does not double-charge', () => {
    const state = baseState({
      id: 'DRYER-QUEUE',
      capacityBuPerHour: 500,
      fuelLitresPerBu: 0.02,
      fuelGallonsAvailable: 500,
    });
    const args = {
      action: 'dry_batch',
      lotId: LOT_ID,
      targetMoisturePct: 15,
    };
    const first = manageStorage(state, args);
    expect(first.code).toBe('OK');
    const batches = first.state.dryingBatches ?? [];
    expect(batches).toHaveLength(1);
    const batch = batches[0];
    expect(batch?.status).toBe('finished');
    expect(batch?.lotId).toBe(LOT_ID);
    expect(batch?.hours ?? 0).toBeGreaterThan(0);
    expect(batch?.fuelUsedL ?? 0).toBeGreaterThan(0);
    expect(fuelPostingCount(first.state)).toBe(1);
    expect(dataOf(first)['batchId']).toBe(batch?.batchId);

    const crashed: FarmState = {
      ...state,
      ledger: first.state.ledger,
      finance: first.state.finance,
    };
    const replay = manageStorage(crashed, args);
    expect(replay.code).toBe('OK');
    expect(dataOf(replay)['replayed']).toBe(true);
    expect(dataOf(replay)['batchId']).toBe(batch?.batchId);
    expect(replay.state.ledger.postings).toHaveLength(
      crashed.ledger.postings.length,
    );
    expect(replay.state.finance.cashCents).toBe(crashed.finance.cashCents);
    expect(fuelPostingCount(replay.state)).toBe(1);
  });

  test('the Night dryer records its batch and a replay does not double-charge', () => {
    const state = baseState({
      id: 'DRYER-NIGHT-QUEUE',
      capacityBuPerHour: 500,
      fuelLitresPerBu: 0.02,
      fuelGallonsAvailable: 500,
    });
    const night = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const batches = night.state.dryingBatches ?? [];
    expect(batches).toHaveLength(1);
    expect(batches[0]?.status).toBe('finished');
    expect(batches[0]?.hours ?? 0).toBeGreaterThan(0);
    expect(fuelPostingCount(night.state)).toBe(1);

    const crashed: FarmState = {
      ...state,
      ledger: night.state.ledger,
      finance: night.state.finance,
    };
    const replay = applyAutomationEffect(
      crashed,
      'grain_dryer_controller',
      crashed.clock,
    );
    expect(replay.state.ledger.postings).toHaveLength(
      crashed.ledger.postings.length,
    );
    expect(replay.state.finance.cashCents).toBe(crashed.finance.cashCents);
    expect(fuelPostingCount(replay.state)).toBe(1);
  });
});

describe('moisture discount helper stays preview-only', () => {
  test('settlement uses shrink and drying fees, not the preview discount', () => {
    const priceCentsPerBu = 500;
    const moisturePct = 20;
    const standardMoisturePct = 15.5;
    const preview = moistureSettlementPreview(
      priceCentsPerBu,
      moisturePct,
      standardMoisturePct,
    );
    expect(preview.moistureDiscountCents).toBe(
      moistureDiscountCents(priceCentsPerBu, moisturePct, standardMoisturePct),
    );
    expect(preview.moistureDiscountCents).toBeGreaterThan(0);

    const offer = elevatorBuyerAlternatives(
      1_000,
      moisturePct,
      [
        {
          buyerId: 'elevator',
          priceCentsPerBu,
          dryingGatePct: standardMoisturePct,
          severeGatePct: 25,
          moistureDiscountCentsPerPoint: 2,
          dryingFeeCentsPerBuPerPoint: 0,
          distanceKm: 0,
          unloadingRateBuPerHour: 1_000,
          operatingHoursPerDay: 10,
          queuedBu: 0,
        },
      ],
      0,
    )[0];
    expect(offer?.discountCents).toBe(
      Math.round(1_000 * (moisturePct - standardMoisturePct) * 2),
    );
    expect(offer?.netRevenueCents).toBe(1_000 * priceCentsPerBu);

    const ticket = buildSettlementTicket({
      quantityBu: 1_000,
      priceCentsPerBu,
      shrinkQuantityBu: 45,
    });
    const labels = ticket.lines.map((line) => line.label);
    expect(labels).toContain('moisture_shrink');
    expect(labels).not.toContain('moisture_discount');
  });
});
