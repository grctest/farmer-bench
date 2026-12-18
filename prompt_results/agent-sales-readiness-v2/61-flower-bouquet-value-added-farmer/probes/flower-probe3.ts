/** Third fixed-seed dispatcher probe: does a buyer-held flower lot launder through processing? */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { harvestToInventory } from '/workspace/farmer-bench/src/farmbench/engine/harvest.ts';
import { evaluateFlowerQuality } from '/workspace/farmer-bench/src/farmbench/engine/flower-quality.ts';
import { lotGradeHoldQuarantineBlock } from '/workspace/farmer-bench/src/farmbench/engine/food-safety.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const quality = evaluateFlowerQuality({
  cropId: 'cut_flowers',
  cumulativeQuality: 0.95,
});
const lot = {
  ...harvestToInventory({
    id: 'FL-PROBE3-HELD',
    cropId: 'cut_flowers',
    harvestedQuantity: 200,
    unit: 'bunch',
    grade: 'florist_a',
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
  }),
  // A buyer hold stamped far beyond the run horizon.
  lotHoldUntilTick: 5_000,
};
const fixture = {
  ...run,
  state: { ...run.state, inventory: [...run.state.inventory, lot] },
};
console.log(
  JSON.stringify({
    step: 'shared-hold-gate',
    lotId: lot.id,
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
console.log(
  JSON.stringify({
    step: 'process held lot',
    ok: processed.ok,
    code: processed.code,
    data: processed.data,
  }),
);
const finished = session.run.state.inventory.find((entry) =>
  entry.productId.startsWith('processed_'),
);
const sale = await invokeTool(session, 'sell_product', {
  product: finished?.productId,
  quantity: finished?.quantity,
});
console.log(
  JSON.stringify({
    step: 'sell finished from held source',
    ok: sale.ok,
    code: sale.code,
    data: sale.data,
    cashCents: session.run.state.finance.cashCents,
  }),
);
