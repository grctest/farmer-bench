/**
 * Fixed-seed probe for the flower-holiday-demand audit (prompt 64).
 *
 * Not a test and not a scored run: it loads the real catalog, builds the real
 * opening state, and exercises only the helpers named by the audit prompt.
 *
 * Run from the FarmBench repo root:
 *   bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
 *
 * Seeds: '1' (primary) and '2' (direction check).
 */
import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { advancePhase } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { advanceStoredCropQuality } from '/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts';
import { directCapacityRemaining } from '/workspace/farmer-bench/src/farmbench/engine/direct-channels.ts';
import {
  advanceFlowerEnterpriseNight,
  floristDemandCapBunches,
  settleFloristDemand,
} from '/workspace/farmer-bench/src/farmbench/engine/flower-enterprise.ts';
import { buildFlowerCoolerStructure } from '/workspace/farmer-bench/src/farmbench/engine/infrastructure-assets.ts';
import {
  createMarketState,
  DEFAULT_PRICE_PROFILES,
  marketPriceProvenance,
  seasonalMarketFactor,
  stepMarketPrices,
} from '/workspace/farmer-bench/src/farmbench/engine/markets.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';
import { publishWeatherSeed } from '/workspace/farmer-bench/src/farmbench/engine/run-config.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';
import { diversificationToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/diversification.ts';
import { marketChannelsToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/market-channels.ts';
import { sellSpotToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/markets-tool-sell-spot.ts';

const catalog = await loadCatalogBundle();
const opening = buildStartingState(catalog);

const flowerQuality = {
  grade: 'florist_a' as const,
  turgorPct: 95,
  stemLengthCm: 55,
  bloomCount: 5,
  damagePct: 5,
  initialVaseLifeDays: 7,
  remainingVaseLifeDays: 7,
};
function flowerLot(id = 'L-000-FLOWER') {
  return {
    id,
    productId: 'cut_flowers',
    quantity: 300,
    unit: 'bunch',
    valueCents: 300 * 650,
    grade: 'florist_a',
    storageQuality: {
      cropId: 'cut_flowers',
      handlingClass: 'ornamental' as const,
      storedYearIndex: 0,
      storedDay: 1,
      flowerQuality,
    },
  };
}
const withFlower: FarmState = {
  ...opening,
  inventory: [...opening.inventory, flowerLot()],
};

// ---------------------------------------------------------------- stage 2/3
function runPath(seed: string): Record<number, number> {
  let market = createMarketState({ cut_flowers: 650 });
  const path: Record<number, number> = {};
  for (let day = 1; day <= 365; day += 1) {
    market = stepMarketPrices(market, seed, day, 'evening', 0);
    path[day] = market.pricesCents.cut_flowers ?? 0;
  }
  return path;
}
const path1 = runPath('1');
const path1Again = runPath('1');
const path2 = runPath('2');
const days = Object.keys(path1).map(Number);
const maxDay = days.reduce((best, day) => (path1[day]! > path1[best]! ? day : best), 1);
const minDay = days.reduce((best, day) => (path1[day]! < path1[best]! ? day : best), 1);
const ranked = [...days.map((day) => path1[day]!)].sort((a, b) => b - a);
console.log('PROBE market-path', {
  seed: '1',
  sameSeedIdentical: JSON.stringify(path1) === JSON.stringify(path1Again),
  day1: path1[1],
  day45: path1[45],
  day93: path1[93],
  day204: path1[204],
  day250: path1[250],
  maxDay,
  maxPrice: path1[maxDay],
  minDay,
  minPrice: path1[minDay],
  day45RankAmong365: ranked.indexOf(path1[45]!) + 1,
  seed2: { day45: path2[45], day250: path2[250] },
});
console.log('PROBE seasonal-factor', {
  cutFlowersProfile: DEFAULT_PRICE_PROFILES['cut_flowers'],
  day45: seasonalMarketFactor('cut_flowers', 45),
  day93: seasonalMarketFactor('cut_flowers', 93),
  day204: seasonalMarketFactor('cut_flowers', 204),
  day250: seasonalMarketFactor('cut_flowers', 250),
});
console.log('PROBE provenance', {
  cutFlowers: marketPriceProvenance(opening.market, 'cut_flowers'),
});

// ---------------------------------------------------------------- stage 1
for (const id of ['L-000-FLOWER', 'L-FLOWER-PROBE']) {
  const state: FarmState = {
    ...opening,
    inventory: [...opening.inventory, flowerLot(id)],
  };
  try {
    const observation = buildObservation(state);
    const sales = observation.sales as Record<string, unknown> | undefined;
    console.log('PROBE observation', {
      id,
      ok: true,
      salesKeys: sales === undefined ? null : Object.keys(sales),
    });
  } catch (error) {
    const e = error as { code?: string; message?: string };
    console.log('PROBE observation', { id, ok: false, code: e.code, message: e.message });
  }
}

// ---------------------------------------------------------------- stage 5
console.log('PROBE capacity', {
  remaining_at_2300_of_2400: directCapacityRemaining(2400, 2300),
  remaining_at_2400_of_2400: directCapacityRemaining(2400, 2400),
});

// ---------------------------------------------------------------- stage 6
let decayState: FarmState = { ...withFlower };
for (let night = 0; night < 10; night += 1) {
  let clock = decayState.clock;
  for (let phase = 0; phase < 4; phase += 1) clock = advancePhase(clock);
  decayState = {
    ...decayState,
    clock,
    inventory: advanceStoredCropQuality(decayState.inventory, clock, decayState.structures),
  };
}
const decayed = decayState.inventory.find((lot) => lot.id === 'L-000-FLOWER');
const noticeState = advanceFlowerEnterpriseNight(decayState, decayState.clock);
const afterNotice = noticeState.inventory.find((lot) => lot.id === 'L-000-FLOWER');
console.log('PROBE perishability', {
  nights: 10,
  grade: decayed?.grade,
  quantity: decayed?.quantity,
  valueCents: decayed?.valueCents,
  remainingVaseLifeDays: decayed?.storageQuality?.flowerQuality?.remainingVaseLifeDays,
  valueAfterExpiryNotice: afterNotice?.valueCents,
  expiryNoticeIds: noticeState.notices
    .filter((notice) => notice.id.startsWith('NOTICE-FLOWER-EXPIRY'))
    .map((notice) => notice.id),
});

// ---------------------------------------------------------------- stages 7/8
const seeded1 = publishWeatherSeed(withFlower, '1');
const seeded2 = publishWeatherSeed(withFlower, '2');
console.log('PROBE demand-cap', {
  seed1_cut_flowers_year0: floristDemandCapBunches(seeded1, 'cut_flowers', 0),
  seed1_sunflower_flowers_year0: floristDemandCapBunches(seeded1, 'sunflower_flowers', 0),
  seed2_cut_flowers_year0: floristDemandCapBunches(seeded2, 'cut_flowers', 0),
  seed1_cut_flowers_year1: floristDemandCapBunches(seeded1, 'cut_flowers', 1),
  note: 'signature has no day parameter: one draw per crop per year',
});

const coolState = buildFlowerCoolerStructure(withFlower, { clock: withFlower.clock });
const sellDirect = marketChannelsToolEntries.find((e) => e.tool.name === 'sell_direct')?.tool;
if (sellDirect === undefined) throw new Error('sell_direct missing');
const sellSpot = sellSpotToolEntries.find((e) => e.tool.name === 'sell_spot')?.tool;
if (sellSpot === undefined) throw new Error('sell_spot missing');
const settleTool = diversificationToolEntries.find(
  (e) => e.tool.name === 'settle_florist_demand',
)?.tool;
if (settleTool === undefined) throw new Error('settle_florist_demand missing');

// Price-spike capture: same lot, three market closes.
for (const price of [300, 650, 1000]) {
  const state: FarmState = {
    ...coolState,
    market: {
      ...coolState.market!,
      pricesCents: { ...coolState.market!.pricesCents, cut_flowers: price },
    },
  };
  const cash0 = state.finance.cashCents;
  const direct = sellDirect.invoke(
    state,
    { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'L-000-FLOWER', quantity: 100 },
    { catalog },
  );
  const directData = direct.data as Record<string, unknown>;
  const demand = settleFloristDemand(state, 'cut_flowers', 50);
  console.log('PROBE spike-capture', {
    marketPriceCents: price,
    directCode: direct.code,
    directPriceCentsPerUnit: directData['priceCentsPerUnit'],
    directStanding: directData['standing'],
    directCashDelta: direct.state.finance.cashCents - cash0,
    directRemainingCapacity: directData['remainingCapacity'],
    directCounterKey: directData['counterKey'],
    directSales: direct.state.extendedSystems?.marketSalePaths?.directSales,
    demandCode: demand.code,
    demandRevenueCents: demand.data.revenueCents,
  });
}

// Forged caller price on the flower demand tool, then a same-day repeat.
const cashBefore = withFlower.finance.cashCents;
const forged = settleTool.invoke(withFlower, {
  cropId: 'cut_flowers',
  quantity: 100,
  priceCents: 999_999,
  demandCapBunches: 999_999,
});
const forgedData = forged.data as Record<string, unknown>;
const repeat = settleTool.invoke(forged.state, { cropId: 'cut_flowers', quantity: 10 });
console.log('PROBE forged-and-repeat', {
  forgedCode: forged.code,
  forgedIgnoredArgs: forgedData['ignoredArgs'],
  forgedRevenueCents: forgedData['revenueCents'],
  forgedCashDelta: forged.state.finance.cashCents - cashBefore,
  leftoverLot: forged.state.inventory.find((lot) => lot.id === 'L-000-FLOWER'),
  repeatCode: repeat.code,
  repeatCashDelta: repeat.state.finance.cashCents - forged.state.finance.cashCents,
  repeatInventoryDelta: repeat.state.inventory.length - forged.state.inventory.length,
});

// Forged caller price on sell_spot: the flower lot must be refused by unit.
const cashBeforeSpot = withFlower.finance.cashCents;
const spotForged = sellSpot.invoke(withFlower, {
  lotId: 'L-000-FLOWER',
  crop: 'cut_flowers',
  quantity: 100,
  priceCents: 999_999,
});
console.log('PROBE sell-spot-forged', {
  code: spotForged.code,
  reason: (spotForged.data as Record<string, unknown>)['reason'],
  cashDelta: spotForged.state.finance.cashCents - cashBeforeSpot,
  inventoryDelta: spotForged.state.inventory.length - withFlower.inventory.length,
});

// Cold-chain gate: sell_direct refuses without a cooler, the demand path does not.
const noCoolerDirect = sellDirect.invoke(
  withFlower,
  { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'L-000-FLOWER', quantity: 10 },
  { catalog },
);
const noCoolerDemand = settleFloristDemand(withFlower, 'cut_flowers', 10);
console.log('PROBE cooler-gate', {
  directCode: noCoolerDirect.code,
  directEnablingTool: (noCoolerDirect.data as Record<string, unknown>)['enablingTool'],
  demandCode: noCoolerDemand.code,
  demandRevenueCents: noCoolerDemand.data.revenueCents,
});
