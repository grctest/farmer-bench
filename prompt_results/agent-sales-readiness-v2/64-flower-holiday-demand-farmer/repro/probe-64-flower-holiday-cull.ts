import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { FLOWER_SALE_UNIT } from '/workspace/farmer-bench/src/farmbench/engine/flower-contract.ts';
import { FLOWER_COOLER_BUILD_SPEC, buildFlowerCoolerStructure } from '/workspace/farmer-bench/src/farmbench/engine/infrastructure-assets.ts';
import { publishWeatherSeed } from '/workspace/farmer-bench/src/farmbench/engine/run-config.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { marketChannelsToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/market-channels.ts';
const catalog = await loadCatalogBundle();
const opening = buildStartingState(catalog);
const cooled = buildFlowerCoolerStructure(opening, { clock: opening.clock });
const sellDirect = marketChannelsToolEntries.find((e) => e.tool.name === 'sell_direct')!.tool;
const fq = { grade: 'cull', turgorPct: 95, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 };
const base = publishWeatherSeed(cooled, '1');
const state = { ...base, inventory: [...base.inventory, {
  id: 'FL-CULL', productId: 'cut_flowers', quantity: 100, unit: FLOWER_SALE_UNIT,
  valueCents: 65000, grade: 'cull', storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
  storageQuality: { cropId: 'cut_flowers', handlingClass: 'ornamental' as const, storedYearIndex: 0, storedDay: 1, flowerQuality: fq },
}] };
const res = sellDirect.invoke(state, { channel: 'flower_cull', crop: 'cut_flowers', lotId: 'FL-CULL', quantity: 100 }, { catalog });
console.log(JSON.stringify({ code: res.code, data: res.data }, null, 2));
