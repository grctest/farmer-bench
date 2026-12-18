/** Fourth fixed-seed dispatcher probe: unsound-grade flower lot through processing. */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { harvestToInventory } from '/workspace/farmer-bench/src/farmbench/engine/harvest.ts';
import { evaluateFlowerQuality } from '/workspace/farmer-bench/src/farmbench/engine/flower-quality.ts';
import { lotGradeHoldQuarantineBlock } from '/workspace/farmer-bench/src/farmbench/engine/food-safety.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const quality = evaluateFlowerQuality({
  cropId: 'cut_flowers',
  cumulativeQuality: 0.95,
});
const lot = harvestToInventory({
  id: 'FL-PROBE4-UNSOUND',
  cropId: 'cut_flowers',
  harvestedQuantity: 200,
  unit: 'bunch',
  grade: 'unsound',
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
const fixture = {
  ...run,
  state: { ...run.state, inventory: [...run.state.inventory, lot] },
};
console.log(
  JSON.stringify({
    step: 'shared-hold-gate',
    block: lotGradeHoldQuarantineBlock(lot, fixture.state.clock),
  }),
);
const session = createSession(fixture);
const built = await invokeTool(session, 'build_processing_line', {
  kind: 'bouquet',
});
const lineId = (built.data as Record<string, unknown>)['id'] as string;
const processed = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: lot.id,
});
const finished = session.run.state.inventory.find((entry) =>
  entry.productId.startsWith('processed_'),
);
const sale = await invokeTool(session, 'sell_product', {
  product: finished?.productId,
  quantity: finished?.quantity,
});
console.log(
  JSON.stringify({
    step: 'unsound source',
    processOk: processed.ok,
    processCode: processed.code,
    outputGrade: finished?.grade,
    saleOk: sale.ok,
    saleCode: sale.code,
    salePriceCentsPerKg: (sale.data as Record<string, unknown>)?.[
      'priceCentsPerKg'
    ],
    saleGrade: (sale.data as Record<string, unknown>)?.['grade'],
    revenueCents: (sale.data as Record<string, unknown>)?.['revenueCents'],
  }),
);
