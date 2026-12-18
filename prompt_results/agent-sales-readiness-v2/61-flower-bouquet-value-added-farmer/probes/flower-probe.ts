/**
 * Fixed-seed dispatcher probe for the flower value-added lens.
 * Not a test: a short script that drives the real tool dispatcher on a
 * hand-built but invariant-valid flower lot in a real createRun state.
 */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { harvestToInventory } from '/workspace/farmer-bench/src/farmbench/engine/harvest.ts';
import { evaluateFlowerQuality } from '/workspace/farmer-bench/src/farmbench/engine/flower-quality.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import { getBuyerStanding } from '/workspace/farmer-bench/src/farmbench/engine/buyer-standing.ts';
import { advanceProcessingNight } from '/workspace/farmer-bench/src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';
import type { FarmRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';

const SEED = process.env['SEED'] ?? '1';

function ledgerSummary(state: FarmState): Record<string, unknown> {
  const nav = computeNav(state);
  const finished = state.inventory
    .filter((lot) => lot.productId.startsWith('processed_'))
    .map((lot) => ({
      id: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      grade: lot.grade ?? null,
      valueCents: lot.valueCents,
    }));
  const batches =
    state.extendedSystems?.valueAdded?.batches.map((batch) => ({
      id: batch.id,
      outputLotId: batch.outputLotId,
      kind: batch.kind,
      shelfLifeDays: batch.shelfLifeDays,
      spoiled: batch.spoiled,
      sourceWithdrawalUntilTick: batch.sourceWithdrawalUntilTick ?? null,
    })) ?? [];
  return {
    cashCents: state.finance.cashCents,
    navCents: nav.total,
    inventoryValueCents: state.inventory.reduce((t, l) => t + l.valueCents, 0),
    elevatorStanding: getBuyerStanding(state, 'elevator').score,
    finished,
    batches,
  };
}

async function seededRunWithFlowerLot(
  lotSuffix: string,
  grade: 'florist_a' | 'cull',
): Promise<FarmRun> {
  const run = await createRun({ seed: SEED });
  const quality = evaluateFlowerQuality({
    cropId: 'cut_flowers',
    cumulativeQuality: grade === 'cull' ? 0.35 : 0.95,
  });
  const lot = harvestToInventory({
    id: `FL-PROBE-${lotSuffix}`,
    cropId: 'cut_flowers',
    harvestedQuantity: 200,
    unit: 'bunch',
    grade,
    valueCentsPerUnit: 650,
    basePriceCentsPerUnit: 650,
    handlingClass: 'ornamental',
    storageQuality: {
      handlingClass: 'ornamental',
      storability: 1,
      storageLossPct: 0,
      flowerQuality: quality,
      storedYearIndex: 0,
      storedDay: 1,
    },
    harvestReport: {
      yieldPotentialPerAcre: 12000,
      biologicalYieldPerAcre: 12000,
      harvestedYieldPerAcre: 12000,
      cumulativeDailyQuality: 0.95,
      qualityHistory: [],
    },
  });
  return {
    ...run,
    state: { ...run.state, inventory: [...run.state.inventory, lot] },
  };
}

async function processAndSell(
  label: string,
  grade: 'florist_a' | 'cull',
  saleArgs: Record<string, unknown>,
  spoilBeforeSale = false,
): Promise<void> {
  const run = await seededRunWithFlowerLot(label, grade);
  const session = createSession(run);
  const before = ledgerSummary(session.run.state);

  const built = await invokeTool(session, 'build_processing_line', {
    kind: 'bouquet',
  });
  console.log(
    JSON.stringify({
      label,
      step: 'build_processing_line',
      ok: built.ok,
      code: built.code,
      data: built.data,
    }),
  );
  const lineId =
    built.ok && typeof (built.data as Record<string, unknown>)?.['id'] === 'string'
      ? (built.data as Record<string, unknown>)['id']
      : undefined;
  if (lineId === undefined) return;

  const processed = await invokeTool(session, 'process_value_added_batch', {
    lineId,
    lotId: `FL-PROBE-${label}`,
  });
  console.log(
    JSON.stringify({
      label,
      step: 'process_value_added_batch',
      ok: processed.ok,
      code: processed.code,
      data: processed.data,
    }),
  );
  if (!processed.ok) return;

  if (spoilBeforeSale) {
    // The real Night helper, run at day 12 (10-day bouquet shelf life), so
    // the spoilage write-down and the batch stamp are the engine's own.
    const clock = {
      ...session.run.state.clock,
      day: 12,
      ticks: session.run.state.clock.yearIndex * 1460 + 11 * 4 + 3,
      phase: 'night' as const,
    };
    session.run = {
      ...session.run,
      state: advanceProcessingNight(session.run.state, clock),
    };
    console.log(
      JSON.stringify({
        label,
        step: 'advanceProcessingNight(day12)',
        summary: ledgerSummary(session.run.state),
      }),
    );
  }

  const finishedBeforeSale = session.run.state.inventory.find((lot) =>
    lot.productId.startsWith('processed_'),
  );
  const sale = await invokeTool(session, 'sell_product', {
    product: finishedBeforeSale?.productId,
    quantity: finishedBeforeSale?.quantity,
    ...saleArgs,
  });
  console.log(
    JSON.stringify({
      label,
      step: 'sell_product',
      ok: sale.ok,
      code: sale.code,
      data: sale.data,
    }),
  );
  const after = ledgerSummary(session.run.state);
  console.log(
    JSON.stringify({
      label,
      step: 'diff',
      cashDelta: after.cashCents - before.cashCents,
      navDelta: (after.navCents as number) - (before.navCents as number),
      inventoryDelta:
        (after.inventoryValueCents as number) -
        (before.inventoryValueCents as number),
      standingBefore: before.elevatorStanding,
      standingAfter: after.elevatorStanding,
    }),
  );
}

await processAndSell('A-honest', 'florist_a', {});
await processAndSell('B-forged', 'florist_a', {
  priceCents: 999_999,
  priceCentsPerKg: 999_999,
  priceCentsPerUnit: 999_999,
});
await processAndSell('C-cull', 'cull', {});
await processAndSell('D-expired', 'florist_a', {}, true);
