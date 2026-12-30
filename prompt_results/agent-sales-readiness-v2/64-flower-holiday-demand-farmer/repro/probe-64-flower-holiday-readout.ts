import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { advancePhase } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { advanceStoredCropQuality } from '/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts';
import { FLOWER_SALE_UNIT } from '/workspace/farmer-bench/src/farmbench/engine/flower-contract.ts';
import { FLOWER_COOLER_BUILD_SPEC, buildFlowerCoolerStructure } from '/workspace/farmer-bench/src/farmbench/engine/infrastructure-assets.ts';
import { publishWeatherSeed } from '/workspace/farmer-bench/src/farmbench/engine/run-config.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';
import { diversificationToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/diversification.ts';
import { marketChannelsToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/market-channels.ts';
import { quotesToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/quotes.ts';
import { storageToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const opening = buildStartingState(catalog);
const cooled = buildFlowerCoolerStructure(opening, { clock: opening.clock });
const findTool = (entries: readonly any[], name: string) => entries.find((e) => e.tool.name === name)!.tool;
const sellDirect = findTool(marketChannelsToolEntries, 'sell_direct');
const getChannels = findTool(quotesToolEntries, 'get_market_channels');
const manageStorage = findTool(storageToolEntries, 'manage_storage');

const fq = { grade: 'florist_a' as const, turgorPct: 95, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 };
function flowerLot(id: string, qty: number, grade: string = 'florist_a') {
  return {
    id, productId: 'cut_flowers', quantity: qty, unit: FLOWER_SALE_UNIT,
    valueCents: qty * 650, grade,
    storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
    storageQuality: { cropId: 'cut_flowers', handlingClass: 'ornamental' as const, storedYearIndex: 0, storedDay: 1, flowerQuality: { ...fq, grade } },
  };
}
function prepared(qty: number): FarmState {
  const s0 = publishWeatherSeed(cooled, '1');
  return { ...s0, inventory: [...s0.inventory.filter((l) => l.productId !== 'cut_flowers'), flowerLot('FL-A', qty)] };
}

// 1) get_market_channels readout vs sale counter mismatch
{
  const before = getChannels.invoke(prepared(300), { cropId: 'cut_flowers' }, { catalog });
  const rowsBefore = (before.data as any).channels.filter((c: any) => c.id.startsWith('florist') || c.id === 'flower_cull');
  const sale = sellDirect.invoke(prepared(300), { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-A', quantity: 100 }, { catalog });
  const after = getChannels.invoke(sale.state, { cropId: 'cut_flowers' }, { catalog });
  const rowsAfter = (after.data as any).channels.filter((c: any) => c.id.startsWith('florist') || c.id === 'flower_cull');
  console.log('PROBE channels-readout', {
    before: rowsBefore.map((r: any) => ({ id: r.id, soldToday: r.soldToday, remainingCapacity: r.remainingCapacity, counterKey: r.counterKey })),
    afterSaleOf100: rowsAfter.map((r: any) => ({ id: r.id, soldToday: r.soldToday, remainingCapacity: r.remainingCapacity, counterKey: r.counterKey })),
    directSalesStored: sale.state.extendedSystems?.marketSalePaths?.directSales,
  });
  // readout without cropId aggregates suffix keys
  const agg = getChannels.invoke(sale.state, {}, { catalog });
  const aggRows = (agg.data as any).channels.filter((c: any) => c.id === 'florist_direct');
  console.log('PROBE channels-readout-all', aggRows.map((r: any) => ({ id: r.id, soldToday: r.soldToday, remainingCapacity: r.remainingCapacity })));
}

// 2) cull-grade flower lot on the various outlets
{
  const state = { ...prepared(300), inventory: [...prepared(0).inventory, flowerLot('FL-CULL', 100, 'cull')] };
  const cullSale = sellDirect.invoke(state, { channel: 'flower_cull', crop: 'cut_flowers', lotId: 'FL-CULL', quantity: 100 }, { catalog });
  const premiumSale = sellDirect.invoke(state, { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-CULL', quantity: 100 }, { catalog });
  console.log('PROBE cull-outlets', {
    flowerCullCode: cullSale.code,
    flowerCullPrice: (cullSale.data as any).priceCentsPerUnit,
    flowerCullRevenue: (cullSale.data as any).revenueCents,
    floristDirectOnCullCode: premiumSale.code,
    floristDirectReason: (premiumSale.data as any).reason,
  });
}

// 3) cooler-held vs uncooled decay: 10 nights
{
  const cooledState = prepared(300);
  const uncooledState: FarmState = {
    ...prepared(0),
    inventory: [...prepared(0).inventory, { ...flowerLot('FL-U', 300), storageStructureId: undefined }],
  };
  function decayNights(state: FarmState, nights: number) {
    let st = state;
    for (let n = 0; n < nights; n += 1) {
      let c = st.clock;
      for (let p = 0; p < 4; p += 1) c = advancePhase(c);
      st = { ...st, clock: c, inventory: advanceStoredCropQuality(st.inventory, c, st.structures, st) };
    }
    return st;
  }
  const c10 = decayNights(cooledState, 10);
  const u10 = decayNights(uncooledState, 10);
  const cl = c10.inventory.find((l) => l.id === 'FL-A');
  const ul = u10.inventory.find((l) => l.id === 'FL-U');
  console.log('PROBE cooled-vs-uncooled-10n', {
    cooled: { grade: cl?.grade, qty: cl?.quantity, value: cl?.valueCents, vase: (cl as any)?.storageQuality?.flowerQuality?.remainingVaseLifeDays },
    uncooled: { grade: ul?.grade, qty: ul?.quantity, value: ul?.valueCents, vase: (ul as any)?.storageQuality?.flowerQuality?.remainingVaseLifeDays },
    navCooled: computeNav(c10).total,
    navUncooled: computeNav(u10).total,
  });
}
