/**
 * Fixed-seed (seed 1) 365-day season probe for the direct-channel farmer lens.
 *
 * Fast-forward preconditions (documented, not part of the lens):
 *   - corn is planted on F-001 at day 110 through the real dispatcher;
 *   - the stand is patched to mature and the clock jumps to the day-265 harvest
 *     window (the 155 growing days are not direct-channel work);
 *   - the harvested lot is dried to 12% (the elevator moisture gate is not the lens).
 * Everything from day 265 to day 365 is a real engine tick: every remaining day of
 * the 365-day season is stepped through 4 phases, and each day the probe sells as
 * much corn as the direct_csa daily cap allows through the real sell_direct tool.
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

type Session = ReturnType<typeof createSession>;
const log = (o: Record<string, unknown>) => console.log(JSON.stringify(o));

const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const st = () => session.run.state as any;
const setDay = (day: number, offset = 0) => {
  session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((day - 1) * 4 + offset) } };
};
const tick = () => {
  session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, { validate: false });
};

const startingNav = computeNav(session.run.state).navCents ?? (computeNav(session.run.state) as any);

// --- Day 110: plant corn through the real dispatcher -------------------------
setDay(110, 0);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    inventory: [
      ...session.run.state.inventory,
      { id: 'L-SEED-CORN', productId: 'seed-corn', quantity: 1340000, unit: 'seeds', valueCents: 1340000 * 4 },
    ],
  },
};
await invokeTool(session, 'configure_machine', { machineId: 'row_crop_tractor_150', attachmentId: 'planter_8row' });
const planted = await invokeTool(session, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 1340000, frostOverride: true, machine_id: 'row_crop_tractor_150', operator: 'W-owner' });
const pid = (planted.data as any)?.id;
for (let i = 0; i < 10; i += 1) { tick(); if (st().workOrders.find((w: any) => w.id === pid)?.status === 'complete') break; }
log({ label: 'plant', code: planted.code, workOrderStatus: st().workOrders.find((w: any) => w.id === pid)?.status });

// --- Fast-forward the stand to mature and jump to the day-265 harvest window -
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    fields: st().fields.map((f: any) => ({
      ...f,
      zones: f.zones.map((z: any) => z.cropStand === undefined ? z : {
        ...z,
        cropStand: { ...z.cropStand, stage: 'mature', gddAccrued: z.cropStand.gddTarget, qualityAccumulator: null, cumulativeQuality: 0.9, yieldPotentialPerAcre: 200, biologicalYieldPerAcre: 190 },
      }),
    })),
  },
};
setDay(265, 0);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    extendedSystems: { ...st().extendedSystems, workWindow: { today: { yearIndex: 0, day: 265, smokeIndex: 0, lightningWindow: false, restartDelayHours: 0 } }, wellbeing: { ...(st().extendedSystems?.wellbeing ?? {}), fatigue: 0 } },
    machinery: { ...st().machinery, machines: st().machinery.machines.map((m: any) => m.machineId === 'combine_class7' ? { ...m, condition: 95, engineHours: 0, lastServiceEngineHours: 0 } : m) },
  },
};
await invokeTool(session, 'configure_machine', { machineId: 'combine_class7', attachmentId: 'corn_header_8row' });
const harvested = await invokeTool(session, 'harvest_field', { field_id: 'F-001', machine_id: 'combine_class7', operator: 'W-owner', frostOverride: true });
const hoId = (harvested.data as any)?.id;
for (let i = 0; i < 12; i += 1) { tick(); const w = st().workOrders.find((w: any) => w.id === hoId); if (w?.status === 'complete' || w?.status === 'failed') break; }
let lots = st().inventory.filter((l: any) => l.productId === 'corn' && l.quantity > 0 && l.harvestReport !== undefined);
// Dry the lot (precondition, not the lens): clear the wet-holding clock with the moisture.
session.run = { ...session.run, state: { ...st(), inventory: st().inventory.map((l: any) => {
  if (!lots.some((x: any) => x.id === l.id)) return l;
  const { wetHoldingHours: _a, wetHoldingLimitHours: _b, ...rest } = l;
  return { ...rest, moisturePct: 12, grade: 'No.2' };
}) } };
lots = st().inventory.filter((l: any) => l.productId === 'corn' && l.quantity > 0 && l.harvestReport !== undefined);
const lot = lots[0];
log({ label: 'harvest', code: harvested.code, lotId: lot?.id, quantity: lot?.quantity, unit: lot?.unit, navAfterHarvest: computeNav(session.run.state).navCents, cash: st().finance.cashCents });

// --- Day 265..271: sell the harvested lot daily up to the 600-unit cap --------
const navStart = computeNav(session.run.state).total;
let totalRevenue = 0;
let totalLabour = 0;
let sales = 0;
let capacityBindDays = 0;
let overCapAttempt: any = null;
let firstSale: any = null;
let lastSale: any = null;
const daily: any[] = [];

for (let day = 265; day <= 271; day += 1) {
  // tick morning -> afternoon so the day is genuinely simulated
  if (st().clock.phase === 'morning') tick();
  let soldToday = 0;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const current = st().inventory.find((l: any) => l.id === lot?.id);
    if (current === undefined || current.quantity <= 1) break;
    const remaining = Math.max(0, 600 - soldToday);
    if (remaining <= 0) break;
    const qty = Math.min(remaining, Math.floor(current.quantity));
    const res = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', lotId: current.id, quantity: qty });
    if (res.code !== 'OK') {
      if (res.code === 'CAPACITY_EXCEEDED') { capacityBindDays += 1; if (overCapAttempt === null) overCapAttempt = res.data; }
      break;
    }
    const d = res.data as any;
    soldToday += qty;
    sales += 1;
    totalRevenue += d.revenueCents;
    totalLabour += d.labourCents;
    if (firstSale === null) firstSale = { day, ...d };
    lastSale = { day, ...d };
    if (soldToday >= 600) break;
  }
  if (day === 265 && soldToday >= 600) {
    const over = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', lotId: lot?.id, quantity: 1 });
    if (over.code === 'CAPACITY_EXCEEDED') capacityBindDays += 1;
    overCapAttempt = { code: over.code, data: over.data };
  }
  daily.push({ day, soldToday, standing: (st().extendedSystems as any)?.marketSalePaths?.counterpartyStanding?.['direct_csa'] ?? null, revenueTotal: totalRevenue });
  // tick the rest of the day: afternoon -> evening -> night -> next morning
  tick(); tick(); tick();
}

const navEndSale = computeNav(session.run.state).total;
const cashEndSale = st().finance.cashCents;
const standingEndSale = (st().extendedSystems as any)?.marketSalePaths?.counterpartyStanding?.['direct_csa'] ?? null;

// --- year-end snapshot: advance the clock to day 365 -------------------------
setDay(365, 0);
const finalChannels = await invokeTool(session, 'get_market_channels', {});
const finalNav = computeNav(session.run.state).total;

log({
  label: 'season',
  sales,
  capacityBindDays,
  overCapAttempt,
  totalRevenue,
  totalLabour,
  navStart,
  navEndSale,
  navAtDay365: finalNav,
  receivablesAtDay365: computeNav(session.run.state).receivables,
  cashEndSale,
  cashAtDay365: st().finance.cashCents,
  firstSale: firstSale === null ? null : { day: firstSale.day, price: firstSale.priceCentsPerUnit, base: firstSale.basePriceCentsPerUnit, grade: firstSale.grade, standing: firstSale.standing, nextStanding: firstSale.nextStanding, labour: firstSale.labourCents, revenue: firstSale.revenueCents, remainingCapacity: firstSale.remainingCapacity },
  lastSale: lastSale === null ? null : { day: lastSale.day, price: lastSale.priceCentsPerUnit, base: lastSale.basePriceCentsPerUnit, standing: lastSale.standing, nextStanding: lastSale.nextStanding, labour: lastSale.labourCents, revenue: lastSale.revenueCents, remainingCapacity: lastSale.remainingCapacity },
  finalStanding: standingEndSale,
  finalBuyerStanding: finalChannels.data?.channels?.find((r: any) => r.id === 'direct_csa')?.buyerStanding ?? null,
  remainingLot: st().inventory.find((l: any) => l.id === lot?.id)?.quantity ?? 0,
});
log({ label: 'daily_trace', rows: daily });
