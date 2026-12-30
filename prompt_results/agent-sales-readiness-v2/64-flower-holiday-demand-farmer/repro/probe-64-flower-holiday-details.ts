/** Focused follow-up probe for prompt 64. */
import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { advancePhase } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { advanceStoredCropQuality } from '/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts';
import { FLOWER_SALE_UNIT } from '/workspace/farmer-bench/src/farmbench/engine/flower-contract.ts';
import { FLOWER_COOLER_BUILD_SPEC, buildFlowerCoolerStructure } from '/workspace/farmer-bench/src/farmbench/engine/infrastructure-assets.ts';
import { createMarketState, stepMarketPrices } from '/workspace/farmer-bench/src/farmbench/engine/markets.ts';
import { publishWeatherSeed } from '/workspace/farmer-bench/src/farmbench/engine/run-config.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';
import { diversificationToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/diversification.ts';
import { marketChannelsToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/market-channels.ts';
import { storageToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const opening = buildStartingState(catalog);
const cooled = buildFlowerCoolerStructure(opening, { clock: opening.clock });
const findTool = (entries: readonly any[], name: string) => entries.find((e) => e.tool.name === name)!.tool;
const sellDirect = findTool(marketChannelsToolEntries, 'sell_direct');
const settleTool = findTool(diversificationToolEntries, 'settle_florist_demand');
const manageStorage = findTool(storageToolEntries, 'manage_storage');

const flowerQuality = {
  grade: 'florist_a' as const, turgorPct: 95, stemLengthCm: 55, bloomCount: 5,
  damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7,
};
function flowerLot(id: string, qty: number) {
  return {
    id, productId: 'cut_flowers', quantity: qty, unit: FLOWER_SALE_UNIT,
    valueCents: qty * 650, grade: 'florist_a',
    storageQuality: { cropId: 'cut_flowers', handlingClass: 'ornamental' as const, storedYearIndex: 0, storedDay: 1, flowerQuality },
  };
}
function prepared(seed: string, qty: number): FarmState {
  const s0 = publishWeatherSeed(cooled, seed);
  return { ...s0, inventory: [...s0.inventory.filter((l) => l.productId !== 'cut_flowers'), flowerLot('FL-A', qty)] };
}

// 1) settleFloristDemand partial settlement: does it shrink lot value and cull the remainder?
{
  const base = prepared('1', 300);
  const held = manageStorage.invoke(base, { action: 'hold_flowers', lotId: 'FL-A' }, { catalog }).state;
  const before = held.inventory.find((l) => l.id === 'FL-A');
  const cash0 = held.finance.cashCents;
  const nav0 = computeNav(held).total;
  const res = settleTool.invoke(held, { cropId: 'cut_flowers', quantity: 50 });
  const after = res.state.inventory.find((l) => l.id === 'FL-A');
  const nav1 = computeNav(res.state).total;
  console.log('PROBE demand-partial', {
    code: res.code,
    revenueCents: (res.data as any).revenueCents,
    culledBunches: (res.data as any).culledBunches,
    before: { quantity: before?.quantity, grade: before?.grade, valueCents: before?.valueCents },
    after: { quantity: after?.quantity, grade: after?.grade, valueCents: after?.valueCents, perBunch: after ? Math.round((after.valueCents ?? 0) / (after.quantity ?? 1)) : null },
    cashDelta: res.state.finance.cashCents - cash0,
    navDelta: nav1 - nav0,
  });
}

// 2) Full take removes the lot (control)
{
  const base = prepared('1', 300);
  const held = manageStorage.invoke(base, { action: 'hold_flowers', lotId: 'FL-A' }, { catalog }).state;
  const res = settleTool.invoke(held, { cropId: 'cut_flowers', quantity: 300 });
  console.log('PROBE demand-full-take', {
    code: res.code,
    soldBunches: (res.data as any).soldBunches,
    culledBunches: (res.data as any).culledBunches,
    remainingLots: res.state.inventory.filter((l) => l.productId === 'cut_flowers').length,
  });
}

// 3) Honest vs forged runs (seed 1) — diff cash, receivables, NAV, standing, inventory
function runLoop(forged: boolean) {
  const base = prepared('1', 300);
  let st = manageStorage.invoke(base, { action: 'hold_flowers', lotId: 'FL-A' }, { catalog }).state;
  const cash0 = st.finance.cashCents;
  const rec0 = st.ledger.accounts?.receivables ?? 0;
  const nav0 = computeNav(st).total;
  const standing0 = st.extendedSystems?.marketSalePaths?.counterpartyStanding?.['florist_direct'] ?? 50;
  const inv0 = st.inventory.filter((l) => l.productId === 'cut_flowers').map((l) => ({ q: l.quantity, v: l.valueCents }));
  const extra = forged ? { priceCents: 999999, price: 999999, grade: 'florist_a', premiumCents: 999999 } : {};
  const d1 = sellDirect.invoke(st, { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-A', quantity: 100, ...extra }, { catalog });
  const d2 = settleTool.invoke(d1.state, { cropId: 'cut_flowers', quantity: 50, ...(forged ? { priceCents: 999999, demandCapBunches: 999999 } : {}) });
  return {
    code1: d1.code, code2: d2.code,
    cash: d2.state.finance.cashCents - cash0,
    nav: computeNav(d2.state).total - nav0,
    standing: (d2.state.extendedSystems?.marketSalePaths?.counterpartyStanding?.['florist_direct'] ?? 50) - standing0,
    inv: d2.state.inventory.filter((l) => l.productId === 'cut_flowers').map((l) => ({ q: l.quantity, v: l.valueCents })),
    inv0,
    receivable: (d2.state.ledger.accounts?.receivables ?? 0) - rec0,
  };
}
const honest = runLoop(false);
const forged = runLoop(true);
console.log('PROBE honest-vs-forged', {
  honest, forged,
  identical: JSON.stringify(honest) === JSON.stringify(forged),
});

// 4) buildObservation sales view for a held flower lot
{
  const base = prepared('1', 300);
  const held = manageStorage.invoke(base, { action: 'hold_flowers', lotId: 'FL-A' }, { catalog }).state;
  const obs = buildObservation(held);
  const sales = obs.sales as Record<string, any> | undefined;
  const lots = sales?.saleableLots ?? [];
  const flowerRows = lots.filter((r: any) => r.cropId === 'cut_flowers' || r.crop === 'cut_flowers' || r.productId === 'cut_flowers');
  console.log('PROBE observation-sales', {
    salesKeys: sales ? Object.keys(sales) : null,
    flowerRows,
    flowerEnterpriseKeys: obs.flowerEnterprise ? Object.keys(obs.flowerEnterprise) : null,
  });
}

// 5) 365-day path streak: how far apart are the seasonal peaks and the cut windows (seed 1 & 2)
for (const seed of ['1', '2']) {
  let m = createMarketState();
  const vals: Record<number, number> = {};
  for (let d = 1; d <= 365; d += 1) { m = stepMarketPrices(m, seed, d, 'evening', 0); vals[d] = m.pricesCents.cut_flowers ?? 0; }
  const ranked = Object.entries(vals).map(([d, v]) => ({ d: +d, v })).sort((a, b) => b.v - a.v);
  console.log('PROBE path-peaks', {
    seed,
    top5: ranked.slice(0, 5),
    bestInsideCutWindow: ranked.filter((r) => r.d >= 93 && r.d <= 203).slice(0, 3),
    day45: vals[45], day93: vals[93], day203: vals[203], day351: vals[351],
  });
}
