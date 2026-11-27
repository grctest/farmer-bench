/** Fixed-seed --seed 1 probe: plant_field with NO machine_id/operator. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

// No machine_id, no operator — tool description says it "stays proposed and the scheduler never runs it".
const p = await invokeTool(session, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 160000, frostOverride: true });
const wo = st().workOrders.at(-1) as any;
out.noMachineNoOperator = {
  code: p.code,
  seedCostCents: (p.data as any)?.seedCostCents,
  seedSource: (p.data as any)?.seedSource,
  workOrderStatus: (p.data as any)?.workOrderStatus ?? null,
  persistedStatus: wo?.status ?? 'absent',
  machineId: wo?.machineId ?? null,
  operatorId: wo?.operatorId ?? null,
  queuedReason: wo?.pausedReason ?? null,
  ledgerSeedPostings: (st().ledger.postings ?? []).filter((x: any) => x.memo?.includes('Crop seed')).length,
};
console.log(JSON.stringify(out, null, 2));
