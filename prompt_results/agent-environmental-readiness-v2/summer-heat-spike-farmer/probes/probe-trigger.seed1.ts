/**
 * Fixed-seed trigger probe for the summer heat-spike farmer lens (prompt 79).
 * Does the seeded draw add the published maximum and minimum uplift only on
 * eligible summer days, and is it regime-blind?
 * Run: bun prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer/probes/probe-trigger.seed1.ts
 */
import {
  applyClimateRegime,
  climateRegimeForYear,
  dailyWeather,
  HEAT_SPIKE_MAX_UPLIFT_C,
  HEAT_SPIKE_MIN_UPLIFT_C,
  HEAT_SPIKE_PROBABILITY,
  heatSpikeUpliftForDay,
  weatherForRunDay,
  weatherMonthForRunDay,
} from '../../../../src/farmbench/engine/weather.ts';
import type { ClimateState, ClimateRegimeState } from '../../../../src/farmbench/engine/state/advanced-systems-state.ts';

const out: Record<string, unknown> = {
  constants: {
    HEAT_SPIKE_PROBABILITY,
    HEAT_SPIKE_MIN_UPLIFT_C,
    HEAT_SPIKE_MAX_UPLIFT_C,
  },
};

const neutralRegime: ClimateRegimeState = {
  id: 'climate-neutral-probe',
  regimeId: 'neutral',
  kind: 'neutral',
  startedYearIndex: 0,
  startedDay: 1,
  endsYearIndex: 0,
  endsDay: 365,
  severity: 1,
  precipitationMultiplier: 1,
  temperatureDeltaC: 0,
  growingSeasonShiftDays: 0,
};
const neutralClimate: ClimateState = { regime: neutralRegime };

// Seed 1: every spike day, the applied uplift and the realised temperature delta.
const seed1Days: unknown[] = [];
let seed1Count = 0;
for (let day = 1; day <= 365; day += 1) {
  const uplift = heatSpikeUpliftForDay('1', day);
  if (uplift <= 0) continue;
  seed1Count += 1;
  const applied = weatherForRunDay({
    seed: '1',
    climate: neutralClimate,
    yearIndex: 0,
    day,
  });
  const base = dailyWeather('1', day);
  const neutralApplied = applyClimateRegime(base, 'neutral', '1');
  seed1Days.push({
    day,
    month: weatherMonthForRunDay(day),
    uplift,
    tMaxDeltaC: Math.round((applied.tMaxC - base.tMaxC) * 10) / 10,
    tMinDeltaC: Math.round((applied.tMinC - base.tMinC) * 10) / 10,
    neutralAppliedMatchesRunDay:
      Math.abs(neutralApplied.tMaxC - applied.tMaxC) < 1e-9 &&
      Math.abs(neutralApplied.tMinC - applied.tMinC) < 1e-9,
    tMaxC: applied.tMaxC,
  });
}
out.seed1 = {
  spikeDays: seed1Count,
  days: seed1Days,
  expectedFromBinomial: Math.round(92 * HEAT_SPIKE_PROBABILITY * 100) / 100,
};

// Multi-seed sweep: window, band, and regime distribution.
let totalSpikeDays = 0;
let outOfWindow = 0;
let minUplift = Number.POSITIVE_INFINITY;
let maxUplift = 0;
const months = new Set<number>();
const byRegime: Record<string, { seeds: number; spikeDays: number }> = {};
const bySeed: { seed: string; regime: string; spikes: number }[] = [];
for (let s = 1; s <= 40; s += 1) {
  const seed = String(s);
  const regime = climateRegimeForYear(seed, 0);
  let spikes = 0;
  for (let day = 1; day <= 365; day += 1) {
    const u = heatSpikeUpliftForDay(seed, day);
    if (u <= 0) continue;
    spikes += 1;
    totalSpikeDays += 1;
    months.add(weatherMonthForRunDay(day));
    if (weatherMonthForRunDay(day) < 6 || weatherMonthForRunDay(day) > 8) outOfWindow += 1;
    minUplift = Math.min(minUplift, u);
    maxUplift = Math.max(maxUplift, u);
  }
  const bucket = (byRegime[regime] ??= { seeds: 0, spikeDays: 0 });
  bucket.seeds += 1;
  bucket.spikeDays += spikes;
  bySeed.push({ seed, regime, spikes });
}
out.multiSeed = {
  seedsScanned: 40,
  totalSpikeDays,
  spikeDaysPerSeedMean: Math.round((totalSpikeDays / 40) * 100) / 100,
  outOfWindow,
  months: [...months].sort(),
  minUplift,
  maxUplift,
  byRegime: Object.fromEntries(
    Object.entries(byRegime).map(([k, v]) => [
      k,
      {
        seeds: v.seeds,
        spikeDays: v.spikeDays,
        meanPerSeed: Math.round((v.spikeDays / v.seeds) * 100) / 100,
      },
    ]),
  ),
};

// Regime-blindness: same seed, a forced heat regime vs forced neutral regime
// must produce the same spike days because the draw never reads the regime.
const forcedHeat: ClimateState = {
  regime: { ...neutralRegime, id: 'climate-heat-probe', regimeId: 'heat', kind: 'heat', temperatureDeltaC: 2.5 },
};
const heatDay162 = weatherForRunDay({ seed: '1', climate: forcedHeat, yearIndex: 0, day: 162 });
const neutralDay162 = weatherForRunDay({ seed: '1', climate: neutralClimate, yearIndex: 0, day: 162 });
out.regimeBlindness = {
  seed: '1',
  day: 162,
  upliftPublished: heatSpikeUpliftForDay('1', 162),
  neutralTMaxC: neutralDay162.tMaxC,
  forcedHeatTMaxC: heatDay162.tMaxC,
  extraHeatRegimeDeltaC:
    Math.round((heatDay162.tMaxC - neutralDay162.tMaxC) * 10) / 10,
  note: 'the seeded spike draw is identical under both regimes; only the regime delta differs',
};

// Boundary: day out of range throws.
let zeroDayThrew = false;
let day366Threw = false;
try {
  heatSpikeUpliftForDay('1', 0);
} catch {
  zeroDayThrew = true;
}
try {
  heatSpikeUpliftForDay('1', 366);
} catch {
  day366Threw = true;
}
out.boundaries = { zeroDayThrew, day366Threw };

console.log(JSON.stringify(out, null, 2));
