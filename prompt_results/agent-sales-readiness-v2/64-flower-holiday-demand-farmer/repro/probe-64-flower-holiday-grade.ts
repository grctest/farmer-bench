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
const base = publishWeatherSeed(cooled, '1');
for (const grade of ['florist_a', 'florist_b', 'florist_c']) {
  const st = { ...base, inventory: [...base.inventory, {
    id: `FL-${grade}`, productId: 'cut_flowers', quantity: 100, unit: FLOWER_SALE_UNIT, valueCents: 65000, grade,
    storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
    storageQuality: { cropId: 'cut_flowers', handlingClass: 'ornamental' as const, storedYearIndex: 0, storedDay: 1,
      flowerQuality: { grade, turgorPct: 95, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } },
  }] };
  const r = sellDirect.invoke(st, { channel: 'florist_direct', crop: 'cut_flowers', lotId: `FL-${grade}`, quantity: 100, grade: 'florist_a' }, { catalog });
  console.log(grade, r.code, (r.data as any).priceCentsPerUnit, (r.data as any).ignoredArgs, (r.data as any).revenueCents);
}
