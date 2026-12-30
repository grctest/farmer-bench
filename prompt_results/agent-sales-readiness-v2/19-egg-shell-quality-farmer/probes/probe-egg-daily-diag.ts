/**
 * Fixed-seed (seed 1) 5-day diagnostic: feed/water/collect/sell codes.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-daily-diag.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;
const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

const advanceDay = async () => {
  for (let i = 0; i < 4; i += 1) {
    session.run = endPhase(session.run, session.systems, session.expectedSystems, {
      validate: false,
    });
  }
  if ((session as any).reflectionPhase === true) {
    await call('end_day', {});
  }
  (session as any).roundsUsed = 0;
  (session as any).failureCounts = new Map();
  (session as any).lockedCalls = new Set();
  (session as any).idempotency = new Map();
};

const herd = () => st().livestock.find((h: any) => h.speciesId === 'layer');

const housing = await call('create_housing', { kind: 'freerange', capacityHead: 100 });
await call('move_herd', { herdId: herd().id, housingId: housing.data?.housingId });
const reg = await call('manage_poultry', { action: 'register', herdId: herd().id });
log('REGISTER', { code: reg.code });
const order = await call('order_input', { product: 'layer-ration', quantity: 600 });
log('ORDER', { code: order.code });

await advanceDay();
log('AFTER_DAY1_NIGHT', {
  day: st().clock.day,
  head: herd().head,
  productUnits: herd().productUnits,
  health: herd().healthPct,
  water: herd().waterReserveL,
  batch: herd().poultryCycle?.batches?.[0],
});

for (let day = 2; day <= 4; day += 1) {
  const h = herd();
  const lot = st().inventory.find(
    (l: any) => l.productId === 'layer-ration' && l.quantity > 5,
  );
  const feed = await call('manage_livestock', {
    action: 'feed',
    herdId: h.id,
    inventoryLotId: lot?.id,
    quantityKg: Math.ceil(h.head * 0.11),
  });
  (session as any).roundsUsed = 0;
  const fillL = Math.max(
    0,
    Math.floor(h.head * 0.25) - Math.max(0, h.waterReserveL ?? 0),
  );
  const water =
    fillL > 0
      ? await call('manage_livestock', {
          action: 'water',
          herdId: h.id,
          quantityL: fillL,
        })
      : { code: 'SKIP' };
  (session as any).roundsUsed = 0;
  const collect = await call('manage_livestock', {
    action: 'collect',
    herdId: h.id,
    product: 'eggs',
  });
  (session as any).roundsUsed = 0;
  const lots = st().inventory.filter((l: any) => l.productId === 'eggs' && l.quantity > 0);
  const qty = lots.reduce((t: number, l: any) => t + l.quantity, 0);
  let sell: any = { code: 'SKIP' };
  if (qty > 0) {
    sell = await call('sell_product', { product: 'eggs', quantity: qty });
    (session as any).roundsUsed = 0;
  }
  log(`DAY_${day}`, {
    head: herd()?.head,
    productUnits: herd()?.productUnits,
    health: herd()?.healthPct,
    feedCode: feed.code,
    feedData: feed.code === 'OK' ? undefined : feed.data,
    waterCode: water.code,
    waterData: water.code === 'OK' ? undefined : water.data,
    collectCode: collect.code,
    collectData: collect.code === 'OK' ? collect.data : collect.data,
    lotGrades: lots.map((l: any) => l.grade),
    sellCode: sell.code,
    sellData: sell.code === 'OK' ? sell.data : sell.data,
  });
  if (day < 4) await advanceDay();
}
