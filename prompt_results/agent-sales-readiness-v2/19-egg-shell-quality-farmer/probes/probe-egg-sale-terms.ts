/**
 * Fixed-seed (seed 1) egg sale-terms probe: observation quote, forged price
 * and grade, processor (receivables) channel, and buyer standing movement.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-sale-terms.ts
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
const h1 = herd();
const lot1 = st().inventory.find(
  (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
);
if (lot1 !== undefined) {
  await call('manage_livestock', {
    action: 'feed',
    herdId: h1.id,
    inventoryLotId: lot1.id,
    quantityKg: Math.min(lot1.quantity, Math.ceil(h1.head * 0.11)),
  });
  (session as any).roundsUsed = 0;
}
const fillL1 = Math.max(
  0,
  Math.floor(
    Math.round(h1.head * 0.25 * 100) / 100 - Math.max(0, h1.waterReserveL ?? 0) + 1e-9,
  ),
);
if (fillL1 > 0) {
  await call('manage_livestock', { action: 'water', herdId: h1.id, quantityL: fillL1 });
  (session as any).roundsUsed = 0;
}
const collect = await call('manage_livestock', {
  action: 'collect',
  herdId: h1.id,
  product: 'eggs',
});
(session as any).roundsUsed = 0;
log('COLLECT', { code: collect.code, data: collect.data });
const eggLot = st().inventory.find((l: any) => l.productId === 'eggs' && l.quantity > 0);
log('EGG_LOT', { id: eggLot?.id, quantity: eggLot?.quantity, grade: eggLot?.grade });

// Observation before the sale: does the egg lot appear with a real quote?
const obs = await call('get_observation', {});
const slices = obs.data?.observation?.sales ?? obs.data?.sales;
log('OBS_SALES_KEYS', { keys: Object.keys(obs.data ?? {}) });
log('OBS_SALEABLE_LOTS', {
  count: slices?.saleableLots?.length ?? null,
  lots: slices?.saleableLots?.map((l: any) => ({
    lotId: l.lotId,
    cropId: l.cropId,
    basePriceCentsPerUnit: l.basePriceCentsPerUnit,
    grade: l.grade,
    gradeDiscountRate: l.gradeDiscountRate,
    netQuoteCentsPerUnit: l.netQuoteCentsPerUnit,
    enablingTool: l.enablingTool,
  })),
  hasEggLot:
    slices?.saleableLots?.some((l: any) => l.cropId === 'eggs') ?? null,
});
const herdObs = obs.data?.herds?.find((h: any) => h.id === h1.id);
log('OBS_EGG_LAY', {
  eggLay: herdObs?.eggLay ?? null,
  flock: herdObs?.flock ?? null,
  shell: herdObs?.poultryBatches?.map((b: any) => b.shellQualityPct) ?? null,
});

// Caller price rejection.
const forged = await call('sell_product', {
  product: 'eggs',
  quantity: eggLot.quantity,
  priceCents: 99999,
});
(session as any).roundsUsed = 0;
log('FORGED_PRICE', { code: forged.code, data: forged.data });

// Grade attestation cannot upgrade the lot: relabel to B, claim A in args.
const snapshot = structuredClone(st());
const bLot = snapshot.inventory.find((l: any) => l.productId === 'eggs' && l.quantity > 0);
if (bLot !== undefined) {
  bLot.grade = 'B';
  (session as any).idempotency = new Map();
  session.run = { ...session.run, state: structuredClone(snapshot) };
  const claimed = await call('sell_product', {
    product: 'eggs',
    quantity: bLot.quantity,
    grade: 'free-range A',
  });
  (session as any).roundsUsed = 0;
  log('FORGED_GRADE', {
    code: claimed.code,
    revenueCents: claimed.data?.revenueCents,
    eggShellQualityMultiplier: claimed.data?.eggShellQualityMultiplier,
    productQualityMultiplier: claimed.data?.productQualityMultiplier,
    ignoredCallerArgs: claimed.data?.ignoredCallerArgs,
  });
}

// Processor channel: books to receivables and schedules a pickup.
(session as any).idempotency = new Map();
session.run = { ...session.run, state: structuredClone(snapshot) };
const repBefore = st().reputation ?? null;
const cashBefore = st().finance.cashCents;
const cashLot = st().inventory.find(
  (l: any) => l.productId === 'eggs' && l.quantity > 0,
);
const processor = await call('sell_product', {
  product: 'eggs',
  quantity: cashLot.quantity,
  channel: 'processor',
});
(session as any).roundsUsed = 0;
log('PROCESSOR_SALE', {
  code: processor.code,
  revenueCents: processor.data?.revenueCents,
  data: processor.data,
});
log('PROCESSOR_STANDING', {
  before: repBefore,
  after: st().reputation ?? null,
  cashBefore,
  cashAfter: st().finance.cashCents,
});
