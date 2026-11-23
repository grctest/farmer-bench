/** Fixed-seed --seed 1 probe: seed postings in the ledger at order creation. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const seedPostings = () => (st().ledger.postings ?? []).filter((p: any) =>
  p.memo?.includes('Crop seed') || p.entries?.some?.((e: any) => e.accountId === 'seed'));

await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
await invokeTool(session, 'order_input', { product: 'seed-corn', quantity: 400000 });
await invokeTool(session, 'advance_one_day', {});
const field2 = st().fields.at(-1)!.id;

const p1 = await invokeTool(session, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 160000, machine_id: 'row_crop_tractor_150', operatorId: 'W-owner', frostOverride: true });
out.afterBound = seedPostings().map((p: any) => ({ memo: p.memo, entries: p.entries }));
const p2 = await invokeTool(session, 'plant_field', { field_id: field2, crop: 'corn', seed_units: 160000, machine_id: 'planter_8row', operatorId: 'W-owner', frostOverride: true });
out.afterQueued = seedPostings().map((p: any) => ({ memo: p.memo, entries: p.entries }));
out.statuses = { p1: p1.code, p2: p2.code, wo2: (p2.data as any)?.workOrderStatus };
console.log(JSON.stringify(out, null, 2));
