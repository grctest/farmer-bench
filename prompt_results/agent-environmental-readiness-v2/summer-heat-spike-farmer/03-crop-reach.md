# 3. Crop reach — does the higher maximum temperature change flowering heat loss and final grade?

## Scope and intent

Per [[crops#Planting timing and weather losses]], a spike day's `tMaxC` must
feed the flowering heat path: `evaluateCropKillGates` →
`floweringHeatYieldFactor` → `dailyQuality`/`cumulativeQuality` → test weight
and harvest grade. The [[crops#Crop development]] path must consume the same
`weatherForField` truth, not `dailyWeather`.

## What works

- **The spike reaches the crop tick.** `createAgronomySystem`
  (`src/farmbench/engine/agronomy.ts`) resolves the regional day with
  `weatherForRunDay({ seed, climate, yearIndex, day, events, tick })` and passes
  `localWeather.tMaxC` into `evaluateCropKillGates`
  (`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`). The
  `floweringHeatYieldFactor`
  (`src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`) result folds
  into `thermalQuality` and hence the geometric `dailyQuality` product.
- **Seed 1 creates real flowering-heat loss.** On `F-001` with a corn stand at
  `flowering`, the eight seed-1 spike days (local `tMaxC` after field
  microclimate) produce:
  - day 143: local 38.4 °C (no-spike 30.5) → the direct gate returns
    `killCause: 'heat'`; the real agronomy tick fails the stand
    (`deathCause: 'heat'`, `cumulativeQuality: 0.02`, grade `US No. 2`).
  - days 96, 136, 150, 151, 159, 160, 162: local 32.2–37.7 °C, above corn's
    32 °C flowering threshold, below the 38 °C kill threshold — each tick
    increments `floweringHotDays` to 1 and grades the stand with
    `floweringHeatFactor = 0.925` (`dailyQuality` 0.55–0.66).
- **Final grade is downstream of quality.** `grainTestWeightBand`
  (`src/farmbench/engine/crop-quality.ts`) and `harvestGradeForCrop` drive the
  settled grade from `cumulativeQuality`. At quality 0.02 the corn lot reads
  test weight 54.1 → `US No. 2`; the non-lethal cases stay `US No. 1`.
- **The flowering alert is published once `floweringHotDays ≥ 1`**
  (`src/farmbench/engine/observe-alerts.ts`, `crop:flowering_heat:<field>`)
  with the current factor and an enabling tool.

## What is broken or missing

1. **No real crop mitigation for flowering heat.** The flowering-heat alert's
   remedy is "open the flowering window and irrigate with `irrigate_field`"
   (`src/farmbench/engine/observe-alerts.ts`), but `evaluateCropKillGates` has
   no irrigation input and the flowering heat factor is unaffected by irrigation.
   Irrigation only prices the ET/water channel. An agent following the published
   remedy spends water without changing the heat factor.
2. **The alert is ex post only.** `crop:flowering_heat` fires after a night tick
   has already bumped `floweringHotDays`; there is no pre-hot-day crop heat
   alert, and `get_observation`/`get_weather_forecast` forecasts do not carry
   the spike (see [01-orientation.md](01-orientation.md)).
3. **The direct gate result and the settled result can disagree on edge days.**
   The gate compares the raw regional `tMaxC` while the tick is fed
   `localWeather.tMaxC` (field microclimate can move `tMax` by ±1–2 °C). On
   seed 1 day 150 the regional max is 38.5 (above the 38 °C kill) but the local
   max is 37.7 so the stand is only graded, not killed. That is the right
   physical outcome, but the discrepancy is only discoverable by reading both
   paths; nothing surfaces the local ceiling next to the regional one.
4. **Grade only moves at the extremes.** For corn the derived test weight is
   `54 + 6·quality` and the top-grade floor is 56, so grades only step when
   quality falls below ~0.33 or the stand dies. A graded 0.925 flowering factor
   will almost never move the final grade on its own, so "final grade" as a
   signal is weaker than "yield" for this lens.
5. **The flowering hot-day counter is shared with the heat-dome path**
   (`crop-kill-gates.ts` uses the same `floweringHotDays` for the seeded spike
   and `domeLossPerDay`). Not a bug, but the seeded spike and the dome cannot be
   distinguished in the counter readout.

## How to fix

- Either make the alert remedy honest (e.g. "flowering heat has no field
  mitigation; consider harvest timing / a later-maturing variety next season")
  or add a real mitigation lever (e.g. a `manage_field` cooling/irrigation
  relief factor that reduces the flowering heat factor and prices the water).
- Surface the local field `tMaxC` and the flowering threshold in
  `get_field_status` (or the flowering alert) so the agent sees the gap and can
  plan before the hot night.
- Add a `floweringHeatFactor`/`predictedFloweringDay` pre-alert when the
  forecast band's upper bound reaches the crop threshold.
- If the grade channel is meant to respond to a 0.925 factor, widen the
  test-weight/grade mapping or publish the yield loss as the primary outcome.

## Evidence class

`runtime-probed` (`probes/probe-crop-reach.seed1.ts`) + `source-verified`.
