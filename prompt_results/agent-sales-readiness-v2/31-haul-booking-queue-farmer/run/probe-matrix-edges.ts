/** Fixed-seed (seed 1) probe: get_elevator_matrix crop/quantity edge cases and dest validation. */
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
    clock: clockAtTick((200 - 1) * 4),
    inventory: [...b.inventory, { id: 'L-EDGE', productId: 'corn', quantity: 500, unit: 'bu', valueCents: 230000, grade: 'US No. 1', moisturePct: 15, storageStructureId: 'grain_bin_hopper' } as any],
    structures: b.structures.map((st: any) => st.id === 'grain_bin_hopper' ? { ...st, capacity: 5000 } : st),
  },
} as any;
const tick = () => { session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, { validate: false }); };

const cropForm = await invokeTool(session, 'get_elevator_matrix', { crop: 'corn', bushels: 500 }, 'a');
const withMoisture = await invokeTool(session, 'get_elevator_matrix', { crop: 'corn', bushels: 500, moisturePct: 15 }, 'b');
const lotForm = await invokeTool(session, 'get_elevator_matrix', { lotId: 'L-EDGE', bushels: 100 }, 'c');

// Unlisted destination string accepted by schedule_delivery -> hauled -> settled.
const schedP = await invokeTool(session, 'schedule_delivery', { dest: 'processor', bushels: 500, deliveryDay: 200 }, 'd');
const haulP = await invokeTool(session, 'haul_load', { fieldId: 'F-001', lotId: 'L-EDGE', bushels: 500, dest: 'processor', machineId: 'grain_truck_25t', operatorId: 'W-owner' }, 'e');
let t = 0;
while (t < 8 && !(session.run.state as any).inventory.some((l: any) => l.id.includes('ELEV'))) { tick(); t += 1; }
const rec = (session.run.state as any).inventory.find((l: any) => l.id.includes('ELEV'));
const settleP = rec ? await invokeTool(session, 'settle_elevator', { lotId: rec.id }, 'f') : { code: 'NO_RECEIPT', data: null };

console.log(JSON.stringify({
  cropForm: {
    code: cropForm.code,
    moisturePct: cropForm.data?.moisturePct,
    dest: cropForm.data?.dest,
    destinations: ((cropForm.data as any)?.destinations ?? []).map((d: any) => ({
      buyerId: d.buyerId, disposition: d.disposition, netRevenueCents: d.netRevenueCents,
    })),
  },
  withMoisture: { code: withMoisture.code, issues: (withMoisture.data as any)?.issues },
  lotForm: { code: lotForm.code, quantityRanked: lotForm.data?.quantityBu, dest: lotForm.data?.dest },
  unlistedDest: {
    schedule: { code: schedP.code, data: schedP.data },
    haul: haulP.code,
    settle: { code: settleP.code, dest: (settleP.data as any)?.dest, realizedPriceCentsPerBu: (settleP.data as any)?.realizedPriceCentsPerBu },
  },
}, null, 2));
