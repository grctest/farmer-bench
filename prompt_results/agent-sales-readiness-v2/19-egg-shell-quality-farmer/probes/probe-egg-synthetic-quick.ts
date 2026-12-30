/**
 * Quick synthetic shell-quality sale check (seed 1).
 * Run from repo root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-synthetic-quick.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { eggShellQualityMultiplier } from '../../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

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
  (session as any).roundsUsed = 0;
  (session as any).failureCounts = new Map();
  (session as any).lockedCalls = new Set();
  (session as any).idempotency = new Map();
};
const herd = () => st().livestock.find((h: any) => h.speciesId === 'layer');

await call('manage_poultry', { action: 'register', herdId: herd().id });
await call('order_input', { product: 'layer-ration', quantity: 100 });
for (let d = 0; d < 2; d += 1) {
  const h = herd();
  const lot = st().inventory.find(
    (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
  );
  if (lot !== undefined) {
    await call('manage_livestock', {
      action: 'feed',
      herdId: h.id,
      inventoryLotId: lot.id,
      quantityKg: Math.min(lot.quantity, Math.ceil(h.head * 0.11)),
    });
    (session as any).roundsUsed = 0;
  }
  const fillL = Math.max(
    0,
    Math.floor(
      Math.round(h.head * 0.25 * 100) / 100 - Math.max(0, h.waterReserveL ?? 0) + 1e-9,
    ),
  );
  if (fillL > 0) {
    await call('manage_livestock', { action: 'water', herdId: h.id, quantityL: fillL });
    (session as any).roundsUsed = 0;
  }
  await advanceDay();
}
const h0 = herd();
const lot0 = st().inventory.find(
  (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
);
if (lot0 !== undefined) {
  await call('manage_livestock', {
    action: 'feed',
    herdId: h0.id,
    inventoryLotId: lot0.id,
    quantityKg: Math.min(lot0.quantity, Math.ceil(h0.head * 0.11)),
  });
  (session as any).roundsUsed = 0;
}
const fillL0 = Math.max(
  0,
  Math.floor(
    Math.round(h0.head * 0.25 * 100) / 100 - Math.max(0, h0.waterReserveL ?? 0) + 1e-9,
  ),
);
if (fillL0 > 0) {
  await call('manage_livestock', { action: 'water', herdId: h0.id, quantityL: fillL0 });
  (session as any).roundsUsed = 0;
}
const collect = await call('manage_livestock', {
  action: 'collect',
  herdId: h0.id,
  product: 'eggs',
});
(session as any).roundsUsed = 0;
log('COLLECT', { code: collect.code, data: collect.data });
const snapshot = structuredClone(st());
log('SNAPSHOT', {
  batch: snapshot.livestock.find((x: any) => x.speciesId === 'layer')?.poultryCycle?.batches?.[0],
  lot: snapshot.inventory.find((l: any) => l.productId === 'eggs')?.grade,
});

const trySale = async (label: string, shellPct: number, lotGrade: string) => {
  const next = structuredClone(snapshot);
  const h = next.livestock.find((x: any) => x.speciesId === 'layer');
  h.poultryCycle.batches[0].shellQualityPct = shellPct;
  const lot = next.inventory.find((l: any) => l.productId === 'eggs' && l.quantity > 0);
  lot.grade = lotGrade;
  const pre = eggShellQualityMultiplier(next, next.inventory);
  (session as any).idempotency = new Map();
  session.run = { ...session.run, state: next };
  log(`${label}_ASSIGN`, {
    same: session.run.state === next,
    shellInSession: (session.run.state as any).livestock.find(
      (x: any) => x.speciesId === 'layer',
    )?.poultryCycle?.batches?.[0]?.shellQualityPct,
    lotGradeInSession: (session.run.state as any).inventory.find(
      (l: any) => l.productId === 'eggs',
    )?.grade,
  });
  const sell = await call('sell_product', { product: 'eggs', quantity: lot.quantity });
  (session as any).roundsUsed = 0;
  log(label, {
    pre,
    code: sell.code,
    revenue: sell.data?.revenueCents,
    shellMult: sell.data?.eggShellQualityMultiplier,
    productQualityMultiplier: sell.data?.productQualityMultiplier,
    quantitySold: sell.data?.quantitySold,
  });
};

await trySale('SALE_100_A', 100, 'A');
await trySale('SALE_70_B', 70, 'B');
await trySale('SALE_60_C', 60, 'C');
