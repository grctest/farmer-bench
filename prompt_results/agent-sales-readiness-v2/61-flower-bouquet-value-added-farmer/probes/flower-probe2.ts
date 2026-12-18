/** Second fixed-seed dispatcher probe: direct-channel units, grade ladder, readout parity, disposal window. */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { harvestToInventory } from '/workspace/farmer-bench/src/farmbench/engine/harvest.ts';
import { evaluateFlowerQuality } from '/workspace/farmer-bench/src/farmbench/engine/flower-quality.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import type { FarmRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';

const SEED = process.env['SEED'] ?? '1';

async function seededRunWithFlowerLot(
  suffix: string,
  grade: 'florist_a' | 'florist_c',
): Promise<FarmRun> {
  const run = await createRun({ seed: SEED });
  const quality = evaluateFlowerQuality({
    cropId: 'cut_flowers',
    cumulativeQuality: grade === 'florist_c' ? 0.6 : 0.95,
  });
  const lot = harvestToInventory({
    id: `FL-PROBE2-${suffix}`,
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

async function processOne(suffix: string, grade: 'florist_a' | 'florist_c') {
  const run = await seededRunWithFlowerLot(suffix, grade);
  const session = createSession(run);
  const built = await invokeTool(session, 'build_processing_line', {
    kind: 'bouquet',
  });
  const lineId = (built.data as Record<string, unknown>)['id'] as string;
  const processed = await invokeTool(session, 'process_value_added_batch', {
    lineId,
    lotId: `FL-PROBE2-${suffix}`,
  });
  return { session, lineId, processed };
}

for (const grade of ['florist_a', 'florist_c'] as const) {
  const { session } = await processOne(`G-${grade}`, grade);
  const finished = session.run.state.inventory.find((lot) =>
    lot.productId.startsWith('processed_'),
  );
  const sale = await invokeTool(session, 'sell_product', {
    product: finished?.productId,
    quantity: finished?.quantity,
  });
  console.log(
    JSON.stringify({
      step: 'grade-ladder sell_product',
      inputGrade: grade,
      ok: sale.ok,
      code: sale.code,
      priceCentsPerKg: (sale.data as Record<string, unknown>)?.['priceCentsPerKg'],
      grade: (sale.data as Record<string, unknown>)?.['grade'],
      revenueCents: (sale.data as Record<string, unknown>)?.['revenueCents'],
    }),
  );
}

// Direct-channel units on a fresh finished lot.
{
  const { session } = await processOne('H-direct', 'florist_a');
  const finished = session.run.state.inventory.find((lot) =>
    lot.productId.startsWith('processed_'),
  );
  for (const channel of ['florist_direct', 'direct_local', 'direct_csa']) {
    const sale = await invokeTool(session, 'sell_direct', {
      channel,
      crop: finished?.productId,
      lotId: finished?.id,
      quantity: Math.min(5, finished?.quantity ?? 0),
    });
    console.log(
      JSON.stringify({
        step: 'sell_direct',
        channel,
        lotUnit: finished?.unit,
        ok: sale.ok,
        code: sale.code,
        data: sale.data,
      }),
    );
  }
}

// Readout parity and the disposal window on an expired-but-unmarked batch.
{
  const { session } = await processOne('I-expired-window', 'florist_a');
  const day12 = {
    ...session.run.state.clock,
    day: 12,
    // Morning of day 12: (day - 1) * 4 phases + morning index 0.
    ticks: session.run.state.clock.yearIndex * 1460 + (12 - 1) * 4,
    phase: 'morning' as const,
  };
  session.run = {
    ...session.run,
    state: { ...session.run.state, clock: day12 },
  };
  const finished = session.run.state.inventory.find((lot) =>
    lot.productId.startsWith('processed_'),
  );
  const sale = await invokeTool(session, 'sell_product', {
    product: finished?.productId,
    quantity: finished?.quantity,
  });
  const readout = await invokeTool(session, 'get_food_safety_status', {});
  const readoutLot = (
    (readout.data as Record<string, unknown>)?.['lots'] as
      | Array<Record<string, unknown>>
      | undefined
  )?.find((row) => row['lotId'] === finished?.id);
  const dispose = await invokeTool(session, 'dispose_expired_finished_good', {
    lotId: finished?.id,
  });
  console.log(
    JSON.stringify({
      step: 'expired-window',
      clockDay: 12,
      batchSpoiled:
        session.run.state.extendedSystems?.valueAdded?.batches[0]?.spoiled,
      sellCode: sale.code,
      foodSafetyReadoutCode: readout.code,
      foodSafetyDataKeys: Object.keys(
        (readout.data ?? {}) as Record<string, unknown>,
      ),
      foodSafetyLots: ((readout.data as Record<string, unknown>)?.[
        'lots'
      ] as unknown[] | undefined)?.length,
      finishedLotId: finished?.id,
      foodSafetyReadoutSaleBlock:
        readoutLot === undefined ? 'row-missing' : readoutLot['saleBlock'],
      foodSafetyLotsRaw: (readout.data as Record<string, unknown>)?.['lots'],
      disposeCode: dispose.code,
      disposeData: dispose.data,
    }),
  );
}
