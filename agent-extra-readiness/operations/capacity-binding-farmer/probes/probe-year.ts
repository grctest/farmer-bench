/**
 * Fixed-seed --seed 1 full-365-day dispatcher probe for binding evidence.
 * Small output: aggregate counts only.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const seedQty = () => st().inventory.filter((l: any) => String(l.productId).startsWith('seed-')).reduce((t: number, l: any) => t + l.quantity, 0);

await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
await invokeTool(session, 'order_input', { product: 'seed-corn', quantity: 2000000 });
await invokeTool(session, 'advance_one_day', {});
const field2 = st().fields.at(-1)!.id;

const attempts: { day: number; field: string; code: string; woStatus: string; seedDelta: number }[] = [];
const plantDays = new Set([3, 40, 80, 120, 160, 200, 240, 280, 320]);
let seedBefore = seedQty();
let maxQueued = 0;
let stopNote = null as null | string;

for (let day = 1; day <= 365; day += 1) {
  if (plantDays.has(day)) {
    for (const fid of ['F-001', field2]) {
      const field = st().fields.find((f: any) => f.id === fid);
      if (field?.cropStand !== undefined) continue;
      const qBefore = st().workOrders.filter((o: any) => o.status === 'queued').length;
      const r = await invokeTool(session, 'plant_field', {
        field_id: fid, crop: 'corn', seed_units: 160000,
        machine_id: 'planter_8row', operatorId: 'W-owner', frostOverride: true,
      });
      const after = seedQty();
      const wo = st().workOrders.at(-1) as any;
      attempts.push({
        day, field: fid, code: r.code,
        woStatus: (r.data as any)?.workOrderStatus ?? String(wo?.status ?? 'none'),
        seedDelta: after - seedBefore,
      });
      seedBefore = after;
      const qAfter = st().workOrders.filter((o: any) => o.status === 'queued').length;
      maxQueued = Math.max(maxQueued, qAfter, qBefore);
    }
  }
  const adv = await invokeTool(session, 'advance_one_day', {});
  if (!adv.ok) { stopNote = `day ${day}: ${adv.code}`; break; }
}

const allWo = st().workOrders;
const counts: Record<string, number> = {};
for (const o of allWo as any[]) counts[o.status] = (counts[o.status] ?? 0) + 1;
out.year = {
  finalClock: st().clock,
  stopNote,
  attempts,
  maxQueuedObserved: maxQueued,
  totalWorkOrders: allWo.length,
  statusCounts: counts,
  finalSeedQty: seedQty(),
  finalCash: st().finance.cashCents,
  fieldCrops: st().fields.map((f: any) => ({ id: f.id, crop: f.cropStand?.cropId ?? null })),
  queuedOrdersRemaining: (allWo as any[]).filter((o) => o.status === 'queued').map((o) => o.id),
};
console.log(JSON.stringify(out, null, 2));
