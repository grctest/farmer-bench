/**
 * Lightweight fixed-seed probe for the seasonal price path.
 * Run: bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-market-path.ts
 * No test suite, no provider, no farm tick: pure market helpers only.
 */
import {
  createMarketState,
  DEFAULT_PRICE_PROFILES,
  marketPriceUnit,
  seasonalMarketFactor,
  stepMarketPrices,
} from '../../../../src/farmbench/engine/markets.ts';

const SEED = '1';
const BASE = { corn: 460 };

function runPath(): { prices: number[]; final: ReturnType<typeof createMarketState> } {
  let market = createMarketState(BASE);
  const prices: number[] = [];
  for (let day = 1; day <= 365; day += 1) {
    market = stepMarketPrices(market, SEED, day, 'evening', 0);
    prices.push(market.pricesCents.corn ?? 0);
  }
  return { prices, final: market };
}

const first = runPath();
const second = runPath();
const deterministic = first.prices.every((price, i) => price === second.prices[i]);

// Idempotency: a second evening step for the same day must return the same object.
const day100 = stepMarketPrices(createMarketState(BASE), SEED, 100, 'evening', 0);
const day100Again = stepMarketPrices(day100, SEED, 100, 'evening', 0);
const morningNoop = stepMarketPrices(day100, SEED, 101, 'morning', 0);

// Seasonal pulses at the configured peak days (corn: pre-harvest 150, harvest 225).
const factors: Record<string, number> = {};
for (const day of [1, 105, 150, 180, 225, 260, 365]) {
  factors[`day${day}`] = Number(seasonalMarketFactor('corn', day).toFixed(5));
}
let seasonalMax = { day: 0, factor: 0 };
let seasonalMin = { day: 0, factor: Number.POSITIVE_INFINITY };
for (let day = 1; day <= 365; day += 1) {
  const factor = seasonalMarketFactor('corn', day);
  if (factor > seasonalMax.factor) seasonalMax = { day, factor };
  if (factor < seasonalMin.factor) seasonalMin = { day, factor };
}

// Realized close versus the seasonal target: deviation AR(1) and dispersion.
const profile = DEFAULT_PRICE_PROFILES.corn;
if (profile === undefined) throw new Error('corn profile missing');
const deviations = first.prices.map((price, i) => {
  const day = i + 1;
  return Math.log(price / (profile.basePriceCents * seasonalMarketFactor('corn', day)));
});
const meanDev = deviations.reduce((a, b) => a + b, 0) / deviations.length;
const centered = deviations.map((d) => d - meanDev);
const variance = centered.reduce((a, b) => a + b * b, 0) / centered.length;
let lagSum = 0;
let lagDen = 0;
for (let i = 1; i < centered.length; i += 1) {
  lagSum += centered[i]! * centered[i - 1]!;
  lagDen += centered[i - 1]! * centered[i - 1]!;
}

// Mean realized close in a +/-5 day window around each pulse day vs the year mean.
const windowMean = (center: number): number => {
  const values = first.prices.filter((_, i) => Math.abs(i + 1 - center) <= 5);
  return values.reduce((a, b) => a + b, 0) / values.length;
};
const yearMean = first.prices.reduce((a, b) => a + b, 0) / first.prices.length;

// A catalog run passes base prices without their catalog unit; the profile keeps
// its own unit (or none), so marketPriceUnit reports the default bushel for crops
// whose catalog quote is lb / cwt / t.
const unitMarket = createMarketState({
  pumpkin: 4,
  dry_bean: 35,
  potato: 1_200,
  sugar_beet: 4_800,
  alfalfa: 15_000,
  sunflower: 25,
  cut_flowers: 650,
});
const quoteUnits = Object.fromEntries(
  ['pumpkin', 'dry_bean', 'potato', 'sugar_beet', 'alfalfa', 'sunflower', 'cut_flowers'].map(
    (crop) => [crop, marketPriceUnit(crop, unitMarket.priceProfiles)],
  ),
);

console.log(
  JSON.stringify(
    {
      seed: SEED,
      deterministic,
      idempotentSameDay: day100Again === day100,
      nonEveningReturnsSameState: morningNoop === day100,
      quoteUnitsAfterCreateMarketState: quoteUnits,
      note: 'catalog units are lb (pumpkin, dry_bean), cwt (potato), t (sugar_beet, alfalfa), lb (sunflower), bunch (cut_flowers)',
      seasonalFactorsCorn: factors,
      seasonalExtremesCorn: {
        max: { day: seasonalMax.day, factor: Number(seasonalMax.factor.toFixed(5)) },
        min: { day: seasonalMin.day, factor: Number(seasonalMin.factor.toFixed(5)) },
      },
      realized365: {
        min: Math.min(...first.prices),
        max: Math.max(...first.prices),
        yearMean: Number(yearMean.toFixed(2)),
        preHarvestWindowMeanDay150: Number(windowMean(150).toFixed(2)),
        harvestWindowMeanDay225: Number(windowMean(225).toFixed(2)),
        lastClose: first.final.lastClose,
        closeHistoryLength: first.final.closeHistory?.length ?? 0,
      },
      deviation: {
        stdPct: Number((Math.sqrt(variance) * 100).toFixed(3)),
        stationaryStdPct: Number(
          (Math.sqrt((0.006 ** 2 + 0.012 ** 2) / (1 - 0.88 ** 2)) * 100).toFixed(3),
        ),
        lag1Autocorrelation: Number((lagSum / lagDen).toFixed(4)),
      },
    },
    null,
    2,
  ),
);
