/**
 * Fixed-seed --seed 1 probe: provisional (cash) seed path + cancellation refund.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const seedLedger = () => (st().ledger.entries ?? []).filter((e: any) =>
  e.memo?.includes('Crop seed') || e.entries?.some?.((x: any) => x.accountId === 'seed'));

await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
const field2 = st().fields.at(-1)!.id;
const cash0 = st().finance.cashCents;

// No seed inventory ordered: provisional path debits cash at creation.
const p1 = await invokeTool(session, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 160000, machine_id: 'row_crop_tractor_150', operatorId: 'W-owner', frostOverride: true });
const cash1 = st().finance.cashCents;
const p2 = await invokeTool(session, 'plant_field', { field_id: field2, crop: 'corn', seed_units: 160000, machine_id: 'planter_8row', operatorId: 'W-owner', frostOverride: true });
const cash2 = st().finance.cashCents;
const wo2 = (p2.data as any)?.workOrderId;

out.provisional = {
  plant1Code: p1.code, plant1SeedCost: (p1.data as any)?.seedCostCents,
  plant1SeedSource: (p1.data as any)?.seedSource,
  plant2Code: p2.code, plant2SeedCost: (p2.data as any)?.seedCostCents,
  plant2SeedSource: (p2.data as any)?.seedSource,
  plant2WorkOrderStatus: (p2.data as any)?.workOrderStatus,
  cash0, cash1, cash2,
  cashSpentByBound: cash0 - cash1,
  cashSpentByQueued: cash1 - cash2,
  seedLedgerEntries: seedLedger().map((e: any) => ({ memo: e.memo, entries: e.entries })),
};

// Cancel the queued order and see whether its seed spend is reversed.
const cancel = await invokeTool(session, 'cancel_work_order', { id: wo2, reason: 'agent changed plan' });
const cash3 = st().finance.cashCents;
const wo2After = st().workOrders.find((o: any) => o.id === wo2) as any;
out.cancellation = {
  cancelOk: cancel.ok, cancelCode: cancel.code,
  wo2Status: wo2After?.status ?? 'absent',
  cashBeforeCancel: cash2, cashAfterCancel: cash3,
  refundedCents: cash3 - cash2,
  seedLedgerAfterCancel: seedLedger().length,
};
console.log(JSON.stringify(out, null, 2));
