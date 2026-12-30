/**
 * Fixed-seed (seed 1) 16-day winter-water diagnostic for the welfare lens.
 * Shows that feed+water+bedding without a paid `waterAction=thaw` lets the
 * frozen waterer erode health, head and welfare.
 *
 * Run: bun prompt_results/.../probes/probe-winter-water.ts [thaw]
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { herdWelfare } from '../../../../src/farmbench/engine/livestock-welfare.ts';

const thaw = (process.argv[2] ?? 'none') === 'thaw';
const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const S = () => session.run.state as any;
const tick = async () => {
  if (session.reflectionPhase) { await invokeTool(session, 'end_day', {}); return; }
  await invokeTool(session, 'end_phase', {});
};
const st = S();
session.run = { ...session.run, state: { ...st, inventory: [...st.inventory, { id: 'L-PROBE-FEED', productId: 'layer-ration', quantity: 2000, unit: 'kg', valueCents: 80000 }] } };
const log: any[] = [];
for (let day = 1; day <= 16; day += 1) {
  while (session.reflectionPhase) await invokeTool(session, 'end_day', {});
  const h = S().livestock[0];
  if (thaw && (h.waterQuality?.frozenFraction ?? 0) > 0) {
    await invokeTool(session, 'manage_livestock', { action: 'water', waterAction: 'thaw', herdId: h.id });
  }
  await invokeTool(session, 'manage_livestock', { action: 'feed', herdId: h.id, inventoryLotId: 'L-PROBE-FEED', quantityKg: 10, operator: 'W-owner' });
  const water = await invokeTool(session, 'husbandry_task', { herdId: h.id, task: 'water', operatorId: 'W-owner' });
  if (day % 5 === 0) await invokeTool(session, 'husbandry_task', { herdId: h.id, task: 'bedding', operatorId: 'W-owner' });
  if (day === 1 || day % 4 === 0) {
    const current = S().livestock[0];
    log.push({ day, waterCode: water.code, head: current.head, healthPct: Math.round(current.healthPct ?? 0), welfare: herdWelfare(S(), current).score, frozen: current.waterQuality?.frozenFraction ?? 0, notices: S().notices.slice(-3).map((n: any) => n.code) });
  }
  for (let p = 0; p < 4; p += 1) await tick();
}
console.log(JSON.stringify({ arm: thaw ? 'THAW' : 'NO_THAW', log }, null, 1));
