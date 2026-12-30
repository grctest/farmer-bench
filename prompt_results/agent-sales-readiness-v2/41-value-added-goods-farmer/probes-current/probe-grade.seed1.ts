import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { buildProcessingLine, processValueAddedBatch, finishedGoodPriceCentsPerKg } from '/workspace/farmer-bench/src/farmbench/engine/value-added-processing.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const s0 = run.state;
const built: any = buildProcessingLine(s0, 'cheese', s0.clock);
const raw = {
  id: 'L-PROBE-MILK-SAMPLE',
  productId: 'milk',
  quantity: 100,
  unit: 'kg' as const,
  valueCents: 4189,
  grade: 'sample',
};
const withRaw = { ...built.state, inventory: [...built.state.inventory, raw] };
const processed: any = processValueAddedBatch(withRaw, built.data.id, raw.id, withRaw.clock);
const lot = processed.state.inventory.find((l: any) => l.productId === 'processed_cheese');
const session = createSession({ ...run, state: processed.state });
const sellProduct = await invokeTool(session, 'sell_product', {
  product: 'processed_cheese',
  quantity: lot.quantity,
});
const afterProduct = session.run.state.inventory.find((l: any) => l.productId === 'processed_cheese');
const session2 = createSession({ ...run, state: processed.state });
const sellDirect = await invokeTool(session2, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'processed_cheese',
  quantity: lot.quantity,
});
console.log(JSON.stringify({
  finishedLotGrade: lot.grade,
  finishedLotValueCents: lot.valueCents,
  registerPrice: finishedGoodPriceCentsPerKg('processed_cheese'),
  sellProduct: { code: sellProduct.code, price: (sellProduct.data as any)?.priceCentsPerKg, revenue: (sellProduct.data as any)?.revenueCents },
  sellDirect: { code: sellDirect.code, price: (sellDirect.data as any)?.priceCentsPerUnit, revenue: (sellDirect.data as any)?.revenueCents },
}, null, 2));
