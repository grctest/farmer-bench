/** Full-year fixed-seed integration probe for prompt 64 (flower holiday demand). */
import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '/workspace/farmer-bench/src/farmbench/engine/buyer-standing.ts';
import { FLOWER_SALE_UNIT } from '/workspace/farmer-bench/src/farmbench/engine/flower-contract.ts';
import { buildFlowerCoolerStructure } from '/workspace/farmer-bench/src/farmbench/engine/infrastructure-assets.ts';
import { accountBalanceCents } from '/workspace/farmer-bench/src/farmbench/engine/ledger.ts';
import { stepMarketPrices } from '/workspace/farmer-bench/src/farmbench/engine/markets.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';
import { diversificationToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/diversification.ts';
import { marketChannelsToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/market-channels.ts';
import { storageToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}
interface Tool {
  readonly name: string;
  readonly invoke: (
    state: FarmState,
    args: unknown,
    context?: Record<string, unknown>,
  ) => ToolResult;
}
function findTool(
  entries: readonly { readonly tool: Tool }[],
  name: string,
): Tool {
  const entry = entries.find((e) => e.tool.name === name);
  if (!entry) throw new Error(`missing tool ${name}`);
  return entry.tool;
}
const sellDirect = findTool(marketChannelsToolEntries, 'sell_direct');
const settleTool = findTool(
  diversificationToolEntries,
  'settle_florist_demand',
);
const manageStorage = findTool(storageToolEntries, 'manage_storage');

function seedState(seed: string): FarmState {
  const base = buildStartingState(catalog);
  const withSeed: FarmState = {
    ...base,
    runConfig: { ...base.runConfig, weatherSeed: seed },
  };
  const cooled = buildFlowerCoolerStructure(withSeed, {
    clock: withSeed.clock,
  });
  return {
    ...cooled,
    inventory: [
      ...cooled.inventory.filter((lot) => lot.productId !== 'cut_flowers'),
      {
        id: 'FL-YEAR',
        productId: 'cut_flowers',
        quantity: 2400,
        unit: FLOWER_SALE_UNIT,
        valueCents: 2400 * 650,
        grade: 'florist_a',
        storageQuality: {
          handlingClass: 'ornamental',
          storedYearIndex: cooled.clock.yearIndex,
          storedDay: cooled.clock.day,
          flowerQuality: {
            grade: 'florist_a',
            turgorPct: 95,
            stemLengthCm: 55,
            bloomCount: 5,
            damagePct: 5,
            initialVaseLifeDays: 7,
            remainingVaseLifeDays: 7,
          },
        },
      },
    ],
  };
}

for (const seed of ['1', '2']) {
  const start = seedState(seed);
  const held = manageStorage.invoke(
    start,
    { action: 'hold_flowers', lotId: 'FL-YEAR' },
    { catalog },
  ).state;
  const cash0 = held.finance.cashCents;
  const receivables0 = accountBalanceCents(held.ledger, 'receivables');
  const nav0 = computeNav(held).total;
  const standing0 = getBuyerStanding(held, 'florist_direct').score;

  // Advance the seeded evening close across the full crop year; remember the
  // strongest in-window close so the sale is placed on a harvestable holiday pulse.
  let market = held.market!;
  let bestDay = 1;
  let bestPrice = 0;
  let peakDay = 1;
  let peakPrice = 0;
  for (let day = 1; day <= 365; day += 1) {
    market = stepMarketPrices(market, seed, day, 'evening', 0);
    const price = market.pricesCents['cut_flowers'] ?? 0;
    if (day >= 93 && day <= 204 && price > bestPrice) {
      bestPrice = price;
      bestDay = day;
    }
    if (price > peakPrice) {
      peakPrice = price;
      peakDay = day;
    }
  }

  const saleDayState: FarmState = {
    ...held,
    market,
    clock: { ...held.clock, day: bestDay, phase: 'morning' },
  };
  const sold = sellDirect.invoke(
    saleDayState,
    {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      lotId: 'FL-YEAR',
      quantity: 1000,
    },
    { catalog, seed },
  );
  const nextDayState: FarmState = {
    ...sold.state,
    clock: { ...sold.state.clock, day: bestDay + 1, phase: 'morning' },
  };
  const demand = settleTool.invoke(
    nextDayState,
    { cropId: 'cut_flowers', quantity: 100 },
    { catalog, seed },
  );
  const terminal = demand.state;
  console.log(
    'PROBE s365-integration',
    JSON.stringify({
      seed,
      bestInWindowDay: bestDay,
      bestInWindowPrice: bestPrice,
      overallPeakDay: peakDay,
      overallPeakPrice: peakPrice,
      directCode: sold.code,
      demandCode: demand.code,
      cashDelta: terminal.finance.cashCents - cash0,
      receivablesDelta:
        accountBalanceCents(terminal.ledger, 'receivables') - receivables0,
      navDelta: computeNav(terminal).total - nav0,
      standingDelta:
        getBuyerStanding(terminal, 'florist_direct').score - standing0,
    }),
  );
}
