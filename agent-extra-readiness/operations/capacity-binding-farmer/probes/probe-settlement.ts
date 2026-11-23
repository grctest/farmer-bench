/**
 * Fixed-seed --seed 1 settlement probe: verify queued-order seed spend is
 * one-time at creation and that the queue promotes into a real slot later.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const seedLots = () => st().inventory.filter((l: any) => String(l.productId).startsWith('seed-'));
const seedQty = () => seedLots().reduce((t: number, l: any) => t + l.quantity, 0);
const seedValue = () => seedLots().reduce((t: number, l: any) => t + l.valueCents, 0);
const seedLedger = () => (st().ledger.entries ?? []).filter((e: any) =>
  e.memo?.includes('Crop seed') || e.entries?.some?.((x: any) => x.accountId === 'seed'));
const snap = () => ({ seedQty: seedQty(), seedValue: seedValue(), cash: st().finance.cashCents, seedLedger: seedLedger().length });

await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
await invokeTool(session, 'order_input', { product: 'seed-corn', quantity: 400000 });
await invokeTool(session, 'advance_one_day', {});

const field2 = st().fields.at(-1)!.id;
const p1 = await invokeTool(session, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 160000, machine_id: 'row_crop_tractor_150', operatorId: 'W-owner', frostOverride: true });
const afterP1 = snap();
const p2 = await invokeTool(session, 'plant_field', { field_id: field2, crop: 'corn', seed_units: 160000, machine_id: 'planter_8row', operatorId: 'W-owner', frostOverride: true });
const afterP2 = snap();

const capAfterQueue = await invokeTool(session, 'get_action_capacity', {});
const obsAfterQueue = await invokeTool(session, 'get_observation', {});
out.afterCreation = {
  plant1Code: p1.code, plant2Code: p2.code,
  plant2WorkOrderStatus: (p2.data as any)?.workOrderStatus ?? null,
  afterP1, afterP2,
  seedSpentByQueuedOrder: afterP1.seedQty - afterP2.seedQty,
  actionCapacityQueued: capAfterQueue.ok ? (capAfterQueue.data as any).queued : null,
  observationQueued: obsAfterQueue.ok ? (obsAfterQueue.data as any).capacity?.queued : null,
};

// Advance full days until both work orders terminal (advance_one_day is a public tool).
let days = 0;
let firstPromotion = null as null | { day: number; status: string; machineId: string | null; operatorId: string | null };
const wo1 = (p1.data as any)?.workOrderId;
const wo2 = (p2.data as any)?.workOrderId;
for (let i = 0; i < 30; i += 1) {
  const adv = await invokeTool(session, 'advance_one_day', {});
  days += 1;
  if (!adv.ok) { out.stop = { i, code: adv.code }; break; }
  const q = st().workOrders.find((o: any) => o.id === wo2) as any;
  if (q && q.status !== 'queued' && firstPromotion === null) {
    firstPromotion = { day: days, status: q.status, machineId: q.machineId, operatorId: q.operatorId };
  }
  const cur = st().workOrders.filter((o: any) => [wo1, wo2].includes(o.id));
  if (cur.length > 0 && cur.every((o: any) => ['complete', 'cancelled', 'failed'].includes(o.status))) break;
}
const afterSettle = snap();
out.afterSettlement = {
  daysAdvanced: days,
  firstPromotion,
  afterSettle,
  seedSpentDuringSettlement: afterP2.seedQty - afterSettle.seedQty,
  seedValueSpentDuringSettlement: afterP2.seedValue - afterSettle.seedValue,
  order1Final: (st().workOrders.find((o: any) => o.id === wo1) as any)?.status ?? 'absent',
  order2Final: (st().workOrders.find((o: any) => o.id === wo2) as any)?.status ?? 'absent',
  field1Crop: st().fields.find((f: any) => f.id === 'F-001')?.cropStand?.cropId ?? null,
  field2Crop: st().fields.find((f: any) => f.id === field2)?.cropStand?.cropId ?? null,
  notices: st().notices?.length ?? 0,
};
console.log(JSON.stringify(out, null, 2));
