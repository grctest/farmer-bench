/** Fixed-seed (seed 1) probe: a direct channel ranked by the elevator matrix is settled via settle_elevator. */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const b = session.run.state as any;
(session as any).run = {
  ...session.run,
  state: {
    ...b,
    clock: clockAtTick((200 - 1) * 4 + 1), // afternoon: direct_csa receiving slot
    inventory: [...b.inventory, { id: 'L-DIR', productId: 'corn', quantity: 500, unit: 'bu', valueCents: 230000, grade: 'US No. 1', moisturePct: 15, storageStructureId: 'grain_bin_hopper' } as any],
    structures: b.structures.map((st: any) => st.id === 'grain_bin_hopper' ? { ...st, capacity: 5000 } : st),
  },
} as any;
const tick = () => { session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, { validate: false }); };
const sched = await invokeTool(session, 'schedule_delivery', { dest: 'direct_csa', bushels: 500, deliveryDay: 200 }, 'a');
const haul = await invokeTool(session, 'haul_load', { fieldId: 'F-001', lotId: 'L-DIR', bushels: 500, dest: 'direct_csa', machineId: 'grain_truck_25t', operatorId: 'W-owner' }, 'b');
let t = 0;
while (t < 8 && !(session.run.state as any).inventory.some((l: any) => l.id.includes('ELEV'))) { tick(); t += 1; }
const rec = (session.run.state as any).inventory.find((l: any) => l.id.includes('ELEV'));
const settle = rec ? await invokeTool(session, 'settle_elevator', { lotId: rec.id }, 'c') : { code: 'NO_RECEIPT', data: null };
console.log(JSON.stringify({
  schedule: sched.code,
  haul: haul.code,
  freightCents: haul.data?.freightCents,
  settle: {
    code: settle.code,
    dest: settle.data?.dest,
    realizedPriceCentsPerBu: settle.data?.realizedPriceCentsPerBu,
    premiumCentsPerBu: settle.data?.premiumCentsPerBu,
    settlementCents: settle.data?.settlementCents,
  },
}, null, 2));
