/** Ad-hoc audit probe for prompt 64 (flower holiday demand). */
import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { advancePhase } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { advanceStoredCropQuality } from '/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts';
import { calendarDateFromRunDay, runDayFromCalendarDate } from '/workspace/farmer-bench/src/farmbench/core/calendar.ts';
import { directCapacityRemaining } from '/workspace/farmer-bench/src/farmbench/engine/direct-channels.ts';
import {
  floristDemandCapBunches,
  flowerDemandHeadroom,
  settleFloristDemand,
} from '/workspace/farmer-bench/src/farmbench/engine/flower-enterprise.ts';
import { FLOWER_COOLER_BUILD_SPEC, buildFlowerCoolerStructure } from '/workspace/farmer-bench/src/farmbench/engine/infrastructure-assets.ts';
import { FLOWER_SALE_UNIT } from '/workspace/farmer-bench/src/farmbench/engine/flower-contract.ts';
import {
  DEFAULT_PRICE_PROFILES,
  createMarketState,
  marketPriceProvenance,
  seasonalMarketFactor,
  stepMarketPrices,
} from '/workspace/farmer-bench/src/farmbench/engine/markets.ts';
import { publishWeatherSeed } from '/workspace/farmer-bench/src/farmbench/engine/run-config.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';
import { diversificationToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/diversification.ts';
import { marketChannelsToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/market-channels.ts';
import { sellSpotToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/markets-tool-sell-spot.ts';
import { observeToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/observe.ts';
import { storageToolEntries } from '/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const opening = buildStartingState(catalog);

function findTool(entries: readonly any[], name: string) {
  const entry = entries.find((e) => e.tool.name === name);
  if (!entry) throw new Error(`missing tool ${name}`);
  return entry.tool;
}
const sellDirect = findTool(marketChannelsToolEntries, 'sell_direct');
const sellSpot = findTool(sellSpotToolEntries, 'sell_spot');
const settleTool = findTool(diversificationToolEntries, 'settle_florist_demand');
const manageStorage = findTool(storageToolEntries, 'manage_storage');
const getMarketPrices = findTool(observeToolEntries, 'get_market_prices');

const flowerQuality = {
  grade: 'florist_a' as const,
  turgorPct: 95,
  stemLengthCm: 55,
  bloomCount: 5,
  damagePct: 5,
  initialVaseLifeDays: 7,
  remainingVaseLifeDays: 7,
};
function flowerLot(id: string, qty: number) {
  return {
    id,
    productId: 'cut_flowers',
    quantity: qty,
    unit: FLOWER_SALE_UNIT,
    valueCents: qty * 650,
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

const cooled = buildFlowerCoolerStructure(opening, { clock: opening.clock });

// --- Stage 1: observation of prices + profile
const pricesRead = getMarketPrices.invoke(opening, {});
const marketData = pricesRead.data as Record<string, any>;
console.log('PROBE s1-observation', {
  code: pricesRead.code,
  keys: Object.keys(marketData),
  cutFlowersPrice: marketData.pricesCents?.cut_flowers,
  cutFlowersProfile: marketData.priceProfiles?.cut_flowers,
  cutFlowersProvenance: marketData.priceProvenance?.cut_flowers,
  historyRows: Array.isArray(marketData.history) ? marketData.history.length : null,
});

// --- Stage 2: deterministic seeded path + mean reversion
function runPath(seed: string) {
  let market = createMarketState();
  const path: Record<number, number> = {};
  for (let day = 1; day <= 365; day += 1) {
    market = stepMarketPrices(market, seed, day, 'evening', 0);
    path[day] = market.pricesCents.cut_flowers ?? 0;
  }
  return path;
}
const p1 = runPath('1');
const p1b = runPath('1');
const p2 = runPath('2');
const insideWindow: number[] = [];
const outsideWindow: number[] = [];
for (let day = 1; day <= 365; day += 1) {
  if (day >= 93 && day <= 203) insideWindow.push(p1[day]!);
  else outsideWindow.push(p1[day]!);
}
const stats = (xs: number[]) => ({
  mean: +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1),
  min: Math.min(...xs),
  max: Math.max(...xs),
});
const deviationSeries: number[] = [];
for (let day = 2; day <= 365; day += 1) {
  deviationSeries.push(Math.log(p1[day]! / 650) - Math.log(p1[day - 1]! / 650));
}
console.log('PROBE s2-path', {
  sameSeedIdentical: JSON.stringify(p1) === JSON.stringify(p1b),
  seed2Differs: JSON.stringify(p1) !== JSON.stringify(p2),
  insideCutWindow93to203: stats(insideWindow),
  outsideCutWindow: stats(outsideWindow),
  day1: p1[1],
  day45: p1[45],
  day93: p1[93],
  day203: p1[203],
  day250: p1[250],
});

// --- Stage 3: seasonal pulse placement vs cut windows
const dayOfValentines = runDayFromCalendarDate(2, 14);
console.log('PROBE s3-pulse-placement', {
  profile: DEFAULT_PRICE_PROFILES['cut_flowers'],
  calendarDateDay45: calendarDateFromRunDay(45),
  calendarDateDay93: calendarDateFromRunDay(93),
  calendarDateDay203: calendarDateFromRunDay(203),
  calendarDateDay250: calendarDateFromRunDay(250),
  valentinesRunDay: dayOfValentines,
  factorDay45: +seasonalMarketFactor('cut_flowers', 45).toFixed(4),
  factorDay93: +seasonalMarketFactor('cut_flowers', 93).toFixed(4),
  factorDay112: +seasonalMarketFactor('cut_flowers', 112).toFixed(4),
  factorDay203: +seasonalMarketFactor('cut_flowers', 203).toFixed(4),
  factorValentines: +seasonalMarketFactor('cut_flowers', dayOfValentines).toFixed(4),
  factorDay250: +seasonalMarketFactor('cut_flowers', 250).toFixed(4),
});

// --- Stage 4: profile/provenance
console.log('PROBE s4-profile-state', {
  openingMarketCutFlowers: opening.market?.pricesCents.cut_flowers,
  openingProvenance: marketPriceProvenance(opening.market!, 'cut_flowers'),
  hasVolatilityFieldInProfile: Object.hasOwn(DEFAULT_PRICE_PROFILES['cut_flowers'] as object, 'volatility'),
  profileKeys: Object.keys(DEFAULT_PRICE_PROFILES['cut_flowers'] ?? {}),
});

// --- Setup cooled held lot for sale stages
function preparedState(seed: string, qty = 300): FarmState {
  const s0 = publishWeatherSeed(cooled, seed);
  return {
    ...s0,
    inventory: [...s0.inventory.filter((l) => l.productId !== 'cut_flowers'), flowerLot('FL-AUDIT', qty)],
  };
}
let heldState = preparedState('1');
const holdRes = manageStorage.invoke(heldState, { action: 'hold_flowers', lotId: 'FL-AUDIT' }, { catalog });
heldState = holdRes.state;
const heldLot = heldState.inventory.find((l) => l.id === 'FL-AUDIT');
console.log('PROBE hold-flowers', {
  code: holdRes.code,
  storageStructureId: heldLot?.storageStructureId,
  coolerId: FLOWER_COOLER_BUILD_SPEC.id,
});

// --- Stage 5 + sale pricing: engine quote captured at market closes
for (const price of [300, 650, 1000]) {
  const state: FarmState = {
    ...heldState,
    market: {
      ...heldState.market!,
      pricesCents: { ...heldState.market!.pricesCents, cut_flowers: price },
    },
  };
  const cash0 = state.finance.cashCents;
  const sale = sellDirect.invoke(state, { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-AUDIT', quantity: 100 }, { catalog });
  const d = sale.data as Record<string, any>;
  console.log('PROBE s5-sale-price', {
    marketPrice: price,
    code: sale.code,
    priceCentsPerUnit: d.priceCentsPerUnit,
    revenueCents: d.revenueCents,
    grossChannelRevenueCents: d.grossChannelRevenueCents,
    cashDelta: sale.state.finance.cashCents - cash0,
    remainingCapacity: d.remainingCapacity,
    standingBeforeAfter: [d.standing, d.nextStanding],
  });
}

// --- Stage 5b: capacity enforcement at 2400/day, and daily reset
{
  const big = preparedState('1', 2400);
  let st = big;
  const hold = manageStorage.invoke(st, { action: 'hold_flowers', lotId: 'FL-AUDIT' }, { catalog });
  st = hold.state;
  const first = sellDirect.invoke(st, { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-AUDIT', quantity: 2400 }, { catalog });
  console.log('PROBE s5-capacity-2400', { code: first.code, remaining: (first.data as any).remainingCapacity });
  // Add a second held lot and attempt more on the same day.
  const secondLot = { ...flowerLot('FL-AUDIT-2', 100), storageStructureId: FLOWER_COOLER_BUILD_SPEC.id };
  const st2: FarmState = { ...first.state, inventory: [...first.state.inventory, secondLot] };
  const over = sellDirect.invoke(st2, { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-AUDIT-2', quantity: 100 }, { catalog });
  console.log('PROBE s5-capacity-over', { code: over.code, reason: (over.data as any).reason, remaining: (over.data as any).remaining, cashDelta: over.state.finance.cashCents - st2.finance.cashCents });
  // Next day resets the day-scoped counter.
  let clock = st2.clock;
  for (let phase = 0; phase < 4; phase += 1) clock = advancePhase(clock);
  const nextDay = sellDirect.invoke({ ...st2, clock }, { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-AUDIT-2', quantity: 100 }, { catalog });
  console.log('PROBE s5-capacity-nextday', { code: nextDay.code, remaining: (nextDay.data as any).remainingCapacity });
}

// --- Stage 5c: demand cap semantics (annual vs daily)
{
  const st = preparedState('1', 600);
  const cap = floristDemandCapBunches(st, 'cut_flowers');
  const held = manageStorage.invoke(st, { action: 'hold_flowers', lotId: 'FL-AUDIT' }, { catalog }).state;
  const day1 = settleTool.invoke(held, { cropId: 'cut_flowers', quantity: 100 });
  let clock = day1.state.clock;
  for (let phase = 0; phase < 4; phase += 1) clock = advancePhase(clock);
  const day2Try = settleTool.invoke({ ...day1.state, clock }, { cropId: 'cut_flowers', quantity: cap });
  console.log('PROBE s5c-demand-cap', {
    cap,
    day1Code: day1.code,
    day1Sold: (day1.data as any).soldBunches,
    day1HeadroomAfter: (day1.data as any).headroomBunches,
    day2Request: cap,
    day2Code: day2Try.code,
    day2Reason: (day2Try.data as any).reason,
    day2Headroom: (day2Try.data as any).headroomBunches,
    note: 'cap is an annual total (flowerDemandHeadroom sums the whole year); day parameter only sets once-per-day guard',
  });
}

// --- Stage 7: forged caller prices
{
  const st = preparedState('1', 300);
  const held = manageStorage.invoke(st, { action: 'hold_flowers', lotId: 'FL-AUDIT' }, { catalog }).state;
  const cash0 = held.finance.cashCents;
  const forged = sellDirect.invoke(held, {
    channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-AUDIT', quantity: 100,
    priceCents: 999999, price: 999999, grade: 'florist_a', premiumCents: 999999,
  }, { catalog });
  const fd = forged.data as Record<string, any>;
  console.log('PROBE s7-forged-sell-direct', {
    code: forged.code,
    priceCentsPerUnit: fd.priceCentsPerUnit,
    ignoredArgs: fd.ignoredArgs,
    revenueCents: fd.revenueCents,
    cashDelta: forged.state.finance.cashCents - cash0,
  });
  const forgedDemand = settleTool.invoke(held, {
    cropId: 'cut_flowers', quantity: 10, priceCents: 999999, demandCapBunches: 999999,
  });
  console.log('PROBE s7-forged-demand', {
    code: forgedDemand.code,
    ignoredArgs: (forgedDemand.data as any).ignoredArgs,
    revenueCents: (forgedDemand.data as any).revenueCents,
  });
  const spot = sellSpot.invoke(held, { lotId: 'FL-AUDIT', crop: 'cut_flowers', quantity: 10, priceCents: 999999 });
  console.log('PROBE s7-sell-spot', { code: spot.code, reason: (spot.data as any).reason, cashDelta: spot.state.finance.cashCents - cash0 });
}

// --- Stage 6: perishability and book value write-down
{
  const base = preparedState('1', 300);
  const held = manageStorage.invoke(base, { action: 'hold_flowers', lotId: 'FL-AUDIT' }, { catalog }).state;
  let clock = held.clock;
  let coolState = held;
  let noCoolState: FarmState = { ...preparedState('1', 300) };
  const nav0 = computeNav(held).total;
  for (let n = 0; n < 30; n += 1) {
    let c = coolState.clock;
    for (let p = 0; p < 4; p += 1) c = advancePhase(c);
    clock = c;
    coolState = { ...coolState, clock: c, inventory: advanceStoredCropQuality(coolState.inventory, c, coolState.structures, coolState) };
    let c2 = noCoolState.clock;
    for (let p = 0; p < 4; p += 1) c2 = advancePhase(c2);
    noCoolState = { ...noCoolState, clock: c2, inventory: advanceStoredCropQuality(noCoolState.inventory, c2, noCoolState.structures, noCoolState) };
  }
  const coolLot = coolState.inventory.find((l) => l.id === 'FL-AUDIT');
  const noCoolLot = noCoolState.inventory.find((l) => l.id === 'FL-AUDIT');
  const navAfter = computeNav(coolState).total;
  console.log('PROBE s6-perishability', {
    nights: 30,
    cooled: {
      grade: coolLot?.grade,
      quantity: coolLot?.quantity,
      valueCents: coolLot?.valueCents,
      perBunchCents: coolLot ? Math.round((coolLot.valueCents ?? 0) / (coolLot.quantity ?? 1)) : null,
      remainingVaseLifeDays: (coolLot as any)?.storageQuality?.flowerQuality?.remainingVaseLifeDays,
    },
    nocool: {
      grade: noCoolLot?.grade,
      quantity: noCoolLot?.quantity,
      valueCents: noCoolLot?.valueCents,
      perBunchCents: noCoolLot ? Math.round((noCoolLot.valueCents ?? 0) / (noCoolLot.quantity ?? 1)) : null,
      remainingVaseLifeDays: (noCoolLot as any)?.storageQuality?.flowerQuality?.remainingVaseLifeDays,
    },
    navBefore: nav0,
    navAfter: navAfter,
    navDelta: navAfter - nav0,
  });
}

// --- Stage 8: short dispatcher-style sale sequence under two seeds
{
  for (const seed of ['1', '2']) {
    const base = preparedState(seed, 300);
    const held = manageStorage.invoke(base, { action: 'hold_flowers', lotId: 'FL-AUDIT' }, { catalog }).state;
    const cash0 = held.finance.cashCents;
    const nav0 = computeNav(held).total;
    const standing0 = held.extendedSystems?.marketSalePaths?.counterpartyStanding?.['florist_direct'] ?? 50;
    const direct = sellDirect.invoke(held, { channel: 'florist_direct', crop: 'cut_flowers', lotId: 'FL-AUDIT', quantity: 100 }, { catalog });
    const demand = settleTool.invoke(direct.state, { cropId: 'cut_flowers', quantity: 50 });
    const nav1 = computeNav(demand.state).total;
    console.log('PROBE s8-settlement', {
      seed,
      directCode: direct.code,
      directRevenue: (direct.data as any).revenueCents,
      demandCode: demand.code,
      demandRevenue: (demand.data as any).revenueCents,
      cashDelta: demand.state.finance.cashCents - cash0,
      navDelta: nav1 - nav0,
      standing0,
      standingAfter: demand.state.extendedSystems?.marketSalePaths?.counterpartyStanding?.['florist_direct'] ?? null,
      inventoryLeft: demand.state.inventory.filter((l) => l.productId === 'cut_flowers').map((l) => ({ id: l.id, quantity: l.quantity, grade: l.grade, valueCents: l.valueCents })),
    });
  }
}

console.log('PROBE capacity-helper', {
  remain2300of2400: directCapacityRemaining(2400, 2300),
  remain2400of2400: directCapacityRemaining(2400, 2400),
  headroomPresent: flowerDemandHeadroom(opening, 'cut_flowers') !== null,
});
