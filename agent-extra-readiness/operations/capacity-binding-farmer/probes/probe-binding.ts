/**
 * Fixed-seed --seed 1 capacity-binding probe through the public dispatcher.
 * All state changes go through invokeTool; direct symbol imports are READ-ONLY.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { capacityResourcesForState, phaseCapacity } from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const out: Record<string, unknown> = {};
const compact = (r: { ok: boolean; code?: string; data?: unknown }) => ({
  ok: r.ok,
  code: r.code,
  data: r.data,
});

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const seedLots = () => st().inventory.filter((l: any) => String(l.productId).startsWith('seed-'));
const seedQty = () => seedLots().reduce((t: number, l: any) => t + l.quantity, 0);
const seedLedger = () => (st().ledger.entries ?? []).filter((e: any) =>
  e.memo?.includes('Crop seed') || e.entries?.some?.((x: any) => x.accountId === 'seed'));

// ---- 1. Orientation: capacity visible before acting ----
const cap = await invokeTool(session, 'get_action_capacity', {});
const obs = await invokeTool(session, 'get_observation', {});
out.orientation = {
  actionCapacityOk: cap.ok,
  schedulableCrew: cap.ok ? (cap.data as any).schedulableCrew : null,
  schedulableMachines: cap.ok ? (cap.data as any).schedulableMachines : null,
  observationHasCapacity: obs.ok && Object.prototype.hasOwnProperty.call(obs.data as object, 'capacity'),
  observationCapacity: obs.ok ? (obs.data as any).capacity : null,
};

// ---- 2. Resource derivation: capacityResourcesForState reflects live state ----
out.resourceDerivation = {
  opening: capacityResourcesForState(st()),
  actionCapacityMachines: cap.ok ? (cap.data as any).machines : null,
  actionCapacityCrew: cap.ok ? (cap.data as any).crew : null,
};

// ---- Acquire a 2nd field (needed to create a 2nd crop order; same field is blocked) ----
const buy = await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
out.buyLand = compact(buy);
const fields = st().fields.map((f: any) => f.id);
out.fieldsAfterBuy = fields;
const secondField = st().fields.find((f: any) => !f.trafficable || f.id !== 'F-001')?.id ?? st().fields.at(-1)?.id;

// ---- Order real seed inventory so we can observe inventory consumption ----
const order = await invokeTool(session, 'order_input', { product: 'seed-corn', quantity: 400000 });
out.orderSeed = compact(order);
const adv = await invokeTool(session, 'advance_one_day', {});
out.advanceForDelivery = compact(adv);
out.seedAfterDelivery = { qty: seedQty(), lots: seedLots().map((l: any) => ({ id: l.id, productId: l.productId, quantity: l.quantity, valueCents: l.valueCents })) };
out.cashAfterDelivery = st().finance.cashCents;

// ---- 4/5/7. Bound path: first planting order (binds the single crew slot) ----
const before1 = { seedQty: seedQty(), cash: st().finance.cashCents, seedLedgerCount: seedLedger().length };
const plant1 = await invokeTool(session, 'plant_field', {
  field_id: 'F-001', crop: 'corn', seed_units: 160000,
  machine_id: 'row_crop_tractor_150', operatorId: 'W-owner', frostOverride: true,
});
out.plant1 = compact(plant1);
out.plant1Data = plant1.ok ? plant1.data : undefined;
const after1 = { seedQty: seedQty(), cash: st().finance.cashCents, seedLedgerCount: seedLedger().length };
out.boundDelta = {
  before: before1, after: after1,
  seedQtyDelta: after1.seedQty - before1.seedQty,
  cashDelta: after1.cash - before1.cash,
  seedLedgerDelta: after1.seedLedgerCount - before1.seedLedgerCount,
};
const wo1 = st().workOrders.at(-1) as any;
out.order1 = wo1 ? { id: wo1.id, status: wo1.status, machineId: wo1.machineId, operatorId: wo1.operatorId, queuedReason: wo1.queuedReason } : null;

// ---- 6. Queue path: second planting order should QUEUE (no free crew slot) ----
const before2 = { seedQty: seedQty(), cash: st().finance.cashCents, seedLedgerCount: seedLedger().length };
const plant2 = await invokeTool(session, 'plant_field', {
  field_id: secondField, crop: 'corn', seed_units: 160000,
  machine_id: 'planter_8row', operatorId: 'W-owner', frostOverride: true,
});
out.plant2 = compact(plant2);
out.plant2Data = plant2.ok ? plant2.data : undefined;
const after2 = { seedQty: seedQty(), cash: st().finance.cashCents, seedLedgerCount: seedLedger().length };
out.queuedDelta = {
  before: before2, after: after2,
  seedQtyDelta: after2.seedQty - before2.seedQty,
  cashDelta: after2.cash - before2.cash,
  seedLedgerDelta: after2.seedLedgerCount - before2.seedLedgerCount,
};
const wo2 = st().workOrders.at(-1) as any;
out.order2 = wo2 ? { id: wo2.id, status: wo2.status, machineId: wo2.machineId, operatorId: wo2.operatorId, queuedReason: wo2.queuedReason } : null;

const woAll = await invokeTool(session, 'get_work_orders', {});
out.workOrdersView = woAll.ok ? (woAll.data as any) : { ok: woAll.ok, code: woAll.code };

// ---- 8. Settlement: advance until orders complete, watch queue promotion + seed ledger ----
const seedLedgerBeforeSettle = seedLedger().length;
let settleTicks = 0;
let promotedStatus = null as string | null;
for (let i = 0; i < 200; i += 1) {
  const ep = await invokeTool(session, 'end_phase', {});
  settleTicks += 1;
  const cur = st().workOrders.filter((o: any) => [wo1?.id, wo2?.id].includes(o.id));
  const q = cur.find((o: any) => o.id === wo2?.id);
  if (q && q.status !== 'queued' && promotedStatus === null) promotedStatus = q.status;
  if (cur.length > 0 && cur.every((o: any) => ['complete', 'cancelled', 'failed'].includes(o.status))) break;
  if (!ep.ok) { out.settleStop = { i, code: ep.code }; break; }
}
out.settlement = {
  settleTicks,
  promotedStatus,
  seedLedgerBeforeSettle,
  seedLedgerAfterSettle: seedLedger().length,
  order1Final: (st().workOrders.find((o: any) => o.id === wo1?.id) as any)?.status ?? 'absent',
  order2Final: (st().workOrders.find((o: any) => o.id === wo2?.id) as any)?.status ?? 'absent',
  field1Crop: st().fields.find((f: any) => f.id === 'F-001')?.cropStand?.cropId ?? null,
  field2Crop: st().fields.find((f: any) => f.id === secondField)?.cropStand?.cropId ?? null,
};

console.log(JSON.stringify(out, null, 2));
