/** Fixed-seed --seed 1 opening-state exploration through the public dispatcher. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { capacityResourcesForState, phaseCapacity } from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

const obs = await invokeTool(session, 'get_observation', {});
const cap = await invokeTool(session, 'get_action_capacity', {});
const mach = await invokeTool(session, 'get_machinery_status', {});

console.log(JSON.stringify({
  seed: '1',
  clock: st().clock,
  fields: st().fields.map((f: any) => ({ id: f.id, acres: f.acres, trafficable: f.trafficable, crop: f.cropStand?.cropId ?? null })),
  cashCents: st().finance.cashCents,
  inventory: st().inventory.map((l: any) => ({ id: l.id, productId: l.productId, quantity: l.quantity, unit: l.unit, valueCents: l.valueCents })).slice(0, 12),
  machines: st().machinery.machines.map((m: any) => ({ machineId: m.machineId, condition: m.condition, outOfService: m.outOfService, capabilities: m.capabilities })),
  workers: (st().labour?.workers ?? []).map((w: any) => ({ id: w.id, employed: w.employed })),
  capacityResources: capacityResourcesForState(st()),
  phaseCapacityMorning: phaseCapacity(st().clock, capacityResourcesForState(st())),
  workOrders: st().workOrders.length,
  observationTopKeys: obs.ok ? Object.keys(obs.data as object).sort() : [],
  observationCapacity: obs.ok ? (obs.data as any)['capacity'] : null,
  actionCapacity: cap.ok ? cap.data : { ok: cap.ok, code: cap.code },
  machineryStatus: mach.ok ? (mach.data as any) : { ok: mach.ok, code: mach.code },
}, null, 2));
