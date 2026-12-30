# 4. Impact bands

Scope: do magnitude bands map to real stress on development, flowering, and
yield rather than a notice-only message?

## What works

- **Real state mutation on the settlement path.** `agronomy.ts` resolves the
  day's weather with `{ events: state.events, tick: context.completedClock.ticks }`
  so `activeHeatDomeUpliftC` adds the dome's published `tMaxUpliftC` (9 °C for
  the high-severity catalog entry) to `tMaxC` and 0.4× that to `tMinC`. Verified
  with a dispatched armed dome: `weatherForRunDay` without events gave
  `tMaxC 10.5`; the agronomy path saw `19.5` (`runtime-probed`).
- **Development / thermal stress.** The uplifted `tMaxC` feeds
  `heatStressFactor(tMaxC, heatThreshold)` → `thermalQuality`, which is one of
  the `advanceFieldCrop` quality channels that reduce `cumulativeQuality`.
  `yieldPotentialPerAcre × cumulativeQuality` is the harvested quantity
  (`phenology.ts`), so the dome does reach harvested bushels, not just a notice.
- **Flowering stress.** `evaluateCropKillGates` (called from agronomy) consumes
  `domeLossPerDay = activeDome.impactBandMidpoint`. When the stand is
  `flowering` and `tMaxC > FLOWERING_HEAT_RULES[crop].thresholdC` and
  `floweringHotDays >= floweringHeatMinimumHotDays`, it multiplies
  `floweringHeatFactor` by `(1 - domeLossPerDay)`. A pure-function probe with a
  corn stand at flowering, `tMaxC 36`, `domeLossPerDay 0.075` gave:
  `hotDays 0 → factor 0.856`, `1 → 0.786`, `3 → 0.647`, `5 → 0.509`
  (vs no-dome baseline `0.925` for day 1) (`runtime-probed`).
- **Per-crop thresholds are decoupled** from the dome arming constant:
  `floweringHeatMinimumHotDays(heatGroup)` reads `FLOWERING_HEAT_RULES`
  (`corn 1`, `soybean 4`, `canola 1`, …), not
  `HEAT_DOME_REQUIRED_HOT_DAYS`. `evaluateCropKillGates` also still applies the
  lethal per-crop band (`killThresholdC 38` for corn).
- **Zoned stands too.** The zoned path in `agronomy.ts` forwards
  `domeLossPerDay: activeDome.impactBandMidpoint` into `advanceAllZones`.

## What is broken or missing

1. **Only agronomy sees the dome temperature.** `weatherForRunDay` applies the
   uplift only when the caller passes both `events` and `tick`. Only
   `agronomy.ts` does. Consequences verified by probe/source:
   - `get_observation` (`observe-views.ts#projectWeatherView` →
     `weatherForStateRead` without events) reported `weather.tMaxC 10.5` while
     the settlement read saw `19.5` during an active dome. The agent's "today's
     weather" card contradicts the event it is reading.
   - `get_weather_forecast` and `forecastWeatherWithConfidence` never receive
     `events`/`tick`, so the 7-day forecast cannot show the dome heat.
   - `livestock.ts` (line ~427) and `bees.ts` (line ~1169) call
     `weatherForRunDay` without `events`/`tick`, so the dome's catalogued
     `affected_systems` of `livestock` and `apiary` never receive its heat.
     `apiary-quality.ts` passes `events` but not `tick`, which still yields
     uplift 0 in `resolveWeatherForDay`.
2. **Impact band is fixed, not banded.** `armCatalogEvent`/`createEventSystem`
   stamp `impactBandMidpoint = extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay')`
   = 0.075 for every dome; `EVENT_MAGNITUDES.heat_dome` (0.7–1.3) and the
   event's `severity` -> magnitude mapping never modulate it. A "low" dome and a
   "high" dome would do the same 7.5 %/day.
3. **Interactions with `domeLossPerDay` are multiplicative on the flowering
   factor only.** Development stress from `tMaxUpliftC` (thermalQuality) is
   separate and can already drive `tMaxC 41 → thermalQuality 0.1`, which means
   the dollar effect of a qualifying dome is dominated by thermal stress rather
   than the calibrated 5–10 %/day pollination band.

## Evidence

- Runtime: dispatched armed dome (observation vs settlement tMax);
  pure `evaluateCropKillGates` band probe; source trace of the agronomy weather
  and quality channels.
- Source: `src/farmbench/engine/weather.ts#activeHeatDomeUpliftC`,
  `#resolveWeatherForDay`, `src/farmbench/engine/agronomy.ts` (uplift +
  `domeLossPerDay` wiring), `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`,
  `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`,
  `src/farmbench/engine/phenology.ts` (yield × quality).
- Docs: `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/crops.md`
  (yield and harvest).

## Stage verdict

**Fail (partial mechanics).** The band does mutate flowering and thermal stress
and reaches harvest yield, but the uplift is invisible to observation/forecast
and unreachable to livestock/apiary, and the band itself is fixed.
