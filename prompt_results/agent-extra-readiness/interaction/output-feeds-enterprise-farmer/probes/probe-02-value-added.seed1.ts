/**
 * Fixed-seed (seed=1) probe 02: value-added batch consumes one raw lot once,
 * mints one finished lot, refuses reprocessing, and leaves no zero-quantity
 * residue. Also checks the finished-good sale settlement.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/probe-02-value-added.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });

const fixture = structuredClone(run.state);
fixture.inventory = [
  ...fixture.inventory,
  {
    id: 'L-RAW-TOMATO',
    productId: 'tomato',
    quantity: 100,
    unit: 'kg',
    valueCents: 20_000,
    grade: 'A',
  },
  {
    id: 'L-TINY-TOMATO',
    productId: 'tomato',
    quantity: 0.0001,
    unit: 'kg',
    valueCents: 1,
    grade: 'A',
  },
  {
    id: 'L-RAW-TOMATO-BIG',
    productId: 'tomato',
    quantity: 300,
    unit: 'kg',
    valueCents: 60_000,
    grade: 'A',
  },
];
const session = createSession({ ...run, state: fixture });

const build = await invokeTool(session, 'build_processing_line', { kind: 'canning' });
const lineId = (build.data as any)?.id;

const inventoryBefore = (session.run.state as any).inventory.find((lot: any) => lot.id === 'L-RAW-TOMATO');
const cashBefore = session.run.state.finance.cashCents;

const process = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: 'L-RAW-TOMATO',
});
const afterProcess = session.run.state as any;
const output = afterProcess.inventory.find((lot: any) => lot.id.startsWith('VAL-LOT-'));
const sourceAfter = afterProcess.inventory.find((lot: any) => lot.id === 'L-RAW-TOMATO');

const reprocessSource = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: 'L-RAW-TOMATO',
});
const reprocessOutput = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: output?.id,
});
const tiny = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: 'L-TINY-TOMATO',
});
const partial = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: 'L-RAW-TOMATO-BIG',
});
const bigRemainder = (session.run.state as any).inventory.find(
  (lot: any) => lot.id === 'L-RAW-TOMATO-BIG',
);
const sameDayOverCapacity = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: 'L-RAW-TOMATO-BIG',
});

const vaStatus = await invokeTool(session, 'get_value_added_status', {});
const obs = await invokeTool(session, 'get_observation', {});

const zeroQuantityLots = (session.run.state as any).inventory.filter(
  (lot: any) => !(lot.quantity > 0),
);

// Sale settlement of the finished good, then a second attempt on the same lot.
const sale = await invokeTool(session, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'processed_canning',
  lotId: output?.id,
  quantity: 10,
});
const inventoryAfterSale = (session.run.state as any).inventory.find(
  (lot: any) => lot.id === output?.id,
);
const secondSale = await invokeTool(session, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'processed_canning',
  lotId: output?.id,
  quantity: 10,
});

const report = {
  seed,
  probe: 'value-added-processing',
  build: { code: build.code, lineId },
  before: {
    sourceLot: inventoryBefore,
    inventoryCount: fixture.inventory.length,
    cashCents: cashBefore,
  },
  process: {
    code: process.code,
    data: process.data,
    sourceRemoved: sourceAfter === undefined,
    outputLot: output,
    outputLotCount: afterProcess.inventory.filter((lot: any) => lot.id.startsWith('VAL-LOT-')).length,
    cashDeltaCents: afterProcess.finance.cashCents - cashBefore,
    batchCount: afterProcess.extendedSystems?.valueAdded?.batches?.length ?? 0,
    ledgerBreakdown: (afterProcess.ledger.postings ?? [])
      .slice(-2)
      .map((entry: any) => ({
        memo: entry.memo,
        lines: entry.lines?.map((line: any) => ({ account: line.accountId, dir: line.direction, amount: line.amountCents })),
      })),
  },
  doubleMintChecks: {
    reprocessConsumedSource: { code: reprocessSource.code, data: reprocessSource.data },
    reprocessOutputAsInput: { code: reprocessOutput.code, data: reprocessOutput.data },
    tinyInput: { code: tiny.code, data: tiny.data },
    tinyStillPresent: (session.run.state as any).inventory.some((lot: any) => lot.id === 'L-TINY-TOMATO'),
    partialCapacityBatch: {
      code: partial.code,
      data: partial.data,
      sourceRemainder: bigRemainder ? { quantity: bigRemainder.quantity, valueCents: bigRemainder.valueCents } : null,
    },
    sameDayOverCapacity: { code: sameDayOverCapacity.code, data: sameDayOverCapacity.data },
  },
  zeroQuantityResidue: {
    count: zeroQuantityLots.length,
    lots: zeroQuantityLots.map((lot: any) => ({ id: lot.id, quantity: lot.quantity })),
  },
  status: {
    code: vaStatus.code,
    finishedLots: (vaStatus.data as any)?.finishedLots?.map((lot: any) => ({
      id: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      salePriceCentsPerKg: lot.salePriceCentsPerKg,
      expectedRevenueCents: lot.expectedRevenueCents,
      batchId: lot.batchId,
    })),
    batchReadout: (vaStatus.data as any)?.batches?.map((batch: any) => ({
      id: batch.id,
      sourceLotId: batch.sourceLotId,
      outputLotId: batch.outputLotId,
      processedKg: batch.processedKg,
      shelfLifeRemainingDays: batch.shelfLifeRemainingDays,
      spoiled: batch.spoiled,
    })),
  },
  observationLineage: ((obs.data as any)?.lineage ?? []).slice(0, 5),
  sale: {
    code: sale.code,
    data: sale.data,
    remainingOutputLot: inventoryAfterSale ?? null,
    secondSaleCode: secondSale.code,
    secondSaleData: secondSale.data,
  },
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), 'probe-02-value-added.seed1.json');
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
