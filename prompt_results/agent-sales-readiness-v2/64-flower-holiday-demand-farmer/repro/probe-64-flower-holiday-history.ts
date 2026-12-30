import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { stepMarketPrices, recordMarketClose } from '/workspace/farmer-bench/src/farmbench/engine/markets.ts';
import { floristDemandCapBunches } from '/workspace/farmer-bench/src/farmbench/engine/flower-enterprise.ts';
import { publishWeatherSeed } from '/workspace/farmer-bench/src/farmbench/engine/run-config.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { observeToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/observe.ts';

const catalog = await loadCatalogBundle();
const opening = buildStartingState(catalog);
const getPrices = observeToolEntries.find((e) => e.tool.name === 'get_market_prices')!.tool;
let m = opening.market!;
for (let d = 1; d <= 3; d += 1) {
  m = stepMarketPrices(m, '1', d, 'evening', 0);
  m = recordMarketClose(m, { yearIndex: 0, day: d, phase: 'evening', pricesCents: m.pricesCents, spikeMultiplier: 1 });
}
const res = getPrices.invoke({ ...opening, market: m }, {});
const data = res.data as any;
console.log('PROBE close-history', {
  hasCloseHistory: Array.isArray(data.closeHistory),
  historyLen: data.closeHistory?.length,
  lastRow: data.closeHistory?.at(-1),
});
for (const seed of ['1', '2', '3']) {
  const st = publishWeatherSeed(opening, seed);
  console.log('demand-cap', seed, floristDemandCapBunches(st, 'cut_flowers', 0), floristDemandCapBunches(st, 'cut_flowers', 1));
}
