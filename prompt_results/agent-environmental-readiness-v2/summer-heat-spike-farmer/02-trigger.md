# 2. Trigger — does the seeded draw add the published uplift only on eligible summer days?

## Scope and intent

Per [[weather#Daily weather]] and [[weather#Climate regimes]], the seeded draw
must be deterministic by `(seed, day)`, fire only in crop-year months 6–8, and
raise the realised `tMaxC` by a value inside the published 5–9 °C band (with the
same event raising `tMinC`). `weatherForRunDay` / `weatherForStateRead` is the
single regime-aware resolver every read path uses.

## What works

- **The draw is deterministic and summer-only.** `heatSpikeUpliftC` (private,
  `src/farmbench/engine/weather.ts`) gates on `weatherMonthForRunDay(day) ∈ [6,8]`
  and `bernoulli(HEAT_SPIKE_PROBABILITY, seed, 'weather', day, 'heat-spike', 0)`.
  Across a 40-seed × 365-day scan: **165 spike days, 0 outside months 6–8**;
  months observed `[6,7,8]`; uplift min 5, max 9; mean 4.13 spike days per seed
  against a binomial expectation of 4.6 for 92 summer days at p=0.05.
- **The uplift matches the published band on the real day.** For seed 1's eight
  spike days (96, 136, 143, 150, 151, 159, 160, 162), `tMax` delta equals the
  published uplift exactly (e.g. day 143: uplift 7.9 → +7.9 °C) and `tMin` delta
  equals 0.4× that value (e.g. +3.1 °C).
- **Applied once, through both regime appliers.** `applyClimateRegime` and
  `applyClimateRegimeState` both call the same single-owner `heatSpikeUpliftC`;
  `weatherForRunDay` under a neutral persisted climate equals
  `applyClimateRegime(dailyWeather, 'neutral', seed)` bit-for-bit for every
  spike day (`neutralAppliedMatchesRunDay: true`).
- **Boundaries fail loudly.** `heatSpikeUpliftForDay(seed, 0)` and
  `heatSpikeUpliftForDay(seed, 366)` both throw `RangeError`.
- **Date window is the crop-year calendar.** `calendarDateFromRunDay` is
  March→February, so month 6 starts on run day 93 and month 8 ends on day 184;
  the published `activeMonths: [6,7,8]` is the correct framing for agents that
  read calendar dates rather than run days.

## What is broken or missing

1. **The probability is regime-blind.** `HEAT_SPIKE_PROBABILITY = 0.05` applies
   to every `climateRegimeForYear` outcome. In the 40-seed scan the mean spike
   days per seed by regime are: `heat` 3.83, `drought` 3.70, `neutral` 4.53,
   `wet` 4.50, `cool` 3.33 — i.e. a heat year is no more spiky than neutral. A
   forced `heat` regime on seed 1 day 162 gives the same uplift plus the 2.5 °C
   regime delta; the draw never reads the regime.
2. **`dailyWeather` itself never applies the spike.** It is the pure base draw;
   the spike only appears after `applyClimateRegime` /
   `applyClimateRegimeState`. Any future caller that reads `dailyWeather`
   directly (the forecast path does, see [01-orientation.md](01-orientation.md))
   silently gets spike-free truth. The published band's `basis` even claims
   `dailyWeather` owns the draw.
3. **No run-config toggle.** `src/farmbench/engine/run-config.ts` exposes no
   heat-spike or weather-scenario switch (`weatherSeed` only), so a same-seed
   "spike off" counterfactual is not reachable through the public tool surface.
4. **`heatSpikeUpliftC` is not exported.** Only `heatSpikeUpliftForDay` is
   exported, and it has no production caller. Agents cannot read the realised
   uplift (today's or future) through any tool; the only exposure is the static
   band.
5. **Day-1 inconsistency.** Before the first climate tick, `weatherForStateRead`
   falls back to `climateRegimeForYear` without the catalog (seed 1: `drought`
   with the hard-coded +2 °C), whereas after the first tick the persisted
   catalog regime is `neutral` (severity 0.775). The same day can read ~2 °C
   warmer on a fresh session than after a tick.

## How to fix

- Make the spike probability regime-aware (e.g. a
  `heatSpikeProbabilityForRegime(kind)` or a catalog `heat_spike` probability
  band) and thread the persisted regime kind into `heatSpikeUpliftC`; keep the
  existing 5–9 °C band as the published envelope.
- Rename/declare `dailyWeather` as base-only in its doc comment and export an
  explicit `applySeededHeatSpike(weather, seed)` helper used by both appliers,
  so direct callers cannot accidentally miss the seam.
- Add a `weatherScenario` / `heatSpikeEnabled` option to `RunConfigState` and
  thread it into the draw, so `createRun` can produce a clean same-seed
  counterfactual.
- Export a read-only `heatSpikeUpliftForDay`-style surface through a public
  read (e.g. attach `todayUpliftC` to `spikeProbabilityBand` or the weather
  observation) and use it in a forecast upper bound.
- Persist the climate state at run creation (or document that the first tick
  persists it) so day-1 weather does not swing by the regime delta.

## Evidence class

`runtime-probed` (`probes/probe-trigger.seed1.ts`) + `source-verified`.
