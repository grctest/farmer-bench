/**
 * Fixed-seed --seed 1 probe: at the morning round limit, phase closure runs a
 * scheduler tick inside the same tool call. A just-QUEUED order is promoted to
 * active while the returned envelope still reports workOrderStatus 'queued'.
 */
import { createRun, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

await invokeTool(session, 'hire_worker', { role: 'field' });
await invokeTool(session, 'get_action_capacity', {}); // consumes a morning round
await invokeTool(session, 'buy_land', { parcelId: 'crp_ready_strip_35' });
const f2 = st().fields.at(-1)!.id;
const hired = (st().labour?.workers ?? []).find((w: any) => w.employed)?.id;

const p1 = await invokeTool(session, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 160000, machine_id: 'planter_8row', operatorId: 'W-owner', frostOverride: true });
const p2 = await invokeTool(session, 'plant_field', { field_id: f2, crop: 'corn', seed_units: 160000, machine_id: 'planter_8row', operatorId: hired, frostOverride: true });

const wo2 = st().workOrders.find((o: any) => o.id === (p2.data as any)?.workOrderId) as any;
console.log(JSON.stringify({
  envelope: {
    code: p2.code,
    status: p2.status,
    dataWorkOrderStatus: (p2.data as any)?.workOrderStatus,
    dataQueuedReason: (p2.data as any)?.queuedReason,
    phaseClosed: p2.phaseClosed ? { reason: p2.phaseClosed.reason, nextPhase: p2.phaseClosed.nextPhase } : null,
    roundsUsed: p2.roundsUsed,
    stateHash: p2.stateHash,
  },
  persisted: {
    stateHash: stateHash(st()),
    status: wo2?.status ?? 'absent',
    machineId: wo2?.machineId ?? null,
    operatorId: wo2?.operatorId ?? null,
    pausedReason: wo2?.pausedReason ?? null,
    clock: st().clock,
  },
  mismatch: {
    envelopeSaysQueued: (p2.data as any)?.workOrderStatus === 'queued',
    persistedIsActive: wo2?.status === 'active',
    stateHashMatches: p2.stateHash === stateHash(st()),
  },
}, null, 2));
