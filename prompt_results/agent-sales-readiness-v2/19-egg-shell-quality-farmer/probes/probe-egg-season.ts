/**
 * Fixed-seed (seed 1) egg-shell-quality full-season probe.
 *
 * Drives the public dispatcher for a 365-day season: range housing, daily
 * collect + sell, feed/water upkeep, and year-end cash/NAV evidence.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-season.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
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
const eggLots = () =>
  st().inventory.filter((l: any) => l.productId === 'eggs' && l.quantity > 0);

const start = {
  cash: st().finance.cashCents,
  nav: computeNav(st()).total,
  herd: { id: herd().id, head: herd().head, housing: herd().housing },
};
log('OPENING', start);

const housing = await call('create_housing', {
  kind: 'freerange',
  capacityHead: 100,
  condition: 90,
  predatorProofed: true,
  areaAcres: 5,
});
log('CREATE_HOUSING', { code: housing.code, data: housing.data });

const move = await call('move_herd', {
  herdId: herd().id,
  housingId: housing.data?.housingId,
});
log('MOVE_HERD', { code: move.code, data: move.data });

const reg = await call('manage_poultry', { action: 'register', herdId: herd().id });
log('REGISTER_POULTRY', { code: reg.code });
const proof = await call('manage_livestock', {
  action: 'microclimate',
  herdId: herd().id,
  predatorProofed: true,
});
log('PREDATOR_PROOF', { code: proof.code, data: proof.data });

const order = await call('order_input', {
  product: 'layer-ration',
  quantity: 600,
});
log('ORDER_FEED', { code: order.code, data: order.data });

let sales = 0;
let revenueCents = 0;
let eggsSold = 0;
let collectFails: Record<string, number> = {};
let sellFails: Record<string, number> = {};
const sample: any[] = [];
let firstSaleDay: number | null = null;
let shellMin = 100;
let shellMax = 0;
let totalFeedKg = 0;

const waterNeed = (h: any) => Math.round(h.head * 0.25 * 100) / 100;

const maxDays = Number(process.env.MAX_DAYS ?? 365);
for (let day = 1; day <= maxDays; day += 1) {
  const h = herd();
  if (h === undefined) {
    log('HERD_GONE', { day });
    break;
  }
  // Re-stock feed when the ration lot gets below a week of consumption.
  const rationKg = st()
    .inventory.filter((l: any) => l.productId === 'layer-ration' && l.quantity > 0)
    .reduce((t: number, l: any) => t + l.quantity, 0);
  if (rationKg < Math.ceil(h.head * 0.13) * 7) {
    const reordered = await call('order_input', {
      product: 'layer-ration',
      quantity: Math.ceil(h.head * 0.13) * 30,
    });
    (session as any).roundsUsed = 0;
    if (reordered.code !== 'OK' && reordered.code !== 'PARTIAL_FILL') {
      log('REORDER_FAIL', { day, code: reordered.code });
    }
  }
  const lot = st().inventory.find(
    (l: any) => l.productId === 'layer-ration' && l.quantity > 0,
  );
  if (lot !== undefined) {
    const res = await call('manage_livestock', {
      action: 'feed',
      herdId: h.id,
      inventoryLotId: lot.id,
      quantityKg: Math.min(lot.quantity, Math.ceil(h.head * 0.13)),
    });
    (session as any).roundsUsed = 0;
    if (res.code === 'OK') totalFeedKg += res.data?.quantityKg ?? 0;
  }
  const fillL = Math.max(
    0,
    Math.floor(waterNeed(h) - Math.max(0, h.waterReserveL ?? 0) + 1e-9),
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
  if (water.code !== 'OK' && water.code !== 'SKIP') {
    log('WATER_FAIL', { day, data: water.data });
  }

  const shell = h.poultryCycle?.batches
    ?.filter((b: any) => b.phase === 'laying')
    ?.map((b: any) => b.shellQualityPct ?? 96) ?? [];
  if (shell.length > 0) {
    shellMin = Math.min(shellMin, ...shell);
    shellMax = Math.max(shellMax, ...shell);
  }

  const collect = await call('manage_livestock', {
    action: 'collect',
    herdId: h.id,
    product: 'eggs',
  });
  (session as any).roundsUsed = 0;
  if (collect.code !== 'OK') {
    collectFails[collect.code] = (collectFails[collect.code] ?? 0) + 1;
  } else {
    const qty = eggLots().reduce((t: number, l: any) => t + l.quantity, 0);
    if (qty > 0) {
      const sell = await call('sell_product', { product: 'eggs', quantity: qty });
      (session as any).roundsUsed = 0;
      if (sell.code !== 'OK') {
        sellFails[sell.code] = (sellFails[sell.code] ?? 0) + 1;
      } else {
        sales += 1;
        revenueCents += sell.data?.revenueCents ?? 0;
        eggsSold += sell.data?.quantitySold ?? 0;
        if (firstSaleDay === null) firstSaleDay = day;
        if (sample.length < 5) {
          sample.push({
            day,
            revenueCents: sell.data?.revenueCents,
            priceCentsPerUnit: sell.data?.priceCentsPerUnit,
            eggShellQualityMultiplier: sell.data?.eggShellQualityMultiplier,
            eggHousingPremium: sell.data?.eggHousingPremium,
            productQualityMultiplier: sell.data?.productQualityMultiplier,
          });
        }
      }
    }
  }
  if (day % 30 === 0 || day === 1) {
    log('MONTH', {
      day,
      cash: st().finance.cashCents,
      nav: computeNav(st()).total,
      feed: st().inventory.find((l: any) => l.productId === 'layer-ration')?.quantity ?? 0,
      herdHead: h.head,
      productUnits: h.productUnits,
      health: h.healthPct,
      sales,
      revenueCents,
    });
  }
  if (day < maxDays) {
    try {
      await advanceDay();
    } catch (error) {
      log('ADVANCE_ERROR', {
        day,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack?.split('\n').slice(0, 6) : undefined,
      });
      break;
    }
  }
}

log('FINAL', {
  day: st().clock.day,
  cash: st().finance.cashCents,
  cashStart: start.cash,
  nav: computeNav(st()).total,
  navStart: start.nav,
  sales,
  revenueCents,
  eggsSold,
  firstSaleDay,
  shellMin,
  shellMax,
  collectFails,
  sellFails,
  totalFeedKg,
  sample,
  herd: herd() === undefined ? null : {
    id: herd().id,
    head: herd().head,
    housing: herd().housing,
    housingId: herd().housingId,
    healthPct: herd().healthPct,
    shell: herd().poultryCycle?.batches?.map((b: any) => b.shellQualityPct),
  },
});
