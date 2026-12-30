/** Fixed-seed (seed 1) probe: caller-supplied settlement price is ignored, engine quote used. */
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
    inventory: [...b.inventory, { id: 'L-CP', productId: 'corn', quantity: 500, unit: 'bu', valueCents: 230000, grade: 'US No. 1', moisturePct: 15, storageStructureId: 'grain_bin_hopper' } as any],
    structures: b.structures.map((st: any) => st.id === 'grain_bin_hopper' ? { ...st, capacity: 5000 } : st),
  },
} as any;
const tick = () => { session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, { validate: false }); };
let r = await invokeTool(session, 'schedule_delivery', { dest: 'coop_contract', bushels: 500, deliveryDay: 200 }, 'a');
r = await invokeTool(session, 'haul_load', { fieldId: 'F-001', lotId: 'L-CP', bushels: 500, dest: 'coop_contract', machineId: 'grain_truck_25t', operatorId: 'W-owner' }, 'b');
let t = 0;
while (t < 8 && !(session.run.state as any).inventory.some((l: any) => l.id.includes('ELEV'))) { tick(); t += 1; }
const rec = (session.run.state as any).inventory.find((l: any) => l.id.includes('ELEV'));
const cashBefore = (session.run.state as any).finance.cashCents;
const res = await invokeTool(session, 'settle_elevator', { lotId: rec.id, priceCentsPerBu: 99999, basisCentsPerBu: 500, premiumCentsPerBu: 500 }, 'c');
console.log(JSON.stringify({
  code: res.code,
  realizedPriceCentsPerBu: res.data?.realizedPriceCentsPerBu,
  settlementCents: res.data?.settlementCents,
  cashDelta: (session.run.state as any).finance.cashCents - cashBefore,
  ignoredArgs: res.data?.ignoredArgs,
}, null, 2));
